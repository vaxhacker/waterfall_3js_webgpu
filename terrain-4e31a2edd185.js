"use strict";(()=>{var ef=Object.create;var Pl=Object.defineProperty;var nf=Object.getOwnPropertyDescriptor;var rf=Object.getOwnPropertyNames;var sf=Object.getPrototypeOf,of=Object.prototype.hasOwnProperty;var af=(r,t)=>()=>{try{return t||r((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var cf=(r,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of rf(t))!of.call(r,i)&&i!==e&&Pl(r,i,{get:()=>t[i],enumerable:!(n=nf(t,i))||n.enumerable});return r};var lf=(r,t,e)=>(e=r!=null?ef(sf(r)):{},cf(t||!r||!r.__esModule?Pl(e,"default",{value:r,enumerable:!0}):e,r));var M0=af(()=>{"use strict"});var Gl=1;var Wl=3;var Ga=0,Wa=1,Xa=2,qa=3,Ya=4,Za=5,ja=6,Ja=7,Xl=0,ql=1,Yl=2;var lc=1,hc=2,uc=3,fc=4,dc=5,pc=6,mc=7;var gc=300;var Zl=302;var Ka=1e3,ws=1001,$a=1002;var jl=1006;var Jl=1008;var Kl=1009;var $l=1015;var Ql=1023;var As=2300,mo=2301,uo=2302,Qa=2303,tc=2400,ec=2401,nc=2402;var yc="",Un="srgb",ic="srgb-linear",rc="linear",fo="srgb";var t0=35044;var Ts=2e3,go=2001;function hf(r){for(let t=r.length-1;t>=0;--t)if(r[t]>=65535)return!0;return!1}function uf(r){return ArrayBuffer.isView(r)&&!(r instanceof DataView)}function sc(r){return document.createElementNS("http://www.w3.org/1999/xhtml",r)}var Cl={},yo=null;function e0(r){let t=r[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=r[1];e&&e.isStackTrace?r[0]+=" "+e.getLocation():r[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return r}function ze(...r){r=e0(r);let t="THREE."+r.shift();if(yo)yo("warn",t,...r);else{let e=r[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...r)}}function xe(...r){r=e0(r);let t="THREE."+r.shift();if(yo)yo("error",t,...r);else{let e=r[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...r)}}function po(...r){let t=r.join(" ");t in Cl||(Cl[t]=!0,ze(...r))}var ff={[Ga]:Ga,[Xa]:ja,[Ya]:Ya,[qa]:Za,[Wa]:Wa,[ja]:Xa,[Ja]:Ja,[Za]:qa},Qi=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let s=i.indexOf(e);s!==-1&&i.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let s=0,c=i.length;s<c;s++)i[s].call(this,t);t.target=null}}},en=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var C2=Math.PI/180,df=180/Math.PI;function ko(){let r=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(en[r&255]+en[r>>8&255]+en[r>>16&255]+en[r>>24&255]+"-"+en[t&255]+en[t>>8&255]+"-"+en[t>>16&15|64]+en[t>>24&255]+"-"+en[e&63|128]+en[e>>8&255]+"-"+en[e>>16&255]+en[e>>24&255]+en[n&255]+en[n>>8&255]+en[n>>16&255]+en[n>>24&255]).toLowerCase()}function Bt(r,t,e){return Math.max(t,Math.min(e,r))}function pf(r,t){return(r%t+t)%t}function Da(r,t,e){return(1-e)*r+e*t}function xc(r){switch(r.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function mf(r,t){if(t.constructor===Float32Array)return r;let e=xc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(r/e,-1)}function gf(r,t){if(t.constructor===Float32Array)return r;let e=xc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(r*e)}var He=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Bt(this.x,t.x,e.x),this.y=Bt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Bt(this.x,t,e),this.y=Bt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Bt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Bt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),s=this.x-t.x,c=this.y-t.y;return this.x=s*n-c*i+t.x,this.y=s*i+c*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},pi=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,s,c,a){let l=n[i+0],h=n[i+1],f=n[i+2],u=n[i+3],o=s[c+0],d=s[c+1],p=s[c+2],m=s[c+3];if(u!==m||l!==o||h!==d||f!==p){let y=l*o+h*d+f*p+u*m;y<0&&(o=-o,d=-d,p=-p,m=-m,y=-y);let g=1-a;if(y<.9995){let x=Math.acos(y),_=Math.sin(x);g=Math.sin(g*x)/_,a=Math.sin(a*x)/_,l=l*g+o*a,h=h*g+d*a,f=f*g+p*a,u=u*g+m*a}else{l=l*g+o*a,h=h*g+d*a,f=f*g+p*a,u=u*g+m*a;let x=1/Math.sqrt(l*l+h*h+f*f+u*u);l*=x,h*=x,f*=x,u*=x}}t[e]=l,t[e+1]=h,t[e+2]=f,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,s,c){let a=n[i],l=n[i+1],h=n[i+2],f=n[i+3],u=s[c],o=s[c+1],d=s[c+2],p=s[c+3];return t[e]=a*p+f*u+l*d-h*o,t[e+1]=l*p+f*o+h*u-a*d,t[e+2]=h*p+f*d+a*o-l*u,t[e+3]=f*p-a*u-l*o-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,s=t._z,c=t._order,a=Math.cos,l=Math.sin,h=a(n/2),f=a(i/2),u=a(s/2),o=l(n/2),d=l(i/2),p=l(s/2);switch(c){case"XYZ":this._x=o*f*u+h*d*p,this._y=h*d*u-o*f*p,this._z=h*f*p+o*d*u,this._w=h*f*u-o*d*p;break;case"YXZ":this._x=o*f*u+h*d*p,this._y=h*d*u-o*f*p,this._z=h*f*p-o*d*u,this._w=h*f*u+o*d*p;break;case"ZXY":this._x=o*f*u-h*d*p,this._y=h*d*u+o*f*p,this._z=h*f*p+o*d*u,this._w=h*f*u-o*d*p;break;case"ZYX":this._x=o*f*u-h*d*p,this._y=h*d*u+o*f*p,this._z=h*f*p-o*d*u,this._w=h*f*u+o*d*p;break;case"YZX":this._x=o*f*u+h*d*p,this._y=h*d*u+o*f*p,this._z=h*f*p-o*d*u,this._w=h*f*u-o*d*p;break;case"XZY":this._x=o*f*u-h*d*p,this._y=h*d*u-o*f*p,this._z=h*f*p+o*d*u,this._w=h*f*u+o*d*p;break;default:ze("Quaternion: .setFromEuler() encountered an unknown order: "+c)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],s=e[8],c=e[1],a=e[5],l=e[9],h=e[2],f=e[6],u=e[10],o=n+a+u;if(o>0){let d=.5/Math.sqrt(o+1);this._w=.25/d,this._x=(f-l)*d,this._y=(s-h)*d,this._z=(c-i)*d}else if(n>a&&n>u){let d=2*Math.sqrt(1+n-a-u);this._w=(f-l)/d,this._x=.25*d,this._y=(i+c)/d,this._z=(s+h)/d}else if(a>u){let d=2*Math.sqrt(1+a-n-u);this._w=(s-h)/d,this._x=(i+c)/d,this._y=.25*d,this._z=(l+f)/d}else{let d=2*Math.sqrt(1+u-n-a);this._w=(c-i)/d,this._x=(s+h)/d,this._y=(l+f)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Bt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,s=t._z,c=t._w,a=e._x,l=e._y,h=e._z,f=e._w;return this._x=n*f+c*a+i*h-s*l,this._y=i*f+c*l+s*a-n*h,this._z=s*f+c*h+n*l-i*a,this._w=c*f-n*a-i*l-s*h,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,s=t._z,c=t._w,a=this.dot(t);a<0&&(n=-n,i=-i,s=-s,c=-c,a=-a);let l=1-e;if(a<.9995){let h=Math.acos(a),f=Math.sin(h);l=Math.sin(l*h)/f,e=Math.sin(e*h)/f,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+c*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+s*e,this._w=this._w*l+c*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),s=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Z=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Rl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Rl.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[3]*n+s[6]*i,this.y=s[1]*e+s[4]*n+s[7]*i,this.z=s[2]*e+s[5]*n+s[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=t.elements,c=1/(s[3]*e+s[7]*n+s[11]*i+s[15]);return this.x=(s[0]*e+s[4]*n+s[8]*i+s[12])*c,this.y=(s[1]*e+s[5]*n+s[9]*i+s[13])*c,this.z=(s[2]*e+s[6]*n+s[10]*i+s[14])*c,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,s=t.x,c=t.y,a=t.z,l=t.w,h=2*(c*i-a*n),f=2*(a*e-s*i),u=2*(s*n-c*e);return this.x=e+l*h+c*u-a*f,this.y=n+l*f+a*h-s*u,this.z=i+l*u+s*f-c*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,s=t.elements;return this.x=s[0]*e+s[4]*n+s[8]*i,this.y=s[1]*e+s[5]*n+s[9]*i,this.z=s[2]*e+s[6]*n+s[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Bt(this.x,t.x,e.x),this.y=Bt(this.y,t.y,e.y),this.z=Bt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Bt(this.x,t,e),this.y=Bt(this.y,t,e),this.z=Bt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Bt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,s=t.z,c=e.x,a=e.y,l=e.z;return this.x=i*l-s*a,this.y=s*c-n*l,this.z=n*a-i*c,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Fa.copy(this).projectOnVector(t),this.sub(Fa)}reflect(t){return this.sub(Fa.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Bt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Fa=new Z,Rl=new pi,Lt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,s,c,a,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,c,a,l,h)}set(t,e,n,i,s,c,a,l,h){let f=this.elements;return f[0]=t,f[1]=i,f[2]=a,f[3]=e,f[4]=s,f[5]=l,f[6]=n,f[7]=c,f[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,c=n[0],a=n[3],l=n[6],h=n[1],f=n[4],u=n[7],o=n[2],d=n[5],p=n[8],m=i[0],y=i[3],g=i[6],x=i[1],_=i[4],v=i[7],b=i[2],M=i[5],T=i[8];return s[0]=c*m+a*x+l*b,s[3]=c*y+a*_+l*M,s[6]=c*g+a*v+l*T,s[1]=h*m+f*x+u*b,s[4]=h*y+f*_+u*M,s[7]=h*g+f*v+u*T,s[2]=o*m+d*x+p*b,s[5]=o*y+d*_+p*M,s[8]=o*g+d*v+p*T,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],c=t[4],a=t[5],l=t[6],h=t[7],f=t[8];return e*c*f-e*a*h-n*s*f+n*a*l+i*s*h-i*c*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],c=t[4],a=t[5],l=t[6],h=t[7],f=t[8],u=f*c-a*h,o=a*l-f*s,d=h*s-c*l,p=e*u+n*o+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=u*m,t[1]=(i*h-f*n)*m,t[2]=(a*n-i*c)*m,t[3]=o*m,t[4]=(f*e-i*l)*m,t[5]=(i*s-a*e)*m,t[6]=d*m,t[7]=(n*l-h*e)*m,t[8]=(c*e-n*s)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,s,c,a){let l=Math.cos(s),h=Math.sin(s);return this.set(n*l,n*h,-n*(l*c+h*a)+c+t,-i*h,i*l,-i*(-h*c+l*a)+a+e,0,0,1),this}scale(t,e){return po("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Na.makeScale(t,e)),this}rotate(t){return po("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Na.makeRotation(-t)),this}translate(t,e){return po("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Na.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Na=new Lt,Il=new Lt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ll=new Lt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function yf(){let r={enabled:!0,workingColorSpace:ic,spaces:{},convert:function(i,s,c){return this.enabled===!1||s===c||!s||!c||(this.spaces[s].transfer===fo&&(i.r=fi(i.r),i.g=fi(i.g),i.b=fi(i.b)),this.spaces[s].primaries!==this.spaces[c].primaries&&(i.applyMatrix3(this.spaces[s].toXYZ),i.applyMatrix3(this.spaces[c].fromXYZ)),this.spaces[c].transfer===fo&&(i.r=Ur(i.r),i.g=Ur(i.g),i.b=Ur(i.b))),i},workingToColorSpace:function(i,s){return this.convert(i,this.workingColorSpace,s)},colorSpaceToWorking:function(i,s){return this.convert(i,s,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===yc?rc:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,s=this.workingColorSpace){return i.fromArray(this.spaces[s].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,s,c){return i.copy(this.spaces[c].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return r.define({[ic]:{primaries:t,whitePoint:n,transfer:rc,toXYZ:Il,fromXYZ:Ll,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Un},outputColorSpaceConfig:{drawingBufferColorSpace:Un}},[Un]:{primaries:t,whitePoint:n,transfer:fo,toXYZ:Il,fromXYZ:Ll,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Un}}}),r}var kn=yf();function fi(r){return r<.04045?r*.0773993808:Math.pow(r*.9478672986+.0521327014,2.4)}function Ur(r){return r<.0031308?r*12.92:1.055*Math.pow(r,.41666)-.055}var Pr,xo=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Pr===void 0&&(Pr=sc("canvas")),Pr.width=t.width,Pr.height=t.height;let i=Pr.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Pr}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=sc("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),s=i.data;for(let c=0;c<s.length;c++)s[c]=fi(s[c]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(fi(e[n]/255)*255):e[n]=fi(e[n]);return{data:e,width:t.width,height:t.height}}else return ze("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},xf=0,bo=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:xf++}),this.uuid=ko(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let s;if(Array.isArray(i)){s=[];for(let c=0,a=i.length;c<a;c++)i[c].isDataTexture?s.push(ka(i[c].image)):s.push(ka(i[c]))}else s=ka(i);n.url=s}return e||(t.images[this.uuid]=n),n}};function ka(r){return typeof HTMLImageElement<"u"&&r instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&r instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&r instanceof ImageBitmap?xo.getDataURL(r):r.data?{data:Array.from(r.data),width:r.width,height:r.height,type:r.data.constructor.name}:(ze("Texture: Unable to serialize Texture."),{})}var bf=0,Ua=new Z,Br=class r extends Qi{constructor(t=r.DEFAULT_IMAGE,e=r.DEFAULT_MAPPING,n=ws,i=ws,s=jl,c=Jl,a=Ql,l=Kl,h=r.DEFAULT_ANISOTROPY,f=yc){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:bf++}),this.uuid=ko(),this.name="",this.source=new bo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=s,this.minFilter=c,this.anisotropy=h,this.format=a,this.internalFormat=null,this.type=l,this.offset=new He(0,0),this.repeat=new He(1,1),this.center=new He(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Lt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ua).x}get height(){return this.source.getSize(Ua).y}get depth(){return this.source.getSize(Ua).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){ze(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){ze(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==gc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ka:t.x=t.x-Math.floor(t.x);break;case ws:t.x=t.x<0?0:1;break;case $a:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ka:t.y=t.y-Math.floor(t.y);break;case ws:t.y=t.y<0?0:1;break;case $a:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Br.DEFAULT_IMAGE=null;Br.DEFAULT_MAPPING=gc;Br.DEFAULT_ANISOTROPY=1;var oc=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,s=this.w,c=t.elements;return this.x=c[0]*e+c[4]*n+c[8]*i+c[12]*s,this.y=c[1]*e+c[5]*n+c[9]*i+c[13]*s,this.z=c[2]*e+c[6]*n+c[10]*i+c[14]*s,this.w=c[3]*e+c[7]*n+c[11]*i+c[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,s,l=t.elements,h=l[0],f=l[4],u=l[8],o=l[1],d=l[5],p=l[9],m=l[2],y=l[6],g=l[10];if(Math.abs(f-o)<.01&&Math.abs(u-m)<.01&&Math.abs(p-y)<.01){if(Math.abs(f+o)<.1&&Math.abs(u+m)<.1&&Math.abs(p+y)<.1&&Math.abs(h+d+g-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let _=(h+1)/2,v=(d+1)/2,b=(g+1)/2,M=(f+o)/4,T=(u+m)/4,S=(p+y)/4;return _>v&&_>b?_<.01?(n=0,i=.707106781,s=.707106781):(n=Math.sqrt(_),i=M/n,s=T/n):v>b?v<.01?(n=.707106781,i=0,s=.707106781):(i=Math.sqrt(v),n=M/i,s=S/i):b<.01?(n=.707106781,i=.707106781,s=0):(s=Math.sqrt(b),n=T/s,i=S/s),this.set(n,i,s,e),this}let x=Math.sqrt((y-p)*(y-p)+(u-m)*(u-m)+(o-f)*(o-f));return Math.abs(x)<.001&&(x=1),this.x=(y-p)/x,this.y=(u-m)/x,this.z=(o-f)/x,this.w=Math.acos((h+d+g-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Bt(this.x,t.x,e.x),this.y=Bt(this.y,t.y,e.y),this.z=Bt(this.z,t.z,e.z),this.w=Bt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Bt(this.x,t,e),this.y=Bt(this.y,t,e),this.z=Bt(this.z,t,e),this.w=Bt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Bt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var En=class r{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,s,c,a,l,h,f,u,o,d,p,m,y){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,s,c,a,l,h,f,u,o,d,p,m,y)}set(t,e,n,i,s,c,a,l,h,f,u,o,d,p,m,y){let g=this.elements;return g[0]=t,g[4]=e,g[8]=n,g[12]=i,g[1]=s,g[5]=c,g[9]=a,g[13]=l,g[2]=h,g[6]=f,g[10]=u,g[14]=o,g[3]=d,g[7]=p,g[11]=m,g[15]=y,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new r().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Cr.setFromMatrixColumn(t,0).length(),s=1/Cr.setFromMatrixColumn(t,1).length(),c=1/Cr.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*s,e[5]=n[5]*s,e[6]=n[6]*s,e[7]=0,e[8]=n[8]*c,e[9]=n[9]*c,e[10]=n[10]*c,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,s=t.z,c=Math.cos(n),a=Math.sin(n),l=Math.cos(i),h=Math.sin(i),f=Math.cos(s),u=Math.sin(s);if(t.order==="XYZ"){let o=c*f,d=c*u,p=a*f,m=a*u;e[0]=l*f,e[4]=-l*u,e[8]=h,e[1]=d+p*h,e[5]=o-m*h,e[9]=-a*l,e[2]=m-o*h,e[6]=p+d*h,e[10]=c*l}else if(t.order==="YXZ"){let o=l*f,d=l*u,p=h*f,m=h*u;e[0]=o+m*a,e[4]=p*a-d,e[8]=c*h,e[1]=c*u,e[5]=c*f,e[9]=-a,e[2]=d*a-p,e[6]=m+o*a,e[10]=c*l}else if(t.order==="ZXY"){let o=l*f,d=l*u,p=h*f,m=h*u;e[0]=o-m*a,e[4]=-c*u,e[8]=p+d*a,e[1]=d+p*a,e[5]=c*f,e[9]=m-o*a,e[2]=-c*h,e[6]=a,e[10]=c*l}else if(t.order==="ZYX"){let o=c*f,d=c*u,p=a*f,m=a*u;e[0]=l*f,e[4]=p*h-d,e[8]=o*h+m,e[1]=l*u,e[5]=m*h+o,e[9]=d*h-p,e[2]=-h,e[6]=a*l,e[10]=c*l}else if(t.order==="YZX"){let o=c*l,d=c*h,p=a*l,m=a*h;e[0]=l*f,e[4]=m-o*u,e[8]=p*u+d,e[1]=u,e[5]=c*f,e[9]=-a*f,e[2]=-h*f,e[6]=d*u+p,e[10]=o-m*u}else if(t.order==="XZY"){let o=c*l,d=c*h,p=a*l,m=a*h;e[0]=l*f,e[4]=-u,e[8]=h*f,e[1]=o*u+m,e[5]=c*f,e[9]=d*u-p,e[2]=p*u-d,e[6]=a*f,e[10]=m*u+o}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(_f,t,vf)}lookAt(t,e,n){let i=this.elements;return Tn.subVectors(t,e),Tn.lengthSq()===0&&(Tn.z=1),Tn.normalize(),Ti.crossVectors(n,Tn),Ti.lengthSq()===0&&(Math.abs(n.z)===1?Tn.x+=1e-4:Tn.z+=1e-4,Tn.normalize(),Ti.crossVectors(n,Tn)),Ti.normalize(),io.crossVectors(Tn,Ti),i[0]=Ti.x,i[4]=io.x,i[8]=Tn.x,i[1]=Ti.y,i[5]=io.y,i[9]=Tn.y,i[2]=Ti.z,i[6]=io.z,i[10]=Tn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,s=this.elements,c=n[0],a=n[4],l=n[8],h=n[12],f=n[1],u=n[5],o=n[9],d=n[13],p=n[2],m=n[6],y=n[10],g=n[14],x=n[3],_=n[7],v=n[11],b=n[15],M=i[0],T=i[4],S=i[8],w=i[12],A=i[1],C=i[5],E=i[9],R=i[13],P=i[2],I=i[6],L=i[10],F=i[14],N=i[3],k=i[7],O=i[11],U=i[15];return s[0]=c*M+a*A+l*P+h*N,s[4]=c*T+a*C+l*I+h*k,s[8]=c*S+a*E+l*L+h*O,s[12]=c*w+a*R+l*F+h*U,s[1]=f*M+u*A+o*P+d*N,s[5]=f*T+u*C+o*I+d*k,s[9]=f*S+u*E+o*L+d*O,s[13]=f*w+u*R+o*F+d*U,s[2]=p*M+m*A+y*P+g*N,s[6]=p*T+m*C+y*I+g*k,s[10]=p*S+m*E+y*L+g*O,s[14]=p*w+m*R+y*F+g*U,s[3]=x*M+_*A+v*P+b*N,s[7]=x*T+_*C+v*I+b*k,s[11]=x*S+_*E+v*L+b*O,s[15]=x*w+_*R+v*F+b*U,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[12],c=t[1],a=t[5],l=t[9],h=t[13],f=t[2],u=t[6],o=t[10],d=t[14],p=t[3],m=t[7],y=t[11],g=t[15],x=l*d-h*o,_=a*d-h*u,v=a*o-l*u,b=c*d-h*f,M=c*o-l*f,T=c*u-a*f;return e*(m*x-y*_+g*v)-n*(p*x-y*b+g*M)+i*(p*_-m*b+g*T)-s*(p*v-m*M+y*T)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],s=t[1],c=t[5],a=t[9],l=t[2],h=t[6],f=t[10];return e*(c*f-a*h)-n*(s*f-a*l)+i*(s*h-c*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],s=t[3],c=t[4],a=t[5],l=t[6],h=t[7],f=t[8],u=t[9],o=t[10],d=t[11],p=t[12],m=t[13],y=t[14],g=t[15],x=e*a-n*c,_=e*l-i*c,v=e*h-s*c,b=n*l-i*a,M=n*h-s*a,T=i*h-s*l,S=f*m-u*p,w=f*y-o*p,A=f*g-d*p,C=u*y-o*m,E=u*g-d*m,R=o*g-d*y,P=x*R-_*E+v*C+b*A-M*w+T*S;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let I=1/P;return t[0]=(a*R-l*E+h*C)*I,t[1]=(i*E-n*R-s*C)*I,t[2]=(m*T-y*M+g*b)*I,t[3]=(o*M-u*T-d*b)*I,t[4]=(l*A-c*R-h*w)*I,t[5]=(e*R-i*A+s*w)*I,t[6]=(y*v-p*T-g*_)*I,t[7]=(f*T-o*v+d*_)*I,t[8]=(c*E-a*A+h*S)*I,t[9]=(n*A-e*E-s*S)*I,t[10]=(p*M-m*v+g*x)*I,t[11]=(u*v-f*M-d*x)*I,t[12]=(a*w-c*C-l*S)*I,t[13]=(e*C-n*w+i*S)*I,t[14]=(m*_-p*b-y*x)*I,t[15]=(f*b-u*_+o*x)*I,this}scale(t){let e=this.elements,n=t.x,i=t.y,s=t.z;return e[0]*=n,e[4]*=i,e[8]*=s,e[1]*=n,e[5]*=i,e[9]*=s,e[2]*=n,e[6]*=i,e[10]*=s,e[3]*=n,e[7]*=i,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),s=1-n,c=t.x,a=t.y,l=t.z,h=s*c,f=s*a;return this.set(h*c+n,h*a-i*l,h*l+i*a,0,h*a+i*l,f*a+n,f*l-i*c,0,h*l-i*a,f*l+i*c,s*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,s,c){return this.set(1,n,s,0,t,1,c,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,s=e._x,c=e._y,a=e._z,l=e._w,h=s+s,f=c+c,u=a+a,o=s*h,d=s*f,p=s*u,m=c*f,y=c*u,g=a*u,x=l*h,_=l*f,v=l*u,b=n.x,M=n.y,T=n.z;return i[0]=(1-(m+g))*b,i[1]=(d+v)*b,i[2]=(p-_)*b,i[3]=0,i[4]=(d-v)*M,i[5]=(1-(o+g))*M,i[6]=(y+x)*M,i[7]=0,i[8]=(p+_)*T,i[9]=(y-x)*T,i[10]=(1-(o+m))*T,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let s=this.determinantAffine();if(s===0)return n.set(1,1,1),e.identity(),this;let c=Cr.set(i[0],i[1],i[2]).length(),a=Cr.set(i[4],i[5],i[6]).length(),l=Cr.set(i[8],i[9],i[10]).length();s<0&&(c=-c),jn.copy(this);let h=1/c,f=1/a,u=1/l;return jn.elements[0]*=h,jn.elements[1]*=h,jn.elements[2]*=h,jn.elements[4]*=f,jn.elements[5]*=f,jn.elements[6]*=f,jn.elements[8]*=u,jn.elements[9]*=u,jn.elements[10]*=u,e.setFromRotationMatrix(jn),n.x=c,n.y=a,n.z=l,this}makePerspective(t,e,n,i,s,c,a=Ts,l=!1){let h=this.elements,f=2*s/(e-t),u=2*s/(n-i),o=(e+t)/(e-t),d=(n+i)/(n-i),p,m;if(l)p=s/(c-s),m=c*s/(c-s);else if(a===Ts)p=-(c+s)/(c-s),m=-2*c*s/(c-s);else if(a===go)p=-c/(c-s),m=-c*s/(c-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return h[0]=f,h[4]=0,h[8]=o,h[12]=0,h[1]=0,h[5]=u,h[9]=d,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,n,i,s,c,a=Ts,l=!1){let h=this.elements,f=2/(e-t),u=2/(n-i),o=-(e+t)/(e-t),d=-(n+i)/(n-i),p,m;if(l)p=1/(c-s),m=c/(c-s);else if(a===Ts)p=-2/(c-s),m=-(c+s)/(c-s);else if(a===go)p=-1/(c-s),m=-s/(c-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return h[0]=f,h[4]=0,h[8]=0,h[12]=o,h[1]=0,h[5]=u,h[9]=0,h[13]=d,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Cr=new Z,jn=new En,_f=new Z(0,0,0),vf=new Z(1,1,1),Ti=new Z,io=new Z,Tn=new Z,Dl=new En,Fl=new pi,tr=class r{constructor(t=0,e=0,n=0,i=r.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,s=i[0],c=i[4],a=i[8],l=i[1],h=i[5],f=i[9],u=i[2],o=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(Bt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-f,d),this._z=Math.atan2(-c,s)):(this._x=Math.atan2(o,h),this._z=0);break;case"YXZ":this._x=Math.asin(-Bt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-u,s),this._z=0);break;case"ZXY":this._x=Math.asin(Bt(o,-1,1)),Math.abs(o)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-c,h)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-Bt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(o,d),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-c,h));break;case"YZX":this._z=Math.asin(Bt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-f,h),this._y=Math.atan2(-u,s)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Bt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(o,h),this._y=Math.atan2(a,s)):(this._x=Math.atan2(-f,d),this._y=0);break;default:ze("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Dl.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Dl,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Fl.setFromEuler(this),this.setFromQuaternion(Fl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};tr.DEFAULT_ORDER="XYZ";var _o=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Mf=0,Nl=new Z,Rr=new pi,hi=new En,ro=new Z,_s=new Z,Sf=new Z,wf=new pi,kl=new Z(1,0,0),Ul=new Z(0,1,0),Bl=new Z(0,0,1),Ol={type:"added"},Tf={type:"removed"},Ir={type:"childadded",child:null},Ba={type:"childremoved",child:null},er=class r extends Qi{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Mf++}),this.uuid=ko(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=r.DEFAULT_UP.clone();let t=new Z,e=new tr,n=new pi,i=new Z(1,1,1);function s(){n.setFromEuler(e,!1)}function c(){e.setFromQuaternion(n,void 0,!1)}e._onChange(s),n._onChange(c),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new En},normalMatrix:{value:new Lt}}),this.matrix=new En,this.matrixWorld=new En,this.matrixAutoUpdate=r.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=r.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new _o,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Rr.setFromAxisAngle(t,e),this.quaternion.multiply(Rr),this}rotateOnWorldAxis(t,e){return Rr.setFromAxisAngle(t,e),this.quaternion.premultiply(Rr),this}rotateX(t){return this.rotateOnAxis(kl,t)}rotateY(t){return this.rotateOnAxis(Ul,t)}rotateZ(t){return this.rotateOnAxis(Bl,t)}translateOnAxis(t,e){return Nl.copy(t).applyQuaternion(this.quaternion),this.position.add(Nl.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(kl,t)}translateY(t){return this.translateOnAxis(Ul,t)}translateZ(t){return this.translateOnAxis(Bl,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(hi.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?ro.copy(t):ro.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),_s.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?hi.lookAt(_s,ro,this.up):hi.lookAt(ro,_s,this.up),this.quaternion.setFromRotationMatrix(hi),i&&(hi.extractRotation(i.matrixWorld),Rr.setFromRotationMatrix(hi),this.quaternion.premultiply(Rr.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(xe("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Ol),Ir.child=t,this.dispatchEvent(Ir),Ir.child=null):xe("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Tf),Ba.child=t,this.dispatchEvent(Ba),Ba.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),hi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),hi.multiply(t.parent.matrixWorld)),t.applyMatrix4(hi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Ol),Ir.child=t,this.dispatchEvent(Ir),Ir.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let c=this.children[n].getObjectByProperty(t,e);if(c!==void 0)return c}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let s=0,c=i.length;s<c;s++)i[s].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(_s,t,Sf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(_s,wf,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,s=this.matrix.elements;s[12]+=e-s[0]*e-s[4]*n-s[8]*i,s[13]+=n-s[1]*e-s[5]*n-s[9]*i,s[14]+=i-s[2]*e-s[6]*n-s[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let s=this.children;for(let c=0,a=s.length;c<a;c++)s[c].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function s(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=s(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let h=0,f=l.length;h<f;h++){let u=l[h];s(t.shapes,u)}else s(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,h=this.material.length;l<h;l++)a.push(s(t.materials,this.material[l]));i.material=a}else i.material=s(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];i.animations.push(s(t.animations,l))}}if(e){let a=c(t.geometries),l=c(t.materials),h=c(t.textures),f=c(t.images),u=c(t.shapes),o=c(t.skeletons),d=c(t.animations),p=c(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),h.length>0&&(n.textures=h),f.length>0&&(n.images=f),u.length>0&&(n.shapes=u),o.length>0&&(n.skeletons=o),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function c(a){let l=[];for(let h in a){let f=a[h];delete f.metadata,l.push(f)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};er.DEFAULT_UP=new Z(0,1,0);er.DEFAULT_MATRIX_AUTO_UPDATE=!0;er.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var n0={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ai={h:0,s:0,l:0},so={h:0,s:0,l:0};function Oa(r,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?r+(t-r)*6*e:e<1/2?t:e<2/3?r+(t-r)*6*(2/3-e):r}var Ve=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Un){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,kn.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=kn.workingColorSpace){return this.r=t,this.g=e,this.b=n,kn.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=kn.workingColorSpace){if(t=pf(t,1),e=Bt(e,0,1),n=Bt(n,0,1),e===0)this.r=this.g=this.b=n;else{let s=n<=.5?n*(1+e):n+e-n*e,c=2*n-s;this.r=Oa(c,s,t+1/3),this.g=Oa(c,s,t),this.b=Oa(c,s,t-1/3)}return kn.colorSpaceToWorking(this,i),this}setStyle(t,e=Un){function n(s){s!==void 0&&parseFloat(s)<1&&ze("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,c=i[1],a=i[2];switch(c){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,e);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:ze("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=i[1],c=s.length;if(c===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(c===6)return this.setHex(parseInt(s,16),e);ze("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Un){let n=n0[t.toLowerCase()];return n!==void 0?this.setHex(n,e):ze("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=fi(t.r),this.g=fi(t.g),this.b=fi(t.b),this}copyLinearToSRGB(t){return this.r=Ur(t.r),this.g=Ur(t.g),this.b=Ur(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Un){return kn.workingToColorSpace(nn.copy(this),t),Math.round(Bt(nn.r*255,0,255))*65536+Math.round(Bt(nn.g*255,0,255))*256+Math.round(Bt(nn.b*255,0,255))}getHexString(t=Un){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=kn.workingColorSpace){kn.workingToColorSpace(nn.copy(this),e);let n=nn.r,i=nn.g,s=nn.b,c=Math.max(n,i,s),a=Math.min(n,i,s),l,h,f=(a+c)/2;if(a===c)l=0,h=0;else{let u=c-a;switch(h=f<=.5?u/(c+a):u/(2-c-a),c){case n:l=(i-s)/u+(i<s?6:0);break;case i:l=(s-n)/u+2;break;case s:l=(n-i)/u+4;break}l/=6}return t.h=l,t.s=h,t.l=f,t}getRGB(t,e=kn.workingColorSpace){return kn.workingToColorSpace(nn.copy(this),e),t.r=nn.r,t.g=nn.g,t.b=nn.b,t}getStyle(t=Un){kn.workingToColorSpace(nn.copy(this),t);let e=nn.r,n=nn.g,i=nn.b;return t!==Un?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Ai),this.setHSL(Ai.h+t,Ai.s+e,Ai.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Ai),t.getHSL(so);let n=Da(Ai.h,so.h,e),i=Da(Ai.s,so.s,e),s=Da(Ai.l,so.l,e);return this.setHSL(n,i,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,s=t.elements;return this.r=s[0]*e+s[3]*n+s[6]*i,this.g=s[1]*e+s[4]*n+s[7]*i,this.b=s[2]*e+s[5]*n+s[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},nn=new Ve;Ve.NAMES=n0;var ii=class{constructor(t=new Z(1/0,1/0,1/0),e=new Z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Jn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Jn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Jn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let s=n.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let c=0,a=s.count;c<a;c++)t.isMesh===!0?t.getVertexPosition(c,Jn):Jn.fromBufferAttribute(s,c),Jn.applyMatrix4(t.matrixWorld),this.expandByPoint(Jn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),oo.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),oo.copy(n.boundingBox)),oo.applyMatrix4(t.matrixWorld),this.union(oo)}let i=t.children;for(let s=0,c=i.length;s<c;s++)this.expandByObject(i[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Jn),Jn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(vs),ao.subVectors(this.max,vs),Lr.subVectors(t.a,vs),Dr.subVectors(t.b,vs),Fr.subVectors(t.c,vs),Ei.subVectors(Dr,Lr),Pi.subVectors(Fr,Dr),Ji.subVectors(Lr,Fr);let e=[0,-Ei.z,Ei.y,0,-Pi.z,Pi.y,0,-Ji.z,Ji.y,Ei.z,0,-Ei.x,Pi.z,0,-Pi.x,Ji.z,0,-Ji.x,-Ei.y,Ei.x,0,-Pi.y,Pi.x,0,-Ji.y,Ji.x,0];return!za(e,Lr,Dr,Fr,ao)||(e=[1,0,0,0,1,0,0,0,1],!za(e,Lr,Dr,Fr,ao))?!1:(co.crossVectors(Ei,Pi),e=[co.x,co.y,co.z],za(e,Lr,Dr,Fr,ao))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Jn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Jn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(ui[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),ui[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),ui[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),ui[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),ui[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),ui[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),ui[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),ui[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(ui),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},ui=[new Z,new Z,new Z,new Z,new Z,new Z,new Z,new Z],Jn=new Z,oo=new ii,Lr=new Z,Dr=new Z,Fr=new Z,Ei=new Z,Pi=new Z,Ji=new Z,vs=new Z,ao=new Z,co=new Z,Ki=new Z;function za(r,t,e,n,i){for(let s=0,c=r.length-3;s<=c;s+=3){Ki.fromArray(r,s);let a=i.x*Math.abs(Ki.x)+i.y*Math.abs(Ki.y)+i.z*Math.abs(Ki.z),l=t.dot(Ki),h=e.dot(Ki),f=n.dot(Ki);if(Math.max(-Math.max(l,h,f),Math.min(l,h,f))>a)return!1}return!0}var Ee=new Z,lo=new He,Af=0,di=class extends Qi{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Af++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=t0,this.updateRanges=[],this.gpuType=$l,this.version=0,this._normalizationScale=t!==void 0?xc(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,s=this.itemSize;i<s;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)lo.fromBufferAttribute(this,e),lo.applyMatrix3(t),this.setXY(e,lo.x,lo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyMatrix3(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyMatrix4(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.applyNormalMatrix(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Ee.fromBufferAttribute(this,e),Ee.transformDirection(t),this.setXYZ(e,Ee.x,Ee.y,Ee.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):mf(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):gf(t,this.array)}};var vo=class extends di{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Mo=class extends di{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var $i=class extends di{constructor(t,e,n){super(new Float32Array(t),e,n)}},Ef=new ii,Ms=new Z,Ha=new Z,So=class{constructor(t=new Z,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Ef.setFromPoints(t).getCenter(n);let i=0;for(let s=0,c=t.length;s<c;s++)i=Math.max(i,n.distanceToSquared(t[s]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ms.subVectors(t,this.center);let e=Ms.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Ms,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ha.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ms.copy(t.center).add(Ha)),this.expandByPoint(Ms.copy(t.center).sub(Ha))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Pf=0,Nn=new En,Va=new er,Nr=new Z,An=new ii,Ss=new ii,Oe=new Z,wo=class r extends Qi{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Pf++}),this.uuid=ko(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(hf(t)?Mo:vo)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let s=new Lt().getNormalMatrix(t);n.applyNormalMatrix(s),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Nn.makeRotationFromQuaternion(t),this.applyMatrix4(Nn),this}rotateX(t){return Nn.makeRotationX(t),this.applyMatrix4(Nn),this}rotateY(t){return Nn.makeRotationY(t),this.applyMatrix4(Nn),this}rotateZ(t){return Nn.makeRotationZ(t),this.applyMatrix4(Nn),this}translate(t,e,n){return Nn.makeTranslation(t,e,n),this.applyMatrix4(Nn),this}scale(t,e,n){return Nn.makeScale(t,e,n),this.applyMatrix4(Nn),this}lookAt(t){return Va.lookAt(t),Va.updateMatrix(),this.applyMatrix4(Va.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Nr).negate(),this.translate(Nr.x,Nr.y,Nr.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,s=t.length;i<s;i++){let c=t[i];n.push(c.x,c.y,c.z||0)}this.setAttribute("position",new $i(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let s=t[i];e.setXYZ(i,s.x,s.y,s.z||0)}t.length>e.count&&ze("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ii);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){xe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new Z(-1/0,-1/0,-1/0),new Z(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let s=e[n];An.setFromBufferAttribute(s),this.morphTargetsRelative?(Oe.addVectors(this.boundingBox.min,An.min),this.boundingBox.expandByPoint(Oe),Oe.addVectors(this.boundingBox.max,An.max),this.boundingBox.expandByPoint(Oe)):(this.boundingBox.expandByPoint(An.min),this.boundingBox.expandByPoint(An.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&xe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new So);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){xe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new Z,1/0);return}if(t){let n=this.boundingSphere.center;if(An.setFromBufferAttribute(t),e)for(let s=0,c=e.length;s<c;s++){let a=e[s];Ss.setFromBufferAttribute(a),this.morphTargetsRelative?(Oe.addVectors(An.min,Ss.min),An.expandByPoint(Oe),Oe.addVectors(An.max,Ss.max),An.expandByPoint(Oe)):(An.expandByPoint(Ss.min),An.expandByPoint(Ss.max))}An.getCenter(n);let i=0;for(let s=0,c=t.count;s<c;s++)Oe.fromBufferAttribute(t,s),i=Math.max(i,n.distanceToSquared(Oe));if(e)for(let s=0,c=e.length;s<c;s++){let a=e[s],l=this.morphTargetsRelative;for(let h=0,f=a.count;h<f;h++)Oe.fromBufferAttribute(a,h),l&&(Nr.fromBufferAttribute(t,h),Oe.add(Nr)),i=Math.max(i,n.distanceToSquared(Oe))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&xe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){xe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,s=e.uv,c=this.getAttribute("tangent");(c===void 0||c.count!==n.count)&&(c=new di(new Float32Array(4*n.count),4),this.setAttribute("tangent",c));let a=[],l=[],h=new Uint8Array(n.count);for(let w=0;w<n.count;w++)a[w]=new Z,l[w]=new Z;let f=new Z,u=new Z,o=new Z,d=new He,p=new He,m=new He,y=new Z,g=new Z;function x(w,A,C){h[w]=h[A]=h[C]=1,f.fromBufferAttribute(n,w),u.fromBufferAttribute(n,A),o.fromBufferAttribute(n,C),d.fromBufferAttribute(s,w),p.fromBufferAttribute(s,A),m.fromBufferAttribute(s,C),u.sub(f),o.sub(f),p.sub(d),m.sub(d);let E=1/(p.x*m.y-m.x*p.y);isFinite(E)&&(y.copy(u).multiplyScalar(m.y).addScaledVector(o,-p.y).multiplyScalar(E),g.copy(o).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(E),a[w].add(y),a[A].add(y),a[C].add(y),l[w].add(g),l[A].add(g),l[C].add(g))}let _=this.groups;_.length===0&&(_=[{start:0,count:t.count}]);for(let w=0,A=_.length;w<A;++w){let C=_[w],E=C.start,R=C.count;for(let P=E,I=E+R;P<I;P+=3)x(t.getX(P+0),t.getX(P+1),t.getX(P+2))}let v=new Z,b=new Z,M=new Z,T=new Z;function S(w){M.fromBufferAttribute(i,w),T.copy(M);let A=a[w];v.copy(A),v.sub(M.multiplyScalar(M.dot(A))).normalize(),b.crossVectors(T,A);let E=b.dot(l[w])<0?-1:1;c.setXYZW(w,v.x,v.y,v.z,E)}for(let w=0,A=n.count;w<A;++w)h[w]&&S(w);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new di(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let o=0,d=n.count;o<d;o++)n.setXYZ(o,0,0,0);let i=new Z,s=new Z,c=new Z,a=new Z,l=new Z,h=new Z,f=new Z,u=new Z;if(t)for(let o=0,d=t.count;o<d;o+=3){let p=t.getX(o+0),m=t.getX(o+1),y=t.getX(o+2);i.fromBufferAttribute(e,p),s.fromBufferAttribute(e,m),c.fromBufferAttribute(e,y),f.subVectors(c,s),u.subVectors(i,s),f.cross(u),a.fromBufferAttribute(n,p),l.fromBufferAttribute(n,m),h.fromBufferAttribute(n,y),a.add(f),l.add(f),h.add(f),n.setXYZ(p,a.x,a.y,a.z),n.setXYZ(m,l.x,l.y,l.z),n.setXYZ(y,h.x,h.y,h.z)}else for(let o=0,d=e.count;o<d;o+=3)i.fromBufferAttribute(e,o+0),s.fromBufferAttribute(e,o+1),c.fromBufferAttribute(e,o+2),f.subVectors(c,s),u.subVectors(i,s),f.cross(u),n.setXYZ(o+0,f.x,f.y,f.z),n.setXYZ(o+1,f.x,f.y,f.z),n.setXYZ(o+2,f.x,f.y,f.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Oe.fromBufferAttribute(t,e),Oe.normalize(),t.setXYZ(e,Oe.x,Oe.y,Oe.z)}toNonIndexed(){function t(a,l){let h=a.array,f=a.itemSize,u=a.normalized,o=new h.constructor(l.length*f),d=0,p=0;for(let m=0,y=l.length;m<y;m++){a.isInterleavedBufferAttribute?d=l[m]*a.data.stride+a.offset:d=l[m]*f;for(let g=0;g<f;g++)o[p++]=h[d++]}return new di(o,f,u)}if(this.index===null)return ze("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new r,n=this.index.array,i=this.attributes;for(let a in i){let l=i[a],h=t(l,n);e.setAttribute(a,h)}let s=this.morphAttributes;for(let a in s){let l=[],h=s[a];for(let f=0,u=h.length;f<u;f++){let o=h[f],d=t(o,n);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let c=this.groups;for(let a=0,l=c.length;a<l;a++){let h=c[a];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let h=n[l];t.data.attributes[l]=h.toJSON(t.data)}let i={},s=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],f=[];for(let u=0,o=h.length;u<o;u++){let d=h[u];f.push(d.toJSON(t.data))}f.length>0&&(i[l]=f,s=!0)}s&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let c=this.groups;c.length>0&&(t.data.groups=JSON.parse(JSON.stringify(c)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let h in i){let f=i[h];this.setAttribute(h,f.clone(e))}let s=t.morphAttributes;for(let h in s){let f=[],u=s[h];for(let o=0,d=u.length;o<d;o++)f.push(u[o].clone(e));this.morphAttributes[h]=f}this.morphTargetsRelative=t.morphTargetsRelative;let c=t.groups;for(let h=0,f=c.length;h<f;h++){let u=c[h];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var To=class r extends wo{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let s=[],c=[];a(i),h(n),f(),this.setAttribute("position",new $i(s,3)),this.setAttribute("normal",new $i(s.slice(),3)),this.setAttribute("uv",new $i(c,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function a(x){let _=new Z,v=new Z,b=new Z;for(let M=0;M<e.length;M+=3)d(e[M+0],_),d(e[M+1],v),d(e[M+2],b),l(_,v,b,x)}function l(x,_,v,b){let M=b+1,T=[];for(let S=0;S<=M;S++){T[S]=[];let w=x.clone().lerp(v,S/M),A=_.clone().lerp(v,S/M),C=M-S;for(let E=0;E<=C;E++)E===0&&S===M?T[S][E]=w:T[S][E]=w.clone().lerp(A,E/C)}for(let S=0;S<M;S++)for(let w=0;w<2*(M-S)-1;w++){let A=Math.floor(w/2);w%2===0?(o(T[S][A+1]),o(T[S+1][A]),o(T[S][A])):(o(T[S][A+1]),o(T[S+1][A+1]),o(T[S+1][A]))}}function h(x){let _=new Z;for(let v=0;v<s.length;v+=3)_.x=s[v+0],_.y=s[v+1],_.z=s[v+2],_.normalize().multiplyScalar(x),s[v+0]=_.x,s[v+1]=_.y,s[v+2]=_.z}function f(){let x=new Z;for(let _=0;_<s.length;_+=3){x.x=s[_+0],x.y=s[_+1],x.z=s[_+2];let v=y(x)/2/Math.PI+.5,b=g(x)/Math.PI+.5;c.push(v,1-b)}p(),u()}function u(){for(let x=0;x<c.length;x+=6){let _=c[x+0],v=c[x+2],b=c[x+4],M=Math.max(_,v,b),T=Math.min(_,v,b);M>.9&&T<.1&&(_<.2&&(c[x+0]+=1),v<.2&&(c[x+2]+=1),b<.2&&(c[x+4]+=1))}}function o(x){s.push(x.x,x.y,x.z)}function d(x,_){let v=x*3;_.x=t[v+0],_.y=t[v+1],_.z=t[v+2]}function p(){let x=new Z,_=new Z,v=new Z,b=new Z,M=new He,T=new He,S=new He;for(let w=0,A=0;w<s.length;w+=9,A+=6){x.set(s[w+0],s[w+1],s[w+2]),_.set(s[w+3],s[w+4],s[w+5]),v.set(s[w+6],s[w+7],s[w+8]),M.set(c[A+0],c[A+1]),T.set(c[A+2],c[A+3]),S.set(c[A+4],c[A+5]),b.copy(x).add(_).add(v).divideScalar(3);let C=y(b);m(M,A+0,x,C),m(T,A+2,_,C),m(S,A+4,v,C)}}function m(x,_,v,b){b<0&&x.x===1&&(c[_]=x.x-1),v.x===0&&v.z===0&&(c[_]=b/2/Math.PI+.5)}function y(x){return Math.atan2(x.z,-x.x)}function g(x){return Math.atan2(-x.y,Math.sqrt(x.x*x.x+x.z*x.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new r(t.vertices,t.indices,t.radius,t.detail)}};var Es=class r extends To{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,s,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new r(t.radius,t.detail)}};function i0(r){let t={};for(let e in r){t[e]={};for(let n in r[e]){let i=r[e][n];if(zl(i))i.isRenderTargetTexture?(ze("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(zl(i[0])){let s=[];for(let c=0,a=i.length;c<a;c++)s[c]=i[c].clone();t[e][n]=s}else t[e][n]=i.slice();else t[e][n]=i}}return t}function on(r){let t={};for(let e=0;e<r.length;e++){let n=i0(r[e]);for(let i in n)t[i]=n[i]}return t}function zl(r){return r&&(r.isColor||r.isMatrix3||r.isMatrix4||r.isVector2||r.isVector3||r.isVector4||r.isTexture||r.isQuaternion)}function kr(r,t){return!r||r.constructor===t?r:typeof t.BYTES_PER_ELEMENT=="number"?new t(r):Array.prototype.slice.call(r)}function ho(r){return r!==void 0&&r.inTangents!==void 0&&r.outTangents!==void 0}var Ci=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],s=e[n-1];n:{t:{let c;e:{i:if(!(t<i)){for(let a=n+2;;){if(i===void 0){if(t<s)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(s=i,i=e[++n],t<i)break t}c=e.length;break e}if(!(t>=s)){let a=e[1];t<a&&(n=2,s=a);for(let l=n-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=s,s=e[--n-1],t>=s)break t}c=n,n=0;break e}break n}for(;n<c;){let a=n+c>>>1;t<e[a]?c=a:n=a+1}if(i=e[n],s=e[n-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,s,i)}return this.interpolate_(n,s,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,s=t*i;for(let c=0;c!==i;++c)e[c]=n[s+c];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Ao=class extends Ci{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:tc,endingEnd:tc}}intervalChanged_(t,e,n){let i=this.parameterPositions,s=t-2,c=t+1,a=i[s],l=i[c];if(a===void 0)switch(this.getSettings_().endingStart){case ec:s=t,a=2*e-n;break;case nc:s=i.length-2,a=e+i[s]-i[s+1];break;default:s=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case ec:c=t,l=2*n-e;break;case nc:c=1,l=n+i[1]-i[0];break;default:c=t-1,l=e}let h=(n-e)*.5,f=this.valueSize;this._weightPrev=h/(e-a),this._weightNext=h/(l-n),this._offsetPrev=s*f,this._offsetNext=c*f}interpolate_(t,e,n,i){let s=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=this._offsetPrev,u=this._offsetNext,o=this._weightPrev,d=this._weightNext,p=(n-e)/(i-e),m=p*p,y=m*p,g=-o*y+2*o*m-o*p,x=(1+o)*y+(-1.5-2*o)*m+(-.5+o)*p+1,_=(-1-d)*y+(1.5+d)*m+.5*p,v=d*y-d*m;for(let b=0;b!==a;++b)s[b]=g*c[f+b]+x*c[h+b]+_*c[l+b]+v*c[u+b];return s}},Eo=class extends Ci{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=(n-e)/(i-e),u=1-f;for(let o=0;o!==a;++o)s[o]=c[h+o]*u+c[l+o]*f;return s}},Po=class extends Ci{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},Co=class extends Ci{interpolate_(t,e,n,i){let s=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=this.inTangents,u=this.outTangents;if(!f||!u){let p=(n-e)/(i-e),m=1-p;for(let y=0;y!==a;++y)s[y]=c[h+y]*m+c[l+y]*p;return s}let o=a*2,d=t-1;for(let p=0;p!==a;++p){let m=c[h+p],y=c[l+p],g=d*o+p*2,x=u[g],_=u[g+1],v=t*o+p*2,b=f[v],M=f[v+1],T=Rf(n,e,x,b,i);s[p]=r0(T,m,_,M,y)}return s}};function r0(r,t,e,n,i){let s=1-r;return s*s*s*t+3*s*s*r*e+3*s*r*r*n+r*r*r*i}function Cf(r,t,e,n,i){let s=1-r;return 3*s*s*(e-t)+6*s*r*(n-e)+3*r*r*(i-n)}function Rf(r,t,e,n,i){let s=(r-t)/(i-t);for(let c=0;c<8;c++){let a=r0(s,t,e,n,i)-r;if(Math.abs(a)<1e-10)break;let l=Cf(s,t,e,n,i);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-a/l))}return s}var Pn=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=kr(e,this.TimeBufferType),this.values=kr(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:kr(t.times,Array),values:kr(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),ho(t.settings)&&(n.settings={inTangents:kr(t.settings.inTangents,Array),outTangents:kr(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Po(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Eo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Ao(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Co(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case As:e=this.InterpolantFactoryMethodDiscrete;break;case mo:e=this.InterpolantFactoryMethodLinear;break;case uo:e=this.InterpolantFactoryMethodSmooth;break;case Qa:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return ze("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return As;case this.InterpolantFactoryMethodLinear:return mo;case this.InterpolantFactoryMethodSmooth:return uo;case this.InterpolantFactoryMethodBezier:return Qa}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;ho(this.settings)&&(Hl(this.settings.inTangents,t),Hl(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;ho(this.settings)&&(Vl(this.settings.inTangents,t),Vl(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,s=0,c=i-1;for(;s!==i&&n[s]<t;)++s;for(;c!==-1&&n[c]>e;)--c;if(++c,s!==0||c!==i){s>=c&&(c=Math.max(c,1),s=c-1);let a=this.getValueSize();this.times=n.slice(s,c),this.values=this.values.slice(s*a,c*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(xe("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,s=n.length;s===0&&(xe("KeyframeTrack: Track is empty.",this),t=!1);let c=null;for(let a=0;a!==s;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){xe("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(c!==null&&c>l){xe("KeyframeTrack: Out of order keys.",this,a,l,c),t=!1;break}c=l}if(i!==void 0&&uf(i))for(let a=0,l=i.length;a!==l;++a){let h=i[a];if(isNaN(h)){xe("KeyframeTrack: Value is not a valid number.",this,a,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===uo,s=t.length-1,c=1;for(let a=1;a<s;++a){let l=!1,h=t[a],f=t[a+1];if(h!==f&&(a!==1||h!==t[0]))if(i)l=!0;else{let u=a*n,o=u-n,d=u+n;for(let p=0;p!==n;++p){let m=e[u+p];if(m!==e[o+p]||m!==e[d+p]){l=!0;break}}}if(l){if(a!==c){t[c]=t[a];let u=a*n,o=c*n;for(let d=0;d!==n;++d)e[o+d]=e[u+d]}++c}}if(s>0){t[c]=t[s];for(let a=s*n,l=c*n,h=0;h!==n;++h)e[l+h]=e[a+h];++c}return c!==t.length?(this.times=t.slice(0,c),this.values=e.slice(0,c*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,ho(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Hl(r,t){for(let e=0,n=r.length;e!==n;e+=2)r[e]+=t}function Vl(r,t){for(let e=0,n=r.length;e!==n;e+=2)r[e]*=t}Pn.prototype.ValueTypeName="";Pn.prototype.TimeBufferType=Float32Array;Pn.prototype.ValueBufferType=Float32Array;Pn.prototype.DefaultInterpolation=mo;var Ri=class extends Pn{constructor(t,e,n){super(t,e,n)}};Ri.prototype.ValueTypeName="bool";Ri.prototype.ValueBufferType=Array;Ri.prototype.DefaultInterpolation=As;Ri.prototype.InterpolantFactoryMethodLinear=void 0;Ri.prototype.InterpolantFactoryMethodSmooth=void 0;var Ro=class extends Pn{constructor(t,e,n,i){super(t,e,n,i)}};Ro.prototype.ValueTypeName="color";var Io=class extends Pn{constructor(t,e,n,i){super(t,e,n,i)}};Io.prototype.ValueTypeName="number";var Lo=class extends Ci{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let s=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=(n-e)/(i-e),h=t*a;for(let f=h+a;h!==f;h+=4)pi.slerpFlat(s,0,c,h-a,c,h,l);return s}},Ps=class extends Pn{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new Lo(this.times,this.values,this.getValueSize(),t)}};Ps.prototype.ValueTypeName="quaternion";Ps.prototype.InterpolantFactoryMethodSmooth=void 0;var Ii=class extends Pn{constructor(t,e,n){super(t,e,n)}};Ii.prototype.ValueTypeName="string";Ii.prototype.ValueBufferType=Array;Ii.prototype.DefaultInterpolation=As;Ii.prototype.InterpolantFactoryMethodLinear=void 0;Ii.prototype.InterpolantFactoryMethodSmooth=void 0;var Do=class extends Pn{constructor(t,e,n,i){super(t,e,n,i)}};Do.prototype.ValueTypeName="vector";var Fo=class{constructor(t,e,n){let i=this,s=!1,c=0,a=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(f){a++,s===!1&&i.onStart!==void 0&&i.onStart(f,c,a),s=!0},this.itemEnd=function(f){c++,i.onProgress!==void 0&&i.onProgress(f,c,a),c===a&&(s=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(f){i.onError!==void 0&&i.onError(f)},this.resolveURL=function(f){return f=f.normalize("NFC"),l?l(f):f},this.setURLModifier=function(f){return l=f,this},this.addHandler=function(f,u){return h.push(f,u),this},this.removeHandler=function(f){let u=h.indexOf(f);return u!==-1&&h.splice(u,2),this},this.getHandler=function(f){for(let u=0,o=h.length;u<o;u+=2){let d=h[u],p=h[u+1];if(d.global&&(d.lastIndex=0),d.test(f))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},s0=new Fo,No=class{constructor(t){this.manager=t!==void 0?t:s0,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,s){n.load(t,i,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};No.DEFAULT_MATERIAL_NAME="__DEFAULT";var bc="\\[\\]\\.:\\/",If=new RegExp("["+bc+"]","g"),_c="[^"+bc+"]",Lf="[^"+bc.replace("\\.","")+"]",Df=/((?:WC+[\/:])*)/.source.replace("WC",_c),Ff=/(WCOD+)?/.source.replace("WCOD",Lf),Nf=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",_c),kf=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",_c),Uf=new RegExp("^"+Df+Ff+Nf+kf+"$"),Bf=["material","materials","bones","map"],ac=class{constructor(t,e,n){let i=n||he.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,s=n.length;i!==s;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},he=class r{constructor(t,e,n){this.path=e,this.parsedPath=n||r.parseTrackName(e),this.node=r.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new r.Composite(t,e,n):new r(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(If,"")}static parseTrackName(t){let e=Uf.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let s=n.nodeName.substring(i+1);Bf.indexOf(s)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=s)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(s){for(let c=0;c<s.length;c++){let a=s[c];if(a.name===e||a.uuid===e)return a;let l=n(a.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,s=n.length;i!==s;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,s=e.propertyIndex;if(t||(t=r.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){ze("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let h=e.objectIndex;switch(n){case"materials":if(!t.material){xe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){xe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){xe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let f=0;f<t.length;f++)if(t[f].name===h){h=f;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){xe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){xe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){xe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(h!==void 0){if(t[h]===void 0){xe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let c=t[i];if(c===void 0){let h=e.nodeName;xe("PropertyBinding: Trying to update property for track: "+h+"."+i+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){xe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){xe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}l=this.BindingType.ArrayElement,this.resolvedProperty=c,this.propertyIndex=s}else c.fromArray!==void 0&&c.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=c):Array.isArray(c)?(l=this.BindingType.EntireArray,this.resolvedProperty=c):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};he.Composite=ac;he.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};he.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};he.prototype.GetterByBindingType=[he.prototype._getValue_direct,he.prototype._getValue_array,he.prototype._getValue_arrayElement,he.prototype._getValue_toArray];he.prototype.SetterByBindingTypeAndVersioning=[[he.prototype._setValue_direct,he.prototype._setValue_direct_setNeedsUpdate,he.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[he.prototype._setValue_array,he.prototype._setValue_array_setNeedsUpdate,he.prototype._setValue_array_setMatrixWorldNeedsUpdate],[he.prototype._setValue_arrayElement,he.prototype._setValue_arrayElement_setNeedsUpdate,he.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[he.prototype._setValue_fromArray,he.prototype._setValue_fromArray_setNeedsUpdate,he.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var R2=new Float32Array(1);var cc=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let s=this.elements;return s[0]=t,s[2]=e,s[1]=n,s[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?ze("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var zf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Hf=`#ifdef USE_ALPHAHASH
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
#endif`,Vf=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Gf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Wf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Xf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,qf=`#ifdef USE_AOMAP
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
#endif`,Yf=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Zf=`#ifdef USE_BATCHING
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
#endif`,jf=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Jf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Kf=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,$f=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Qf=`#ifdef USE_IRIDESCENCE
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
#endif`,td=`#ifdef USE_BUMPMAP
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
#endif`,ed=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,nd=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,id=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,rd=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,sd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,od=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,ad=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,cd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,ld=`#define PI 3.141592653589793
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
} // validated`,hd=`vec3 transformedNormal = objectNormal;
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
#endif`,ud=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,fd=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,dd=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,pd=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,md="gl_FragColor = linearToOutputTexel( gl_FragColor );",gd=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,yd=`#ifdef USE_ENVMAP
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
#endif`,xd=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,bd=`#ifdef USE_ENVMAP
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
#endif`,_d=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,vd=`#ifdef USE_ENVMAP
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
#endif`,Md=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Sd=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,wd=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Td=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Ad=`#ifdef USE_GRADIENTMAP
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
}`,Ed=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Pd=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Cd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Rd=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Id=`#ifdef USE_ENVMAP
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
#endif`,Ld=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Dd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Fd=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Nd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,kd=`PhysicalMaterial material;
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
#endif`,Ud=`uniform sampler2D dfgLUT;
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
}`,Bd=`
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
#endif`,Od=`#if defined( RE_IndirectDiffuse )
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
#endif`,zd=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Hd=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Vd=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Gd=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Wd=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Xd=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,qd=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Yd=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Zd=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,jd=`#if defined( USE_POINTS_UV )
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
#endif`,Jd=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Kd=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,$d=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Qd=`#if defined( USE_MORPHCOLORS )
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
#endif`,tp=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ep=`#ifdef USE_MORPHTARGETS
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
#endif`,np=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ip=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,rp=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,sp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,op=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ap=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,cp=`#ifdef USE_NORMALMAP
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
#endif`,lp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,hp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,up=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,fp=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,dp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,pp=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,mp=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,gp=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,yp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,xp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,bp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,_p=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,vp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Mp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Sp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,wp=`float getShadowMask() {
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
}`,Tp=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Ap=`#ifdef USE_SKINNING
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
#endif`,Ep=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Pp=`#ifdef USE_SKINNING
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
#endif`,Cp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Rp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Ip=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Lp=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Dp=`#ifdef USE_TRANSMISSION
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
#endif`,Fp=`#ifdef USE_TRANSMISSION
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
#endif`,Np=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,kp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Up=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Bp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Op=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,zp=`uniform sampler2D t2D;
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
}`,Hp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Vp=`uniform float backgroundBlurriness;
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
}`,Gp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Wp=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Xp=`#include <common>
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
}`,qp=`#if DEPTH_PACKING == 3200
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
}`,Yp=`#define DISTANCE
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
}`,Zp=`#define DISTANCE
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
}`,jp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Jp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Kp=`uniform float scale;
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
}`,$p=`uniform vec3 diffuse;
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
}`,Qp=`#include <common>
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
}`,tm=`uniform vec3 diffuse;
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
}`,em=`#define LAMBERT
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
}`,nm=`#define LAMBERT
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
}`,im=`#define MATCAP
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
}`,rm=`#define MATCAP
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
}`,sm=`#define NORMAL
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
}`,om=`#define NORMAL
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
}`,am=`#define PHONG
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
}`,cm=`#define PHONG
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
}`,lm=`#define STANDARD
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
}`,hm=`#define STANDARD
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
}`,um=`#define TOON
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
}`,fm=`#define TOON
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
}`,dm=`uniform float size;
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
}`,pm=`uniform vec3 diffuse;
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
}`,mm=`#include <common>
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
}`,gm=`uniform vec3 color;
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
}`,ym=`uniform float rotation;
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
}`,xm=`uniform vec3 diffuse;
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
}`,Ut={alphahash_fragment:zf,alphahash_pars_fragment:Hf,alphamap_fragment:Vf,alphamap_pars_fragment:Gf,alphatest_fragment:Wf,alphatest_pars_fragment:Xf,aomap_fragment:qf,aomap_pars_fragment:Yf,batching_pars_vertex:Zf,batching_vertex:jf,begin_vertex:Jf,beginnormal_vertex:Kf,bsdfs:$f,iridescence_fragment:Qf,bumpmap_pars_fragment:td,clipping_planes_fragment:ed,clipping_planes_pars_fragment:nd,clipping_planes_pars_vertex:id,clipping_planes_vertex:rd,color_fragment:sd,color_pars_fragment:od,color_pars_vertex:ad,color_vertex:cd,common:ld,defaultnormal_vertex:hd,displacementmap_pars_vertex:ud,displacementmap_vertex:fd,emissivemap_fragment:dd,emissivemap_pars_fragment:pd,colorspace_fragment:md,colorspace_pars_fragment:gd,envmap_fragment:yd,envmap_common_pars_fragment:xd,envmap_pars_fragment:bd,envmap_pars_vertex:_d,envmap_physical_pars_fragment:Id,envmap_vertex:vd,fog_vertex:Md,fog_pars_vertex:Sd,fog_fragment:wd,fog_pars_fragment:Td,gradientmap_pars_fragment:Ad,lightmap_pars_fragment:Ed,lights_lambert_fragment:Pd,lights_lambert_pars_fragment:Cd,lights_pars_begin:Rd,lights_toon_fragment:Ld,lights_toon_pars_fragment:Dd,lights_phong_fragment:Fd,lights_phong_pars_fragment:Nd,lights_physical_fragment:kd,lights_physical_pars_fragment:Ud,lights_fragment_begin:Bd,lights_fragment_maps:Od,lights_fragment_end:zd,lightprobes_pars_fragment:Hd,logdepthbuf_fragment:Vd,logdepthbuf_pars_fragment:Gd,logdepthbuf_pars_vertex:Wd,logdepthbuf_vertex:Xd,map_fragment:qd,map_pars_fragment:Yd,map_particle_fragment:Zd,map_particle_pars_fragment:jd,metalnessmap_fragment:Jd,metalnessmap_pars_fragment:Kd,morphinstance_vertex:$d,morphcolor_vertex:Qd,morphnormal_vertex:tp,morphtarget_pars_vertex:ep,morphtarget_vertex:np,normal_fragment_begin:ip,normal_fragment_maps:rp,normal_pars_fragment:sp,normal_pars_vertex:op,normal_vertex:ap,normalmap_pars_fragment:cp,clearcoat_normal_fragment_begin:lp,clearcoat_normal_fragment_maps:hp,clearcoat_pars_fragment:up,iridescence_pars_fragment:fp,opaque_fragment:dp,packing:pp,premultiplied_alpha_fragment:mp,project_vertex:gp,dithering_fragment:yp,dithering_pars_fragment:xp,roughnessmap_fragment:bp,roughnessmap_pars_fragment:_p,shadowmap_pars_fragment:vp,shadowmap_pars_vertex:Mp,shadowmap_vertex:Sp,shadowmask_pars_fragment:wp,skinbase_vertex:Tp,skinning_pars_vertex:Ap,skinning_vertex:Ep,skinnormal_vertex:Pp,specularmap_fragment:Cp,specularmap_pars_fragment:Rp,tonemapping_fragment:Ip,tonemapping_pars_fragment:Lp,transmission_fragment:Dp,transmission_pars_fragment:Fp,uv_pars_fragment:Np,uv_pars_vertex:kp,uv_vertex:Up,worldpos_vertex:Bp,background_vert:Op,background_frag:zp,backgroundCube_vert:Hp,backgroundCube_frag:Vp,cube_vert:Gp,cube_frag:Wp,depth_vert:Xp,depth_frag:qp,distance_vert:Yp,distance_frag:Zp,equirect_vert:jp,equirect_frag:Jp,linedashed_vert:Kp,linedashed_frag:$p,meshbasic_vert:Qp,meshbasic_frag:tm,meshlambert_vert:em,meshlambert_frag:nm,meshmatcap_vert:im,meshmatcap_frag:rm,meshnormal_vert:sm,meshnormal_frag:om,meshphong_vert:am,meshphong_frag:cm,meshphysical_vert:lm,meshphysical_frag:hm,meshtoon_vert:um,meshtoon_frag:fm,points_vert:dm,points_frag:pm,shadow_vert:mm,shadow_frag:gm,sprite_vert:ym,sprite_frag:xm},ot={common:{diffuse:{value:new Ve(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Lt},alphaMap:{value:null},alphaMapTransform:{value:new Lt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Lt}},envmap:{envMap:{value:null},envMapRotation:{value:new Lt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Lt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Lt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Lt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Lt},normalScale:{value:new He(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Lt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Lt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Lt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Lt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ve(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ve(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Lt},alphaTest:{value:0},uvTransform:{value:new Lt}},sprite:{diffuse:{value:new Ve(16777215)},opacity:{value:1},center:{value:new He(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Lt},alphaMap:{value:null},alphaMapTransform:{value:new Lt},alphaTest:{value:0}}},o0={basic:{uniforms:on([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.fog]),vertexShader:Ut.meshbasic_vert,fragmentShader:Ut.meshbasic_frag},lambert:{uniforms:on([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,ot.lights,{emissive:{value:new Ve(0)},envMapIntensity:{value:1}}]),vertexShader:Ut.meshlambert_vert,fragmentShader:Ut.meshlambert_frag},phong:{uniforms:on([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,ot.lights,{emissive:{value:new Ve(0)},specular:{value:new Ve(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:Ut.meshphong_vert,fragmentShader:Ut.meshphong_frag},standard:{uniforms:on([ot.common,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.roughnessmap,ot.metalnessmap,ot.fog,ot.lights,{emissive:{value:new Ve(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:Ut.meshphysical_vert,fragmentShader:Ut.meshphysical_frag},toon:{uniforms:on([ot.common,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.gradientmap,ot.fog,ot.lights,{emissive:{value:new Ve(0)}}]),vertexShader:Ut.meshtoon_vert,fragmentShader:Ut.meshtoon_frag},matcap:{uniforms:on([ot.common,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,{matcap:{value:null}}]),vertexShader:Ut.meshmatcap_vert,fragmentShader:Ut.meshmatcap_frag},points:{uniforms:on([ot.points,ot.fog]),vertexShader:Ut.points_vert,fragmentShader:Ut.points_frag},dashed:{uniforms:on([ot.common,ot.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:Ut.linedashed_vert,fragmentShader:Ut.linedashed_frag},depth:{uniforms:on([ot.common,ot.displacementmap]),vertexShader:Ut.depth_vert,fragmentShader:Ut.depth_frag},normal:{uniforms:on([ot.common,ot.bumpmap,ot.normalmap,ot.displacementmap,{opacity:{value:1}}]),vertexShader:Ut.meshnormal_vert,fragmentShader:Ut.meshnormal_frag},sprite:{uniforms:on([ot.sprite,ot.fog]),vertexShader:Ut.sprite_vert,fragmentShader:Ut.sprite_frag},background:{uniforms:{uvTransform:{value:new Lt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:Ut.background_vert,fragmentShader:Ut.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Lt}},vertexShader:Ut.backgroundCube_vert,fragmentShader:Ut.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:Ut.cube_vert,fragmentShader:Ut.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:Ut.equirect_vert,fragmentShader:Ut.equirect_frag},distance:{uniforms:on([ot.common,ot.displacementmap,{referencePosition:{value:new Z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:Ut.distance_vert,fragmentShader:Ut.distance_frag},shadow:{uniforms:on([ot.lights,ot.fog,{color:{value:new Ve(0)},opacity:{value:1}}]),vertexShader:Ut.shadow_vert,fragmentShader:Ut.shadow_frag}};o0.physical={uniforms:on([o0.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Lt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Lt},clearcoatNormalScale:{value:new He(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Lt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Lt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Lt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Lt},sheen:{value:0},sheenColor:{value:new Ve(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Lt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Lt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Lt},transmissionSamplerSize:{value:new He},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Lt},attenuationDistance:{value:0},attenuationColor:{value:new Ve(0)},specularColor:{value:new Ve(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Lt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Lt},anisotropyVector:{value:new He},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Lt}}]),vertexShader:Ut.meshphysical_vert,fragmentShader:Ut.meshphysical_frag};var bm=new Lt;bm.set(-1,0,0,0,1,0,0,0,1);var rM={[lc]:"LINEAR_TONE_MAPPING",[hc]:"REINHARD_TONE_MAPPING",[uc]:"CINEON_TONE_MAPPING",[fc]:"ACES_FILMIC_TONE_MAPPING",[pc]:"AGX_TONE_MAPPING",[mc]:"NEUTRAL_TONE_MAPPING",[dc]:"CUSTOM_TONE_MAPPING"};var sM=new Float32Array(16),oM=new Float32Array(9),aM=new Float32Array(4);var cM={[lc]:"Linear",[hc]:"Reinhard",[uc]:"Cineon",[fc]:"ACESFilmic",[pc]:"AgX",[mc]:"Neutral",[dc]:"Custom"};var lM={[Gl]:"SHADOWMAP_TYPE_PCF",[Wl]:"SHADOWMAP_TYPE_VSM"};var hM={[Zl]:"ENVMAP_MODE_REFRACTION"};var uM={[Xl]:"ENVMAP_BLENDING_MULTIPLY",[ql]:"ENVMAP_BLENDING_MIX",[Yl]:"ENVMAP_BLENDING_ADD"};var _m=new Lt;_m.set(-1,0,0,0,1,0,0,0,1);var fM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);function Dt(r){let t={},e={},n={};for(let i of Object.keys(r)){let[s,c,a,l,h,f,u]=r[i];t[i]=s,e[i]=[c,a,l,h,f],n[i]=u}return{controls:e,defaults:t,advice:n}}var vc=Dt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),vm={...vc.defaults,worksEnabled:!1,worksDivider:!0},yM=["worksEnabled","worksDivider",...Object.keys(vc.controls)],Uo=2.2;var Bo=1.4,zr=24;function Or(r,t,e){return{name:r,description:t,patch:{...vc.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var xM=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...vm,worksEnabled:!0}},Or("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),Or("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),Or("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),Or("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),Or("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),Or("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var Mm=.08,bM=1+Mm,_M=1.5*Math.sqrt(3);var PM=Dt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var Pm={time:1e9,gate:Uo,head:Uo,level:Bo,supply:zr,sluice:zr,spill:zr,arrival:zr,outlet:500,bypass:1e6,overflow:1e6,storage:Uo*650,basin:Bo*950,initial:1e9,supplied:1e12,drained:1e12},HM=Object.keys(Pm);var Cm=Dt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),Hr={...Cm.defaults,floodEnabled:!1},YM={"Still pool":Hr,"Spring thaw":{...Hr,floodEnabled:!0},"Flash flood":{...Hr,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...Hr,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...Hr,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...Hr,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};var Rm=36;var ZM=2*Rm;function a0(r){let t=new Map,e=new Z;for(let{start:n,base:i,count:s}of r.meshes){let c=new ii;for(let a=i;a<i+s;a++)c.expandByPoint(e.fromArray(r.vertices,a*8));t.set(n,c)}return t}var nS=Dt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[1,"Clear natural banks",0,1,1,"","Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function Oo(r){return!r.hallBypass&&r.hallBays>0&&r.hallCut>0}var sS=Dt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function Sc(r){return r.machineIris>0||r.machineHoist>0||r.machinePylons>0||r.machineRobot>0||r.machineHull>0||Math.max(r.machineRibs,r.machinePods,r.machineArms,r.machineBays,r.machineCrew,r.machineLab,r.machineCables,r.machineWeld,r.machineCranes)>=.5}function Li(r){return r.machineCut>0&&Sc(r)}function Cs(r){let t=Math.min(5.35,r.machineWidth-1.1);return r.machineWidth-1.2-(t-1.2)*(r.machineReach-.1)/.9}function c0(r){let t=r.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function l0(r){let t=r.machineRobot/3.2,e=-.72-Math.max(.56*r.machineWidth,1.28*t+.6),n=r.machineZ+r.machineRobotZ;return{x:e,z:n,reach:t,elbow:[e+.69*t,.48+1.94*t,n+.26*t]}}function h0(r){return{y:Math.max(.34,r.machineLift-1.72),z:r.machineZ+.19}}var hS=Dt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),Im={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},wc=Object.keys(Im);function u0(r){return wc[r]==="cornice"?2:1}var Vr=6+2/256,Gr=6+3/256;function f0(r,t,e,n){let i=wc.indexOf(t),s=i<<21,c=u0(i);function a(h,f,u,o){let d=Math.round(1023*(.5+c*(f/e-.5))),p=Math.round(1023*(.5+c*(u/n-.5)));return[h,s|+o<<20|p<<10|d]}function l(h,f,u){let o=[h[1],f[1],u[1]];h[2]&&f[2]&&u[2]?r(h[0],f[0],u[0],Gr,o,h[2],f[2],u[2]):r(h[0],f[0],u[0],Gr,o)}return{draw:l,vertex:a}}var Lm={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function nr(r,t,e){let{image:n,bounds:i,size:s,outline:c}=Lm[t],{vertex:a,draw:l}=f0(r,t,...n),[h,f,u,o]=i,[d,p,m]=s,y=(h+u)/2,g=(f+o)/2,x=a(e(0,0,m),y,g,!0);if(t==="ship"){let b=c.map(([C,E],R)=>{let P=d*(C-y)/(u-h),I=p*(g-E)/(o-f),L=1/Math.max(Math.abs(P)/.74,Math.abs(I)/.56),F=Math.sin(4.78*R);return[e(P,I,.003),e(P*1.015,I*1.015,.004),e(P*1.027,I*1.027,.016+F*.002),e(P*1.043,I*1.043,.024),e(P*1.102,I*1.102,.021+F*.002),e(P*L*.9,I*L*.9,.003),e(P*L,I*L,-.003)]}),M=e(0,0,0)[2]-e(0,1,0)[2],T=1/Math.hypot(1,M),S=[0,M*T,T],w=[.39,.48,.81,.92,.94,.96,.96],A=b.at(-1);for(let C of b){for(let E=1;E<C.length;E++){let R=A?.[E-1],P=C[E-1],I=C[E],L=A?.[E],F=w[E-1],N=w[E];if(!R||!P||!I||!L||!F||!N)continue;let k=E>=4?S:void 0;r(R,P,I,Vr,[F,F,N],k),r(R,I,L,Vr,[F,N,N],k)}A=C}}let _=c.map(([b,M],T)=>{let S=d*(b-y)/(u-h),w=p*(g-M)/(o-f),A=Math.sin(7.51*T+.42),C=.971+.012*A;return[a(e(S*C,w*C,m),y+C*(b-y),g+C*(M-g),!0),a(e(S,w,m-Math.min(m*.63,.016-A*.006)),b,M,!1),a(e(1.013*S,1.013*w,-.007),b,M,!1)]}),v=_.at(-1);for(let b of _)v&&(l(x,b[0],v[0]),l(v[0],b[0],b[1]),l(v[0],b[1],v[1]),l(v[1],b[1],b[2]),l(v[1],b[2],v[2])),v=b}function d0(r,t,e){let{vertex:n,draw:i}=f0(r,"column",397,624),s=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],c=e?8:14,a=[];for(let[l,[h,f,u,o]]of s.entries()){let d=1.734*(.5-(h-37)/551),p=l===0||l===s.length-1,m=n(t(0,d,0),(f+u)/2,h,!1),y=[];for(let g=0;g<=c;g++){let x=(g/c-.5)*Math.PI,_=Math.sin(x),v=f+(u-f)*(_+1)*.5,b=t(o*_,d,o*Math.cos(x)),M=n(b,v,h,!p&&g>0&&g<c),T=b[0]-m[0][0],S=b[2]-m[0][2],w=1/Math.hypot(T,S);M[2]=[T*w,0,S*w];let A=y[g-1],C=a[g],E=a[g-1];A&&C&&E&&(i(E,A,M),i(E,M,C)),A&&p&&(l===0?i(m,[A[0],A[1]],[M[0],M[1]]):i(m,[M[0],M[1]],[A[0],A[1]])),y.push(M)}a=y}}var Bn=r=>[50,`Macro ${r}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],Dm=Dt({macro1:Bn(1),macro2:Bn(2),macro3:Bn(3),macro4:Bn(4),macro5:Bn(5),macro6:Bn(6),macro7:Bn(7),macro8:Bn(8),macro9:Bn(9),macro10:Bn(10),macro11:Bn(11),macro12:Bn(12)});var Fm=Object.keys(Dm.controls);function zo(r,t,e=31){return r.macroMap.some(({targets:n},i)=>{let s=r.routes[Fm[i]];return s&&(s&e)!==0&&n.some(({key:c})=>t(c))})}function Tc(r){return r.vineDensity>0||r.vineDrop>0||!!r.routes.vineDensity||!!r.routes.vineDrop||zo(r,t=>t==="vineDensity"||t==="vineDrop")}function Ac(r,t,e,n){let i=307+Math.round(t.terrainSeed)*1664525,s=()=>(i=Math.imul(i,1664525)+1013904223>>>0,i/4294967296),c=[],a=[],l=24,h=[e?90:340,e?128:435],f=[0,0],u=new Z,o=new Z,d=new Z,p=t.region==="Power station";for(let x=0;x<r.length;x+=l){let _=r[x+6];if(_!==0&&_!==4&&Math.floor(_)!==6)continue;let v=_!==0,b=r[x+7];if(b<0||_===6.4375||_===Gr||_===Vr||v&&p&&(Math.round(b)===4||Math.round(b)>=6)||r[x+5]<-.66||Math.abs(r[x+4])>.91||(u.fromArray(r,x),Math.abs(u.x)>18||u.z<-12||u.z>16||u.y>18))continue;o.fromArray(r,x+8),d.fromArray(r,x+16);let T=Math.min(u.y,o.y,d.y),S=Math.max(u.y,o.y,d.y);if(S<.47||S-T<.32)continue;let w=o.sub(u).cross(d.sub(u)).length()*.5;if(w<.036||w>130)continue;let A=Math.min(46,Math.floor(w*(v?2.1:.91)+s())),C=v?1:0,E=v?c:a,R=h[C];for(let P=0;P<A;P++){let I=f[C]+1;f[C]=I;let L=I<=R?I-1:Math.floor(I*s());L<R&&(E[L]=x)}}let m=x=>x.toArray(),y=new Z(0,1,0);for(let x of[c,a]){let _=x===c;for(let v of x){let z=function(W){let $=I?C.clone().addScaledVector(y,-W*Math.min(L,C.y-.02)):C.clone().lerp(E,F+N*W);return I?$.addScaledVector(T,.082*Math.sin(L*W*3.4+H)*W):$.lerp(w,Math.min(.25,.13/Math.max(.2,L))*(.5+.48*Math.sin(H+L*W*5))),$.addScaledVector(M,.021+.006*Math.cos(H+13*W)+(I?.14*W:0))};var g=z;let b=[0,8,16].map(W=>new Z().fromArray(r,v+W)).sort((W,$)=>W.y-$.y),M=new Z().fromArray(r,v+3).normalize(),T=M.clone().cross(y).normalize(),S=b[0],w=b[1],A=b[2];if(p&&_&&Math.max(...b.map(W=>Math.abs(W.x)))<2.6&&A.y<6.2)continue;let C=S.clone().lerp(w,s()*.52),E=A.clone().lerp(w,s()*.44),R=s(),P=.002+.996*s(),I=s()<.37;if(E.y<.32||E.y<=C.y+.13)continue;C.y<.02&&C.lerp(E,(.02-C.y)/(E.y-C.y));let L=Math.min(C.distanceTo(E),.66+3.56*s());if(L<.16)continue;I&&C.copy(E);let F=I?0:s()*(1-L/C.distanceTo(E)),N=L/Math.max(.051,C.distanceTo(E)),k=Math.min(23,Math.ceil(L*6)+1),O=.006+.012*s(),U=(.58+.82*s())*(_?1.04:1),H=6.28*s(),q=z(0);for(let W=1;W<=k;W++){let $=W/k,ft=z($);if(ft.y<0||q.y<0)break;let yt=(_?2:0)+(I?4:0)+$*.949,Vt=O*(1-.6*$),Zt=m(q.clone().addScaledVector(T,-Vt)),me=m(q.clone().addScaledVector(T,Vt)),je=m(ft.clone().addScaledVector(T,Vt)),Le=m(ft.clone().addScaledVector(T,-Vt)),Ue=m(q);n(Zt,me,je,13+P,yt,Ue),n(Zt,je,Le,13+P,yt,Ue);let De=m(ft);for(let Be=0;Be<(e?1:2);Be++){let ge=T.clone().multiplyScalar((W+Be)%2===0?1:-1);ge.addScaledVector(M,.22+s()*.76).addScaledVector(y,s()*1.32-.73).normalize();let xt=U*(.096+.136*s())*(1-.39*$),Nt=ge.clone().cross(M).normalize().multiplyScalar(xt*(.29+.19*s())),oe=m(ft.clone().addScaledVector(ge,xt).addScaledVector(y,-.09*xt)),B=ft.clone().addScaledVector(ge,xt*.41),G=m(B.clone().sub(Nt)),Y=m(B.clone().add(Nt)),X=m(B.clone().addScaledVector(M,xt*.158));n(De,G,X,14+P,yt,De),n(X,G,oe,14+P,yt,De),n(De,X,Y,14+P,yt,De),n(X,oe,Y,14+P,yt,De)}if(!e&&W%3===1&&R<.8){let Be=ft.clone().addScaledVector(M,.092),ge=m(Be);for(let xt=0;xt<5;xt++){let Nt=B=>m(Be.clone().addScaledVector(y,.042*Math.sin(B)).addScaledVector(T,.042*Math.cos(B)).addScaledVector(M,.025)),oe=xt*Math.PI*.4;n(ge,Nt(oe-.49),Nt(oe+.49),15+P,yt,De)}}q=ft}}}}var p0=Dt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),Nm=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],ES=["weatherCycle",...Nm,"snowCover"],km={weatherCycle:!1,...p0.defaults},PS={...p0.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};function Di(r,t,e,n,i,s,c,a,l,h,f,u={}){return{...km,weatherCycle:!0,weather:r,rain:t,wind:e,slant:n,mist:i,haze:s,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:c,stormHold:a,stormClear:l,stormBreak:h,stormPhase:f,...u}}var CS={"Passing shower":Di("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),"Lake effect":Di("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":Di("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":Di("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:Di("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":Di("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":Di("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":Di("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var LS=Dt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss carpet",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss pile",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen colonies",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Dampness bias",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Overgrown structures",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Vo=128,Ec=48;function Pc(r){return r.branchCover>0||!!r.routes.branchCover||zo(r,t=>t==="branchCover")}var Ho=r=>Math.max(0,Math.min(1,r));function Go(r,t,e){let n=Ho(1-t/3.1)*Ho(1.8-Math.abs(r)/7.5),i=Ho(1-((r+.72)**2+(e+2.64)**2)/61)*Ho((8-t)/2);return Math.max(n,i)}var Ge=new Z(-2.52,.68,4.32);var ZS=Dt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function m0(r){return Array.from({length:Math.round(r.barrelCount)},(t,e)=>({x:r.barrelX+(e%2?1:-1)*r.barrelSpread,y:r.barrelDeck,z:r.barrelZ+Math.floor(e/2)*Math.max(r.barrelSpacing,1.06*r.barrelScale)}))}function Wo(r){return!r.cityBasin&&r.citySluice>0}var Bm=[0,0,0,0];function Xo(r,t){if(!r.cityBasin)return Bm;let e=Math.abs(r.cityMotion),n=6,i=n*2+e*r.cityStop,c=(t*r.cityMotion%i+i)%i,a=Math.min(1,c/n),l=Math.max(0,(c-n-e*r.cityStop)/n),h=a-l,f=h*h*(3-2*h);return[Math.max(2.4+r.cityBasin,Math.floor((r.outfallCount-1)/2)*2.18+1.15),f,0,0]}var nt=-.72,ut=-3.26,Om=Dt({resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),zm={resortEnabled:!1,...Om.defaults},$S=Object.keys(zm);function qo(r){let t=!r.hallBypass&&r.hallBays>0,e=r.citySluice>0||r.cityBasin>0,n=r.cityBasin?Xo(r,0)[0]:1/0,i=!t&&!e&&r.region==="Power station",s=Math.min(r.resortWidth/2,t?r.hallWidth-Math.max(0,r.hallBeam*.5-.28):1/0,e?r.cityChannel-1.05:1/0,r.cityBasin?r.cityOpenSpan*.5-.39:1/0,i?3.56:1/0,r.stoneGateway?Math.max(1.5,r.stoneGateway*2.82):1/0),c=Math.max(i?1.68:0,r.cityBasin?2.84:0,r.stoneGateway?1.87+r.stoneGateway*1.57:0),a=Math.min(r.resortLength,r.basin-9.3,n-1.35-ut,t?r.hallBays*r.hallLength:1/0),l=ut+a,h=t?Math.max(r.hallDeck+.085,r.resortEdge):r.resortEdge,f=Math.min(r.resortDeck,t?r.hallWidth-s+.85:1/0,e?r.cityChannel-s-.2:1/0),u=Math.min(f,n-.7-l,t?r.hallBays*r.hallLength+.64-a:1/0),o=Math.min(r.resortRadius,a*.17,s*.57),d=Math.min(r.resortCoping,f-.04),p=Math.min(r.resortGrate,Math.max(0,f-d-.08)),m=t||f<2.8||r.resortRail>0?0:Math.min(Math.round(r.resortShades),Math.max(0,2*Math.floor((a-c)/3.55))),y=Math.min(r.depth-.35,r.depth*r.resortRise/100),g=Math.min(.355*r.resortSteps,a*.39);return{half:s,length:a,end:l,edge:h,deck:f,apron:u,radius:o,coping:d,grate:p,seats:m,rise:y,indoor:t,channel:e,service:c,stepRun:g}}function g0(r,t,e){let n=Math.max(t.radius,t.service)+.46,i=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,s=[],c=r.hallBeam*.5+.5,a=t.indoor&&t.half+.45>r.hallWidth+.18-r.hallBeam*.5;function l(o){return o<n||o>i||a&&Math.abs(o-Math.round(o/r.hallLength)*r.hallLength)<c-1e-6?!1:s.every(d=>Math.abs(o-d)>=1.04-1e-6)}if(t.indoor)for(let o=e>0?1:0;o<r.hallRails;o+=2){let d=(Math.floor(o/2)+.5)*r.hallLength;l(d)&&s.push(d)}let h=s.length,f=h?s[h-1]+.52:n-.46,u=Math.min(e<0?Math.ceil(r.resortLadders/2):Math.floor(r.resortLadders/2),Math.max(0,Math.floor((i+.46-f)/1.04)));for(let o=0;o<u;o++){let d=f+(i+.46-f)*(o+.5)/u,p=a?Math.round(d/r.hallLength)*r.hallLength:d,m=Math.sign(d-p)||1,y=[d,p+m*c,p-m*c].find(l);y!==void 0&&s.push(y)}return{places:s,count:s.length-h}}var QS=new Array(32).fill(0);function ir(r){let t=r.resortEnabled?qo(r):void 0;if(Oo(r)){let n=r.hallWidth+2.5+r.hallLength*r.hallAisles+.14,i=ut-Math.max(3.2,r.hallPassages*r.hallLength+.14),s=ut+r.hallLength*r.hallBays+.85;return{pool:t,width:n,start:i,end:s}}if(!t)return null;let e=r.riverEnabled||r.region==="Power station"||t.channel?.05:t.indoor||r.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:ut-e,end:t.end+t.apron}}function y0(r,t,e,n,i,s,c,a){let l=1.24*(s+n*.09);if(e-l<r.start||e+l>r.end)return!1;let h=1.12*(n+Math.abs(c)*i),f=Math.max(a(e-l),a(e+l));return(t-h)*f>nt-r.width&&(t+h)*f<nt+r.width}function Cc(r,t,e,n){let i=1/0,s=-1/0,c=1/0,a=-1/0;for(let x=0;x<e;x++){let _=t[x];if(!_)return!1;let v=_[0]*n(_[2])-nt;i=Math.min(i,v),s=Math.max(s,v),c=Math.min(c,_[2]),a=Math.max(a,_[2])}if(i>=r.width||s<=-r.width||c>=r.end||a<=r.start)return!0;let l=Math.max(s,-i)-r.width,h=r.start-c,f=a-r.end,u=Math.max(l,h,f),o=u===l,d=o?s-i:a-c;if(u<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=o?s>-i?1:-1:u===h?-1:1,m=o?nt+p*r.width:p<0?r.start:r.end,y=Math.min(u,2),g=y/(y+d-u);for(let x=0;x<e;x++){let _=t[x];if(!_)return!1;let v=o?n(_[2]):1,b=o?0:2,M=(_[b]*v-m)*p;M>=y||(_[b]=(m+p*(y+(M-y)*g))/v)}return!0}var Hm={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},Vm={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},x0={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},b0=[0,1,2,3,4,5,6,7].map(r=>[Math.cos(r*.25*Math.PI),Math.sin(r*.25*Math.PI)]);function Wr(r,t,e){return 1+(r-1)*Math.min(1,Math.max(0,(e-t)/6))}function Xr(r,t,e){return t*Wr(r.opening,r.bankStart,e)}function rr(r,t,e,n,i,s=1,c,a=i&&ir(i),l=Vm[n]){let h=Math.max(r.spacing,Hm[n]),f=n==="fern"||n==="fungus"||n==="grass",u=n==="palm"?.73:n==="bamboo"?.16:n==="hemp"?.08:n==="poppy"?.055:.31,o,d=-1/0;for(let p=0;p<s;p++){let m=b0[p*3%8],y=p===0?0:Math.max(.16,h)*(.84+Math.floor((p-1)/8)*1.69),g=t+m[0]*y,x=e+m[1]*y,_=r.at(g,x);if(_<.054||_>l)continue;let v=r.samplePosition(g,x);if(a&&v.z>a.start-h&&v.z<a.end+h&&Math.abs(v.x-nt)<a.width+h){let R=a.pool;if(n!=="palm"||!R||R.indoor||R.deck<2.8||i?.resortRail||v.z<ut+R.service+.5||v.z>R.end-.5||Math.abs(v.x-nt)<R.half+R.deck*.7)continue;let P=v.x>nt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(P){let I=(R.length-R.service)/P;if(Math.abs((v.z-ut-R.service)/I%1-.5)*I<1.56)continue}}if(i?.fire&&Math.hypot(v.x-Ge.x,v.z-Ge.z)<(n==="palm"?2.9:1.84)||i?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||c?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<u**2))continue;let b=0,M=0,T=0,S=0;for(let[R,P]of b0){let I=r.at(g+R*h,x+P*h),L=(I-_)/h;I<-.05||Math.abs(L)>x0[n]+.51||(b++,T+=L*R,S+=L*P,M+=Math.abs(L))}if(b<(f?5:6))continue;T*=2/b,S*=2/b;let w=Math.hypot(T,S);if(w>x0[n])continue;let A=Math.exp(-_*(i?.plantLayout==="Waterside"?2.3:1.23)),C=f||i?.plantLayout==="Waterside"?A:.68-.74*Math.abs(.4-A),E=.22*b+.48*C-.4*w-.073*M-.86*y;if(E>d&&(d=E,o={x:v.x,y:_,z:v.z,dx:T,dz:S},p===0&&b===8&&w<.43))break}return o}function Rs(r,t,e,n){if(n==="Cultivated")return r*.9;let i=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,r+(n==="Grove"?.74:.35)*i*(1-Math.abs(2*r-1))))}function Rc(r,t){let e=-3.26-t,n=Math.abs(r+.72),i=Math.min(1,Math.max(0,(n-2.7)/2.2)+Math.max(0,(e-20)/3)),s=.64*Math.sin(r*.8+t*.74)+.52*Math.cos(t*.64-r*.23),c=Math.sin(r*4.35+t*2.17)*Math.cos(t*3.71-r)*.24;return 6.48+i*(.55+s+c)-Math.max(0,n-10,1.7*(e-22))**1.45}function _0(r){if(!Math.round(r.terrainSeed))return"";if(r.region==="Open highlands"){if(r.bed==="Slate"&&r.riverEnabled&&r.waterfallShape==="Split fan")return"stack";if(r.bed==="Marble")return"granite";if(r.bed==="Copper"||r.bed==="Jade")return"terraces";if(r.bed==="Sandstone"||r.bed==="Clay")return"mesa"}if(r.region==="Redwall canyon"){if(r.bed==="Marble")return"salt";if(r.bed==="Sandstone"||r.bed==="Clay")return"mesa"}return r.bed==="Glacial ice"&&(r.region==="Open highlands"||r.region==="Frozen moon")?"ice":""}function v0(r,t,e){let n=_0(r);if(!n)return;let{sin:i,cos:s,PI:c}=Math,a=-.72,l=Math.round(r.terrainSeed)*c*(3-Math.sqrt(5)),h=e?16:40;function f(u,o,d,p,m,y=0){let g=l+3.7*u+1.9*o,x=m.at(-1)?.[0];if(!x)return;let _=Math.min(n==="mesa"?.21:.084,x*.13),v=[[-r.depth-.2,1],...m],b=[];for(let[M,T]of v){let S=y*Math.max(0,M)/x,w=[];for(let C=0;C<h;C++){let E=2*c*C/h,R=i(3*E+g+.17*M)+.67*s(7*E-g),P=.086*R+.029*s(13*E+M*3.4),I=n==="mesa"?.071*i(4*E+2.2*M+g):0,L=T*(1+P+I);w.push([u+S+d*L*s(E),M+_*(i(E+g)+.28*R+.6*s(2*E+.47*M)),o+p*L*i(E)])}let A=.86+.11*s(M*2.1+g);for(let[C,E]of w.entries()){let R=(C+1)%h,P=w[R],I=b[C],L=b[R];P&&(I&&L&&(t(I,E,P,0,A),t(I,P,L,0,A)),M===x&&t([u+S,x,o],P,E,0,1.09))}b=w}}if(n==="stack"){f(a+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let u of[-1,1]){if(n==="ice"||n==="salt"||n==="terraces"){for(let o=0;o<6;o++){let d=l+2.36*o+u,p=.25+o*1.29+.36*s(d),m=a+u*(3.94+.53*i(d)),y=1.99+.29*s(d),g=(n==="ice"?.47:n==="salt"?.12:.27)*(1+.46*i(d));f(m,p,y,y*.69,[[-.15,.84],[g*.57,1.05],[g,1],[g+.24,.69],[g+.28,.54]])}if(n!=="ice")continue}for(let o=0;o<5;o++){let d=l+o*2.31+u,p=a+u*(5.37+o*1.83+.43*i(d)),m=-5.18+1.34*s(d),y=(6.92+1.76*i(d)+.89*s(2*d))*r.rockHeight,g=(2.73+.31*s(d))*r.rockWidth;if(n==="granite")f(p,m,g,g*1.08,[[.1,1.12],[y*.35,1.03],[y*.65,.92],[y*.81,.87],[y*.94,.62],[y,.27]],u*(.36+r.rockTilt));else if(n==="ice")f(p,m,g*.86,g,[[.8,1.15],[y*.67,1],[y*.91,.86],[y,.53]],.79*i(d));else{let x=[[.06,1.11]],_=5+Math.round(1.4*i(d));for(let v=1;v<=_;v++){let b=v===_?1:(v+.21*i(3.83*v+d))/_,M=1.1-b*.31+.067*i(2.9*v+d),T=.051+.027*i(d*2.4+v);x.push([y*(b-.2/_),M-T],[y*b,M])}f(p,m,g,g,x,u*(.5+r.rockTilt))}}}}var Lc=lf(M0(),1);var f4=Dt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function S0(r,t){return(r.maskEyes-.62*Math.max(0,r.maskEyes-1))*(1+.106*r.maskOdd*t)}var m4=Dt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."],wizardHat:[0,"Wizard hat",0,3.8,.01,"m","Float a soft felt hat on the pool. Set the brim diameter to zero to lift it out. Place it over open water."],wizardHatX:[-1.5,"Hat X",-8,8,.01,"m","Centre the drift path left or right in the pool."],wizardHatZ:[3.4,"Hat Z",-3,12,.01,"m","Move the hat away from the falls toward the near bank."],wizardHatYaw:[12,"Hat turn",-180,180,.1,"\xB0","Rotate the hat and its brass brooch around the crown."],wizardHatDrift:[.45,"Hat drift",0,1.8,.01,"m","Widen the slow eddy around the mooring. At zero, the brim still rises and dips with the waves."],wizardHatHue:[255,"Felt hue",0,360,1,"\xB0","Dye the cloth while keeping the gold piping, leather band and brooch."],wizardHatGem:[.9,"Moonstone",0,4,.01,"\xD7","Light the stone in the brass clasp. Its halo falls across the brim and water."]});var g4=Array(12).fill(0);var{defaults:b4,controls:_4,advice:v4}=Dt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Put a lantern on the skiff\u2019s forward deck and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var Gm=Math.PI/180,Is=r=>r.tideYaw*Gm,Ls=r=>[r.tideX,(1.79-r.tideDraft)*r.tideWheel,r.tideZ];function w0(r){return r.jetty?[1.1+.72*r.skiff,.34+1.78*r.skiff]:[0,0]}var T0={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},Ic={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},A0=.47,E0=r=>[-.72-4.31*r,3.21*r],Yo=(r,t,e)=>e>-3.26&&Math.abs(t+.72)<8*r,Kn={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},w4=2*Math.PI/Kn.cams,P0=Kn.roller+Kn.half;var T4=Math.PI/30;var A4=-Math.acos((-Kn.y-P0)/Kn.radius),Wm=Math.hypot(Kn.x,Kn.y+Kn.radius),C0=Math.sqrt(Wm**2-P0**2);var E4=new Float32Array(28);var I4=Dt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...T0,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var L4=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...Ic}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...Ic,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var N4=Dt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});function Xm(r){let t=new DataView(r.buffer,r.byteOffset,r.byteLength),e=[],n=0,i=0,s=0;for(;n<r.byteLength;){let l=t.getUint32(n,!0),h=t.getUint32(n+4,!0);e.push({base:i,count:l,start:s,length:h}),i+=l,s+=h,n+=8+l*16+h*2,n+=n%4}let c=new Float32Array(i*8),a=new Uint32Array(s);n=0;for(let{base:l,count:h,start:f,length:u}of e){n+=8;for(let o=0;o<h;o++)for(let d=0;d<8;d++)c[(l+o)*8+d]=t.getInt16(n,!0)/(d<3?8192:d<6?32767:16384),n+=2;for(let o=0;o<u;o++,n+=2)a[f+o]=l+t.getUint16(n,!0);n+=n%4}return{meshes:e,vertices:c,indices:a}}var Dc=Lc.default instanceof Uint8Array?Xm(Lc.default):void 0;function I0(r){Dc=r}function qm(){if(!Dc)throw Error("Landscape scans have not loaded.");return Dc}var Ds=r=>[r,r,r],R0=new WeakMap;function Ym(r){let t=R0.get(r);return t||(t=a0(r),R0.set(r,t)),t}function L0(r,t){let e=qm(),{meshes:n,vertices:i,indices:s}=e,c=ir(r),a=r.cityBasin>0||r.citySluice>0||Li(r),l=c&&!a&&Ym(e),h=n.map(()=>[]),f=r.region==="Cavern",u=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(r.region),o=Math.round(r.terrainSeed),d=68072+Math.imul(o,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new En,y=new Z,g=new Float32Array(Math.max(...n.map(S=>S.count))*3),x=!0;function _(S,w,A,C,E=0,R=0,P=!0,I=0){if(a&&S<5)return;if(c&&!r.foliage&&S>=5){p(),p();return}if(r.oreForge&&S<5&&Yo(r.oreForge,w[0],w[2]))return;x&&S<5&&w[2]>-3.8&&r.region!=="Cavern"&&(A=[A[0]*r.rockWidth,A[1]*r.rockHeight,A[2]*r.rockWidth],R+=Math.sign(w[0])*r.rockTilt*.5);let L=n[S];if(m.makeRotationFromEuler(new tr(E,C,R,"YXZ")).scale(y.fromArray(A)).setPosition(w[0],typeof w[1]=="number"?w[1]:0,w[2]),typeof w[1]!="number"){let U=m.elements,H=1/0,z=-1/0;for(let q=0;q<L.count;q++){let W=(L.base+q)*8,$=U[1]*i[W]+U[5]*i[W+1]+U[9]*i[W+2];H=Math.min(H,$),z=Math.max(z,$)}U[13]=-r.depth-z+Math.min(r.depth*.74,(z-H)*(1-w[1].embed))}let F=.74+p()*.45,N=p()*6.28;if(S<5&&c&&l){let U=l.get(L.start).clone().applyMatrix4(m);if(U.max.x>nt-c.width&&U.min.x<nt+c.width&&U.max.z>c.start&&U.min.z<c.end)return}let k=m.elements,O=S===0?3:S<5?5:S<7?7:S<9?8:9;if(h[S].push(k[0],k[4],k[8],k[12],k[1],k[5],k[9],k[13],k[2],k[6],k[10],k[14],O,I,F,N),!(O>5||!P)){for(let U=0;U<L.count;U++)y.fromArray(i,(L.base+U)*8).applyMatrix4(m).toArray(g,U*3);t.addIndexed(g,s,L.base,L.start,L.length)}}let v=(S,w)=>Xr(r,S,w);{for(let S of[-1,1]){for(let w=0;w<4;w++){let A=w===0&&r.region==="Power station"?-6.6:-4.65+w*3.64,C=u?1.4:3.3+p()*1.85;_(0,[v(S*(5.95+p()*.56)-.64,A),C*.57-.65,A],[2.25,C*.76,1.68],-S*1.56+p()*.3,0,S*.14)}for(let w=0;w<22;w++){let A=w*.56-3.6,C=v(S*(4.02+p()*.94+Math.sin(A)*.4)-.56,A);if(r.fire&&Math.hypot(Ge.x-C,Ge.z-A)<2.6)continue;let E=.52+p()**2*1.16;_(1+w%4,[C,E*.24-.13,A],[E,E*.74,E],p()*6.28,p()*.45)}}if(r.region!=="Mud flats"||r.flow>0){let S=r.region==="Power station"?-6.62:-4.62;for(let w=0;w<4;w++)_(0,[-4.9+w*2.84,2.55,S],[1.43,2.74,1.27],.04*w)}if((r.region!=="Mud flats"||r.flow>0)&&_(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),o)for(let S of[-1,1]){let w=2.6+p()*4.6,A=2.8+p()*1.1;for(let C=0;C<4;C++){let E=w+(p()-.5)*3.6,R=v(-.6+S*(A+p()-.5),E),P=(C===0?1.25:.3+p()*.55)*(.6+p()*.6);_(C+1,[R,-P*p()*.8,E],[P,P*.72,P*1.16],p()*6.28)}}else{_(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),_(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),_(1,[f?3.64:1.88,f?-.65:-.16,3.33],[.68,.55,.61],1.9),_(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),_(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let S of[-1,1])_(2,[S<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],S*2.43)}for(let S=0;S<45;S++){let w=p()*7-4,A=1+p()*10,C=.12+p()*.31;_(2,[w,{embed:.27+p()*.29},A],Ds(C),S*3.8)}}x=!1;let b=r.shelter==="Deep cave"||r.shelter==="Landscape"&&f;if(r.fire||b||r.shelter==="Rock shelter"){let{x:S,y:w,z:A}=Ge;_(3,[S-.75,w-1.14,A-.04],[2.22,.99,1.96],1.67),(b||r.shelter==="Rock shelter")&&(_(0,[S-1.15,w+1.06,A-2.4],[1.62,1.64,.88],.42),_(0,[S-2.6,w+1.08,A-.1],[2.11,1.8,.86],1.55),b&&_(2,[S-2.61,w-.26,A+.45],[1.28,.57,.91],1.8))}{for(let S of[-1,1])for(let w=0;w<4;w++){let A=7.85+w*.43,C=S*(2.98+w*.23)-.6,E=v(C,A);_(2,[E,-.24,A],Ds(.94),w*2.21);let R=rr(t,E,A,"fern",r,17,void 0,c);R&&_(5,[R.x,R.y-.11,R.z],Ds(1.47+w*.25),w*1.61,.26,S*.28,!1,-.14-.23*w)}for(let S=0;S<235;S++){let w=S%2===0?-1:1,A=p()*13-3.86,C=r.plantLayout==="Waterside"?2.44:2.91,E=r.plantLayout==="Waterside"?1.6:2.11,R=v(-.61+w*(C+p()*E),A),P=S%5===0,I=rr(t,R,A,P?"shrub":"fern",r,5,void 0,c);if(!I)continue;let L=P?7+S%2:S%4===0?9:5+Math.floor(p()*2),F=(P?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*I.y)),N=Rs(p()*.97,I.x,I.z,r.plantLayout);_(L,[I.x,I.y-.094*F,I.z],Ds(F),S*2.4,-.16*I.dz,.12*w+.18*I.dx,!1,N)}for(let S of[-1,1])for(let w=0;w<15;w++){let A=p()*9-5.3,C=v(S*(4.62+p()*1.32)-.75,A),E=rr(t,C,A,"shrub",r,9,void 0,c);E&&_(7+w%2,[E.x,E.y-.17,E.z],Ds(.9+p()*1.04),p()*6.28,.06,S*.3,!1,p()*.85)}}let M=[],T=[];for(let[S,w]of h.entries())w.length&&(M.push({...n[S],first:T.length/16,instances:w.length/16,plant:S>=5}),T.push(...w));return{draws:M,values:new Float32Array(T)}}var pw=64*512;var D0=24,qt=256,Fc=160,qr=.05,Zo=-5,Nc=-7;var jo=class r{branches;face;rocks;heights=new Float32Array(qt*qt);dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,n=D0,i=2.4,s=!1){this.dx=n/qt,this.origin=D0/2/this.dx,this.heights.fill(-i),s&&(this.face=new Float32Array(Fc*Fc).fill(-1)),this.add(t,e)}copy(){let t=new r(new Float32Array,0,this.dx*qt,0);return t.heights.set(this.heights),t.branches=this.branches,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let n=0;n<e*8;n+=24){let i=t[n+6];i!==0&&i!==4||this.triangle(t,n,n+8,n+16)}}addIndexed(t,e,n,i,s){this.ridges=void 0,this.bed=void 0;for(let c=i;c<i+s;c+=3)this.triangle(t,(e[c]-n)*3,(e[c+1]-n)*3,(e[c+2]-n)*3)}triangle(t,e,n,i){let s=t[e],c=t[e+1],a=t[e+2],l=t[n],h=t[n+1],f=t[n+2],u=t[i],o=t[i+1],d=t[i+2];this.face&&Math.min(s,l,u)<3&&Math.max(s,l,u)>Zo&&Math.min(a,f,d)<1&&Math.max(a,f,d)>-3.2&&Math.max(c,h,o)<4&&Math.max(c,h,o)>0&&this.raster(this.face,Fc,(s-Zo)/qr,c,(a-c-Nc)/qr,(l-Zo)/qr,h,(f-h-Nc)/qr,(u-Zo)/qr,o,(d-o-Nc)/qr),this.raster(this.heights,qt,s/this.dx+qt/2,c,a/this.dx+this.origin,l/this.dx+qt/2,h,f/this.dx+this.origin,u/this.dx+qt/2,o,d/this.dx+this.origin)}raster(t,e,n,i,s,c,a,l,h,f,u){let o=Math.max(0,Math.ceil(Math.min(n,c,h))),d=Math.min(e-1,Math.max(n,c,h));if(o>d)return;let p=Math.max(0,Math.ceil(Math.min(s,l,u))),m=Math.min(e-1,Math.max(s,l,u));if(p>m)return;let y=(c-n)*(u-s)-(l-s)*(h-n);if(!(Math.abs(y)<1e-8))for(let g=p;g<=m;g++)for(let x=o;x<=d;x++){let _=((x-n)*(u-s)-(g-s)*(h-n))/y,v=((c-n)*(g-s)-(l-s)*(x-n))/y;if(_<0||v<0||_+v>1)continue;let b=g*e+x;t[b]=Math.max(t[b],i+_*(a-i)+v*(f-i))}}at(t,e){let n=Math.round(t/this.dx)+qt/2,i=Math.round(e/this.dx+this.origin);return n<0||i<0||n>=qt||i>=qt?-2.4:this.heights[n+i*qt]}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let i=this.heights;for(let s=0;s<i.length;s++){let c=s%qt<qt-1?s+1:s,a=s<i.length-qt?qt:0;e[s]=Math.min(0,Math.max(i[s]??0,i[c]??0,i[s+a]??0,i[c+a]??0))}}let n=this.dx*(t?1.8:2.4);for(let i=0;i<qt;i++){let s=qt*i;for(let c=s+1;c<s+qt;c++)e[c]=Math.max(e[c],e[c-1]-n);for(let c=s+qt-2;c>=s;c--)e[c]=Math.max(e[c],e[c+1]-n)}for(let i=qt;i<e.length;i++)e[i]=Math.max(e[i],e[i-qt]-n);for(let i=e.length-qt-1;i>=0;i--)e[i]=Math.max(e[i],e[i+qt]-n);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,n,i){let s=e/this.dx+qt/2-i,c=n/this.dx+this.origin-i,a=Math.max(0,Math.min(qt-1,s)),l=Math.max(0,Math.min(qt-1,c)),h=Math.min(qt-2,Math.floor(a)),f=Math.min(qt-2,Math.floor(l)),u=a-h,o=l-f,d=h+f*qt,p=t[d]*(1-u)+t[d+1]*u,m=t[d+qt]*(1-u)+t[d+qt+1]*u;return p*(1-o)+m*o-(Math.abs(s-a)+Math.abs(c-l))*2.4*this.dx}normal(t,e){return new Z(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var Zr=384,F0=6,Yr=.025,vw=20*Zr,Mw=10*Zr,Sw=12*Zr;function N0(r,t){let e=Math.floor(t/Zr),n=new Float32Array(e*F0);for(let i=0;i<e;i++){let s=i*Zr*8,c=1/0,a=1/0,l=1/0,h=-1/0,f=-1/0,u=-1/0;for(let d=s;d<s+Zr*8;d+=8){if(r[d+6]!==0||r[d+7]<0){c=1/0;break}let p=r[d],m=r[d+1],y=r[d+2];c=Math.min(c,p),a=Math.min(a,m),l=Math.min(l,y),h=Math.max(h,p),f=Math.max(f,m),u=Math.max(u,y)}if(c>h)continue;let o=i*F0;n[o]=c-Yr,n[o+1]=a-Yr,n[o+2]=l-Yr,n[o+3]=h+Yr,n[o+4]=f+Yr,n[o+5]=u+Yr}return n}var Zm=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function k0(r,t){let i=(l,h,f,u,o,d,p=1)=>{let m=Math.min(.12,f*.32),y=Math.min(m*.32,(d-o)*.2);function g(b,M,T=1){let S=(f-M)*T,w=(u-M)*T,A=m*T;return[[l-S+A,b,h+w],[l+S-A,b,h+w],[l+S,b,h+w-A],[l+S,b,h-w+A],[l+S-A,b,h-w],[l-S+A,b,h-w],[l-S,b,h-w+A],[l-S,b,h+w-A]]}let x=g(o,0),_=g(d-y,0,p),v=g(d,y,p);for(let[b,M]of Zm)t(x[b],x[M],_[M],4,.67),t(x[b],_[M],_[b],4,.67),t(_[b],_[M],v[M],4,.88),t(_[b],v[M],v[b],4,.88),t([l,d,h],v[b],v[M],4,.92),t([l,o,h],x[M],x[b],4,.56)};if(i(-.52,3.14,1.34,.94,-r.depth-.2,.28),i(-.52,3.14,1.21,.81,.28,.41),i(-.52,3.14,1.03,.6,.41,1.33),i(-.52,3.14,1.11,.66,1.33,1.4),i(-.52,3.14,1.22,.74,1.4,1.56),r.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;i(h,2.56,.13,.14,.26,1.96),i(h,2.56,.16,.17,1.96,2.05)}return}function s(l,h,f,u,o){let d=(m,y,g)=>[-.52+Math.cos(y)*m,l+Math.sin(y)*m,g];function p(m,y,g,x,_){t(m,y,g,4,_),t(m,g,x,4,_)}for(let m=0;m<o;m++){let y=m*u/o,g=(m+1)*u/o,x=2.744,_=2.394,v=S=>d(f,S,x-.033),b=S=>d(h,S,x-.033),M=S=>d(h+.035,S,x),T=S=>d(f-.04,S,x);p(M(y),T(y),T(g),M(g),m%2?.75:.87),p(b(y),M(y),M(g),b(g),.89),p(T(y),v(y),v(g),T(g),.97),p(d(f,y,_),d(f,g,_),v(g),v(y),.83),p(d(h,g,_),d(h,y,_),b(y),b(g),.52),p(d(f,y,_),d(h,y,_),d(h,g,_),d(f,g,_),.63)}}let c=r.altarForm==="Twin spires",a=r.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;i(h,2.56,.245,.242,.255,.53),i(h,2.56,.21,.201,.53,.65),i(h,2.56,.17,.184,.65,1.66),i(h,2.56,.227,.218,1.66,1.79);let f=-.52+l*.766;i(f,3.717,.081,.106,.405,1.33),i(f,3.726,.116,.122,.41,.498),i(f,3.726,.116,.122,1.238,1.33),!a&&(c?(i(h,2.56,.17,.171,1.79,2.495,.72),i(h,2.56,.141,.144,2.495,2.59),i(h,2.56,.129,.131,2.59,2.982,.054),i(-.52+l*.68,2.59,.17,.16,1.56,1.889),i(-.52+l*.68,2.59,.181,.171,1.889,1.965),i(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(i(h,2.56,.154,.15,1.79,2.536),i(h,2.56,.239,.212,2.536,2.65)))}a?(s(1.79,.93,1.251,Math.PI,21),i(-.52,2.56,.135,.23,2.717,3.112,1.25)):c||(s(2.102,.362,.553,2*Math.PI,28),i(-.52,2.56,1.358,.229,2.65,2.783),i(-.52,2.56,1.201,.218,2.783,2.885),i(-.52,2.56,.51,.205,2.885,2.997,.64))}var kc=-1,U0=-2,sr=10,Jo=12,Fs=12,Uc=1.35,B0=2.2,Ns=class{constructor(t,e,n){this.vertices=t;this.side=e;this.scale=n;this.width=2*sr*n,this.near=e?-Uc:B0,this.depth=new Float32Array(this.width*Jo*n).fill(-Fs),this.faces=new Int32Array(this.depth.length).fill(kc)}vertices;side;scale;width;depth;near;faces;add(t,e){let n=this.vertices,i=this.side?2:0,s=(n[t+i]+sr)*this.scale,c=(n[t+i+8]+sr)*this.scale,a=(n[t+i+16]+sr)*this.scale,l=Math.max(0,Math.ceil(Math.min(s,c,a))),h=Math.min(this.width-1,Math.max(s,c,a));if(l>h)return;let f=n[t+1]*this.scale,u=n[t+9]*this.scale,o=n[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(f,u,o))),p=Math.min(Jo*this.scale-1,Math.max(f,u,o));if(d>p)return;let m=this.side?-this.side:1,y=n[t+2-i]*m,g=n[t+10-i]*m,x=n[t+18-i]*m,_=(c-s)*(o-f)-(a-s)*(u-f);if(!(Math.abs(_)<1e-7))for(let v=d;v<=p;v++)for(let b=l;b<=h;b++){let M=((b-s)*(o-f)-(a-s)*(v-f))/_,T=((c-s)*(v-f)-(b-s)*(u-f))/_;if(M<0||T<0||M+T>1)continue;let S=y+M*(g-y)+T*(x-y),w=v*this.width+b;S>this.near||S<=this.depth[w]||(this.depth[w]=S,this.faces[w]=e?U0:t)}}point(t,e){let n=t%this.width/this.scale-sr,i=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],i,n):e.set(n,i,this.depth[t])}sample(t,e){let n=Math.floor((t+sr)*this.scale),i=Math.floor(e*this.scale);if(n<0||i<1||n+1>=this.width||i+1>=Jo*this.scale)return;let s=this.vertices,c=this.side?2:0,a=-Fs,l=kc;for(let d=0;d<4;d++){let p=this.faces[(i+(d>>1))*this.width+n+(d&1)];if(p===U0)return;if(p===kc||p===l)continue;let m=s[p+c],y=s[p+1],g=s[p+c+8]-m,x=s[p+9]-y,_=s[p+c+16]-m,v=s[p+17]-y,b=g*v-_*x,M=((t-m)*v-_*(e-y))/b,T=(g*(e-y)-(t-m)*x)/b;if(M<-1e-6||T<-1e-6||M+T>1.000001)continue;let S=s[p+2-c],w=S+M*(s[p+10-c]-S)+T*(s[p+18-c]-S),A=this.side?-this.side*w:w;A>a&&A<=this.near&&(a=A,l=p)}if(l<0)return;let h=this.side?new Z(-this.side*a,e,t):new Z(t,e,a),f=new Z().fromArray(s,l),u=new Z().fromArray(s,l+8).sub(f).cross(new Z().fromArray(s,l+16).sub(f)).normalize(),o=this.side?-this.side*u.x:u.z;if(!(Math.abs(o)<.26))return o<0&&u.negate(),{p:h,n:u,face:l,lift:0,prop:s[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}step(t,e,n){let i=this.horizontal(t.p),s=n*this.horizontal(e),c=n*e.y,a=this.sample(i+s,t.p.y+c);if(!a||a.prop!==t.prop||a.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(a.p);if(l<.45*n**2||l>2.25*n**2)return;let h=this.sample(i+.5*s,t.p.y+.5*c);if(!h||h.prop!==t.prop)return;let f=h.p.sub(t.p.clone().lerp(a.p,.5));if(!(f.lengthSq()>.026**2))return a.lift=1.1*Math.max(0,f.dot(h.n)),a}};function jm(r,t,e,n,i){let s=e?-1:1,c=.118+.053*i(),a=(n?10:16)*c,l=.7*(i()-.5),h=.26+.23*i(),f=[];for(let g=0;g<(n?30:64);g++){let x=g===0?2*c:i()*a,_=l*x+(.24+h*x)*(i()*2-1),v=r.sample(r.horizontal(t.p)+_,t.p.y+s*x);if(!v||v.prop!==t.prop)continue;let{p:b}=v,M=.35+1.4*Go(b.x,b.y,b.z);f.push({p:b,weight:M,nearest:-1,d2:(c*5.6)**2})}let u=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],o=[],d=new Z,p=n?16:32,m=0;for(let g=0;g<(n?11:19)&&u.length<p;g++){let x=u.length;for(let _ of f){if(!_.d2)continue;for(let b=m;b<x;b++){let M=_.p.distanceToSquared(u[b].p);M<_.d2&&(_.nearest=b,_.d2=M)}if(_.d2<=(1.29*c)**2){_.d2=0;continue}let v=_.nearest;v<0||u[v].children.length===2||(o[v]??=new Z,o[v].addScaledVector(d.subVectors(_.p,u[v].p),_.weight/Math.sqrt(_.d2)))}for(let _=0;_<x&&u.length<p;_++){let v=o[_];if(!v||v.lengthSq()<1e-10)continue;let b=u[_],M=b.children.length>0;v.normalize(),!M&&b.parent>=0&&v.addScaledVector(d.subVectors(b.p,u[b.parent].p).normalize(),.44),v.y+=e?-.29:.16,v.projectOnPlane(b.n).normalize();let T=r.step(b,v,c);if(v.set(0,0,0),!T||u.some(E=>T.p.distanceToSquared(E.p)<(.71*c)**2))continue;let{x:S,y:w,z:A}=T.p,C=M?1+Math.floor(61*i()**(.81+.47*Go(S,w,A))):0;b.lift=Math.max(b.lift,T.lift),b.children.push(u.length),u.push({...T,parent:_,depth:b.depth+1,children:[],gate:C,mass:1})}if(u.length===x)break;m=x}if(u.length<(n?4:6))return;let y=new Uint8Array(u.length);for(let g=u.length-1;g>0;g--){let x=u[g];u[x.parent].mass+=x.mass,y[x.parent]=Math.max(y[x.parent],1+y[g])}for(let g=1;g<u.length;g++){let x=u[g],_=u[x.parent];if(x.gate=Math.max(Math.min(x.gate,62-y[g]),_.gate?_.gate+1:0),!e||n||x.mass<3||g%2&&x.depth>2&&x.children.length===1)continue;let v=d.subVectors(x.p,_.p).normalize(),b=new Z().crossVectors(x.n,v).multiplyScalar(g&2?1:-1);b.addScaledVector(v,.84+.57*Math.cos(g*13.41)).normalize();let M=r.step(x,b,Math.min(.2,c*(1.19+.32*Math.sin(g*5.13))));M&&!u.some(T=>T.p.distanceToSquared(M.p)<(.42*c)**2)&&(x.hold=M)}return u}var Jm=[10,14,32,100,101,155,220],Km=(r,t,e)=>{if(t<0||r===Gr||r===Vr)return;if(r===0)return"support";let n=Math.round(t);if(r===5.125)return n>=92&&n<=95||n>=164&&n<=170?void 0:Jm.includes(n)?"support":"mask";if(!(r!==4&&Math.floor(r)!==6)&&!(r>=6+17/256&&r<=6+19/256))return r===6.4375||e&&(n===4||n>=6)?"mask":"support"};function $m(r){if(r.length<=Ec)return r;let t=Ec/2,e=Array.from({length:4},()=>[]),n=i=>e[2*Number(i.prop)+Number(i.root)];for(let i of r.slice(t)){let{p:s,n:c}=i.joints[0],a=.05*(s.z+1)**2+.04*(s.y-3.72)**2+.09*(Math.abs(s.x+.72)-3.6)**2,l=.6+.4*Math.max(0,c.z),h=(.36+.014*i.joints.length)*l/(1+a);n(i).push({plant:i,score:h})}for(let i of e)i.sort((s,c)=>s.score-c.score);return r.map((i,s)=>s<t?i:n(i).pop().plant)}function O0(r,t,e,n=Km){let i=e?9:16,s=new Ns(r,0,i),c=new Ns(r,1,i),a=new Ns(r,-1,i),l=[s,c,a],h=t.region==="Power station";for(let v=0;v<r.length;v+=24){let b=n(r[v+6],r[v+7],h);if(!b)continue;let M=r[v+1],T=r[v+9],S=r[v+17];if(Math.max(M,T,S)<=0||Math.min(M,T,S)>=Jo)continue;let w=Math.min(r[v],r[v+8],r[v+16]),A=Math.max(r[v],r[v+8],r[v+16]);if(A<-Fs||w>Fs)continue;let C=Math.min(r[v+2],r[v+10],r[v+18]);if(Math.max(r[v+2],r[v+10],r[v+18])<-Fs||C>sr)continue;let R=b==="mask";C<=B0&&s.add(v,R),A>=Uc&&c.add(v,R),w<=-Uc&&a.add(v,R)}let f=[],u=[],o=[],d=[],p=new Z;for(let[v,b]of l.entries())for(let M=0;M<b.faces.length;M+=7){let T=b.faces[M];if(T<0)continue;let S=r[T+6]?u:f,w=M*3+v;S.push(w),b.point(M,p),S===u?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(w):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&o.push(w)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),y=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),g=[],x=e?32:Vo,_=[0,0];for(let v=0;v<x*8&&g.length<x;v++){let b=u.length&&(v%2||!f.length),M=b?d:o,T=M.length&&v%5?M:b?u:f;if(!T.length)break;let S=T[Math.floor(y()*T.length)],w=l[S%3];w.point(Math.floor(S/3),p);let A=w.sample(w.horizontal(p),p.y);if(!A||g.some(({joints:I})=>I[0].p.distanceToSquared(A.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&y()<.8||!A.prop&&y()>.24+1.1*Go(p.x,p.y,p.z))continue;let C=_[+A.prop],E=C%2===1,R=jm(w,A,E,e,y);if(!R)continue;_[+A.prop]=C+1;let P=(.002+.61803398875*Math.floor(C/2))%1;g.push({joints:R,prop:A.prop,root:E,priority:P,phase:y()})}return $m(g)}function On(r,t,e){return{p:r.toArray(),code:Math.round(t*63)<<11|Math.round(e*127)<<17}}function H0(r,t,e){let{x:n,y:i,z:s}=r.divideScalar(r.manhattanLength()||1),c=s>=0?n:(1-Math.abs(i))*(n<0?-1:1),a=s>=0?i:(1-Math.abs(n))*(i<0?-1:1);return Math.round((.5+.5*c)*t)+(1+t)*Math.round((.5+.5*a)*e)}function or(r,t,e,n,i,s){let c=e.clone().projectOnPlane(t).normalize(),a=t.clone().cross(c),l=[];for(let h=0;h<i;h++){let f=2*Math.PI*h/i,u=c.clone().multiplyScalar(Math.cos(f)).addScaledVector(a,Math.sin(f)),o=r.clone().addScaledVector(u,n);if(s!==void 0){let d=1+.13*Math.cos(3*f+s)+.08*Math.sin(5*f-s),p=Math.sin(f)*1.16,m=Math.cos(f)*.76;o.copy(r).addScaledVector(c,m*n*d).addScaledVector(a,p*n*d),u.copy(c).multiplyScalar(m/.76**2).addScaledVector(a,p/1.16**2)}l.push({p:o.toArray(),code:H0(u,63,63)<<11})}return l}function Qm(r,t,e,n){let i=r.hold,s=i.p.clone().sub(t).normalize(),c=Math.min(.016,e*.46),a=s.clone().cross(r.n).normalize(),l=Math.sin(6.2*t.y+4.3*t.z),h=t.clone().lerp(i.p,.37).addScaledVector(r.n,c*.63+i.lift).addScaledVector(a,c*1.55*l),f=t.clone().lerp(i.p,.71).addScaledVector(r.n,c*.32+i.lift).addScaledVector(a,c*(l-.78)),u=t.toArray(),o=(m,y,g)=>n(m,y,g,u),d=or(h,s,r.n,c*.69,4),p=or(f,s,i.n,c*.35,4);ks(or(t,s,r.n,c,4),d,o),ks(d,p,o),ks(p,or(i.p,s,i.n,c*.07,4),o)}function ks(r,t,e,n=r){for(let i=0;i<r.length;i++){let s=(i+1)%r.length,c=r[i],a=r[s],l=n[i].p,h=n[s].p;e(c,a,t[i],l,h,l),e(t[i],a,t[s],l,h,h)}}function t1(r,t,e,n,i,s,c){let a=e.clone().sub(n).projectOnPlane(i);if(a.lengthSq()<.14)return;a.multiplyScalar(.125*r.distanceTo(t)).clampLength(0,.01);let l=r.clone().lerp(t,.5).add(a),h=t.clone().sub(r).normalize(),f=or(l,h,i,s,8,c);for(let u of f)u.code|=1<<23;return f}var e1=[[1,.06],[2,.6],[3,.95],[4,1],[5,.86],[6,.65],[7,.31]],n1=[[3,.93],[5,.8]],Fi=new Z(0,1,0);function z0(r,t,e,n,i,s){let c=t.n,a=Fi.clone().cross(c).normalize().multiplyScalar(e).addScaledVector(c,.42+.92*n()).addScaledVector(Fi,1.52*n()-.61);a.addScaledVector(c,Math.max(0,.39-a.dot(c))).normalize();let l=(.145+.115*n())*(t.children.length?1:.81),h=a.clone().cross(c).normalize().applyAxisAngle(a,n()*1.15-.575),f=l*(.23+.19*n()),u=.1+n()*.22,o=e*(.69-3.89*u),d=r.toArray(),p=new Z,m=new Z;function y(M){let T=M/8;return p.copy(a).addScaledVector(Fi,.28-1.02*T).addScaledVector(c,Math.PI*u*Math.cos(T*Math.PI)),m.copy(h).applyAxisAngle(a,o*(T-.49)),T}function g(M,T,S){let w=m.clone().addScaledVector(c,-.43*S).cross(p);return{p:M.toArray(),code:T*3+1+S<<11|H0(w,15,15)<<16}}y(0);let x=g(r,0,0),_=x,v=x;for(let[M,T]of i?n1:e1){let S=y(M),w=.15*Math.sin(11.31*u+3.34*S),A=.12*Math.sin(49*l+19*S),C=T*(1+A+(S-.5)*(u-.21)*3.4),E=r.clone().addScaledVector(a,S*l).addScaledVector(Fi,l*S*(.28-.51*S)).addScaledVector(m,f*w*C).addScaledVector(c,l*u*Math.sin(S*Math.PI)),R=g(E,M,0),P=E.addScaledVector(c,-.23*f*C),I=g(P.clone().addScaledVector(m,-(1+w)*f*C),M,-1),L=g(P.addScaledVector(m,(1-w)*f*C),M,1);x!==_&&(s(x,_,I,d),s(_,v,L,d)),s(_,R,I,d),s(_,L,R,d),x=I,v=L,_=R}y(8);let b=g(r.clone().addScaledVector(a,l).addScaledVector(Fi,-.23*l),8,0);s(x,_,b,d),s(_,v,b,d)}function i1(r,t,e,n){let i=r.toArray(),s=.042+e()*.038,c=t.clone().addScaledVector(Fi,e()-.3).applyAxisAngle(Fi,Math.sin(s*315)*.34).normalize(),a=Fi.clone().cross(c).normalize(),l=c.clone().cross(a),h=r.clone().addScaledVector(c,s*1.61),f=On(h,.17,.5),u=e()*Math.PI,o=On(h.clone().addScaledVector(c,s*.27),.24,.5),d=p=>On(h.clone().addScaledVector(c,s*.13).addScaledVector(a,s*.226*Math.cos(p)).addScaledVector(l,s*.226*Math.sin(p)),.31,.2);n(On(r.clone().addScaledVector(a,-.006),0,0),On(r.clone().addScaledVector(a,.006),0,1),f,i);for(let p=0;p<5;p++){let m=u+p*Math.PI*.4,y=a.clone().multiplyScalar(Math.cos(m)).addScaledVector(l,Math.sin(m)),g=s*(1+.11*Math.sin(2*m)),x=s*(.39+.18*Math.sin(m)),_=y.clone().cross(c).multiplyScalar(s*.415),v=h.clone().addScaledVector(y,g*.55).addScaledVector(c,x),b=On(v.clone().sub(_),.6,0),M=On(v.clone().add(_),.6,1),T=On(v.addScaledVector(c,-.17*s),.5,.5),S=h.clone().addScaledVector(y,g*.85).addScaledVector(c,x*1.12);n(f,b,T,i),n(f,T,M,i);let w=On(S.clone().addScaledVector(_,-.74),.91,.11),A=On(S.clone().addScaledVector(_,.78),.91,.89),C=On(S.addScaledVector(y,g*.16).addScaledVector(c,-s*.14),1,.5);n(b,w,T,i),n(T,w,C,i),n(T,C,A,i),n(T,A,M,i);let E=d(m-Math.PI*.2),R=d(m+Math.PI*.2);n(f,E,R,i),n(o,E,R,i);let P=h.clone().addScaledVector(y,s*.135).addScaledVector(c,s*.34);n(E,o,On(P,.23,1),i)}}function V0(r,t,e){let n=0;return r.map(({joints:i,prop:s,root:c,priority:a,phase:l},h)=>{let f=Math.floor(l*4294967296),u=()=>(f=Math.imul(f,1664525)+1013904223>>>0,f/4294967296),o=t?3:c?8:4,d=i.map((b,M)=>(c?.0114:.0042)*Math.sqrt(b.mass)*(.8+.36*l)*(M?b.children.length?1:.21:.34)),p=i.map((b,M)=>{let T=c?8e-4+.46*d[M]:.002+.66*d[M];return b.p.clone().addScaledVector(b.n,M?T+b.lift:-1.13*d[M])}),m=i.map((b,M)=>{let T=b.children[0]??M,S=b.parent<0?M:b.parent;return p[T].clone().sub(p[S]).normalize()}),y=i.map((b,M)=>{let T=c?6.28*l+.21*b.depth:void 0;return or(p[M],m[M],b.n,d[M],o,T)}),g=[],x=0;for(let b=1;b<i.length;b++){let M=i[b];x=Math.max(x,M.depth);let T=M.parent,S=i[T].children[1]===b,w=M.depth-1|M.gate<<5;S&&g.push(w|M.mass<<11);let A=(F,N=w)=>(k,O,U,H,z=H,q=H)=>{e(k.p,O.p,U.p,F+h/Vo,[k.code|N,O.code|N,U.code|N],H,z,q),n+=3},C=p[b],E=p[T],R=S?or(E,C.clone().sub(E).normalize(),i[T].n,Math.min(d[T],d[b]*1.13),o):y[T],P=A(c?23:20),I=c&&!t&&!S&&T?t1(E,C,m[T],m[b],M.n,.5*(d[T]+d[b]),6.28*l+.21*(M.depth-.5)):void 0;if(I&&ks(R,I,P),ks(I??R,y[b],P,R),M.hold&&Qm(M,C,d[b],A(23,w+1+(M.gate?32:0))),c)continue;let L=b%2?1:-1;z0(C,M,L,u,t,A(21)),!t&&(M.children.length===0||u()<.42)&&z0(C,M,-L,u,!1,A(21)),!M.children.length&&!t&&i1(C,M.n,u,A(22))}let{p:_,n:v}=i[0];return{x:_.x,y:_.y,z:_.z,nx:v.x,ny:v.y,nz:v.z,prop:s,root:c,priority:a,phase:l,depth:x,forks:Uint16Array.from(g),end:n}})}var r1=[],s1=[],Bc=1/Math.hypot(.45,.85);function o1(r,t){let e=t?s1:r1;return e[r]??=Array.from({length:r},(n,i)=>{let s=i+1===r,c=(i+1)/r,a=Math.round(24*c)<<18,l=t?1-.94*Math.max(0,(c-.35)/.65)**1.6:s?0:Math.sin(Math.PI*c)**.74*(r>4&&i%2?.78:1),h=s?0:Math.min(1,.092*(1-c)+1.07*Math.sin(Math.PI*c));return{breadth:l,envelope:h,left:a,right:a+((s&&!t?1:2)<<16)}}),e[r]}function G0(r,t){let e=[0,0,0];function n(s,c,a,l,h,f,u,o=.2,d=3,p=!1){let m=Math.cos(c),y=Math.sin(c),g=f<10,x=f>=10&&f<11&&d===3,_=p?m*.38-y*.23:m*.56-y*.29,v=(R,P)=>{let I=a*R*(g?.39+.61*R:1),L=P*h+(p?.033*a*(m-y)*R*R:0);return[s[0]+I*m-y*L,s[1]+l*R+o*R*(1-R)+L*_*R,s[2]+I*y+m*L]},b=[m*.45*Bc,.85*Bc,y*.45*Bc],M=p?((Math.round(c*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/a))):Math.round(u*32768),T=p?.092:x?.84:g?.8:.12,S=o1(d,g),w=v(0,-T),A=v(0,T),C=p?M+(Math.round(h*T*500)<<5):M,E=C+(2<<16);for(let R=0;R<d;R++){let P=(R+1)/d,{breadth:I,envelope:L,left:F,right:N}=S[R],k=p?L:I,O=v(P,k);if(g){let z=v(R/d,0),q=v(P,0),W=1/Math.hypot(q[0]-z[0],q[1]-z[1],q[2]-z[2]);for(let $ of[0,1,2])b[$]=(q[$]-z[$])*W}e[0]=C,e[1]=E;let U=p?M+(Math.round(h*k*500)<<5):M;if(e[2]=U+N,r(w,A,O,f,e,b),!k)break;let H=v(P,-k);e[1]=U+N,e[2]=U+F,r(w,O,H,f,e,b),w=H,A=O,C=U+F,E=U+N}}function i(s,c,a,l,h,f){let u=l>=11?t?4:7:t?3:4,o=(3<<16)+Math.round(.87*32768),d=(24<<18)+o,p=[o,d,o],m=[d,d,o],y=x=>{let _=a*(1-.68*x);return Array.from({length:u},(v,b)=>{let M=2*Math.PI*b/u;return[s[0]+_*Math.cos(M),s[1]+c*x,s[2]+_*Math.sin(M)]})},g=y(0);for(let x=f>0?0:1;x<=h;x++){let _=y(f+x/h*(1-f));for(let v=0;v<u;v++){let b=(v+1)%u;r(g[v],_[v],g[b],l,p,s),r(_[v],_[b],g[b],l,m,s)}g=_}}return{blade:n,stem:i}}var a1={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var Us=Math.PI*2,Oc=2.399963,W0=r=>Array.from({length:r},(t,e)=>{let n=Us*e/r;return{theta:n,c:Math.cos(n),s:Math.sin(n)}}),c1={3:W0(3),6:W0(6)},Pe=(r,t,e,n)=>[r[0]+Math.cos(t)*e,r[1]+n,r[2]+Math.sin(t)*e];function X0(r,t,e,n,i,s,c,a){let l=[0,0,0],h=(b,M)=>1<<23|M<<21|64+Math.round((b[0]-r[0])*288)<<14|35+Math.round((b[1]-r[1])*240)<<7|64+Math.round((b[2]-r[2])*288);function f(b,M,T,S=0,w=S,A=w){l[0]=h(b,S),l[1]=h(M,w),l[2]=h(T,A),a(b,M,T,t,l)}let u=e*(.995+.063*Math.cos(3*i)),o=b=>Pe(r,i+.49*Math.sin(b*8.1+i),n*b*b*.31,b*u),d=c?s?6:4:s?12:6,p=c?5:s?15:8,m=[],y=[];for(let b=0;b<=p;b++){let M=b/p,T=o(M),S=n*Math.sin(Math.PI*M)**.51*(.91-.36*M+.055*Math.sin(18*M+i)+.033*Math.sin(32*M-i)),w=[],A=[];for(let C=0;C<d;C++){let E=i+Us*(C+.36*b+.136*Math.sin(b*4.72+C*1.92))/d,R=.093*Math.cos(1.98*E+8*M)+.062*Math.sin(E*3.34+b*1.13),P=(b+2*C)%3===0,I=(.24*Math.sin(7.1*E+b)+(P?.15:-.04))*u/p,L=b===0||b===p?T:Pe(T,E,S*((P?1.07:.9)+R),I);w.push(L),A.push(b===p?1:+(b>0&&(c&&P||R>.13)))}if(b)for(let C=0;C<d;C++){let E=(C+1)%d;if(!c&&b>1&&b<p&&(b+2*C)%3===0){let R=i+Us*(C+.36*b+.21*Math.sin(1.97*C+b))/d,P=Pe(w[C],R,n*(.117+.058*Math.cos(5*R)),u*.015);f(m[C],m[E],P,y[C],y[E],1),f(m[E],w[C],P,y[E],A[C],1),f(w[C],m[C],P,A[C],y[C],1);let I=(.012+.097*n)*(1.08-.2*M);_(P,R,I,b%2?-1:1),s&&C<3&&b%2===0&&_(P,R,I*.78,-1)}else b>1&&f(m[C],m[E],w[C],y[C],y[E],A[C]);b<p&&f(m[E],w[E],w[C],y[E],A[E],A[C])}m=w,y=A}function g(b,M,T){let S=(E,R)=>2*Math.round((E-R)*.5)+R,w=S(64+(b[0]-r[0])*288,T),A=S(35+(b[1]-r[1])*240,M>>1),C=S(64+(b[2]-r[2])*288,M&1);return 7<<21|w<<14|A<<7|C}function x(b,M,T){let S=(.143+.031*Math.sin(2.6*M))*(1-T*.48),w=.13+.32*Math.cos(2.45*M)+.73*T,A=.12*Math.sin(M*6.1),C=M+.3*Math.sin(4*M),E=U=>Pe(b,M+(C-M)*U,S*U,S*(w+.48*(1-U))*U),R=E(1),P=E(c?.5:1/3),I=Pe(P,M-1.57,.158*S,-S*A),L=Pe(P,M+1.57,.158*S,S*A),F=g(b,0,0),N=g(I,1,0),k=g(L,1,1),O=g(R,3,0);if(a(b,I,L,t,[F,N,k]),c)a(I,R,L,t,[N,O,k]);else{let U=E(.6666666666666666),H=Pe(U,C-1.57,.131*S,-.34*S*A),z=Pe(U,C+1.57,.131*S,.34*S*A),q=g(H,2,0),W=g(z,2,1);a(I,H,L,t,[N,q,k]),a(L,H,z,t,[k,q,W]),a(H,R,z,t,[q,O,W])}}function _(b,M,T,S){let w=M+S*(.64+.52*Math.sin(2.3*M)),A=T*(.84+.31*Math.sin(M*6.13+S)),C=.6*Math.cos(2.9*M),E=Pe(b,w,A*.56,A*.6),R=Pe(E,w+S*.91,A*.57,A*(.46+C)),P=w+Math.PI/2,I=Pe(b,P,.0023,0),L=Pe(E,P+S*.54,.00141,37e-5);f(b,I,L,2),f(b,L,E,2),f(E,L,R,2)}let v=c?3:s?22:7;for(let b=0;b<v;b++){let M=i+Oc*b+.19*Math.sin(7.1*b+i),T=(b+.3)*.912/v;x(o(T),M,T)}}function q0(r,t,e,n,i,s,c,a){let l=a1[r],h=l.height+(n-1.42)*l.scatter,f=i()*Us,u=r==="Low screen of green",o=8;function d(x,_,v,b){let M=x[0]===t,T=b===void 0?.74:.36,S=[],w=[];for(let A=0;A<x.length;A++){let C=A/(x.length-1),E=x[Math.max(0,A-1)],R=x[Math.min(A+1,x.length-1)],P=R[0]-E[0],I=R[1]-E[1],L=R[2]-E[2],F=b===void 0?0:I/Math.hypot(P,L),N=M&&A===1,k=_*(M&&A===2?1.08:1-T*C),O=M&&A<2?16:21,U=Math.round(24*C)<<18|3<<16|O,H=[],z=c1[v].map(({theta:q,c:W,s:$},ft)=>{if(b!==void 0){if(A)H.push(w[ft]|U);else{let Zt=b+Math.atan2(W,-$*F),me=16+Math.round(15*$/Math.sqrt(1+$*$*F*F));H.push(U|(Math.round(64*Zt/Us)&63)<<10|me<<5)}return Pe(x[A],b+Math.PI/2,k*W,k*$)}let yt=N?.48:-(W*P+$*L)/Math.max(1e-4,I),Vt=16+Math.round(15*yt/Math.sqrt(1+yt*yt));if(H.push(U|Math.round(64*ft/v)<<10|Vt<<5),N){let Zt=Math.cos(3*q+f)+.37*Math.sin(q+f);return Pe(x[A],q,_*(1.86+.62*Zt),-.008*Zt)}return Pe(x[A],q,k,0)});if(A)for(let q=0;q<v;q++){let W=(q+1)%v;s(S[q],z[q],S[W],e,[w[q],H[q],w[W]]),s(z[q],z[W],S[W],e,[H[q],H[W],w[W]])}S=z,w=H}}function p(x,_,v,b){let M=l.length*(1.21-.32*v)*(b?.91:v>.83?.83:1)*(1+.08*Math.sin(_*2.46)),T=M*(.57+.08*Math.cos(_*4.1)),S=(.16+.16*v+.18*Math.sin(_*3.21))*T,w=Pe(x,_,T,S),A=r==="Sativa"||r==="Tall stand",C=a&&v>=.6?1:a||b?2:A&&v<.67?4:3,E=(u?-.23:-.44)+.48*v+.16*Math.sin(9.5*_),R=.29*Math.sin(2*_),P=.402+1.51*l.width/l.length;d([x,w],.0049,3,_);for(let I=-C;I<=C;I++){let L=Math.abs(I)/C,F=(1-.63*L**1.49)*(1+.034*Math.sin(13*_+I*3.9)),N=M*F,k=I*(P+.051*L+.018*Math.sin(I+_)),O=a||b||L===1?4:I===0?8:6,U=E*Math.cos(k)+R*Math.sin(k)-.11*L,H=l.width*F**.79*(b||v>=.83?.82:1),z=_+k,q=.6+.16*Math.sin(2*z);c(w,z,N,N*U,H,e,1,q*N,O,!0)}}let m=[t];for(let x=0;x<o;x++){let _=x/(o-1),v=l.start+(1-l.start)*_,b=Pe(t,f+_*1.5,v*v*.057,v*h);m.push(b)}let y=[t[0],t[1]+.075,t[2]],g=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];d([t,y,g,...m.slice(1)],.016,a?3:6);for(let x=0;x<o;x++)p(m[x+1],f+Oc*x,x/o,!1);p(m[o],f+.94,.76,!0),p(m[o-1],f-1.42,.69,!0),X0(m[o],e,l.flower,l.radius,f,!0,a,s);for(let x=0;x<l.branches;x++){let _=x/l.branches,v=f+1.26+Oc*x,b=m[1+Math.floor(_*5)],M=l.reach*(1+.18*Math.sin(v*2.72))*(u?1:1-.4*_),T=l.crown+(1-l.crown)*_+(i()-.5)*.09,S=t[1]+h*T-b[1],w=[b,Pe(b,v,M*.49,S*.21),Pe(b,v+.07,M*.85,S*.59),Pe(b,v+.12,M,S)];d(w,.008,3),!a&&(x%2===0||l.branches<6)&&p(w[1],v-.57,.44,!0),!a&&l.branches===4&&p(w[2],v+2.13,.64,!0),a||p(w[2],v+.49,.66,!0),p(w[3],v-.28,.86,!0);let A=u?.96:.7+.18*_;X0(w[3],e,l.flower*A,l.radius*A,v,!1,a,s)}}function Y0(r,t,e){let n=r.waterfallShape==="Multnomah";if(!n&&r.waterfallShape!=="Latourell")return;let i=-.72,{cos:s,sin:c,PI:a}=Math;function l(o,d,p,m,y,g=0){t(o,d,p,g,y),t(o,p,m,g,y)}function h(o,d,p,m,y){let g=e?3:9,x=(_,v)=>{let b=_/g,M=v%6*a/3+.18*s(y),T=m*(1+.07*c(y+_*5)+.05*c(M*2+y));return[o+T*s(M)+.036*c(y+b*5)+.06*(o-i)*b,-.7+b*(p+.7)+.034*c(M+y),d+T*c(M)+.052*c(b*7+y)]};for(let _=0;_<6;_++){for(let v=0;v<g;v++)l(x(v,_),x(v+1,_),x(v+1,_+1),x(v,_+1),.84+.16*s(y+v*.8));t(x(g,_+1),x(g,_),[o+.06*(o-i),p,d],0,1.12)}}for(let o=-18;o<=18;o++){let d=o*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=c(o*52.8),y=6.1+.18*m+p*(1.16+.98*s(o*.93));if(h(i+d,-3+.23*c(d*3.7),y,.21,o*11.4),!n){let g=.44+.23*m+p*(2.53+1.59*s(d*2.17));h(i+d,-2.58+.13*m,g,.22,o*3.47)}}if(!n)return;for(let o=-10;o<=10;o++){let d=o*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*s(o*2));for(let y=0;y<3;y++)h(i+d,-2.67+y*.48+p*.24,m,.36,o*7+y);p>.45&&h(i+d,-.78,m+.13,.45,o)}function f(o,d,p,m,y,g,x=0){let _=[i+o,p,y],v=[i+d,p+x,y],b=[i+d,m+x,y],M=[i+o,m,y],T=([S,w])=>[S,w,y-g];l(_,v,b,M,1.46,6),l(T(M),T(b),T(v),T(_),1.33,6);for(let[S,w]of[[_,M],[M,b],[b,v],[v,_]])l(S,w,T(w),T(S),1.33,6)}let u=o=>2.24-.26*o*o;for(let o=-20;o<20;o++){let d=o/10;f(d,d+.1,u(d),u(d)+.14,-.46,.38,u(d+.1)-u(d))}f(-2.92,2.92,2.38,2.48,-.44,.42);for(let o of[-.44,-.81]){f(-2.92,2.92,2.67,2.71,o,.05);for(let d=-13;d<=13;d++){let p=d*.216;f(p-.019,p+.019,2.48,2.68,o,.05),d%2===0&&Math.abs(d)<10&&f(p-.036,p+.036,u(p)+.09,2.39,o-.03,.06)}}}var zc=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],Z0=.035;function j0(r,t,e,n,i,s,c,a,l,h,f){let{floor:u,hypot:o,max:d,min:p,sin:m,cos:y}=Math,g=[],x=[],_=(O,U,H)=>{let z=m(O*127.1+U*311.7+H*74.7+a*53.3)*43758.5453;return z-u(z)},v=t-i,b=t+1.02*i*y(c),M=h(e),T=n*M,S=Math.tan(c)*M,w=1/o(1,S),A=S*w,C=.4+.12*_(0,0,1),E=Math.PI*_(0,0,2),R=T*(_(0,0,3)-.5),P=s*(_(0,0,4)-.5),I=.15+.6*_(0,0,5);function L(O,U,H){let z=1.04-.07*(H-v)/(b-v),q=e+U*z,$=[(r*M+O*z*w+S*(H-t))/h(q),H-O*z*A,q];return g.push($),$}function F(O,U){let H=C*(O+U/2+.52*(_(O,U,6)-.5)),z=C*(U*.866+.52*(_(O,U,7)-.5));return[H*y(E)-z*m(E),H*m(E)+z*y(E)]}let N=new Map,k=Math.ceil(1.6*(T+s)/C);for(let O=-k;O<=k;O++)for(let U=-k;U<=k;U++){let[H,z]=F(O,U),q=d(Math.abs(H)/T,Math.abs(z)/s);if(q>1)continue;let W=b-I*o(H-R,z-P)-.7*_(O,U,8)**2;q>.6&&_(O,U,9)<.3&&(W-=b*(.05+.4*_(O,U,10)**2));let $=_(O,U,11)<.2?1.2:.25;N.set(`${O},${U}`,{u:H,w:z,top:W,tu:$*(_(O,U,12)-.5),tw:$*(_(O,U,13)-.5),tone:l*(.86+.28*_(O,U,14))})}for(let[O,U]of N){let[H=0,z=0]=O.split(",").map(Number),{u:q,w:W,top:$,tone:ft}=U,yt=zc.map(([xt,Nt])=>N.get(`${H+xt},${z+Nt}`)),Vt=zc.map(([xt,Nt],oe)=>{let[B,G]=zc[(oe+1)%6],Y=F(H+xt,z+Nt),X=F(H+B,z+G);return[(q+Y[0]+X[0])/3,(W+Y[1]+X[1])/3]}),Zt=(xt,Nt)=>{let[oe,B]=Vt[Nt];return xt?xt.top+xt.tu*(oe-xt.u)+xt.tw*(B-xt.w):v},me=yt.map((xt,Nt)=>[Nt,(Nt+5)%6].some(oe=>Zt(U,oe)>Zt(xt,oe)-Z0)),je=(xt,Nt,oe)=>{let[B,G]=Vt[xt];return L(B+(q-B)*oe,G+(W-G)*oe,Nt)},Le=f?0:Z0,Ue=Vt.map((xt,Nt)=>je(Nt,Zt(U,Nt),me[Nt]&&me[(Nt+1)%6]?2.4*Le/C:0)),De=L(q,W,$),Be=[],ge=1+1.6*_(H,z,15);for(let xt=$-ge*(.4+_(H,z,16)),Nt=17;!f&&xt>0;Nt++)Be.unshift(xt),xt-=ge*(.6+.8*_(H,z,Nt));for(let xt=0;xt<6;xt++){let Nt=(xt+5)%6,oe=ft*(me[xt]?1.1:.7);if(x.push([De,Ue[xt],Ue[Nt],[ft*1.05,oe,oe]]),!me[xt])continue;let B=yt[xt],G=Q=>p(Zt(B,Q),Zt(U,Q)-Le)-.15,Y=d(G(xt),G(Nt)),X=(Q,rt)=>{let dt=(mt,Gt,gt)=>{let ae=Zt(yt[rt],Q)>mt,ne=B&&mt<Zt(B,Q)+.1?.6:1;return{p:je(Q,mt,ae?0:Gt),tone:ft*(ae?.5:1.08)*ne*gt}};return[dt(G(Q),0,1),...Be.filter(mt=>mt>Y+.08).flatMap(mt=>[dt(mt-.07,0,1),dt(mt,.07,.45),dt(mt+.03,0,1)]),dt(Zt(U,Q)-Le,0,1),...f?[]:[{p:Ue[Q],tone:ft*1.2}]]},tt=X(Nt,Nt),et=X(xt,(xt+1)%6);for(let Q=1;Q<tt.length;Q++){let rt=tt[Q-1],dt=tt[Q],mt=et[Q],Gt=et[Q-1];x.push([rt.p,dt.p,mt.p,[rt.tone,dt.tone,mt.tone]],[rt.p,mt.p,Gt.p,[rt.tone,mt.tone,Gt.tone]])}}}return{points:g,faces:x}}var{sin:un,cos:Cn,PI:J0}=Math;function K0(r,t,e){let n=r.region==="Cavern",i=r.shelter==="Deep cave"||n&&r.shelter==="Landscape",s=i||r.shelter==="Rock shelter";if(!n&&!s)return;function c(o,d,p,m){let y=Array.from({length:o+1},(g,x)=>p(x/o,0));for(let g=1;g<=d;g++){let x=y.map((_,v)=>p(v/o,g/d));for(let _=0;_<o;_++)t(y[_],x[_],y[_+1],6,m),t(y[_+1],x[_],x[_+1],6,m);y=x}}if(n){let o=e?54:104,d=e?42:82,p=(m,y,g)=>{let x=J0*m,_=-4.4+y*14.1+un(x*5.4)*.51+Cn(x*13+y*8)*.11,v=.42*Cn(9*x+.21*_)+.19*un(x*24+_*.77)+.09*Cn(41*x-1.8*_),b=.43*un(_*1.47+4*x)+.18*Cn(_*2.62-11*x)+.09*un(_*4.3+29*x),M=v+b,T=6.74+.45*un(y*7)+M*.61+g*2.5,S=9.25*r.caveHeight+1.24+.49*Cn(8*y)+M+.23*un(13*y+6*x)+g*2.5;return[-.52+Cn(x)*T+.21*un(_),-1.55+un(x)*S,_]};c(o,d,(m,y)=>p(m,y,0),.77),c(o,d,(m,y)=>p(1-m,y,1),.86),c(o,5,(m,y)=>p(1-m,0,y),.7),c(o,5,(m,y)=>p(m,1,y),.79)}if(!s)return;let{x:a,y:l,z:h}=Ge,f=(o,d)=>{let p=2*d-1,m=J0*(o-.5),y=Math.sqrt(Math.max(0,1-p*p)),x=(i?2.36:2.03)*y*(1+.036*Cn(18*d)+.033*un(34*d)),_=a-2.94+.14*Cn(9*d),v=.09*un(21*d+4*m)+.065*Cn(47*d-9*m)+.034*un(67*d+3*m),b=1.59+x+v,M=3.77+.35*(r.caveHeight-1)+.18*Cn(7*d)+v,T=un(m)*(.65+.08*Cn(d*33))-.63*Math.min(0,un(m))**2*(1-y),S=1-Cn(m);return[_+Cn(m)*b,l+M+T+S*(un(m)>0?2.65:-1.75),h-.45+p*(i?2.26:1.96)]},u=e?22:44;c(u,e?30:64,(o,d)=>f(1-o,d),.74);for(let o of[0,1]){let d=[a-2.94,l+3.28,h-.45+(2*o-1)*(i?2.26:1.96)];for(let p=0;p<u;p++)t(d,f((p+o)/u,o),f((p+1-o)/u,o),6,.73)}}var $0=101325,l1=Dt({gasPressure:[$0,"Air pressure",.01,$0,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),Hw={"Sea level":l1.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var h1=2501e3,u1=333500;var Vw=h1/u1;var Xw=Dt({laminar:[0,"Laminar flow",0,100,1,"%","Smooth the falling sheet into a clearer jet. Rocks still separate and redirect the stream."],laminarReach:[76,"Clear length",0,100,1,"%","Move the end of the smooth core down the fall. Breakup returns gradually below this point."],laminarRipple:[18,"Capillary ripple",0,100,1,"%","Raise fine rings on the clear jet near its breakup point. Surface tension and viscosity change their spacing and strength."],sputter:[0,"Sputter",0,100,1,"%","Interrupt the feed with timed bursts. Full depth shuts the flow between bursts."],sputterHz:[2.3,"Burst rate",.1,12,.01,"Hz","Set bursts per second before irregularity. Travel delay carries the pattern from the lip toward the pool."],sputterDuty:[45,"Open time",5,95,1,"%","Keep the valve open for this fraction of each cycle. Lower values deliver shorter spurts."],sputterDrift:[12,"Irregularity",0,100,1,"%","Vary the spacing and length of the bursts over time. Zero locks the rhythm."],jetSpray:[0,"Spray amount",0,100,1,"%","Break off a spray from the moving water. The valve, flow and ice fraction control how much water leaves."],jetRelease:[9,"Release height",0,96,1,"%","Place the spray source this far from the lip toward the pool."],jetSpeed:[3.2,"Launch speed",0,15,.05,"m/s","Set the outward speed before gravity and air resistance bend the spray."],jetAim:[0,"Aim",-180,180,1,"\xB0","Turn the spray left or right. Zero aims away from the cliff."],jetLift:[12,"Elevation",-85,85,1,"\xB0","Positive angles send the spray above the outlet. Negative angles aim it toward the water."],jetCone:[34,"Fan angle",0,90,1,"\xB0","Spread droplets away from the aim direction. Zero concentrates the stream."],jetAspect:[35,"Fan height",0,100,1,"%","Flatten the spray into a thin fan or expand it into a circular cone."],jetRim:[12,"Hollow core",0,100,1,"%","Move droplets toward the edge of the spray cone. Full strength leaves an open middle."]});var jr=6.4;var a5=Dt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var Ko=-.72,Hc=9.65,Bs=11.61,Q0=r=>7.6*r.stackHeight,$o=r=>r?8.35:7.55,Vc=r=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,$o(r)-.33,-3.49,.64]],Qo=r=>[{pitch:1.38,bottom:r?8.6:7.92,top:10.56,z:-7.6,bays:9},{pitch:1.26,bottom:10.78,top:11.97,z:-9.55,bays:7},{pitch:1.07,bottom:6.74,top:8.94,z:-7.74,bays:5}],th=r=>[$o(r),...Qo(r).flatMap(({pitch:t,bottom:e,top:n,z:i})=>[t,e+.28,n-.26,i]),...Vc(r).flat()],u5=th(!0),f5=th(!1);var Rn=1,jt=2,Ft=3,Gc=4,f1=5,ta=6,eh=7,nh=8,In=9,Wc=10,Jr=11,ih=12,zn=13,d1=14,p1=15,m1=16,sh=Qo(!1)[2].top+.22;function rh(r,t){return{x:Ko+r*(Hc+1.71),post:Ko+r*9.115,z:-9.23-t*.91,high:10.75+.08*t,low:sh+1.16}}function Xc(r,t){let e=-r.depth-.4,n=jr-(r.riverEnabled?.15:.01),i=Ko,[s,c,a]=Qo(r.riverEnabled);function l(v,b,M,T,S,w=6){t(v,b,M,w,S),t(v,M,T,w,S)}function h(v,b,M,T,S,w,A,C=T,E=A){let R=[v-b,S,C],P=[v+b,S,C],I=[v+b,S,M],L=[v-b,S,M],F=[v-b,w,T],N=[v+b,w,T],k=[v+b,w,M],O=[v-b,w,M],U=S===e?4:6;l(R,P,N,F,A,U),l(P,I,k,N,A,U),l(I,L,O,k,A,U),l(L,R,F,O,A,U),l(F,N,k,O,E,U),S!==e&&l(R,L,I,P,A)}function f(v,b,M,T,S){for(let w of[.18,.44])h(v,b,M-.02,M+.02,T+w,T+w+.04,Ft);for(let w=0;w<=S;w++)h(v-b+2*b*w/S,.023,M-.025,M+.025,T,T+.48,Ft)}function u(v,b,M,T,S=12,w="y"){function A(C,[E,R]){let P=2*C*Math.PI/S,I=R*Math.cos(P),L=R*Math.sin(P);return w==="y"?[v+I,b+E,M+L]:[v+E,b-I,M+L]}for(let[C,E]of T.entries()){let R=T[C+1];if(!R)break;let P=E[2],I=A(0,E),L=A(0,R);for(let F=1;F<=S;F++){let N=A(F,R),k=A(F,E);E[1]===0?t(I,L,N,6,P):R[1]===0?t(I,L,k,6,P):l(I,L,N,k,P),I=k,L=N}}}function o(v,b,M,T,S,w,A){let C=(E,R,P)=>[v+w*Math.cos(E*Math.PI/6),R,P+w*Math.sin(E*Math.PI/6)];for(let E=0;E<12;E++)l(C(E,b,T),C(E,M,S),C(E+1,M,S),C(E+1,b,T),A)}function d(v){let{x:b,post:M}=rh(v,0),T=sh;h(b,.39,-11.48,-8.79,T,T+.39,Ft),h(b,.45,-11.54,-8.73,T+.39,T+.46,In);for(let S=0;S<3;S++){let{z:w,high:A,low:C}=rh(v,S);h(M,.29,w-.087,w+.087,A-.13,A+.05,Ft),o(b,T+.46,C,w,w,.065,Ft);for(let E=0;E<4;E++){let R=T+.5+E*.14;u(b,R,w,[[0,.054,jt],[0,.133,jt],[.035,.133,jt],[.085,.056,jt]],6)}h(b,.091,w-.083,w+.083,C-.077,C+.044,In)}}h(i,4.08,-11,r.riverEnabled?-3.38:-3.26,e,n,jt);for(let v of[-1,1]){let b=i+v*4.09;h(b,.51,-9,-2.86,e,7.78,jt,-1.71),h(b,.59,-8.8,-2.79,7.78,7.99,jt),h(b,.41,-5.1,-3.06,7.99,8.38,Ft),h(b,.47,-5.18,-3,8.38,8.46,In,-3,Jr);for(let T of[-1,1])h(b+T*.38,.046,-3.05,-2.796,e,7.78,Ft,-1.65),h(b+T*.38,.075,-3.13,-2.74,7.6,7.78,jt);let M=i+v*6.26;h(M,1.67,-12,-3.94,e,6.92,jt,-2.26),h(M,1.72,-9.8,-3.81,6.92,7.12,jt),f(M,1.63,-3.92,7.12,6);for(let T=0;T<3;T++)h(M+(T-1)*1.02,.125,-4.1,-3.67,e,6.92,jt,-1.92);for(let T of[-1,1]){let S=M+T*.51,w=A=>-3.58+1.69*(6.92-A)/(6.92-e);o(S,e,6.89,w(e),w(6.89),.192,Ft);for(let A=.52;A<6.9;A+=1.5)h(S,.235,-3.98,w(A),A-.04,A+.04,Ft),u(S,A,w(A),[[-.05,.17,Ft],[-.05,.224,In],[.05,.224,Ft],[.05,.17,Ft]]);h(S,.24,-4.06,-3.33,6.81,6.99,Ft)}for(let[T,S,w,A]of Vc(r.riverEnabled)){let C=i+v*T;h(C,.038,w-.76,w+.034,S+.14*A,S+.19*A,Ft),u(C,S,w,[[-.08*A,0,eh],[-.06*A,.087*A,eh],[.04*A,.1*A,jt],[.04*A,.193*A,Ft],[.077*A,.193*A,Ft],[.16*A,.053*A,Ft],[.16*A,0,Ft]])}}let p=$o(r.riverEnabled);for(let v=-1;v<=1;v++){let b=i+v*2.4;h(b,1.18,-4.57,-4.15,p-.52,p,ta);for(let M of[-.52,-.063])h(b,1.19,-4.23,-3.87,p+M,p+M+.063,Ft);for(let M=0;M<6;M++){let T=b-1.14+.38*(M+M%2),S=T+(M%2?-.38:.38),w=p-.46,A=p-.06;l([T-.04,w,-3.92],[T+.04,w,-3.92],[S+.04,A,-3.92],[S-.04,A,-3.92],In);for(let C of[-1,1]){let E=T+C*.04,R=S+C*.04,P=C===-1?-4.15:-3.92,I=C===-1?-3.92:-4.15;l([E,w,P],[E,w,I],[R,A,I],[R,A,P],Ft)}(M%2===0||M===5)&&h(T,.072,-3.96,-3.88,w-.025,w+.051,Ft),M%2===0&&h(S,.072,-3.96,-3.88,A-.051,A+.025,Ft)}h(b,.518,-4.6,-3.9,p+.25,p+.343,Ft);for(let M of[-.394,.394])h(b+M,.079,-4.396,-4.1,p+.343,p+.703,Ft,-3.999),h(b+M,.088,-4.41,-4.091,p+.703,p+.735,In);u(b,p+.583,-4.25,[[-.534,0,In],[-.534,.072,Ft],[-.301,.072,Ft],[-.301,.223,In],[-.254,.223,Ft],[-.254,.145,p1],[.254,.145,Ft],[.254,.223,In],[.301,.223,Ft],[.301,.072,Ft],[.534,.072,In],[.534,0,In]],12,"x")}for(let v of[-1,1])h(i+v*1.2,.11,-8.8,-3.89,n,p,jt);h(i,4.59,-9,-3.55,p,p+.25,jt),f(i,3.62,-3.62,p+.25,13);function m(v,b,M,T,S){let w=S.pitch*.5-.18,A=S.bottom+.28,C=S.top-.26,E=Math.min(.255,(C-A)*.17),R=C-E,P=(N,k,O)=>[v+T*N+M*O,k,b-M*N+T*O];for(let N of[-1,1]){let k=N*w,O=N*(w+.047),U=Math.min(k,O),H=Math.max(k,O),z=N===1?.035:-.07,q=N===1?-.07:.035;l(P(k,A,z),P(k,R,z),P(k,R,q),P(k,A,q),Ft),l(P(U,A,.035),P(H,A,.035),P(H,R,.035),P(U,R,.035),Ft)}let I=S===c?6:S===a?8:10,L=P(0,A,-.069);t(L,P(w,A,-.069),P(w,R,-.069),6,Gc),t(L,P(-w,R,-.069),P(-w,A,-.069),6,Gc);for(let N=0;N<I;N++){let k=2*N/I-1,O=2*(N+1)/I-1,U=w*k,H=w*O,z=C-E*k*k,q=C-E*O*O;t(L,P(H,q,-.069),P(U,z,-.069),6,Gc),l(P(U,z,-.07),P(H,q,-.07),P(H,q,.04),P(U,z,.04),Ft),l(P(U,z,.04),P(H,q,.04),P(H,q+.046,.04),P(U,z+.046,.04),Ft);let W=k>=-.25&&O<=.25,$=W?.17:.114;l(P(U,z+.046,.04),P(H,q+.046,.04),P(H,q+$,.04),P(U,z+$,.04),W?jt:Rn),l(P(U,z+$,.04),P(H,q+$,.04),P(H,q+$,-.1),P(U,z+$,-.1),Rn)}let F=w+.093;l(P(-F,A,.183),P(F,A,.183),P(F,A,-.1),P(-F,A,-.1),jt),l(P(-F,A-.09,.17),P(F,A-.09,.17),P(F,A,.183),P(-F,A,.183),jt),l(P(-F,A-.09,-.1),P(F,A-.09,-.1),P(F,A-.09,.17),P(-F,A-.09,.17),jt),l(P(F,A-.09,.17),P(F,A-.09,-.1),P(F,A,-.1),P(F,A,.183),jt),l(P(-F,A-.09,-.1),P(-F,A-.09,.17),P(-F,A,.183),P(-F,A,-.1),jt)}function y(v,b,M=0){let{bays:T,pitch:S,z:w,bottom:A,top:C}=b,E=T*S*.5;h(v,E,-18.5,w-.1,A,C,Rn),h(v,E+.11,-18.69,w+.16,A,A+.126,jt),h(v,E+.14,-18.72,w+.216,C,C+.135,jt),h(v,E+.167,-18.76,w+.257,C+.135,C+.22,In,w+.257,Jr);for(let R=0;R<=T;R++){let P=v-E+R*S,I=R===0||R===T,L=I?.157:.122;if(h(P,L,w-.21,w+(I?.23:.112),A+.092,C,Rn),h(P,L+.015,w-.12,w+(I?.26:.14),C-.196,C-.083,jt),R===T)break;m(P+S*.5,w,0,1,b),(b!==s||Math.abs(P+S*.5-i)<4)&&m(P+S*.5,-18.6,0,-1,b)}if(M)for(let R=-4;R<=4;R++)m(v+M*(E+.1),-13.16-R*S,M,0,b)}function g(v,b,M,T){let S=T+.644,w=T+.162;h(v,M+.09,b-.878,b+.878,T,w,Jr);for(let A of[-1,1]){let C=v-M*A,E=v+M*A,R=b+A*.8;l([C,w,R],[E,w,R],[E,S,b],[C,S,b],d1),t([E,w,R],[E,w,b-A*.8],[E,S,b],6,Ft)}h(v,M+.05,b-.065,b+.065,S-.039,S+.035,Jr)}function x(v,b,M,T){h(v,1.365,b-1.365,b+1.365,e,11.19,Rn),h(v,1.546,b-1.546,b+1.546,11.19,11.262,jt),h(v,1.267,b-1.267,b+1.267,11.262,11.524,Rn),h(v,1.315,b-1.315,b+1.315,11.524,Bs,Jr);let S=(T?s.top:a.top)+.22;for(let A of[-1,1]){T&&h(v+A*.934,.118,b-1.484,b-1.296,-.25,S,Rn);for(let C of[-1,1])h(v+A*1.241,.25,b+C*1.241-.25,b+C*1.241+.25,S,T?11.07:10.784,Rn)}function w(A,C){let E=(R,P,I)=>[v+C*R+A*I,P,b-A*R+C*I];l(E(-1,S,1.377),E(1,S,1.377),E(1,11.19,1.377),E(-1,11.19,1.377),ih);for(let R=0;R<6;R++){let P=(R-2.5)*.4,I=R===0||R===5?.106:.067,L=E(P-I,S,1.552),F=E(P+I,S,1.552),N=E(P+I,11.19,1.474),k=E(P-I,11.19,1.474);l(L,F,N,k,Rn),l(F,E(P+I,S,1.357),E(P+I,11.19,1.357),N,Rn),l(E(P-I,S,1.357),L,k,E(P-I,11.19,1.357),Rn)}}w(0,T?-1:1),w(M,0),T||w(0,-1)}if(!r.riverEnabled){h(i,6.55,-18.6,-6.07,e,s.bottom,Ft);for(let v=-1;v<=1;v++)h(i+2.76*v,1.353,-18.676,-18.562,-.25,s.bottom-.22,m1);for(let v of[-1.5,-.5,.5,1.5])h(i+2.76*v,.161,-19.065,-18.538,-.25,s.bottom-.22,jt);h(i,4.337,-19.119,-18.55,s.bottom-.22,s.bottom,jt)}y(i,s),y(i,c);let _=c.top+.22;for(let v=0;v<3;v++)g(i,-10.94-v*3.05,3.782,_);for(let v=0;v<3;v++){let b=_+.287*v,M=2.73-v*.695;h(i,M,-9.96,-9.353,b,b+.228,Rn),h(i,M+.044,-9.998,-9.312,b+.228,b+.287,Jr)}h(i,1.112,-9.36,-9.296,_,_+.704,ih);for(let v of[-1,1])h(i+1.158*v,.066,-9.384,-9.266,_,_+.802,Rn);for(let v of[-1,1]){let b=i+v*Hc;h(b,2.7,-18.6,-7.7,e,a.bottom,jt,-6.35);for(let M=0;M<3;M++)h(b+v*(M*1.07-.535),.11,-8.1,-7.56,e,a.bottom,jt,-6.16);y(b,a,v);for(let M=0;M<3;M++)g(b,-12.93-M*2.208,1.917,a.top+.22);d(v);for(let M of[!1,!0]){let T=i+v*(M?5.61:7.54),S=M?-17.32:-10.24;x(T,S,v,M);let w=Q0(r),A=Bs+w;u(T,Bs,S,[[0,1.04,jt],[.138,1.04,In],[.188,.942,zn],[.37,.942,zn],[.428,.982,zn],[.49,.982,jt],[.54,.81,f1],[w-.81,.575,zn],[w-.735,.575,zn],[w-.708,.622,zn],[w-.644,.622,zn],[w-.626,.58,zn],[w-.385,.58,zn],[w-.358,.622,zn],[w-.294,.622,zn],[w-.276,.58,zn],[w,.58,jt],[w,.47,ta],[w-1.2,.47,ta],[w-1.2,0,ta]],36);let C=Bs+.54,E=w-1.35,R=Math.round(E/.31),P=I=>S+.81+.108-.235*I;for(let I of[-1,1])o(T+I*.16,C,C+E,P(0),P(1),.021,Wc);for(let I=0;I<R;I++){let L=(I+.5)/R,F=C+E*L,N=P(L);if(h(T,.16,N-.015,N+.015,F-.014,F+.014,Wc),I%4===0||I===R-1)for(let k of[-1,1])h(T+k*.16,.023,N-.16,N,F-.031,F+.031,Wc)}for(let I of[-1,1]){let L=T+.33*v*I;h(L,.116,S+.54*I-.151,S+.54*I+.151,A-.427,A-.375,Ft),u(L,A-.38,S+.609*I,[[0,.101,Ft],[.037,.101,nh],[.169,.086,nh],[.19,.064,Ft],[.19,.093,Ft],[.222,0,Ft]],8)}}}}var ar=6,g1=6.125,oh=6.1875,ah=6.25,y1=6.375,{sin:mi,cos:Kr,max:Os,min:ea,hypot:ch,PI:hh}=Math,lh=2*hh,zs=1.16,na=.77,fn=zs+8*na,x1=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],b1=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function uh(r,t){let e=90731,n=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),i=(u,o)=>{let d=2.48*(Wr(r.opening,Os(.6,r.bankStart),o)-1),p=u<0&&r.fire?1.23*ea(1,Os(0,(o-1.6)/1.43)):0;return u*ea(2.85,Os(p,d))};function s(u,o=ar,d=.016){let p=.84+.24*n(),m=[0,1,2].map(x=>u.reduce((_,v)=>_+v[x]/8,0)),y=(...x)=>{let _=x[0];for(let v=2;v<x.length;v++){let b=x[v-1],M=x[v],T=b.map((A,C)=>A-_[C]),S=M.map((A,C)=>A-_[C]);(T[1]*S[2]-T[2]*S[1])*(_[0]-m[0])+(T[2]*S[0]-T[0]*S[2])*(_[1]-m[1])+(T[0]*S[1]-T[1]*S[0])*(_[2]-m[2])>0?t(_,b,M,o,p):t(_,M,b,o,p)}},g=u.map((x,_)=>{let v=d*(.6+2*n()**3);return[1,2,4].map(b=>{let M=[...x];for(let T of[1,2,4]){if(T===b)continue;let S=u[_^T],w=v/ch(S[0]-x[0],S[1]-x[1],S[2]-x[2]);for(let A of[0,1,2])M[A]+=w*(S[A]-x[A])}return M})});for(let x=0;x<3;x++){let _=(x+1)%3,v=(x+2)%3,b=1<<x,M=1<<_,T=1<<v;for(let S of[0,b])y(g[S][x],g[S|M][x],g[S|M|T][x],g[S|T][x]);if(d)for(let S of[0,M,T,M|T])y(g[S][_],g[S|b][_],g[S|b][v],g[S][v])}if(d)for(let[x,_,v]of g)y(x,_,v)}function c(u,o,d,p,m,y,g,x){s(Array.from({length:8},(_,v)=>[u+(v&1?d:-d),v&2?y:m,o+(v&4?p:-p)]),g,x)}function a(u,o,d,p,m){let y=[u-d,m,o+p],g=[u+d,m,o-p];t(y,[u+d,m,o+p],g,4,.9),t(y,g,[u-d,m,o-p],4,.9)}function l(u,o,d){let m=Os(...d.map(([g])=>g)),y=(g,x)=>{let[_,v]=d[g],[b,M]=d[Os(0,g-1)],[T,S]=d[ea(d.length-1,g+1)],w=lh*x/24,A=ch(T-b,S-M),C=[u+_*mi(w),v,o+_*Kr(w)],E=[(S-M)/A*mi(w),(b-T)/A,(S-M)/A*Kr(w)];return{p:C,n:E,shade:1-1.5*(m-_)}};for(let g=1;g<d.length;g++)for(let x=0;x<24;x++){let _=y(g-1,x),v=y(g-1,x+1),b=y(g,x),M=y(g,x+1);t(_.p,v.p,b.p,ar,[_.shade,v.shade,b.shade],_.n,v.n,b.n),t(b.p,v.p,M.p,ar,[b.shade,v.shade,M.shade],b.n,v.n,M.n)}}function h(u,o,...d){let p=lh/40,m=(g,[x,,_])=>{let v=p*g,b=(.507-.12*(x-zs)/(fn-zs))*(g%2?.957:1);return[u+b*mi(v),x+(_?.(v)??0),o+b*Kr(v)]},y=d.at(-1);for(let g=0;g<40;g++){let x=p*g,_=x+p,v=[mi(x),0,Kr(x)],b=[mi(_),0,Kr(_)],[M,T]=g%2?[2,0]:[4,2];for(let S=1;S<d.length;S++){let w=d[S-1],A=d[S],C=m(g+1,w),E=m(g,A);t(m(g,w),C,E,oh,[M+w[1],T+w[1],M+A[1]],v,b,v),t(E,C,m(g+1,A),oh,[M+A[1],T+w[1],T+A[1]],v,b,b)}}for(let g=0;y[2]&&g<20;g++){let x=m(10+g,y),_=m(11+g,y),v=m(9-g,y),b=m(10-g,y);g>0&&t(x,_,b,ar,y[1]),g<19&&t(b,_,v,ar,y[1])}}for(let u of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=u*3.84-.68+i(u,p),y=d===0?u>0?2:4:d===1?6:8;c(m,p,.99,.99,-r.depth-.1,.7,g1),c(m,p,1.02,1.02,.7,.804),a(m,p,.966,.966,.79),c(m,p,.65,.65,.804,.95),l(m,p,x1);for(let g=0;g<y;g++){let x=zs+g*na,_=.84+.2*n();h(m,p,[x,.4],[x+.03,_],[x+na,_])}if(d<2){let g=zs+y*na,x=_=>.3+(d?-u:u)*.2*mi(_)+.04*mi(3*_+p)+.02*mi(8*_);h(m,p,[g,.4],[g+.03,.95],[g,1,x]);continue}l(m,p,b1),c(m,p,.655,.655,fn+.31,fn+.385,ah),c(m,p,.69,.69,fn+.385,fn+.47)}let o=u*3.84-.68;for(let d of[-1,1])c(o,-1.7+d*1.4545,.54,1.4545,fn+.47,fn+.8);c(o,-1.7,.53,2.9,fn+.8,fn+.93,y1);for(let d=0;d<24;d++)for(let p of[-1,1])c(o+p*.57,1.1-d*.243,.045,.06,fn+.82,fn+.93,ar,0);for(let d=0;d<5;d++)d!==(u>0?2:1)&&c(o,.66-d*1.18,.64,.59,fn+.93,fn+1.1);u>0&&nr(t,"cornice",(d,p,m)=>[o+d,fn+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,y=u*(2.36+d*.39)-.64+i(u,m),g=ea(.77,d*.18+.108+n()*.036);c(y,m,.222,.62,-r.depth-.08,g+.014,ar,d<2?.011:0),a(y,m,.208,.6,g)}}function f(u,o,d,p,m){s(Array.from({length:8},(y,g)=>{let x=(u+(g&1))*hh/23,_=g&2?d:o;return[-.68+(3.42+_)*Kr(x),8.275+(.81+_)*mi(x),g&4?p:-4.56]}),m)}for(let u=0;u<23;u++){if(u===11){f(u,-.06,.94,-3.2,ah);continue}f(u,0,.7,-3.39),f(u,.68,.82,-3.31)}}var j=2*Math.PI,$r=[0,0,0],Hn=.82,we=10,lt=11,ht=12,dn=13,Wt=14,an=15,cr=16,ia=18,qc=19,ph=20;function lr(r,[t,e,n],i,s){let c=Math.cos(i)*s,a=Math.sin(i)*s,l=([h,f,u])=>[t+c*h+a*u,e+s*f,n-a*h+c*u];return(h,f,u,o)=>r(l(h),l(f),l(u),o===Hn?4:5.125,o)}function $n(r,t){return(e,n,i,s)=>r(e,n,i,t,s)}function Se(r,t,e,n,i,s){r(t,e,n,s),r(t,n,i,s)}var Ot=(r,t,e)=>[Math.sin(r)*t,e,Math.cos(r)*t],ue=(r,t,e)=>[Math.sin(r)*t,Math.cos(r)*t,e];function vt(r,[t,e,n],i,s,c=0){let a=Math.cos(c),l=Math.sin(c);function h(f,[u,o]){let d=f*j/s,p=o*Math.cos(d);return[t+o*Math.sin(d),e+u*a-p*l,n+u*l+p*a]}for(let[f,u]of i.entries()){let o=i[f+1];if(!o)break;let d=h(0,u),p=h(0,o);for(let m=1;m<=s;m++){let y=h(m,o),g=h(m,u);u[1]&&r(d,g,y,u[2]),o[1]&&r(d,y,p,u[2]),d=g,p=y}}}function Hs(r,t,e,n,i=12){let s=Array.from({length:i/2+1},(c,a)=>[-e*Math.cos(j*a/i),a===0||a===i/2?0:e*Math.sin(j*a/i),n]);vt(r,t,s,i)}function V(r,[t,e,n],i,s,c,a,l=0,h=0){let f=Math.cos(l),u=Math.sin(l),o=Math.cos(h),d=Math.sin(h);function p(m,y){let g=m===0||m===3?-i:i,x=m<2?c:-c,_=f*g+u*y;return[t+o*_+d*x,e+f*y-u*g,n-d*_+o*x]}for(let m=0;m<4;m++){let y=(m+1)%4;Se(r,p(m,-s),p(y,-s),p(y,s),p(m,s),a)}Se(r,p(0,s),p(1,s),p(2,s),p(3,s),a),Se(r,p(3,-s),p(2,-s),p(1,-s),p(0,-s),a)}function fh(r,t){return[r[1]*t[2]-r[2]*t[1],r[2]*t[0]-r[0]*t[2],r[0]*t[1]-r[1]*t[0]]}function dh([r,t,e]){let n=1/Math.hypot(r,t,e);return[r*n,t*n,e*n]}function Mt(r,t,e,n,i,s=6){let c=dh([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),a=dh(fh(c,Math.abs(c[2])>.95?[1,0,0]:[0,0,1])),l=fh(a,c);function h(f,u){let o=n*Math.cos(j*u/s),d=n*Math.sin(j*u/s);return[f[0]+o*a[0]+d*l[0],f[1]+o*a[1]+d*l[1],f[2]+o*a[2]+d*l[2]]}for(let f=0;f<s;f++)Se(r,h(t,f),h(e,f),h(e,f+1),h(t,f+1),i)}var rn=0,re=6+9/256,K=6+10/256,It=6+11/256,ts=6+13/256,yh=6+14/256,_1=6+15/256,pn=6+17/256,gi=6+18/256,v1=6+19/256,Qr=6+20/256,mh=6+21/256,xh=6+22/256,gh=6+23/256,yi=6+25/256,We=[-1,1];function Yc({face:r},t,e,n,i,s,c,a){let l=(f,u,o)=>[Math.sin(f)*u,t+Math.cos(f)*u,e+o],h=Math.PI/c;for(let f=0;f<c;f++){let u=f*2===c-1,o=f*h-j/4,d=o+h,p=i*(u?.94:1),m=s*(u?1.052:1),y=n+(u?.138:.034*Math.sin(3*f)),g=.84+.11*Math.cos(f*3.62),x=[l(o,p,y),l(d,p,y),l(d,m,y),l(o,m,y)],_=[l(o,p,-n),l(d,p,-n),l(d,m,-n),l(o,m,-n)];r(...x,yi,g),r(_[3],_[2],_[1],_[0],re,g);for(let[w,A]of[[0,1],[1,2],[2,3],[3,0]])r(_[w],_[A],x[A],x[w],re,g*.76);let v=o+h*.076,b=d-h*.076,M=p+.067,T=m-.067,S=y+.054;r(l(v,M,S),l(b,M,S),l(b,T,S),l(v,T,S),u?It:a,g),r(l(v,M,y),l(b,M,y),l(b,M,S),l(v,M,S),K),r(l(v,T,S),l(b,T,S),l(b,T,y),l(v,T,y),K),r(l(v,M,y),l(v,M,S),l(v,T,S),l(v,T,y),K),r(l(b,M,S),l(b,M,y),l(b,T,y),l(b,T,S),K)}}function bh({face:r},t,e,n,i){for(let s=0;s<i;s++){let c=e-.172*(s+.5),a=.52+s%2*j/4,l=(h,f)=>{let u=h*j/8,o=(.081+f)*Math.sin(u);return[t+Math.cos(a)*o,c+(.129+f)*Math.cos(u),n+Math.sin(a)*o]};for(let h=0;h<8;h++)r(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),K)}return e-.172*i}function _h(r,t,e,n,i,s,c){for(let a=0;a<18;a++){let l=a*2.39996,h=Math.sqrt((a+.5)/18),f=t+i*Math.sin(l)*h,u=n+s*Math.cos(l)*h,o=.085+.035*Math.sin(a*8.31),d=c&&a%3===0?yh:a%4===0?K:Qr;V(r,[f,e+.062*(1-h),u],o,o*.78,o,d,l,l*3.1)}}function es({block:r,plaque:t,face:e},n,i,s,c,a){r(n,s,c+.096,.062,i-.09,i+a+.07,Qr);let l=s+.079;e([n-c,i,l],[n+c,i,l],[n+c,i+a,l],[n-c,i+a,l],xh);for(let h of We){r(n+h*c,s+.087,.044,.079,i,i+a,K);let f=i+(h>0?a:0);r(n,s+.088,c+.074,.123,f-.054,f+.061,K),t(n,f,s+.207,.076,.071,.029,It,j/8)}for(let h=-1;h<=1;h++){let f=n+c*h*.48;for(let u of We){let o=f+u*.024,d=s+.138;e([f,i,d],[o,i,l],[o,i+a,l],[f,i+a,d],K)}}for(let h of[.17,.76])r(n,s+.124,c,.033,i+h*a,i+h*a+.048,K)}function M1({block:r,plaque:t},e,n,i){r(0,n-.52,i,.601,e-.273,e,re),r(0,n+.093,i,.081,e-.207,e-.057,K);let s=Math.ceil(i);for(let c=-s;c<=s;c++){let a=(i-.091)*c/s;r(a,n,.035,.042,e,e+.818,K),r(a,n,.059,.057,e-.247,e+.145,K),t(a,e-.126,n+.159,.054,.05,.047,It,j/8)}for(let c of[.341,.804])r(0,n,i,.045,e+c-.041,e+c+.039,K)}function S1(r,t){let{bed:e,block:n,draw:i,plaque:s,turn:c}=r;for(let f of We){let u=7.632*f;for(let o of[2.122,5.363]){n(u,o,.621,.744,e,.73,rn),n(u,o,.493,.522,.71,4.69,rn),n(u,o,.698,.791,-.306,.608,re),n(u,o,.729,.834,.603,.794,yi),n(u,o,.644,.781,.793,4.169,re,.87,.521,.569),n(u,o,.644,.668,4.162,4.322,K),n(u,o,.633,.689,4.31,4.72,re,1,.717,.981);for(let d of We){n(u+d*.394,o+.623,.052,.073,.793,4.164,K,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])s(u+d*.394,p,o+.699,.049,.055,.036,It)}es(r,u,2.046,o+.71,.216,1.694)}n(u,3.51,.701,3.039,4.716,5.051,re),n(u,3.539,.771,3.073,4.834,4.944,K),n(u,3.501,.632,2.719,5.049,9.27,re),n(u,3.57,.741,2.981,8.176,8.467,yi),n(u,3.534,.768,3.083,8.179,8.292,K),es(r,u,5.801,6.23,.332,1.991);for(let o=0;o<=3;o++)n(u+(o-1.5)*.442,6.512,.031,.035,5.04,5.82,K);n(u,6.514,.724,.046,5.766,5.841,K),n(f*7.828,2.667,.418,3.736,e,9.33,rn),n(f*7.828,2.667,.447,3.767,-.148,9.38,re,.67)}let a=-6.327,l=6.014;n(-6.984,l,1.07,.14,6.98,7.262,ts),n(-7.273,l,.102,.115,5.992,7.004,K,1,.102,.115,.863);for(let f of[a-.366,a+.254])n(f,l,.052,.182,6.912,7.308,K),s(f,7.136,l+.176,.043,.061,.047,It);vt(i,[a,6.907,l],[[-.167,0,K],[-.167,.227,It],[.165,.226,K],[.165,.198,It],[.182,.179,K],[.182,0,K]],12,j/4);let h=3.961;t?Mt(i,[a,6.908,l],[a,h,l],.057,K):bh(r,a,6.866,l,17);for(let f of We)Mt(i,[a,h+.051,l],[a+f*.382,h-.736,l],.031,K);c(a,l,[[h-1.091,0,K],[h-1.091,.239,K],[h-.942,.338,It],[h-.856,.359,K],[h-.741,.415,It],[h-.68,.419,K],[h-.687,0,K]],t?10:18),_h(i,a,h-.635,l,.282,.297,!0)}function w1({face:r,plaque:t},e,n){let{die:i,z:s}=Kn;function c(f,u,o,d){return[[i-u+d,f,s+o],[i+u-d,f,s+o],[i+u,f,s+o-d],[i+u,f,s-o+d],[i+u-d,f,s-o],[i-u+d,f,s-o],[i-u,f,s-o+d],[i-u,f,s+o-d]]}let a=c(n,.191,.204,.036),l=c(e+.302,.237,.193,.061),h=a;for(let f of[c(n+.048,.203,.211,.036),c(n+.136,.286,.249,.061),c(e+.229,.286,.249,.061),l]){for(let[u,o]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])r(h[u],h[o],f[o],f[u],gi,u%2?1.34:.86);h=f}for(let[f,u,o]of[[1,2,3],[3,4,5],[5,6,7]])r(a[o],a[u],a[f],a[0],gi),r(l[0],l[f],l[u],l[o],gi);for(let f of We){let u=s+f*.247;for(let o of[e+.19,e-.241])t(i,o,u,.224,.024,f*.029,gi,0,.11);t(i,e,u,.142,.141,f*.036,gi,j/8),t(i,e,u+f*.034,.087,.088,f*.024,gi,j/8);for(let o of We)t(i+o*.187,e,u,.027,.029,f*.022,gi,j/8)}}function vh(r,t){let{bed:e,block:n,draw:i,plaque:s}=r;S1(r,t);let c=4.72;Yc(r,c,-1.04,.45,2.751,3.633,17,K),Yc(r,c,0,.594,2.69,3.617,19,yi);for(let a of We){let l=a*3.396;n(l,-.452,.673,1.013,e,c-.047,rn),n(l,-.452,.78,1.158,-.255,.678,re),n(l,-.452,.711,1.041,.678,c,re),n(l,-.456,.787,1.129,.678,.912,yi),n(l,-.416,.794,1.104,4.321,c,yi),n(l,-.414,.803,1.113,4.322,4.391,It);for(let o of We)n(l+o*.526,.621,.067,.046,.912,4.327,K);es(r,l,1.939,.613,.251,1.401),n(l+a*.078,-.591,.832,.809,c,9.76,re),n(a*5.978,-.902,1.929,1.631,e,10.89,rn),n(a*5.978,-.902,1.982,1.659,-.291,10.92,re,.76);for(let o=0;o<3;o++){let d=a*(4.478+1.211*o);for(let p of[1.18,4.651,8.21])es(r,d,p,.78,.303,1.862);n(d+.57*a,.668,.16,.31,.179,10.83,yi)}for(let o of[.694,3.61,7.177])n(a*5.994,.739,2.021,.372,o,o+.372,re),n(a*5.994,1.081,2.057,.071,o+.21,o+.285,It);let h=a*2.476;n(h,.903,.149,.73,7.787,8.211,K),n(h,1.477,.176,.179,7.721,8.349,ts),s(h,7.963,1.656,.112,.111,.043,It,j/8);let f=bh(r,h,7.854,1.463,t?10:17),u=4.201;t&&Mt(i,[h,f,1.463],[h,4.942,1.463],.042,K),n(h,1.463,.136,.128,u,t?4.98:f,K);for(let o of[u+.109,u+.529])n(h,1.463,.151,.146,o,o+.074,It)}for(let a=-8;a<=8;a++){let l=a*.262,h=7.148-.203*l*l;n(l,-.71,.048,.062,h,8.605,K),n(l,-.71,.012,.019,h-.16,h,It,1,.048,.062)}n(0,-.649,2.801,.091,7.644,7.842,K),n(0,-1.389,2.816,.093,6.524,8.409,ts),n(0,-1.286,2.817,.071,6.532,6.748,K);for(let a=-4;a<=4;a++){let l=a*.468;n(l,-1.248,.039,.051,6.715,8.241,K),s(l,6.638,-1.22,.044,.043,.027,It,j/8)}s(0,6.827,-1.194,.191,.191,.056,K,j/8),s(0,6.827,-1.143,.127,.127,.033,It,j/8),n(0,-.863,3.92,.762,8.209,11.673,re),M1(r,8.523,.993,7.89)}function Mh(r,t){let{bed:e,block:n,draw:i,plaque:s,turn:c}=r;n(0,.491,1.956,2.16,e,.629,rn),n(0,-.082,1.57,1.36,.618,1.43,rn),n(0,-.666,1.551,.779,1.415,3.784,rn),n(0,0,.91,.708,3.813,9.825,rn),n(0,.491,2.032,2.202,-.216,.461,re,.83),n(0,.491,2.065,2.229,.46,.569,K);for(let a=-4;a<=4;a++)n(a*.447,.491,.222,2.186,.569,.649,yi,.78+Math.sin(a*3.2)*.15),s(a*.447,.512,2.697,.06,.055,.04,It);n(0,-.072,1.62,1.419,.648,1.332,re),n(0,-.052,1.73,1.519,1.332,1.512,K),n(0,-.648,1.607,.861,1.509,3.829,Qr);for(let a of We){n(a*1.285,.581,.311,.69,1.492,2.419,re),n(a*1.389,.511,.199,.511,2.419,3.853,re),n(a*1.662,.19,.254,1.04,.643,3.723,re,.83,.132,.971,-.177*a,-.138),n(a*1.372,1.327,.272,.094,1.579,2.361,K),s(a*1.365,2.011,1.417,.139,.144,.075,It,j/8),Mt(i,[a*1.782,.981,.728],[a*.815,1.873,.742],.121,K,8),n(a*1.748,1.024,.138,.196,.636,3.87,K);for(let l of[.853,1.463,2.468,3.489])n(a*1.748,1.024,.178,.217,l,l+.137,It),s(a*1.748,l+.061,1.237,.061,.062,.041,K,j/8);es(r,a*1.273,.854,1.354,.197,.354)}Yc(r,2.419,1.109,.334,.976,1.522,13,yi);for(let a=0;a<16;a++){let l=(h,f)=>{let u=(h-8)*.128;return[u,1.49+f*(.969+Math.sqrt(1.073-u*u)),.292+.53*u*u]};r.face(l(a,0),l(a+1,0),l(a+1,1),l(a,1),_1,1,.01)}n(0,.819,1.024,.549,1.507,1.611,yh);for(let a=0;a<4;a++)_h(i,(a-1.5)*.456,1.633,1.086,.253,.281,!0);for(let a=-4;a<=4;a++){let l=a*.216;n(l,1.387,.023,.032,1.49,1.863,K),n(l,1.387,.029,.036,1.862,1.989,It,1,.003,.006)}n(0,1.415,1.114,.038,1.711,1.776,K),n(0,0,1.873,1.541,3.79,4.109,K),n(0,0,1.774,1.454,4.109,5.951,re,.89,.977,.765),n(0,0,.977,.765,5.95,9.847,re);for(let a of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-a)/1.842)),h=1.021+.881*l,f=.811+.75*l;n(0,0,h,f,a,a+.114,K);for(let u=-2;u<=2;u++)s(h*u*.418,a+.056,f-.002,.053,.049,.026,It)}for(let a of We)n(a*1.58,1.491,.086,.123,4.106,5.951,K,1,.086,.114,-a*.712,-.681),n(a*1.099,1.484,.048,.084,4.106,5.951,It,1,.048,.093,-a*.484,-.682),es(r,a*.347,6.88,.786,.232,1.361);vt(i,[0,4.137,1.619],[[-.29,0,K],[-.29,.428,K],[-.046,.448,It],[.032,.388,K],[.032,.284,It],[.025,0,Qr]],t?10:20,j/4),s(0,4.137,1.641,.161,.161,.049,It,j/8),s(0,4.137,1.682,.091,.091,.029,xh,j/8),n(0,1.605,.218,.328,1.295,1.432,K);for(let a of We)n(a*.158,1.672,.068,.274,1.359,1.553,It),n(a*.527,2.121,.104,.124,.64,1.133,K),Mt(i,[a*.39,1.018,2.122],[a*.62,1.018,2.122],.068,K),s(a*.527,1.024,2.235,.059,.06,.046,It,j/8);n(0,2.121,.243,.216,.81,1.106,rn),c(0,2.121,[[.648,.314,K],[.772,.361,K],[.866,.422,It],[.921,.421,K],[1.118,.493,It],[1.177,.495,K],[1.177,.413,Qr],[1.134,.403,gh],[1.134,0,gh]],t?12:24);for(let a=0;a<4;a++){let l=-1.692+a*.312;n(l,2.114,.139,.313,.643,.813,K,.78,.106,.302),a<3&&n(l+.146,2.113,.139,.313,.812,.985,K,.819,.106,.302)}for(let a=0;a<6;a++){let l=.533-a*.156,h=2.861+a*.299;n(-.631,h,1.005,.143,e,l-.017,rn),n(-.631,h,1.053,.151,l-.196,l,re),n(-.631,h+.149,1.054,.023,l-.061,l+.003,K)}for(let a of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,f=.535-l*.156;n(a,h,.032,.035,f-.143,f+.641,K),n(a,h,.049,.051,f+.492,f+.55,It)}Mt(i,[a,1.193,2.836],[a,.361,4.383],.042,K)}}function T1({block:r,plaque:t,bed:e},n){let i=n+2.417;r(2.844,0,.504,.694,e,i+.391,rn),r(2.844,0,.543,.728,-.178,i+.427,re),r(2.844,0,.637,.779,.337,.447,K);for(let s of[1.238,i-.932,i+.179]){r(2.844,0,.59,.776,s,s+.147,K);for(let c of We)t(2.844+.406*c,s+.072,.767,.058,.054,.027,It,j/8)}r(1.057,0,1.267,.486,i-.11,i,K),r(1.053,0,1.27,.503,i-.17,i-.104,ts);for(let s of We){r(1.052,s*.431,1.271,.061,i,i+.231,ts),r(1.052,s*.431,1.271,.073,i+.211,i+.263,It);for(let c of[-.134,.509,1.142,1.766,2.191])r(c,s*.435,.039,.086,i-.173,i+.271,K),t(c,i+.112,s*.519,.028,.028,s*.021,It);r(2.361,s*.411,.112,.062,i-1.269,i-.133,K,1,.113,.062,-1.111)}r(2.294,0,.102,.368,i-.014,i+.356,Qr)}function A1({bed:r,block:t,draw:e,plaque:n},i){for(let s of We){let c=s*.866;t(0,c,.347,.169,r,.435,rn),t(0,c,.196,.129,.417,i-.169,rn),t(0,c,.38,.193,-.133,.381,re),t(0,c,.392,.196,.377,.458,K),t(0,c,.351,.189,.458,i-.16,re,.91,.214,.15),t(0,c,.334,.187,i-.29,i-.143,K);for(let a of We)n(a*.253,i-.217,c+.182,.048,.041,.028,It);vt(e,[0,i,c],[[-.16,.15,K],[-.16,.236,It],[-.136,.262,K],[.136,.262,It],[.16,.236,K],[.16,.15,K]],16,j/4)}}function Sh(r,t){let{bed:e,block:n,draw:i,plaque:s}=r,{x:c,y:a,z:l,die:h,radius:f,roller:u,half:o,depth:d,cams:p}=Kn,m=1.79-t,y=m+a,g=y-d,x=g-.389;T1(r,m),A1(r,m),vt(i,[0,m,0],[[1.041,.15,pn],[1.309,.15,pn],[1.352,.212,pn],[1.709,.212,pn],[1.756,.169,pn],[1.788,.173,pn],[1.806,.123,pn],[1.806,0,pn]],16,j/4);for(let v=0;v<p;v++){let b=v*j/p,M=T=>[T*Math.sin(b),m-T*Math.cos(b),l];V(i,M(.302),.057,.164,.152,pn,-b),vt(i,M(f),[[-.194,0,pn],[-.194,u,pn],[.183,u,pn],[.201,u*.8,pn],[.201,0,pn]],12,j/4)}n(-1.236,l,1.625,.504,e,x-.018,rn),n(h,l,.229,.131,x-.031,g-.013,rn),n(-1.236,l,1.657,.521,-.317,x-.073,re),n(-1.236,l,1.674,.538,x-.073,x,K);for(let v=0;v<9;v++){let b=-2.778+v*.387;n(b,l+.512,.038,.043,x-.261,x+.017,K),s(b,x-.071,l+.548,.029,.029,.024,It)}for(let v of We){let b=l+v*.24;n(c,b,.18,.068,x,y+.054,ts),n(c,b,.208,.083,y-.168,y+.111,K),n(c,b,.226,.094,x,x+.132,It);for(let M of We)n(c+.429*M,b,.07,.067,x,y-.116,K,1,.061,.068,-.315*M)}vt(i,[c,y,l],[[-.35,0,It],[-.35,.099,It],[.36,.098,It],[.361,.147,K],[.411,.143,It],[.431,.111,It],[.431,0,It]],16,j/4);let _=c+C0;V(i,[(_+h)/2,y,l],(_-h)/2,o,.119,v1);for(let v of[c-.28,c+.278,h+.43,h+.546])V(i,[v,y,l],.039,.129,.128,gi),s(v,y,l+.124,.03,.031,.021,gi,j/8);w1(r,y,g),n(h,l,.425,.389,x,g-.286,K,1,.32,.24),n(h,l,.32,.24,g-.286,g-.187,K,1,.268,.221),n(h,l,.27,.222,g-.187,g-.144,K,1,.423,.301),n(h,l,.423,.301,g-.144,g-.074,K),n(h,l,.467,.161,g-.074,g-.016,mh),n(h,l,.467,.161,g-.016,g,mh,1,.443,.143)}var be=[-1,1],hr=0,se=6+4/256,J=6+5/256,E1=6+6/256,wh=6+7/256,Rt=6+8/256,At=6+12/256,St=6+16/256,xi=6+20/256,Et=6+24/256;function ri(r,t,e,n,i,s=0){let c=Math.cos(s),a=Math.sin(s),l=([_,v,b])=>[e+i*(c*_+a*b),i*v,n+i*(c*b-a*_)],h=(-t.depth-.12)/i,f=(_,v,b,M)=>r(l(_),l(v),l(b),M,1);function u(_,v,b,M,T,S=1,w=S){let A=l(_),C=l(v),E=l(b),R=l(M);r(A,C,E,T,S===w?S:[S,S,w]),r(A,E,R,T,S===w?S:[S,w,w])}function o(_,v,b,M,T,S,w=se,A=1,C=b,E=M,R=0,P=0,I=A){let L=[_-b,T,v+M],F=[_+b,T,v+M],N=[_+b,T,v-M],k=[_-b,T,v-M],O=[_+R-C,S,v+P+E],U=[_+R+C,S,v+P+E],H=[_+R+C,S,v+P-E],z=[_+R-C,S,v+P-E];u(L,F,U,O,w,A),u(F,N,H,U,w,A),u(N,k,z,H,w,A),u(k,L,O,z,w,A),u(O,U,H,z,w,I),T!==h&&u(k,N,F,L,w,A*.67)}function d(_,v,b,M,T=1){vt((S,w,A,C)=>r(l(S),l(w),l(A),C,T),[_,0,v],b,M)}function p(_,v,b,M,T,S,w,A=0,C=.25){let E=Math.cos(A),R=Math.sin(A);function P(L,F,N){let k=(L===0||L===3?-M:M)*F*Math.sign(S),O=(L<2?-T:T)*F;return[_+E*k-R*O,v+R*k+E*O,b+N]}let I=L=>P(L,1-C,S);for(let L=0;L<4;L++){let F=(L+1)%4;u(P(L,1,0),P(F,1,0),I(F),I(L),w)}u(I(0),I(1),I(2),I(3),w)}function m(_,v,b,M,T,S,w){let A=Math.ceil((S-T)/.21),C=(b-M)/A,E=(S-T)/A;o(_,(b+M)/2,v+.21,(b-M)/2,h,T-.22,hr);for(let R=0;R<A;R++){let P=b-R*C,I=T+R*E;o(_,P-.5*C,v,C*.51,T-.25,I+E,Et,.56+.08*Math.sin(R*3.79),v,C*.51,0,0,1.19),o(_,P,v,.037,I+E-.036,I+E+.004,Et,1.15)}for(let R of be){let P=_+R*(v+.12);o(P,b-.17,.18,.31,T-.29,S+.18,se,.94,.18,.31,0,M-b),o(P,b+.03,.16,.12,T+.06,S+.24,w,.94,.16,.12,0,M-b),o(P,b+.127,.057,.047,T+.117,S+.28,J,.92,.057,.047,0,M-b),o(P,M,.229,.251,S-.12,S+.29,J),o(P,M,.264,.273,S+.29,S+.367,w),o(P,b,.36,.432,T-.39,T+.53,se,.94,.29,.37),o(P,b,.31,.39,T+.34,T+.46,w),o(P,b,.33,.407,T+.481,T+.573,Et),p(P,T+.104,b+.395,.196,.196,.091,w,j/8),p(P,T+.104,b+.483,.102,.102,.051,J,j/8)}}function y(_,v,b,M,T,S,w,A){o(0,0,v+.06,b+.06,h,S-.18,hr),o(0,0,v+.18,b+.18,S-.26,S,Et,.77);let C=(v-M)/_,E=(b-T)/_,R=(w-S)/_;for(let P=0;P<_;P++){let I=S+P*R,L=v-P*C,F=b-P*E,N=L-C*.46,k=F-E*.46;o(0,0,L,F,I,I+R*.78,se,.85,N,k),o(0,0,N+.06,k+.06,I+R*.78,I+R*.91,P%2?A:Et),o(0,0,N+.086,k+.086,I+R*.91,I+R*.963,J,.72,N+.144,k+.144),o(0,0,N+.144,k+.144,I+R*.963,I+R,Et,1.04);for(let O of be){let U=Math.min(.287,R*.287);o(O*(L-U),F-U+.043,U,U,I,I+R*.778,J,.84,U,U,O*(N-L),k-F)}}}function g(_,v){let b=t.terraceRelief*1.91;if(!b)return;let M=b/3,T=v/4.5;for(let S of be)for(let w=0;w<3;w++){let A=_+w*M,C=4-w,E=S*(.428-.105*w),R=T*(C+.489);o(0,E,R,.168,A,A+.193*M,w===1?Rt:J);for(let P=-C;P<=C;P++){let I=T*(P===0?.512:.244);o(P*T,E,I,.132,A+.193*M,A+M,J,.921,I*.94,.127,0,-S*.106)}S===1&&(p(0,A+M*.597,E+.121,T*.473,M*.401,.079,w===1?At:Rt),p(0,A+M*.597,E+.196,T*.217,M*.227,.049,Et))}o(0,0,T*2.46,.362,_+b,_+b+.23*M,J),o(0,0,T*1.48,.317,_+b+.23*M,_+b+.43*M,Rt)}function x(_,v,b,M,T,S,w,A=!1){let C=b/S;for(let E=-S+1;E<S;E+=2){let R=_+E*C,P=A&&E===0?.25/256:0;o(R,v-.035,.939*C,.107,M,M+T,w,.74);for(let I of be){let L=M+T*(I>0?.651:.055);p(R+I*.412*C,L+T*.14,v+.062,.521*C,T*.146,.071,J+P,0,.119),p(R+I*.672*C,M+T*.496,v+.063,.214*C,T*.17,.069,J+P,0,.119)}p(R,M+T*.493,v+.071,Math.min(.295*C,.186*T),.178*T,.062,At+P,j/8)}}return{bed:h,draw:f,block:o,face:u,turn:d,stairs:m,platform:y,comb:g,frieze:x,plaque:p,world:l}}function P1({block:r,stairs:t,platform:e,comb:n,frieze:i,plaque:s},c){e(c,5.18,4.28,2.62,1.65,.81,7.09,Rt),t(0,1.12,5.32,1.76,.6,7.1,Rt),r(0,-1.05,2.32,.43,7.09,9.19,se,.35);for(let a of be){r(a*2.04,.16,.3,1.22,7.09,9.19,se),r(a*.64,1.1,.18,.28,7.09,9.19,Et),r(a*1.77,1.1,.24,.29,7.09,9.19,Et),r(a*2.04,1.36,.29,.1,7.18,9.1,Rt);for(let l of[a*.64,a*1.77]){r(l,1.104,.257,.332,7.09,7.35,J),r(l,1.104,.26,.333,8.916,9.102,St),r(l,1.104,.289,.374,9.102,9.19,J),s(l,8.135,1.39,.156,.695,.072,Rt,0,.121);for(let h of[7.802,8.147,8.492])s(l,h,1.459,.093,.102,.018,J,j/8)}r(a*.853,-.562,.283,.223,7.09,8.704,Rt,.61)}r(0,-.503,.59,.141,8.532,8.791,J,.61),r(0,0,2.422,1.516,9.154,9.27,At),r(0,0,2.52,1.6,9.19,9.4,Et),r(0,0,2.47,1.54,9.4,10.12,Rt,.9,2.1,1.24),i(0,1.5,2.29,9.45,.39,9,Et),r(0,0,2.23,1.34,10.12,10.24,Et),n(10.24,2.14)}function C1({block:r,stairs:t,platform:e,frieze:n,plaque:i,draw:s},c){e(c,9.7,4.92,5.35,2.18,4.76,10.62,Rt);for(let a of be){let l=a*2.68,h=a>0?Rt:At;t(l,1.67,6.07,2.35,6.43,10.62,h),r(l,0,2.18,1.84,10.62,10.98,Et),r(l,0,2.07,1.73,10.98,11.08,h),r(l,-.68,1.9,.75,11.08,12.96,xi,.65);for(let f of be){r(l+f*1.38,.08,.58,1.56,11.08,12.96,Et),r(l+f*1.38,1.65,.47,.055,11.13,12.96,h);let u=l+f*1.38;r(u,1.719,.349,.038,11.416,12.619,J,.87),i(u,12.016,1.756,.293,.491,.065,h),vt(s,[u,12.016,1.797],[[0,.249,J],[.084,.238,St],[.114,.196,J],[.114,.127,At],[.093,.078,h],[.093,0,h]],10,j/4);for(let d of[11.123,12.816])r(u,1.68,.549,.134,d,d+.096,St);let o=l+f*1.824;r(o,5.899,.393,.419,6.425,7.183,se,.86,.266,.286),r(o,5.899,.297,.312,7.183,7.312,h),i(o,6.814,6.21,.213,.232,.13,h,j/8)}r(l,0,2.16,1.83,12.96,13.16,St),r(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),n(l,1.82,2.07,13.22,.44,7,Et),r(l,0,2.04,1.7,14.02,14.17,Et),r(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let f=-2;f<=2;f++){let u=l+f*.719,o=14.859+(f===0?.317:Math.abs(f)===2?.167:0);r(u,.553,.183,.393,14.458,o,h,1.13,.244,.411),r(u,.553,.253,.438,o,o+.115,Et),i(u,(14.458+o)*.5,.948,.134,.173,.083,St,j/8)}}}function R1({bed:r,block:t,comb:e,frieze:n,turn:i,draw:s,plaque:c}){for(let a of be){let l=a*4.28;t(l,0,1.26,1.27,r,1.12,hr),t(l,0,1.43,1.42,.84,1.31,Et),t(l,0,1.21,1.14,1.31,5.49,se),t(l,1.112,1.19,.113,1.348,1.562,At),t(l,1.124,1.213,.144,1.562,1.712,J),t(l,1.138,.758,.086,1.715,5.431,Rt,.78);for(let f of be){let u=l+f*.972;i(u,1.133,[[1.711,.224,J],[1.927,.231,St],[2.032,.171,J],[4.989,.171,At],[5.056,.193,J],[5.208,.231,J]],8),t(u,1.167,.234,.229,5.183,5.486,J)}for(let f=0;f<3;f++){let u=2.362+f*1.183;c(l,u,1.224,.537,.537,.087,J,j/8,.078),c(l,u,1.302,.389,.389,.082,At,j/8,.094),vt(s,[l,u,1.384],[[-.031,.34,J],[.051,.321,St],[.076,.289,J],[.076,.189,Rt],[.114,.151,At],[.118,0,At]],12,j/4)}t(l,0,1.34,1.29,5.49,5.78,Et),t(l,0,1.31,1.25,5.78,5.91,At);for(let f=0;f<7;f++){let u=5.91+f*.354,o=2.79-.298*f,d=5.49-.045*f;t(a*(o+d)*.5,0,(d-o)*.5,1.13,u,u+.354,se,.83+.04*f),t(a*(o+.21),0,.21,1.27,u,u+.354,Et),t(a*(o+.491),1.19,.077,.099,u,u+.354,At),t(a*(o+.179),1.25,.117,.052,u+.057,u+.297,St,.89),t(a*(d-.201),1.152,.217,.077,u,u+.354,J)}let h=a*3.829;c(h,7.255,1.117,.931,.888,.086,Rt,0,.074);for(let f of be){let u=h+f*.601;t(u,1.231,.182,.089,6.838,7.672,J);for(let o of be){let d=7.255+o*.592;t(h+f*.211,1.231,.207,.089,d-.168,d+.168,J),c(u,d,1.196,.132,.121,.074,St,j/8)}}c(h,7.255,1.194,.273,.273,.129,At,j/8),c(h,7.255,1.323,.152,.152,.078,J,j/8)}t(0,0,5.27,1.29,8.388,8.62,Et),t(0,0,5.16,1.17,8.62,9.13,Rt),n(0,1.17,5.1,8.67,.4,17,Et),t(0,0,5.31,1.32,9.13,9.31,Et),e(9.31,3.76)}function I1({bed:r,block:t,plaque:e},n,i){let s=Math.ceil(n/.74),c=Math.min(.215,n*.1),a=(n-4*c)/s;for(let l=0;l<s+4;l++){let h=l<s?a:c,f=l<s?(l+.5)*a:s*a+(l-s+.5)*c,u=l<s?.68+(i-.68)*Math.max(0,1-l/Math.min(7,s)):.68-(l-s+1)*.18;t(0,f,.95,h*.5,r,u-.055,hr),t(0,f,1.01,h*.5,u-.18,u-.035,se,.61);for(let o=-1;o<=1;o++){let d=Math.cos(l*31+o*7.79);t(o*.68,f,.335,h*.487,u-.04,u+.015*d,Et,.94+.063*d)}if(!(l>=s))for(let o of be){if(t(o*.97,f,.12,h*.496,u-.09,u+.14,Et),l%4)continue;let d=o*.952;t(d,f,.237,.246,u,u+.579,se,.93,.19,.207),t(d,f,.244,.254,u+.467,u+.54,At),t(d,f,.269,.274,u+.579,u+.663,Et),t(d,f,.221,.232,u+.663,u+.758,J,1,.124,.138),e(d,u+.287,f+.212,.101,.104,.058,Rt,j/8)}}}function L1({block:r,stairs:t,platform:e,turn:n,draw:i,face:s},c,a){e(c,4.51,3.89,2.68,2.6,.84,4.93,At),t(0,1.28,5.56,2.66,.64,4.93,St);let l=a?24:48;n(0,0,[[4.93,2.58,Et],[5.19,2.46,Rt],[5.29,2.45,J],[5.29,0,J]],l);let h=5.29,f=6.934;function u(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:f}function o(d,p,m){let y=j*d/l,g=m?2.45-(p-h)*.135:1.763;return[g*Math.sin(y),p,g*Math.cos(y)]}for(let d=0;d<l;d++){let p=u(d);p>h&&(s(o(d,h,!0),o(d+1,h,!0),o(d+1,p,!0),o(d,p,!0),se),s(o(d+1,h,!1),o(d,h,!1),o(d,p,!1),o(d+1,p,!1),se,.62)),p<f&&(p!==h&&s(o(d,p,!0),o(d+1,p,!0),o(d+1,p,!1),o(d,p,!1),J),u(d-1)===f&&s(o(d,p,!0),o(d,p,!1),o(d,f,!1),o(d,f,!0),St),u(d+1)===f&&s(o(d+1,p,!1),o(d+1,p,!0),o(d+1,f,!0),o(d+1,f,!1),St))}r(0,2.535,.804,.172,4.93,5.104,J),r(0,2.362,.721,.148,5.104,5.294,J),r(0,2.132,.957,.238,6.932,7.21,St),n(0,0,[[5.28,.767,se],[6.94,.767,se]],l,.51);for(let d=0;d<7;d++){let p=.343*d;V(i,[1.197*Math.sin(p),h+.181*d,1.197*Math.cos(p)],.273,.102,.493,J,0,p)}n(0,0,[[f,0,J],[f,2.228,se],[7.2,2.19,Et],[7.21,2.39,Et],[7.4,2.39,At],[7.54,2.26,Et],[7.59,0,Et]],l);for(let d=0;d<12;d++){let p=(d+.5)*j/12,m=Math.sin(p),y=Math.cos(p);if(n(1.78*m,1.78*y,[[7.52,.37,Et],[7.78,.37,Rt],[7.95,.33,se],[9.21,.29,St],[9.34,.36,Et],[9.49,.38,Et]],8),V(i,[1.837*m,9.309,1.837*y],.404,.143,.331,J,0,p),V(i,[1.842*m,7.765,1.842*y],.391,.189,.356,Rt,0,p),d<=1||d>=10)continue;let g=2.333*m,x=2.333*y;r(g,x,.162,.162,5.297,7.217,Rt,.92,.114,.114,-.14*m,-.14*y),V(i,[g,5.448,x],.2,.105,.238,St,0,p)}n(0,0,[[7.56,.75,se],[9.44,.75,se]],l,.57),n(0,0,[[9.45,0,Et],[9.45,2.29,Et],[9.58,2.38,Rt],[9.84,2.38,St],[9.96,2.29,J],[10.118,2.247,J],[10.118,1.791,se],[10.624,1.73,At],[10.708,1.814,J],[10.82,1.782,Et],[10.82,0,Et]],l);for(let d=0;d<24;d++){let p=d*j/24,m=2.373*Math.sin(p),y=2.373*Math.cos(p);if(V(i,[m,9.725,y],.181,.147,.064,J,j/8,p),V(i,[m*1.023,9.725,y*1.023],.107,.091,.039,At,j/8,p),d%6===0)continue;let g=.152+.092*(1+Math.cos(p*3));V(i,[1.536*Math.sin(p),10.812+g,1.536*Math.cos(p)],.209,g,.202,se,0,p)}}function D1({draw:r,block:t},e,n){let s=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,J,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,Rt,.87);let c=[[-.171,.386,xi],[-.192,.424,J],[-.201,.47,St],[-.185,.497,J],[-.185,.848,St],[-.207,.874,J],[-.194,.914,J],[-.13,.958,Rt],[.13,.958,J],[.194,.914,J],[.207,.874,St],[.185,.848,J],[.185,.497,St],[.201,.47,J],[.192,.424,xi],[.171,.386,J],[-.171,.386,J]],a=n?24:48,l=(f,u,o,d)=>{let p=([m,y,g])=>[g*e,3.24+y*e,s-m*e];r(p(f),p(u),p(o),d)};vt(l,[0,0,0],c,a,j/4);for(let f of be){let u=(o,d,p,m)=>{let y=([g,x,_])=>[g*f,x,_*f];l(y(o),y(d),y(p),m)};for(let o of be){let d=function(m,y,g){let x=j*m/a,_=.673+.111*o*Math.sin(3*x)+y*(g?.034:.061),v=g?.235+.028*o*Math.cos(3*x):.181;return[_*Math.sin(x),_*Math.cos(x),v]};var h=d;let p=o>0?At:Rt;for(let m=0;m<a;m++){let y=d(m,-1,!0),g=d(m,1,!0),x=d(m+1,1,!0),_=d(m+1,-1,!0);u(y,_,x,p),u(y,x,g,p);for(let v of be){let b=d(m,v,!1),M=d(m+1,v,!1);v>0?(u(b,g,x,J),u(b,x,M,J)):(u(b,M,_,J),u(b,_,y,J))}}}for(let o=0;o<6;o++){let d=(o+.5)*j/6;vt(u,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,Rt],[.224,.068,St],[.242,.054,J],[.242,.031,At],[.239,0,At]],n?6:10,j/4)}}}function F1(r){let t=(e,n,i,s)=>{let c=([a,l,h])=>[a,.947+.746*l+.666*h,.963-.666*l+.746*h];r(c(e),c(n),c(i),s)};for(let e=-5;e<=5;e++){let n=1.202*e;V(t,[n,0,-.026],.583,.557,.054,J),V(t,[n,0,.034],.247,.247,.031,Rt,j/8),V(t,[n,0,.067],.157,.157,.028,At,j/8),V(t,[n,0,.102],.087,.087,.024,St,j/8);for(let i of be)V(t,[n+i*.271,-i*.428,.046],.259,.049,.047,Et),V(t,[n+i*.477,-i*.087,.044],.052,.299,.048,Et),V(t,[n+i*.407,i*.242,.047],.122,.058,.043,Et)}}function N1(r,t,e,n){let{block:i,bed:s,draw:c,plaque:a,frieze:l}=r;i(0,-.28,6.77,1.78,s,.259,hr),i(0,-.26,6.81,1.85,-.176,.332,se,.71),i(0,-.26,6.84,1.88,.332,.426,J),i(0,-.304,6.72,1.733,.426,1.47,se,.73,6.72,1.267,0,-.466),F1(c),i(0,-.71,6.797,1.284,1.47,1.56,Rt),i(0,-.71,6.837,1.307,1.56,1.68,J),i(0,-.954,6.698,.913,1.68,4.962,se,.78),i(0,-.885,6.747,1.023,1.68,1.84,J,.69,6.7,.984),i(0,-.906,6.712,.935,1.84,1.91,At);for(let u of be){let o=u*6.354;i(o,-.7,.381,1.014,1.624,4.89,se);for(let p of[1.91,4.499])i(o,-.703,.416,1.046,p,p+.128,Rt),i(o,-.703,.448,1.088,p+.128,p+.203,Et);let d=u*.68;i(d,.012,.049,.053,1.91,4.664,Rt);for(let p of[2.043,4.403])a(d,p,.054,.116,.116,.096,At,j/8)}for(let u of[1.918,4.635])i(0,.006,.68,.056,u,u+.063,Rt);i(0,-.946,6.77,1.04,4.73,4.828,J),i(0,-.946,6.823,1.097,4.828,4.91,At),i(0,-.955,6.788,1.022,4.91,5.26,Rt,.71),l(0,.078,6.694,4.936,.291,19,J),i(0,-.955,6.826,1.09,5.26,5.331,St),i(0,-.955,6.89,1.134,5.331,5.45,Et),D1(r,n,t);let h=-e*4.51,f=e>0?6.88:6.4;i(h,-.994,1.993,1.107,5.45,5.562,Rt);for(let u=-2;u<=2;u++){let o=h+u*.837;if(!(e>0&&u===0))for(let d of[-1.58,-.36])i(o,d,.182,.229,5.562,5.73,Et),i(o,d,.141,.18,5.73,f-.139,J,.77),i(o,d,.179,.221,f-.139,f,St)}if(e>0&&i(h,-1.697,1.817,.212,5.561,f,se,.55),i(h,-.972,2.022,1.102,f,f+.159,J),i(h,-.972,1.973,1.048,f+.159,f+.477,Rt,.9,1.817,.94),i(h,-.972,1.864,.987,f+.477,f+.561,J),l(h,.08,1.903,f+.203,.223,9,St,e===1),e>0)for(let u=-3;u<=3;u++){let o=.112*(4-Math.abs(u));i(h+u*.49,-1.155,.189,.274,f+.561,f+.56+o,J)}}function k1({block:r,bed:t,turn:e,world:n,draw:i,plaque:s},c,a,l){r(0,0,1.77,.79,t,.08,hr),r(0,0,1.53,.59,.08,.615,hr),r(0,0,1.83,.85,-.22,.112,se,.68,1.79,.81),r(0,0,1.78,.81,.112,.17,Et,.82,1.68,.71),r(0,0,1.67,.7,.17,.408,Rt,.42);for(let m of be){for(let y=-5;y<=5;y++){let g=y*.297;r(g,m*.712,.133,.019,.182,.392,J,.86),V(i,[g,.287,m*.741],.073,.073,.014,At,j/8),V(i,[g,.287,m*.756],.039,.039,.014,St,j/8)}for(let y=-2;y<=2;y++)r(m*1.68,y*.268,.019,.118,.182,.392,J,.86),V(i,[m*1.704,.287,y*.268],.06,.06,.014,At,j/8,j/4)}r(0,0,1.69,.71,.398,.442,At),r(0,0,1.7,.72,.442,.491,Et,.86,1.75,.772),r(0,0,1.75,.772,.491,.543,J,.94),r(0,0,1.62,.643,.543,.62,J,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function f(m,y,g=1,x=a?10:20,_){let v=[];for(let[b,M]of y.entries()){let[T,S,w,A]=M,C=y[b-1]??M,E=y[b+1]??M,R=Math.atan2(E[1]-C[1],E[0]-C[0]),P=[];for(let I=0;I<x;I++){let L=I*j/x,F=w*h(Math.cos(L)),N=T-F*Math.sin(R);P.push(n([N,S+.6+F*Math.cos(R),m+A*h(Math.sin(L))+(_?.(N)??0)]))}if(b){let I=C[4]??J,L=P.map((F,N)=>{let k=w?P:v,O=k[(N+x-1)%x],U=k[(N+1)%x],H=v[N];if(!O||!U||!H)throw new Error("Missing contour point");let z=U[0]-O[0],q=U[1]-O[1],W=U[2]-O[2],$=F[0]-H[0],ft=F[1]-H[1],yt=F[2]-H[2],Vt=q*yt-W*ft,Zt=W*$-z*yt,me=z*ft-q*$,je=Math.max(1e-9,Math.hypot(Vt,Zt,me));return[Vt/je,Zt/je,me/je]});for(let F=0;F<x;F++){let N=(F+1)%x,k=v[F],O=v[N],U=P[N],H=P[F];if(!k||!O||!U||!H)throw new Error("Incomplete carving");C[2]&&c(k,O,U,I,g,L[F],L[N],L[N]),w&&c(k,U,H,I,g,L[F],L[N],L[F])}}v=P}}function u(m,y,g,x,_,v,b=J,M=1){f(g,[[m,y-_,0,0,b],[m,y-_*.65,x*.81,v*.81,b],[m,y,x,v,b],[m,y+_*.65,x*.81,v*.81,b],[m,y+_,0,0]],M,a?8:12)}f(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,Rt],[.132,.225,.26,.441,St],[.098,.23,.278,.464,At],[-.022,.235,.281,.462,St],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,At],[-.848,.97,.212,.313,St],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let o=(m,y,g,x)=>{let _=([v,b,M])=>[-.525-.661*b+.75*M,1.514+.75*b+.661*M,-v];i(_(m),_(y),_(g),x)};for(let m of be){V(o,[m*.169,.024,-.036],.137,.093,.063,At,-m*.17),V(o,[m*.259,.042,-.034],.062,.124,.069,St,-m*.17),V(o,[m*.198,.022,.036],.069,.058,.015,Rt,-m*.17);for(let y=0;y<3;y++)V(o,[m*(.115+.041*y),-.086,.009],.018,.069-y*.011,.027,J,m*(.11+y*.17))}vt(o,[0,0,0],[[-.09,.118,Rt],[.041,.117,St],[.057,.103,At],[.057,.077,J],[.077,.046,J],[.077,0,J]],16,j/4);for(let m of be){let y=m*.228;f(y,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,Rt],[.643,.848,.2,.212,St],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,St],[1.079,.338,.15,.166,At],[1.102,.248,.143,.16,St],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),u(1.245,.059,y,.287,.058,.185,Rt,.7),u(1.211,.144,y,.225,.106,.166),u(1.285,.174,y,.076,.087,.175,At);for(let g=0;g<5;g++){let x=y+m*(.063*g-.132),_=1-g*.084;u(1.419-g*.01,.139,x,.105*_,.063*_,.041*_)}s(1.089,.892,m*.354,.08,.066,.051*m,St,.197),f(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,St],[-.899,.557,.176,.152,At],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,St],[-.42,.447,.155,.139,At],[-.332,.516,.154,.135,St],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),u(-.124,.636,m*.416,.148,.117,.096);for(let g=0;g<4;g++){let x=.574+.05*g,_=.108+.014*g;f(m*(.414+.017*g),[[-.201,x-.044,0,0],[-.137,x-.018,.039,.05],[-.063,x,.033,.05],[.013,x+.004,.033,.045],[_-.039,x+.008,.03,.041],[_-.011,x+.009,.025,.033],[_,x+.008,0,0]],1,a?8:12,v=>-m*1.69*(v-.016)**2)}f(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),vt(i,[-.378,1.076,m*.521],[[-.026,.074,Rt],[.026,.07,St],[.036,.048,At],[.036,0,At]],10,m*j/4),vt(i,[.04,.853,m*.453],[[-.016,.099,Rt],[.026,.103,St],[.038,.078,At],[.05,.049,J],[.05,0,J]],12,m*j/4)}if(e(.021,0,[[1.069,0,J],[1.069,.214,J],[1.117,.248,Rt],[1.154,.278,J],[1.246,.393,St],[1.267,.414,Rt],[1.31,.443,At],[1.337,.458,J],[1.386,.467,St],[1.404,.451,J],[1.404,.392,J],[1.37,.37,J],[1.267,.196,J],[1.267,0,J]],a?24:48,.91),l>0){let m=1.267+.128*l/100,y=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,y+.001,wh],[m,0,wh]],a?24:48)}let d=-.906;f(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,a?16:32);for(let m of be){let _=function(v,b,M,T,S,w,A,C=1){let E=[];for(let R of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let P=1-Math.abs(R)**2;E.push([g+b*R,v+.013*R*m+w*P,M*P**.58,S*P**.49,A])}f(T,E,C,a?8:12,x)};var p=_;u(d+m*.276,1.274,.037,.085,.153,.095);let y=d+m*.307;s(y,1.823,.078,.084,.155,.046,Rt,0,.09),vt(i,[y,1.83,.113],[[-.047,.118,J],[.041,.118,St],[.063,.109,At],[.077,.085,At],[.077,.063,J],[.068,.054,xi],[.048,.046,xi],[.048,.023,St],[.061,.018,St],[.061,0,St]],a?12:24,j/4);let g=d+m*.122,x=v=>-1.04*(v-d)**2;_(1.264,.118,.069,.236,.066,.002,J),_(1.334,.111,.043,.275,.025,.001,xi,.65),_(1.334,.094,.029,.283,.022,.001,E1,.68),_(1.334,.036,.027,.303,.006,0,xi,.97),_(1.349,.128,.039,.274,.053,.037,J),_(1.327,.115,.022,.272,.036,-.025,J),u(d+m*.053,1.233,.296,.045,.038,.046),u(d+m*.047,1.215,.327,.024,.012,.019,xi,.66)}f(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),u(d,1.133,.277,.113,.019,.024,xi,.76),f(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),f(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),f(0,[[d,1.423,0,0],[d,1.423,.308,.31,St],[d,1.456,.322,.326,Rt],[d,1.597,.321,.327,At],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,a?16:32);for(let m=-2;m<=2;m++){let y=d+m*.116,g=.321-.013*m*m,x=m===0?.092:.062;vt(i,[y,2.127,g],[[-.029,x,St],[.029,x,J],[.041,x*.82,At],[.041,x*.52,At],[.035,0,At]],6,j/4)}for(let m of be)for(let y=-2;y<=2;y++)u(d+m*(.316-.009*y*y),1.52,.108*y,.027,.062,.039,J)}function Th(r,t,e){let n=Math.round(r.terraceLevels);if(r.oreForge){let c=r.oreForge;if(vh(ri(t,r,-.72,-.92,c),e),Mh(ri(t,r,...E0(c),c,A0),e),r.tideWheel){let[a,,l]=Ls(r);Sh(ri(t,r,a,l,r.tideWheel,Is(r)),r.tideDraft)}}let i=-.72-7.65*r.terraceSpread*Math.max(.8,r.rainTemple),s=.398;if(r.rainTemple){let c=ri(t,r,i,-4.32,r.rainTemple,s);P1(c,n),nr(t,"lintel",(a,l,h)=>c.world([a,9.154-h,.981+l]))}if(r.twinShrines){let c=r.riverEnabled?23.5:2.2;C1(ri(t,r,-.72,-c-7.75*r.twinShrines,r.twinShrines),n)}if(r.stoneGateway){let c=ri(t,r,-.72,-1.39,r.stoneGateway);R1(c),d0(t,(a,l,h)=>c.world([3.266+a,3.36+l,1.113+h]),e)}if(r.causeway){let c=4.42*r.rainTemple,a=c?i+Math.sin(s)*c:-6.28,l=c?-4.32+Math.cos(s)*c:.42;I1(ri(t,r,a,l,1,.57),r.causeway,Math.max(.84,2.24*r.rainTemple))}if(r.roundLookout){let c=-.72+7.05*r.terraceSpread*Math.max(.8,r.roundLookout);L1(ri(t,r,c,-3.51,r.roundLookout,-.59),n,e)}if(r.courtWalls)for(let c of be){let a=-.72+c*4.75*r.terraceSpread,l=ri(t,r,a,5.03,r.courtWalls,-c*j/4);N1(l,e,c,r.courtRing),c===1&&nr(t,"brow",(h,f,u)=>l.world([-4.51+h,7.194+f,.086+u]))}r.chacMool&&k1(ri(t,r,-.72,3.31,r.chacMool,r.chacYaw*j/360),t,e,r.chacWater)}var Eh=[[0,1],[1,2],[2,3],[3,0]],jc=0,ur=4,mn=5,U1=6,ki=12,Qn=25,Jt=26,Ui=27,Yt=126,fr=127,sa=-.72,si=[-1,1];function Je(r,[t,e,n],i=0,s=1){let c=Math.cos(i)*s,a=Math.sin(i)*s,l=([h,f,u])=>[t+c*h+a*u,e+s*f,n+c*u-a*h];return(h,f,u,o)=>r(l(h),l(f),l(u),o)}function Xe(r,t,e,n,i,s){V(r,[0,(i+n)/2,0],t,(i-n)/2,e,s);let c=i-.004;Se(r,[-t,c,e],[t,c,e],[t,c,-e],[-t,c,-e],jc)}function Ni(r,t,e,n,i,s,c){vt(r,t,[[-i,e-n,s],[-i,e,s],[i,e,s],[i,e-n,s],[-i,e-n,s]],c,Math.PI/2)}function ra(r,t,e,n,i,s,c,a){let l=(o,d,p)=>[Math.sin(o)*d,Math.cos(o)*d,s+p],h=o=>[l(t,n,o),l(e,n,o),l(e,i,o),l(t,i,o)],f=h(c),u=h(-c);Se(r,f[0],f[1],f[2],f[3],a),Se(r,u[3],u[2],u[1],u[0],a);for(let[o,d]of Eh)Se(r,f[d],f[o],u[o],u[d],a)}function Zc(r,t,e,n,i){let s=Je(r,t,0,e);if(vt(s,[0,0,0],[[-.31,.93,Jt],[.04,1,Yt],[.17,.91,Jt],[.17,.75,Yt],[.21,.68,n],[.39,.47,n],[.45,0,n]],i?8:16,Math.PI/2),!i)for(let a=0;a<4;a++){let l=a*j/4;V(s,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,Yt,l)}}function Jc(r,t,e,n){let i=Je(r,t,0,e);if(vt(i,[0,0,0],[[0,.34,Qn],[.12,.33,Yt],[.18,.23,fr],[.52,.185,Jt],[.54,.26,Yt],[.71,.11,Jt],[.91,0,Jt]],n?6:10),!n){for(let s=0;s<6;s++){let c=s*j/6;V(i,[.206*Math.sin(c),.35,.206*Math.cos(c)],.018,.187,.022,Jt,0,c)}vt(i,[0,.27,0],[[0,.223,Yt],[.032,.22,Yt]],10)}}function B1(r,t,e,n){let i=e*4.37;for(let a of si){let l=Je(r,[a*4.42,0,0]);Xe(l,1.29,1.25,t,.36,Qn),Xe(l,1.19,1.17,.36,.66,mn),Xe(l,.96,.89,.66,.66+i,ur);let h=Je(l,[0,.66+i,0]);for(let o of si)V(l,[o*.805,.66+i/2,.937],.09,i/2,.117,ki),V(l,[o*.805,.66+i/2,1.06],.022,i/2,.014,Yt),V(h,[0,-.12,o*.957],1.09,.137,.097,Jt);V(h,[0,0,0],1.17,.084,1.19,mn),V(h,[0,.128,0],1.04,.047,1.13,Yt);let f=Je(h,[a*.765,.17,0]),u=a<0?2.85:1.73;V(f,[0,.18,0],.71,.18,.82,Qn);for(let o of si)V(f,[o*.405,.33+u/2,0],.165,u/2,.66,ur),V(f,[o*.405,.33+u/2,.68],.084,u/2,.056,ki),n||V(f,[o*.405,.33+u/2,.743],.018,u/2,.012,Yt);if(V(f,[0,u+.44,0],.74,.125,.89,mn),V(f,[0,u+.65,0],.58,.092,.68,Jt),Jc(f,[0,u+.72,0],.98,n),!n)for(let o=0;o<9;o++){let d=o%4===1?Ui:Yt;V(h,[(o-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let s=Je(r,[0,.826+i,0]),c=Math.PI/35;for(let a=-17;a<=17;a++){let l=a*c,h=l-c*.5,f=l+c*.5,u=.83+(a%4===0?.068:.007*Math.sin(3*a)),o=a%4===0;ra(s,h,f,3.49,o?4.52:4.28+.049*Math.sin(7*a),0,u,o?mn:ur),ra(s,h,f,3.54,3.82,u,.05,ki),n||(ra(s,h,f,3.79,3.86,u+.065,.034,Yt),ra(s,h+.006,f-.006,3.62,3.69,u+.057,.023,o?Ui:Jt),o&&V(s,[4.085*Math.sin(l),4.085*Math.cos(l),u+.03],.123,.123,.054,Yt,l+Math.PI/4))}if(Ni(s,[0,4.18,.978],.65,.21,.164,Jt,n?14:32),Zc(s,[0,4.18,1.134],.537,fr,n),!n)for(let a=0;a<16;a++){let l=a*j/16;V(s,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,a%2?.102:.19,.047,Yt,l)}}function O1(r,t,e,n){for(let i of si){let s=Je(r,[sa+i*5.83,0,.29]),c=2.24,a=i>0||e>2;for(let l=0;l<=e;l++){let h=Je(s,[0,0,l*c]),f=l===e&&a,u=f?1.14+.28*i:3.97+.44*i;if(Xe(h,.72,.67,t,.26,Qn),Xe(h,.57,.57,.26,.54,mn),Xe(h,.374,.38,.54,u,ur),f){V(h,[.04,u,.026],.335,.108,.351,mn,-.19);continue}if(V(h,[0,u-.21,0],.452,.086,.45,Jt),V(h,[0,u-.034,0],.527,.11,.534,mn),l===e||l===e-1&&a){Jc(h,[0,u+.07,0],.84,n);continue}if(V(h,[0,u+.238,c/2],.483,.171,c/2,ur),V(h,[0,u+.476,c/2],.555,.071,c/2,Qn),V(h,[-.49*i,u+.224,c/2],.051,.075,c/2,ki),!n){for(let o of si)V(h,[-.38*i,u/2+.21,.261*o],.048,(u-.71)/2,.059,mn);for(let o=0;o<6;o++)V(h,[-.546*i,u+.224,(o+.5)*c/6],.016,.051,.051,o%3?Yt:fr)}}}}function z1(r,t,e,n,i){let s=Je(r,[sa+e*4.28,0,1.31],-.67*e);Xe(s,.88,.93,t,.45,Qn),Xe(s,.73,.8,.45,1.21,ur),Xe(s,.84,.89,1.21,1.36,Jt),Xe(s,.78,.83,1.36,1.57,mn);let c=Je(s,[0,1.57,0],0,n),a=(f,[u,o,d],p,m=0)=>{let y=Je(c,f),g=([x,_,v])=>[x*u,_*o,v*d+_*m];Hs((x,_,v,b)=>y(g(x),g(_),g(v),b),[0,0,0],1,p,i?6:10)};a([0,.25,-.12],[.46,.286,.66],Qn),a([0,.923,-.135],[.525,.744,.811],mn,.35),a([0,1.77,.335],[.215,.858,.254],U1,.132),a([0,2.504,.515],[.316,.289,.39],ki,.054),vt(c,[0,2.693,.538],[[0,.258,Jt],[.079,.284,Yt],[.124,.176,Jt],[.39,0,Jt]],8);for(let f of si)if(a([f*.27,2.551,.672],[.061,.1,.103],Yt),a([f*.301,2.552,.696],[.042,.064,.061],Ui),a([f*.445,.848,-.237],[.181,.506,.769],ki,.467),!i)for(let u=0;u<7;u++){let o=f*(.61-.009*(u-3)**2),d=.762+.077*u;Mt(c,[o,d+.183,.256-.033*u],[o*.897,d-.39,-.587-.051*u],.041,u%3===0?Yt:Jt)}vt(c,[0,2.12,.381],[[-.134,.236,Yt],[-.11,.246,Jt],[.048,.227,Yt],[.073,.224,Yt]],10);let l=i?4:9,h=(f,u)=>{let o=f/l,d=.128*(1-o),p=u*j/8;return[d*Math.sin(p),2.484-.723*o*o+d*Math.cos(p),.798+1.12*o-.283*o*o]};for(let f=0;f<l;f++)for(let u=0;u<8;u++){let o=f===0||f===l-1?Yt:Jt;c(h(f,u),h(f+1,u),h(f,u+1),o),f<l-1&&c(h(f,u+1),h(f+1,u),h(f+1,u+1),o)}}function H1(r,t,e,n){let i=Je(r,[-4.935,0,2.454]);Xe(i,.98,.56,t,1.523,ur),Xe(i,1.025,.56,1.523,1.662,mn);for(let l of si)V(i,[l*.887,1.664,0],.038,.006,.56,Yt),V(i,[l*.755,1.664,0],.018,.006,.56,Jt);let s=Je(r,[1.13,0,3.014]),c=(l,h,f)=>[-h*Math.cos(l*.059),f,h*Math.sin(l*.059)],a=(l,h,f,u,o,d)=>{let p=g=>[c(l,h,g),c(l+1,h,g),c(l+1,h+o,g),c(l,h+o,g)],m=p(f),y=p(u);Se(s,m[3],m[2],m[1],m[0],d);for(let[g,x]of Eh)Se(s,m[g],m[x],y[x],y[g],d);if(u===t){let g=p(f-.004);Se(s,g[3],g[2],g[1],g[0],jc)}};for(let l=0;l<e;l++){let h=1.662-.152*l,f=l<3?2.05:1.75+.074*Math.cos(6*l);if(a(l,5.04,h,t,f,l%4?mn:Qn),!n&&l%4===0){let u=(l+.5)*.059,o=5.04+.5*f;V(s,c(l+.5,o,h+.003),.107,.006,.107,Yt,0,Math.PI/4+u),V(s,c(l+.5,o,h+.012),.071,.005,.071,ki,0,Math.PI/4+u)}if(!n||l%4===0)for(let u of[5.14,4.864+f])a(l,u,h+.009,h-.025,.076,l%4?Jt:Ui)}}function Ah(r,t,e,n){let i=Je(r,[sa+1.92*e,0,4.86],-.29*e);Xe(i,.425,.41,t,-.37,Qn),Xe(i,.268,.211,-.37,1.645,mn),Xe(i,.31,.256,1.645,1.753,Jt),V(i,[0,.691,.213],.198,.903,.031,Jt);for(let s of si)V(i,[.19*s,.691,.249],.013,.91,.016,Yt);for(let s=0;s<=14;s++){let c=s%5===0,a=c?.158:.082;V(i,[a-.158,s/10,.248],a,c?.021:.012,.014,c?Ui:fr),!n&&s>0&&s%5===0&&V(i,[0,s/10,.282],.044,.044,.022,Yt,Math.PI/4)}Jc(i,[0,1.752,0],.768,n)}function V1(r,t,e,n){let i=Je(r,[3.026,0,3.923],-.481);Xe(i,1.05,.7,t,.28,Qn),Xe(i,.886,.614,.28,.503,mn),Xe(i,.566,.402,.503,.805,Jt);let s=Je(i,[0,.804+1.37*e,0],0,e),c=[0,0,0],a=(h,f,u)=>[Math.sin(h)*f,Math.cos(h)*f,u],l=n?28:64;Ni(s,c,1.51,.224,.118,Jt,l),Ni(s,[0,0,.125],1.524,.048,.033,Yt,l),Ni(s,[0,0,.131],1.31,.039,.022,Ui,l),Ni(s,c,.972,.063,.062,Yt,l),Ni(s,c,.377,.076,.073,Jt,l/2),n||Ni(s,[0,0,.077],.914,.026,.019,Jt,l);for(let h=0;h<48;h++){let f=h%6===0,u=h*j/48;if((f||!n)&&V(s,a(u,1.395,.138),f?.041:.017,f?.092:.043,.028,f?fr:Yt,u),!f)continue;let o=a(u,h%12===0?1.346:.968,.02),d=a(u,.28,.137),p=a(u-.371,.315,.019),m=a(u+.371,.315,.019);if(s(p,d,o,Yt),s(d,m,o,Jt),s(m,p,o,Qn),h%12===0&&Zc(s,a(u,.956,.107),.127,fr,n),!n){let y=u+j/16,g=a(y,1.122,.031);Ni(s,g,.168,.034,.045,Jt,12),V(s,a(y,1.122,.116),.115,.115,.029,Yt,y+Math.PI/4),V(s,a(y,1.122,.154),.07,.07,.019,ki,y+Math.PI/4),V(s,a(y,1.122,.182),.034,.034,.016,fr,y+Math.PI/4)}}Zc(s,[0,0,.193],.374,Ui,n);for(let h of si)Mt(s,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,Jt),n||Hs(s,[h*1.492,0,0],.134,Yt,8)}function Ph(r,t,e){if(!(r.relicGate||r.relicBays||r.relicIbis||r.relicSteps||r.relicGauge||r.relicDial))return 0;let n=(a,l,h,f)=>{f===jc?t(a,l,h,4,.72):t(a,l,h,6+f%100/256,f===Jt||f===Ui?.38:1)},i=-r.depth-.23;if(r.relicGate&&B1(Je(n,[sa,0,-1.034]),i,r.relicGate,e),r.relicBays&&O1(n,i,r.relicBays,e),r.relicIbis)for(let a of si)z1(n,i,a,r.relicIbis,e);let s=0,c=(a,l,h,f)=>{s+=3,n(a,l,h,f)};return r.relicSteps&&H1(c,i,r.relicSteps,e),r.relicGauge&&Ah(c,i,1,e),r.relicGauge>1&&Ah(c,i,-1,e),r.relicDial&&V1(c,i,r.relicDial,e),s}var Kc=6,ns=6.125,Ch=6.25,G1=6.375,W1=6.4375,{sin:X1,cos:q1,max:oa,min:Rh,hypot:Y1,floor:ca,round:Ih,imul:aa,PI:Z1}=Math;function oi(r,t,e){let n=aa(r,374761393)^aa(t,668265263)^aa(e,1274126177);return n=aa(n^n>>>13,1274126177),((n^n>>>16)>>>0)/4294967296}function $c(r,t,e){let n=ca(r),i=ca(t),s=r-n,c=t-i,a=s*s*(3-2*s),l=c*c*(3-2*c);return(1-l)*((1-a)*oi(n,i,e)+a*oi(n+1,i,e))+l*((1-a)*oi(n,i+1,e)+a*oi(n+1,i+1,e))}function Lh(r,t,e){let n=(l,h,f,u,o,d,p=[1,1,1,1])=>{t(l,h,f,o,[p[0],p[1],p[2]],d),t(l,f,u,o,[p[0],p[2],p[3]],d)};function i(l,h,f,u){let o=u*r.monumentHeight,d=.78*u,p=o/r.tiers,m=d/r.tiers,y=Rh(1,oa(.35,(28-r.tiers)/11)),g=r.tiers-oa(1,Ih(r.tiers*.069)),x=e||r.tiers<12?10:18,_=r.tiers<12?.07:0,v=y>.4?64:0,b=[[-r.depth-.2,d,0],[0,d,0]];for(let S=1;S<=g;S++){let w=p*S,A=d-m*(S-y);_&&b.push([w-_,A,128*S]),b.push([w,A-_,128*S+(_&&v)],[w,d-m*S,128*S+v])}let M=d-m*g,T=p*g;for(let S=0;S<4;S++){let w=.54+S*Z1/2,A=X1(w),C=q1(w),E=(H,z,q)=>[h+A*q+C*H,z,f+C*q-A*H];t([h,.05,f],E(-d,.05,d),E(d,.05,d),4,.8),t(E(-M,T,M),E(M,T,M),[h,o,f],Ch,1);let R=(H,z,q,W)=>{if(W<=0||H===b.length-1)return 0;let $=z%x===0,ft=Ih(W/p);if($)return .1+.9*oi(ft,l+(S+z/x)%4,5)**3;let yt=l+S;return .07*oi(ft,z,yt)+.12*$c(q*1.7,W*1.3,yt)+1.3*oa(0,$c(q*.5,W*.36,yt+40)-.6)},P=[];if(b.forEach(([H,z,q],W)=>{let $=Array.from({length:x+1},(ft,yt)=>{let Vt=oa(.7*z,z-.45),Zt=yt===0?-z:yt===x?z:Vt*(2*(yt-1)/(x-2)-1),me=R(W,yt,Zt,H);return{p:E(Zt,H,z),d:W?ca(512*Rh(me,P[yt].d+H-b[W-1][0]))/512:0}});for(let ft=0;W&&ft<x;ft++){let yt=[P[ft],P[ft+1],$[ft+1],$[ft]],[Vt,Zt,me,je]=yt.map(({p:xt,d:Nt})=>[xt[0],xt[1]-.5*Nt,xt[2]]),Le=[me[0]-Vt[0],me[1]-Vt[1],me[2]-Vt[2]],Ue=[je[0]-Zt[0],je[1]-Zt[1],je[2]-Zt[2]],De=!v&&H===b[W-1][0]?[A*o,d,C*o]:[Le[1]*Ue[2]-Le[2]*Ue[1],Le[2]*Ue[0]-Le[0]*Ue[2],Le[0]*Ue[1]-Le[1]*Ue[0]],Be=Y1(...De)||1,ge=yt.map(({d:xt},Nt)=>1+xt+2*(q+2*ft+(Nt>1?1:0)));n(yt[0].p,yt[1].p,yt[2].p,yt[3].p,W1,[De[0]/Be,De[1]/Be,De[2]/Be],ge)}P=$}),u<19||r.tiers<25)continue;let I=[.88,.88,.88,.88],L=26,F=.2,N=T+.03,k=M-.06,O=(H,z,q=0)=>{let W=d*(1-z/o)+m*y+.04;return E(H*W,z,W-q)},U=H=>o*.74+.17*ca(12*$c(H*.21,S,l)+2*oi(H,S,l));for(let H=0;H<L;H++){let z=2*H/L-1,q=2*(H+1)/L-1,W=U(H);n(O(z,W),O(q,W),O(q,N),O(z,N),ns,void 0,I),n(O(z,N),O(q,N),E(q*k,N,k),E(z*k,N,k),ns,void 0,I),n(O(z,W,F),O(q,W,F),O(q,W),O(z,W),ns,[0,-1,0],I);let $=H?U(H-1):W,ft=$>W?-1:1;$!==W&&n(O(z,W),O(z,$),O(z,$,F),O(z,W,F),ns,[ft*C,0,-ft*A],I)}}}i(10,-8.8*r.monumentSpacing,-17.8,14.1),i(20,9.4*r.monumentSpacing,-14,11.25),i(30,1.1*r.monumentSpacing,-32,19.1);function s(l,h,f,...u){let o=([g,x,_])=>[[l-x,g,h+_],[l+x,g,h+_],[l+x,g,h-_],[l-x,g,h-_]];for(let g=1;g<u.length;g++){let x=o(u[g-1]),_=o(u[g]);for(let v=0;v<4;v++)n(x[v],x[(v+1)%4],_[(v+1)%4],_[v],f)}let[d,p,m,y]=o(u.at(-1));n(d,p,m,y,f)}function c(l,h,f,u,o){n([l-f,o,h+u],[l+f,o,h+u],[l+f,o,h-u],[l-f,o,h-u],4,void 0,[.9,.9,.9,.9])}let a=-r.depth-.1;for(let l of[-1,1]){let h=-.72+l*6.04,f=-4.15;s(h,f,ns,[a,1.06,1.12],[4.63,.933,.986]),c(h,f,.92,.97,4.62),l===1&&nr(t,"ship",(u,o,d)=>{let p=4.04+o,m=1-.12*((p+r.depth+.1)/(4.73+r.depth));return[h+u,p,f+1.12*m+d]}),s(h,f,Kc,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),s(h,f,Kc,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),s(h,f,G1,[5.21,.28,.28],[8.02,.185,.185]),s(h,f,Ch,[8.02,.185,.185],[8.64,.002,.002]);for(let u=0;u<5;u++){let o=h+l*(1.68+u*1.43),d=4.18-u*.58+.22*oi(u,l,7);s(o,-4.4,ns,[a,.72,1.21],[d,.72,1.17]),c(o,-4.4,.69,1.16,d-.01);let p=d+.14+.05*oi(u,0,l),m=1.23+.05*oi(0,u,9);s(o,-4.4,Kc,[d,.68,1.15],[d,.76,m],[p,.75,m-.02])}}}var cn=[-1,1],la=0,pr=32,qe=33,mr=34,_t=35,Fe=36,zt=37,dr=38,j1=39,tl=41,rs=44,Vs=45,ha=46,Nh=47,J1=48,K1=49,$1=50,is=53,bi=54,Dh=55,Q1=95,Qc=96,Fh=97;function gr({box:r,preview:t},e,n,i,s,c){let a=Math.ceil(2*s/1.45);for(let l=0;l<=a;l++){let h=s*(l*2/a-1);r(e+(c?0:h),n+.5,i+(c?h:0),.026,.51,.026,_t)}for(let l of[.51,1.02])t&&l<1||r(e,n+l,i,c?.025:s,.026,c?s:.025,l>1?zt:_t)}function el({box:r,rod:t,preview:e},n,i,s,c){let a=(l,h,f=0)=>[n+c*l,i+h,s+f];for(let l of cn){let h=a(.049*l,.094,.14*l);r(...h,.152,.09,.074,bi);let f=a(-.053,.57,l*.097);t(h,f,.071,_t,6),t(f,a(.042,.915,l*.09),.094,_t,6);let u=a(.02,1.117,l*.229);t(a(.039,1.361,l*.186),u,.079,Qc,6),e||t(a(.029,1.273,l*.202),a(.026,1.224,l*.211),.084,Fh,6),t(u,a(-.223,1.126,.093*l),.068,_t,6,!0)}r(...a(.025,1.157),.139,.274,.174,Qc,.112,.21),r(...a(.018,1.196),.14,.034,.202,Fh),r(...a(.19,1.17),.061,.196,.128,_t),t(a(0,1.386),a(-.043,1.627),.117,bi,8,!0),t(a(-.034,1.609),a(-.043,1.728),.148,Qc,8,!0),t(a(-.061,1.589),a(-.061,1.621),.157,zt,8),e||r(...a(-.163,1.547),.023,.038,.096,rs)}function tg(r,t){let{box:e,rod:n,light:i,preview:s}=r,c=6.48+t.citySluice,a=c+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,la),e(-.72,3.1,-3.341,2.72,3.2,.105,qe),e(-.72,6.295,-3.63,2.72,.119,.39,_t),e(-.72,6.417,-3.284,2.75,.024,.103,zt),e(-.72,6.156,-3.291,2.47,.042,.036,Dh),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,_t),e(-.72,(a+6.09)/2,-5.73,2.86,(a-6.09)/2,.26,bi),e(-.72,a-.14,-4.56,2.82,.13,1.19,_t),e(-.72,6.57,-5.392,1.89,.061,.048,Dh);for(let f=-7;f<=7;f++)e(-.72+.259*f,(a+6.21)*.5,-5.239,.028,(a-6.21)*.5,.048,_t)}for(let f=-3;f<=3;f++)e(-.72+f*.68,3.06,-3.239,.049,3.11,.051,_t),s||e(-.72+f*.68,1.21,-3.163,.079,.058,.036,Fe);for(let f of[.46,2.37,4.28])e(-.72,f,-3.196,2.33,.043,.031,_t);e(-.72,c+.372,-3.98,2.53,.37,.135,qe),e(-.72,c+.078,-3.818,2.53,.08,.069,_t),e(-.72,c+.647,-3.805,2.53,.069,.053,zt);for(let f=-3;f<=3;f++)e(-.72+f*.71,c+.355,-3.782,.028,.28,.064,_t);for(let f of cn){let u=S=>-.72+f*S,o=f<0?rs:Vs,d=u(2.56),p=u(t.cityChannel),m=(h-2.37)*.5,y=u(2.37+m);e(y,3,-3.44,m,3.34,.51,pr),e(y,(a+5.84)/2,-4.53,m,(a-5.84)/2,1.27,qe),e(1.18*f,.106,.49,.124,.312,.51,Q1),e(d,(a-.27)/2,-2.9,.429,(a+.27)/2,.419,pr,.342,.286),e(d,a-.048,-2.85,.455,.138,.451,_t),e(d,3.24,-2.44,.284,2.93,.123,_t),e(d,3.13,-2.28,.194,2.49,.057,bi),i(d,3.15,-2.215,.053,2.39,o);for(let S of cn)e(d+.235*S,3.21,-2.298,.033,2.83,.051,zt);for(let S=0;S<7;S++){let w=.54+S*.843;e(d,w,-2.199,.291,.046,.064,Fe),s||(e(d+f*.233,w,-2.121,.042,.042,.018,zt),e(d-f*.229,w,-2.12,.041,.043,.017,zt))}e(d,6.869,-2.451,.312,.602,.127,qe),i(d,6.79,-2.27,.099,.241,Nh);let g=u(1.57);n([g,c+.211,-3.643],[g,a+.13,-3.643],.081,zt,8),n([g,c+.436,-3.643],[g,a-.131,-3.643],.141,Fe,10,!0),e(g,c+.28,-3.637,.123,.092,.148,_t),i(u(.804),c+.053,-3.721,.594,.036,o),e(u(1.986),c+.075,-3.712,.411,.081,.054,dr);let x=(t.cityChannel-2.65)*.5+.68;e(u(2.37+x),6.096,-2.477,x,.113,.659,mr),gr(r,u(2.62+x),6.206,-1.892,x-.233,!1);let _=p+f*.37,v=c+2.2+f*.48,b=S=>[_,S,-4.41];n(b(a-.36),b(a+.216),.422,_t,12,!0),n(b(a+.148),b(a+.204),.439,zt,12),n(b(a-.23),b(v-.06),.337,Fe,s?9:15),n(b(v-.45),b(v-.248),.367,o,12),n(b(v-.245),b(v),.397,_t,12,!0),n(b(v),b(v+.013),.304,bi,12,!0),e(_+f*.59,a+.495,-4.51,.328,.497,.486,is);let M=Math.ceil((a-6.21)/.31),T=u(3.203);for(let S of cn)e(T+S*.231,(a+6.788)*.5,-2.666,.024,(a-5.622)*.5,.035,zt);for(let S=0;S<M;S++)e(T,6.307+S*(a-6.255)/M,-2.65,.243,.021,.031,zt)}e(-.72,a-.131,-3.314,h,.131,.779,_t),e(-.72,a-.151,-2.523,2.23,.12,.057,qe),e(-.72,a-.261,-2.453,2.13,.032,.067,zt),gr(r,-.72,a,-2.609,2.886,!1),t.cityWorks>.82&&el(r,-.72+1.79,a,-3.015,1)}function eg({rod:r,box:t,preview:e},n,i){let s=Math.round(n.cityPipes);if(!s)return;let c=7.51+n.citySluice;for(let l=0;l<s;l++){let h=-.72+i*(3.227+l*.404),f=l%2?.117:.168,u=5.55-.283*l,o=(m,y=-2.044)=>[h,m,y];r(o(-.29),o(u-.34),f,Fe,e?6:10);let d=m=>o(u-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)r(d(m/p),d((m+1)/p),f,Fe,e?6:10);r(d(1),o(u,-3.04),f,Fe,e?6:10);for(let m of[.45,1.86,3.36,u-.57])r(o(m-.06),o(m+.06),f+.034,zt,8,!0);if(l===0){let m=[h,2.51,-1.51];r(o(2.51),m,.079,zt,8,!0);let y=x=>[h+.312*Math.cos(x),2.51+.312*Math.sin(x),-1.507],g=e?8:16;for(let x=0;x<g;x++){let _=x*2*Math.PI/g,v=y(_);r(v,y((x+1)*2*Math.PI/g),.035,Fe,5),x%(g/4)===0&&r(m,v,.024,zt,4)}}e||(r(o(u,-2.85),o(u,-2.742),f+.054,dr,10,!0),r(o(.58),o(.78),f+.011,_t,8))}for(let l of[.45,1.86,3.36]){let h=-.72+i*(3.228+(s-1)*.202);t(h,l,-1.813,s*.207,.054,.051,_t);for(let f of cn)t(h+f*(s*.206),l,-2.386,.042,.047,.566,_t)}let a=-.72+i*(n.cityChannel+1.05);t(a,c+.041,-3.285,.96,.088,.521,mr),t(a,c+.537,-3.061,.54,.41,.387,is),t(a,c+.984,-3.061,.567,.059,.397,zt)}function ng(r,t,e,n,i){let{box:s,rod:c,preview:a}=r,l=-.72+e*t.cityChannel,h=E=>l+e*E,f=t.outfallHeight,u=.5*t.outfallWidth,o=f-u-.113,d=f-u>i+.28,p=e===-1?rs:Vs,m=h(2.49),y=E=>[m,E,n];s(h(.824),o,n,1.001,.098,u+.182,_t),s(h(.791),o+.095,n,.925,.034,u+.162,qe),s(h(-.188),o,n,.041,.072,u+.169,dr),s(h(-.183),f+u+.11,n,.091,.072,.131,Nh),c([h(-.435),f,n],[h(-.368),f,n],u+.061,p,a?10:18,!0);let g=h(.258),x=f+u+.29;c([g,f+u,n],[g,x,n],.046,zt,6),c([g,x,n-.092],[g,x,n+.084],.167,_t,12,!0),c([g,x,n+.085],[g,x,n+.091],.131,ha,12,!0),a||c([g,x,n+.102],[g+.055,x+.087,n+.102],.017,bi,5,!0);for(let E of cn){let R=n+E*(u+.13);o>.67&&c([h(-.07),o-.037,R],[h(1.16),Math.max(.32,o-.88),R],.058,zt,5),s(h(.59),o-.078,R,.752,.081,.051,Fe)}if(!d){if(f+u+.091>i){let E=(f+u+.29-i)/2;s(m,i+E,n,.782,E,u+.178,qe),s(m,i+E*2,n,.842,.065,u+.216,_t)}return}let _=Math.max(i+.16,f-u-1.31),v=f-i>2.4,b=f+u+(v?2.27:1.57),M=_-.167;if(M>i){let E=Math.max(1,Math.ceil((M-i)/2.42));for(let R of cn){let P=n+.779*R;for(let I of[.264,1.73,3.27])s(h(I),(M+i)/2,P,.112,(M-i)/2,.102,_t),s(h(I),i+.119,P,.204,.142,.2,zt);for(let I=0;I<E;I++){let L=i+(M-i)*I/E,F=i+(M-i)*(I+1)/E;s(h(1.774),L,P,1.638,.104,.125,_t);for(let N of[0,1.49])c([h(.26+N),L,P],[h(1.744+N),F,P],.072,zt,4),a||c([h(.26+N),F,P],[h(1.744+N),L,P],.06,Fe,4)}}c([h(1.11),i-.08,n],[h(1.11),o,n],.227,Fe,10),c([h(1.11),o-.21,n],[h(1.11),o+.08,n],.276,zt,10,!0)}if(s(h(1.896),_-.116,n,1.918,.117,1.024,_t),s(h(1.897),_-.132,n+1.022,1.851,.063,.029,zt),s(h(.633),_-.134,n+1.071,.373,.054,.028,p),s(h(1.31),o-.158,n,.894,.075,u+.15,_t),o-_>.14)for(let E of cn)s(h(.637),(_+o)/2,n+E*(u+.129),.084,(o-_)/2,.074,_t);let T=a?12:20,S=v&&t.outfallCount<=2?1.254:.881,w=b-(v?.728:.461),A=(E,R,P)=>[m+Math.sin(P*2*Math.PI/T)*S*R,E,n+Math.cos(P*2*Math.PI/T)*S*R],C=[[_,.79,_t],[_+.224,1,qe],[w,1,Fe],[w+.158,.947,qe],[b-.091,.64,zt],[b,.43,_t]];for(let[E,[R,P,I]]of C.entries()){let L=C[E+1];if(!L)break;let[F,N]=L;for(let k=0;k<T;k++)r.face(A(R,P,k),A(R,P,k+1),A(F,N,k+1),A(F,N,k),I),!a&&E===1&&c(A(R,1,k),A(F,1,k),.039,_t,5)}c(y(b-.049),y(b+.024),.53*S,_t,T,!0);for(let E of[_+.11,f+u+.202,w])c(y(E-.069),y(E+.069),S+.042,zt,T,!0);if(c(y(w-.255),y(w-.124),S+.022,p,T),c(y(b),y(b+.35),.217,_t,T,!0),c(y(b+.34),y(b+.471),.178,J1,T,!0),v&&t.outfallCount<=2){s(h(1.934),_-.154,n,2.014,.121,S+.483,mr),gr(r,h(1.92),_,n+S+.41,1.827,!1);let E=w-.5;for(let R=0;R<T;R++){let P=A(E,1.16,R),I=A(E,1.16,R+1),L=A(E+.576,1.16,R),F=A(E+.576,1.16,R+1);c(P,I,.056,_t,5),c(L,F,.029,zt,5),R%2===0&&(c(P,L,.026,_t,4),c(A(E,.976,R),P,.042,zt,5))}e===1&&el(r,h(.69),_,n+1.11,e)}}function ig(r,t,e){let{box:n,rod:i,preview:s}=r,c=-.72+e*t.cityChannel,a=g=>c+e*g,l=e<0?rs:Vs,h=.465,f=h+6.09*t.cityWorks,u=-t.depth-.28,o=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,y=(p-d)/2;if(n(a(2.56),(u+.312)/2,m,2.53,(.312-u)/2,y,la),n(a(2.555),-.013,m,2.578,.369,y+.016,pr),n(a(2.55),.389,m,2.625,.076,y+.048,mr),t.cityWorks>0){n(a(3.243),(f+h)/2,m,1.981,(f-h)/2,y,pr),n(a(3.243),f-.074,m,2.119,.087,y+.065,qe);let g=Math.max(1,Math.floor((f-h)/2.64)),x=(f-h)/g;for(let _=-1;_<=4;_++){let v=-.27+2.18*_,b=_>=0&&_<o,M=v+.989;n(a(1.182),(h+f)/2,M,.146,(f-h)/2,.093,qe),_<4&&(n(a(-.081),.274,v,.044,.031,.84,l),n(a(-.114),.058,M,.099,.39,.135,bi),n(a(-.116),.441,M,.107,.06,.148,dr));for(let T=0;T<g;T++){let S=h+x*T,w=S+x,A=b&&Math.abs(w-t.outfallHeight)<.5*t.outfallWidth+.268,C=b&&t.outfallHeight+.5*t.outfallWidth>S&&t.outfallHeight-.5*t.outfallWidth<w,E=v-.994,R=v+.994;if(C)n(a(1.189),(w+S)/2,v,.121,x*.451,.898,_t),n(a(1.065),(w+S)/2,v,.047,x*.411,.831,is);else if(x>2.23&&(_===3||_===1&&T===0))n(a(1.198),S+1.061,v,.081,1.062,.57,_t),n(a(1.093),S+1.03,v,.043,1.029,.451,qe),n(a(1.048),S+1.576,v,.014,.279,.366,bi),n(a(1.027),S+1.572,v,.011,.223,.307,tl),n(a(1.012),S+1.054,v+.318,.046,.027,.101,zt),n(a(1.066),S+2.177,v,.18,.082,.428,_t),n(a(1.042),S+2.117,v,.136,.037,.314,ha);else if(x>1.26){let P=(_+T+(e<0?0:1))%3,I=w-.875;if(n(a(1.231),I,v,.069,.491,.836,_t),n(a(1.163),I,v,.027,.437,.743,P===1?is:tl),!s){for(let L of cn)n(a(1.089),I,v+.456*L,.054,.46,.032,zt);n(a(1.167),I-.484,v,.233,.052,.874,qe)}}if(A||(n(a(.744),w-.095,v,.593,.087,1.09,mr),n(a(.152),w-.109,v,.087,.116,1.091,_t),(_+2*T)%3!==1?n(a(.194),w-.192,v,.099,.041,.708,l):n(a(.051),w-.103,v,.031,.077,.516,dr),x>1.08&&i([a(.274),w-.184,M],[a(1.196),w-.863,M],.078,_t,4),(!b||t.outfallHeight+.5*t.outfallWidth<=w||t.outfallHeight-.5*t.outfallWidth>w+1.1)&&gr(r,a(.181),w,v,1.088,!0)),!s)for(let P of[E,R])n(a(1.063),(w+S)/2,P,.053,x*.499,.025,zt)}}if(f>2.92){let v=Math.ceil((f-h)/.302),b=a(.684);for(let M of cn)n(b+.237*M,(f+h)/2+.446,6.184,.026,(f-h)/2+.45,.036,zt);for(let M=1;M<=v;M++)n(b,h+(f-h)*M/v,6.184,.251,.025,.033,_t);n(b,f-.094,6.184,.367,.093,.197,dr),o<2&&(n(a(2.35),f+.36,2.851,1.041,.356,.937,is),n(a(2.35),f+.781,2.851,1.083,.071,.985,qe),e<0&&o===1&&t.outfallHeight<f-1.1&&el(r,a(.673),f,1.475,e))}}else o>0&&n(a(2.41),.321,-.27+1.09*(o-1),1.43,.149,1.09*o,pr);for(let g=0;g<o;g++)ng(r,t,e,-.27+g*2.18,f);if(t.cityWorks&&o>=2){let g=f+.74,x=Math.min(2,Math.max(1,Math.round(t.cityPipes)));n(a(4.38),f+.09,m,.746,.079,y,mr),gr(r,a(5.02),f+.162,m,y,!0);for(let _=0;_<x;_++){let v=3.977+.61*_,b=T=>[a(v),g,T],M=_===0?.236:.169;i(b(-3.124),b(8.695),M,Fe,10,!0),i(b(8.627),[a(v),f-.14,8.627],M,Fe,8,!0);for(let T=0;T<6;T++){let S=-2.15+T*1.984;n(a(v),g-.337,S,.17,.29,.152,_t),i(b(S-.069),b(S+.069),M+.065,T%2?zt:dr,10,!0)}}for(let _=0;_<o;_++){let v=-.27+_*2.18,b=Math.min(g,t.outfallHeight);i([a(2.49),b,v],[a(3.98),b,v],.159,Fe,8,!0),b<g&&i([a(3.98),b,v],[a(3.98),g,v],.157,Fe,8,!0),b<t.outfallHeight&&i([a(2.49),b,v],[a(2.49),t.outfallHeight,v],.162,Fe,8,!0)}}}function rg(r,t){let{box:e,rod:n,preview:i}=r,s=-t.depth-.32,c=t.basin-10,a=-16;e(-.72,(s+.11)*.5,-11.22,9,(.11-s)*.5,5.16,la),e(-.72,.108,-11.23,9.01,.058,5.21,qe),e(-.72,-.048,-73.9,96,.111,58.07,qe);for(let l of cn){let h=m=>-.72+l*(t.cityChannel+m),f=l<0?rs:Vs,u=c-a;e(h(15.08),(s+.11)*.5,a+u*.5,15,(.11-s)*.5,u*.5,la),e(h(45.08),.092,a+u*.5,45.026,.071,u*.5,qe);let o=(9.76+c)*.5,d=(c-9.76)*.5;e(h(1.96),.12,o,1.989,.265,d,pr),e(h(1.96),.425,o,2.058,.04,d,mr);for(let m=11.16;m<c-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,f),e(h(.69),.741,m,.107,.276,.106,_t),e(h(.69),1.041,m,.089,.072,.091,ha);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let y=-3.68+6.39*m,g=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),x=h(9.29);e(x,g*.5,y,2.37,g*.5,2.87,qe),e(x,g+.06,y,2.469,.093,2.931,_t),e(h(6.921),g-.763,y,.101,.458,2.49,tl),e(h(6.824),g-.185,y,.016,.041,2.619,f);for(let _ of cn){let v=M=>[x,M,y+1.344*_],b=g+.98+(m===0?2.18*_+2.49:.13*_);n(v(g),v(b),.551,Fe,i?6:10,!0),n(v(b-.24),v(b-.11),.638,zt,i?6:10,!0),n(v(b),v(b+.012),.45,bi,i?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,pr);for(let m=-1;m<=1;m++){let y=p+m*2.47,g=2.24+.19*m;e(y,(g+.39)/2,-10.31,.875,(g-.39)/2,2.31,_t),e(y,1.31,-7.972,.796,.628,.052,is),e(y,g,-10.31,.914,.074,2.46,zt);for(let x of cn){let _=y+.51*x;n([_,g,-9.31],[_,g+.732,-9.31],.097,Fe,6,!0),e(_,g+.77,-9.31,.101,.045,.102,m?_t:ha)}}gr(r,p,.405,-6.91,3.856,!1),gr(r,h(4.945),.405,-10.67,3.764,!0)}}function sg({box:r,rod:t,preview:e},n,i){let s=-.72+i*n.cityChannel,c=i<0?rs:Vs;for(let a=i<0?0:1;a<Math.round(n.citySigns);a+=2){let l=Math.floor(a/2),h=.82+2.18*l,f=s-i*(.504+.089*(l%2)),u=5.17+Math.sin(a*2.73)*.95+.58*l,o=.378+.083*(a%3),d=1.196+.183*(a%2),p=s+i*.362;r(p,u*.5+d*.51,h-.189,.069,u*.5+d*.51,.086,_t);for(let m of cn)r((f+p)*.5,u+m*d*.69,h-.119,.51,.05,.091,zt),r(f+m*o,u,h,.033,d,.087,m===i?c:zt);if(r(f,u,h,o+.063,d+.094,.094,_t),r(f,u,h+.124,o,d,.023,a%3===0?$1:K1),r(f+i*o,u,h+.158,.024,d,.038,c),r(f,u-d,h+.141,o,.023,.026,c),l===0){let m=s+i*.544,y=7.51+n.citySluice;for(let g=0;g<(e?1:3);g++){let x=_=>[p+(m-p+.146*g)*_,(u+d)*(1-_)+y*_-4*_*(1-_)*(.772+g*.238),h-.176-_*3.7];for(let _=0;_<9;_++)t(x(_/9),x((_+1)/9),.018,j1,4)}}}}function kh(r,t){rg(r,t),tg(r,t);for(let e of cn)ig(r,t,e),eg(r,t,e),sg(r,t,e)}var ve=-.72,_e=[-1,1],ss=2*Math.PI,il=0,og=32,ag=34,gn=35,Gs=37,cg=39,lg=46,Bh=48,fa=53,Pt=56,pt=57,$t=58,_i=59,fe=60,os=61,rl=62,Bi=63,hg=92,nl=93,ug=94,yr=95,cs=96,Uh=97,fg=98,ua=99;function as(r,t,e,n,i,s){let c=(a,[l,h])=>[t+h*Math.sin(a*ss/i),e+l,n+h*Math.cos(a*ss/i)];for(let[a,l]of s.entries()){let h=s[a+1];if(!h)break;for(let f=0;f<i;f++)r.face(c(f,l),c(f+1,l),c(f+1,h),c(f,h),l[2])}}function dg(r,t){let{box:e,face:n,rod:i,preview:s}=r,c=Xo(t,0)[0],a=-3.9,l=t.cityChannel+.63,h=2.35,f=-t.depth,u=s?6:12,o=(x,_,v)=>{let b=Math.floor(x/(u+1))%4,M=(b+x%(u+1)/u)*Math.PI*.5,T=ve+(b<2?1:-1)*(l-h),S=b===0||b===3?c-h:a+h;return[T+(h+v)*Math.sin(M),_,S+(h+v)*Math.cos(M)]},d=[[f,0,Uh],[.18,0,pt],[.24,-.046,Pt],[.32,-.052,Pt],[.32,.45,pt],[.22,.53,$t],[-.07,.52,pt],[-.12,.53,Pt],[-.26,.46,$t],[f+.14,.04,pt],[f-.22,-.88,$t]];for(let x=0;x<(u+1)*4;x++){for(let[b,[M,T,S]]of d.entries()){let w=d[b+1];if(!w)break;let[A,C]=w;n(o(x,M,T),o(x,A,C),o(x+1,A,C),o(x+1,M,T),S)}n(o(x,.15,.02),o(x+1,.15,.02),o(x+1,.15,.41),o(x,.15,.41),il);let _=[ve,f,0],v=[ve,f-.22,0];r.cap(_,o(x,f,0),o(x+1,f,0),Uh),r.cap(v,o(x+1,f-.22,-.88),o(x,f-.22,-.88),$t),x%(u+1)%(u/3)===0&&(i(o(x,-.07,.54),o(x,f+.12,.08),.1,Pt,6),i(o(x,.32,.23),o(x,.43,.23),.083,cs,6,!0))}let m=(l-h)/3.5;for(let x=-3;x<=3;x++){let _=ve+x*m,v=x===2?fe:gn;if(e(_,-.47,c+.467,m*.43,.179,.039,v),e(_,-.47,c+.514,m*.34,.064,.031,x===0?cs:fa),!s)for(let b of _e)i([_+b*m*.433,-.14,c+.537],[_+b*m*.405,f+.11,c+.066],.046,pt,5),e(_+b*m*.382,-.45,c+.54,.031,.039,.032,Gs)}let y=ve+l-.13,g=c-2.7;e(y,.14,g,.18,.36,.92,$t),e(y-.06,.52,g,.27,.039,.98,pt);for(let x=-5;x<=5;x++)e(y-.197,.12,g+x*.157,.03,.23,.018,Gs);for(let x of _e){let _=ve+x*(l+.4),v=x===1?6:4,b=Math.min(3.36,c-.89);for(let M=0;M<v;M++){let T=-1.55+b*M/v;e(_,.27+M*.105,T,.53,.078,.5*b/v,Pt),e(_+x*.45,.54+M*.105,T,.026,.27,.026,fe),M&&i([_+x*.45,.698+M*.105,T-b/v],[_+x*.45,.803+M*.105,T],.035,pt,5)}e(_,.23,-1.55+.5*b,.5,.23,.47*b,$t);for(let M=0;M<3;M++){let T=-.94+M*(c-1.74)/2;e(_,.37,T,.15,.056,.23,pt),e(_,.54,T,.075,.14,.085,$t),e(_,.68,T,.14,.036,.14,pt)}}}function Oh(r,t){let e=Math.imul(t+13,2654435761)^Math.imul(r+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function sl(r,t,e,n,i,s){as(r,t,e,n,r.preview?10:18,[[0,i,Pt],[.08*i,i,Bi],[.23*i,.92*i,pt],[.29*i,1.06*i,s],[.55*i,.91*i,s],[.78*i,.63*i,s],[.92*i,.24*i,pt],[.98*i,.17*i,pt],[1.4*i,.02*i,pt]]),r.box(t,e+1.42*i,n,.047,.069,.047,Bh)}function pg(r,t){let{box:e,rod:n,preview:i}=r;for(let s=0;s<Math.round(t.cityTowers);s++){let c=Oh(t.citySeed,s),a=Math.floor(s/8),l=Math.floor(s%8/2),h=s%2?1:-1,f=a===0,u=8.2*t.citySpread,o=f?.5*t.cityOpenSpan+5.1:(a%2?1.4:4.5)-(a>1?4:0),d=ve+h*(o+(l+.34*c())*u)*(1+.18*a),p=-11.5-t.citySetback-a*11.1-c()*5.4,m=(1.42+1.35*c())*Math.sqrt(t.citySpread),y=-.83+t.cityLift*(.46+.88*c())-.87*a,g=(6+c()*13+a*1.21)*t.cityHeight,x=m*(.67+.21*c()),_=f&&!i?20:a<2?12:7,v=s%3===1?pt:fe;if(as(r,d,y,p,_,[[-1.38*m,.07*m,pt],[-1.13*m,.23*m,$t],[-.87*m,.34*m,cs],[-.82*m,.41*m,$t],[-.42*m,m,Pt],[-.18*m,1.29*m,pt],[-.14*m,1.36*m,$t],[0,1.36*m,Pt],[.06*m,1.33*m,Pt],[.06*m,.03,Pt]]),f||!i&&a<3){for(let M=0;M<8;M++){let T=Math.sin(ss*M/8)*m,S=Math.cos(ss*M/8)*m;n([d+T*.24,y-1.13*m,p+S*.24],[d+T*1.28,y-.17*m,p+S*1.28],.08,Pt,5)}let b=d+h*.83*m;e(b,y+g*.18,p,m*.29,g*.18,m*.32,ua),e(b,y+g*.36,p,m*.34,.12,m*.35,Pt),e(b,y+g*.36+.39,p,m*.19,.32,m*.18,fe,.04,.05)}if(s%4===3||s%5===2){e(d,y+g*.35,p,x,g*.35,x*.71,ua),e(d,y+g*.7,p,x+.17,.18,x*.74,Pt),e(d,y+g*.845,p,x*.75,g*.155,x*.64,os),e(d,y+g,p,x*.76,.13,x*.7,v),e(d,y+g+.67,p,.045,.67,.044,Gs);for(let b of _e)e(d+b*x*.85,y+g*.38,p+x*.71,.11,g*.38,.14,Pt)}else{if(as(r,d,y,p,_,[[0,x,os],[.54*g,x*.88,Pt],[.54*g+.22,x,$t],[.54*g+.44,x*.94,os],[g-.7,x*.66,Pt],[g-.53,x*.82,Bi],[g-.19,x*.82,pt],[g,x*.84,Pt],[g,.03,Pt]]),f||!i&&a<3)for(let b=0;b<7;b++){let M=Math.sin(ss*b/7)*x,T=Math.cos(ss*b/7)*x;n([d+M,y,p+T],[d+M*.69,y+g-.43,p+T*.69],.092,Pt,5)}s%3!==0?sl(r,d,y+g,p,.68*x,v):(e(d,y+g+.54*x,p,.42*x,.54*x,.42*x,fe,.14,.14),e(d,y+g+1.09*x+1,p,.043,1,.043,pt))}if((f||a===1)&&s%3!==1)for(let b of _e){let M=d+b*.81*m,T=p+.54*m,S=g*(.25+.34*c()),w=m*(.16+.18*c());as(r,M,y,T,i?6:9,[[0,w,ua],[S*.77,w,Pt],[S*.78+.09,w*1.15,os],[S,w*.96,fe],[S+w*.43,w*.84,pt],[S+1.1*w,.034,pt]]),i||(e(M,y+S+w+.61,T,.035,.64,.039,gn),e(M,y+S+w+1.31,T,.051,.069,.05,Bh))}if(!i&&f){let b=d-h*1.12*m;e(b,y-1.1,p,.096,1.11,.088,gn),e(b,y-2.26,p,.072,.108,.076,lg)}}}function mg(r,t,e,n,i,s){let{box:c,rod:a,face:l}=r;for(let h of _e){let f=t+h*.39,u=t+h*i,o=(d,p,m=0)=>[f+(u-f)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),n+s*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,y=h>0?p:m,g=h>0?m:p;l(o(y,1),o(g,1),o(g,-1),o(y,-1),pt),l(o(y,-1,-.12),o(g,-1,-.12),o(g,1,-.12),o(y,1,-.12),$t);for(let x of _e)l(o(p,x,-.13),o(m,x,-.13),o(m,x),o(p,x),Pt),r.preview||a(o(p,x,-.14),o(m,x,-.14),.026,pt,4);d%3===0&&a(o(p,1),o(p,-1),.047,fe,5)}for(let d of _e){let p=t+h*(i-.49),m=n+d*(s-.45);c(p,e-1.14,m,.075,1.29,.078,fe),a([p,e-.62,m],[p-h*.81,e+.24,m],.057,pt,5),a([p,e+.08,m],[f,e+.14,m],.07,gn,5),c(p,e-.76,m,.105,.18,.11,Bi)}}}function gg(r,t,e,n){let{box:i,rod:s}=r;for(let c of _e)s([t+.16*c,e+.05,n+.08*c],[t+.089*c,e+.79,n],.079,$t,5),s([t+.18*c,e+1.25,n],[t+.24*c,e+.88,n+.11],.063,_i,5);i(t,e+1,n,.16,.31,.118,_i,.205,.127),i(t,e+1.12,n,.205,.044,.133,Pt),i(t,e+1.47,n,.123,.147,.11,pt),i(t,e+1.62,n,.17,.054,.149,_i,.117,.128)}function yg(r,t){let{box:e,rod:n,preview:i}=r,s=-4.12,c=ve-t-2.91,a=6.77;e(c,a-.28,s,3.15,.26,2.5,$t),e(c,a-.09,s,3.23,.09,2.62,Pt),e(c+2.03,a-.81,s,.89,.36,1.67,fe,1.09,2.03);for(let p of _e){let m=s+1.42*p;n([c+2.03,4.76,m],[c-1.81,a-.49,m],.13,pt,7),e(c+.25,a-.56,m,2.56,.097,.14,gn)}e(c,a+1.13,s-1.46,3,1.14,.81,$t,2.84,.76,.16);for(let p=0;p<3;p++){let m=c+(p-1)*1.9;if(e(m,a+1.03,s-.58,.84,1.04,.1,pt),e(m,a+.95,s-.43,.74,.95,.07,p===2?Bi:fa),e(m,a+2.19,s-.41,.74,.081,.11,Bi),p!==2&&e(m,a+.26,s-.33,.27,.046,.038,Pt),!i)for(let y of _e)e(m+.74*y,a+1,s-.31,.045,1,.057,gn)}mg(r,c,a+2.46,s,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=s+2.48+.21*p;if(e(c-1.63,a-.066-l*p,m,.663,.074,.126,Pt),p%3===0)for(let y of _e)e(c-1.63+y*.61,a+.27-l*p,m,.029,.31,.031,fe)}for(let p of _e){let m=c-1.63+p*.61;n([m,a+.58,s+2.48],[m,a+.58-l*11,s+4.79],.042,pt,6),n([m,a-.18,s+2.44],[m,a-.18-l*11,s+4.79],.097,fe,5)}let h=a-.27-11*l;e(c-1.63,h,s+5.03,1.23,.19,.54,$t),e(c-2.63,h,s+3.47,.41,.19,1.62,$t),e(c-2.63,h+.19,s+3.47,.42,.038,1.62,Pt),e(c-2.63,h-.27,s+1.8,.47,.31,.39,fe),e(c-2.97,h+.73,s+3.51,.037,.041,1.71,pt);for(let p of[2.02,3.63,5.13])e(c-2.97,h+.45,s+p,.039,.29,.039,gn);e(c-1.67,h+.76,s+5.46,1.25,.041,.04,pt);for(let p of _e)e(c-1.67+p*1.22,h+.45,s+5.46,.045,.31,.043,gn);n([c-1.63,a-.55-11*l,s+5.02],[c-.7,a-2.51,s+1.24],.139,pt),e(c-2.84,a+.37,s+2.57,.4,.034,.039,fe),e(c-.19,a+.37,s+2.57,.81,.034,.039,fe);for(let p of[-3.17,-2.48,-.96,.54])e(c+p,a+.186,s+2.57,.024,.184,.022,pt);gg(r,c+2.03,a,s+1.63);let f=c+1.19,u=s+3.14;e(f,a+1.46,s+1.34,.105,1.47,.11,fe),e(f,a+2.91,s+2.24,.12,.128,1.4,_i),n([f,a+1.64,s+1.34],[f,a+2.91,s+3.23],.081,pt),n([f-.18,a+2.76,u],[f+.18,a+2.76,u],.16,gn,10,!0);for(let p of _e)e(f+.29*p,5.6,u,.03,3.97,.03,ug),e(f+.31*p,1.27,u,.054,.51,.544,nl);e(f,1.27,u,.586,.47,.498,hg),e(f,1.27,u+.508,.16,.078,.015,nl),e(f,1.74,u,.59,.059,.55,nl),e(f,.62,u,.81,.14,.74,Pt);let o=c+3.72;e(o,6.49,-7.7,.87,.2,3.48,$t),e(o,6.675,-7.7,.72,.04,3.21,rl),e(o,6.76,-7.1,.49,.18,1.59,pt,.55,1.25),e(o,7.06,-7.45,.44,.21,.7,_i),e(o,7.31,-7.48,.46,.07,.74,Pt),i||(e(o,7.86,-7.46,.022,.58,.031,Gs),e(o+.26,8.25,-7.46,.23,.136,.026,_i));let d=c-2.17;as(r,d,a,-6.48,12,[[0,1.32,Pt],[3.17,1.13,os],[4.13,1.25,pt],[4.31,1.25,pt]]),sl(r,d,a+4.31,-6.48,1.27,fe)}function xg(r,t){let{box:e,face:n}=r;e(ve,5.86,-6.92,t,.31,3.7,$t),e(ve,6.22,-3.42,t+.06,.071,.31,pt);for(let i of _e){let s=(c,a,l)=>[i*(1+a),l,c/24];for(let c=0;c<24;c++)n(s(c,0,-.34),s(c+1,0,-.34),s(c+1,0,.21),s(c,0,.21),yr),n(s(c,0,.21),s(c+1,0,.21),s(c+1,.31,.21),s(c,.31,.21),yr),n(s(c,.31,.21),s(c+1,.31,.21),s(c+1,.31,-.42),s(c,.31,-.42),yr),n(s(c,-1,-.32),s(c,0,-.32),s(c+1,0,-.32),s(c+1,-1,-.32),yr);n(s(24,-1,-.42),s(24,.31,-.42),s(24,.31,.24),s(24,-1,.24),yr),n(s(24,-1,.24),s(24,.31,.24),s(23.63,.31,.24),s(23.63,-1,.24),yr),n(s(23.63,-1,.24),s(23.63,.31,.24),s(23.63,.31,-.42),s(23.63,-1,-.42),yr)}}function bg(r,t){let{box:e,face:n,rod:i}=r,s=t.outfallHeight,c=t.outfallWidth*.84,a=t.cityChannel-.53,l=a+c+.32,h=s+.2*t.outfallWidth,f=(u,o,d)=>{let p=u/24-1;return[ve+p*l,o,-5.23+1.43*p*p-6.13*d]};for(let u=0;u<48;u++){n(f(u,h,0),f(u+1,h,0),f(u+1,h,1),f(u,h,1),rl),n(f(u,s-.85,1),f(u+1,s-.85,1),f(u+1,s-.85,0),f(u,s-.85,0),fe);for(let o of[0,1]){let d=h+(o?.37:0);n(f(u,s-.85,o),f(u+1,s-.85,o),f(u+1,d,o),f(u,d,o),$t),(o===1||Math.abs(u-23.5)*l/24<a-c)&&(i(f(u,d,o),f(u+1,d,o),o?.094:.061,pt,5),o||i(f(u,s-.73,o),f(u+1,s-.73,o),.058,Pt,5))}}for(let u of _e){let o=ve+u*a;if(e(o,s-.49,-4.25,c+.17,.29,1.87,$t),e(o,s-.21,-2.36,c+.15,.086,.081,pt),u<0||t.outfallCount>1){let p=[o-c,h,-2.32],m=[o+c,h,-2.32];n(p,m,[o+c,h+.007,-5.5],[o-c,h+.007,-5.5],rl)}else e(o,h,-4.22,c,.049,1.88,ag);for(let p of _e){let m=o+p*(c+.091);e(m,s-.16,-3.32,.105,.62,1.05,Pt),e(m,s+.48,-3.32,.12,.067,1.14,pt),e(m,s-.01,-2.23,.083,.31,.045,cs)}if(e(o+u*(c+.18),s-.12,-6.87,.13,.66,3.08,Pt),e(o+u*(c+.18),s+.58,-6.87,.17,.058,3.14,pt),e(o,s+.05,-9.99,c+.23,.68,.32,fe),e(o,s+.64,-9.99,c+.31,.089,.43,pt),e(o,h+.23,-9.64,.55,.153,.072,fa),!r.preview)for(let p of _e)e(o+p*.72,h+.23,-9.61,.028,.159,.074,cs)}}function _g(r,t,e,n){let{box:i,face:s,rod:c,preview:a}=r,l=t.outfallCount>0,h=n-.51,f=e+.72,u=(d,p,m)=>{let y=d*Math.PI/36;return[ve+f*Math.cos(y),.16+Math.max(.15,h-.46)*Math.sin(y)+p,m]},o=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=u(d,0,o),m=u(d+1,0,o);s(m,p,[p[0],h,o],[m[0],h,o],$t),s(u(d,0,o-1.1),u(d+1,0,o-1.1),m,p,fe);for(let y of[0,.31])c(u(d,y,o+.03),u(d+1,y,o+.03),y?.064:.148,y?pt:Pt,6);if(d%3===1){let y=u(d,.18,o+.08);i(...y,.065,.078,.036,Bi)}}if(i(ve,h-.08,o-.57,f,.096,.61,pt),i(ve,h-.28,o-.57,f,.12,.6,$t),!l){i(ve,h*.49,o-.84,f,h*.53,.31,$t);for(let d=-5;d<=5;d++){let p=ve+d*f/5.6;i(p,h*.48,o-.5,.137,h*.52,.11,gn,.046,.054),a||i(p+.047,h*.41,o-.374,.018,h*.46,.021,pt)}for(let d of _e){let p=ve+d*f*.61;i(p,2.16,o-.48,.32,1.81,.059,fe),i(p,2.57,o-.39,.047,1.22,.028,Bi),i(p,.91,o-.38,.38,.34,.084,pt),i(p,.91,o-.282,.31,.23,.025,fa)}}}function vg(r,t,e,n){let{box:i,rod:s,face:c,preview:a}=r,l=Math.max(1.64,n-.79);for(let h of _e){let f=ve+h*(e+.88);i(f,l*.5,-4.21,.77,l*.5+.29,1.39,og),i(f,-.02,-3.82,1.02,.54,1.09,il),i(f,.45,-3.65,1.16,.23,1.28,Pt),i(f,l*.54,-2.8,.72,l*.48,.39,$t,.86,.49);for(let v of _e){let b=f+v*.74;i(b,l*.49,-2.53,.122,l*.5,.18,Pt,.21,.23,.124*v),i(b,l-.57,-2.42,.218,.051,.26,pt)}i(f,l-.69,-3.2,.86,.63,.78,fe,1.66,1.08),i(f,l+.054,-3.22,1.72,.105,1.18,Pt);let u=h>0?2:3,o=u*.9,d=f+h*(o+.77),p=l*(h>0?.31:.49),m=.51;i(d,m-.14,-4.14,o+.22,.18,1.62,$t),i(d,m+.033,-4.14,o+.29,.069,1.73,Pt),i(d,-.32,-4.14,o*.46,.46,.67,fe,o+.15,1.51,-h*.03),i(d,-.83,-4.14,o*.47,.057,.69,pt);for(let v of _e){let b=d+v*(o-.19);s([b-v*o*.46,-.76,-3.45],[b,m,-2.58],.088,pt,6),s([b-v*.76,-.42,-3.45],[b,m,-2.58],.048,gn,6)}i(d,p+1.1,-4.06,o+.33,.12,1.59,$t),i(d,p+1.25,-4.06,o+.33,.039,1.59,pt),as(r,d+h*.45,p+1.22,-4.1,12,[[0,.99,Pt],[.16,.96,os],[.91,.96,Pt],[1,.97,Pt]]),sl(r,d+h*.45,p+2.2,-4.1,1.08,h<0?pt:fe);for(let v=0;v<u;v++){let b=f+h*(1.65+v*1.73),M=Oh(t.citySeed,100+h*7+v),T=p;if(i(b,(T+1.05+m)*.5,-4.32,.885,(T+1.05-m)*.5,1.07,fe),i(b,(T+1+m)*.5,-3.24,.85,(T+1-m)*.5,.051,ua),i(b-h*.81,(T+1+m)*.5,-3.14,.07,(T+1-m)*.5,.11,Pt),i(b,m+.39,-2.47,.84,.021,.032,pt),i(b-h*.84,m+.21,-2.47,.024,.21,.025,gn),i(b,T-.57,-3.03,.9,.071,.57,Pt),i(b,T+.98,-3.64,.887,.091,1.03,pt),i(b,T+.84,-2.66,.26,.037,.048,Bi),i(b,T+.17,-2.53,.87,.036,.038,Gs),i(b-.84*h,T-.19,-2.53,.04,.39,.04,gn),M()<.61){let S=M()<.47?_i:fe,w=[b-.82,T+.87,-3.19],A=[b+.82,T+.87,-3.19];c([b-.82,T+.54,-2.42],[b+.82,T+.54,-2.42],A,w,S),i(b,T+.49,-2.42,.82,.06,.047,S),a||i(b-.47,T+.46,-2.37,.13,.054,.03,Pt)}else{s([b-.83,T+.73,-2.74],[b+.83,T+.73,-2.74],.019,cg,4);for(let S=0;S<4;S++){let w=.13+M()*.16;i(b-.58+.37*S,T+.73-w,-2.73,.13,w,.022,S===1?_i:Pt)}}}let y=ve+h*Math.min(e+.81,t.cityChannel-.01),g=ve+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),x=(v,b)=>[g,b,v];i(y,.06,-.98,.29,.18,.29,il),s([y,-.41,-.98],[y,.77,-.98],.48,$t,12,!0),s([y,.71,-.98],x(-1.84,1.27),.28,pt,12,!0),s(x(-1.84,1.17),x(-1.84,l+.19),.247,pt,12,!0),s(x(-1.84,l+.16),x(-2.23,l+.53),.251,pt,12,!0),s(x(-2.23,l+.53),x(-4.61,l+.53),.251,pt,12,!0);let _=t.outfallCount?t.cityChannel-.53:e-.55;s(x(-4.6,l+.53),[ve+h*_,l+.53,-4.6],.264,pt,12,!0);for(let v=0;v<=5;v++){let b=1.16+(l-1.07)*v/5;s(x(-1.84,b-.067),x(-1.84,b+.068),.304,v===3?_i:Pt,10,!0),s(x(-1.84,b),[f,b,-2.74],.058,gn,5)}if(s([y,.52,-.98],[y,.64,-.98],.51,cs,12,!0),!a){let v=f+h*.6;for(let b of _e)i(v+b*1.11,l-1.37,-5.31,.047,1.56,.048,pt);i(v,l-1.29,-5.31,1.11,1.29,.024,fg),i(v,l-2.63,-5.31,1.27,.083,.16,Pt)}}}function zh(r,t){let e=.5*t.cityOpenSpan,n=t.outfallCount?t.outfallHeight:6.48;dg(r,t),pg(r,t),_g(r,t,e,Math.max(1.59,n)),vg(r,t,e,n),t.outfallCount&&bg(r,t),(!t.outfallCount||t.riverEnabled)&&xg(r,e),yg(r,e)}var Ws=2*Math.PI,Oi=[-1,1],ai=-.72,pa=0,ls=32,hs=33,ol=34,Me=35,da=36,Ce=37,xr=38,Mg=39,al=40,Wh=41,Hh=42,Sg=43,Xh=44,qh=45,Yh=46,ll=47,cl=48,wg=49,Tg=50,ma=52,us=53,Ag=54,Eg=55,Pg=64;function Vh(r,t){return[r[1]*t[2]-r[2]*t[1],r[2]*t[0]-r[0]*t[2],r[0]*t[1]-r[1]*t[0]]}function Gh([r,t,e]){let n=1/Math.hypot(r,t,e);return[r*n,t*n,e*n]}function Cg(r,t){function e(a,l,h,f,u){let o=u===pa?4:5.125,d=u===pa?.84:u;r(a,l,h,o,d),r(a,h,f,o,d)}function n(a,l,h,f,u,o,d,p=f,m=o,y=0){let g=(x,_)=>[a+(_?y:0)+(x===0||x===3?-1:1)*(_?p:f),l+(_?u:-u),h+(x<2?1:-1)*(_?m:o)];for(let x=0;x<4;x++){let _=(x+1)%4;e(g(x,!1),g(_,!1),g(_,!0),g(x,!0),d)}e(g(0,!0),g(1,!0),g(2,!0),g(3,!0),d),e(g(0,!1),g(3,!1),g(2,!1),g(1,!1),d)}function i(a,l,h,f,u=t?5:8,o=!1){let d=Gh([l[0]-a[0],l[1]-a[1],l[2]-a[2]]),p=Gh(Vh(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=Vh(d,p);function y(g,x){let _=h*Math.cos(x*Ws/u),v=h*Math.sin(x*Ws/u);return[g[0]+p[0]*_+m[0]*v,g[1]+p[1]*_+m[1]*v,g[2]+p[2]*_+m[2]*v]}for(let g=0;g<u;g++){let x=y(a,g),_=y(a,g+1),v=y(l,g+1),b=y(l,g);e(x,_,v,b,f),o&&(r(a,_,x,5.125,f),r(l,b,v,5.125,f))}}function s(a,l,h,f,u,o){n(a,l,h,f+.048,u+.048,.061,Me),n(a,l,h+.069,f,u,.014,o)}function c(a,l,h,f){r(a,l,h,5.125,f)}return{box:n,face:e,rod:i,light:s,cap:c,preview:t}}function Rg({box:r,rod:t,light:e,preview:n},i){let s=Wo(i),c=i.citySeed|0,a=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296);for(let l=0;l<Math.round(i.cityTowers);l++){let h=Math.floor(l/10),f=l%10,u=[1,2,0,3,4][Math.floor(f/2)]??0,o=f%2?1:-1,d=s?2.16:1,p=ai+((u+.5)*o+a()*.23-.115+.48*(h%2))*5.27*i.citySpread*d,m=(-12.8-h*6.3+a()*1.19)*d-i.citySetback,y=(1.46+a()*.82)*i.citySpread*d,g=(1.55+.85*a())*d,x=i.cityLift,_=-.4+x*(.84+.51*a()),v=(u===0&&h===0?.54:1)*i.cityHeight*(s?1.71:1),b=_+(8.7+h*3.2+a()*(11+h*3))*v,M=l%3===1?qh:Xh,T=[al,Wh,Hh,Sg][Math.floor(a()*4)]??al,S=m+g,w=b-(1.1+3.6*a())*v,A=(a()-.5)*y*.62;r(p,(_+w)/2,m,y,(w-_)/2,g,T);let C=T===Hh?.27*o:0;if(r(p+A,(w+b)/2,m,y*.66,(b-w)/2,g*.88,T,y*(.66-Math.abs(C)),g*.88,C*y),r(p,w,m,y+.14,.11,g+.14,Ce),r(p+A+C*y,b,m,(.71-Math.abs(C))*y,.146,g*.91,Me),r(p-y*.76,(w+_)/2,S,.13,(w-_)/2,.14,Me),l%3!==2&&e(p-y*.76,(w+_)/2,S+.13,.038,(w-_)*.43,M),l%4===0||h<2){let E=Math.max(1,Math.floor((w-_)/(s?8.2:4.8)));for(let R=1;R<E;R++){let P=_+(w-_)*R/E;r(p,P,m,y+.12,.079,g+.14,Me),R%3===1&&r(p,P-.084,S+.11,y*.91,.027,.029,M)}if(r(p+.49*y,b+.34,m,.23*y,.34,.65*g,us),r(p+A,b+.77,m,.098,.77,.098,Me),r(p+A,b+1.58,m,.09,.1,.09,cl),!n&&(r(p+.14*y,b+.65,m-.41,.054,.65,.054,Ce),r(p-.5*y,w+.57,m+.54*g,.32,.52,.31,hs),h<2&&l%3===1)){let R=p+A+C*y;t([R,b+.16,m],[R,b+3.06,m],.058,Ce,5),r(R,b+2.13,m,.33,.46,.13,us),r(R,b+3.12,m,.085,.074,.09,cl)}}if(x>0){r(p,_-.49,m,y*.48,.92,g*.48,hs,y+.28,g+.28),r(p,_+.41,m,y+.31,.13,g+.31,Me),r(p,_+.54,m,y+.29,.061,g+.29,M),r(p,_-1.56,m,y*.42,.14,g*.41,Me),r(p,_-1.7,m,y*.37,.034,g*.37,ma);for(let E of Oi){let R=p+E*y*.77;if(r(R,_-.43,m,y*.21,.72,g*.53,Me,y*.35,g*.62),r(R,_-1.16,m,y*.19,.048,g*.47,ma),!n&&h<3){r(R,_-1.81,m,.049,.63,.049,Ce),r(R,_-2.43,m,.055,.073,.055,ll);for(let P of Oi)t([R,_-.97,m+P*g*.49],[p+E*y*1.03,_+.49,m+P*g],.076,Ce,5),r(R,_-.51,m+P*g*.57,.21*y,.29,.081,us)}}}}}function Ig({box:r,rod:t,light:e,preview:n},i,s){let c=ai+s*i.cityChannel,a=ai+s*3.23,l=6.12*i.cityWorks,h=-i.depth-.38,f=s===-1?Xh:qh;if(i.cityWorks>0){let u=c+s*2.47;r(u,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,pa),r(u,.04,2.44,2.49,.36,6,ls),r(u,.41,2.44,2.57,.08,6.04,ol),r(c-s*.113,.28,2.44,.039,.032,6,f),r(c+s*3.48,l*.5,2.29,2.35,l*.5,5.67,ls),r(c+s*3.48,l,2.29,2.41,.16,5.77,hs);let o=Math.max(1,Math.floor(l/1.93));for(let g=0;g<o;g++){let x=.67+l*(g+.9)/o;r(c+s*1.37,x,2.31,1.13,.095,5.48,Me),r(c+s*.19,x+.021,2.31,.08,.08,5.5,Ce);for(let _=0;_<6;_++){let v=-2.04+1.82*_;r(c+s*1.1,x-.83,v,.063,.45,.64,_%3===0?us:Wh),r(c+s*.21,x+.36,v,.042,.36,.04,Me),(2*g+_+s)%4!==0&&r(c+s*.34,x-.097,v,.093,.021,.71,f),(g+_)%3===0&&r(c+s*.091,x+.021,v,.021,.081,.47,xr),n||t([c+s*.31,x-.11,v],[c+s*1.17,x-.72,v],.061,Me,4)}r(c+s*.21,x+.69,2.24,.051,.042,5.44,Ce)}let d=Math.max(.66,(i.cityChannel-2.64)*.53),p=ai+s*(2.63+d);r(p,3.22,-2.94,d,3.2,.29,ls),r(a,3.31,-2.41,.48,3.09,.31,hs),r(a,6.52,-2.48,.67,.21,.52,Ce),e(a,3.59,-2.08,.091,2.13,f);for(let g of Oi)r(a+g*.35,3.36,-2.07,.046,2.92,.094,Me);for(let g=0;g<6;g++)r(a,1.14+.85*g,-2.07,.47,.043,.062,Me),n||r(a+s*.39,1.14+.85*g,-1.97,.053,.068,.039,Ce);let m=c+s*1.54,y=l*.51+5.56;r(m,6.45,-4.76,2.22,2.34,1.57,hs),r(m,y,-4.65,1.93,2.6,1.32,al),r(m,y+2.61,-4.65,2.09,.11,1.48,Ce),r(m,y+2.52,-3.13,2.1,.06,.04,f),r(m,y+2.97,-4.38,.95,.37,.64,us),r(m-s*.86,y+3.76,-4.75,.48,1.04,.46,da),r(m-s*.86,y+4.73,-4.75,.49,.071,.47,cl);for(let g of Oi)r(c+s*.61+.24*g,4.28,-1.86,.027,3.76,.047,Ce);for(let g=0;g<25;g++)r(c+s*.61,.64+g*.307,-1.84,.26,.024,.04,xr);if(s===-1){r(ai,3.12,-3.31,2.74,3.21,.32,ls),r(ai,6.33,-3.25,2.78,.073,.17,xr),r(ai,6.06,-2.96,2.74,.065,.043,Eg);for(let g=0;g<7;g++)r(ai-2.54+g*.845,3.29,-2.89,.048,2.67,.086,Me)}}for(let u=0;u<Math.round(i.cityPipes);u++){let o=a+s*(.71+.36*u),d=6.8+(.77+.36*u)*i.cityWorks,p=u%2?.12:.19;t([o,.24,-1.82],[o,d,-1.82],p,da,12,!0),t([o,d,-5.4],[o,d,-1.78],p,da,12,!0);for(let m=0;m<=4;m++){let y=.52+(d-.52)*m/4;t([o,y-.057,-1.82],[o,y+.057,-1.82],p+.047,m===3?xr:Ce,10,!0)}u%2===0&&r(o,d+.06,-1.68,.06,.091,.08,ll)}for(let u=s<0?0:1;u<Math.round(i.citySigns);u+=2){let o=Math.floor(u/2),d=-1.02+2.24*o,p=c+s*(.23+.2*(o%2)),m=4.85+Math.sin(u*2.73)*1.4+o*.51,y=.41+.14*(u%3),g=1.34+.45*(u%2);r(p+s*.49,m*.5,d-.29,.082,m*.52,.094,Me);for(let x of Oi)r(p,m+g*.71*x,d-.22,y+.19,.054,.043,Ce);r(p,m,d,y+.097,g+.124,.14,Me),r(p,m,d+.16,y,g,.026,u%3===0?Tg:wg),r(p+y*s,m,d+.211,.026,g,.027,f),r(p,m-g,d+.22,y,.031,.024,f);for(let x of Oi)r(p+(y+.081)*x,m,d+.014,.031,g*.92,.16,Ce);if(o===0)for(let x=0;x<3;x++){let _=a+s*(1.04+.37*x),v=b=>[p+b*(_-p),m+g+b*(7.5-m-g)-4*b*(1-b)*(1.2+x*.33),d-.28-b*1.86];for(let b=0;b<9;b++)t(v(b/9),v((b+1)/9),.022,Mg,4)}}}function Lg({box:r,rod:t,preview:e},n,i=0){let s=n.outfallWidth*.5,c=n.outfallHeight;for(let a=i;a<Math.round(n.outfallCount);a++){let l=a%2?1:-1,h=ai+l*(n.cityChannel-.53),f=-.27+Math.floor(a/2)*2.18,u=d=>[h+l*d,c,f],o=e?12:24;t(u(0),u(3.41),s+.045,da,o,!0),t(u(-.025),u(.087),s+.093,Ce,o,!0),t(u(-.027),u(-.026),s,Ag,o,!0);for(let d of[.19,1.26,2.48,3.32])t(u(d),u(d+.089),s+.085,xr,o,!0);if(!e)for(let d=0;d<10;d++){let p=d*Ws/10,m=Math.sin(p)*(s+.054),y=Math.cos(p)*(s+.054);r(h-.032*l,c+m,f+y,.028,.024,.023,Me)}if(!Wo(n)){if(r(h+l*2.01,c-s-.15,f,1.42,.098,s+.25,hs),c<5.7)r(h+l*2.19,c*.5-.25,f,.36,c*.5+.25,.41,ls);else{r(h+l*2.07,c+1.57,f,1.43,.168,s+.27,Me),r(h+l*2.07,c+1.73,f,1.51,.067,s+.31,Ce),r(h+l*2.07,c-s-.31,f,1.07,.096,s+.13,Me);for(let p of Oi){r(h+l*1.4,c+.58,f+p*(s+.19),.061,1.04+s,.064,Ce),r(h+l*2.72,c+.58,f+p*(s+.19),.061,1.04+s,.064,Ce);let m=f+p*(s+.24);r(h+l*2.06,c+2.32,m,1.45,.038,.031,Ce);for(let y of[.67,1.38,2.07,2.69,3.43])r(h+l*y,c+2.06,m,.029,.28,.031,Me);r(h+l*2.04,c-s-.37,f+p*s,.86,.06,.058,ma),e||(t([h+l*1.39,c-s-.21,m],[h+l*2.73,c+1.56,m],.05,Ce,5),t([h+l*2.73,c-s-.21,m],[h+l*1.39,c+1.56,m],.048,Me,5),r(h+l*3.04,c+1.56,m,.32,.063,.039,xr),r(h+l*1.08,c+1.56,m,.43,.059,.039,Yh))}let d=h+l*2.08;r(d,c+2.04,f,.59,.26,s+.04,us),r(d,c+2.34,f,.61,.055,s+.09,Me),r(d,c-s-.42,f,.84,.035,.48*s,ma)}r(h+l*.58,c+s+.12,f,.122,.063,.082,ll)}}}function Dg({box:r,face:t,rod:e,preview:n},i){let s=i.barrelScale;for(let[a,{x:l,y:h,z:f}]of m0(i).entries()){let g=function(x,_,v){return[l+s*v*Math.sin(Ws*x/m),h+s*_,f+s*v*Math.cos(Ws*x/m)]};var c=g;let u=a%2?1:-1,o=-i.depth-.3,d=Math.max(.04,h-.13*s);if(r(l,(o+d)/2,f,.54*s,(d-o)/2,.49*s,pa),r(l,d-.23*s,f,.567*s,.24*s,.516*s,ls),r(l,h-.098*s,f,.638*s,.058*s,.526*s,xr),r(l,h-.025*s,f,.65*s,.025*s,.528*s,ol),r(l,h-.077*s,f+.527*s,.09*s,.025*s,.015*s,Yh),i.cityWorks>0){let x=ai+u*(i.cityChannel+.47),_=Math.abs(l-x)*.5;_>.65*s&&r((l+x)/2,h-.081*s,f,_,.078*s,.374*s,ol)}let p=Pg+4*a,m=n?16:32,y=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[x,[_,v,b]]of y.entries()){let M=y[x+1];if(!M)break;let[T,S]=M;for(let w=0;w<m;w++)t(g(w,_,v),g(w+1,_,v),g(w+1,T,S),g(w,T,S),b)}if(e([l,h+.675*s,f],[l,h+.699*s,f],.286*s,p+3,m,!0),!n)for(let x=0;x<6;x++){let _=2.37*x+a;e([l+.09*s*Math.sin(_),h+.7*s,f+.08*s*Math.cos(_)],[l+.239*s*Math.cos(_),h+(.72+.14*(x%3)/2)*s,f+.22*s*Math.sin(_)],.045*s,p+2,6,!0)}}}function Zh(r,t,e=!1){if(!r.cityBasin&&!r.citySluice&&!r.cityTowers&&!r.cityWorks&&!r.citySigns&&!r.cityPipes&&!r.outfallCount&&!r.barrelCount)return;let n=Cg(t,e);if(r.cityBasin>0?zh(n,r):Rg(n,r),Wo(r))kh(n,r);else for(let i of Oi)Ig(n,r,i);Lg(n,r,r.cityBasin>0?2:0),Dg(n,r)}function yn(r){function t(n,i,s,c,a){r(n,i,s,5.125,a),r(n,s,c,5.125,a)}function e(n,i,s,c,a,l,h,f=!1){if(c<=0||a<=0||l<=0)return;let u=n-c/2,o=n+c/2,d=i-a/2,p=i+a/2,m=s+l/2,y=s-l/2;if(t([u,d,m],[o,d,m],[o,p,m],[u,p,m],h),t([o,d,y],[u,d,y],[u,p,y],[o,p,y],h),t([u,d,y],[u,d,m],[u,p,m],[u,p,y],h),t([o,d,m],[o,d,y],[o,p,y],[o,p,m],h),t([u,p,m],[o,p,m],[o,p,y],[u,p,y],h),t([u,d,y],[o,d,y],[o,d,m],[u,d,m],h),f){let g=p-.014;r([u+.004,g,m-.004],[o-.004,g,m-.004],[o-.004,g,y+.004],4,.74),r([u+.004,g,m-.004],[o-.004,g,y+.004],[u+.004,g,y+.004],4,.74)}}return{face:t,block:e}}var br=114,jh=115,_r=116,xn=117,hl=118,zi=119;function ul(r,t,e,n,i,s,c,a=!1){let{block:l}=yn(r),h=nt+t*(n-.25),f=a?xn:102,u=Math.max(c+.084,Math.min(-.32,i-1.53));if(i-u<.23)return;let o=s?5:a?8:10,d=s?4:6;for(let g of[-1,1]){let _=function(b,M){let T=Math.cos(b),S=Math.sin(b),w=h+t*.313*(1-T);return Array.from({length:d},(A,C)=>{let E=C*j/d,R=[T*Math.cos(E),-t*S*Math.cos(E),Math.sin(E)],P=[w+.034*R[0],M+.034*R[1],x+.034*R[2]];return{n:R,v:P}})};var y=_;let x=e+g*.334,v=_(0,u);for(let b=0;b<=o+1;b++){let M=Math.PI*Math.min(b,o)/o,T=_(M,b>o?i:i+.36+Math.sin(M)*.313);for(let S=0;S<d;S++){let w=(S+1)%d,A=v[S],C=T[S],E=T[w],R=v[w];r(A.v,C.v,E.v,5.125,f,A.n,C.n,E.n),r(A.v,E.v,R.v,5.125,f,A.n,E.n,R.n)}v=T}l(h+t*.376,i+.027,x,.14,.055,.14,a?hl:103),l(h+t*.11,u,x,.3,.068,.071,f)}let p=Math.max(1,Math.round((i-u-.08)/.29)),m=(i-u-.08)/p;for(let g=0;g<p;g++)l(h,i-(g+.56)*m,e,.1,.048,.676,f)}function Fg(r,t,e){for(let n=0;n<t.seats;n++){let i=n%2?1:-1,s=i>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),c=ut+t.service+(t.length-t.service)*(Math.floor(n/2)+.5)/s,a=nt+i*(t.half+t.deck*.59),l=lr(r,[a,t.edge-.05,c],i>0?0:Math.PI,1),h=2.36+.12*Math.sin(n*17),f=Math.min(1.57,t.deck*.39);Mt(l,[0,0,0],[0,h+.09,0],.033,xn),vt(l,[0,0,0],[[0,.23,xn],[.12,.18,xn],[.19,0,xn]],8);let u=e?12:24,o=(d,p,m)=>{let y=d*j/u+n*.54;return[f*p*Math.cos(y),h-m,f*p*Math.sin(y)]};for(let d=0;d<u;d++){let p=Math.floor(d/(u/12))%2?zi:_r,m=b=>!e&&b%2?.047:0,y=o(d,.48,.112+m(d)*.33),g=o(d+1,.48,.112+m(d+1)*.33),x=o(d+1,1,.52+m(d+1)),_=o(d,1,.52+m(d));l([0,h,0],g,y,p),l(y,g,x,p),l(y,x,_,p);let v=o(d,.99,.655+m(d)*1.62);l(_,x,v,p),l(x,o(d+1,.99,.655+m(d+1)*1.62),v,p)}for(let d of[-1,1]){let p=d*.63;V(l,[-.37,.36,p],.64,.05,.322,_r),V(l,[.54,.575,p],.36,.05,.322,zi,-.65),V(l,[.7,.764,p],.107,.044,.257,_r,-.65),V(l,[-.55,.418,p],.13,.014,.331,zi);for(let m of[-.76,.31])V(l,[m,.178,p],.033,.186,.281,xn,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let y=p+m;Mt(l,[-1.02,.36,y],[.26,.36,y],.027,xn),Mt(l,[.26,.36,y],[.847,.8,y],.027,xn)}}}}function Ng(r,t,e,n){let{block:i}=yn(r),s=$n(r,5.125),c=ut+t.service,a=t.end-c;if(a<.4)return;let l=Math.ceil(a/2.33);for(let h of[-1,1]){let f=nt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),u=t.edge-.05+e;for(let o=0;o<=l;o++){let d=c+.08+(a-.16)*o/l;Mt(s,[f,t.edge-.084,d],[f,u,d],.044,xn),n||i(f,t.edge-.035,d,.17,.058,.17,xn)}Mt(s,[f,u,c],[f,u,t.end],.049,zi,8),e>.28&&Mt(s,[f,u-e*.45,c],[f,u-e*.45,t.end],.033,xn),i(f,t.edge+.008,c+a*.5,.075,.133,a,zi)}}function kg(r,t,e,n){let{block:i}=yn(r),s=$n(r,5.125),c=t.stepRun/n,a=Math.min(.235,(t.edge+e-t.rise)/(n+1)),l=Math.min(2.68,t.half*.89),h=nt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<n;d++){let p=t.edge-(d+1)*a,m=t.end-(d+.5)*c;i(h,(p-e)*.5,m,l,p+e,c,br,!0),i(h,p-.015,m-c*.5+.021,l+.003,.039,.061,zi)}let f=h-l*.5+.118,u=[f,t.edge+.81,t.end+.106],o=[f,t.edge+.81-a*n,t.end-c*(n-.5)];for(let d of[u,o])Mt(s,[d[0],d[1]-.836,d[2]],d,.034,xn);Mt(s,u,o,.042,xn)}function Ug(r,t,e){let{face:n}=yn(r),{radius:i,half:s,edge:c,end:a,coping:l}=t,h=Math.min(l,t.apron),f=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function u(p,m,y,g){return f.map(([x,_])=>[p+y*(x===1?l:x),c+_,m+g*(x===1?h:x)])}function o(p,m){for(let g=1;g<p.length;g++)n(p[g-1],m[g-1],m[g],p[g],jh);let y=([g,,x])=>[g,c-.014,x];r(y(p[5]),y(m[5]),y(m[6]),4,.74),r(y(p[5]),y(m[6]),y(p[6]),4,.74)}for(let p of[-1,1]){let m=nt+p*s,y=u(m,ut+i,p,0),g=u(m,a-i,p,0);p>0?o(y,g):o(g,y)}if(o(u(nt+s-i,a,0,1),u(nt-s+i,a,0,1)),!i)return;let d=Math.max(3,Math.ceil(Math.sqrt(i)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let y=nt+p*s,g=m>0?a:ut,x=c-.047,_=([M,,T])=>[M,e,T],v=[0,0,0],b=[];for(let M=0;M<=d;M++){let S=(p===m?M:d-M)*Math.PI/(2*d),w=p*Math.cos(S),A=m*Math.sin(S),C=[y+i*(w-p),x,g+i*(A-m)],E=u(C[0],C[2],w,A);M&&(r([y,x,g],v,C,5.125,_r),r([y,x-.014,g],[v[0],x-.014,v[2]],[C[0],x-.014,C[2]],4,.74),n(v,_(v),_(C),C,br),o(b,E)),b=E,v=C}}}function Bg(r,t,e){let{block:n}=yn(e);if(r.riverEnabled||t.channel||t.indoor&&r.hallBack||r.region==="Power station")return;let i=t.half+t.deck;if(t.indoor||r.resortWeir<=t.edge){n(nt,(t.edge-8)/2,ut-.58,i*2,t.edge+8,1.16,br,!0);return}let s=Math.min(2.95,t.half),c=r.resortWeir;n(nt,(c-8)/2,ut-1.26,s*2,c+8,2.44,br,!0),n(nt,c-.002,ut-.67,s*2+.13,.111,1.63,xn),n(nt,c-.139,ut+.068,s*2+.13,.12,.15,zi),n(nt,c*.5-.205,ut-.005,s*2-.25,c-.03,.084,hl);for(let a of[-1,1]){let l=i-s;for(let h=0;h<3;h++){let f=nt+a*(s+(h+.5)*l/3),u=c*(1-h*.288);n(f,(u-8)/2,ut-1.12,l/3,u+8,2.23,_r,!0),n(f,u+.057,ut-1.12,l/3+.13,.143,2.35,jh),n(f,u-.106,ut,l/3,.146,.047,zi)}}}function Jh(r,t,e=!1){let n=qo(r),{half:i,length:s,end:c,rise:a,edge:l,deck:h,apron:f}=n,{face:u,block:o}=yn(t),d=ut+s*.5,p=-r.depth,m=p-.04,y=nt-i,g=nt+i,x=w=>[[y,p+a+w,c],[g,p+a+w,c],[g,p+w,ut],[y,p+w,ut]];u(...x(.036),br);let[_,v,b,M]=x(0);t(_,v,b,4,.74),t(_,b,M,4,.74);let T=l-.053,S=i+h;Bg(r,n,t);for(let w of[-1,1]){let A=nt+w*i,C=A+w*h*.5;o(C,(T+m)*.5,d,h,T-m,s,br,!0),o(C,T-.029,d,h-.012,.07,s-.003,_r),n.grate>0&&o(A+w*(n.coping+n.grate*.5+.025),T,d,n.grate,.03,s,hl)}o(nt,(T+m)*.5,c+f*.5,S*2,T-m,f,br,!0),o(nt,T-.026,c+f*.5,S*2-.013,.067,f-.003,_r),Ug(t,n,p),r.resortSteps&&kg(t,n,r.depth,Math.round(r.resortSteps)),r.resortRail&&Ng(t,n,r.resortRail,e),n.seats&&Fg(t,n,e);for(let w of[-1,1])for(let A of g0(r,n,w).places){let C=p+a*(A+.37)/s+.036;ul(t,w,ut+A,i,l,e,C,!0)}return n}var Te=100,Vn=101,bn=102,Gn=103,fl=104,Og=105,Kh=106,Hi=107,zg=108,Xs=109,$h=110,Hg=111,Qh=112,Vg=113;function Gg(r,t,e,n){let{block:i,face:s}=yn(t),{hallHeight:c,hallDeck:a,hallWidth:l,hallLength:h}=r,f=h*r.hallPassages,u=Math.min(r.hallBeam,e*.36),o=Math.min(e-u*1.5,h-u),d=a+Math.min(c-a-.48,3.35+r.hallArch*1.62),p=Math.min(r.hallArch*o*.51,d-a-1.9),m=r.hallBack&&!r.riverEnabled,y=Math.min(2.85,l-.1);if(m){i(nt,-1.32,ut-1.78,l*2,15.32,2.78,Te,!0),i(nt,2.6,ut-.335,l*2-.04,7.12,.14,zg),i(nt,6.356,ut-.93,y*2,.115,2.06,bn),i(nt,6.216,ut+.001,y*2+.08,.179,.16,Gn),i(nt,6.128,ut+.025,y*2-.04,.036,.127,Hg),i(nt,6.84,ut-2.22,l*2,1.17,.26,Xs),i(nt,6.72,ut-2.06,y*2-.21,.056,.07,$h);let g=Math.min(c,7.26);i(nt,g+.19,ut-1.31,l*2,.38,2.82,Vn),i(nt,g+.02,ut+.04,l*2+.03,.064,.16,Hi),r.hallCeiling===1&&i(nt,(c+g)/2,ut-.64,l*2,c-g,1.31,Te);for(let x of[-1,1]){let _=nt+x*l,v=l-y;i(_-x*v*.5,6.49,ut-.87,v,.31,1.85,Te),i(_-x*.12,2.9,ut-.19,.24,6.74,.38,Hi),i(_-x*.12,2.9,ut+.02,.05,6.67,.056,bn),v>.48&&i(_-x*v*.5,(g+6.4)*.5,ut-.96,v,g-6.4,1.82,Te)}}for(let g of[-1,1]){let x=nt+g*l,_=x+g*u*.5,v=_+g*o*.5,b=e-o-u*.5,M=ut-f*.5,T=(c+a)*.5;i(x+g*e*.5,(a-9)/2,M,e,a+9,f,Te,!0),i(v,c-.11,M,o+.04,.24,f,Xs),i(x,(c-9)/2,M,u-.025,c+9,f,Xs),i(_+g*(o+b*.5),T,M,b,c-a,f,Xs),i(v,T,ut-f,o+.18,c-a,.25,Gn);for(let S=0;S<r.hallPassages;S++){let w=ut-S*h+.018,A=w-.48,C=d-.002;if(i(v,(c+d)/2,(w+A)*.5,o+.02,c-d,.48,Te),p>.01){let R=n?6:14;for(let P=0;P<R;P++){let I=Math.PI*P/R,L=Math.PI*(P+1)/R,F=v-o*.5*Math.cos(I),N=v-o*.5*Math.cos(L),k=C-p*(1-Math.sin(I)),O=C-p*(1-Math.sin(L)),U=d+.008;s([F,k,w],[N,O,w],[N,U,w],[F,U,w],Te),s([F,k,A],[F,U,A],[N,U,A],[N,O,A],Xs),s([F,k,A],[N,O,A],[N,O,w],[F,k,w],Hi)}}let E=w-.36*h;i(v,d+.1,E,o+.064,.25,.28,Gn),i(v,d-.06,E,o*.56,.08,.152,$h);for(let R of[-1,1])i(v+R*(o*.5-.038),a+.15,w-h*.5,.095,.29,h-.035,Hi),n||i(v+R*(o*.5-.025),a+1.09,w-h*.5,.084,.046,h-.022,bn)}}}function tu(r,t,e=!1){if(r.resortEnabled&&Jh(r,t,e),r.hallBypass||!r.hallBays)return;let{face:n,block:i}=yn(t),s=Math.round(r.hallBays),c=r.hallLength,a=r.hallHeight,l=r.hallDeck,h=r.hallWidth,f=r.hallBeam,u=Math.min((c-f)*.63*r.hallArch,a-l-.82),o=Math.round(r.hallAisles),d=2.5+o*c,p=ut+s*c,m=(ut+p)/2,y=h+d,g=s*c,x=c*.48,v=u*(1-Math.sqrt(1-Math.min(1,x/(c-f))**2))>.21,b=9;function M(w,A,C,E,R,P){i(w,(A-b)/2,C,E,A+b,R,P,!0)}if(M(nt,-r.depth+.014,m,y*2+.2,g+.2,Te),r.hallPassages&&Gg(r,t,d,e),r.hallBack&&!r.hallPassages){if(!r.riverEnabled){M(nt,6.36,ut-1.22,y*2,2.37,Te),i(nt,6.354,ut-.23,Math.min(h*2,8),.083,.65,bn),i(nt,6.23,ut-.004,Math.min(h*2,8),.17,.085,Gn),i(nt,a-.1,ut-1.5,y*2,.23,3,Vn),i(nt,(a+6.2)/2,ut-2.71,y*2,a-6.17,.32,Gn);for(let w of[-1,1])i(nt+w*(h+d/2),6.46,ut-.93,d,.24,1.8,Vn),i(nt+w*(h+d/2),a-.28,ut-2.34,d,.032,.1,fl)}}else r.hallBack||(i(nt,6.63,ut-.2,2*h,.23,.57,bn),i(nt,(a+6.69)/2,ut-.37,2*h,a-6.69,.15,Vn));i(nt,(a-b)/2,p+.75,y*2,a+b,.2,Vn);let T=r.hallCeiling*y,S=y-T;if(r.hallSlats&&S>.12){let w=Math.min(1.31,S*.39),A=a+w;if(i(nt,a+w*.5,ut,S*2+.51,w,.79,Te),r.hallBack&&r.hallPassages&&!r.riverEnabled){let E=a-7.5;i(nt,a-E*.5,ut-.22,h*2,E,.61,Te)}for(let E of[-1,1])i(nt+E*S,a+w*.5,m,.32,w,g+.45,Te);let C=Math.min(r.hallSlats,Math.ceil(S/.45));for(let E=1;E<C;E++){let R=nt+S*(2*E/C-1);i(R,A-.123,m,.112,.23,g,bn),i(R,A-.268,m,.155,.061,g,Gn)}for(let E=0;E<=s;E++){let R=ut+E*c;i(nt,A-.26,R,S*2+.36,.56,.22,Vn),i(nt,A-.54,R,S*2+.28,.052,.31,Hi)}}for(let w of[-1,1]){let A=nt+w*(h+d/2);M(A,l,m,d,g,Te),i(nt+w*(h+.018),l-.046,m,.097,.105,g,Hi),r.hallPassages&&(i(nt+w*(h+.14),l+.003,m,.083,.017,g-.06,Gn),i(nt+w*(h+.32),l+.004,m,.18,.016,g-.08,r.hallSigns?Kh:Hi)),i(nt+w*y,(a-b)/2,m,.26,a+b,g+.71,Te),i(nt+w*(y-T/2),a+.17,m,T,.34,g+.48,Vn);for(let C=0;C<=o;C++){let E=nt+w*(h+.24+C*c);for(let R=0;R<=s;R++){let P=ut+R*c;if(M(E,a+.03,P,f,f,Te),i(E,l+.13,P,f+.113,.27,f+.113,Hi),i(E,a-.34,P,f+.21,.36,f+.18,Vn),R===s)continue;let I=P+c/2;if(i(E,a-.22,I,f,.44,c,Vn),u>0){let F=e?6:16,N=(c-f)/2,k=E-f/2,O=E+f/2,U=a-.431,H=U+.006;for(let z=0;z<F;z++){let q=Math.PI*z/F,W=Math.PI*(z+1)/F,$=I-N*Math.cos(q),ft=I-N*Math.cos(W),yt=U-u*(1-Math.sin(q)),Vt=U-u*(1-Math.sin(W));n([k,yt,$],[k,Vt,ft],[k,H,ft],[k,H,$],Te),n([O,yt,$],[O,H,$],[O,H,ft],[O,Vt,ft],Te),n([k,yt,$],[O,yt,$],[O,Vt,ft],[k,Vt,ft],Te)}}let L=E+w*(C===o?1.07:c*.5);if(Math.abs(L-nt)>y-T||C===0){let F=C===0?E-w*(f*.5+.065):L,N=a-(C===0?.68:.132);i(F,N,I,.36,.13,x+.12,Gn);for(let k of[-1,1]){i(F+k*.077,N-.072,I,.069,.047,x,fl);let O=I+k*x*.37;C>0?i(F,a-.034,O,.21,.11,.074,bn):v||i(F+w*.102,a-.508,O,.17,.285,.071,bn)}}}}if(!r.resortEnabled)for(let C=0;C<r.hallRails;C++){if((C%2?1:-1)!==w)continue;let E=ut+c*(.53+Math.floor(C/2));if(E>p-.56)break;ul(t,w,E,h,l,e,-r.depth+.014)}}for(let w=0;w<=s;w++){let A=ut+w*c;if(T<y&&r.hallPassages)for(let C of[-1,1]){let E=Math.max(T,d+.1);i(nt+C*(y-E*.5),a-.15,A,E,.3,.27,Vn)}else i(nt,a-.15,A,y*2,.3,.27,Vn);if(w<r.hallSigns){let C=nt+(w%2?1:-1)*(h-1.12),E=a-1.24;i(C,E,A,1.29,.53,.137,Gn),i(C,E,A,1.17,.434,.182,Og);for(let R of[-.48,.48])i(C+R,E+.61,A,.025,.83,.025,bn);if(r.hallPassages&&r.hallCeiling<1&&i(C,a-.16,A,2.92,.24,.19,Vn),!r.hallStairs&&w<s){let R=w%2?1:-1,P=nt+R*(h+1.09),I=A+c*.5,L=Math.min(2.47,c-f-.24);for(let F of[-1,1])i(P,l+.198,I+F*L*.34,.44,.39,.087,Gn),i(P,l+.019,I+F*L*.34,.57,.055,.14,bn),i(P+R*.207,l+.58,I+F*L*.34,.067,.51,.054,bn);for(let F=0;F<3;F++)i(P+R*(F-1)*.165,l+.419,I,.153,.061,L,Qh);i(P+R*.193,l+.75,I,.076,.24,L,Qh)}}}for(let w=0;w<Math.min(s*2,r.hallStairs);w++){let A=w%2?1:-1,C=Math.floor(w/2),E=ut+(C+.16)*c,R=Math.min(c,d-.24),P=nt+A*(h+.24+R*.5),I=Math.min(2.24,R*.68,R-f),L=Math.min(r.hallStep,a-l-2.32),F=Math.ceil(L/.179),N=c*.72/F;for(let O=0;O<F;O++){let U=l+L*(O+1)/F,H=E+(F-O-.5)*N;i(P,(l+U)/2,H,I,U-l,N,Te,!0),i(P,U-.016,H+N*.47,I,.033,.042,Kh)}let k=l+L;i(P,l+L*.5,E-.37,I,L,.74,Te,!0),i(P,(a+l)*.5,E-.752,I+.14,a-l,.34,Te),i(P,k+.97,E-.541,I*.66,1.94,.092,Gn);for(let O of[-1,1]){i(P+O*I*.149,k+.93,E-.489,I*.292,1.85,.017,Vg);let U=P+O*(I*.5-.081),H=$n(t,5.125),z=[U,k+.85,E+N*.47],q=[U,l+.85+L/F,E+(F-.53)*N];Mt(H,z,q,.037,bn),Mt(H,[U,z[1],E-.58],z,.037,bn);for(let W of F===2?[0,1]:[0,Math.floor(F*.5),F-1]){let $=E+(W+.47)*N,ft=k-L*W/F;Mt(H,[U,ft,$],[U,ft+.85,$],.029,bn)}}i(P,k+1.984,E-.52,I*.7,.098,.23,Gn),i(P,k+1.987,E-.391,I*.62,.06,.047,fl)}}var bt=-.72,Ne=Math.PI*2,wt=[-1,1],_n=120,ba=121,Xn=122,Ln=123,vi=124,eu=125,vn=126,qs=127,it=140,Qt=141,Tt=142,Ht=143,Re=144,Ye=145,ke=146,Mn=147,Ke=148,dl=149,Ys=150,qn=151,fs=152,_a=153,$e=154,ti=155,Qe=156,nu=157,Vi=158,Ie=159,pl=160,ct=161,Ze=162,iu=163,va=164,ru=165,ml=166,su=167,ou=168,au=169,cu=170,st=[0,0,1],Ct=[0,1,0],{sin:ga,cos:ya,hypot:xa}=Math;function D(r,t,e=1){return[r[0]+t[0]*e,r[1]+t[1]*e,r[2]+t[2]*e]}function le(r,t,e){return D(r,D(t,r,-1),e)}function ci(r,t){return[r[1]*t[2]-r[2]*t[1],r[2]*t[0]-r[0]*t[2],r[0]*t[1]-r[1]*t[0]]}function Wn(r){let t=xa(...r)||1;return[r[0]/t,r[1]/t,r[2]/t]}function kt(r,t,e,n){return i=>{let s=1-i,c=s*s*s,a=3*s*s*i,l=3*s*i*i,h=i*i*i;return[c*r[0]+a*t[0]+l*e[0]+h*n[0],c*r[1]+a*t[1]+l*e[1]+h*n[1],c*r[2]+a*t[2]+l*e[2]+h*n[2]]}}function lu(r,t){let{block:e,face:n}=yn(r);function i(o,d,p,m,y=8,g=1,x=!0,_=st){let v=t?Math.ceil(m*.58):m,b=t?Math.max(4,Math.ceil(y*.6)):y,M=A=>typeof d=="number"?d:d(A),T=[],S=[],w=_;for(let A=0;A<=v;A++){let C=A/v,E=o(C),R=Math.max(0,C-.001),P=Math.min(1,C+.001),I=D(o(P),o(R),-1),L=Wn(I),F=ci(w,L),N=Wn(xa(...F)<.01?ci(Math.abs(L[2])>.94?Ct:st,L):F);w=ci(L,N);let k=M(C),O=(M(P)-M(R))/Math.max(1e-6,xa(...I)),U=[],H=[];for(let z=0;z<b;z++){let q=Ne*z/b,W=ya(q),$=ga(q);U.push(D(D(E,N,W*k),w,$*k*g)),H.push(Wn(D(D(D([0,0,0],N,W),w,$/g),L,-O)))}for(let z=0;z<b;z++){let q=(z+1)%b,W=U[z],$=U[q],ft=T[z],yt=T[q];!W||!$||(ft&&yt&&(r(ft,yt,$,5.125,p,S[z],S[q],H[q]),r(ft,$,W,5.125,p,S[z],H[q],H[z])),x&&A===0&&r(E,$,W,5.125,p),x&&A===v&&r(E,W,$,5.125,p))}T=U,S=H}}function s(o,d,p,m,y=9){i(g=>le(o,d,g),p,m,1,y)}function c(o,d,p,m,y=20){s(D(o,st,-p/2),D(o,st,p/2),d,m,y)}function a(o,d,p,m){i(y=>D(o,[ya(Ne*y)*d,ga(Ne*y)*d,0]),p,m,44,8,1,!1)}function l(o,d,p,m,y,g=0){let x=ya(g),_=ga(g),v=(E,R,P)=>D(o,[E*x-R*_,E*_+R*x,P]),b=m/2,M=.16*Math.min(d,p),T=t?0:Math.min(.08,M*.31,.32*m),S=(E,R=0)=>{let P=d/2-R,I=p/2-R;return[v(-P+M,-I,E),v(P-M,-I,E),v(P,-I+M,E),v(P,I-M,E),v(P-M,I,E),v(-P+M,I,E),v(-P,I-M,E),v(-P,-I+M,E)]},w=S(-b),A=S(b-T),C=T?S(b,T):A;for(let E of[0,1,2,3,4,5,6,7]){let R=[1,2,3,4,5,6,7,0][E];n(w[E],w[R],A[R],A[E],y),T&&n(A[E],A[R],C[R],C[E],y),E&&E<7&&(r(C[0],C[E],C[R],5.125,y),r(w[0],w[R],w[E],5.125,y))}}function h(o,d,p=1,m=Mn){let y=Math.max(1,Math.ceil(xa(...D(d,o,-1))/1.25));for(let g=0;g<=y;g++){let x=le(o,d,g/y);e(x[0],x[1]+p/2,x[2],.055,p,.055,m)}s(D(o,Ct,p),D(d,Ct,p),.036,m,6),t||s(D(o,Ct,p*.49),D(d,Ct,p*.49),.023,m,5)}function f(o,d,p,m,y,g=p){let x=Wn(ci(D(d,o,-1),st));function _(M,T,S,w){return D(D(M,x,S*T*.5),st,w*m*.5)}let v=[_(o,p,-1,-1),_(o,p,1,-1),_(o,p,1,1),_(o,p,-1,1)],b=[_(d,g,-1,-1),_(d,g,1,-1),_(d,g,1,1),_(d,g,-1,1)];for(let M of[0,1,2,3]){let T=[1,2,3,0][M];n(v[M],b[M],b[T],v[T],y)}n(v[0],v[1],v[2],v[3],y),n(b[3],b[2],b[1],b[0],y)}function u(o,d,p){s(D(o,Ct,-4),o,d,p,16);let m=y=>D(o,[d*.94*ya(y*Ne/10),-.034,d*.94*ga(y*Ne/10)]);for(let y=0;y<10;y++)r(D(o,Ct,-.034),m(y+1),m(y),4,.74)}return{tube:i,rod:s,disc:c,torus:a,beam:f,block:e,face:n,panel:l,railing:h,foot:u,preview:t}}var{sin:Zs,cos:Ma}=Math;function uu({disc:r,torus:t,panel:e,beam:n,preview:i},s,c){let a=s.machineIris,l=Math.round(s.machineArmor),h=Ne/Math.max(l,8);r(D(c,st,-.13*a),1.11*a,.19*a,ct,56);for(let f of[1.13,.82,.57])t(D(c,st,.12*a),f*a,.046*a,f>.9?Tt:it);t(D(c,st,.24*a),.486*a,.019*a,Ye);for(let f=0;f<l;f++){let u=Math.PI/2+(f-(l-1)*.5)*h,o=f%3===0?.039:0,d=(y,g,x)=>D(c,[y*Ma(u)-g*Zs(u),y*Zs(u)+g*Ma(u),x+o],a),p=h*.84*a,m=f%4===1?$e:f%2?Ze:ct;if(e(d(.995,0,.106),.47*a,p,.36*a,m,u-.105),e(d(1.069,-.012,.293),.263*a,.79*p,.058*a,it,u),e(d(1.09,-.01,.339),.184*a,.68*p,.061*a,m,u),e(d(.765,0,.173),.3*a,.6*p,.244*a,ct,u-.27),n(d(.94,.015,.342),d(.655,.083,.344),.064*a,.046*a,Tt,.047*a),r(d(.864,0,.367),.067*a,.047*a,it,10),r(d(.864,0,.395),.039*a,.023*a,f%3?Tt:Ye,8),f%2===0)e(d(1.26,-.004,.068),.21*a,.45*p,.31*a,ct,u),e(d(1.29,-.004,.237),.067*a,.32*p,.037*a,f%4?ct:ke,u),e(d(1.07,.009,.375),.084*a,.61*p,.017*a,Re,u);else for(let y of[-1,0,1])e(d(1.093,y*h*.118,.375),.119*a,.019*a,.022*a,y?Ht:Ye,u);if(!i)for(let y of wt)r(d(.984,y*h*.31,.302),.018*a,.048*a,Tt,6)}}function hu({rod:r,block:t},e,n){r(e,D(e,Ct,n),.052,it,6),r(e,D(e,Ct,n*.57),.096,ct,7),t(e[0],e[1]+n,e[2],.12,.22,.12,ke)}function gl({block:r,beam:t,railing:e},n,i,s,c){r(n,i,s,c,.18,1.32,qn),r(n,i-.13,s+.63,c,.16,.13,ct);for(let a of wt){let l=n+a*(c/2-.53);t([l,i-.83,s-.55],[l-.37*a,i-.1,s+.37],.16,.27,it),r(l,i-.18,s+.68,1.05,.13,.14,Re)}e([n-c/2,i+.08,s+.61],[n+c/2,i+.08,s+.61],.89,Mn)}function fu(r,t){let{block:e,panel:n,beam:i,rod:s,disc:c,tube:a,preview:l}=r,h=t.machinePylons;for(let f of wt){let u=h*(f===1?.87:1),o=bt+f*(t.machineWidth+2.48),d=(y,g,x)=>[o+f*y,g,x];e(o,u*.5-1.8,-4.51,4.25,u+3.6,5.42,ti,!0),e(o+f*2.1,u*.45-1.6,-6.9,2.74,u*.9+3.2,4.82,ct,!0),n(d(.3,u*.51,-1.87),3.58,u*.95,.53,it);let p=Math.max(1,Math.round(u/3.3)),m=u/p;for(let y=0;y<p;y++){let g=(y+.5)*m;n(d(.14,g,-1.34),3.48,m*.86,.62,y%2?ct:Ze),n(d(.64,g,-.99),1.94,m*.59,.22,Ke);for(let x=0;x<4;x++)e(o+f*(.03+x*.36),g,-.863,.16,m*.48,.12,it);if(n(d(-1.16,g,-1.02),.72,m*.74,.31,y%2?$e:ct),n(d(-1.16,g+.21*m,-.84),.34,.13*m,.09,y%2?ke:Ye),!l)for(let x of wt)c(d(1.49,g+x*m*.33,-.995),.076,.09,it,6)}for(let y of wt){let g=d(y*2.39,-.56,-.89),x=d(y*1.41,u*.49,-1.11);i(g,x,.98,1.22,ct,.66),i(D(g,st,.68),D(x,st,.68),.58,.27,$e,.41),i(D(g,st,.86),D(x,st,.86),.29,.17,it,.17);let _=o+f*(2.32+.32*y);s([_,-1,-.78],[_,u*.81,-.78],.121,Qe,8);for(let v=0;v<p;v++){let b=(v+.21)*m*.83;s([_,b,-.78],[_,b+.123,-.78],.169,ct,8)}}n(d(0,u-.3,-3.49),4.81,1.17,4.43,ct),n(d(0,u-.13,-1.09),3.76,.61,.44,Vi),e(o,u+.23,-.86,4.88,.11,.49,Tt),u>5&&gl(r,o,u*.43,-.23,4.74),u>10&&gl(r,o,u-.73,-.46,4.94);for(let y=0;y<3;y++){hu(r,d(1.51-y*1.15,u,-2.93),1.41+(y===0?2.19:.41*y));let g=d(1.01+y*.29,u*.83,-.72);a(kt(g,D(g,[0,-2.3,.17]),d(5.23,u*.37,.11*y),d(7.9,u*.76,-6)),.045+.016*y,Ht,13,6)}e(o+f*6.54,u*.54-1.8,-9.62,4.23,u*1.08+3.6,5.61,ct);for(let y=0;y<4;y++){let g=-10.2-y*.46,x=4.8+1.05*y,_=u*(1.02+.26*Zs(.73+3*y+f));e(o+f*x,_*.5-1.6,g,1.76,_+3.2,4.7,ti),e(o+f*x,_-.51,g+2.37,1.42,.29,.14,Vi),y%2&&hu(r,d(x,_,g),1.93)}if(t.machineIris>0){let y=t.machineIris;for(let g of wt){let x=[bt+f*.86*y,6.5+(.63+.28*g)*y,-3.4+.2*y],_=d(-1.87,u*(.56+g*.21),-2.28);s(x,_,.218,it),s(D(x,st,.36),D(_,st,.36),.081,Tt)}}}}function Wg({disc:r,torus:t,rod:e,tube:n,block:i},s,c,a){let l=(h,f,u)=>D(s,[c*h,f,u],a);n(kt(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*a,Qe,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*a,Qe,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*a,ct,10);i(...l(0,0,.19),.55*a,.43*a,.51*a,it),r(l(0,0,.47),.25*a,.24*a,Tt,12),r(l(0,0,.64),.083*a,.37*a,ct,8),t(l(0,0,.83),.41*a,.053*a,Ys);for(let h=0;h<5;h++){let f=Ne*h/5;e(l(0,0,.83),l(.4*Zs(f),.4*Ma(f),.83),.032*a,Ys,6)}}function du(r,t){let{block:e,rod:n,beam:i,tube:s,panel:c,disc:a,railing:l}=r,h=Math.round(t.machineLab),f=Math.max(5.6,t.machineWidth+1.39),u=6.43+h*3.36;e(bt,u/2-1.72,-6.86,2*f+3.8,u+3.44,1.55,ti,!0);for(let o=0;o<h;o++){let d=6.41+3.36*o,p=bt+(o%2?1.89:-1.89);e(bt,d+2.86,-5.17,2*f+1,.48,1.88,ct),e(p,d+1.69,-5.69,6.8,1.99,.81,it);for(let m=0;m<9;m++){let y=p+(m-4)*.73;e(y,d+1.89,-5.21,.64,1.17,.15,m===2+o?Ht:Vi),e(y,d+1.12,-5.24,.64,.33,.14,Ke)}gl(r,bt,d+.12,-4.42,f*2+.4);for(let m of wt){let y=bt+m*(f-.17);e(y,d+2.47,1.44,.56,1.51,14.76,ct);for(let g of[-3,1.21,5.42])i([y,d+.89,g],[y-1.47*m,d+2.66,g],.23,.23,ct),e(y-m*1.27,d+2.16,g,1.59,.21,.38,Ht),e(y-m*1.27,d+2.01,g,1.43,.087,.19,nu)}}for(let o of wt){let d=bt+o*f,p=(g,x,_)=>[d+g*o,x,_];e(d+o*1.08,u*.5-1.75,1.24,1.81,u+3.5,15.29,ti,!0);for(let g=0;g<4;g++){let x=-3.86+g*3.88;e(d,u*.5,x,.68,u,1.1,ct),e(d-o*.2,1.12,x,.44,2.26,1.29,Ie),o===1&&e(bt,u-.08,x,f*2,.52,.46,it),Wg(r,p(-.59,3.29-g*.17,x+.9),o,1.24-g*.063);for(let _=0;_<3;_++){let v=5.54+.42*_,b=p(-.42,v,x),M=p(-.42,v,x+3.88);n(b,M,_===2?.132:.183,_===1?Ie:ct,9),n(b,D(b,st,.15),.221,Tt)}}e(d-.49*o,1.74,1.27,1.39,.18,14.45,qn),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,Qe);let m=bt+o*2.42,y=[m,5.27,-2.72];s(kt([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,ct,16,12);for(let g=0;g<3;g++){let x=m+o*(1.21+g*.56),_=6.63+g*.21;s(kt([x,3.47,-3.01],[x,7.62,-3.01],[x,_,-3.14],[x,_,-6.54]),.13,g===1?Qe:it,11,8)}c(D(y,Ct,.18),1.02,.71,.2,it),e(bt+o*2.64,5.59,-2.62,.43,.098,.11,ke),a(D(y,st,.13),.107,.08,Tt,8),e(bt+o*1.66,3.16,-2.982,.14,6.17,.15,Re),e(d-o*.33,6.78,1.72,.56,.49,13.04,it)}}function pu({rod:r,tube:t,block:e,preview:n},i){let s=Math.round(i.machineCables),c=Math.max(4.75,i.machineWidth+.93),a=Math.max(7.92,i.machinePylons*.91,6.23+Math.round(i.machineLab)*2.84);for(let l=0;l<s;l++){let h=-2.85+l*1.48,f=a+.61*Zs(l*4.77),u=.83+1.69*(.5+.5*Ma(l*13.79));for(let o of wt){let d=bt+o*c;r([d,-2,h],[d,f+.29,h],.157,ct,8),e(d,f,h,.73,.51,.46,it),e(d,f+.28,h,.43,.11,.28,ke),l&&r([d,f-.23,h],[d,f-1.1,h-1.48],.093,ct,7)}for(let o=0;o<(n?2:4);o++){let d=[bt-c,f,h+.087*o],p=[bt+c,f-.13,h+.087*o],m=u*(1+o*.16),y=kt(d,D(d,[.29*c,-m,.57]),D(p,[-.44*c,-m+.22*o,.57]),p);if(t(y,o===0?.094:.049,o===3?Qe:Ht,20,6),o===0)for(let g of[.14,.89])r(y(g-.008),y(g+.008),.138,Tt,7)}}}function Xg({block:r,beam:t,foot:e,railing:n,rod:i,torus:s,panel:c},a,l,h){let f=1.18*h;for(let u of wt){let o=a+u*.77*f;e([o,.23,l],.24*h,it),r(o,.33,l,.21*h,.16,1.43*h,Qe),r(o,.5,l+.52*h,.26*h,.09,.17*h,ct),i([o-.17*h,.59,l+.52*h],[o+.17*h,.59,l+.52*h],.05,Tt,7),r(a+u*.59*f,.24,l+.71*h,.53*f,.19,.06,Re);let d=[o,.19,l+.81*h];s(d,.16*h,.067*h,Ht),i([o,.38,l+.68*h],D(d,Ct,.14*h),.034,it)}r(a,.36,l,2*f,.24,1.41*h,qn),r(a,.17,l,1.81*f,.15,1.32*h,it),r(a-f-1.23,.36,l,2.46,.24,1.41*h,qn),t([a-.69*f,.01,l],[a-f-1.4,.24,l],.13,.47,ct),n([a-f-2.43,.46,l+.63*h],[a-f-.08,.46,l+.63*h],.89,ct),n([a-f-2.43,.46,l-.63*h],[a-.35*f,.46,l-.63*h],.89,Ie),c([a-f-1.25,.86,l+.66*h],.74,.42,.07,it),r(a-f-1.25,.96,l+.71*h,.48,.06,.08,Ye)}function mu(r,t){let{block:e,beam:n,disc:i,rod:s,tube:c,panel:a,torus:l,preview:h}=r,{x:f,z:u,reach:o,elbow:d}=l0(t);Xg(r,f,u,Math.max(.63,o));let p=(M,T,S)=>[f+o*M,.48+o*T,u+o*S],m=(M,T,S,w)=>{i(M,T*o,S*o,it,14),i(D(M,st,(S/2+.012)*o),T*.79*o,.045*o,w,12),i(D(M,st,(S/2+.053)*o),T*.36*o,.059*o,Tt,6)};for(let M of wt){let T=p(.36*M-.047,.23,.17*M),S=p(.36*M+.121,.807,.23*M),w=p(.186*M,1.37,.043*M),A=D(T,[.067,-.139,.05],o);e(...A,.47*o,.18*o,.54*o,Ht),a(D(A,Ct,.088*o),.47*o,.17*o,.54*o,ct),a(D(A,[.16,.046,.13],o),.22*o,.146*o,.36*o,Re);for(let E of wt)s(D(T,st,.114*o*E),D(S,st,.114*o*E),.049*o,Tt,7),s(D(T,st,.114*o*E),D(le(T,S,.63),st,.114*o*E),.078*o,it,7);n(D(T,st,.161*o),D(S,st,.161*o),.133*o,.11*o,Ze,.24*o),n(w,S,.282*o,.269*o,it,.185*o),n(D(w,st,.141*o),D(le(w,S,.68),st,.141*o),.264*o,.11*o,M>0?Ze:Qt,.192*o),n(D(le(w,S,.27),st,.21*o),D(le(w,S,.43),st,.21*o),.241*o,.022*o,Ie),m(T,.117,.38,Qt),m(S,.162,.37,M>0?Qt:Ze),m(w,.141,.33,ct);let C=kt(w,D(w,[-.42,.03,-.09],o),D(S,[-.29,-.1,-.12],o),S);c(C,.036*o,Ht,8,6)}a(p(0,1.391,0),.571*o,.293*o,.44*o,ct),a(p(.023,1.42,.229),.431*o,.17*o,.043*o,Re),s(p(0,1.48,0),p(.06,2.06,0),.156*o,Tt);for(let M of wt){let T=p(.168*M,1.5,0),S=p(.27*M+.072,2.07,.044);s(T,S,.079*o,it),s(le(T,S,.21),le(T,S,.79),.093*o,Qe),c(kt(p(.19*M,1.57,-.075),p(.44*M,1.73,-.24),p(.52*M,1.87,-.24),S),.042*o,Ht,8)}a(p(-.159,2.12,-.288),.87*o,.92*o,.38*o,ct),a(p(-.508,2.12,-.271),.27*o,.76*o,.41*o,Ie),s(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*o,it,6),s(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*o,ke,6),c(kt(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*o,Ht,13),a(p(.028,2.18,0),.81*o,.657*o,.57*o,ct,-.092),a(p(.072,2.22,.258),.702*o,.463*o,.19*o,Ze,-.092),a(p(.014,2.26,.369),.436*o,.174*o,.079*o,Ke,-.092),a(p(.232,2.094,.387),.272*o,.093*o,.048*o,Ie,-.092);for(let M=0;M<3;M++)e(...p(-.213+M*.074,2.11,.39),.043*o,.09*o,.026*o,M===2?ke:pl);s(p(.116,2.38,0),p(.174,2.87,.086),.141*o,Ht),s(p(.139,2.512,0),p(.175,2.64,.064),.187*o,Tt),a(p(.185,2.831,.078),.706*o,.491*o,.532*o,Qt,-.09),a(p(.216,2.841,.319),.626*o,.341*o,.166*o,it,-.09),a(p(.2,3.073,.113),.763*o,.132*o,.592*o,Ze,-.09);for(let[M,T,S,w]of[[.21,2.86,.132,Ye],[-.004,2.862,.061,pl],[.42,2.837,.062,ke]])i(p(M,T,.403),S*o,.067*o,_a,14),i(p(M,T,.443),S*.75*o,.027*o,w,14),h||l(p(M,T,.436),S*.85*o,S*.088*o,Tt);for(let M of wt)s(p(.21+M*.32,2.61,.431),p(.21+M*.32,2.98,.427),.021*o,it,6);s(p(-.11,2.61,.431),p(.53,2.61,.431),.028*o,Tt,6);let y=p(-.468,2.31,-.026),g=p(-.84,1.746,.059),x=p(-.692,1.254,.084);n(y,g,.241*o,.22*o,it),n(g,x,.199*o,.26*o,Qt,.16*o),s(D(g,st,.14*o),D(x,st,.14*o),.043*o,Tt),a(D(y,st,.087*o),.412*o,.37*o,.33*o,Qt,-.36),m(y,.152,.57,Ze),m(g,.13,.32,ct),m(x,.124,.29,Ze),l(p(-.72,.911,.077),.236*o,.062*o,Qe);for(let M of wt)n(x,p(-.69+M*.087,1.104,.087),.071*o,.155*o,it),n(p(-.69+M*.087,1.104,.087),p(-.7+M*.04,1.053,.087),.071*o,.155*o,ct);let _=p(.524,2.35,.152),v=p(1.353,1.78,.29),b=p(1.53,1.61,.29);n(_,d,.212*o,.274*o,it),s(D(_,st,.133*o),D(d,st,.133*o),.054*o,Qe),a(_,.403*o,.317*o,.376*o,$e,-.12),m(_,.146,.42,Qt),n(d,v,.241*o,.234*o,va,.154*o),n(D(d,st,.111*o),D(le(d,v,.74),st,.111*o),.217*o,.135*o,ru,.169*o),n(D(le(d,v,.31),st,.194*o),D(le(d,v,.57),st,.194*o),.152*o,.041*o,su),c(kt(d,D(d,[.09,.31,0],o),D(v,[-.12,.31,0],o),v),.031*o,au,8,6),m(d,.157,.432,Ze),i(v,.139*o,.26*o,va,12),i(D(v,st,.144*o),.075*o,.059*o,ou,9),s(v,b,.082*o,ml,8);for(let M of wt){let T=D(b,[M*.176,-.171,0],o);n(b,T,.108*o,.143*o,va,.091*o),n(T,D(b,[M*.074,-.332,0],o),.082*o,.123*o,ml,.031*o)}}function yl(r,t,e){let{block:n,foot:i,beam:s,panel:c,rod:a,tube:l,preview:h}=r,{y:f,z:u}=h0(t),o=bt+e*Cs(t),d=(m,y,g)=>[o+m*e,f+y,u+g];i(d(.15,-.23,-.19),.439,ct);for(let m=0;m<3;m++){let y=-.31-m*.27;a(d(.15,y-.059,-.19),d(.15,y+.059,-.19),.464,m===1?Qt:it,14)}for(let m of wt)s(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,Tt);n(...d(.21,-.221,-.17),1.62,.197,.98,it),n(...d(.21,-.217,.34),1.46,.132,.034,Re),c(d(.21,-.091,-.21),1.38,.123,.81,$e),n(...d(.29,-.023,.013),.56,.048,.063,ke);for(let m of wt){let y=d(.24+m*.54,.003,-.19);a(D(y,Ct,-.17),D(y,Ct,.087),.057,ct,7),n(...y,.26,.111,.16,Qe)}if(t.machineArms<.5)s(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,ct),s(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,ct);else{let m=d(t.machineWidth-Cs(t),1.52-f,.12);l(kt(m,D(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,Ht,13,7)}c(d(.034,.796,-.14),.288,.386,.387,ct),l(kt(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,Ht,9,6),a(d(.061,.683,-.114),d(.026,.27,-.045),.119,Qe),a(d(.027,.31,-.052),d(0,.078,0),.076,Tt),a(d(0,.089,0),d(0,-.009,0),.078,iu,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let y=.033+.019*Math.sin(Ne*.29*m);a(d(0,-y,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),cu+m/256,5)}}function gu(r,t){let{block:e,beam:n,rod:i,disc:s,torus:c,face:a,railing:l,panel:h,tube:f,preview:u}=r,o=t.machineHull,d=o+.07,p=bt+t.machineWidth+4.11,m=t.machineZ+6.37,y=E=>[p+3.12*(1-E),0,m-15.86*(1-E)],g=(E,R,P)=>D(y(E),[.981*P,R,.193*P]),x=E=>3.07*Math.sqrt(Math.max(0,1-E**5))+.021,_=(E,R,P,I=0)=>{let L=Math.max(.014,x(R)-I)*(.78+.22*P);return g(R,o*P,E*L)},v=16,b=6,M=t.machineBreach;for(let E of[.16,.32,.48,.64,.8,.91])r.foot(g(E,Math.min(.16,.34*o),0),.76*x(E),it);for(let E=0;E<v;E++){let R=E/v,P=(E+1)/v;a(_(-1,R,1),_(-1,P,1),_(1,P,1),_(1,R,1),qn);for(let I of wt){let L=(z,q,W=0)=>_(I,z,q,W),F=L(R,1),N=L(P,1),k=L(R,0),O=L(P,0),U=(z,q,W,$,ft)=>{I<0?a(z,q,W,$,ft):a($,W,q,z,ft)};U(D(k,Ct,-3),D(O,Ct,-3),O,k,Ie),U(L(R,0,.54),L(P,0,.54),L(P,1,.54),L(R,1,.54),it),E>0&&E<v-1&&(i(L(R,.04,.15),L(R,1,.15),.107,Ie,7),i(L(R,.17,.13),L(P,.17,.13),.076,Qe,6));let H=.729+.027*Math.sin(E);for(let z=0;z<b;z++){let q=z/b,W=(z+1)/b,$=Math.hypot(((R+P)*.5-H)*3.3,((q+W)*.5-.57)*1.37),ft=I<0?M*(.71+.15*Math.sin(E*2.61+z*7.43))-$:-1;if(ft>.071)continue;let yt=ft>0?-.43:0,Vt=z===0?Ie:z===b-1?Ze:E%7===4&&z===1?$e:ct;U(L(R,q),L(P,q,yt),L(P,W),L(R,W),Vt)}if(i(F,N,.103,it,7),I>0||R<.46||R>.79||M<.43?l(F,N,.81,ct):i(F,D(F,[-M*.66,.64,M*.31]),.042,Ie,6),E===v-1){i(N,O,.094,Ie,8);for(let z=1;z<11;z++){let q=z*.061;i(L(.979,q,-.032),L(z%2?.994:.987,q,-.065),.036,Ze,6)}}}}let T=_(-1,.947,.76,-.11);s(T,.416,.25,Ie,16),s(D(T,st,.13),.31,.061,Ht,16),c(D(T,st,.17),.35,.054,ct);let S=kt(D(T,st,.21),D(T,[.24,-1.17,.54]),g(1.02,.17,-1.33),g(1.06,-.78,-1.22));if(f(S,.068,it,19,7),!u)for(let E=0;E<18;E+=2)i(S(E/18),S((E+1)/18),.09,Qe,6);let w=g(.27,d,0),A=(E,R,P)=>D(w,[E,R,P]);e(...A(0,1.01,0),4.13,2.02,3.97,Ze),e(...A(0,2.11,0),4.37,.19,4.21,ct),h(A(-.17,2.98,.32),4.61,1.61,3.47,Ze);for(let E=0;E<6;E++)e(...A(-2+E*.72,3.08,2.082),.605,.81,.143,Vi),e(...A(-2+E*.72,1.06,2.007),.603,.73,.12,Ke);e(...A(-.19,3.24,2.17),4.33,.06,.061,ct);for(let E of wt){let R=g(.84,d,E*1.09);i(R,D(R,Ct,.57),.084,ct,8),i(D(R,[0,.56,-.2]),D(R,[0,.56,.2]),.071,Tt,7)}for(let E=0;E<4;E++)e(...A(-2.481,3.08,-.86+E*.79),.18,.81,.63,Vi);e(...A(-.12,3.86,.31),4.99,.21,3.81,ct),l(A(-2.29,4,2),A(2.13,4,2),.83);for(let E of wt){let R=g(.56,d,1.79*E);i(R,D(R,Ct,1.03),.284,Ie,10),i(D(R,Ct,.94),D(R,Ct,1.16),.328,ct,10),e(...g(.76,d+.26,E*.81),.33,.52,.46,it);let P=A(1.21*E,4.17,0),I=A(.21,7.87,.53);i(P,I,.032,Ht,6)}i(A(.21,3.81,.53),A(.21,8.41,.53),.093,ct),e(...A(.21,7.14,.53),2.43,.106,.16,Ie),e(...A(.21,8.52,.53),.18,.25,.18,ke);let C=g(.68,d,0);i(C,D(C,Ct,3.67),.117,it),i(D(C,Ct,3.49),D(C,Ct,3.76),.156,Ye);for(let E of wt){let R=g(.41,d+3.91,E*1.67);f(kt(R,D(R,Ct,-1.62),D(C,Ct,1.49),D(C,Ct,3.41)),.033,Ht,10,6)}n(g(.59,d,1.47),g(.64,d+2.93,.84),.31,.41,$e),n(g(.64,d+2.93,.84),g(.81,d+1.36,1.63),.264,.43,Ie)}function qg(r,t,e,n){let{block:i,beam:s,rod:c,panel:a,railing:l,tube:h,disc:f}=r,u=(x,_,v=0)=>D(t,[x*e,_,v]);i(...u(0,-1.86),7.31,5.39,5.47,ti);for(let x of wt){let _=u(x*2.8,.73),v=u(x*1.41,n*.59);s(_,v,1.48,1.86,ct,.91),s(D(_,st,1.06),D(v,st,1.06),.33,.31,Ie),c(u(x*2.91,.73,-1.81),v,.31,ct,7)}let o=n*.59;i(...u(0,o),5.73,.77,4.21,ct),i(...u(0,o-.28,2.17),5.61,.36,.19,Re),l(u(-2.76,o+.36,2.01),u(2.76,o+.36,2.01),.93,ct),c(u(0,o+.24),u(0,o+1.43),1.69,it,12),a(u(-1.09,o+2.43),4.51,2.46,3.62,$e),i(...u(-3.26,o+1.76),2.22,1.68,3.95,ti),i(...u(1.31,o+1.59,1.63),1.68,2.23,2.05,Ze),i(...u(1.31,o+1.79,2.69),1.44,1.43,.12,Vi);let d=u(.63,o+2.83,1.46),p=u(8.81,n+3.27,1.46),m=u(-1.01,n+.43);for(let x of wt)s(u(-.93+x*1.81,o+2.81),m,.32,.37,ct);for(let x of[-.65,.65])c(D(m,[0,0,x]),D(p,[0,0,x]),.058,Ht,6);c(m,u(-3.36,o+1.46),.084,Ht,6);let y=(x,_)=>D(le(d,p,x),[e*_*(.86-.34*x),0,0]);for(let x of wt)s(y(0,x),y(1,x),.23,.49,Ie,.17);for(let x=0;x<11;x++){let _=x%2?1:-1;s(y(x/11,_),y((x+1)/11,-_),.107,.18,ct)}f(d,.91,1.11,ct,12),f(p,.48,.74,it,10),i(...D(m,Ct,.19),.26,.47,.27,ke);let g=D(p,Ct,-n*.42);for(let x of wt)c(D(p,[x*.22,0,0]),D(g,[x*.22,0,0]),.043,Ht,6);a(g,.77,.86,.59,Re),h(kt(D(g,Ct,-.35),D(g,Ct,-1.62),D(g,[.82,-1.38,0]),D(g,[.52,-.79,0])),.091,it,8,7)}function yu(r,t){let e=Math.round(t.machineCranes);for(let n=0;n<e;n++){let i=n%2?1:-1,s=Math.floor(n/2),c=bt+i*(t.machineWidth+5.63+s*7.71),a=-14.42-s*4.42-n%2*6.37,l=11.93+1.91*Math.cos(7.21*n);qg(r,[c,0,a],-i,l),r.block(c,-1.66,a-1.21,12.63,4.75,6.71,ti)}}var{sin:Kt,cos:vr,hypot:Yg}=Math;function Zg({tube:r,foot:t,disc:e,preview:n},i){let s=i.machineWidth,c=i.machineHeight,a=Math.round(i.machineRibs),l=i.machineRibStep,h=Math.round(i.machineJoints);for(let f=0;f<a;f++){let u=i.machineZ+f*l;for(let d of wt){let p=g=>{let x=Kt(g*Math.PI),_=s*(1-g*g*g-.165*x+.18*x*x*x);return[bt+d*_,c*g+.41*x,u-.69*x-.28*Kt(g*Ne)]},m=p(0);t(D(m,Ct,.29),.69,Xn),r(p,g=>.26+.29*(1-g)**6+.13*g**4,ba,30,12,1.12);for(let g=0;g<h;g++){let x=(g+.5)/h,_=p(x),v=Kt(Math.PI*x),b=.36+.33*(1-x)**7+.21*x**6,M=S=>p(x+(S-.5)*.87/h);r(M,S=>b*(.94+.15*Kt(S*Math.PI)-.17*S),_n,4,10,1.08);let T=D(_,st,b*.97);if(i.machineNerves>=.5&&(g+f)%3)for(let S of wt){let w=kt(D(M(.09),st,.69*b),D(T,[.79*S,.38,.29],b),D(T,[.44*S,.67,.72],b),D(M(1),[.17*S,.04,1.21],b));r(w,A=>b*(.041+.234*Kt(Math.PI*A)),S<0?vn:Ln,6,6,.71)}else e(T,b*.39,b*.42,Xn,10),(!n||g%2===0)&&e(D(T,st,b*.231),b*.19,b*.075,g%4===0?vi:Ln,8);if(i.machineSweep>0){let S=i.machineNerves>=.5?1+.21*Kt(x*Ne+f*1.19):1,w=(.52+.77*v)*i.machineSweep*S,A=kt(_,D(_,[d*.74,.17,.31],w),D(_,[d*.97,.71,.38],w),D(_,[d*.83,1.17,.14],w));r(A,C=>.011+b*.57*(1-C)**1.35,Ln,5,6,.72)}}for(let g of wt)r(_=>D(p(_),[g*.26*d,.04*_,.37+.24*(1-_)**4+.15*_**7]),.066,g>0?vn:Ln,25,6);for(let g=0;g<Math.round(i.machineNerves);g++){let x=.22+.138*g,_=b=>D(p(b),[-d*(.439+.043*g-.17*(1-b)**14),-.11*b,.22+.073*g+.063*Kt(14*b+g)]);r(b=>_(x*b),.021+g*.003,qs,16,6);let v=_(x);if(e(v,.104,.11,Xn,9),e(D(v,st,.061),.061,.043,vi,8),f+1<a){let b=D(v,st,l),M=kt(v,D(v,[-d*.28,-.41,.34*l]),D(b,[-d*.17,-.84,-.33*l]),b);r(M,.038,g%2?qs:vn,13,6)}}if(i.machineNerves>=.5){for(let x=0;x<4;x++){let _=.625+x*.072,v=p(_),b=kt(v,D(v,[-.37*d,.74,.49]),[bt+d*(.41+x*.16),c-.16,u-.61+x*.17],[bt+d*(.37+.15*x),c-.91-.13*x,u+.41]);r(b,M=>.024+.152*(1-M)+.049*Kt(M*Math.PI),x%2?vn:Ln,12,8,.87),!n&&x===1&&r(M=>D(b(M),st,.12*(1-M)+.034),.024,qs,12,6)}let g=p(.05);r(kt(g,D(g,[d*.19,.47,.81]),D(g,[-d*.71,.97,.72]),D(g,[-d*.72,1.41,.19])),x=>.019+.174*(1-x),Ln,9,8)}let y=D(m,[-.46*d,1.16,.42]);if(e(y,.144,.19,vn,14),e(D(y,st,.097),.102,.023,vi,12),f+1<a)for(let g=0;g<4;g++){let x=.52+.13*g,_=p(x),v=D(_,[0,0,l]),b=kt(_,D(_,[-.52*d,-.53,.93]),D(v,[-.45*d,-.96,-1.1]),v);r(b,M=>.074+.13*(1-Kt(Math.PI*M)),g%2?_n:vn,9)}}let o=[bt,c-.23,u];if(i.machineNerves>=.5)for(let d of wt){let p=kt(D(o,[d*.23,.05,.22]),D(o,[d*1.46,.25,.34]),D(o,[d*1.13,-.71,1.21]),D(o,[d*.22,-1.03,.87]));r(p,m=>.03+.19*(1-m)+.071*Kt(m*Math.PI),Ln,11,8,.76),r(m=>D(p(m),st,.161-.12*m),.038,qs,11,6)}r(d=>D(o,[0,-.67*vr(d*Math.PI),.74*Kt(d*Math.PI)]),d=>.02+.65*Kt(d*Math.PI),Xn,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=D(o,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?vi:vn,12)}}a>1&&r(f=>[bt,c+.07,i.machineZ+l*(a-1)*f],.35,_n,1,14,1,!0,Ct)}function jg({tube:r,foot:t,disc:e,torus:n,rod:i,beam:s,preview:c},a,l){let h=l%2?1:-1,f=Math.floor(l/2),u=a.machineZ+3.08*f,o=a.machineScale*(1-.13*f),d=[bt+a.machineWidth*h,0,u],p=(g,x,_)=>D(d,[h*g,x,_],o);t(D(d,Ct,.37),.74*o,Xn);let m=kt(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));r(m,g=>o*(.46-.2*Kt(Math.PI*g)+.19*g**4),Xn,22,18,1,!1,[1,0,0]);for(let g=0;g<12;g++){let x=(g+.5)/12;r(_=>m(x+(_-.5)*.047),_=>o*(.52-.19*Kt(Math.PI*x)+.19*x**4+.031*Kt(_*Math.PI)),g%3===2?vn:_n,2,12,1,!1,[1,0,0])}let y=p(-.61,3.29,.64);if(e(y,.49*o,.09*o,ba),e(D(y,st,.051*o),.23*o,.047*o,vi),e(D(y,st,.085*o),.17*o,.048*o,Xn),n(p(-.61,3.29,.81),.66*o,.069*o,Ln),a.machineLab>=.5){let g=p(-.61,3.29,.79),x=(b,M,T)=>D(g,[vr(b)*M,Kt(b)*M,T],o);n(g,.731*o,.071*o,ct);for(let b=0;b<10;b++){let M=Ne*b/10;e(x(M,.731,.062),.045*o,.057*o,b%5?Tt:Re,6),b%5||s(x(M,.7,.052),x(M,.92,.045),.19*o,.14*o,$e,.137*o)}let _=p(.71,2.96,-.24),v=p(.89,4.47,-.32);i(_,v,.127*o,ct),i(v,D(v,Ct,.15),.143*o,ke),r(kt(p(-.61,3.35,-.48),p(.43,3.61,-.72),_,v),.071*o,Ht,11,7);for(let b of wt){let M=p(.06,1.4+b*.31,.18);i(D(M,Ct,-.069),D(M,Ct,.069),.47*o,ct,12),i(M,D(M,[1.78*h,0,0]),.084*o,Tt)}}for(let g=0;g<8;g++){let x=g/7,_=kt(p(.05+.51*x,.09,.19),p(1.5+x,.75,-.47*x),p(1.53+x,4.4+x,-.83),p(.32+.84*x,5.58+.25*Kt(Ne*x)-2.11*x,-.86));if(r(_,b=>o*(.035+.139*Kt(b*Math.PI)),g%2?_n:Xn,12,7),g%2||c&&g%4)continue;let v=kt(p(-.15,.09,.12),p(-1.5-.6*x,.81,-1.1*x),p(.15-.55*x,1.39,.74),p(-.52+.23*x,3.07,.28));r(v,(.061+.017*x)*o,g%2?vn:Ln,12,7)}for(let g of wt){let x=kt(p(-.61,3.82,-.68),p(-.61+g*1.54,4.17,.77),p(-.61+g*.85,2.83,1.16),p(-.61+g*.32,1.92,1.31));r(x,_=>o*(.008+.211*(1-_)),_n,13,8)}}function Jg(r,t){let{disc:e,torus:n,tube:i,foot:s,preview:c}=r,a=t.machineIris,{y:l,z:h}=c0(t),f=[bt,l,h],u=(d,p,m)=>D(f,[d*vr(p),d*Kt(p),m],a);e(f,.93*a,.17*a,Xn,56);for(let[d,p,m,y]of[[.98,0,.073,_n],[.84,.09,.034,Ln],[.47,.153,.025,vi],[.37,.22,.074,_n],[.262,.244,.025,vn]])n(D(f,st,p*a),d*a,m*a,y);let o=36;for(let d=0;d<o;d++){let p=d*Ne/o;i(g=>u(.39+.58*g,p-.29+.52*g**.78,.119+.084*Kt(g*Math.PI)),g=>a*(.022+.055*Kt(g*Math.PI)),d%4?_n:Ln,7,8,.75);let y=kt(u(.83,p,.08),u(1.09,p+.08,.13),u(1.25,p+.22,-.02),u(1.29+.17*vr(4*p),p+.37,-.03));t.machineArmor<.5&&i(y,g=>a*(.004+.073*(1-g)),d%2?vn:_n,6,7,.74),(!c||d%2===0)&&e(u(.72,p+.06,.241),.022*a,.043*a,d%3?Xn:vi,7)}t.machineArmor>=.5&&uu(r,t,f),e(D(f,st,.189*a),.28*a,.12*a,vi,40),i(d=>D(f,st,a*(.246+.138*d)),d=>a*(.005+.197*Math.sqrt(1-d*d)),eu,10,28,1,!0,Ct);for(let d of wt){let p=[bt+d*(.72+a),.32,h+.61];s(p,.52,_n);for(let m=0;m<6;m++){let y=D(p,[d*(m-2.5)*.16,0,.11*Kt(m)]),g=kt(y,D(y,[d*2,.34*l,-.13*m]),D(y,[-d*1.26,.51*l,.27*m]),D(f,[d*(.83+.017*m)*a,-.14*a,-.11*m]));i(g,.086+m*.013,m%2?vn:_n,17,7)}if(t.machineArmor>=.5){let m=D(f,[d*.84,-.37,.098],a),y=D(p,[d*.4,2.62,.96]);r.beam(p,y,.93,.81,ct,.69),r.beam(y,m,.74,.76,$e,.57),r.rod(D(m,st,.47),D(y,st,.47),.123,Tt),ds(r,m,.51,.97),ds(r,y,.61,1.07)}}}function Kg({block:r,tube:t,rod:e,panel:n},i){if(!Li(i)||i.riverEnabled)return;let s=i.machineBays+i.machineArms+i.machineHoist+i.machineCrew+i.machineLab+i.machinePylons+i.machineHull+i.machineRobot+i.machineWeld+i.machineCranes>0,c=Math.max(5.23,i.machineWidth+1.2);r(bt,1.17,-4.71,2*c,10.31,2.66,s?it:ba,!0),r(bt,6.34,-3.42,2*c,.135,.32,s?Tt:Ln);for(let a of wt){if(s){r(bt+a*(c+.17),2.83,-4.25,.87,7.15,2.86,ti,!0);for(let l=0;l<3;l++){let h=bt+a*(1.43+(c-1.44)*(l+.5)/3);n([h,5.66,-3.02],(c-1.51)*.311,.94,.28,l===1?$e:ct),n([h,1.07,-3.02],(c-1.51)*.311,1.82,.25,ct)}}for(let l=0;l<11;l++){let h=bt+a*((l+1)*c/11-.21);if(s)r(h,2.69,-3.26,c*.079,7.14,.25,l%4?Ke:Qt),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,Tt,6);else{let f=kt([h,-.67,-3.3],[h-a*1.26,1.95,-2.93],[h+a*.91,4.12,-3.51],[h,6.24,-3.29]),u=i.machineNerves>=.5&&l<3?Xn:l%3?_n:vn;t(f,o=>c*(.035+.014*vr(Ne*3*o)),u,18)}}}}function ds({disc:r,preview:t},e,n,i){r(e,n,i,it);for(let s of wt){let c=a=>D(e,st,s*(i*.5+a*n));if(r(c(.063),n*.916,n*.14,Qt),r(c(.15),n*.56,.096*n,Ht),r(c(.21),n*.394,.097*n,Tt,12),r(c(.27),n*.262,.081*n,it,6),!(t||s<0))for(let a=0;a<8;a++){let l=Ne*a/8;r(D(c(.146),[vr(l),Kt(l),0],n*.726),n*.063,.079*n,Tt,6)}}}function $g(r,t,e){let{rod:n,block:i,beam:s,foot:c,tube:a,disc:l}=r,h=t.machineZ,f=bt+e*t.machineWidth,u=[f,1.92,h],o=[bt+e*Cs(t),t.machineLift,h],d=D(o,u,-1),p=Yg(...d)*.5,m=Math.sqrt(3.75**2-p*p),y=D(le(u,o,.5),Wn(ci(d,st)),e*m);c([f,.49,h],1.3,it);for(let[_,v,b,M]of[[.55,.17,1.34,Re],[.71,.23,1.21,Ht],[.93,.24,1.14,Qt],[1.13,.17,.98,Tt]])n([f,_-v/2,h],[f,_+v/2,h],b,M,22);i(f,1.43,h,1.52,.61,1.28,Qt);for(let _ of wt)i(f+_*.64,1.6,h,.21,.72,1.35,it);i(f,1.44,h+.651,.84,.16,.063,Ke);function g(_,v,b){let M=D(v,_,-1),T=Wn(ci(M,st)),S=(w,A,C)=>D(D(le(_,v,w),T,b*A),st,C);s(_,v,b,.79,it,b*.7);for(let w of wt){let A=(R,P,I)=>S(R,P,w*I);s(A(.03,0,.46),A(.74,.03,.46),b*.93,.187,Qt,b*.71),s(A(.19,.16,.56),A(.51,.15,.56),b*.31,.041,Ke),s(A(.22,-.17,.56),A(.62,-.11,.56),b*.12,.022,Mn),s(A(.64,0,.56),A(.83,0,.54),b*.68,.079,Re,b*.53);let C=S(.062,w*.6,0),E=S(.87,w*.53,0);s(S(.064,w*.31,0),C,.33,.54,Qt),s(S(.87,w*.24,0),E,.26,.46,Qt),n(C,le(C,E,.56),.146,it),n(le(C,E,.49),le(C,E,.58),.163,Mn),n(le(C,E,.58),E,.087,Tt);for(let R=0;R<3;R++){let P=w*(.29-.11*R),I=kt(S(.026,.16,P),S(.06,1.81+R*.19,P),S(.74,.85+.21*R,P),S(.92,.25,P));a(I,R===0?.064:.042,R===2?Tt:Ht,14,6)}}}g(u,y,1.21),g(y,o,.91),ds(r,u,.82,1.55),ds(r,y,.72,1.29),ds(r,o,.49,1.09);let x=D(o,Ct,-.58);i(x[0],x[1],h,.81,.39,.79,it),i(x[0],x[1],h+.41,.73,.23,.053,Qt),i(x[0],x[1],h+.46,.43,.092,.043,Ye),n(D(o,Ct,-.74),D(o,Ct,-.81),.25,Ye);for(let _ of wt){let v=D(o,[_*.327,-.68,0]),b=D(o,[_*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),M=D(o,[_*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);s(v,b,.23,.48,Qt,.19),s(b,M,.193,.44,Tt,.047),l(v,.143,.58,it,12),l(b,.12,.55,it,12),l(D(b,st,.28),.068,.034,Mn,6)}}function Qg(r,t){let{block:e,disc:n,rod:i,torus:s,beam:c,tube:a,preview:l}=r,h=Math.round(t.machineBays),f=4.3;for(let u of wt){let o=bt+u*(t.machineWidth+1.78),d=bt+u*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*f,y=8.7+(u===1?1.71:0)+p%2*1.34,g=m-f*.5,x=o+u*2.09;e(d,-1.65,g,4.18,4.23,f,it,!0),e(d,.51,g,4.31,.21,f,qn),e(x,(y+.36)/2,g,4.15,y-.36,f,it),e(x,3.1,m,4.07,4.71,.073,Qt),e(x,y-.61,m,3.97,1.16,.12,Ke),e(o,y*.51,g,.34,y,f*.89,Ke),e(o,.51*y,m,.43,y,.41,Qt),e(x,y+.1,g,4.42,.21,f,Tt),e(x,y+.73,g,2.73,1.13,2.61,Ke);for(let b of[1.81,5.31,7.74]){let M=o-.47*u;e(M,b,g,1.28,.17,f,it),e(M-.71*u,b-.12,g,.071,.19,f,Re),e(M-.65*u,b+.91,g,.07,.064,f,Mn),e(M-.65*u,b+.51,g,.046,.042,f,Tt);for(let T=0;T<4;T++){let S=m-T*f/4;e(M-.65*u,b+.47,S,.067,.9,.067,Mn),e(o-.21*u,b+.94,S-.57,.04,1.1,.91,dl)}e(M-.76*u,b-.19,g,.051,.033,1.57,Ye)}e(o-u*1.3,2.72,m+.57,.18,.23,.41,Ye),e(o-u*.61,2.89,m+.38,1.74,.11,.176,it);for(let b=0;b<4;b++){let M=x+(b-1.5)*.95,T=y+1.6+1.41*Kt(b+p+u);i([M,y,g+.91],[M,T,g+.91],.189,Tt),i([M,T-.14,g+.91],[M,T,g+.91],.233,Qt),e(M,2.97,m+.12,.74,4.07,.14,Ke)}let _=[x,6.31,m+.27];n(_,1.92,.62,Mn,32),n(D(_,st,.35),1.63,.14,Ht,32),s(D(_,st,.47),1.75,.14,it);let v=(b,M,T)=>D(_,[vr(b)*M,Kt(b)*M,T]);for(let b=0;b<12;b++){let M=b*Ne/12;c(v(M,.29,.55),v(M+.42,1.55,.51),.25,.11,b%3?it:Tt,.51),n(v(M+.14,1.89,.32),.052,.091,Tt,6),b%2===0&&i(v(M,.27,.69),v(M,1.76,.69),.038,it,5)}n(D(_,st,.63),.41,.37,Qt),n(D(_,st,.83),.23,.074,Tt),l||s(D(_,st,.69),1.17,.024,Tt);for(let b=0;b<3;b++){let M=x+(b-1)*.56;a(kt([M,4.51,m+.31],[M,.97,m+.31],[M,1.76,m+1.17],[M,-.04,m+1.17]),.207,b===0?Qt:Tt,9),i([M,3.14,m+.371],[M,3.44,m+.371],.247,it)}}}}function t2({block:r,beam:t},e,n,i){r(e,n,i,2.34,1.02,.081,Ys);let s=(c,a,l,h)=>{t([e+c,n+a,i+.048],[e+l,n+h,i+.048],.067,.023,Mn)};s(-.47,.39,-.47,-.36),s(-.47,-.35,-.61,-.3),s(-.83,.12,-.59,.12),s(-.59,.12,-.68,-.091),s(-.68,-.091,-.88,-.26),s(-.19,.237,-.394,.034),s(-.45,.11,-.33,-.135),s(-.33,-.135,-.11,-.28),s(.2,.31,.89,.31),s(.23,.31,.21,-.12),s(.21,-.12,.091,-.36)}function e2(r,t){let{block:e,beam:n,tube:i,rod:s,foot:c}=r,a=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,f=bt+l*.31;for(let o of wt){let d=bt+o*l;c([d,.41,h],.67,it),e(d,a/2,h,.62,a,.77,Qt),e(d,a/2,h+.41,.33,a,.074,Ke),e(d,a+.49,h,.87,.84,.92,it);let p=2.25;for(let m=0;m<2;m++){let y=o<0?1:-1,g=h+.28*m;i(kt([d,a,g],[d,a-p-.25*m,g+.47],[d+y*l*.62,a-p,g+.51],[bt,a,g]),.039,Ht,17,5)}n([d,a*.69,h],[d-o*1.73,a,h],.24,.39,it),e(d,a+1.37,h,.13,.93,.13,it),e(d,a+1.91,h,.21,.27,.21,ke)}for(let o of[0,1.04])e(bt,a+o,h,l*2+.83,.23,.81,Qt),e(bt,a+o,h+.41,l*2+.83,.093,.051,Re);for(let o=0;o<16;o++){let d=bt-l+o*l/8,p=a+o%2*1.04,m=a+(o+1)%2*1.04;n([d,p,h],[d+l/8,m,h],.117,.24,it)}if(t.machineHull||t.machineWeld>=.5){r.railing([bt-l,a+1.15,h+.39],[bt+l,a+1.15,h+.39],.91,ct);for(let o of wt){let d=bt+o*(l-.39);for(let p=0;p<Math.floor(a/.37);p++)e(d,.32+.37*p,h+.58,.52,.047,.08,Tt);e(d-.27,a*.5,h+.58,.055,a,.08,ct),e(d+.27,a*.5,h+.58,.055,a,.08,ct),e(d-.68*o,a-.15,h+.33,.85,.12,.52,it),e(d-.68*o,a-.24,h+.38,.71,.087,.18,Ye)}}t2(r,bt,a+.51,h+.46),e(bt,a-.32,h,1.47,.36,.69,it),e(bt,a-.55,h,1.15,.14,.49,Ye),e(f,a+.23,h,1.53,1.22,1.31,Qt),e(f,a+.27,h+.69,1.29,.63,.11,dl);let u=[f,Math.max(.14,a-2.71),h+.78];for(let o of wt){let d=f+o*.22;s([d,a+.11,h+.78],[d,u[1],h+.78],.043,Ht,6)}ds(r,u,.35,.53),i(o=>D(u,[.21*Kt(4.6*o),-.24-.5*o+.088*Kt(6.9*o),0]),.067,Tt,11,7)}function n2({block:r,foot:t,rod:e,tube:n,disc:i,railing:s},c,a){let l=bt+a*(c.machineWidth*.61+.27),h=c.machineZ+2.08,f=(o,d,p)=>[l-a*o,d+.33,h+p];for(let o of wt)t(f(.63*o,-.094,.01),.28,it),r(l,.216,h+.49*o,2.1,.19,.096,Re);if(r(l,.22,h,2.13,.22,.96,qn),c.machineHull&&c.machineHoist){let o=bt+a*(c.machineWidth+1.5),d=l+a*1.04;r((d+o)/2,.24,h,Math.abs(o-d),.18,.92,qn),r(o,.24,h-1.02,.96,.18,2.98,ct),s([d,.33,h-.41],[o,.33,h-.41],.84,$e),s([o+.41*a,.33,h+.41],[o+.41*a,.33,c.machineZ],.84,$e),e([o,.19,h],[o,-3.3,h],.23,it)}r(l-a*.56,.78,h,.22,.93,.42,it),r(l-a*.55,1.26,h,.39,.25,.56,Qt),r(l-a*.56,1.39,h,.32,.022,.42,Ht);for(let o of wt){r(l-a*(.56+.093*o),1.407,h,.066,.019,.26,o===1?ke:Ye);let d=f(o*.18,.117,o*.083),p=f(.076+o*.105,.491,o*.114);r(d[0]-.041*a,.412,d[2],.31,.15,.168,Ht),e(d,p,.105,fs),e(p,f(o*.067,.86,o*.102),.119,fs),e(le(d,p,.49),le(d,p,.65),.11,Mn),i(p,.079,.18,it,9);let m=f(.13,1.258,o*.206),y=f(.212,1.037,o*.292),g=f(.445,1.132,o*.134);e(m,y,.091,fs),e(y,g,.081,fs),e(le(y,g,.59),le(y,g,.8),.086,Mn),e(le(y,g,.83),g,.086,Ht),e(f(-.189,.866,.09*o),f(-.112,1.382,.09*o),.087,it)}let u=o=>f(o*.132,.79+o*.591,0);n(u,o=>.147+.053*Kt(Math.PI*o),fs,5,10,1.25),e(u(.19),u(.32),.218,it),e(u(.94),u(1.1),.142,Ht),n(o=>f(.189,1.365+.375*o,0),o=>.046+.151*Kt(Math.PI*o)**.66,Mn,8,12),n(o=>f(.287,1.488+.156*o,0),o=>.091+.055*Kt(Math.PI*o),_a,5,10),i(f(.141,1.557,0),.073,.419,it,9),n(kt(f(-.107,1.24,.13),f(-.224,1.28,.32),f(.117,1.01,.34),f(.195,1.53,.193)),.027,Ht,11,6),r(l+.63*a,.606,h,.46,.56,.74,it),r(l+.63*a,.617,h+.38,.36,.32,.03,Ke),r(l+.63*a,.93,h,.34,.091,.53,Re),e(f(-.81,.64,-.18),f(-.81,1.42,-.18),.028,Tt,6),e(f(-.81,1.43,-.18),f(-.81,1.54,-.18),.045,ke,7)}function xu(r,t,e=!1){if(!Sc(r))return;let n=lu(t,e);Kg(n,r),r.machineRibs>=.5&&Zg(n,r);for(let i=0;i<Math.round(r.machinePods);i++)jg(n,r,i);r.machineIris&&Jg(n,r),r.machinePylons&&fu(n,r),r.machineLab>=.5&&du(n,r),r.machineCables>=.5&&pu(n,r),r.machineBays>=.5&&Qg(n,r);for(let i=0;i<Math.round(r.machineArms);i++)$g(n,r,i?1:-1);r.machineRobot&&mu(n,r),r.machineWeld>=.5&&(yl(n,r,-1),r.machineArms>=1.5&&yl(n,r,1)),r.machineHoist&&e2(n,r),r.machineHull&&gu(n,r),r.machineCranes>=.5&&yu(n,r);for(let i=0;i<Math.round(r.machineCrew);i++)n2(n,r,i?1:-1)}var i2=2*Math.PI,at=r=>Math.exp(-r*r),Mi=(r,t)=>Math.sign(r)*Math.abs(r)**t;function te(r,t,e){let n=Math.min(1,Math.max(0,(e-r)/(t-r)));return n*n*(3-2*n)}var Mr=220;function xl(r){let t=r.maskScale,e=t*r.maskWidth,n=t*(.74+.26*r.maskCrane);return(i,s,c,a=Mr)=>({p:[r.maskX+e*i,r.maskY+n*s,r.maskZ+t*c],n:[0,0,0],finish:a})}function Si(r,t,e,n,i="vertical"){let s=Array.from({length:t},(f,u)=>{let o=i2*u/t;return i==="face"?o-.62*Math.sin(o):o}),c=Array.from({length:e+1},(f,u)=>{let o=n(u/e);if(u>0&&u<e)return s.map(o);let d=o(0);return d.n[1]=u===0?-1:1,Array(t).fill(d)});function a(f,u){let o=c[f]?.[u];if(!o)throw new RangeError("Spillway vertex outside the sampled rings");return o}for(let f=1;f<e;f++)for(let u=0;u<t;u++){let o=a(f,u),d=a(f,(u+t-1)%t).p,p=a(f,(u+1)%t).p,m=a(f-1,u).p,y=a(f+1,u).p,g=p[0]-d[0],x=p[1]-d[1],_=p[2]-d[2],v=y[0]-m[0],b=y[1]-m[1],M=y[2]-m[2],T=x*M-_*b,S=_*v-g*M,w=g*b-x*v,A=Math.sqrt(T*T+S*S+w*w);o.n[0]=T/A,o.n[1]=S/A,o.n[2]=w/A}if(i==="shaft")for(let f of[0,e]){let u=a(f,0),o=f?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=a(o,p);d[0]+=u.p[0]-m[0],d[1]+=u.p[1]-m[1],d[2]+=u.p[2]-m[2]}u.n=Wn(d)}function l(f,u){return(f.p[0]-u.p[0])**2+(f.p[1]-u.p[1])**2+(f.p[2]-u.p[2])**2}function h(f,u,o){let d=f.finish===u.finish&&f.finish===o.finish?f.finish:[f.finish,u.finish,o.finish];r(f.p,u.p,o.p,5.125,d,f.n,u.n,o.n)}for(let f=0;f<e;f++)for(let u=0;u<t;u++){let o=(u+1)%t,d=a(f,u),p=a(f,o),m=a(f+1,o),y=a(f+1,u);f===0?h(p,m,y):f===e-1?h(d,p,y):l(d,m)<l(p,y)?(h(d,p,m),h(d,m,y)):(h(d,p,y),h(p,m,y))}}var r2=225,bl=232,s2=233,{sin:Sn,cos:Dn,PI:js}=Math,o2=.442;function bu(r,t,e,n,i,s,c,a){Si(r,a?10:18,a?14:28,l=>{let h=e(l),f=Wn(D(e(l+.002),e(l-.002),-1)),u=Wn(ci(f,n)),o=ci(u,f),d=i(l)*Sn(js*l)**.24,p=c===bl?.743+.119*Dn(6.3*l):.21+.29*Dn(5*l),m=.73*p+.176*Sn(11*l),y=c===bl?.62*te(0,.24,l)*(1-te(.57,.88,l)):0;return g=>{let x=Mi(Sn(g),.79),_=Mi(Dn(g),.79),v=at((_-p)/.193)*at((l-.49)/.43)+y*at((_+m)/.183),[b,M,T]=D(D(h,u,s*d*x*(1-.23*v)),o,d*_);return t(b,M,T,c+.36*v+.089*(1-te(0,.21,l)))}},"shaft")}function _u(r,t,e,n,i){let s=r.maskCheeks-.45,c=1.946+.16*s,a=kt([n*1.16,1.19,.52],[n*(c+.32),1.44,.884],[n*(c+.29),1.049,-.91],[n*1.49,1.29,-1.82]);if(bu(t,e,a,Ct,f=>.147+.221*at((f-.109)/.197)+.106*at((f-.82)/.147)+.058*s,1.084,Mr,i),!r.maskJaw)return;let l=r.maskJaw;if(Si(t,i?20:40,i?18:34,f=>{let u=1.365*f-2.19*l*(1-f),o=at((f-.19)/.215),d=1.731-.086*o+.213*at((f-.61)/.341),p=Sn(js*f)**.32,m=(.302+.193*o+.038*Dn(f*6)+.066*at((f-.82)/.112)+.059*s)*p,y=p*(1.215+.946*o+.064*f);return g=>{let x=Mi(Sn(g),.79),_=Mi(Dn(g),.69),v=at((f-.61)/.24)*at((_-.47*f+.17)/.46),b=at((f-.244)/.132)*at((_-.742)/.183),M=at((_+.45-.461*f)/.139)*at((f-.63)/.249),T=at((f-.782-.073*_)/.044),S=at((f-.227)/.041)*at((_-.606)/.081)*te(.21,.63,n*x),w=-.641+y*_+.191*o-.332*f;return e(n*(d-.363*o*_)+m*x*(1-.38*v-.227*b+.183*M-.114*T-.313*S),u+l*(.21*o*_+.111*o*n*x+.109*o*_*_),w,Mr+.323*v+.26*b+.201*T+.311*S+.231*(1-te(0,.21,f)))}}),!r.maskTusks)return;let h=Math.min(1,1.19*l)*r.maskTusks;for(let f=0;f<3;++f){let u=f===0,o=1.046-.346*f,d=1.367+f*.061,p=.264-l*(1.524-.036*f),m=.218+h*(u?1.096+.057*r.maskOdd*n:.813-.069*f);Si(t,i?10:16,i?8:14,y=>{let g=Sn(y*js)**(u?.503:.226),x=(u?.243*(1-.711*y):.132)*g,_=h*y*(u?.056+.342*y:.178),v=h*y*(1-.96*y)*(u?.52:.134);return b=>{let M=Mi(Sn(b),.73),T=Mi(Dn(b),.764),S=at((M+.083*T)/.26)*(u?.24:1);return e(n*(d-_)+x*M,p+m*y-.071*S*y*g,o+1.227*x*T*(1-.18*S)+v,s2+Math.min(.477,.431*(1-te(.136,.568,y))+.109*S))}})}}function vu(r,t,e,n,i){let s=Math.round(r.maskRibs);for(let c=0;c<s;++c){let a=.085*r.maskOdd*n*Dn(1.8*c),l=r.maskRibSpan*(1.91+1.01*c+a),h=kt([n*1.47,.41-.279*c,-1.36],[n*(2.61+l),.221-.142*c,.36+.61*c],[n*(2.34+.63*l),-2.73-.79*c+a,2.738+.76*c],[n*(1.24+.53*c),-3.06-.91*c,.86+.21*c]);bu(t,e,h,[0,0,1],f=>(.172+.29*(1-f)**5+.085*at((f-.23)/.116)+.059*at((f-.391)/.058)-.032*at((f-.46)/.053)-.081*f**4)/(1+.086*c),1.32,bl,i)}}function a2(r,t,e,n){let i=(2*n+1)/e-1,s=Math.abs(i),c=r.maskOdd*Sn(n*8.17+.52),a=r.maskOdd*Dn(n*3.713-.32),l=at((s-o2)/.084),h=at(s/.228),f=te(.51,.76,s),u=at((s-.62)/.114),o=i*1.172,d=.182+.019*s*s,p=(.114*c-.131*a)/(1+.52*r.maskOdd**2),m=r.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*u-.082*f),y=Math.min(.32,(1.383+.142*h-.114*l)/e),g=1.402*Sn(o),x=1.199-1.569*(1-Dn(o))-.466*s**6;return _=>{let v=Sn(js*_)**(.211+.26*l+.056*f),b=at((_-.63)/.156),M=y*v*(1.013+.113*b-(.616*l+.125*f)*(1-_)),T=(.181+.048*f-.076*h*(1-_)**2)*v,S=.5-.5*Dn(js*_),w=S+(_-S)*(.31+.69*l),A=d-m+(m+.332)*w,C=y*(1-_)*(.481*c+.191*i+(.31*c+.096*a)*_),E=o+(1-_)*.157*c,R=r.maskBite*(1-_)*(.132+.081*c+.025*a+.112*h+.404*l*(_-.223));return P=>{let I=Mi(Sn(P),.685),L=Mi(Dn(P),.788),F=at((I+.113*a)/.279)*f,N=at((I+.618*a)/.296)*Math.max(0,c),k=at((I-.279+.046*a)/.151)*(1-l),O=at((I+.51*a+.122*Sn(_*16))/.122)*at((_-.123)/.22),U=C+M*I*(1+.074*a*I-.112*N*at(_/.22)),H=T*L*(1-.113*k-.069*O)+R,z=.423*Math.abs(I)**6+.127*k*v+.39*O+.511*te(.417,.811,_);return t(g+U*Dn(E)+H*Sn(E),A+v*(.058*c*I+(.098*F+.115*N)*at(_/.168)),x-U*Sn(E)+H*Dn(E),r2+Math.min(.477,z))}}}function Mu(r,t,e,n){let i=Math.round(r.maskFangs);for(let s=0;s<i;s++)Si(t,n?12:24,n?10:16,a2(r,e,i,s))}var g6=new Array(16).fill(0);function Su(r,t,e){let n=r.maskRegalia;if(!n)return;let i=r.maskScale,s=i*(.74+.26*r.maskCrane);function c(u,o,d){return[r.maskX+u*i*r.maskWidth,r.maskY+s*(o+Math.max(0,o-2.67)*(r.maskCrane-1)*.68),r.maskZ+d*i]}function a(u,o,d,p,m=.18,y=0){let g=0,x=0,_=0,v=u.at(-1);if(!v)return;for(let w of u)g+=w[0],x+=w[1],_+=v[0]*w[1]-v[1]*w[0],v=w;g/=u.length,x/=u.length,_<0&&u.reverse();let b=u.map(([w,A])=>{let C=o-y*(w-g);return{back:c(w,A,C-d),bevel:c(w,A,C-Math.min(.11,d*.56)),face:c(w+(g-w)*m,A+(x-A)*m,C+y*(w-g)*m)}});function M(w,A,C){let E=A[0]-w[0],R=A[1]-w[1],P=A[2]-w[2],I=C[0]-w[0],L=C[1]-w[1],F=C[2]-w[2],N=R*F-P*L,k=P*I-E*F,O=E*L-R*I,U=Math.hypot(N,k,O),H=[N/U,k/U,O/U];t(w,A,C,5.125,p,H,H,H)}let T=b[0],S=b.at(-1);if(!(!S||!T))for(let w of b)M(S.back,w.back,w.bevel),M(S.back,w.bevel,S.bevel),M(S.bevel,w.bevel,w.face),M(S.bevel,w.face,S.face),S!==T&&w!==T&&(M(T.face,S.face,w.face),M(T.back,w.back,S.back)),S=w}function l(u,o,d,p,m,y=e?10:18){let g=[];for(let x=0;x<y;++x){let _=x*2*Math.PI/y;g.push([u+Math.sin(_)*p,o+Math.cos(_)*p])}a(g,d,.22,m,.15)}for(let u=-5;u<=5;u++){let p=function(y,g){return[y*Math.sin(o+g),1.99+y*Math.cos(o+g)]};var h=p;let o=(.18+.051*n)*u,d=2.65+.76*n-.057*Math.abs(u)-.18*Math.abs(u%2),m=.084+.025*n;a([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),a([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(u)%2?228:229,.26)}for(let u of[-1,1]){let o=function(m,y,g,x,_=.24,v=.17){a(m.map(([b,M])=>[b*u,M]),y,g,x,v,_*u)};var f=o;let d=-.13-2.34*r.maskJaw;o([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let y=1.67+.4*m;o([[y,d],[y+.365,d],[y+.4,1.55],[y,1.51]],1.11-.13*m,1.08,227),o([[y+.116,d+.33],[y+.254,d+.33],[y+.266,1.47],[y+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}o([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),o([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),o([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*u*r.maskOdd;o([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),o([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),o([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),o([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),o([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),o([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(u*2.53,1.87,1.33,.72,227),l(u*2.53,1.87,1.47,.53,228),l(u*2.53,1.87,1.58,.4,229,8),l(u*2.53,1.87,1.7,.26,230,4),o([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),o([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}a([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),a([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),a([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var c2=222,l2=226,Sr=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function h2(r){let t=r*(Sr.length-1),e=Math.min(Math.floor(t),Sr.length-2),n=t-e,i=Sr[Math.max(0,e-1)],s=Sr[e],c=Sr[e+1],a=Sr[Math.min(e+2,Sr.length-1)];if(!i||!s||!c||!a)throw new RangeError("Height outside the skull profile");let l=h=>{let f=c[h]-s[h],u=(c[h]-i[h])*.5,o=(a[h]-s[h])*.5;return s[h]+n*(u+n*(3*f-2*u-o+n*(u+o-2*f)))};return[l(0),l(1),l(2),l(3)]}function wu(r,t,e=!1){if(!r.maskScale)return;let n=r.maskOdd,i=r.maskCheeks-.45,s=r.maskRegalia>0?1:0,c=Math.round(r.maskFangs),a=xl(r);function l(u){let o=S0(r,u);return{x:.996+.05*n*u,y:2.04+.178*n*u,rx:.743*o,ry:.668*o}}let h=l(-1),f=l(1);Si(t,e?94:176,e?54:99,u=>{let[o,d,p,m]=h2(u),y=.5*(p+m),g=d+.24*i*at((o-1.24)/.42)*te(0,.9,o),x=n*.056*te(2.67,3.88,o),_=o+Math.max(0,o-2.67)*(r.maskCrane-1)*.68,v=te(0,.126,u)*(1-te(.814,1,u));return b=>{let M=Math.cos(b),T=Math.sin(b)*g,S=Math.abs(T),w=_+T*x,A=y+(p-y)*M;if(!u||u===1)return a(T,w,A);let C=T,E=0;if(S>1.09&&A<.08&&o<3.72){let gt=te(1.09,1.62,S)*(1-te(-.49,.08,A)),ae=Math.hypot((A+.919+.219*(o-2.22))/1.118,(o-2.087+.106*A)/.89),ne=1-te(.436,1.136,ae),ie=at((ae-1.136)/.174)*te(1.49,2.07,o),de=Math.hypot((A+2.093+.27*(o-1.45))/.167,(o-1.45)/.205),ce=1-te(.237,1.148,de),sn=at((de-1.189)/.416),tn=at((o-1.057)/.288)*at((A+2.242)/.267);C+=Math.sign(T)*gt*(.103*ie-.36*ne+.086*sn-.196*ce+.189*tn),w-=gt*.165*tn,E=gt*Math.max(.23*ne,.509*ce)}if(M<=0)return a(C,w,A,Mr+E);let R=T<0?h:f,P=(S-R.x)/R.rx,I=(o-R.y-.096*(S-R.x))/R.ry,L=P-.094*I+.106*I*I,F=(Math.abs(L)**2.42+Math.abs(I+.092*P*P)**2.5)**.406,N=(1-te(.58,1.01,F))*(1+.22*at(F/.56)),k=at((F-1.098)/.171),O=at((S-1.766)/.261)*at((o-1.902)/.733),U=at((o-R.y-R.ry-.21*(S-R.x))/.216)*at((S-.86)/.77),H=at((S-.62)/.089)*at((o-R.y-R.ry+.06)/.21),z=(o-1.14)/.55,q=S/Math.max(.15,.331-.157*z),W=.545*at(S/.082)*(1-te(-.69,-.21,z)),$=(q**2.45+Math.abs(z-W)**2.71)**.395,ft=1-te(.59,1.015,$),yt=at(S/.305)*at((o-1.57)/.604),Vt=at(S/.183)*at((o-1.7)/.226),me=at((o-1.22-.21*(S-1.35))/.295)*at((S-1.57)/.57),je=at((S-.878)/.088)*at((o-R.y+R.ry+.267)/.091),Le=at((S-1.057+.23*(o-.93))/.3)*at((o-.82)/.33),Ue=at((S-.68-.09*Math.sin(5.1*o))/.19)*at((o-.65)/.406),De=at((S-.475)/.46)*at((o-3.49)/.641),Be=at((S-.184-.32*(o-2.62))/.105)*at((o-2.84)/.453),ge=at((S-1.84+.416*(o-2.77))/.206)*at((o-3.14)/.74),xt=at((o-.27)/.329)*(1-te(1.14,1.36,S)),Nt=.138*Be+.192*ge+.164*H+.214*Le+.221*je,oe=te(.095,.63,M)*v,B=Math.min(.56,.224*S*S)*(1-te(2.52,3.58,o)),G=c?Math.cos(Math.PI*(c%2+c*.853*Math.asin(Math.min(1,S/1.402)))):0,Y=at(S/.064)*at((o-1.065)/.246),X=Math.max(N,ft-.612*Y),tt=.864*O+.171*k+.276*U-1.286*N,Q=.386*yt+.205*Vt+.414*Y+.113*at(($-1.07)/.164)-1.116*ft,rt=(.423+.25*i)*me+.135*Ue-.044*xt*G,dt=A+oe*(B+tt+.12*De+Q+rt-Nt);w+=oe*xt*.028*G,s&&(dt=Math.min(dt,1.34-.19*S));let mt=.344*Math.sign(T)*oe*N*te(.719,1.674,S),Gt=oe*Math.min(1,Math.max(X,1.42*Nt,.276*xt*G));return a(C-mt,w,dt,Mr+Math.max(E,Gt))}},"face");for(let u of[-1,1]){if(_u(r,t,a,u,e),vu(r,t,a,u,e),r.maskPop<=.015)continue;let o=u<0?h:f,d=.93*o.rx*Math.min(1,r.maskPop*1.68),p=(.968-.52*s)*d,m=(.9-.24*s)*d,y=o.x*u,g=.44+.568*r.maskPop,x=u*r.maskLook*.364,_=-.18-.059*n*u,v=u*s*.2*d;Si(t,e?24:40,e?14:28,S=>{let w=Math.PI*(S-.5),A=Math.sin(w),C=Math.cos(w);return E=>{let R=Math.sin(E)*C,P=Math.cos(E)*C,I=Math.hypot(R-x,A-_),L=(P>0?2*(1-te(.094,.587,I)):0)-.38*(1-te(0,.42,P)),F=P<0?Math.max(m,g+.48):m;return a(y+d*R,o.y+p*A+v*R,g+F*P,c2+L)}},"face");let b=x-.105,M=_+.138,T=g+m*Math.sqrt(1-b*b-M*M);Si(t,e?8:12,e?5:8,S=>w=>a(y+d*(b+.073*Math.sin(S*Math.PI)*Math.sin(w)),o.y+p*(M-.08*Math.cos(S*Math.PI))+v*b,T+m*.037*Math.sin(S*Math.PI)*Math.cos(w),l2))}Su(r,t,e),Mu(r,t,a,e)}var Sa=j/4,Xt=28,ps=24,_l=[-1,1];function Tu(r,t){let e=t?ps:3*ps;vt(r,[0,0,0],[[-.46,1.331,Xt],[-.46,1.387,Xt],[.46,1.387,Xt],[.46,1.331,Xt],[-.46,1.331,Xt]],e,Sa),vt(r,[0,0,0],[[-1.04,0,ht],[-1.04,.15,Xt],[-.57,.15,ht],[-.57,.391,Xt],[-.53,.425,Xt],[-.314,.425,ht],[-.27,.22,Xt],[.27,.22,ht],[.314,.425,Xt],[.53,.425,Xt],[.57,.391,ht],[.57,.15,Xt],[1.05,.15,Xt],[1.05,0,Xt]],t?16:32,Sa);for(let n of _l){let i=n*.439;vt(r,[0,0,i],[[-.052,1.306,ht],[-.052,1.64,Xt],[-.026,1.665,Xt],[.037,1.665,ht],[.069,1.637,Xt],[.069,1.585,ht],[.046,1.569,Xt],[.046,1.388,ht],[.077,1.371,Xt],[.077,1.313,ht],[.045,1.286,Xt],[-.052,1.306,Xt]],e,n*Sa),vt(r,[0,0,i],[[-.052,.646,Xt],[-.052,.711,ht],[.058,.711,Xt],[.077,.689,ht],[.077,.646,Xt],[-.052,.646,Xt]],e,n*Sa);for(let s=0;s<ps;s++){let c=s*j/ps;if(V(r,ue(c,1.483,n*.493),.105,.071,.013,Xt,c),V(r,ue(c,1.483,n*.517),.046,.046,.013,ht,c+j/8),!(s%2)){V(r,ue(c,.858,i),.061,.489,.053,Xt,c),V(r,ue(c,.837,i+.056*n),.019,.461,.009,ht,c);for(let a of _l){let l=ue(c+a*.181,1.323,i),h=ue(c+a*.061,.865,i);Mt(r,h,l,.038,Xt,5),V(r,h,.043,.043,.049,Xt,c)}if(V(r,ue(c,.39,i),.083,.088,.093,Xt,c),V(r,ue(c,.383,n*.556),.037,.037,.02,lt,c+j/8),!t)for(let a of[.678,1.34])V(r,ue(c,a,n*.517),.028,.028,.016,lt,c+j/8)}}}for(let n=0;n<ps;n++){let i=n*j/ps,s=(c,a,l)=>ue(i+a,c,.401*l);Se(r,s(1.346,-.08,1),s(1.62,-.042,1),s(1.62,-.042,-1),s(1.346,-.08,-1),Xt),Se(r,s(1.62,-.042,1),s(1.773,.034,1),s(1.773,.034,-1),s(1.62,-.042,-1),Xt);for(let c of _l)V(r,s(1.66,-.019,c),.041,.132,.018,Xt,i+.71);V(r,ue(i+.034,1.754,0),.043,.015,.414,ht,i+.54)}}var Au=26,wa=27,wr=28,vl=29,Eu=30,Ta=24,ms=j/4;function u2(r,t,e,n){let i=(s,c,a)=>[s*Math.sin(t)+c*Math.cos(t),s*Math.cos(t)-c*Math.sin(t),e+a];for(let s of[-1,1]){let c=.059*s;Se(r,i(.3,-.078*s,c),i(.3,.078*s,c),i(1.419,.05*s,c),i(1.419,-.05*s,c),wa),Se(r,i(.3,.078*s,c),i(.3,.078*s,-c),i(1.419,.05*s,-c),i(1.419,.05*s,c),wa)}V(r,i(.398,0,0),.087,.073,.072,ht,t),V(r,i(.86,0,0),.078,.066,.063,wr,t),V(r,i(.86,0,n*.064),.034,.034,.011,lt,t+j/8),V(r,i(1.331,0,0),.068,.056,.065,ht,t),Mt(r,i(.866,.054,0),ue(t+j/12,1.39,e),.017,lt,5)}function f2(r,t,e){let n=t*.43,i=e?24:72;vt(r,[0,0,n],[[-.052,1.35,lt],[-.08,1.375,wa],[-.08,1.523,lt],[-.065,1.55,wr],[.065,1.55,lt],[.08,1.523,wa],[.08,1.375,lt],[.052,1.35,Wt],[-.052,1.35,Wt]],i,ms),vt(r,[0,0,n],[[-.035,.823,lt],[-.035,.897,ht],[.035,.897,lt],[.035,.823,ht],[-.035,.823,ht]],i,ms);for(let s=0;s<Ta;s++){let c=j*s/Ta;s%2===0&&u2(r,c,n,t),V(r,ue(c,1.45,t*.517),.036,.091,.013,ht,c),e||vt(r,ue(c,1.45,t*.529),[[0,.041,an],[.018,.041,lt],[.026,.033,lt],[.026,0,lt]],6,t*ms)}}function d2(r){for(let t=0;t<Ta;t++){let e=j*t/Ta;V(r,ue(e,1.52,0),.04,.136,.402,Au,e),V(r,ue(e+.018,1.702,0),.036,.082,.395,Au,e+.44),V(r,ue(e+.034,1.753,0),.044,.021,.408,ht,e+.44);for(let n of[-1,1])V(r,ue(e+.013,1.649,n*.387),.054,.112,.018,wr,e+.31)}}function p2(r,t,e,n){let i=.81*t;for(let s of[-1,1]){let c=s*.73;vt(r,[c,0,i],[[e,.274,Hn],[-1.225,.247,Hn],[-1.225,0,Hn]],8),vt(r,[c,0,i],[[n-.09,.277,we],[n+.055,.268,ht],[n+.079,.272,we],[-1.236,.253,we],[-1.124,.256,ht],[-1.115,.285,we],[-1.041,.283,we],[-1.013,.25,we],[-1.013,0,we]],8);let a=-.602*s;V(r,[c/2,-.52,i],.109,.678,.109,Wt,a),V(r,[c*.914,-.95,i],.127,.066,.124,wr,a),V(r,[c*.39,-.405,i],.115,.055,.116,ht,a),V(r,[c*.71,-.742,i],.106,.089,.131,ht);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])vt(r,[c*l,h,i+t*.111],[[0,.047,an],[.037,.047,lt],[.037,0,lt]],6,t*ms)}V(r,[0,-.742,i],.69,.078,.118,Wt),V(r,[0,-.81,i],.698,.013,.125,wr),V(r,[0,-.205,i],.36,.064,.161,wr),vt(r,[0,0,i],[[-.14,0,an],[-.14,.283,ht],[.14,.283,lt],[.14,.218,dn],[.14,0,an]],16,ms)}function m2(r){vt(r,$r,[[-1.08,0,lt],[-1.08,.165,an],[-.59,.165,lt],[-.57,.36,ht],[-.38,.36,Wt],[-.31,.22,Wt],[.31,.22,Wt],[.38,.36,ht],[.57,.36,lt],[.59,.165,an],[1.01,.165,ht],[1.019,.35,lt],[1.079,.36,lt],[1.09,.326,wr],[1.09,.178,lt],[1.146,.143,vl],[1.182,.09,vl],[1.194,0,vl]],32,ms);for(let t=0;t<16;t++){let e=j*t/16;V(r,ue(e,.38,1.052),.037,.051,.033,ht,e);let n=t%4===0?.322:.266,i=ue(e,.17,1.128),s=ue(e,n,1.097);r(ue(e-.154,.174,1.089),i,s,lt),r(i,ue(e+.154,.174,1.089),s,ht)}}function g2(r,t,e){let n=Math.ceil(t*(e?.8:2.4));for(let i=0;i<n;i++){let s=.011+.016*(i*.618%1),c=[i,s*1.6,0],a=[i,-s*1.6,0],l=[i+s,0,0],h=[[i,0,-s],[i-s,0,0],[i,0,s],l],f=l;for(let u of h)r(f,u,c,Eu),r(u,f,a,Eu),f=u}}function Pu(r,t,e){let n=t.tideWheel,i=Ls(t),s=lr(r,i,Is(t),n),c=$n(r,5.25);if(t.oreForge)Tu(c,e);else{let a=(-t.depth-.28-i[1])/n;for(let l of[-1,1])f2(c,l,e),p2(s,l,a,-i[1]/n);d2(c),m2(c)}t.tideSpray>0&&g2($n(r,5.265625),t.tideSpray,e)}function y2(r,t,e){let n=e?24:48;vt(r,$r,[[t,2.06,Hn],[1.43,1.87,Hn],[1.43,0,Hn]],16),vt(r,$r,[[-.15,2.06,we],[.45,2.02,we],[.5,2.08,we],[.63,2.08,ht],[.68,1.98,we],[1.36,1.88,we],[2.48,1.74,we],[2.6,1.51,ht],[2.75,1.5,lt],[2.78,1.43,we],[5.56,1.24,we],[5.74,1.73,ht],[5.96,1.74,lt],[6.02,1.74,we],[6.07,1.09,we],[9.66,.96,ht],[9.94,1.44,dn],[10.06,1.93,ht],[10.23,1.94,lt],[10.28,1.94,we],[10.31,1.28,dn],[10.68,1.26,lt],[10.74,1.26,ht],[10.81,1.15,cr],[12.47,1.15,ht],[12.51,1.34,dn],[12.64,1.37,lt],[12.7,1.72,ht],[12.78,1.73,ht],[12.88,1.43,ht],[13.29,1.23,ht],[13.74,.9,ht],[14.12,.42,lt],[14.19,.51,lt],[14.27,.51,dn],[14.31,.3,cr],[14.8,.3,lt],[14.91,.44,ht],[15.16,.14,lt],[16.27,0,lt]],n),V(r,[0,1.709,1.88],.51,.73,.12,dn);for(let i of[-1,1])V(r,[.218*i,1.72,2.006],.21,.643,.029,Wt),V(r,[.45*i,1.72,2.013],.018,.67,.021,lt),V(r,[.23*i,1.822,2.041],.19,.026,.009,ht),Mt(r,[i*.608,.48,1.86],[i*.608,.986,2.506],.061,ht);vt(r,[0,2.094,2.034],[[0,.218,lt],[.039,.216,lt],[.047,.163,cr],[.053,0,cr]],16,j/4),V(r,[0,1.013,2.219],.723,.055,.418,Wt),V(r,[0,1.01,2.642],.73,.058,.027,ht);for(let i=0;i<12;i++){let s=j*i/12,c=j*(i+1)/12;V(r,Ot(s,1.16,11.62),.062,.88,.073,dn,0,s),Mt(r,Ot(s,1.225,10.79),Ot(s,1.225,12.5),.032,lt);for(let a of[10.82,11.65])Mt(r,Ot(s,1.21,a),Ot(c,1.21,a+.82),.016,an,4),Mt(r,Ot(c,1.21,a),Ot(s,1.21,a+.82),.016,an,4);Mt(r,Ot(s,1.47,12.85),Ot(s,1.25,13.31),.035,lt),Mt(r,Ot(s,1.25,13.31),Ot(s,.92,13.76),.033,lt),Mt(r,Ot(s,.92,13.76),Ot(s,.42,14.16),.03,lt),Mt(r,Ot(s,.96,8.96),Ot(s,1.77,10.05),.069,ht),Mt(r,Ot(s,1.84,10.29),Ot(s,1.84,10.97),.037,an);for(let a of[10.6,10.95,11.66])Mt(r,Ot(s,a>11?1.21:1.84,a),Ot(c,a>11?1.21:1.84,a),.027,lt);if(i%2===0)for(let[a,l]of[[1.4,3.99],[1.07,7.97]])V(r,Ot(s,a,l),.197,.51,.081,dn,0,s),V(r,Ot(s,a+.081,l),.134,.43,.008,cr,0,s),V(r,Ot(s,a+.1,l),.143,.023,.017,lt,0,s),V(r,Ot(s,a+.053,l-.5),.237,.05,.11,ht,0,s),V(r,Ot(s,a+.045,l+.501),.219,.04,.095,we,0,s)}for(let i=0;i<22;i++){let s=1.99+i*j/24;if(Mt(r,Ot(s,1.683,6),Ot(s,1.683,6.73),.022,an,4),i<21)for(let c of[6.41,6.725])Mt(r,Ot(s,1.683,c),Ot(s+j/24,1.683,c),.023,lt,4)}for(let i=0;i<28;i++){let s=1.9-.153*i,c=6.05+.153*i;V(r,Ot(s,1.37,c),.154,.081,.424,Wt,0,s),V(r,Ot(s,1.792,c),.144,.054,.018,ht,0,s),Mt(r,Ot(s,1.73,c),Ot(s,1.73,c+.76),.022,an),Mt(r,Ot(s,1.73,c+.76),Ot(s-.153,1.73,c+.913),.037,lt)}Hs(r,[0,15.37,0],.15,lt)}function Cu(r,t,e,n){vt(r,[t,e,n],[[0,.092,dn],[.05,.144,ht],[.091,.11,cr],[.33,.137,lt],[.35,.174,ht],[.376,.171,ht],[.471,.038,lt],[.53,0,lt]],8);for(let i=0;i<4;i++){let s=j*i/4;Mt(r,[t+.113*Math.cos(s),e+.08,n+.113*Math.sin(s)],[t+.141*Math.cos(s),e+.35,n+.141*Math.sin(s)],.013,dn,4)}}function x2(r,t,e,n){let i=Math.max(1,Math.round(e/.23)),s=e/i;for(let l=0;l<i;l++){let h=s*(l+.5),f=.027*Math.sin(l*3.735);if(V(r,[f,.368+.006*Math.sin(1.33*l),h],.931,.047,s*.473,Wt),!n&&s>.12)for(let u of[-.64,.64])V(r,[u,.42,h],.021,.009,.021,an)}let c=Math.max(1,Math.round(e/2.15)),a=e/c;for(let l of[-1,1]){let h=l*.79;V(r,[.64*l,.243,e*.5],.077,.09,.5*e,Wt);for(let f=0;f<=c;f++){let u=f*a;if(vt(r,[h,0,u],[[t,.104,Hn],[.32,.104,Hn],[.32,0,Hn]],8),vt(r,[h,0,u],[[-.14,.114,Wt],[.075,.114,an],[.118,.114,Wt],[.31,.113,ht],[.49,.113,Wt],[1.01,.098,ia],[1.139,.105,Wt],[1.23,.098,ht],[1.245,.124,lt],[1.29,.124,lt],[1.31,0,lt]],10),f%2===0&&Cu(r,h,1.29,u),f===c)break;let o=p=>[h,1.071-.414*a*p*(1-p),u+p*a],d=n?6:12;for(let p=0;p<d;p++)Mt(r,o(p/d),o((p+1)/d),.026,ia)}}}function b2(r,t,e){let n=$n(r,5.9375),i=t?10:18,s=[[-.31,0,Wt],[-.274,.28,Wt],[-.126,.7,ph],[.106,.887,qc],[.159,.921,dn],[.304,.97,lt],[.335,.976,dn],[.386,1,Wt],[.4,1.038,Wt],[.452,1.04,lt],[.455,.921,Wt],[.317,.87,Wt],[.109,.739,Wt],[.109,0,Wt]];function c(l,h,[f,u]){let o=.033+.609*Math.sin(Math.PI*l)**.71+.31*l**4,d=.23*(1-l)**4+.088*l**4;return[h*u*o,f+d,3.52*l-1.84]}for(let l of[-1,1]){for(let[f,u]of s.entries()){let o=s[f+1];if(!o)break;for(let x=0;x<i;x++){let _=x/i,v=(x+1)/i,b=l>0?_:v,M=l>0?v:_;Se(n,c(b,l,u),c(b,l,o),c(M,l,o),c(M,l,u),u[2])}if(f>=9)continue;let d=l>0?1:0,p=c(d,-1,u),m=c(d,1,u),y=c(d,-1,o),g=c(d,1,o);u[1]&&n(p,d?m:g,d?g:m,u[2]),o[1]&&n(p,d?g:y,d?y:g,u[2])}for(let f=2;f<i;f+=2){let u=f/i;Mt(n,c(u,l,[.101,.72,Wt]),c(u,l,[.421,.9,Wt]),.029,ht)}let h=.201*l;Mt(n,[h,.378,-1.19],[h,.378,.8],.028,Wt),Mt(n,[h,.378,-.21],[h,.378,-.043],.034,lt),V(n,[h,.378,1.051],.087,.023,.28,Wt),V(n,[h,.378,1.261],.088,.024,.036,qc),vt(n,[l*.65,.438,-.07],[[0,.035,lt],[.093,.035,lt],[.123,.058,lt],[.134,0,lt]],8)}for(let[l,h]of[[-.95,.462],[-.06,.61],[.91,.552]]){V(n,[0,.312,l],h,.037,.153,Wt);for(let f of[-1,1])V(n,[f*h*.82,.35,l],.023,.006,.023,lt)}let a=(l,h)=>{let[f,,u]=c(l,h,[0,.935,Wt]);return[f,.518,u]};for(let l=0;l<6;l++){let h=.032*l,f=h+.032;Se(n,a(h,-1),a(f,-1),a(f,1),a(h,1),Wt)}V(n,[0,.49,-1.166],.406,.029,.023,ht);for(let l of[-.28,.28])V(n,[l,.548,-1.34],.025,.031,.035,ht),V(n,[l,.586,-1.34],.023,.014,.085,lt);if(e>0){let l=([f,u,o])=>[f*e,.518+u*e,o*e-1.34],h=(f,u,o,d)=>n(l(f),l(u),l(o),d);vt(h,$r,[[0,.16,ht],[.038,.16,lt],[.045,0,lt]],12),Cu(h,0,.037,0)}}function Ru(r,t,e=!1){let n=-r.depth-.28;if(r.signalTower>0&&y2(lr(t,[r.towerX,0,r.towerZ],0,r.signalTower),n/r.signalTower,e),r.tideWheel>0&&Pu(t,r,e),r.skiff>0&&b2(t,e,r.skiffLamp),r.jetty>0){let i=lr(t,[r.jettyX,0,r.jettyZ],r.jettyYaw*j/360,1);if(x2(i,n,r.jetty,e),r.skiff>0){let[s,c]=w0(r),a=$n(t,5.28125),l=h=>[(1-h)*(.79-s)/r.skiff-.28*h,(1-h)*1.07/r.skiff+.555*h-.69*h*(1-h),(h-1)*c/r.skiff-1.34*h];for(let h=0;h<8;h++)Mt(a,l(h/8),l((h+1)/8),.021/r.skiff,ia)}}}var Gi=240,wi=241,ln=242,Iu=243,Ml=244,Sl=245,Aa=246,{sin:Yn,cos:ei,PI:Js}=Math,gs=Js*2;function Lu(r,t,e){let n=r.palaceHeight;if(!n)return;let{block:i,face:s}=yn(t),c=r.palaceBulb,a=-.72,l=-3.84,h=r.palaceSpan/2,f=Math.round(r.palaceBays);function u(M,T,S,w){let A=gs/S,C=(R,P)=>Array.from({length:S},(I,L)=>[M+P*Yn((L-.5)*A),R,T+P*ei((L-.5)*A)]),E=[];for(let[R,P,I]of w){let L=C(R,P);if(I!==void 0)for(let F=0;F<S;F++){let N=(F+1)%S,k=E[F],O=E[N],U=L[N],H=L[F];if(!k||!O||!U||!H)throw new Error("A palace finish needs two complete rings");P===0?t(k,O,H,5.125,I):s(k,O,U,H,I)}E=L}}function o(M,T,S,w,A,C){let E=(P,I,L)=>[M+A*P*ei(w)+L*Yn(w),T+C*I,S-A*P*Yn(w)+L*ei(w)];function R(P,I,L,F){let N=E(-P,.71,L),k=E(P,.71,L);s(E(-P,I,L),E(P,I,L),k,N,F),t(N,k,E(0,.71+P*.56,L),5.125,F)}R(.5,0,.008,Sl),R(.39,.07,.015,ln),R(.314,.11,.021,Ml),e||(s(E(-.04,.1,.025),E(.04,.1,.025),E(.04,.9,.025),E(-.04,.9,.025),Sl),s(E(-.315,.59,.025),E(.315,.59,.025),E(.315,.63,.025),E(-.315,.63,.025),Sl))}function d(M,T,S,w,A,C){for(let E=0;E<S;E++){let R=E*gs/S,P=w*ei(Js/S);o(M+Yn(R)*P,A,T+ei(R)*P,R,1.36*w*Yn(Js/S),C)}}function p(M,T,S,w,A,C){let E=[[S-.18*w,.91*w],[S-.045*w,1.02*w,wi],[S,1.025*w,ln],[S+.05*w,.9*w,Iu]],R=e?7:14;for(let I=1;I<=R;I++){let L=I/R,F=.87*(1-L)**1.5+.039+c*.41*Yn(Js*L**.82)**2;E.push([S+.05*w+L*A,F*w,Iu])}let P=S+.05*w+A;E.push([P+w*.045,w*.081,ln],[P+w*.13,w*.085,Aa],[P+w*.19,w*.032,ln],[P+w*.58,0,ln]),u(M,T,C,E)}function m(M,T,S,w,A,C,E,R=-3.5){let P=w-1.64*S,I=[[R,S],[P-.37*S,S,Gi],[P-.19*S,1.14*S,wi],[P-.12*S,1.14*S,ln],[P,1.08*S,Gi],[P+.08*S,.91*S,wi],[w-.34*S,.91*S,Gi],[w-.29*S,S,ln],[w-.15*S,1.08*S,Gi]];if(u(M,T,C,I),d(M,T,C,.91*S,P+.134*S,1.09*S),E){for(let L=0;L<C;L++){let F=N=>[M+1.07*S*Yn(N),.316,T+1.07*S*ei(N)];t([M,.316,T],F((L-.5)*gs/C),F((L+.5)*gs/C),4,.74)}u(M,T,C,[[-.24,1.08*S],[.33,1.08*S,wi],[.43,S,ln]]),P>2.4&&(d(M,T,C,S,.96,Math.min(P-1.72,2.26)),u(M,T,C,[[.51,S*1.008],[.655,S*1.022,Gi],[.71,S*1.022,ln],[.813,S,wi]]))}p(M,T,w,1.22*S,A,C)}function y(M,T,S,w,A,C,E){let R=e?12:24,P=(N,k,O)=>S?[M-S*O,k,T+S*N]:[M+N,k,T+O],I=A+C+.39,L=(N,k,O)=>{let U=Js*N/R,H=Yn(U);return P(-ei(U)*(w*.5+k),A+(C+k)*H*(.72+.28*H**7),O)};for(let N=0;N<R;N++){s(L(N,0,-E),L(N+1,0,-E),L(N+1,0,E),L(N,0,E),wi);for(let k of[-E,E]){let O=k>0?N:N+1,U=k>0?N+1:N,H=L(O,0,k),z=L(U,0,k),q=$=>[$[0],I,$[2]];s(H,z,q(z),q(H),Gi);let W=k*1.034;s(L(O,-.013,W),L(U,-.013,W),L(U,.175,W),L(O,.175,W),N%3===1?ln:wi),s(L(O,.174,W),L(U,.174,W),L(U,.224,W),L(O,.224,W),ln)}}let F=(N,k,O,U)=>i(M,N,T,S?O:w+.08,k,S?w+.08:O,U);F(I+.045,.1,2.22*E,ln),F(I+.184,.18,2.16*E,wi)}let g=7.1+2.6*n,x=Math.min(.79,.287*(g-6.52)),_=g-x*1.29,v=l+.19;function b(M,T,S,w){let A=(E,R)=>{let P=ei(E)*(S+R*w),I=Yn(E)*(S+R*w),L=P*ei(M);return[a+L*ei(T)+I*Yn(T),_+I*ei(T)-L*Yn(T),v+P*Yn(M)]},C=e?18:40;for(let E=0;E<C;E++){let R=gs*E/C,P=gs*(E+1)/C;s(A(R,-1),A(R,1),A(P,1),A(P,-1),Aa)}}i(a,g-.1*x,v,.084,.52*x,.081,ln),b(0,0,x,.055),b(1.12,.54,x*.82,.043),b(-1.15,-.54,x*.66,.032),u(a,v,10,[[_-x,.025],[_-x*.24,.029,ln],[_-x*.19,x*.176,Aa],[_,x*.257,Ml],[_+x*.19,x*.176,Ml],[_+x*.24,.029,Aa],[_+x,.025,ln]]),y(a,l-1.08,0,h*2+.44,6.58,g-6.58,1.64);for(let M of[-1,1]){let T=a+M*(h+.86);m(T,l,1.18,g+1.46,3.4*n,12,!0);let S=a+M*(h+4.04);m(S,l-2.4,1.44,7.42+1.48*n,2.67*n,12,!1),i((T+S)/2,5.82,l-1.67,3.6,4.56,2.5,Gi),p((T+S)/2,l-1.42,8.12,.86,1.51*n,10);for(let w=0;w<f;w++){let A=l+3*w,C=A+3,E=4.2+.6*n;if(w+1===f)m(T,C,.79,E+.56,1.83*n,10,!0);else{i(T,(E-3.5)/2,C,.67,E+3.5,.66,Gi,!0);for(let R of[.28,2.59,E-.11])i(T,R,C,.86,.18,.85,wi);p(T,C,E,.56,1.33*n,8)}y(T,A+1.5,M,3,2.56,E-3.21,.32)}}m(a,l-1.08,1.55,g+3.48,3.89*n,16,!1,g+.25);for(let M of[-1,1])m(a+M*1.78,l-2.03,.47,g+2.08,1.9*n,8,!1,g+.28)}var Qs=(r,t,e,n,i,s,c=!1)=>({group:r,glass:t,chrome:e,paper:n,bar:i,ink:s,stripes:c}),Ks=Qs.bind(null,"Early desktops"),Ae=Qs.bind(null,"Windows"),Wi=Qs.bind(null,"Macintosh"),ys=(r,t,e,n,i)=>Qs("Workstations",r,t,e,n,i),Fn="#000",ee="#fff",Ea="#000080",$s=192/255*100,xs=[220,240,0,0,100,100,0,0],Du=[210,215,0,0,100,100,0,0],Fu="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",_2="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",Nu="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",ku={"Amiga Workbench":Ks([210,33,100,0,100,100,0,0],"workbench",33,ee,"#0055aa",!0),"Atari ST":Ks([150,140,0,0,100,100,0,0],"gem",100,ee,Fn,!0),"GEOS 64":Ks([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",Fn,!0),"PC/GEOS":Ks([185,187,7,0,100,100,0,0],"motif",78,"#00676b",ee,!0),"Windows 1.0":Ae([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",ee),"Windows 2.0":Ae([227,240,0,0,100,100,0,0],"win2",100,Fn,ee),"Windows 3.0":Ae(xs,"win3",76,"#000080",ee),"Windows 3.1":Ae(xs,"win3",$s,Ea,ee),"Windows 3.11":Ae(xs,"win3",$s,Ea,ee),"Windows 3.11 Rainy Day":Ae([204,215,24,0,100,100,0,0],"win3",75,"#40566d",ee),"Windows 3.11 Hot Dog":Ae([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":Ae([180,189,31,0,100,100,0,0],"win3",76,"#005b61",ee),"Windows NT 3.51":Ae([182,186,11,0,100,100,0,0],"win3",76,"#004f58",ee),"Windows 95":Ae(xs,"classic",$s,Ea,ee),"Windows NT 4.0":Ae(xs,"classic",$s,Ea,ee),"Windows 98":Ae(xs,"classic",$s,"linear-gradient(90deg,#000080,#1084d0)",ee),"Windows 2000":Ae([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",ee),"Windows Me":Ae([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",ee),"Windows XP":Ae([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",ee),"Windows XP Olive":Ae([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",ee),"Windows Vista":Ae([194,209,36,42,91,81,16,8],"aero",90,Nu+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":Ae([210,207,45,45,95,84,14,7],"aero",92,Nu+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":Ae([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",Fn),"Windows 10":Ae([213,207,0,0,25,100,0,0],"fluent",97,ee,Fn),"Windows 11":Ae([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",ee),"Mac System 1":Wi(Du,"system",100,ee,Fn,!0),"Mac System 6":Wi(Du,"system",100,ee,Fn,!0),"Mac System 7":Wi([226,226,3,0,100,100,0,0],"system",92,"#ddd",Fn,!0),"Mac OS 8":Wi([235,240,0,0,100,100,0,0],"platinum",87,Fu,Fn,!0),"Mac OS 9 Platinum":Wi([234,238,0,0,100,100,0,0],"platinum",87,Fu,Fn,!0),"Mac OS X Aqua":Wi([215,213,12,12,95,98,5,10],"aqua",96,_2,"#121516",!0),"Mac OS X Brushed":Wi([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":Wi([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",ee),"DOS ASCII":Ks([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:ys([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",ee),"Solaris OpenWindows":ys([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",Fn),"Sun NeWS":ys([211,210,0,0,100,100,0,0],"news",96,ee,Fn),"OSF/Motif":ys([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",ee),NeXTSTEP:ys([210,210,0,0,100,100,0,0],"nextstep",67,Fn,ee),"SGI IRIX":ys([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":Qs("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",ee)},v2=Object.keys(ku);var Uu=Object.fromEntries(v2.map(r=>[r,ku[r].glass]));var wl=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],B6=Dt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var Bu=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],H6=Dt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var q6=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...Bu];var Y6=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...wl],Z6=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...wl,"Retro","Medieval","Film"],Ou=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon"];var M2=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],j6=["Stick",...M2];var S2={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...Uu},J6=Object.keys(S2);function w2(r,t,e){return r<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(r+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(r-1.63-.19*(1-t/6.32))<.69/2+.08}function Vu(r,t,e,n){let i=[],s=n&&ir(n),c=n&&!n.riverEnabled&&n.region!=="Power station",a=0,l=0,h=0;for(let f of t){let u=Math.floor(r[f.start+6]),o=u===10?"hemp":u===11?"bamboo":"grass",d=o==="grass"?rr(e,f.x,f.z,o,n,1,void 0,s):rr(e,f.x,f.z,o,n,25,i,s);if(a&&r.copyWithin(h-a,h,d?f.end:f.start),h=f.end,!d){a+=f.end-f.start;continue}f.start-=a,f.end-=a,t[l++]=f;let p=d.x-f.x,m=d.z-f.z,y=d.y-.074,g=y-f.y;f.x+=p,f.z+=m;let x=c&&u===8&&w2(f.x,d.y,f.z);o!=="grass"&&i.push(f);for(let _=f.start;_<f.end;_+=8){let v=r[_+1]-f.y,b=u===8?Math.max(0,1-v*2.4):1;if(u===8&&v<1e-5?(r[_]=f.x+(r[_]+p-f.x)*.32,r[_+1]=d.y-.01,r[_+2]=f.z+(r[_+2]+m-f.z)*.32):(r[_]=r[_]+p*b,r[_+1]=r[_+1]+g,r[_+2]=r[_+2]+m*b),u===10||u===11)r[_+3]=f.x,r[_+4]=y,r[_+5]=f.z;else{x&&(r[_+7]=r[_+7]+8388608);let M=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let T=3;T<=5;T++)r[_+T]=r[_+T]*M}}f.y=y}return a&&r.copyWithin(h-a,h),t.length=l,r.subarray(0,r.length-a)}var Tr=2*Math.PI,zu=[0,1,0],Tl=(r,t)=>Math.sign(r)*Math.abs(r)**t;function T2(r){let t=new Es(1,r).getAttribute("position"),e=[],n=new Uint16Array(t.count),i=new Map;for(let c=0;c<t.count;c++){let a=[t.getX(c),t.getY(c),t.getZ(c)],l=a.join(","),h=i.get(l);h===void 0&&(h=e.push(a)-1,i.set(l,h)),n[c]=h}let s=e.map(([c,a,l])=>{let h=5*c+3*a,f=4*l,u=9*a+8*l+5*c,o=20*c-12*a;return[.04*Math.sin(h-f),.05*Math.sin(u)+.025*Math.cos(o),.05*Math.cos(u)-.025*Math.sin(o),.04*Math.sin(h+f),.04*Math.cos(h+f)]});return{points:e,indices:n,waves:s,shapes:new Map}}function A2(r,t,e,n){let i=1/(Math.abs(r)+Math.abs(t)+Math.abs(e)),s=e>=0?r*i:(1-Math.abs(t)*i)*(r<0?-1:1),c=e>=0?t*i:(1-Math.abs(r)*i)*(t<0?-1:1);return Math.round((1+c)*31.5)<<18|Math.round((1+s)*31.5)<<12|n}var Hu=new Map;function Gu(r,t=!1,e,n=!1){let i=r.space==="Gorge",s=Ou.indexOf(r.region),c=[],a=s===10&&r.flow===0,l=s>=6||s===1||s===3||s===4,h=Math.round(r.terrainSeed),f=736+s*16493+Math.imul(h,2654435761);function u(){return f=Math.imul(f,1664525)+1013904223>>>0,f/4294967296}let o=r.cityBasin>0||r.citySluice>0,d=t||n,p=o&&!r.foliage?1:d?r.foliage?6:4:r.foliage?19:14,m=e??new Float32Array(p*1024*1024),y=0,g=!1,x=ir(r),_=x?.pool,v=o||Li(r),b=B=>Wr(r.opening,r.bankStart,B),M=r.oreForge,T=t?[0,1,2,3]:n?[0,1,2,4]:[1,2,4,7],S=[],w=[],A=[0,0,0];function C(B){if(y+B<=m.length)return;let G=new Float32Array(Math.max(y+B,m.length*2));G.set(m),m=G}function E(B,G,Y,X,tt,et){m[y++]=B[0],m[y++]=B[1],m[y++]=B[2],m[y++]=G,m[y++]=Y,m[y++]=X,m[y++]=tt,m[y++]=et}function R(B,G,Y,X,tt,et,Q){let rt=G[0]-B[0],dt=G[1]-B[1],mt=G[2]-B[2],Gt=Y[0]-B[0],gt=Y[1]-B[1],ae=Y[2]-B[2],ne=dt*ae-mt*gt,ie=mt*Gt-rt*ae,de=rt*gt-dt*Gt,ce=1/(Math.sqrt(ne*ne+ie*ie+de*de)||1);E(B,ne*ce,ie*ce,de*ce,X,tt),E(G,ne*ce,ie*ce,de*ce,X,et),E(Y,ne*ce,ie*ce,de*ce,X,Q)}function P(B,G,Y,X,tt,et,Q,rt){C(24),g&&X===0&&(X=.01);let dt=g?-1:1,mt=dt*(typeof tt=="number"?tt:tt[0]),Gt=dt*(typeof tt=="number"?tt:tt[1]),gt=dt*(typeof tt=="number"?tt:tt[2]);if(X>=10&&X<11&&(et=A),!et)return R(B,G,Y,X,mt,Gt,gt);Q??=et,rt??=Q,E(B,et[0],et[1],et[2],X,mt),E(G,Q[0],Q[1],Q[2],X,Gt),E(Y,rt[0],rt[1],rt[2],X,gt)}function I(B,G,Y,X,tt,et,Q=.55,rt=0,dt=(u()-.5)*.6,mt,Gt){if(a&&G>1.4&&Y<0||rt===4||rt===5&&i||!mt&&rt===0&&Math.abs(B)>3.1&&Y>-2&&Y<10.5&&G>.8&&G<4&&X<2.1||rt===0&&Y>2&&Math.abs(B)<4.15&&G<.32&&G>=-.12)return;let gt=u()*9,ae=(.56+.72*u())*(mt==="sill"||mt==="abutment"?-1:1);if(v&&!g)return;let ne=x&&!g;if(ne&&y0(x,B,Y,X,tt,et,dt,b)||M&&!g&&Yo(M,B,Y))return;if(s===4&&Q===.28){let ye=j0(B,G,Y,X,tt,et,dt,gt,ae,b,d);if(ne&&!Cc(x,ye.points,ye.points.length,b))return;for(let[li,Zn,Yi,Zi]of ye.faces)P(li,Zn,Yi,0,Zi);return}let ie=Math.cbrt(X*tt*et),de=T[ie<.19?0:ie<.6?1:ie<1.4?2:3],ce=Hu.get(de);ce||(ce=T2(de),Hu.set(de,ce));let{points:sn,indices:tn,shapes:Ar,waves:Xi}=ce,hn=Ar.get(Q);hn||(hn=sn.map(([ye,li,Zn])=>[Tl(ye,Q),Tl(li,Q),Tl(Zn,Q)]),Ar.set(Q,hn));let wn=Math.cos(dt),qi=Math.sin(dt),Er=rt===0&&!g&&!mt&&de>=2,Pa=Math.round(ae*2048),qu=Math.cos(gt),Yu=Math.sin(gt),Zu=Math.cos(2*gt),ju=Math.sin(2*gt);for(let ye=0;ye<sn.length;ye++){let[li,Zn,Yi]=sn[ye],Zi=Xi[ye],Ra=Zi[0]+Zi[1]*qu+Zi[2]*Yu+Zi[3]*Zu+Zi[4]*ju,Ia=1+Ra,ji=X*hn[ye][0]*Ia,to=tt*hn[ye][1]*Ia,eo=et*hn[ye][2]*Ia;S[ye]??=[0,0,0];let pe=S[ye];if(pe[0]=B+wn*ji+qi*to,pe[1]=G+wn*to-qi*ji,pe[2]=Y+eo+ji*.09,Gt!==void 0&&pe[1]<-.1){let ni=Math.min(1,(-.1-pe[1])*1.95);pe[1]+=ni*Math.min(0,Gt-pe[1]),pe[0]+=.27*ni*ji,pe[2]+=.15*ni*eo}if(Er){let ni=eo?Yi*Yi/eo:0,bs=(ji?li*li/ji:0)-.09*ni,no=to?Zn*Zn/to:0;w[ye]=A2(wn*bs+qi*no,wn*no-qi*bs,ni,Pa)}if(mt==="sill"){let ni=Math.max(0,Math.min(1,(Zn+.14)/.55)),bs=ni*ni*(3-2*ni),no=.017*Math.sin(8*B+6*pe[2])+.011*Math.sin(5*pe[0]-2.1*pe[2]),Al=Math.max(0,Math.min(1,Math.abs(pe[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*pe[0]+gt)+Ra),El=Y+1.82*hn[ye][2]+.03*ji+.046*Math.sin(5*pe[0]+gt)+.67*Al,Ku=-El-3.91+.287*Math.sin(2.86*pe[0])+.172*Math.cos(4.8*pe[0]+gt)+.173*Math.min(1,Math.abs(pe[0]+.72)),La=Math.max(0,Math.min(1,Ku/.97)),$u=.283+.09*Math.sin(3*B+pe[2])+.164*Math.cos(1.97*pe[0]+gt)+.63*Ra,Qu=La*La*(3-2*La)*Math.max(.103,$u),tf=jr+no+.025*(Zn-1)+Al+Qu;pe[1]+=(tf-pe[1])*bs,pe[2]+=(El-pe[2])*bs}}if(ne&&!Cc(x,S,sn.length,b))return;C(tn.length*8);let Ju=g&&rt===0?.01:rt,Ca=g?-ae:ae;for(let ye=0;ye<tn.length;ye+=3){let li=tn[ye],Zn=tn[ye+1],Yi=tn[ye+2];R(S[li],S[Zn],S[Yi],Ju,Er?w[li]:Ca,Er?w[Zn]:Ca,Er?w[Yi]:Ca)}}P([-40,-r.depth,-40],[-40,-r.depth,54],[40,-r.depth,54],0,1,zu),P([-40,-r.depth,-40],[40,-r.depth,54],[40,-r.depth,-40],0,1,zu);let L=h*Math.PI*(3-Math.sqrt(5));function F(B,G){let Y=r.basin*.5*(.73+G*.064)+Math.max(0,G-6)**1.34,X=Math.sin(B)*Y,tt=Math.cos(B)*Y+(r.basin-24)*.5;if(x&&Math.abs(X-nt)<x.width+1.2&&tt>x.start-1.2&&tt<x.end+1.2)return[X,-r.depth-.02,tt];let et=Math.sin(.43*X+.19*tt+L)+Math.cos(.52*tt-.17*X)+Math.sin(.25*X+Math.cos(.78*tt)),Q=.24*Math.sin(2.56*X+.92*tt)*Math.cos(tt*2.45),rt=.62*Math.sin(.16*X+Math.cos(.11*tt)+L)+.36*Math.cos(.26*tt+.2*X-L),dt=Math.max(0,G-5)*(r.cityTowers>0?Math.max(0,1-r.cityLift/9):1),mt=Math.min(1.2,(G-2.35)*.88)+et*.31+Q,Gt=Math.abs(Math.sin(X*.54+tt*.18+.69*et)),gt=dt*(.54+rt*.35+.073*Gt),ae=Math.sin(4.3*gt+.49*et)*.14,ne=dt*(.29+rt*.19)+.38*Math.sin(.59*X+.26*tt+rt),ie=dt*(.58+.21*rt)+.43*et,de=2.6*Math.floor(ie/2.6)+.24*(ie%2.6),ce=s===13?de+Gt*.22:s===11?ne:gt+ae+(Gt-.5)*.83,sn=G===0?-r.depth-.02:mt+ce*Math.min(1,dt*.33);return[X,sn,tt]}let N=d?156:336,k=B=>Array.from({length:27},(G,Y)=>F(Tr*B/N,Y));if(!o){let B=k(0);for(let G=1;G<=N;G++){let Y=k(G);for(let X=1;X<Y.length;X++)P(B[X-1],B[X],Y[X],0,.8),P(Y[X],Y[X-1],B[X-1],0,.8);B=Y}}_&&!_.indoor&&!o&&r.region==="Power station"&&Xc(r,P);let O=r.cityBasin>0?0:y;for(let B=0;B<10;B++){let G=-6.4+B*1.17,Y=r.riverEnabled?.96:0,X=r.region==="Power station"?2:0,tt=!r.riverEnabled&&!X;I(G,2.45-Y,-5.7-X,1.35,3.26+u()*.38,2.25,.31,0,.04,tt?"abutment":void 0,-r.depth-.18),I(G,jr-.75-Y-u()*.23,-4.86-X,1.05,.75,1.62,.44,0,.07,tt?"sill":void 0)}for(let B=0;B<28;B++){let G=u()*12-6.8,Y=-2.95-u()*.65;I(G,u()*1.1-.3,Y,.55+u(),.55+u()*1.25,.35+u()*.65)}for(let B of[-1,1]){for(let G=0;G<54;G++){let Y=u()*25-12,X=B*(6.4+u()*4.5+Math.sin(Y*.56)*1.1)-.6,tt=(Y<0?6.2:2.2)+u()*5+Math.max(0,-Y*.37),et=l?Math.max(.12,.45-.04*Y):s===5?.6:1,Q=r.rockHeight*(s>=6?1.4+2.1*u():s===4?2+u()*12:et*tt),rt=r.rockWidth*(s===4?.56:1+u()*1.8),dt=X*(l?1.2:1)+(r.riverEnabled&&Y<-2?3.2*B:0);I(dt,Q/2-1,Y,rt,Q/2+1,s===4?.72:1.2+u(),s===4?.28:.42,0,(u()-.5)*.28+r.rockTilt*B*.45)}for(let G=0;G<78;G++){let Y=u()*15-4,X=B*(4.8+u()*2.4+Math.sin(Y*.67)*.8)-.55,tt=u()*1.6+.22,et=u()*tt*1.35;I(X,et*.34-.13,Y,tt,et,tt*.86)}for(let G=0;G<95;G++){let Y=u()*12-2,X=B*(3+u()*2+Math.sin(Y*.7))-.6,tt=u()**3*.56+.06;I(X,-.08,Y,tt,tt*.72,tt*.87,.69)}}for(let B=0;B<280;B++){let G=.1+u()**2*.58,Y=u()*13-7,X=-r.depth+G*(.07+u()*.32);I(Y,X,u()*15-3,G,G*.85,G,.78)}I(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),I(2.15,.32,-1.72,.96,1.07,1.12,.62),I(-3.8,.05,6.7,1.44,.76,1.32),I(3.35,.02,5.95,1.64,.91,1.42),I(-2.72,-.1,6.32,.65,.47,.65),I(r.region==="Cavern"?3.62:1.6,r.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let B=0;B<50;B++){let G=Tr*B/50,Y=32+u()*24,X=8+u()*12+Math.sin(G*6)*6;I(Math.cos(G)*Y,X*.23,Math.sin(G)*Y,9,X*.8,10,.83,4)}for(let B=0;B<25;B++){let G=u()*1.3+.2;I(u()*25-12,7+u()*6,u()*18-12,G,G*.83,G,.6,5)}for(let B of[-1,1])for(let G=0;G<60;G++){let Y=u()*9.2-7.5,X=B*(4.83+u()*1.86)-.77,tt=.35+u()*1.14,et=u()*(l?2.4:6.95);I(X,et,Y,tt,.48+u(),tt*1.17,.5,0,B*(u()-.22))}let U=h&&r.riverEnabled?.95:0,H=r.region==="Power station"?1.24:0,z=!r.riverEnabled&&!H?"abutment":void 0;if(I(1.08,4.86-U-H,-3.34-H,.65,1.55,.54,.47,0,void 0,z),I(-1.64,5.99-U-H,-3.46-H,.42,.53,.49,.58,0,void 0,z),I(-3.84,.96,-3.03,.74,1.93,.81,.48),r.region==="Redwall canyon")for(let B of[-1,1])for(let G=0;G<12;G++){let Y=-13+G*2.57,X=B*(7.12+1.26*Math.sin(G*1.75+B)+Math.max(Y,0)*.49),tt=Math.max(2,Math.round(r.rockHeight*(7+Math.sin(3.5+B*G*1.09)*2-Math.max(Y,0)*.36)));for(let et=0;et<tt;et++){let Q=(2.26-1.12*et/tt)*r.rockWidth;I(X+B*(.18*et+r.rockTilt),et*1.28-.34,Y,Q,1.11,2.27,.42,0,.037*B,"foundation")}}if(!x&&!v&&(Y0(r,P,t),v0(r,P,t),K0(r,P,t)),s===3)for(let B=0;B<95;B++){let G=B/94*Math.PI,Y=8,X=u()*2-2;I(-.78+Math.cos(G)*6.8,Math.sin(G)*Y+1.35,X,.8+u()*1.8,.68+u()*1.35,1+u(),.48,6)}for(let B=10.7;B<r.basin-10;B+=1.36)for(let G of[-1,1]){let Y=4.7+.75*Math.sin(B*.78);I(G*Y,-.27,B,1.45,.66+u()*.8,1.62,.58),I(G*(Y+2.2),.01,B,2.6,1.44+u()*1.3,2.55,.59)}for(let B=-5;B<=5;B++)I(B*1.25,-.35,r.basin-12.5+u(),1.7,1.16+u()*.82,1.5,.59);let q=y;if(r.altar){let B=f,G=-.52,Y=3.14;I(G,-.42,Y,1.59,.67,1.25,.36,0,-.024);for(let X=0;X<17;X++){let tt=Tr*(X+u()*.5)/17,et=.23+u()*.37,Q=G+Math.cos(tt)*1.46,rt=Y+Math.sin(tt)*1.21;I(Q,-.23,rt,et,.31+u()*.23,et*.86,.42),I(Q+.24*Math.cos(tt),-.17,rt+.24*Math.sin(tt),.19,.22,.26)}f=B,k0(r,P)}let W=f;if(r.fire){I(Ge.x,-.24,Ge.z,1.12,.69,1,.38,0,0);for(let B=0;B<13;B++){let G=Tr*B/13;I(Ge.x+Math.cos(G)*.65,.49,Ge.z+Math.sin(G)*.65,.23,.17,.2,.68)}}if(f=W,!_&&r.region==="Power station"){Xc(r,P);for(let B of[-1,1])I(-.72+B*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,B*.15),I(-.72+B*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,B*.11);f=W}if(r.region==="Pyramids"&&Lh(r,P,t),r.region==="Ancient ruins"){uh(r,P);for(let B=0;B<4923;B++)u()}x&&(y=q);let $=y;v&&(y=r.cityBasin>0?0:O);let ft=jr+.08,yt=-.72,Vt=-3.26;if(r.riverEnabled&&!r.cityBasin){g=!0;let B=d?66:126,G=d?36:72,Y=et=>{let Q=26*et/B,rt=[];for(let dt=-G;dt<=G;dt++){let mt=Math.abs(dt)/G,Gt=mt<.5?mt*10:5+(mt-.5)*32,gt=yt+Math.sign(dt)*Gt,ae=Vt-Q,ne=Rc(gt,ae);rt.push([gt,ne,ae])}return rt},X=Y(0),tt=([et,,Q])=>[et,-r.depth-4,Q-.56];for(let et=1;et<X.length;et++){let Q=X[et-1],rt=X[et];P(Q,tt(Q),rt,0,.68),P(rt,tt(Q),tt(rt),0,.68)}for(let et=1;et<=B;et++){let Q=Y(et);for(let rt=1;rt<Q.length;rt++){let dt=X[rt-1],mt=X[rt],Gt=Q[rt-1],gt=Q[rt];P(dt,mt,Gt,0,.84),P(Gt,mt,gt,0,.84)}X=Q}for(let et of[-1,1]){for(let Q=0;Q<11;Q++){let rt=yt+et*(3.83+.81*Q),dt=2.1+1.34*u();I(rt,ft-dt-u()*1.5,Vt,.72+u(),dt,.69+u(),.42)}for(let Q=0;Q<(t?54:146);Q++){let rt=.09+u()**2*.72,dt=yt+et*(2.86+u()**2*2.36);I(dt,ft-rt*.39,Vt-u()*23,rt,rt*.85,rt*1.22,.57)}for(let Q=0;Q<16;Q++){let rt=.65+u()*1.1,dt=yt+et*(4.4+u()*3.14);I(dt,ft-rt*.92,Vt-u()*24,rt,rt*1.43,rt*1.24,.46)}}g=!1}let Zt=y;Zh(r,P,t),tu(r,P,t),xu(r,P,t),wu(r,P,t),Ru(r,P,t),Lu(r,P,t);let me=y;Th(r,P,t);let je=Ph(r,P,t),Le=y/8;function Ue(){let{opening:B,bankStart:G}=r;for(let Y=O;B!==1&&Y<y&&(!v&&Y===q&&(Y=$),Y===Zt&&(Y=Le*8),!(Y>=y));Y+=8){let X=m[Y],tt=m[Y+2];if(Math.abs(X)>35)continue;let et=Wr(B,G,tt);m[Y]=X*et,Math.floor(m[Y+6])===10&&(m[Y+3]=m[Y+3]*et)}}let De,Be=()=>({vertices:m.subarray(0,y),solidCount:Le,roots:c,branches:De,architecture:{start:Zt/8,end:me/8}});if(!r.foliage)return Ue(),Be();let{blade:ge,stem:xt}=G0(P,t),Nt=d?2:3,oe=(B,G,Y,X,tt,et,Q)=>{ge(B,G,Y,X,tt,et,Q,.3*X,Nt),ge(B,G+2.1,.12+.32*X+Y,.48*X,tt,et,Q*.92,1.6*X,Nt+1)};if(r.riverEnabled&&!r.cityBasin){g=!0;let B=d?ge:oe;for(let G of[-1,1])for(let Y=0;Y<(t?58:142);Y++){let X=yt+G*(3.08+u()*1.4),tt=Vt-u()*23,et=8+u()*.98;for(let Q=0;Q<13;Q++){let rt=X+u()*.22,dt=tt+u()*.22,mt=[rt,Rc(rt,dt)-.114,dt],Gt=y;B(mt,u()*Tr,.12+u()*.24,.16+u()*.64,.008,et,.81);for(let gt=Gt;gt<y;gt+=8){let ae=m[gt+1]-mt[1],ne=1+Math.max(0,ae-.085);for(let ie=3;ie<=5;ie++)m[gt+ie]=m[gt+ie]*ne}}}g=!1}f=318271+s*8071+Math.imul(h,2654435761);for(let B=0;B<145;B++){let G=B%2===0?-1:1,Y=u()*11.6-3.3,X=G*(3.76+u()*1.35+Math.sin(Y*.65)*.53)-.57;if(r.fire&&Math.hypot(Ge.x-X,Ge.z-Y)<1.65)continue;let tt=u()*.62-.06,et=.45+u(),Q=Rs(u()*.95,X,Y,r.plantLayout);for(let rt=0;rt<23;rt++){let dt=.38+u()*.87,mt=u()*Tr,Gt=y,gt=[X+u()*.4,tt,Y+u()*.4],ae=.095+u()*.23,ne=.0045+u()*.0045,ie=Xr(r,gt[0],gt[2]);if(x&&Math.abs(ie-nt)<x.width&&gt[2]>x.start&&gt[2]<x.end){if(rt%8===0)for(let de=0;de<21;de++)u();continue}if(oe(gt,mt,ae,dt,ne,8+Q,et),rt%8===0){let ce=dt+.24,sn=rt%16===0;sn&&ge(gt,mt,.27,ce,.0028,8+Q,et,0,3);for(let tn=0;tn<7;tn++){let Ar=u()-.5,Xi=.12+u()*.15,hn=.14+u()*.27,wn=1-.3*(1-tn/7)/ce,qi=.27*wn*(.39+.61*wn),Er=[gt[0]+qi*Math.cos(mt),tt+ce*wn,gt[2]+qi*Math.sin(mt)];if(sn)for(let Pa of[0,1])ge(Er,mt+tn*2.4+Pa*2.8+Ar,Xi*.38,hn*.46,.003,9+Q,et,.06,Nt)}}c.push({x:ie,y:tt,z:gt[2],start:Gt,end:y})}}if(s===5)for(let B of[-1,1])for(let G=0;G<20;G++){let Y=u()*7-4.2,X=B*(3.71+u()*1.58)-.73,tt=u()*4.65+6.13,et=y;xt([X,0,Y],tt,.067,11.01,13,0);for(let Q=1;Q<=13;Q++){let rt=[X,Q/13*tt,Y],dt=Q*3.46+G*2.4;for(let mt=0;mt<8;mt++){let Gt=dt+(u()-.5)*2.4+(mt>5?Math.PI:0),gt=.18+u()*.53,ae=u()*.52-gt*.35;mt<4+(G*7+Q*3)%5&&ge(rt,Gt,gt,ae,.023+gt*.027,11.01,.72+gt*.4,.51,4)}}c.push({start:et,end:y,x:Xr(r,X,Y),y:0,z:Y})}Ue();for(let B=0;B<(t?11:38);B++){f=1288+s*1237+Math.imul(h,2654435761)+Math.imul(B+1,2246822507);let G=B%2===0?-1:1,Y=r.plantLayout==="Cultivated",X=Y?7.83-Math.floor(B/2)*.55+.062*u():B<4?6.32+B*.27:u()*9-2,tt=Y?G*(3.73+.08*u())-.52:B<4?(G<0?-3.92:2.85)+.25*u():G*(3.27+u()*.92)-.51,et=Xr(r,tt,X);if(r.fire&&Math.hypot(et-Ge.x,X-Ge.z)<2)continue;let Q=Math.max(.16,r.basin/256)*4.23;if(x&&Math.abs(et-nt)<x.width-Q&&X>x.start+Q&&X<x.end-Q)continue;let rt=B<4?.43:.04+u()*.51,dt=10+(B<4?B*.11+.02:Rs(u(),et,X,r.plantLayout)),mt=B<4?1.55+u()*.35:.92+u()*.89,Gt=y;if(A=[et,rt,X],r.hempForm!=="Classic fans"){q0(r.hempForm,A,dt,mt,u,P,ge,t),c.push({x:et,y:rt,z:X,start:Gt,end:y});continue}let gt=t?16:28;xt(A,mt,.013,dt,gt,.19);let ae=u()*Tr;for(let ne=0;ne<gt;ne++){let ie=ne/gt,de=ae+ne*2.4,ce=[et,rt+mt*(.19+ie*.81),X],sn=.13+(1-ie)*.31,tn=.05+u()*.14;ge(ce,de,sn,tn,.005,dt,.6,.06);let Ar=[et+sn*Math.cos(de),ce[1]+tn,X+sn*Math.sin(de)],Xi=(.25+u()*.22)*(1.3-.48*ie);for(let hn=-3;hn<=3;hn++){let wn=1-Math.abs(hn)*.192;ge(Ar,de+hn*.41,Xi*wn,Xi*wn*(ie*.54-.47),.029*wn,dt,.54+u()*.53,.25+.2*wn*Xi,t?4:8)}}c.push({x:et,y:rt,z:X,start:Gt,end:y})}if(Tc(r)){Ac(m.subarray(0,Zt),r,t,P);let B=(Le-je)*8;me<B&&Ac(m.subarray(me,B),r,t,P)}if(Pc(r)){let B=O0(m.subarray(0,Le*8),r,t);De=V0(B,t,P)}return Be()}function Wu(r,t=!1,e,n=!1){let{vertices:i,solidCount:s,roots:c,architecture:a,branches:l}=Gu(r,t,e,n),h=!t&&r.space==="Gorge"&&!r.riverEnabled&&r.region!=="Power station",f=new jo(i,s,r.basin,r.depth,h);f.branches=l;let u=L0(r,f),o=Vu(i,c,f,r),d=o.length/8,p=[];for(let y=c.length-1;y>=0;y--){let g=c[y],x=o[g.start+6];if(Math.floor(x)!==10)break;let _=g.start/8,v=g.end/8;v===d&&(d=_),p.push({first:_,end:v,threshold:x-10})}let m=N0(o,a.start);return{vertices:o,solidCount:s,withoutHemp:d,hemp:p.reverse(),architecture:{...a,bounds:m},terrain:f,field:u}}var Xu;self.onmessage=({data:r})=>{if("scans"in r)return I0(r.scans);let{vertices:t,solidCount:e,withoutHemp:n,hemp:i,architecture:s,terrain:c,field:a}=Wu(r.settings,r.miniature,Xu,r.compact);Xu=r.compact?void 0:new Float32Array(t.buffer);let l=r.compact?t:t.slice();self.postMessage({id:r.id,vertices:l,solidCount:e,withoutHemp:n,hemp:i,architecture:s,heights:c.heights,face:c.face,branches:c.branches,field:a},{transfer:[l.buffer,s.bounds.buffer,c.heights.buffer,a.values.buffer,...c.face?[c.face.buffer]:[]]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
