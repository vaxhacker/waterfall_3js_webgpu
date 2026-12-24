"use strict";(()=>{var Ju=Object.create;var Ll=Object.defineProperty;var Ku=Object.getOwnPropertyDescriptor;var $u=Object.getOwnPropertyNames;var Qu=Object.getPrototypeOf,tf=Object.prototype.hasOwnProperty;var ef=(s,t)=>()=>{try{return t||s((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var nf=(s,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of $u(t))!tf.call(s,i)&&i!==e&&Ll(s,i,{get:()=>t[i],enumerable:!(n=Ku(t,i))||n.enumerable});return s};var sf=(s,t,e)=>(e=s!=null?Ju(Qu(s)):{},nf(t||!s||!s.__esModule?Ll(e,"default",{value:s,enumerable:!0}):e,s));var A0=ef(()=>{"use strict"});var Yl=1;var Zl=3;var ja=0,Ja=1,Ka=2,$a=3,Qa=4,tc=5,ec=6,nc=7,jl=0,Jl=1,Kl=2;var mc=1,gc=2,yc=3,xc=4,bc=5,_c=6,vc=7;var Mc=300;var $l=302;var ic=1e3,Fr=1001,sc=1002;var Ql=1006;var t0=1008;var e0=1009;var n0=1015;var i0=1023;var kr=2300,Ao=2301,So=2302,rc=2303,oc=2400,ac=2401,cc=2402;var Sc="",Gn="srgb",lc="srgb-linear",hc="linear",wo="srgb";var s0=35044;var Nr=2e3,Eo=2001;function rf(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function of(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function uc(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}var Dl={},Po=null;function r0(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Ve(...s){s=r0(s);let t="THREE."+s.shift();if(Po)Po("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function xe(...s){s=r0(s);let t="THREE."+s.shift();if(Po)Po("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function To(...s){let t=s.join(" ");t in Dl||(Dl[t]=!0,Ve(...s))}var af={[ja]:ja,[Ka]:ec,[Qa]:Qa,[$a]:tc,[Ja]:Ja,[ec]:Ka,[nc]:nc,[tc]:$a},as=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,c=i.length;r<c;r++)i[r].call(this,t);t.target=null}}},en=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var x2=Math.PI/180,cf=180/Math.PI;function Yo(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(en[s&255]+en[s>>8&255]+en[s>>16&255]+en[s>>24&255]+"-"+en[t&255]+en[t>>8&255]+"-"+en[t>>16&15|64]+en[t>>24&255]+"-"+en[e&63|128]+en[e>>8&255]+"-"+en[e>>16&255]+en[e>>24&255]+en[n&255]+en[n>>8&255]+en[n>>16&255]+en[n>>24&255]).toLowerCase()}function Vt(s,t,e){return Math.max(t,Math.min(e,s))}function lf(s,t){return(s%t+t)%t}function Oa(s,t,e){return(1-e)*s+e*t}function wc(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function hf(s,t){if(t.constructor===Float32Array)return s;let e=wc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function uf(s,t){if(t.constructor===Float32Array)return s;let e=wc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var He=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Vt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,c=this.y-t.y;return this.x=r*n-c*i+t.x,this.y=r*i+c*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Mi=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,c,a){let l=n[i+0],h=n[i+1],f=n[i+2],u=n[i+3],o=r[c+0],d=r[c+1],p=r[c+2],m=r[c+3];if(u!==m||l!==o||h!==d||f!==p){let y=l*o+h*d+f*p+u*m;y<0&&(o=-o,d=-d,p=-p,m=-m,y=-y);let g=1-a;if(y<.9995){let b=Math.acos(y),_=Math.sin(b);g=Math.sin(g*b)/_,a=Math.sin(a*b)/_,l=l*g+o*a,h=h*g+d*a,f=f*g+p*a,u=u*g+m*a}else{l=l*g+o*a,h=h*g+d*a,f=f*g+p*a,u=u*g+m*a;let b=1/Math.sqrt(l*l+h*h+f*f+u*u);l*=b,h*=b,f*=b,u*=b}}t[e]=l,t[e+1]=h,t[e+2]=f,t[e+3]=u}static multiplyQuaternionsFlat(t,e,n,i,r,c){let a=n[i],l=n[i+1],h=n[i+2],f=n[i+3],u=r[c],o=r[c+1],d=r[c+2],p=r[c+3];return t[e]=a*p+f*u+l*d-h*o,t[e+1]=l*p+f*o+h*u-a*d,t[e+2]=h*p+f*d+a*o-l*u,t[e+3]=f*p-a*u-l*o-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,c=t._order,a=Math.cos,l=Math.sin,h=a(n/2),f=a(i/2),u=a(r/2),o=l(n/2),d=l(i/2),p=l(r/2);switch(c){case"XYZ":this._x=o*f*u+h*d*p,this._y=h*d*u-o*f*p,this._z=h*f*p+o*d*u,this._w=h*f*u-o*d*p;break;case"YXZ":this._x=o*f*u+h*d*p,this._y=h*d*u-o*f*p,this._z=h*f*p-o*d*u,this._w=h*f*u+o*d*p;break;case"ZXY":this._x=o*f*u-h*d*p,this._y=h*d*u+o*f*p,this._z=h*f*p+o*d*u,this._w=h*f*u-o*d*p;break;case"ZYX":this._x=o*f*u-h*d*p,this._y=h*d*u+o*f*p,this._z=h*f*p-o*d*u,this._w=h*f*u+o*d*p;break;case"YZX":this._x=o*f*u+h*d*p,this._y=h*d*u+o*f*p,this._z=h*f*p-o*d*u,this._w=h*f*u-o*d*p;break;case"XZY":this._x=o*f*u-h*d*p,this._y=h*d*u-o*f*p,this._z=h*f*p+o*d*u,this._w=h*f*u+o*d*p;break;default:Ve("Quaternion: .setFromEuler() encountered an unknown order: "+c)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],c=e[1],a=e[5],l=e[9],h=e[2],f=e[6],u=e[10],o=n+a+u;if(o>0){let d=.5/Math.sqrt(o+1);this._w=.25/d,this._x=(f-l)*d,this._y=(r-h)*d,this._z=(c-i)*d}else if(n>a&&n>u){let d=2*Math.sqrt(1+n-a-u);this._w=(f-l)/d,this._x=.25*d,this._y=(i+c)/d,this._z=(r+h)/d}else if(a>u){let d=2*Math.sqrt(1+a-n-u);this._w=(r-h)/d,this._x=(i+c)/d,this._y=.25*d,this._z=(l+f)/d}else{let d=2*Math.sqrt(1+u-n-a);this._w=(c-i)/d,this._x=(r+h)/d,this._y=(l+f)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Vt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,c=t._w,a=e._x,l=e._y,h=e._z,f=e._w;return this._x=n*f+c*a+i*h-r*l,this._y=i*f+c*l+r*a-n*h,this._z=r*f+c*h+n*l-i*a,this._w=c*f-n*a-i*l-r*h,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,c=t._w,a=this.dot(t);a<0&&(n=-n,i=-i,r=-r,c=-c,a=-a);let l=1-e;if(a<.9995){let h=Math.acos(a),f=Math.sin(h);l=Math.sin(l*h)/f,e=Math.sin(e*h)/f,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+c*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+c*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},q=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Fl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Fl.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,c=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*c,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*c,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*c,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,c=t.y,a=t.z,l=t.w,h=2*(c*i-a*n),f=2*(a*e-r*i),u=2*(r*n-c*e);return this.x=e+l*h+c*u-a*f,this.y=n+l*f+a*h-r*u,this.z=i+l*u+r*f-c*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this.z=Vt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this.z=Vt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,c=e.x,a=e.y,l=e.z;return this.x=i*l-r*a,this.y=r*c-n*l,this.z=n*a-i*c,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return za.copy(this).projectOnVector(t),this.sub(za)}reflect(t){return this.sub(za.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Vt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},za=new q,Fl=new Mi,Dt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,r,c,a,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,c,a,l,h)}set(t,e,n,i,r,c,a,l,h){let f=this.elements;return f[0]=t,f[1]=i,f[2]=a,f[3]=e,f[4]=r,f[5]=l,f[6]=n,f[7]=c,f[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,c=n[0],a=n[3],l=n[6],h=n[1],f=n[4],u=n[7],o=n[2],d=n[5],p=n[8],m=i[0],y=i[3],g=i[6],b=i[1],_=i[4],v=i[7],x=i[2],M=i[5],T=i[8];return r[0]=c*m+a*b+l*x,r[3]=c*y+a*_+l*M,r[6]=c*g+a*v+l*T,r[1]=h*m+f*b+u*x,r[4]=h*y+f*_+u*M,r[7]=h*g+f*v+u*T,r[2]=o*m+d*b+p*x,r[5]=o*y+d*_+p*M,r[8]=o*g+d*v+p*T,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],c=t[4],a=t[5],l=t[6],h=t[7],f=t[8];return e*c*f-e*a*h-n*r*f+n*a*l+i*r*h-i*c*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],c=t[4],a=t[5],l=t[6],h=t[7],f=t[8],u=f*c-a*h,o=a*l-f*r,d=h*r-c*l,p=e*u+n*o+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=u*m,t[1]=(i*h-f*n)*m,t[2]=(a*n-i*c)*m,t[3]=o*m,t[4]=(f*e-i*l)*m,t[5]=(i*r-a*e)*m,t[6]=d*m,t[7]=(n*l-h*e)*m,t[8]=(c*e-n*r)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,c,a){let l=Math.cos(r),h=Math.sin(r);return this.set(n*l,n*h,-n*(l*c+h*a)+c+t,-i*h,i*l,-i*(-h*c+l*a)+a+e,0,0,1),this}scale(t,e){return To("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Va.makeScale(t,e)),this}rotate(t){return To("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Va.makeRotation(-t)),this}translate(t,e){return To("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Va.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Va=new Dt,Nl=new Dt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),kl=new Dt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function ff(){let s={enabled:!0,workingColorSpace:lc,spaces:{},convert:function(i,r,c){return this.enabled===!1||r===c||!r||!c||(this.spaces[r].transfer===wo&&(i.r=_i(i.r),i.g=_i(i.g),i.b=_i(i.b)),this.spaces[r].primaries!==this.spaces[c].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[c].fromXYZ)),this.spaces[c].transfer===wo&&(i.r=Zs(i.r),i.g=Zs(i.g),i.b=Zs(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===Sc?hc:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,c){return i.copy(this.spaces[c].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[lc]:{primaries:t,whitePoint:n,transfer:hc,toXYZ:Nl,fromXYZ:kl,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Gn},outputColorSpaceConfig:{drawingBufferColorSpace:Gn}},[Gn]:{primaries:t,whitePoint:n,transfer:wo,toXYZ:Nl,fromXYZ:kl,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Gn}}}),s}var Hn=ff();function _i(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Zs(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Os,Co=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Os===void 0&&(Os=uc("canvas")),Os.width=t.width,Os.height=t.height;let i=Os.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Os}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=uc("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let c=0;c<r.length;c++)r[c]=_i(r[c]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(_i(e[n]/255)*255):e[n]=_i(e[n]);return{data:e,width:t.width,height:t.height}}else return Ve("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},df=0,Ro=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:df++}),this.uuid=Yo(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let c=0,a=i.length;c<a;c++)i[c].isDataTexture?r.push(Ha(i[c].image)):r.push(Ha(i[c]))}else r=Ha(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function Ha(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?Co.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Ve("Texture: Unable to serialize Texture."),{})}var pf=0,Ga=new q,js=class s extends as{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=Fr,i=Fr,r=Ql,c=t0,a=i0,l=e0,h=s.DEFAULT_ANISOTROPY,f=Sc){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:pf++}),this.uuid=Yo(),this.name="",this.source=new Ro(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=c,this.anisotropy=h,this.format=a,this.internalFormat=null,this.type=l,this.offset=new He(0,0),this.repeat=new He(1,1),this.center=new He(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Dt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ga).x}get height(){return this.source.getSize(Ga).y}get depth(){return this.source.getSize(Ga).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Ve(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Ve(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Mc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case ic:t.x=t.x-Math.floor(t.x);break;case Fr:t.x=t.x<0?0:1;break;case sc:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case ic:t.y=t.y-Math.floor(t.y);break;case Fr:t.y=t.y<0?0:1;break;case sc:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};js.DEFAULT_IMAGE=null;js.DEFAULT_MAPPING=Mc;js.DEFAULT_ANISOTROPY=1;var fc=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,c=t.elements;return this.x=c[0]*e+c[4]*n+c[8]*i+c[12]*r,this.y=c[1]*e+c[5]*n+c[9]*i+c[13]*r,this.z=c[2]*e+c[6]*n+c[10]*i+c[14]*r,this.w=c[3]*e+c[7]*n+c[11]*i+c[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,l=t.elements,h=l[0],f=l[4],u=l[8],o=l[1],d=l[5],p=l[9],m=l[2],y=l[6],g=l[10];if(Math.abs(f-o)<.01&&Math.abs(u-m)<.01&&Math.abs(p-y)<.01){if(Math.abs(f+o)<.1&&Math.abs(u+m)<.1&&Math.abs(p+y)<.1&&Math.abs(h+d+g-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let _=(h+1)/2,v=(d+1)/2,x=(g+1)/2,M=(f+o)/4,T=(u+m)/4,S=(p+y)/4;return _>v&&_>x?_<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(_),i=M/n,r=T/n):v>x?v<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(v),n=M/i,r=S/i):x<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(x),n=T/r,i=S/r),this.set(n,i,r,e),this}let b=Math.sqrt((y-p)*(y-p)+(u-m)*(u-m)+(o-f)*(o-f));return Math.abs(b)<.001&&(b=1),this.x=(y-p)/b,this.y=(u-m)/b,this.z=(o-f)/b,this.w=Math.acos((h+d+g-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this.z=Vt(this.z,t.z,e.z),this.w=Vt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this.z=Vt(this.z,t,e),this.w=Vt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Dn=class s{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,r,c,a,l,h,f,u,o,d,p,m,y){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,c,a,l,h,f,u,o,d,p,m,y)}set(t,e,n,i,r,c,a,l,h,f,u,o,d,p,m,y){let g=this.elements;return g[0]=t,g[4]=e,g[8]=n,g[12]=i,g[1]=r,g[5]=c,g[9]=a,g[13]=l,g[2]=h,g[6]=f,g[10]=u,g[14]=o,g[3]=d,g[7]=p,g[11]=m,g[15]=y,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/zs.setFromMatrixColumn(t,0).length(),r=1/zs.setFromMatrixColumn(t,1).length(),c=1/zs.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*c,e[9]=n[9]*c,e[10]=n[10]*c,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,c=Math.cos(n),a=Math.sin(n),l=Math.cos(i),h=Math.sin(i),f=Math.cos(r),u=Math.sin(r);if(t.order==="XYZ"){let o=c*f,d=c*u,p=a*f,m=a*u;e[0]=l*f,e[4]=-l*u,e[8]=h,e[1]=d+p*h,e[5]=o-m*h,e[9]=-a*l,e[2]=m-o*h,e[6]=p+d*h,e[10]=c*l}else if(t.order==="YXZ"){let o=l*f,d=l*u,p=h*f,m=h*u;e[0]=o+m*a,e[4]=p*a-d,e[8]=c*h,e[1]=c*u,e[5]=c*f,e[9]=-a,e[2]=d*a-p,e[6]=m+o*a,e[10]=c*l}else if(t.order==="ZXY"){let o=l*f,d=l*u,p=h*f,m=h*u;e[0]=o-m*a,e[4]=-c*u,e[8]=p+d*a,e[1]=d+p*a,e[5]=c*f,e[9]=m-o*a,e[2]=-c*h,e[6]=a,e[10]=c*l}else if(t.order==="ZYX"){let o=c*f,d=c*u,p=a*f,m=a*u;e[0]=l*f,e[4]=p*h-d,e[8]=o*h+m,e[1]=l*u,e[5]=m*h+o,e[9]=d*h-p,e[2]=-h,e[6]=a*l,e[10]=c*l}else if(t.order==="YZX"){let o=c*l,d=c*h,p=a*l,m=a*h;e[0]=l*f,e[4]=m-o*u,e[8]=p*u+d,e[1]=u,e[5]=c*f,e[9]=-a*f,e[2]=-h*f,e[6]=d*u+p,e[10]=o-m*u}else if(t.order==="XZY"){let o=c*l,d=c*h,p=a*l,m=a*h;e[0]=l*f,e[4]=-u,e[8]=h*f,e[1]=o*u+m,e[5]=c*f,e[9]=d*u-p,e[2]=p*u-d,e[6]=a*f,e[10]=m*u+o}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(mf,t,gf)}lookAt(t,e,n){let i=this.elements;return In.subVectors(t,e),In.lengthSq()===0&&(In.z=1),In.normalize(),Di.crossVectors(n,In),Di.lengthSq()===0&&(Math.abs(n.z)===1?In.x+=1e-4:In.z+=1e-4,In.normalize(),Di.crossVectors(n,In)),Di.normalize(),mo.crossVectors(In,Di),i[0]=Di.x,i[4]=mo.x,i[8]=In.x,i[1]=Di.y,i[5]=mo.y,i[9]=In.y,i[2]=Di.z,i[6]=mo.z,i[10]=In.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,c=n[0],a=n[4],l=n[8],h=n[12],f=n[1],u=n[5],o=n[9],d=n[13],p=n[2],m=n[6],y=n[10],g=n[14],b=n[3],_=n[7],v=n[11],x=n[15],M=i[0],T=i[4],S=i[8],w=i[12],A=i[1],C=i[5],E=i[9],R=i[13],P=i[2],I=i[6],L=i[10],F=i[14],N=i[3],k=i[7],O=i[11],U=i[15];return r[0]=c*M+a*A+l*P+h*N,r[4]=c*T+a*C+l*I+h*k,r[8]=c*S+a*E+l*L+h*O,r[12]=c*w+a*R+l*F+h*U,r[1]=f*M+u*A+o*P+d*N,r[5]=f*T+u*C+o*I+d*k,r[9]=f*S+u*E+o*L+d*O,r[13]=f*w+u*R+o*F+d*U,r[2]=p*M+m*A+y*P+g*N,r[6]=p*T+m*C+y*I+g*k,r[10]=p*S+m*E+y*L+g*O,r[14]=p*w+m*R+y*F+g*U,r[3]=b*M+_*A+v*P+x*N,r[7]=b*T+_*C+v*I+x*k,r[11]=b*S+_*E+v*L+x*O,r[15]=b*w+_*R+v*F+x*U,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],c=t[1],a=t[5],l=t[9],h=t[13],f=t[2],u=t[6],o=t[10],d=t[14],p=t[3],m=t[7],y=t[11],g=t[15],b=l*d-h*o,_=a*d-h*u,v=a*o-l*u,x=c*d-h*f,M=c*o-l*f,T=c*u-a*f;return e*(m*b-y*_+g*v)-n*(p*b-y*x+g*M)+i*(p*_-m*x+g*T)-r*(p*v-m*M+y*T)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],c=t[5],a=t[9],l=t[2],h=t[6],f=t[10];return e*(c*f-a*h)-n*(r*f-a*l)+i*(r*h-c*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],c=t[4],a=t[5],l=t[6],h=t[7],f=t[8],u=t[9],o=t[10],d=t[11],p=t[12],m=t[13],y=t[14],g=t[15],b=e*a-n*c,_=e*l-i*c,v=e*h-r*c,x=n*l-i*a,M=n*h-r*a,T=i*h-r*l,S=f*m-u*p,w=f*y-o*p,A=f*g-d*p,C=u*y-o*m,E=u*g-d*m,R=o*g-d*y,P=b*R-_*E+v*C+x*A-M*w+T*S;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let I=1/P;return t[0]=(a*R-l*E+h*C)*I,t[1]=(i*E-n*R-r*C)*I,t[2]=(m*T-y*M+g*x)*I,t[3]=(o*M-u*T-d*x)*I,t[4]=(l*A-c*R-h*w)*I,t[5]=(e*R-i*A+r*w)*I,t[6]=(y*v-p*T-g*_)*I,t[7]=(f*T-o*v+d*_)*I,t[8]=(c*E-a*A+h*S)*I,t[9]=(n*A-e*E-r*S)*I,t[10]=(p*M-m*v+g*b)*I,t[11]=(u*v-f*M-d*b)*I,t[12]=(a*w-c*C-l*S)*I,t[13]=(e*C-n*w+i*S)*I,t[14]=(m*_-p*x-y*b)*I,t[15]=(f*x-u*_+o*b)*I,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,c=t.x,a=t.y,l=t.z,h=r*c,f=r*a;return this.set(h*c+n,h*a-i*l,h*l+i*a,0,h*a+i*l,f*a+n,f*l-i*c,0,h*l-i*a,f*l+i*c,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,c){return this.set(1,n,r,0,t,1,c,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,c=e._y,a=e._z,l=e._w,h=r+r,f=c+c,u=a+a,o=r*h,d=r*f,p=r*u,m=c*f,y=c*u,g=a*u,b=l*h,_=l*f,v=l*u,x=n.x,M=n.y,T=n.z;return i[0]=(1-(m+g))*x,i[1]=(d+v)*x,i[2]=(p-_)*x,i[3]=0,i[4]=(d-v)*M,i[5]=(1-(o+g))*M,i[6]=(y+b)*M,i[7]=0,i[8]=(p+_)*T,i[9]=(y-b)*T,i[10]=(1-(o+m))*T,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let c=zs.set(i[0],i[1],i[2]).length(),a=zs.set(i[4],i[5],i[6]).length(),l=zs.set(i[8],i[9],i[10]).length();r<0&&(c=-c),ni.copy(this);let h=1/c,f=1/a,u=1/l;return ni.elements[0]*=h,ni.elements[1]*=h,ni.elements[2]*=h,ni.elements[4]*=f,ni.elements[5]*=f,ni.elements[6]*=f,ni.elements[8]*=u,ni.elements[9]*=u,ni.elements[10]*=u,e.setFromRotationMatrix(ni),n.x=c,n.y=a,n.z=l,this}makePerspective(t,e,n,i,r,c,a=Nr,l=!1){let h=this.elements,f=2*r/(e-t),u=2*r/(n-i),o=(e+t)/(e-t),d=(n+i)/(n-i),p,m;if(l)p=r/(c-r),m=c*r/(c-r);else if(a===Nr)p=-(c+r)/(c-r),m=-2*c*r/(c-r);else if(a===Eo)p=-c/(c-r),m=-c*r/(c-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return h[0]=f,h[4]=0,h[8]=o,h[12]=0,h[1]=0,h[5]=u,h[9]=d,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,n,i,r,c,a=Nr,l=!1){let h=this.elements,f=2/(e-t),u=2/(n-i),o=-(e+t)/(e-t),d=-(n+i)/(n-i),p,m;if(l)p=1/(c-r),m=c/(c-r);else if(a===Nr)p=-2/(c-r),m=-(c+r)/(c-r);else if(a===Eo)p=-1/(c-r),m=-r/(c-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return h[0]=f,h[4]=0,h[8]=0,h[12]=o,h[1]=0,h[5]=u,h[9]=0,h[13]=d,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},zs=new q,ni=new Dn,mf=new q(0,0,0),gf=new q(1,1,1),Di=new q,mo=new q,In=new q,Ul=new Dn,Bl=new Mi,cs=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],c=i[4],a=i[8],l=i[1],h=i[5],f=i[9],u=i[2],o=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(Vt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-f,d),this._z=Math.atan2(-c,r)):(this._x=Math.atan2(o,h),this._z=0);break;case"YXZ":this._x=Math.asin(-Vt(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-u,r),this._z=0);break;case"ZXY":this._x=Math.asin(Vt(o,-1,1)),Math.abs(o)<.9999999?(this._y=Math.atan2(-u,d),this._z=Math.atan2(-c,h)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Vt(u,-1,1)),Math.abs(u)<.9999999?(this._x=Math.atan2(o,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-c,h));break;case"YZX":this._z=Math.asin(Vt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-f,h),this._y=Math.atan2(-u,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Vt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(o,h),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-f,d),this._y=0);break;default:Ve("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return Ul.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Ul,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Bl.setFromEuler(this),this.setFromQuaternion(Bl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};cs.DEFAULT_ORDER="XYZ";var Io=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},yf=0,Ol=new q,Vs=new Mi,xi=new Dn,go=new q,Rr=new q,xf=new q,bf=new Mi,zl=new q(1,0,0),Vl=new q(0,1,0),Hl=new q(0,0,1),Gl={type:"added"},_f={type:"removed"},Hs={type:"childadded",child:null},Wa={type:"childremoved",child:null},ls=class s extends as{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:yf++}),this.uuid=Yo(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new q,e=new cs,n=new Mi,i=new q(1,1,1);function r(){n.setFromEuler(e,!1)}function c(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(c),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new Dn},normalMatrix:{value:new Dt}}),this.matrix=new Dn,this.matrixWorld=new Dn,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Io,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Vs.setFromAxisAngle(t,e),this.quaternion.multiply(Vs),this}rotateOnWorldAxis(t,e){return Vs.setFromAxisAngle(t,e),this.quaternion.premultiply(Vs),this}rotateX(t){return this.rotateOnAxis(zl,t)}rotateY(t){return this.rotateOnAxis(Vl,t)}rotateZ(t){return this.rotateOnAxis(Hl,t)}translateOnAxis(t,e){return Ol.copy(t).applyQuaternion(this.quaternion),this.position.add(Ol.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(zl,t)}translateY(t){return this.translateOnAxis(Vl,t)}translateZ(t){return this.translateOnAxis(Hl,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(xi.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?go.copy(t):go.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),Rr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?xi.lookAt(Rr,go,this.up):xi.lookAt(go,Rr,this.up),this.quaternion.setFromRotationMatrix(xi),i&&(xi.extractRotation(i.matrixWorld),Vs.setFromRotationMatrix(xi),this.quaternion.premultiply(Vs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(xe("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Gl),Hs.child=t,this.dispatchEvent(Hs),Hs.child=null):xe("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(_f),Wa.child=t,this.dispatchEvent(Wa),Wa.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),xi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),xi.multiply(t.parent.matrixWorld)),t.applyMatrix4(xi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Gl),Hs.child=t,this.dispatchEvent(Hs),Hs.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let c=this.children[n].getObjectByProperty(t,e);if(c!==void 0)return c}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,c=i.length;r<c;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Rr,t,xf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Rr,bf,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let c=0,a=r.length;c<a;c++)r[c].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let h=0,f=l.length;h<f;h++){let u=l[h];r(t.shapes,u)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,h=this.material.length;l<h;l++)a.push(r(t.materials,this.material[l]));i.material=a}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];i.animations.push(r(t.animations,l))}}if(e){let a=c(t.geometries),l=c(t.materials),h=c(t.textures),f=c(t.images),u=c(t.shapes),o=c(t.skeletons),d=c(t.animations),p=c(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),h.length>0&&(n.textures=h),f.length>0&&(n.images=f),u.length>0&&(n.shapes=u),o.length>0&&(n.skeletons=o),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function c(a){let l=[];for(let h in a){let f=a[h];delete f.metadata,l.push(f)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};ls.DEFAULT_UP=new q(0,1,0);ls.DEFAULT_MATRIX_AUTO_UPDATE=!0;ls.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var o0={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Fi={h:0,s:0,l:0},yo={h:0,s:0,l:0};function Xa(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var Ge=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Gn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Hn.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Hn.workingColorSpace){return this.r=t,this.g=e,this.b=n,Hn.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Hn.workingColorSpace){if(t=lf(t,1),e=Vt(e,0,1),n=Vt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,c=2*n-r;this.r=Xa(c,r,t+1/3),this.g=Xa(c,r,t),this.b=Xa(c,r,t-1/3)}return Hn.colorSpaceToWorking(this,i),this}setStyle(t,e=Gn){function n(r){r!==void 0&&parseFloat(r)<1&&Ve("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,c=i[1],a=i[2];switch(c){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Ve("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],c=r.length;if(c===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(c===6)return this.setHex(parseInt(r,16),e);Ve("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Gn){let n=o0[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Ve("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=_i(t.r),this.g=_i(t.g),this.b=_i(t.b),this}copyLinearToSRGB(t){return this.r=Zs(t.r),this.g=Zs(t.g),this.b=Zs(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Gn){return Hn.workingToColorSpace(nn.copy(this),t),Math.round(Vt(nn.r*255,0,255))*65536+Math.round(Vt(nn.g*255,0,255))*256+Math.round(Vt(nn.b*255,0,255))}getHexString(t=Gn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Hn.workingColorSpace){Hn.workingToColorSpace(nn.copy(this),e);let n=nn.r,i=nn.g,r=nn.b,c=Math.max(n,i,r),a=Math.min(n,i,r),l,h,f=(a+c)/2;if(a===c)l=0,h=0;else{let u=c-a;switch(h=f<=.5?u/(c+a):u/(2-c-a),c){case n:l=(i-r)/u+(i<r?6:0);break;case i:l=(r-n)/u+2;break;case r:l=(n-i)/u+4;break}l/=6}return t.h=l,t.s=h,t.l=f,t}getRGB(t,e=Hn.workingColorSpace){return Hn.workingToColorSpace(nn.copy(this),e),t.r=nn.r,t.g=nn.g,t.b=nn.b,t}getStyle(t=Gn){Hn.workingToColorSpace(nn.copy(this),t);let e=nn.r,n=nn.g,i=nn.b;return t!==Gn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Fi),this.setHSL(Fi.h+t,Fi.s+e,Fi.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Fi),t.getHSL(yo);let n=Oa(Fi.h,yo.h,e),i=Oa(Fi.s,yo.s,e),r=Oa(Fi.l,yo.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},nn=new Ge;Ge.NAMES=o0;var ui=class{constructor(t=new q(1/0,1/0,1/0),e=new q(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(ii.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(ii.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=ii.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let c=0,a=r.count;c<a;c++)t.isMesh===!0?t.getVertexPosition(c,ii):ii.fromBufferAttribute(r,c),ii.applyMatrix4(t.matrixWorld),this.expandByPoint(ii);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),xo.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),xo.copy(n.boundingBox)),xo.applyMatrix4(t.matrixWorld),this.union(xo)}let i=t.children;for(let r=0,c=i.length;r<c;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,ii),ii.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Ir),bo.subVectors(this.max,Ir),Gs.subVectors(t.a,Ir),Ws.subVectors(t.b,Ir),Xs.subVectors(t.c,Ir),Ni.subVectors(Ws,Gs),ki.subVectors(Xs,Ws),ss.subVectors(Gs,Xs);let e=[0,-Ni.z,Ni.y,0,-ki.z,ki.y,0,-ss.z,ss.y,Ni.z,0,-Ni.x,ki.z,0,-ki.x,ss.z,0,-ss.x,-Ni.y,Ni.x,0,-ki.y,ki.x,0,-ss.y,ss.x,0];return!qa(e,Gs,Ws,Xs,bo)||(e=[1,0,0,0,1,0,0,0,1],!qa(e,Gs,Ws,Xs,bo))?!1:(_o.crossVectors(Ni,ki),e=[_o.x,_o.y,_o.z],qa(e,Gs,Ws,Xs,bo))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,ii).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(ii).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(bi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),bi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),bi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),bi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),bi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),bi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),bi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),bi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(bi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},bi=[new q,new q,new q,new q,new q,new q,new q,new q],ii=new q,xo=new ui,Gs=new q,Ws=new q,Xs=new q,Ni=new q,ki=new q,ss=new q,Ir=new q,bo=new q,_o=new q,rs=new q;function qa(s,t,e,n,i){for(let r=0,c=s.length-3;r<=c;r+=3){rs.fromArray(s,r);let a=i.x*Math.abs(rs.x)+i.y*Math.abs(rs.y)+i.z*Math.abs(rs.z),l=t.dot(rs),h=e.dot(rs),f=n.dot(rs);if(Math.max(-Math.max(l,h,f),Math.min(l,h,f))>a)return!1}return!0}var Re=new q,vo=new He,vf=0,vi=class extends as{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:vf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=s0,this.updateRanges=[],this.gpuType=n0,this.version=0,this._normalizationScale=t!==void 0?wc(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)vo.fromBufferAttribute(this,e),vo.applyMatrix3(t),this.setXY(e,vo.x,vo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix3(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyMatrix4(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.applyNormalMatrix(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Re.fromBufferAttribute(this,e),Re.transformDirection(t),this.setXYZ(e,Re.x,Re.y,Re.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):hf(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):uf(t,this.array)}};var Lo=class extends vi{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var Do=class extends vi{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var os=class extends vi{constructor(t,e,n){super(new Float32Array(t),e,n)}},Mf=new ui,Lr=new q,Ya=new q,Fo=class{constructor(t=new q,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):Mf.setFromPoints(t).getCenter(n);let i=0;for(let r=0,c=t.length;r<c;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Lr.subVectors(t,this.center);let e=Lr.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(Lr,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ya.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Lr.copy(t.center).add(Ya)),this.expandByPoint(Lr.copy(t.center).sub(Ya))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Sf=0,Vn=new Dn,Za=new ls,qs=new q,Ln=new ui,Dr=new ui,ze=new q,No=class s extends as{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Sf++}),this.uuid=Yo(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(rf(t)?Do:Lo)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new Dt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Vn.makeRotationFromQuaternion(t),this.applyMatrix4(Vn),this}rotateX(t){return Vn.makeRotationX(t),this.applyMatrix4(Vn),this}rotateY(t){return Vn.makeRotationY(t),this.applyMatrix4(Vn),this}rotateZ(t){return Vn.makeRotationZ(t),this.applyMatrix4(Vn),this}translate(t,e,n){return Vn.makeTranslation(t,e,n),this.applyMatrix4(Vn),this}scale(t,e,n){return Vn.makeScale(t,e,n),this.applyMatrix4(Vn),this}lookAt(t){return Za.lookAt(t),Za.updateMatrix(),this.applyMatrix4(Za.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(qs).negate(),this.translate(qs.x,qs.y,qs.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let c=t[i];n.push(c.x,c.y,c.z||0)}this.setAttribute("position",new os(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Ve("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ui);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){xe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new q(-1/0,-1/0,-1/0),new q(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];Ln.setFromBufferAttribute(r),this.morphTargetsRelative?(ze.addVectors(this.boundingBox.min,Ln.min),this.boundingBox.expandByPoint(ze),ze.addVectors(this.boundingBox.max,Ln.max),this.boundingBox.expandByPoint(ze)):(this.boundingBox.expandByPoint(Ln.min),this.boundingBox.expandByPoint(Ln.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&xe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Fo);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){xe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new q,1/0);return}if(t){let n=this.boundingSphere.center;if(Ln.setFromBufferAttribute(t),e)for(let r=0,c=e.length;r<c;r++){let a=e[r];Dr.setFromBufferAttribute(a),this.morphTargetsRelative?(ze.addVectors(Ln.min,Dr.min),Ln.expandByPoint(ze),ze.addVectors(Ln.max,Dr.max),Ln.expandByPoint(ze)):(Ln.expandByPoint(Dr.min),Ln.expandByPoint(Dr.max))}Ln.getCenter(n);let i=0;for(let r=0,c=t.count;r<c;r++)ze.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(ze));if(e)for(let r=0,c=e.length;r<c;r++){let a=e[r],l=this.morphTargetsRelative;for(let h=0,f=a.count;h<f;h++)ze.fromBufferAttribute(a,h),l&&(qs.fromBufferAttribute(t,h),ze.add(qs)),i=Math.max(i,n.distanceToSquared(ze))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&xe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){xe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,c=this.getAttribute("tangent");(c===void 0||c.count!==n.count)&&(c=new vi(new Float32Array(4*n.count),4),this.setAttribute("tangent",c));let a=[],l=[],h=new Uint8Array(n.count);for(let w=0;w<n.count;w++)a[w]=new q,l[w]=new q;let f=new q,u=new q,o=new q,d=new He,p=new He,m=new He,y=new q,g=new q;function b(w,A,C){h[w]=h[A]=h[C]=1,f.fromBufferAttribute(n,w),u.fromBufferAttribute(n,A),o.fromBufferAttribute(n,C),d.fromBufferAttribute(r,w),p.fromBufferAttribute(r,A),m.fromBufferAttribute(r,C),u.sub(f),o.sub(f),p.sub(d),m.sub(d);let E=1/(p.x*m.y-m.x*p.y);isFinite(E)&&(y.copy(u).multiplyScalar(m.y).addScaledVector(o,-p.y).multiplyScalar(E),g.copy(o).multiplyScalar(p.x).addScaledVector(u,-m.x).multiplyScalar(E),a[w].add(y),a[A].add(y),a[C].add(y),l[w].add(g),l[A].add(g),l[C].add(g))}let _=this.groups;_.length===0&&(_=[{start:0,count:t.count}]);for(let w=0,A=_.length;w<A;++w){let C=_[w],E=C.start,R=C.count;for(let P=E,I=E+R;P<I;P+=3)b(t.getX(P+0),t.getX(P+1),t.getX(P+2))}let v=new q,x=new q,M=new q,T=new q;function S(w){M.fromBufferAttribute(i,w),T.copy(M);let A=a[w];v.copy(A),v.sub(M.multiplyScalar(M.dot(A))).normalize(),x.crossVectors(T,A);let E=x.dot(l[w])<0?-1:1;c.setXYZW(w,v.x,v.y,v.z,E)}for(let w=0,A=n.count;w<A;++w)h[w]&&S(w);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new vi(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let o=0,d=n.count;o<d;o++)n.setXYZ(o,0,0,0);let i=new q,r=new q,c=new q,a=new q,l=new q,h=new q,f=new q,u=new q;if(t)for(let o=0,d=t.count;o<d;o+=3){let p=t.getX(o+0),m=t.getX(o+1),y=t.getX(o+2);i.fromBufferAttribute(e,p),r.fromBufferAttribute(e,m),c.fromBufferAttribute(e,y),f.subVectors(c,r),u.subVectors(i,r),f.cross(u),a.fromBufferAttribute(n,p),l.fromBufferAttribute(n,m),h.fromBufferAttribute(n,y),a.add(f),l.add(f),h.add(f),n.setXYZ(p,a.x,a.y,a.z),n.setXYZ(m,l.x,l.y,l.z),n.setXYZ(y,h.x,h.y,h.z)}else for(let o=0,d=e.count;o<d;o+=3)i.fromBufferAttribute(e,o+0),r.fromBufferAttribute(e,o+1),c.fromBufferAttribute(e,o+2),f.subVectors(c,r),u.subVectors(i,r),f.cross(u),n.setXYZ(o+0,f.x,f.y,f.z),n.setXYZ(o+1,f.x,f.y,f.z),n.setXYZ(o+2,f.x,f.y,f.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)ze.fromBufferAttribute(t,e),ze.normalize(),t.setXYZ(e,ze.x,ze.y,ze.z)}toNonIndexed(){function t(a,l){let h=a.array,f=a.itemSize,u=a.normalized,o=new h.constructor(l.length*f),d=0,p=0;for(let m=0,y=l.length;m<y;m++){a.isInterleavedBufferAttribute?d=l[m]*a.data.stride+a.offset:d=l[m]*f;for(let g=0;g<f;g++)o[p++]=h[d++]}return new vi(o,f,u)}if(this.index===null)return Ve("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let a in i){let l=i[a],h=t(l,n);e.setAttribute(a,h)}let r=this.morphAttributes;for(let a in r){let l=[],h=r[a];for(let f=0,u=h.length;f<u;f++){let o=h[f],d=t(o,n);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let c=this.groups;for(let a=0,l=c.length;a<l;a++){let h=c[a];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let h=n[l];t.data.attributes[l]=h.toJSON(t.data)}let i={},r=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],f=[];for(let u=0,o=h.length;u<o;u++){let d=h[u];f.push(d.toJSON(t.data))}f.length>0&&(i[l]=f,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let c=this.groups;c.length>0&&(t.data.groups=JSON.parse(JSON.stringify(c)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let h in i){let f=i[h];this.setAttribute(h,f.clone(e))}let r=t.morphAttributes;for(let h in r){let f=[],u=r[h];for(let o=0,d=u.length;o<d;o++)f.push(u[o].clone(e));this.morphAttributes[h]=f}this.morphTargetsRelative=t.morphTargetsRelative;let c=t.groups;for(let h=0,f=c.length;h<f;h++){let u=c[h];this.addGroup(u.start,u.count,u.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var ko=class s extends No{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let r=[],c=[];a(i),h(n),f(),this.setAttribute("position",new os(r,3)),this.setAttribute("normal",new os(r.slice(),3)),this.setAttribute("uv",new os(c,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function a(b){let _=new q,v=new q,x=new q;for(let M=0;M<e.length;M+=3)d(e[M+0],_),d(e[M+1],v),d(e[M+2],x),l(_,v,x,b)}function l(b,_,v,x){let M=x+1,T=[];for(let S=0;S<=M;S++){T[S]=[];let w=b.clone().lerp(v,S/M),A=_.clone().lerp(v,S/M),C=M-S;for(let E=0;E<=C;E++)E===0&&S===M?T[S][E]=w:T[S][E]=w.clone().lerp(A,E/C)}for(let S=0;S<M;S++)for(let w=0;w<2*(M-S)-1;w++){let A=Math.floor(w/2);w%2===0?(o(T[S][A+1]),o(T[S+1][A]),o(T[S][A])):(o(T[S][A+1]),o(T[S+1][A+1]),o(T[S+1][A]))}}function h(b){let _=new q;for(let v=0;v<r.length;v+=3)_.x=r[v+0],_.y=r[v+1],_.z=r[v+2],_.normalize().multiplyScalar(b),r[v+0]=_.x,r[v+1]=_.y,r[v+2]=_.z}function f(){let b=new q;for(let _=0;_<r.length;_+=3){b.x=r[_+0],b.y=r[_+1],b.z=r[_+2];let v=y(b)/2/Math.PI+.5,x=g(b)/Math.PI+.5;c.push(v,1-x)}p(),u()}function u(){for(let b=0;b<c.length;b+=6){let _=c[b+0],v=c[b+2],x=c[b+4],M=Math.max(_,v,x),T=Math.min(_,v,x);M>.9&&T<.1&&(_<.2&&(c[b+0]+=1),v<.2&&(c[b+2]+=1),x<.2&&(c[b+4]+=1))}}function o(b){r.push(b.x,b.y,b.z)}function d(b,_){let v=b*3;_.x=t[v+0],_.y=t[v+1],_.z=t[v+2]}function p(){let b=new q,_=new q,v=new q,x=new q,M=new He,T=new He,S=new He;for(let w=0,A=0;w<r.length;w+=9,A+=6){b.set(r[w+0],r[w+1],r[w+2]),_.set(r[w+3],r[w+4],r[w+5]),v.set(r[w+6],r[w+7],r[w+8]),M.set(c[A+0],c[A+1]),T.set(c[A+2],c[A+3]),S.set(c[A+4],c[A+5]),x.copy(b).add(_).add(v).divideScalar(3);let C=y(x);m(M,A+0,b,C),m(T,A+2,_,C),m(S,A+4,v,C)}}function m(b,_,v,x){x<0&&b.x===1&&(c[_]=b.x-1),v.x===0&&v.z===0&&(c[_]=x/2/Math.PI+.5)}function y(b){return Math.atan2(b.z,-b.x)}function g(b){return Math.atan2(-b.y,Math.sqrt(b.x*b.x+b.z*b.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.vertices,t.indices,t.radius,t.detail)}};var Ur=class s extends ko{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}};function a0(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(Wl(i))i.isRenderTargetTexture?(Ve("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(Wl(i[0])){let r=[];for(let c=0,a=i.length;c<a;c++)r[c]=i[c].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function hn(s){let t={};for(let e=0;e<s.length;e++){let n=a0(s[e]);for(let i in n)t[i]=n[i]}return t}function Wl(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function Ys(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function Mo(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var Ui=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let c;e:{i:if(!(t<i)){for(let a=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=e[++n],t<i)break t}c=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=e[--n-1],t>=r)break t}c=n,n=0;break e}break n}for(;n<c;){let a=n+c>>>1;t<e[a]?c=a:n=a+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let c=0;c!==i;++c)e[c]=n[r+c];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Uo=class extends Ui{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:oc,endingEnd:oc}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,c=t+1,a=i[r],l=i[c];if(a===void 0)switch(this.getSettings_().endingStart){case ac:r=t,a=2*e-n;break;case cc:r=i.length-2,a=e+i[r]-i[r+1];break;default:r=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case ac:c=t,l=2*n-e;break;case cc:c=1,l=n+i[1]-i[0];break;default:c=t-1,l=e}let h=(n-e)*.5,f=this.valueSize;this._weightPrev=h/(e-a),this._weightNext=h/(l-n),this._offsetPrev=r*f,this._offsetNext=c*f}interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=this._offsetPrev,u=this._offsetNext,o=this._weightPrev,d=this._weightNext,p=(n-e)/(i-e),m=p*p,y=m*p,g=-o*y+2*o*m-o*p,b=(1+o)*y+(-1.5-2*o)*m+(-.5+o)*p+1,_=(-1-d)*y+(1.5+d)*m+.5*p,v=d*y-d*m;for(let x=0;x!==a;++x)r[x]=g*c[f+x]+b*c[h+x]+_*c[l+x]+v*c[u+x];return r}},Bo=class extends Ui{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=(n-e)/(i-e),u=1-f;for(let o=0;o!==a;++o)r[o]=c[h+o]*u+c[l+o]*f;return r}},Oo=class extends Ui{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},zo=class extends Ui{interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,f=this.inTangents,u=this.outTangents;if(!f||!u){let p=(n-e)/(i-e),m=1-p;for(let y=0;y!==a;++y)r[y]=c[h+y]*m+c[l+y]*p;return r}let o=a*2,d=t-1;for(let p=0;p!==a;++p){let m=c[h+p],y=c[l+p],g=d*o+p*2,b=u[g],_=u[g+1],v=t*o+p*2,x=f[v],M=f[v+1],T=Tf(n,e,b,x,i);r[p]=c0(T,m,_,M,y)}return r}};function c0(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function wf(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function Tf(s,t,e,n,i){let r=(s-t)/(i-t);for(let c=0;c<8;c++){let a=c0(r,t,e,n,i)-s;if(Math.abs(a)<1e-10)break;let l=wf(r,t,e,n,i);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}var Fn=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Ys(e,this.TimeBufferType),this.values=Ys(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Ys(t.times,Array),values:Ys(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),Mo(t.settings)&&(n.settings={inTangents:Ys(t.settings.inTangents,Array),outTangents:Ys(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Oo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Bo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Uo(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new zo(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case kr:e=this.InterpolantFactoryMethodDiscrete;break;case Ao:e=this.InterpolantFactoryMethodLinear;break;case So:e=this.InterpolantFactoryMethodSmooth;break;case rc:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Ve("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return kr;case this.InterpolantFactoryMethodLinear:return Ao;case this.InterpolantFactoryMethodSmooth:return So;case this.InterpolantFactoryMethodBezier:return rc}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;Mo(this.settings)&&(Xl(this.settings.inTangents,t),Xl(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;Mo(this.settings)&&(ql(this.settings.inTangents,t),ql(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,c=i-1;for(;r!==i&&n[r]<t;)++r;for(;c!==-1&&n[c]>e;)--c;if(++c,r!==0||c!==i){r>=c&&(c=Math.max(c,1),r=c-1);let a=this.getValueSize();this.times=n.slice(r,c),this.values=this.values.slice(r*a,c*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(xe("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&(xe("KeyframeTrack: Track is empty.",this),t=!1);let c=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){xe("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(c!==null&&c>l){xe("KeyframeTrack: Out of order keys.",this,a,l,c),t=!1;break}c=l}if(i!==void 0&&of(i))for(let a=0,l=i.length;a!==l;++a){let h=i[a];if(isNaN(h)){xe("KeyframeTrack: Value is not a valid number.",this,a,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===So,r=t.length-1,c=1;for(let a=1;a<r;++a){let l=!1,h=t[a],f=t[a+1];if(h!==f&&(a!==1||h!==t[0]))if(i)l=!0;else{let u=a*n,o=u-n,d=u+n;for(let p=0;p!==n;++p){let m=e[u+p];if(m!==e[o+p]||m!==e[d+p]){l=!0;break}}}if(l){if(a!==c){t[c]=t[a];let u=a*n,o=c*n;for(let d=0;d!==n;++d)e[o+d]=e[u+d]}++c}}if(r>0){t[c]=t[r];for(let a=r*n,l=c*n,h=0;h!==n;++h)e[l+h]=e[a+h];++c}return c!==t.length?(this.times=t.slice(0,c),this.values=e.slice(0,c*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,Mo(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Xl(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function ql(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}Fn.prototype.ValueTypeName="";Fn.prototype.TimeBufferType=Float32Array;Fn.prototype.ValueBufferType=Float32Array;Fn.prototype.DefaultInterpolation=Ao;var Bi=class extends Fn{constructor(t,e,n){super(t,e,n)}};Bi.prototype.ValueTypeName="bool";Bi.prototype.ValueBufferType=Array;Bi.prototype.DefaultInterpolation=kr;Bi.prototype.InterpolantFactoryMethodLinear=void 0;Bi.prototype.InterpolantFactoryMethodSmooth=void 0;var Vo=class extends Fn{constructor(t,e,n,i){super(t,e,n,i)}};Vo.prototype.ValueTypeName="color";var Ho=class extends Fn{constructor(t,e,n,i){super(t,e,n,i)}};Ho.prototype.ValueTypeName="number";var Go=class extends Ui{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=(n-e)/(i-e),h=t*a;for(let f=h+a;h!==f;h+=4)Mi.slerpFlat(r,0,c,h-a,c,h,l);return r}},Br=class extends Fn{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new Go(this.times,this.values,this.getValueSize(),t)}};Br.prototype.ValueTypeName="quaternion";Br.prototype.InterpolantFactoryMethodSmooth=void 0;var Oi=class extends Fn{constructor(t,e,n){super(t,e,n)}};Oi.prototype.ValueTypeName="string";Oi.prototype.ValueBufferType=Array;Oi.prototype.DefaultInterpolation=kr;Oi.prototype.InterpolantFactoryMethodLinear=void 0;Oi.prototype.InterpolantFactoryMethodSmooth=void 0;var Wo=class extends Fn{constructor(t,e,n,i){super(t,e,n,i)}};Wo.prototype.ValueTypeName="vector";var Xo=class{constructor(t,e,n){let i=this,r=!1,c=0,a=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(f){a++,r===!1&&i.onStart!==void 0&&i.onStart(f,c,a),r=!0},this.itemEnd=function(f){c++,i.onProgress!==void 0&&i.onProgress(f,c,a),c===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(f){i.onError!==void 0&&i.onError(f)},this.resolveURL=function(f){return f=f.normalize("NFC"),l?l(f):f},this.setURLModifier=function(f){return l=f,this},this.addHandler=function(f,u){return h.push(f,u),this},this.removeHandler=function(f){let u=h.indexOf(f);return u!==-1&&h.splice(u,2),this},this.getHandler=function(f){for(let u=0,o=h.length;u<o;u+=2){let d=h[u],p=h[u+1];if(d.global&&(d.lastIndex=0),d.test(f))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},l0=new Xo,qo=class{constructor(t){this.manager=t!==void 0?t:l0,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};qo.DEFAULT_MATERIAL_NAME="__DEFAULT";var Tc="\\[\\]\\.:\\/",Af=new RegExp("["+Tc+"]","g"),Ac="[^"+Tc+"]",Ef="[^"+Tc.replace("\\.","")+"]",Pf=/((?:WC+[\/:])*)/.source.replace("WC",Ac),Cf=/(WCOD+)?/.source.replace("WCOD",Ef),Rf=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ac),If=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ac),Lf=new RegExp("^"+Pf+Cf+Rf+If+"$"),Df=["material","materials","bones","map"],dc=class{constructor(t,e,n){let i=n||pe.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},pe=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Af,"")}static parseTrackName(t){let e=Lf.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);Df.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let c=0;c<r.length;c++){let a=r[c];if(a.name===e||a.uuid===e)return a;let l=n(a.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Ve("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let h=e.objectIndex;switch(n){case"materials":if(!t.material){xe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){xe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){xe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let f=0;f<t.length;f++)if(t[f].name===h){h=f;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){xe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){xe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){xe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(h!==void 0){if(t[h]===void 0){xe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let c=t[i];if(c===void 0){let h=e.nodeName;xe("PropertyBinding: Trying to update property for track: "+h+"."+i+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){xe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){xe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=c,this.propertyIndex=r}else c.fromArray!==void 0&&c.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=c):Array.isArray(c)?(l=this.BindingType.EntireArray,this.resolvedProperty=c):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};pe.Composite=dc;pe.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};pe.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};pe.prototype.GetterByBindingType=[pe.prototype._getValue_direct,pe.prototype._getValue_array,pe.prototype._getValue_arrayElement,pe.prototype._getValue_toArray];pe.prototype.SetterByBindingTypeAndVersioning=[[pe.prototype._setValue_direct,pe.prototype._setValue_direct_setNeedsUpdate,pe.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[pe.prototype._setValue_array,pe.prototype._setValue_array_setNeedsUpdate,pe.prototype._setValue_array_setMatrixWorldNeedsUpdate],[pe.prototype._setValue_arrayElement,pe.prototype._setValue_arrayElement_setNeedsUpdate,pe.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[pe.prototype._setValue_fromArray,pe.prototype._setValue_fromArray_setNeedsUpdate,pe.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var b2=new Float32Array(1);var pc=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Ve("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var Nf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,kf=`#ifdef USE_ALPHAHASH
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
#endif`,Uf=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Bf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Of=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,zf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Vf=`#ifdef USE_AOMAP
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
#endif`,Hf=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Gf=`#ifdef USE_BATCHING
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
#endif`,Wf=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Xf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,qf=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Yf=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,Zf=`#ifdef USE_IRIDESCENCE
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
#endif`,jf=`#ifdef USE_BUMPMAP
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
#endif`,Jf=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Kf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,$f=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Qf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,td=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,ed=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,nd=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,id=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,sd=`#define PI 3.141592653589793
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
} // validated`,rd=`vec3 transformedNormal = objectNormal;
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
#endif`,od=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,ad=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,cd=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,ld=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,hd="gl_FragColor = linearToOutputTexel( gl_FragColor );",ud=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,fd=`#ifdef USE_ENVMAP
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
#endif`,dd=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,pd=`#ifdef USE_ENVMAP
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
#endif`,md=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,gd=`#ifdef USE_ENVMAP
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
#endif`,yd=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,xd=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,bd=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,_d=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,vd=`#ifdef USE_GRADIENTMAP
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
}`,Md=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Sd=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,wd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Td=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,Ad=`#ifdef USE_ENVMAP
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
#endif`,Ed=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Pd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Cd=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Rd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Id=`PhysicalMaterial material;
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
#endif`,Ld=`uniform sampler2D dfgLUT;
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
}`,Dd=`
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
#endif`,Fd=`#if defined( RE_IndirectDiffuse )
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
#endif`,Nd=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,kd=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Ud=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Bd=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Od=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,zd=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Vd=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Hd=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Gd=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Wd=`#if defined( USE_POINTS_UV )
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
#endif`,Xd=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,qd=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Yd=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Zd=`#if defined( USE_MORPHCOLORS )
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
#endif`,jd=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Jd=`#ifdef USE_MORPHTARGETS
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
#endif`,Kd=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,$d=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Qd=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,tp=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ep=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,np=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,ip=`#ifdef USE_NORMALMAP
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
#endif`,sp=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,rp=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,op=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ap=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,cp=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,lp=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,hp=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,up=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,fp=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dp=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,pp=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,mp=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,gp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,yp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,xp=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,bp=`float getShadowMask() {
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
}`,_p=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,vp=`#ifdef USE_SKINNING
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
#endif`,Mp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Sp=`#ifdef USE_SKINNING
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
#endif`,wp=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Tp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Ap=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Ep=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Pp=`#ifdef USE_TRANSMISSION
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
#endif`,Cp=`#ifdef USE_TRANSMISSION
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
#endif`,Rp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ip=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Lp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Dp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Fp=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Np=`uniform sampler2D t2D;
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
}`,kp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Up=`uniform float backgroundBlurriness;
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
}`,Bp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Op=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zp=`#include <common>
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
}`,Vp=`#if DEPTH_PACKING == 3200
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
}`,Hp=`#define DISTANCE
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
}`,Gp=`#define DISTANCE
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
}`,Wp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Xp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,qp=`uniform float scale;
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
}`,Yp=`uniform vec3 diffuse;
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
}`,Zp=`#include <common>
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
}`,jp=`uniform vec3 diffuse;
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
}`,Jp=`#define LAMBERT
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
}`,Kp=`#define LAMBERT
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
}`,$p=`#define MATCAP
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
}`,Qp=`#define MATCAP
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
}`,tm=`#define NORMAL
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
}`,em=`#define NORMAL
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
}`,nm=`#define PHONG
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
}`,im=`#define PHONG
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
}`,sm=`#define STANDARD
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
}`,rm=`#define STANDARD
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
}`,om=`#define TOON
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
}`,am=`#define TOON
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
}`,cm=`uniform float size;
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
}`,lm=`uniform vec3 diffuse;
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
}`,hm=`#include <common>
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
}`,um=`uniform vec3 color;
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
}`,fm=`uniform float rotation;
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
}`,dm=`uniform vec3 diffuse;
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
}`,zt={alphahash_fragment:Nf,alphahash_pars_fragment:kf,alphamap_fragment:Uf,alphamap_pars_fragment:Bf,alphatest_fragment:Of,alphatest_pars_fragment:zf,aomap_fragment:Vf,aomap_pars_fragment:Hf,batching_pars_vertex:Gf,batching_vertex:Wf,begin_vertex:Xf,beginnormal_vertex:qf,bsdfs:Yf,iridescence_fragment:Zf,bumpmap_pars_fragment:jf,clipping_planes_fragment:Jf,clipping_planes_pars_fragment:Kf,clipping_planes_pars_vertex:$f,clipping_planes_vertex:Qf,color_fragment:td,color_pars_fragment:ed,color_pars_vertex:nd,color_vertex:id,common:sd,defaultnormal_vertex:rd,displacementmap_pars_vertex:od,displacementmap_vertex:ad,emissivemap_fragment:cd,emissivemap_pars_fragment:ld,colorspace_fragment:hd,colorspace_pars_fragment:ud,envmap_fragment:fd,envmap_common_pars_fragment:dd,envmap_pars_fragment:pd,envmap_pars_vertex:md,envmap_physical_pars_fragment:Ad,envmap_vertex:gd,fog_vertex:yd,fog_pars_vertex:xd,fog_fragment:bd,fog_pars_fragment:_d,gradientmap_pars_fragment:vd,lightmap_pars_fragment:Md,lights_lambert_fragment:Sd,lights_lambert_pars_fragment:wd,lights_pars_begin:Td,lights_toon_fragment:Ed,lights_toon_pars_fragment:Pd,lights_phong_fragment:Cd,lights_phong_pars_fragment:Rd,lights_physical_fragment:Id,lights_physical_pars_fragment:Ld,lights_fragment_begin:Dd,lights_fragment_maps:Fd,lights_fragment_end:Nd,lightprobes_pars_fragment:kd,logdepthbuf_fragment:Ud,logdepthbuf_pars_fragment:Bd,logdepthbuf_pars_vertex:Od,logdepthbuf_vertex:zd,map_fragment:Vd,map_pars_fragment:Hd,map_particle_fragment:Gd,map_particle_pars_fragment:Wd,metalnessmap_fragment:Xd,metalnessmap_pars_fragment:qd,morphinstance_vertex:Yd,morphcolor_vertex:Zd,morphnormal_vertex:jd,morphtarget_pars_vertex:Jd,morphtarget_vertex:Kd,normal_fragment_begin:$d,normal_fragment_maps:Qd,normal_pars_fragment:tp,normal_pars_vertex:ep,normal_vertex:np,normalmap_pars_fragment:ip,clearcoat_normal_fragment_begin:sp,clearcoat_normal_fragment_maps:rp,clearcoat_pars_fragment:op,iridescence_pars_fragment:ap,opaque_fragment:cp,packing:lp,premultiplied_alpha_fragment:hp,project_vertex:up,dithering_fragment:fp,dithering_pars_fragment:dp,roughnessmap_fragment:pp,roughnessmap_pars_fragment:mp,shadowmap_pars_fragment:gp,shadowmap_pars_vertex:yp,shadowmap_vertex:xp,shadowmask_pars_fragment:bp,skinbase_vertex:_p,skinning_pars_vertex:vp,skinning_vertex:Mp,skinnormal_vertex:Sp,specularmap_fragment:wp,specularmap_pars_fragment:Tp,tonemapping_fragment:Ap,tonemapping_pars_fragment:Ep,transmission_fragment:Pp,transmission_pars_fragment:Cp,uv_pars_fragment:Rp,uv_pars_vertex:Ip,uv_vertex:Lp,worldpos_vertex:Dp,background_vert:Fp,background_frag:Np,backgroundCube_vert:kp,backgroundCube_frag:Up,cube_vert:Bp,cube_frag:Op,depth_vert:zp,depth_frag:Vp,distance_vert:Hp,distance_frag:Gp,equirect_vert:Wp,equirect_frag:Xp,linedashed_vert:qp,linedashed_frag:Yp,meshbasic_vert:Zp,meshbasic_frag:jp,meshlambert_vert:Jp,meshlambert_frag:Kp,meshmatcap_vert:$p,meshmatcap_frag:Qp,meshnormal_vert:tm,meshnormal_frag:em,meshphong_vert:nm,meshphong_frag:im,meshphysical_vert:sm,meshphysical_frag:rm,meshtoon_vert:om,meshtoon_frag:am,points_vert:cm,points_frag:lm,shadow_vert:hm,shadow_frag:um,sprite_vert:fm,sprite_frag:dm},ot={common:{diffuse:{value:new Ge(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Dt},alphaMap:{value:null},alphaMapTransform:{value:new Dt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Dt}},envmap:{envMap:{value:null},envMapRotation:{value:new Dt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Dt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Dt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Dt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Dt},normalScale:{value:new He(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Dt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Dt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Dt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Dt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ge(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ge(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Dt},alphaTest:{value:0},uvTransform:{value:new Dt}},sprite:{diffuse:{value:new Ge(16777215)},opacity:{value:1},center:{value:new He(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Dt},alphaMap:{value:null},alphaMapTransform:{value:new Dt},alphaTest:{value:0}}},h0={basic:{uniforms:hn([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.fog]),vertexShader:zt.meshbasic_vert,fragmentShader:zt.meshbasic_frag},lambert:{uniforms:hn([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,ot.lights,{emissive:{value:new Ge(0)},envMapIntensity:{value:1}}]),vertexShader:zt.meshlambert_vert,fragmentShader:zt.meshlambert_frag},phong:{uniforms:hn([ot.common,ot.specularmap,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,ot.lights,{emissive:{value:new Ge(0)},specular:{value:new Ge(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:zt.meshphong_vert,fragmentShader:zt.meshphong_frag},standard:{uniforms:hn([ot.common,ot.envmap,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.roughnessmap,ot.metalnessmap,ot.fog,ot.lights,{emissive:{value:new Ge(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag},toon:{uniforms:hn([ot.common,ot.aomap,ot.lightmap,ot.emissivemap,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.gradientmap,ot.fog,ot.lights,{emissive:{value:new Ge(0)}}]),vertexShader:zt.meshtoon_vert,fragmentShader:zt.meshtoon_frag},matcap:{uniforms:hn([ot.common,ot.bumpmap,ot.normalmap,ot.displacementmap,ot.fog,{matcap:{value:null}}]),vertexShader:zt.meshmatcap_vert,fragmentShader:zt.meshmatcap_frag},points:{uniforms:hn([ot.points,ot.fog]),vertexShader:zt.points_vert,fragmentShader:zt.points_frag},dashed:{uniforms:hn([ot.common,ot.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:zt.linedashed_vert,fragmentShader:zt.linedashed_frag},depth:{uniforms:hn([ot.common,ot.displacementmap]),vertexShader:zt.depth_vert,fragmentShader:zt.depth_frag},normal:{uniforms:hn([ot.common,ot.bumpmap,ot.normalmap,ot.displacementmap,{opacity:{value:1}}]),vertexShader:zt.meshnormal_vert,fragmentShader:zt.meshnormal_frag},sprite:{uniforms:hn([ot.sprite,ot.fog]),vertexShader:zt.sprite_vert,fragmentShader:zt.sprite_frag},background:{uniforms:{uvTransform:{value:new Dt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:zt.background_vert,fragmentShader:zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Dt}},vertexShader:zt.backgroundCube_vert,fragmentShader:zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:zt.cube_vert,fragmentShader:zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:zt.equirect_vert,fragmentShader:zt.equirect_frag},distance:{uniforms:hn([ot.common,ot.displacementmap,{referencePosition:{value:new q},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:zt.distance_vert,fragmentShader:zt.distance_frag},shadow:{uniforms:hn([ot.lights,ot.fog,{color:{value:new Ge(0)},opacity:{value:1}}]),vertexShader:zt.shadow_vert,fragmentShader:zt.shadow_frag}};h0.physical={uniforms:hn([h0.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Dt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Dt},clearcoatNormalScale:{value:new He(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Dt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Dt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Dt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Dt},sheen:{value:0},sheenColor:{value:new Ge(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Dt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Dt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Dt},transmissionSamplerSize:{value:new He},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Dt},attenuationDistance:{value:0},attenuationColor:{value:new Ge(0)},specularColor:{value:new Ge(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Dt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Dt},anisotropyVector:{value:new He},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Dt}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag};var pm=new Dt;pm.set(-1,0,0,0,1,0,0,0,1);var Yv={[mc]:"LINEAR_TONE_MAPPING",[gc]:"REINHARD_TONE_MAPPING",[yc]:"CINEON_TONE_MAPPING",[xc]:"ACES_FILMIC_TONE_MAPPING",[_c]:"AGX_TONE_MAPPING",[vc]:"NEUTRAL_TONE_MAPPING",[bc]:"CUSTOM_TONE_MAPPING"};var Zv=new Float32Array(16),jv=new Float32Array(9),Jv=new Float32Array(4);var Kv={[mc]:"Linear",[gc]:"Reinhard",[yc]:"Cineon",[xc]:"ACESFilmic",[_c]:"AgX",[vc]:"Neutral",[bc]:"Custom"};var $v={[Yl]:"SHADOWMAP_TYPE_PCF",[Zl]:"SHADOWMAP_TYPE_VSM"};var Qv={[$l]:"ENVMAP_MODE_REFRACTION"};var tM={[jl]:"ENVMAP_BLENDING_MULTIPLY",[Jl]:"ENVMAP_BLENDING_MIX",[Kl]:"ENVMAP_BLENDING_ADD"};var mm=new Dt;mm.set(-1,0,0,0,1,0,0,0,1);var eM=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);function Ft(s){let t={},e={},n={};for(let i of Object.keys(s)){let[r,c,a,l,h,f,u]=s[i];t[i]=r,e[i]=[c,a,l,h,f],n[i]=u}return{controls:e,defaults:t,advice:n}}var Ec=Ft({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),gm={...Ec.defaults,worksEnabled:!1,worksDivider:!0},oM=["worksEnabled","worksDivider",...Object.keys(Ec.controls)],Zo=2.2;var jo=1.4,Ks=24;function Js(s,t,e){return{name:s,description:t,patch:{...Ec.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var aM=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...gm,worksEnabled:!0}},Js("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),Js("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),Js("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),Js("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),Js("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),Js("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var ym=.08,cM=1+ym,lM=1.5*Math.sqrt(3);var yM=Ft({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var Sm={time:1e9,gate:Zo,head:Zo,level:jo,supply:Ks,sluice:Ks,spill:Ks,arrival:Ks,outlet:500,bypass:1e6,overflow:1e6,storage:Zo*650,basin:jo*950,initial:1e9,supplied:1e12,drained:1e12},RM=Object.keys(Sm);var wm=Ft({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),$s={...wm.defaults,floodEnabled:!1},kM={"Still pool":$s,"Spring thaw":{...$s,floodEnabled:!0},"Flash flood":{...$s,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...$s,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...$s,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...$s,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};var Tm=36;var UM=2*Tm;function u0(s){let t=new Map,e=new q;for(let{start:n,base:i,count:r}of s.meshes){let c=new ui;for(let a=i;a<i+r;a++)c.expandByPoint(e.fromArray(s.vertices,a*8));t.set(n,c)}return t}var XM=Ft({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[1,"Clear natural banks",0,1,1,"","Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function Jo(s){return!s.hallBypass&&s.hallBays>0&&s.hallCut>0}var ZM=Ft({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function Cc(s){return s.machineIris>0||s.machineHoist>0||s.machinePylons>0||s.machineRobot>0||s.machineHull>0||Math.max(s.machineRibs,s.machinePods,s.machineArms,s.machineBays,s.machineCrew,s.machineLab,s.machineCables,s.machineWeld,s.machineCranes)>=.5}function zi(s){return s.machineCut>0&&Cc(s)}function Or(s){let t=Math.min(5.35,s.machineWidth-1.1);return s.machineWidth-1.2-(t-1.2)*(s.machineReach-.1)/.9}function f0(s){let t=s.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function d0(s){let t=s.machineRobot/3.2,e=-.72-Math.max(.56*s.machineWidth,1.28*t+.6),n=s.machineZ+s.machineRobotZ;return{x:e,z:n,reach:t,elbow:[e+.69*t,.48+1.94*t,n+.26*t]}}function p0(s){return{y:Math.max(.34,s.machineLift-1.72),z:s.machineZ+.19}}var QM=Ft({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),Am={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},Rc=Object.keys(Am);function m0(s){return Rc[s]==="cornice"?2:1}var Qs=6+2/256,tr=6+3/256;function g0(s,t,e,n){let i=Rc.indexOf(t),r=i<<21,c=m0(i);function a(h,f,u,o){let d=Math.round(1023*(.5+c*(f/e-.5))),p=Math.round(1023*(.5+c*(u/n-.5)));return[h,r|+o<<20|p<<10|d]}function l(h,f,u){let o=[h[1],f[1],u[1]];h[2]&&f[2]&&u[2]?s(h[0],f[0],u[0],tr,o,h[2],f[2],u[2]):s(h[0],f[0],u[0],tr,o)}return{draw:l,vertex:a}}var Em={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function hs(s,t,e){let{image:n,bounds:i,size:r,outline:c}=Em[t],{vertex:a,draw:l}=g0(s,t,...n),[h,f,u,o]=i,[d,p,m]=r,y=(h+u)/2,g=(f+o)/2,b=a(e(0,0,m),y,g,!0);if(t==="ship"){let x=c.map(([C,E],R)=>{let P=d*(C-y)/(u-h),I=p*(g-E)/(o-f),L=1/Math.max(Math.abs(P)/.74,Math.abs(I)/.56),F=Math.sin(4.78*R);return[e(P,I,.003),e(P*1.015,I*1.015,.004),e(P*1.027,I*1.027,.016+F*.002),e(P*1.043,I*1.043,.024),e(P*1.102,I*1.102,.021+F*.002),e(P*L*.9,I*L*.9,.003),e(P*L,I*L,-.003)]}),M=e(0,0,0)[2]-e(0,1,0)[2],T=1/Math.hypot(1,M),S=[0,M*T,T],w=[.39,.48,.81,.92,.94,.96,.96],A=x.at(-1);for(let C of x){for(let E=1;E<C.length;E++){let R=A?.[E-1],P=C[E-1],I=C[E],L=A?.[E],F=w[E-1],N=w[E];if(!R||!P||!I||!L||!F||!N)continue;let k=E>=4?S:void 0;s(R,P,I,Qs,[F,F,N],k),s(R,I,L,Qs,[F,N,N],k)}A=C}}let _=c.map(([x,M],T)=>{let S=d*(x-y)/(u-h),w=p*(g-M)/(o-f),A=Math.sin(7.51*T+.42),C=.971+.012*A;return[a(e(S*C,w*C,m),y+C*(x-y),g+C*(M-g),!0),a(e(S,w,m-Math.min(m*.63,.016-A*.006)),x,M,!1),a(e(1.013*S,1.013*w,-.007),x,M,!1)]}),v=_.at(-1);for(let x of _)v&&(l(b,x[0],v[0]),l(v[0],x[0],x[1]),l(v[0],x[1],v[1]),l(v[1],x[1],x[2]),l(v[1],x[2],v[2])),v=x}function y0(s,t,e){let{vertex:n,draw:i}=g0(s,"column",397,624),r=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],c=e?8:14,a=[];for(let[l,[h,f,u,o]]of r.entries()){let d=1.734*(.5-(h-37)/551),p=l===0||l===r.length-1,m=n(t(0,d,0),(f+u)/2,h,!1),y=[];for(let g=0;g<=c;g++){let b=(g/c-.5)*Math.PI,_=Math.sin(b),v=f+(u-f)*(_+1)*.5,x=t(o*_,d,o*Math.cos(b)),M=n(x,v,h,!p&&g>0&&g<c),T=x[0]-m[0][0],S=x[2]-m[0][2],w=1/Math.hypot(T,S);M[2]=[T*w,0,S*w];let A=y[g-1],C=a[g],E=a[g-1];A&&C&&E&&(i(E,A,M),i(E,M,C)),A&&p&&(l===0?i(m,[A[0],A[1]],[M[0],M[1]]):i(m,[M[0],M[1]],[A[0],A[1]])),y.push(M)}a=y}}var Wn=s=>[50,`Macro ${s}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],Pm=Ft({macro1:Wn(1),macro2:Wn(2),macro3:Wn(3),macro4:Wn(4),macro5:Wn(5),macro6:Wn(6),macro7:Wn(7),macro8:Wn(8),macro9:Wn(9),macro10:Wn(10),macro11:Wn(11),macro12:Wn(12)});var Cm=Object.keys(Pm.controls);function Ko(s,t,e=31){return s.macroMap.some(({targets:n},i)=>{let r=s.routes[Cm[i]];return r&&(r&e)!==0&&n.some(({key:c})=>t(c))})}function Ic(s){return s.vineDensity>0||s.vineDrop>0||!!s.routes.vineDensity||!!s.routes.vineDrop||Ko(s,t=>t==="vineDensity"||t==="vineDrop")}function Lc(s,t,e,n){let i=307+Math.round(t.terrainSeed)*1664525,r=()=>(i=Math.imul(i,1664525)+1013904223>>>0,i/4294967296),c=[],a=[],l=24,h=[e?90:340,e?128:435],f=[0,0],u=new q,o=new q,d=new q,p=t.region==="Power station";for(let b=0;b<s.length;b+=l){let _=s[b+6];if(_!==0&&_!==4&&Math.floor(_)!==6)continue;let v=_!==0,x=s[b+7];if(x<0||_===6.4375||_===tr||_===Qs||v&&p&&(Math.round(x)===4||Math.round(x)>=6)||s[b+5]<-.66||Math.abs(s[b+4])>.91||(u.fromArray(s,b),Math.abs(u.x)>18||u.z<-12||u.z>16||u.y>18))continue;o.fromArray(s,b+8),d.fromArray(s,b+16);let T=Math.min(u.y,o.y,d.y),S=Math.max(u.y,o.y,d.y);if(S<.47||S-T<.32)continue;let w=o.sub(u).cross(d.sub(u)).length()*.5;if(w<.036||w>130)continue;let A=Math.min(46,Math.floor(w*(v?2.1:.91)+r())),C=v?1:0,E=v?c:a,R=h[C];for(let P=0;P<A;P++){let I=f[C]+1;f[C]=I;let L=I<=R?I-1:Math.floor(I*r());L<R&&(E[L]=b)}}let m=b=>b.toArray(),y=new q(0,1,0);for(let b of[c,a]){let _=b===c;for(let v of b){let W=function($){let st=I?C.clone().addScaledVector(y,-$*Math.min(L,C.y-.02)):C.clone().lerp(E,F+N*$);return I?st.addScaledVector(T,.082*Math.sin(L*$*3.4+X)*$):st.lerp(w,Math.min(.25,.13/Math.max(.2,L))*(.5+.48*Math.sin(X+L*$*5))),st.addScaledVector(M,.021+.006*Math.cos(X+13*$)+(I?.14*$:0))};var g=W;let x=[0,8,16].map($=>new q().fromArray(s,v+$)).sort(($,st)=>$.y-st.y),M=new q().fromArray(s,v+3).normalize(),T=M.clone().cross(y).normalize(),S=x[0],w=x[1],A=x[2];if(p&&_&&Math.max(...x.map($=>Math.abs($.x)))<2.6&&A.y<6.2)continue;let C=S.clone().lerp(w,r()*.52),E=A.clone().lerp(w,r()*.44),R=r(),P=.002+.996*r(),I=r()<.37;if(E.y<.32||E.y<=C.y+.13)continue;C.y<.02&&C.lerp(E,(.02-C.y)/(E.y-C.y));let L=Math.min(C.distanceTo(E),.66+3.56*r());if(L<.16)continue;I&&C.copy(E);let F=I?0:r()*(1-L/C.distanceTo(E)),N=L/Math.max(.051,C.distanceTo(E)),k=Math.min(23,Math.ceil(L*6)+1),O=.006+.012*r(),U=(.58+.82*r())*(_?1.04:1),X=6.28*r(),J=W(0);for(let $=1;$<=k;$++){let st=$/k,Tt=W(st);if(Tt.y<0||J.y<0)break;let Xt=(_?2:0)+(I?4:0)+st*.949,ae=O*(1-.6*st),$t=m(J.clone().addScaledVector(T,-ae)),we=m(J.clone().addScaledVector(T,ae)),Pn=m(Tt.clone().addScaledVector(T,ae)),ti=m(Tt.clone().addScaledVector(T,-ae)),pn=m(J);n($t,we,Pn,13+P,Xt,pn),n($t,Pn,ti,13+P,Xt,pn);let Je=m(Tt);for(let rn=0;rn<(e?1:2);rn++){let on=T.clone().multiplyScalar(($+rn)%2===0?1:-1);on.addScaledVector(M,.22+r()*.76).addScaledVector(y,r()*1.32-.73).normalize();let At=U*(.096+.136*r())*(1-.39*st),Ot=on.clone().cross(M).normalize().multiplyScalar(At*(.29+.19*r())),he=m(Tt.clone().addScaledVector(on,At).addScaledVector(y,-.09*At)),ve=Tt.clone().addScaledVector(on,At*.41),Be=m(ve.clone().sub(Ot)),Ce=m(ve.clone().add(Ot)),an=m(ve.clone().addScaledVector(M,At*.158));n(Je,Be,an,14+P,Xt,Je),n(an,Be,he,14+P,Xt,Je),n(Je,an,Ce,14+P,Xt,Je),n(an,he,Ce,14+P,Xt,Je)}if(!e&&$%3===1&&R<.8){let rn=Tt.clone().addScaledVector(M,.092),on=m(rn);for(let At=0;At<5;At++){let Ot=ve=>m(rn.clone().addScaledVector(y,.042*Math.sin(ve)).addScaledVector(T,.042*Math.cos(ve)).addScaledVector(M,.025)),he=At*Math.PI*.4;n(on,Ot(he-.49),Ot(he+.49),15+P,Xt,Je)}}J=Tt}}}}var x0=Ft({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),Rm=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],gS=["weatherCycle",...Rm,"snowCover"],Im={weatherCycle:!1,...x0.defaults},yS={...x0.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};function Vi(s,t,e,n,i,r,c,a,l,h,f,u={}){return{...Im,weatherCycle:!0,weather:s,rain:t,wind:e,slant:n,mist:i,haze:r,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:c,stormHold:a,stormClear:l,stormBreak:h,stormPhase:f,...u}}var xS={"Passing shower":Vi("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),"Lake effect":Vi("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":Vi("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":Vi("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:Vi("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":Vi("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":Vi("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":Vi("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var vS=Ft({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss carpet",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss pile",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen colonies",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Dampness bias",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Overgrown structures",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Qo=128,Dc=48;function Fc(s){return s.branchCover>0||!!s.routes.branchCover||Ko(s,t=>t==="branchCover")}var $o=s=>Math.max(0,Math.min(1,s));function ta(s,t,e){let n=$o(1-t/3.1)*$o(1.8-Math.abs(s)/7.5),i=$o(1-((s+.72)**2+(e+2.64)**2)/61)*$o((8-t)/2);return Math.max(n,i)}var We=new q(-2.52,.68,4.32);var US=Ft({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function b0(s){return Array.from({length:Math.round(s.barrelCount)},(t,e)=>({x:s.barrelX+(e%2?1:-1)*s.barrelSpread,y:s.barrelDeck,z:s.barrelZ+Math.floor(e/2)*Math.max(s.barrelSpacing,1.06*s.barrelScale)}))}function ea(s){return!s.cityBasin&&s.citySluice>0}var Dm=[0,0,0,0];function na(s,t){if(!s.cityBasin)return Dm;let e=Math.abs(s.cityMotion),n=6,i=n*2+e*s.cityStop,c=(t*s.cityMotion%i+i)%i,a=Math.min(1,c/n),l=Math.max(0,(c-n-e*s.cityStop)/n),h=a-l,f=h*h*(3-2*h);return[Math.max(2.4+s.cityBasin,Math.floor((s.outfallCount-1)/2)*2.18+1.15),f,0,0]}var nt=-.72,dt=-3.26,Fm=Ft({resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),Nm={resortEnabled:!1,...Fm.defaults},VS=Object.keys(Nm);function ia(s){let t=!s.hallBypass&&s.hallBays>0,e=s.citySluice>0||s.cityBasin>0,n=s.cityBasin?na(s,0)[0]:1/0,i=!t&&!e&&s.region==="Power station",r=Math.min(s.resortWidth/2,t?s.hallWidth-Math.max(0,s.hallBeam*.5-.28):1/0,e?s.cityChannel-1.05:1/0,s.cityBasin?s.cityOpenSpan*.5-.39:1/0,i?3.56:1/0,s.stoneGateway?Math.max(1.5,s.stoneGateway*2.82):1/0),c=Math.max(i?1.68:0,s.cityBasin?2.84:0,s.stoneGateway?1.87+s.stoneGateway*1.57:0),a=Math.min(s.resortLength,s.basin-9.3,n-1.35-dt,t?s.hallBays*s.hallLength:1/0),l=dt+a,h=t?Math.max(s.hallDeck+.085,s.resortEdge):s.resortEdge,f=Math.min(s.resortDeck,t?s.hallWidth-r+.85:1/0,e?s.cityChannel-r-.2:1/0),u=Math.min(f,n-.7-l,t?s.hallBays*s.hallLength+.64-a:1/0),o=Math.min(s.resortRadius,a*.17,r*.57),d=Math.min(s.resortCoping,f-.04),p=Math.min(s.resortGrate,Math.max(0,f-d-.08)),m=t||f<2.8||s.resortRail>0?0:Math.min(Math.round(s.resortShades),Math.max(0,2*Math.floor((a-c)/3.55))),y=Math.min(s.depth-.35,s.depth*s.resortRise/100),g=Math.min(.355*s.resortSteps,a*.39);return{half:r,length:a,end:l,edge:h,deck:f,apron:u,radius:o,coping:d,grate:p,seats:m,rise:y,indoor:t,channel:e,service:c,stepRun:g}}function _0(s,t,e){let n=Math.max(t.radius,t.service)+.46,i=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,r=[],c=s.hallBeam*.5+.5,a=t.indoor&&t.half+.45>s.hallWidth+.18-s.hallBeam*.5;function l(o){return o<n||o>i||a&&Math.abs(o-Math.round(o/s.hallLength)*s.hallLength)<c-1e-6?!1:r.every(d=>Math.abs(o-d)>=1.04-1e-6)}if(t.indoor)for(let o=e>0?1:0;o<s.hallRails;o+=2){let d=(Math.floor(o/2)+.5)*s.hallLength;l(d)&&r.push(d)}let h=r.length,f=h?r[h-1]+.52:n-.46,u=Math.min(e<0?Math.ceil(s.resortLadders/2):Math.floor(s.resortLadders/2),Math.max(0,Math.floor((i+.46-f)/1.04)));for(let o=0;o<u;o++){let d=f+(i+.46-f)*(o+.5)/u,p=a?Math.round(d/s.hallLength)*s.hallLength:d,m=Math.sign(d-p)||1,y=[d,p+m*c,p-m*c].find(l);y!==void 0&&r.push(y)}return{places:r,count:r.length-h}}var HS=new Array(32).fill(0);function us(s){let t=s.resortEnabled?ia(s):void 0;if(Jo(s)){let n=s.hallWidth+2.5+s.hallLength*s.hallAisles+.14,i=dt-Math.max(3.2,s.hallPassages*s.hallLength+.14),r=dt+s.hallLength*s.hallBays+.85;return{pool:t,width:n,start:i,end:r}}if(!t)return null;let e=s.riverEnabled||s.region==="Power station"||t.channel?.05:t.indoor||s.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:dt-e,end:t.end+t.apron}}function v0(s,t,e,n,i,r,c,a){let l=1.24*(r+n*.09);if(e-l<s.start||e+l>s.end)return!1;let h=1.12*(n+Math.abs(c)*i),f=Math.max(a(e-l),a(e+l));return(t-h)*f>nt-s.width&&(t+h)*f<nt+s.width}function Nc(s,t,e,n){let i=1/0,r=-1/0,c=1/0,a=-1/0;for(let b=0;b<e;b++){let _=t[b];if(!_)return!1;let v=_[0]*n(_[2])-nt;i=Math.min(i,v),r=Math.max(r,v),c=Math.min(c,_[2]),a=Math.max(a,_[2])}if(i>=s.width||r<=-s.width||c>=s.end||a<=s.start)return!0;let l=Math.max(r,-i)-s.width,h=s.start-c,f=a-s.end,u=Math.max(l,h,f),o=u===l,d=o?r-i:a-c;if(u<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=o?r>-i?1:-1:u===h?-1:1,m=o?nt+p*s.width:p<0?s.start:s.end,y=Math.min(u,2),g=y/(y+d-u);for(let b=0;b<e;b++){let _=t[b];if(!_)return!1;let v=o?n(_[2]):1,x=o?0:2,M=(_[x]*v-m)*p;M>=y||(_[x]=(m+p*(y+(M-y)*g))/v)}return!0}var km={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},Um={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},M0={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},S0=[0,1,2,3,4,5,6,7].map(s=>[Math.cos(s*.25*Math.PI),Math.sin(s*.25*Math.PI)]);function er(s,t,e){return 1+(s-1)*Math.min(1,Math.max(0,(e-t)/6))}function nr(s,t,e){return t*er(s.opening,s.bankStart,e)}function fs(s,t,e,n,i,r=1,c,a=i&&us(i)){let l=Math.max(s.spacing,km[n]),h=n==="fern"||n==="fungus"||n==="grass",f=Um[n],u=n==="palm"?.73:n==="bamboo"?.16:n==="hemp"?.08:n==="poppy"?.055:.31,o,d=-1/0;for(let p=0;p<r;p++){let m=S0[p*3%8],y=p===0?0:Math.max(.16,l)*(.84+Math.floor((p-1)/8)*1.69),g=t+m[0]*y,b=e+m[1]*y,_=s.at(g,b);if(_<.054||_>f)continue;let v=s.samplePosition(g,b);if(a&&v.z>a.start-l&&v.z<a.end+l&&Math.abs(v.x-nt)<a.width+l){let R=a.pool;if(n!=="palm"||!R||R.indoor||R.deck<2.8||i?.resortRail||v.z<dt+R.service+.5||v.z>R.end-.5||Math.abs(v.x-nt)<R.half+R.deck*.7)continue;let P=v.x>nt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(P){let I=(R.length-R.service)/P;if(Math.abs((v.z-dt-R.service)/I%1-.5)*I<1.56)continue}}if(i?.fire&&Math.hypot(v.x-We.x,v.z-We.z)<(n==="palm"?2.9:1.84)||i?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||c?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<u**2))continue;let x=0,M=0,T=0,S=0;for(let[R,P]of S0){let I=s.at(g+R*l,b+P*l),L=(I-_)/l;I<-.05||Math.abs(L)>M0[n]+.51||(x++,T+=L*R,S+=L*P,M+=Math.abs(L))}if(x<(h?5:6))continue;T*=2/x,S*=2/x;let w=Math.hypot(T,S);if(w>M0[n])continue;let A=Math.exp(-_*(i?.plantLayout==="Waterside"?2.3:1.23)),C=h||i?.plantLayout==="Waterside"?A:.68-.74*Math.abs(.4-A),E=.22*x+.48*C-.4*w-.073*M-.86*y;if(E>d&&(d=E,o={x:v.x,y:_,z:v.z,dx:T,dz:S},p===0&&x===8&&w<.43))break}return o}function zr(s,t,e,n){if(n==="Cultivated")return s*.9;let i=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,s+(n==="Grove"?.74:.35)*i*(1-Math.abs(2*s-1))))}function kc(s,t){let e=-3.26-t,n=Math.abs(s+.72),i=Math.min(1,Math.max(0,(n-2.7)/2.2)+Math.max(0,(e-20)/3)),r=.64*Math.sin(s*.8+t*.74)+.52*Math.cos(t*.64-s*.23),c=Math.sin(s*4.35+t*2.17)*Math.cos(t*3.71-s)*.24;return 6.48+i*(.55+r+c)-Math.max(0,n-10,1.7*(e-22))**1.45}function w0(s){if(!Math.round(s.terrainSeed))return"";if(s.region==="Open highlands"){if(s.bed==="Slate"&&s.riverEnabled&&s.waterfallShape==="Split fan")return"stack";if(s.bed==="Marble")return"granite";if(s.bed==="Copper"||s.bed==="Jade")return"terraces";if(s.bed==="Sandstone"||s.bed==="Clay")return"mesa"}if(s.region==="Redwall canyon"){if(s.bed==="Marble")return"salt";if(s.bed==="Sandstone"||s.bed==="Clay")return"mesa"}return s.bed==="Glacial ice"&&(s.region==="Open highlands"||s.region==="Frozen moon")?"ice":""}function T0(s,t,e){let n=w0(s);if(!n)return;let{sin:i,cos:r,PI:c}=Math,a=-.72,l=Math.round(s.terrainSeed)*c*(3-Math.sqrt(5)),h=e?16:40;function f(u,o,d,p,m,y=0){let g=l+3.7*u+1.9*o,b=m.at(-1)?.[0];if(!b)return;let _=Math.min(n==="mesa"?.21:.084,b*.13),v=[[-s.depth-.2,1],...m],x=[];for(let[M,T]of v){let S=y*Math.max(0,M)/b,w=[];for(let C=0;C<h;C++){let E=2*c*C/h,R=i(3*E+g+.17*M)+.67*r(7*E-g),P=.086*R+.029*r(13*E+M*3.4),I=n==="mesa"?.071*i(4*E+2.2*M+g):0,L=T*(1+P+I);w.push([u+S+d*L*r(E),M+_*(i(E+g)+.28*R+.6*r(2*E+.47*M)),o+p*L*i(E)])}let A=.86+.11*r(M*2.1+g);for(let[C,E]of w.entries()){let R=(C+1)%h,P=w[R],I=x[C],L=x[R];P&&(I&&L&&(t(I,E,P,0,A),t(I,P,L,0,A)),M===b&&t([u+S,b,o],P,E,0,1.09))}x=w}}if(n==="stack"){f(a+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let u of[-1,1]){if(n==="ice"||n==="salt"||n==="terraces"){for(let o=0;o<6;o++){let d=l+2.36*o+u,p=.25+o*1.29+.36*r(d),m=a+u*(3.94+.53*i(d)),y=1.99+.29*r(d),g=(n==="ice"?.47:n==="salt"?.12:.27)*(1+.46*i(d));f(m,p,y,y*.69,[[-.15,.84],[g*.57,1.05],[g,1],[g+.24,.69],[g+.28,.54]])}if(n!=="ice")continue}for(let o=0;o<5;o++){let d=l+o*2.31+u,p=a+u*(5.37+o*1.83+.43*i(d)),m=-5.18+1.34*r(d),y=(6.92+1.76*i(d)+.89*r(2*d))*s.rockHeight,g=(2.73+.31*r(d))*s.rockWidth;if(n==="granite")f(p,m,g,g*1.08,[[.1,1.12],[y*.35,1.03],[y*.65,.92],[y*.81,.87],[y*.94,.62],[y,.27]],u*(.36+s.rockTilt));else if(n==="ice")f(p,m,g*.86,g,[[.8,1.15],[y*.67,1],[y*.91,.86],[y,.53]],.79*i(d));else{let b=[[.06,1.11]],_=5+Math.round(1.4*i(d));for(let v=1;v<=_;v++){let x=v===_?1:(v+.21*i(3.83*v+d))/_,M=1.1-x*.31+.067*i(2.9*v+d),T=.051+.027*i(d*2.4+v);b.push([y*(x-.2/_),M-T],[y*x,M])}f(p,m,g,g,b,u*(.5+s.rockTilt))}}}}var Bc=sf(A0(),1);var e4=Ft({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function E0(s,t){return(s.maskEyes-.62*Math.max(0,s.maskEyes-1))*(1+.106*s.maskOdd*t)}var s4=Ft({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."],wizardHat:[0,"Wizard hat",0,3.8,.01,"m","Float a soft felt hat on the pool. Set the brim diameter to zero to lift it out. Place it over open water."],wizardHatX:[-1.5,"Hat X",-8,8,.01,"m","Centre the drift path left or right in the pool."],wizardHatZ:[3.4,"Hat Z",-3,12,.01,"m","Move the hat away from the falls toward the near bank."],wizardHatYaw:[12,"Hat turn",-180,180,.1,"\xB0","Rotate the hat and its brass brooch around the crown."],wizardHatDrift:[.45,"Hat drift",0,1.8,.01,"m","Widen the slow eddy around the mooring. At zero, the brim still rises and dips with the waves."],wizardHatHue:[255,"Felt hue",0,360,1,"\xB0","Dye the cloth while keeping the gold piping, leather band and brooch."],wizardHatGem:[.9,"Moonstone",0,4,.01,"\xD7","Light the stone in the brass clasp. Its halo falls across the brim and water."]});var r4=Array(12).fill(0);var{defaults:c4,controls:l4,advice:h4}=Ft({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Put a lantern on the skiff\u2019s forward deck and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var Bm=Math.PI/180,Vr=s=>s.tideYaw*Bm,Hr=s=>[s.tideX,(1.79-s.tideDraft)*s.tideWheel,s.tideZ];function P0(s){return s.jetty?[1.1+.72*s.skiff,.34+1.78*s.skiff]:[0,0]}var C0={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},Uc={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},R0=.47,I0=s=>[-.72-4.31*s,3.21*s],sa=(s,t,e)=>e>-3.26&&Math.abs(t+.72)<8*s,si={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},d4=2*Math.PI/si.cams,L0=si.roller+si.half;var p4=Math.PI/30;var m4=-Math.acos((-si.y-L0)/si.radius),Om=Math.hypot(si.x,si.y+si.radius),D0=Math.sqrt(Om**2-L0**2);var g4=new Float32Array(28);var _4=Ft({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...C0,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var v4=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...Uc}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...Uc,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var w4=Ft({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});function zm(s){let t=new DataView(s.buffer,s.byteOffset,s.byteLength),e=[],n=0,i=0,r=0;for(;n<s.byteLength;){let l=t.getUint32(n,!0),h=t.getUint32(n+4,!0);e.push({base:i,count:l,start:r,length:h}),i+=l,r+=h,n+=8+l*16+h*2,n+=n%4}let c=new Float32Array(i*8),a=new Uint32Array(r);n=0;for(let{base:l,count:h,start:f,length:u}of e){n+=8;for(let o=0;o<h;o++)for(let d=0;d<8;d++)c[(l+o)*8+d]=t.getInt16(n,!0)/(d<3?8192:d<6?32767:16384),n+=2;for(let o=0;o<u;o++,n+=2)a[f+o]=l+t.getUint16(n,!0);n+=n%4}return{meshes:e,vertices:c,indices:a}}var Oc=Bc.default instanceof Uint8Array?zm(Bc.default):void 0;function N0(s){Oc=s}function Vm(){if(!Oc)throw Error("Landscape scans have not loaded.");return Oc}var Gr=s=>[s,s,s],F0=new WeakMap;function Hm(s){let t=F0.get(s);return t||(t=u0(s),F0.set(s,t)),t}function k0(s,t){let e=Vm(),{meshes:n,vertices:i,indices:r}=e,c=us(s),a=s.cityBasin>0||s.citySluice>0||zi(s),l=c&&!a&&Hm(e),h=n.map(()=>[]),f=s.region==="Cavern",u=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(s.region),o=Math.round(s.terrainSeed),d=68072+Math.imul(o,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new Dn,y=new q,g=new Float32Array(Math.max(...n.map(S=>S.count))*3),b=!0;function _(S,w,A,C,E=0,R=0,P=!0,I=0){if(a&&S<5)return;if(c&&!s.foliage&&S>=5){p(),p();return}if(s.oreForge&&S<5&&sa(s.oreForge,w[0],w[2]))return;b&&S<5&&w[2]>-3.8&&s.region!=="Cavern"&&(A=[A[0]*s.rockWidth,A[1]*s.rockHeight,A[2]*s.rockWidth],R+=Math.sign(w[0])*s.rockTilt*.5);let L=n[S];if(m.makeRotationFromEuler(new cs(E,C,R,"YXZ")).scale(y.fromArray(A)).setPosition(w[0],typeof w[1]=="number"?w[1]:0,w[2]),typeof w[1]!="number"){let U=m.elements,X=1/0,W=-1/0;for(let J=0;J<L.count;J++){let $=(L.base+J)*8,st=U[1]*i[$]+U[5]*i[$+1]+U[9]*i[$+2];X=Math.min(X,st),W=Math.max(W,st)}U[13]=-s.depth-W+Math.min(s.depth*.74,(W-X)*(1-w[1].embed))}let F=.74+p()*.45,N=p()*6.28;if(S<5&&c&&l){let U=l.get(L.start).clone().applyMatrix4(m);if(U.max.x>nt-c.width&&U.min.x<nt+c.width&&U.max.z>c.start&&U.min.z<c.end)return}let k=m.elements,O=S===0?3:S<5?5:S<7?7:S<9?8:9;if(h[S].push(k[0],k[4],k[8],k[12],k[1],k[5],k[9],k[13],k[2],k[6],k[10],k[14],O,I,F,N),!(O>5||!P)){for(let U=0;U<L.count;U++)y.fromArray(i,(L.base+U)*8).applyMatrix4(m).toArray(g,U*3);t.addIndexed(g,r,L.base,L.start,L.length)}}let v=(S,w)=>nr(s,S,w);{for(let S of[-1,1]){for(let w=0;w<4;w++){let A=w===0&&s.region==="Power station"?-6.6:-4.65+w*3.64,C=u?1.4:3.3+p()*1.85;_(0,[v(S*(5.95+p()*.56)-.64,A),C*.57-.65,A],[2.25,C*.76,1.68],-S*1.56+p()*.3,0,S*.14)}for(let w=0;w<22;w++){let A=w*.56-3.6,C=v(S*(4.02+p()*.94+Math.sin(A)*.4)-.56,A);if(s.fire&&Math.hypot(We.x-C,We.z-A)<2.6)continue;let E=.52+p()**2*1.16;_(1+w%4,[C,E*.24-.13,A],[E,E*.74,E],p()*6.28,p()*.45)}}if(s.region!=="Mud flats"||s.flow>0){let S=s.region==="Power station"?-6.62:-4.62;for(let w=0;w<4;w++)_(0,[-4.9+w*2.84,2.55,S],[1.43,2.74,1.27],.04*w)}if((s.region!=="Mud flats"||s.flow>0)&&_(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),o)for(let S of[-1,1]){let w=2.6+p()*4.6,A=2.8+p()*1.1;for(let C=0;C<4;C++){let E=w+(p()-.5)*3.6,R=v(-.6+S*(A+p()-.5),E),P=(C===0?1.25:.3+p()*.55)*(.6+p()*.6);_(C+1,[R,-P*p()*.8,E],[P,P*.72,P*1.16],p()*6.28)}}else{_(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),_(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),_(1,[f?3.64:1.88,f?-.65:-.16,3.33],[.68,.55,.61],1.9),_(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),_(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let S of[-1,1])_(2,[S<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],S*2.43)}for(let S=0;S<45;S++){let w=p()*7-4,A=1+p()*10,C=.12+p()*.31;_(2,[w,{embed:.27+p()*.29},A],Gr(C),S*3.8)}}b=!1;let x=s.shelter==="Deep cave"||s.shelter==="Landscape"&&f;if(s.fire||x||s.shelter==="Rock shelter"){let{x:S,y:w,z:A}=We;_(3,[S-.75,w-1.14,A-.04],[2.22,.99,1.96],1.67),(x||s.shelter==="Rock shelter")&&(_(0,[S-1.15,w+1.06,A-2.4],[1.62,1.64,.88],.42),_(0,[S-2.6,w+1.08,A-.1],[2.11,1.8,.86],1.55),x&&_(2,[S-2.61,w-.26,A+.45],[1.28,.57,.91],1.8))}{for(let S of[-1,1])for(let w=0;w<4;w++){let A=7.85+w*.43,C=S*(2.98+w*.23)-.6,E=v(C,A);_(2,[E,-.24,A],Gr(.94),w*2.21);let R=fs(t,E,A,"fern",s,17,void 0,c);R&&_(5,[R.x,R.y-.11,R.z],Gr(1.47+w*.25),w*1.61,.26,S*.28,!1,-.14-.23*w)}for(let S=0;S<235;S++){let w=S%2===0?-1:1,A=p()*13-3.86,C=s.plantLayout==="Waterside"?2.44:2.91,E=s.plantLayout==="Waterside"?1.6:2.11,R=v(-.61+w*(C+p()*E),A),P=S%5===0,I=fs(t,R,A,P?"shrub":"fern",s,5,void 0,c);if(!I)continue;let L=P?7+S%2:S%4===0?9:5+Math.floor(p()*2),F=(P?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*I.y)),N=zr(p()*.97,I.x,I.z,s.plantLayout);_(L,[I.x,I.y-.094*F,I.z],Gr(F),S*2.4,-.16*I.dz,.12*w+.18*I.dx,!1,N)}for(let S of[-1,1])for(let w=0;w<15;w++){let A=p()*9-5.3,C=v(S*(4.62+p()*1.32)-.75,A),E=fs(t,C,A,"shrub",s,9,void 0,c);E&&_(7+w%2,[E.x,E.y-.17,E.z],Gr(.9+p()*1.04),p()*6.28,.06,S*.3,!1,p()*.85)}}let M=[],T=[];for(let[S,w]of h.entries())w.length&&(M.push({...n[S],first:T.length/16,instances:w.length/16,plant:S>=5}),T.push(...w));return{draws:M,values:new Float32Array(T)}}var iw=64*512;var U0=24,jt=256,zc=160,ir=.05,ra=-5,Vc=-7;var oa=class s{branches;face;rocks;heights=new Float32Array(jt*jt);dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,n=U0,i=2.4,r=!1){this.dx=n/jt,this.origin=U0/2/this.dx,this.heights.fill(-i),r&&(this.face=new Float32Array(zc*zc).fill(-1)),this.add(t,e)}copy(){let t=new s(new Float32Array,0,this.dx*jt,0);return t.heights.set(this.heights),t.branches=this.branches,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let n=0;n<e*8;n+=24){let i=t[n+6];i!==0&&i!==4||this.triangle(t,n,n+8,n+16)}}addIndexed(t,e,n,i,r){this.ridges=void 0,this.bed=void 0;for(let c=i;c<i+r;c+=3)this.triangle(t,(e[c]-n)*3,(e[c+1]-n)*3,(e[c+2]-n)*3)}triangle(t,e,n,i){let r=t[e],c=t[e+1],a=t[e+2],l=t[n],h=t[n+1],f=t[n+2],u=t[i],o=t[i+1],d=t[i+2];this.face&&Math.min(r,l,u)<3&&Math.max(r,l,u)>ra&&Math.min(a,f,d)<1&&Math.max(a,f,d)>-3.2&&Math.max(c,h,o)<4&&Math.max(c,h,o)>0&&this.raster(this.face,zc,(r-ra)/ir,c,(a-c-Vc)/ir,(l-ra)/ir,h,(f-h-Vc)/ir,(u-ra)/ir,o,(d-o-Vc)/ir),this.raster(this.heights,jt,r/this.dx+jt/2,c,a/this.dx+this.origin,l/this.dx+jt/2,h,f/this.dx+this.origin,u/this.dx+jt/2,o,d/this.dx+this.origin)}raster(t,e,n,i,r,c,a,l,h,f,u){let o=Math.max(0,Math.ceil(Math.min(n,c,h))),d=Math.min(e-1,Math.max(n,c,h));if(o>d)return;let p=Math.max(0,Math.ceil(Math.min(r,l,u))),m=Math.min(e-1,Math.max(r,l,u));if(p>m)return;let y=(c-n)*(u-r)-(l-r)*(h-n);if(!(Math.abs(y)<1e-8))for(let g=p;g<=m;g++)for(let b=o;b<=d;b++){let _=((b-n)*(u-r)-(g-r)*(h-n))/y,v=((c-n)*(g-r)-(l-r)*(b-n))/y;if(_<0||v<0||_+v>1)continue;let x=g*e+b;t[x]=Math.max(t[x],i+_*(a-i)+v*(f-i))}}at(t,e){let n=Math.round(t/this.dx)+jt/2,i=Math.round(e/this.dx+this.origin);return n<0||i<0||n>=jt||i>=jt?-2.4:this.heights[n+i*jt]}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let i=this.heights;for(let r=0;r<i.length;r++){let c=r%jt<jt-1?r+1:r,a=r<i.length-jt?jt:0;e[r]=Math.min(0,Math.max(i[r]??0,i[c]??0,i[r+a]??0,i[c+a]??0))}}let n=this.dx*(t?1.8:2.4);for(let i=0;i<jt;i++){let r=jt*i;for(let c=r+1;c<r+jt;c++)e[c]=Math.max(e[c],e[c-1]-n);for(let c=r+jt-2;c>=r;c--)e[c]=Math.max(e[c],e[c+1]-n)}for(let i=jt;i<e.length;i++)e[i]=Math.max(e[i],e[i-jt]-n);for(let i=e.length-jt-1;i>=0;i--)e[i]=Math.max(e[i],e[i+jt]-n);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,n,i){let r=e/this.dx+jt/2-i,c=n/this.dx+this.origin-i,a=Math.max(0,Math.min(jt-1,r)),l=Math.max(0,Math.min(jt-1,c)),h=Math.min(jt-2,Math.floor(a)),f=Math.min(jt-2,Math.floor(l)),u=a-h,o=l-f,d=h+f*jt,p=t[d]*(1-u)+t[d+1]*u,m=t[d+jt]*(1-u)+t[d+jt+1]*u;return p*(1-o)+m*o-(Math.abs(r-a)+Math.abs(c-l))*2.4*this.dx}normal(t,e){return new q(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var rr=384,B0=6,sr=.025,hw=20*rr,uw=10*rr,fw=12*rr;function O0(s,t){let e=Math.floor(t/rr),n=new Float32Array(e*B0);for(let i=0;i<e;i++){let r=i*rr*8,c=1/0,a=1/0,l=1/0,h=-1/0,f=-1/0,u=-1/0;for(let d=r;d<r+rr*8;d+=8){if(s[d+6]!==0||s[d+7]<0){c=1/0;break}let p=s[d],m=s[d+1],y=s[d+2];c=Math.min(c,p),a=Math.min(a,m),l=Math.min(l,y),h=Math.max(h,p),f=Math.max(f,m),u=Math.max(u,y)}if(c>h)continue;let o=i*B0;n[o]=c-sr,n[o+1]=a-sr,n[o+2]=l-sr,n[o+3]=h+sr,n[o+4]=f+sr,n[o+5]=u+sr}return n}var Gm=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function z0(s,t){let i=(l,h,f,u,o,d,p=1)=>{let m=Math.min(.12,f*.32),y=Math.min(m*.32,(d-o)*.2);function g(x,M,T=1){let S=(f-M)*T,w=(u-M)*T,A=m*T;return[[l-S+A,x,h+w],[l+S-A,x,h+w],[l+S,x,h+w-A],[l+S,x,h-w+A],[l+S-A,x,h-w],[l-S+A,x,h-w],[l-S,x,h-w+A],[l-S,x,h+w-A]]}let b=g(o,0),_=g(d-y,0,p),v=g(d,y,p);for(let[x,M]of Gm)t(b[x],b[M],_[M],4,.67),t(b[x],_[M],_[x],4,.67),t(_[x],_[M],v[M],4,.88),t(_[x],v[M],v[x],4,.88),t([l,d,h],v[x],v[M],4,.92),t([l,o,h],b[M],b[x],4,.56)};if(i(-.52,3.14,1.34,.94,-s.depth-.2,.28),i(-.52,3.14,1.21,.81,.28,.41),i(-.52,3.14,1.03,.6,.41,1.33),i(-.52,3.14,1.11,.66,1.33,1.4),i(-.52,3.14,1.22,.74,1.4,1.56),s.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;i(h,2.56,.13,.14,.26,1.96),i(h,2.56,.16,.17,1.96,2.05)}return}function r(l,h,f,u,o){let d=(m,y,g)=>[-.52+Math.cos(y)*m,l+Math.sin(y)*m,g];function p(m,y,g,b,_){t(m,y,g,4,_),t(m,g,b,4,_)}for(let m=0;m<o;m++){let y=m*u/o,g=(m+1)*u/o,b=2.744,_=2.394,v=S=>d(f,S,b-.033),x=S=>d(h,S,b-.033),M=S=>d(h+.035,S,b),T=S=>d(f-.04,S,b);p(M(y),T(y),T(g),M(g),m%2?.75:.87),p(x(y),M(y),M(g),x(g),.89),p(T(y),v(y),v(g),T(g),.97),p(d(f,y,_),d(f,g,_),v(g),v(y),.83),p(d(h,g,_),d(h,y,_),x(y),x(g),.52),p(d(f,y,_),d(h,y,_),d(h,g,_),d(f,g,_),.63)}}let c=s.altarForm==="Twin spires",a=s.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;i(h,2.56,.245,.242,.255,.53),i(h,2.56,.21,.201,.53,.65),i(h,2.56,.17,.184,.65,1.66),i(h,2.56,.227,.218,1.66,1.79);let f=-.52+l*.766;i(f,3.717,.081,.106,.405,1.33),i(f,3.726,.116,.122,.41,.498),i(f,3.726,.116,.122,1.238,1.33),!a&&(c?(i(h,2.56,.17,.171,1.79,2.495,.72),i(h,2.56,.141,.144,2.495,2.59),i(h,2.56,.129,.131,2.59,2.982,.054),i(-.52+l*.68,2.59,.17,.16,1.56,1.889),i(-.52+l*.68,2.59,.181,.171,1.889,1.965),i(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(i(h,2.56,.154,.15,1.79,2.536),i(h,2.56,.239,.212,2.536,2.65)))}a?(r(1.79,.93,1.251,Math.PI,21),i(-.52,2.56,.135,.23,2.717,3.112,1.25)):c||(r(2.102,.362,.553,2*Math.PI,28),i(-.52,2.56,1.358,.229,2.65,2.783),i(-.52,2.56,1.201,.218,2.783,2.885),i(-.52,2.56,.51,.205,2.885,2.997,.64))}var Hc=-1,V0=-2,ds=10,aa=12,Wr=12,Gc=1.35,H0=2.2,Xr=class{constructor(t,e,n){this.vertices=t;this.side=e;this.scale=n;this.width=2*ds*n,this.near=e?-Gc:H0,this.depth=new Float32Array(this.width*aa*n).fill(-Wr),this.faces=new Int32Array(this.depth.length).fill(Hc)}vertices;side;scale;width;depth;near;faces;add(t,e){let n=this.vertices,i=this.side?2:0,r=(n[t+i]+ds)*this.scale,c=(n[t+i+8]+ds)*this.scale,a=(n[t+i+16]+ds)*this.scale,l=Math.max(0,Math.ceil(Math.min(r,c,a))),h=Math.min(this.width-1,Math.max(r,c,a));if(l>h)return;let f=n[t+1]*this.scale,u=n[t+9]*this.scale,o=n[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(f,u,o))),p=Math.min(aa*this.scale-1,Math.max(f,u,o));if(d>p)return;let m=this.side?-this.side:1,y=n[t+2-i]*m,g=n[t+10-i]*m,b=n[t+18-i]*m,_=(c-r)*(o-f)-(a-r)*(u-f);if(!(Math.abs(_)<1e-7))for(let v=d;v<=p;v++)for(let x=l;x<=h;x++){let M=((x-r)*(o-f)-(a-r)*(v-f))/_,T=((c-r)*(v-f)-(x-r)*(u-f))/_;if(M<0||T<0||M+T>1)continue;let S=y+M*(g-y)+T*(b-y),w=v*this.width+x;S>this.near||S<=this.depth[w]||(this.depth[w]=S,this.faces[w]=e?V0:t)}}point(t,e){let n=t%this.width/this.scale-ds,i=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],i,n):e.set(n,i,this.depth[t])}sample(t,e){let n=Math.floor((t+ds)*this.scale),i=Math.floor(e*this.scale);if(n<0||i<1||n+1>=this.width||i+1>=aa*this.scale)return;let r=this.vertices,c=this.side?2:0,a=-Wr,l=Hc;for(let d=0;d<4;d++){let p=this.faces[(i+(d>>1))*this.width+n+(d&1)];if(p===V0)return;if(p===Hc||p===l)continue;let m=r[p+c],y=r[p+1],g=r[p+c+8]-m,b=r[p+9]-y,_=r[p+c+16]-m,v=r[p+17]-y,x=g*v-_*b,M=((t-m)*v-_*(e-y))/x,T=(g*(e-y)-(t-m)*b)/x;if(M<-1e-6||T<-1e-6||M+T>1.000001)continue;let S=r[p+2-c],w=S+M*(r[p+10-c]-S)+T*(r[p+18-c]-S),A=this.side?-this.side*w:w;A>a&&A<=this.near&&(a=A,l=p)}if(l<0)return;let h=this.side?new q(-this.side*a,e,t):new q(t,e,a),f=new q().fromArray(r,l),u=new q().fromArray(r,l+8).sub(f).cross(new q().fromArray(r,l+16).sub(f)).normalize(),o=this.side?-this.side*u.x:u.z;if(!(Math.abs(o)<.26))return o<0&&u.negate(),{p:h,n:u,face:l,lift:0,prop:r[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}step(t,e,n){let i=this.horizontal(t.p),r=n*this.horizontal(e),c=n*e.y,a=this.sample(i+r,t.p.y+c);if(!a||a.prop!==t.prop||a.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(a.p);if(l<.45*n**2||l>2.25*n**2)return;let h=this.sample(i+.5*r,t.p.y+.5*c);if(!h||h.prop!==t.prop)return;let f=h.p.sub(t.p.clone().lerp(a.p,.5));if(!(f.lengthSq()>.026**2))return a.lift=1.1*Math.max(0,f.dot(h.n)),a}};function Wm(s,t,e,n,i){let r=e?-1:1,c=.118+.053*i(),a=(n?10:16)*c,l=.7*(i()-.5),h=.26+.23*i(),f=[];for(let g=0;g<(n?30:64);g++){let b=g===0?2*c:i()*a,_=l*b+(.24+h*b)*(i()*2-1),v=s.sample(s.horizontal(t.p)+_,t.p.y+r*b);if(!v||v.prop!==t.prop)continue;let{p:x}=v,M=.35+1.4*ta(x.x,x.y,x.z);f.push({p:x,weight:M,nearest:-1,d2:(c*5.6)**2})}let u=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],o=[],d=new q,p=n?16:32,m=0;for(let g=0;g<(n?11:19)&&u.length<p;g++){let b=u.length;for(let _ of f){if(!_.d2)continue;for(let x=m;x<b;x++){let M=_.p.distanceToSquared(u[x].p);M<_.d2&&(_.nearest=x,_.d2=M)}if(_.d2<=(1.29*c)**2){_.d2=0;continue}let v=_.nearest;v<0||u[v].children.length===2||(o[v]??=new q,o[v].addScaledVector(d.subVectors(_.p,u[v].p),_.weight/Math.sqrt(_.d2)))}for(let _=0;_<b&&u.length<p;_++){let v=o[_];if(!v||v.lengthSq()<1e-10)continue;let x=u[_],M=x.children.length>0;v.normalize(),!M&&x.parent>=0&&v.addScaledVector(d.subVectors(x.p,u[x.parent].p).normalize(),.44),v.y+=e?-.29:.16,v.projectOnPlane(x.n).normalize();let T=s.step(x,v,c);if(v.set(0,0,0),!T||u.some(E=>T.p.distanceToSquared(E.p)<(.71*c)**2))continue;let{x:S,y:w,z:A}=T.p,C=M?1+Math.floor(61*i()**(.81+.47*ta(S,w,A))):0;x.lift=Math.max(x.lift,T.lift),x.children.push(u.length),u.push({...T,parent:_,depth:x.depth+1,children:[],gate:C,mass:1})}if(u.length===b)break;m=b}if(u.length<(n?4:6))return;let y=new Uint8Array(u.length);for(let g=u.length-1;g>0;g--){let b=u[g];u[b.parent].mass+=b.mass,y[b.parent]=Math.max(y[b.parent],1+y[g])}for(let g=1;g<u.length;g++){let b=u[g],_=u[b.parent];if(b.gate=Math.max(Math.min(b.gate,62-y[g]),_.gate?_.gate+1:0),!e||n||b.mass<3||g%2&&b.depth>2&&b.children.length===1)continue;let v=d.subVectors(b.p,_.p).normalize(),x=new q().crossVectors(b.n,v).multiplyScalar(g&2?1:-1);x.addScaledVector(v,.84+.57*Math.cos(g*13.41)).normalize();let M=s.step(b,x,Math.min(.2,c*(1.19+.32*Math.sin(g*5.13))));M&&!u.some(T=>T.p.distanceToSquared(M.p)<(.42*c)**2)&&(b.hold=M)}return u}var Xm=[10,14,32,100,101,155,220],qm=(s,t,e)=>{if(t<0||s===tr||s===Qs)return;if(s===0)return"support";let n=Math.round(t);if(s===5.125)return n>=92&&n<=95||n>=164&&n<=170?void 0:Xm.includes(n)?"support":"mask";if(!(s!==4&&Math.floor(s)!==6)&&!(s>=6+17/256&&s<=6+19/256))return s===6.4375||e&&(n===4||n>=6)?"mask":"support"};function Ym(s){if(s.length<=Dc)return s;let t=Dc/2,e=Array.from({length:4},()=>[]),n=i=>e[2*Number(i.prop)+Number(i.root)];for(let i of s.slice(t)){let{p:r,n:c}=i.joints[0],a=.05*(r.z+1)**2+.04*(r.y-3.72)**2+.09*(Math.abs(r.x+.72)-3.6)**2,l=.6+.4*Math.max(0,c.z),h=(.36+.014*i.joints.length)*l/(1+a);n(i).push({plant:i,score:h})}for(let i of e)i.sort((r,c)=>r.score-c.score);return s.map((i,r)=>r<t?i:n(i).pop().plant)}function G0(s,t,e,n=qm){let i=e?9:16,r=new Xr(s,0,i),c=new Xr(s,1,i),a=new Xr(s,-1,i),l=[r,c,a],h=t.region==="Power station";for(let v=0;v<s.length;v+=24){let x=n(s[v+6],s[v+7],h);if(!x)continue;let M=s[v+1],T=s[v+9],S=s[v+17];if(Math.max(M,T,S)<=0||Math.min(M,T,S)>=aa)continue;let w=Math.min(s[v],s[v+8],s[v+16]),A=Math.max(s[v],s[v+8],s[v+16]);if(A<-Wr||w>Wr)continue;let C=Math.min(s[v+2],s[v+10],s[v+18]);if(Math.max(s[v+2],s[v+10],s[v+18])<-Wr||C>ds)continue;let R=x==="mask";C<=H0&&r.add(v,R),A>=Gc&&c.add(v,R),w<=-Gc&&a.add(v,R)}let f=[],u=[],o=[],d=[],p=new q;for(let[v,x]of l.entries())for(let M=0;M<x.faces.length;M+=7){let T=x.faces[M];if(T<0)continue;let S=s[T+6]?u:f,w=M*3+v;S.push(w),x.point(M,p),S===u?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(w):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&o.push(w)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),y=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),g=[],b=e?32:Qo,_=[0,0];for(let v=0;v<b*8&&g.length<b;v++){let x=u.length&&(v%2||!f.length),M=x?d:o,T=M.length&&v%5?M:x?u:f;if(!T.length)break;let S=T[Math.floor(y()*T.length)],w=l[S%3];w.point(Math.floor(S/3),p);let A=w.sample(w.horizontal(p),p.y);if(!A||g.some(({joints:I})=>I[0].p.distanceToSquared(A.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&y()<.8||!A.prop&&y()>.24+1.1*ta(p.x,p.y,p.z))continue;let C=_[+A.prop],E=C%2===1,R=Wm(w,A,E,e,y);if(!R)continue;_[+A.prop]=C+1;let P=(.002+.61803398875*Math.floor(C/2))%1;g.push({joints:R,prop:A.prop,root:E,priority:P,phase:y()})}return Ym(g)}function Xn(s,t,e){return{p:s.toArray(),code:Math.round(t*63)<<11|Math.round(e*127)<<17}}function X0(s,t,e){let{x:n,y:i,z:r}=s.divideScalar(s.manhattanLength()||1),c=r>=0?n:(1-Math.abs(i))*(n<0?-1:1),a=r>=0?i:(1-Math.abs(n))*(i<0?-1:1);return Math.round((.5+.5*c)*t)+(1+t)*Math.round((.5+.5*a)*e)}function ps(s,t,e,n,i,r){let c=e.clone().projectOnPlane(t).normalize(),a=t.clone().cross(c),l=[];for(let h=0;h<i;h++){let f=2*Math.PI*h/i,u=c.clone().multiplyScalar(Math.cos(f)).addScaledVector(a,Math.sin(f)),o=s.clone().addScaledVector(u,n);if(r!==void 0){let d=1+.13*Math.cos(3*f+r)+.08*Math.sin(5*f-r),p=Math.sin(f)*1.16,m=Math.cos(f)*.76;o.copy(s).addScaledVector(c,m*n*d).addScaledVector(a,p*n*d),u.copy(c).multiplyScalar(m/.76**2).addScaledVector(a,p/1.16**2)}l.push({p:o.toArray(),code:X0(u,63,63)<<11})}return l}function Zm(s,t,e,n){let i=s.hold,r=i.p.clone().sub(t).normalize(),c=Math.min(.016,e*.46),a=r.clone().cross(s.n).normalize(),l=Math.sin(6.2*t.y+4.3*t.z),h=t.clone().lerp(i.p,.37).addScaledVector(s.n,c*.63+i.lift).addScaledVector(a,c*1.55*l),f=t.clone().lerp(i.p,.71).addScaledVector(s.n,c*.32+i.lift).addScaledVector(a,c*(l-.78)),u=t.toArray(),o=(m,y,g)=>n(m,y,g,u),d=ps(h,r,s.n,c*.69,4),p=ps(f,r,i.n,c*.35,4);qr(ps(t,r,s.n,c,4),d,o),qr(d,p,o),qr(p,ps(i.p,r,i.n,c*.07,4),o)}function qr(s,t,e,n=s){for(let i=0;i<s.length;i++){let r=(i+1)%s.length,c=s[i],a=s[r],l=n[i].p,h=n[r].p;e(c,a,t[i],l,h,l),e(t[i],a,t[r],l,h,h)}}function jm(s,t,e,n,i,r,c){let a=e.clone().sub(n).projectOnPlane(i);if(a.lengthSq()<.14)return;a.multiplyScalar(.125*s.distanceTo(t)).clampLength(0,.01);let l=s.clone().lerp(t,.5).add(a),h=t.clone().sub(s).normalize(),f=ps(l,h,i,r,8,c);for(let u of f)u.code|=1<<23;return f}var Jm=[[1,.06],[2,.6],[3,.95],[4,1],[5,.86],[6,.65],[7,.31]],Km=[[3,.93],[5,.8]],Hi=new q(0,1,0);function W0(s,t,e,n,i,r){let c=t.n,a=Hi.clone().cross(c).normalize().multiplyScalar(e).addScaledVector(c,.42+.92*n()).addScaledVector(Hi,1.52*n()-.61);a.addScaledVector(c,Math.max(0,.39-a.dot(c))).normalize();let l=(.145+.115*n())*(t.children.length?1:.81),h=a.clone().cross(c).normalize().applyAxisAngle(a,n()*1.15-.575),f=l*(.23+.19*n()),u=.1+n()*.22,o=e*(.69-3.89*u),d=s.toArray(),p=new q,m=new q;function y(M){let T=M/8;return p.copy(a).addScaledVector(Hi,.28-1.02*T).addScaledVector(c,Math.PI*u*Math.cos(T*Math.PI)),m.copy(h).applyAxisAngle(a,o*(T-.49)),T}function g(M,T,S){let w=m.clone().addScaledVector(c,-.43*S).cross(p);return{p:M.toArray(),code:T*3+1+S<<11|X0(w,15,15)<<16}}y(0);let b=g(s,0,0),_=b,v=b;for(let[M,T]of i?Km:Jm){let S=y(M),w=.15*Math.sin(11.31*u+3.34*S),A=.12*Math.sin(49*l+19*S),C=T*(1+A+(S-.5)*(u-.21)*3.4),E=s.clone().addScaledVector(a,S*l).addScaledVector(Hi,l*S*(.28-.51*S)).addScaledVector(m,f*w*C).addScaledVector(c,l*u*Math.sin(S*Math.PI)),R=g(E,M,0),P=E.addScaledVector(c,-.23*f*C),I=g(P.clone().addScaledVector(m,-(1+w)*f*C),M,-1),L=g(P.addScaledVector(m,(1-w)*f*C),M,1);b!==_&&(r(b,_,I,d),r(_,v,L,d)),r(_,R,I,d),r(_,L,R,d),b=I,v=L,_=R}y(8);let x=g(s.clone().addScaledVector(a,l).addScaledVector(Hi,-.23*l),8,0);r(b,_,x,d),r(_,v,x,d)}function $m(s,t,e,n){let i=s.toArray(),r=.042+e()*.038,c=t.clone().addScaledVector(Hi,e()-.3).applyAxisAngle(Hi,Math.sin(r*315)*.34).normalize(),a=Hi.clone().cross(c).normalize(),l=c.clone().cross(a),h=s.clone().addScaledVector(c,r*1.61),f=Xn(h,.17,.5),u=e()*Math.PI,o=Xn(h.clone().addScaledVector(c,r*.27),.24,.5),d=p=>Xn(h.clone().addScaledVector(c,r*.13).addScaledVector(a,r*.226*Math.cos(p)).addScaledVector(l,r*.226*Math.sin(p)),.31,.2);n(Xn(s.clone().addScaledVector(a,-.006),0,0),Xn(s.clone().addScaledVector(a,.006),0,1),f,i);for(let p=0;p<5;p++){let m=u+p*Math.PI*.4,y=a.clone().multiplyScalar(Math.cos(m)).addScaledVector(l,Math.sin(m)),g=r*(1+.11*Math.sin(2*m)),b=r*(.39+.18*Math.sin(m)),_=y.clone().cross(c).multiplyScalar(r*.415),v=h.clone().addScaledVector(y,g*.55).addScaledVector(c,b),x=Xn(v.clone().sub(_),.6,0),M=Xn(v.clone().add(_),.6,1),T=Xn(v.addScaledVector(c,-.17*r),.5,.5),S=h.clone().addScaledVector(y,g*.85).addScaledVector(c,b*1.12);n(f,x,T,i),n(f,T,M,i);let w=Xn(S.clone().addScaledVector(_,-.74),.91,.11),A=Xn(S.clone().addScaledVector(_,.78),.91,.89),C=Xn(S.addScaledVector(y,g*.16).addScaledVector(c,-r*.14),1,.5);n(x,w,T,i),n(T,w,C,i),n(T,C,A,i),n(T,A,M,i);let E=d(m-Math.PI*.2),R=d(m+Math.PI*.2);n(f,E,R,i),n(o,E,R,i);let P=h.clone().addScaledVector(y,r*.135).addScaledVector(c,r*.34);n(E,o,Xn(P,.23,1),i)}}function q0(s,t,e){let n=0;return s.map(({joints:i,prop:r,root:c,priority:a,phase:l},h)=>{let f=Math.floor(l*4294967296),u=()=>(f=Math.imul(f,1664525)+1013904223>>>0,f/4294967296),o=t?3:c?8:4,d=i.map((x,M)=>(c?.0114:.0042)*Math.sqrt(x.mass)*(.8+.36*l)*(M?x.children.length?1:.21:.34)),p=i.map((x,M)=>{let T=c?8e-4+.46*d[M]:.002+.66*d[M];return x.p.clone().addScaledVector(x.n,M?T+x.lift:-1.13*d[M])}),m=i.map((x,M)=>{let T=x.children[0]??M,S=x.parent<0?M:x.parent;return p[T].clone().sub(p[S]).normalize()}),y=i.map((x,M)=>{let T=c?6.28*l+.21*x.depth:void 0;return ps(p[M],m[M],x.n,d[M],o,T)}),g=[],b=0;for(let x=1;x<i.length;x++){let M=i[x];b=Math.max(b,M.depth);let T=M.parent,S=i[T].children[1]===x,w=M.depth-1|M.gate<<5;S&&g.push(w|M.mass<<11);let A=(F,N=w)=>(k,O,U,X,W=X,J=X)=>{e(k.p,O.p,U.p,F+h/Qo,[k.code|N,O.code|N,U.code|N],X,W,J),n+=3},C=p[x],E=p[T],R=S?ps(E,C.clone().sub(E).normalize(),i[T].n,Math.min(d[T],d[x]*1.13),o):y[T],P=A(c?23:20),I=c&&!t&&!S&&T?jm(E,C,m[T],m[x],M.n,.5*(d[T]+d[x]),6.28*l+.21*(M.depth-.5)):void 0;if(I&&qr(R,I,P),qr(I??R,y[x],P,R),M.hold&&Zm(M,C,d[x],A(23,w+1+(M.gate?32:0))),c)continue;let L=x%2?1:-1;W0(C,M,L,u,t,A(21)),!t&&(M.children.length===0||u()<.42)&&W0(C,M,-L,u,!1,A(21)),!M.children.length&&!t&&$m(C,M.n,u,A(22))}let{p:_,n:v}=i[0];return{x:_.x,y:_.y,z:_.z,nx:v.x,ny:v.y,nz:v.z,prop:r,root:c,priority:a,phase:l,depth:b,forks:Uint16Array.from(g),end:n}})}var Qm=[],t1=[],Wc=1/Math.hypot(.45,.85);function e1(s,t){let e=t?t1:Qm;return e[s]??=Array.from({length:s},(n,i)=>{let r=i+1===s,c=(i+1)/s,a=Math.round(24*c)<<18,l=t?1-.94*Math.max(0,(c-.35)/.65)**1.6:r?0:Math.sin(Math.PI*c)**.74*(s>4&&i%2?.78:1),h=r?0:Math.min(1,.092*(1-c)+1.07*Math.sin(Math.PI*c));return{breadth:l,envelope:h,left:a,right:a+((r&&!t?1:2)<<16)}}),e[s]}function Y0(s,t){let e=[0,0,0];function n(r,c,a,l,h,f,u,o=.2,d=3,p=!1){let m=Math.cos(c),y=Math.sin(c),g=f<10,b=f>=10&&f<11&&d===3,_=p?m*.38-y*.23:m*.56-y*.29,v=(R,P)=>{let I=a*R*(g?.39+.61*R:1),L=P*h+(p?.033*a*(m-y)*R*R:0);return[r[0]+I*m-y*L,r[1]+l*R+o*R*(1-R)+L*_*R,r[2]+I*y+m*L]},x=[m*.45*Wc,.85*Wc,y*.45*Wc],M=p?((Math.round(c*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/a))):Math.round(u*32768),T=p?.092:b?.84:g?.8:.12,S=e1(d,g),w=v(0,-T),A=v(0,T),C=p?M+(Math.round(h*T*500)<<5):M,E=C+(2<<16);for(let R=0;R<d;R++){let P=(R+1)/d,{breadth:I,envelope:L,left:F,right:N}=S[R],k=p?L:I,O=v(P,k);if(g){let W=v(R/d,0),J=v(P,0),$=1/Math.hypot(J[0]-W[0],J[1]-W[1],J[2]-W[2]);for(let st of[0,1,2])x[st]=(J[st]-W[st])*$}e[0]=C,e[1]=E;let U=p?M+(Math.round(h*k*500)<<5):M;if(e[2]=U+N,s(w,A,O,f,e,x),!k)break;let X=v(P,-k);e[1]=U+N,e[2]=U+F,s(w,O,X,f,e,x),w=X,A=O,C=U+F,E=U+N}}function i(r,c,a,l,h,f){let u=l>=11?t?4:7:t?3:4,o=(3<<16)+Math.round(.87*32768),d=(24<<18)+o,p=[o,d,o],m=[d,d,o],y=b=>{let _=a*(1-.68*b);return Array.from({length:u},(v,x)=>{let M=2*Math.PI*x/u;return[r[0]+_*Math.cos(M),r[1]+c*b,r[2]+_*Math.sin(M)]})},g=y(0);for(let b=f>0?0:1;b<=h;b++){let _=y(f+b/h*(1-f));for(let v=0;v<u;v++){let x=(v+1)%u;s(g[v],_[v],g[x],l,p,r),s(_[v],_[x],g[x],l,m,r)}g=_}}return{blade:n,stem:i}}var n1={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var Yr=Math.PI*2,Xc=2.399963,Z0=s=>Array.from({length:s},(t,e)=>{let n=Yr*e/s;return{theta:n,c:Math.cos(n),s:Math.sin(n)}}),i1={3:Z0(3),6:Z0(6)},Ie=(s,t,e,n)=>[s[0]+Math.cos(t)*e,s[1]+n,s[2]+Math.sin(t)*e];function j0(s,t,e,n,i,r,c,a){let l=[0,0,0],h=(x,M)=>1<<23|M<<21|64+Math.round((x[0]-s[0])*288)<<14|35+Math.round((x[1]-s[1])*240)<<7|64+Math.round((x[2]-s[2])*288);function f(x,M,T,S=0,w=S,A=w){l[0]=h(x,S),l[1]=h(M,w),l[2]=h(T,A),a(x,M,T,t,l)}let u=e*(.995+.063*Math.cos(3*i)),o=x=>Ie(s,i+.49*Math.sin(x*8.1+i),n*x*x*.31,x*u),d=c?r?6:4:r?12:6,p=c?5:r?15:8,m=[],y=[];for(let x=0;x<=p;x++){let M=x/p,T=o(M),S=n*Math.sin(Math.PI*M)**.51*(.91-.36*M+.055*Math.sin(18*M+i)+.033*Math.sin(32*M-i)),w=[],A=[];for(let C=0;C<d;C++){let E=i+Yr*(C+.36*x+.136*Math.sin(x*4.72+C*1.92))/d,R=.093*Math.cos(1.98*E+8*M)+.062*Math.sin(E*3.34+x*1.13),P=(x+2*C)%3===0,I=(.24*Math.sin(7.1*E+x)+(P?.15:-.04))*u/p,L=x===0||x===p?T:Ie(T,E,S*((P?1.07:.9)+R),I);w.push(L),A.push(x===p?1:+(x>0&&(c&&P||R>.13)))}if(x)for(let C=0;C<d;C++){let E=(C+1)%d;if(!c&&x>1&&x<p&&(x+2*C)%3===0){let R=i+Yr*(C+.36*x+.21*Math.sin(1.97*C+x))/d,P=Ie(w[C],R,n*(.117+.058*Math.cos(5*R)),u*.015);f(m[C],m[E],P,y[C],y[E],1),f(m[E],w[C],P,y[E],A[C],1),f(w[C],m[C],P,A[C],y[C],1);let I=(.012+.097*n)*(1.08-.2*M);_(P,R,I,x%2?-1:1),r&&C<3&&x%2===0&&_(P,R,I*.78,-1)}else x>1&&f(m[C],m[E],w[C],y[C],y[E],A[C]);x<p&&f(m[E],w[E],w[C],y[E],A[E],A[C])}m=w,y=A}function g(x,M,T){let S=(E,R)=>2*Math.round((E-R)*.5)+R,w=S(64+(x[0]-s[0])*288,T),A=S(35+(x[1]-s[1])*240,M>>1),C=S(64+(x[2]-s[2])*288,M&1);return 7<<21|w<<14|A<<7|C}function b(x,M,T){let S=(.143+.031*Math.sin(2.6*M))*(1-T*.48),w=.13+.32*Math.cos(2.45*M)+.73*T,A=.12*Math.sin(M*6.1),C=M+.3*Math.sin(4*M),E=U=>Ie(x,M+(C-M)*U,S*U,S*(w+.48*(1-U))*U),R=E(1),P=E(c?.5:1/3),I=Ie(P,M-1.57,.158*S,-S*A),L=Ie(P,M+1.57,.158*S,S*A),F=g(x,0,0),N=g(I,1,0),k=g(L,1,1),O=g(R,3,0);if(a(x,I,L,t,[F,N,k]),c)a(I,R,L,t,[N,O,k]);else{let U=E(.6666666666666666),X=Ie(U,C-1.57,.131*S,-.34*S*A),W=Ie(U,C+1.57,.131*S,.34*S*A),J=g(X,2,0),$=g(W,2,1);a(I,X,L,t,[N,J,k]),a(L,X,W,t,[k,J,$]),a(X,R,W,t,[J,O,$])}}function _(x,M,T,S){let w=M+S*(.64+.52*Math.sin(2.3*M)),A=T*(.84+.31*Math.sin(M*6.13+S)),C=.6*Math.cos(2.9*M),E=Ie(x,w,A*.56,A*.6),R=Ie(E,w+S*.91,A*.57,A*(.46+C)),P=w+Math.PI/2,I=Ie(x,P,.0023,0),L=Ie(E,P+S*.54,.00141,37e-5);f(x,I,L,2),f(x,L,E,2),f(E,L,R,2)}let v=c?3:r?22:7;for(let x=0;x<v;x++){let M=i+Xc*x+.19*Math.sin(7.1*x+i),T=(x+.3)*.912/v;b(o(T),M,T)}}function J0(s,t,e,n,i,r,c,a){let l=n1[s],h=l.height+(n-1.42)*l.scatter,f=i()*Yr,u=s==="Low screen of green",o=8;function d(b,_,v,x){let M=b[0]===t,T=x===void 0?.74:.36,S=[],w=[];for(let A=0;A<b.length;A++){let C=A/(b.length-1),E=b[Math.max(0,A-1)],R=b[Math.min(A+1,b.length-1)],P=R[0]-E[0],I=R[1]-E[1],L=R[2]-E[2],F=x===void 0?0:I/Math.hypot(P,L),N=M&&A===1,k=_*(M&&A===2?1.08:1-T*C),O=M&&A<2?16:21,U=Math.round(24*C)<<18|3<<16|O,X=[],W=i1[v].map(({theta:J,c:$,s:st},Tt)=>{if(x!==void 0){if(A)X.push(w[Tt]|U);else{let $t=x+Math.atan2($,-st*F),we=16+Math.round(15*st/Math.sqrt(1+st*st*F*F));X.push(U|(Math.round(64*$t/Yr)&63)<<10|we<<5)}return Ie(b[A],x+Math.PI/2,k*$,k*st)}let Xt=N?.48:-($*P+st*L)/Math.max(1e-4,I),ae=16+Math.round(15*Xt/Math.sqrt(1+Xt*Xt));if(X.push(U|Math.round(64*Tt/v)<<10|ae<<5),N){let $t=Math.cos(3*J+f)+.37*Math.sin(J+f);return Ie(b[A],J,_*(1.86+.62*$t),-.008*$t)}return Ie(b[A],J,k,0)});if(A)for(let J=0;J<v;J++){let $=(J+1)%v;r(S[J],W[J],S[$],e,[w[J],X[J],w[$]]),r(W[J],W[$],S[$],e,[X[J],X[$],w[$]])}S=W,w=X}}function p(b,_,v,x){let M=l.length*(1.21-.32*v)*(x?.91:v>.83?.83:1)*(1+.08*Math.sin(_*2.46)),T=M*(.57+.08*Math.cos(_*4.1)),S=(.16+.16*v+.18*Math.sin(_*3.21))*T,w=Ie(b,_,T,S),A=s==="Sativa"||s==="Tall stand",C=a&&v>=.6?1:a||x?2:A&&v<.67?4:3,E=(u?-.23:-.44)+.48*v+.16*Math.sin(9.5*_),R=.29*Math.sin(2*_),P=.402+1.51*l.width/l.length;d([b,w],.0049,3,_);for(let I=-C;I<=C;I++){let L=Math.abs(I)/C,F=(1-.63*L**1.49)*(1+.034*Math.sin(13*_+I*3.9)),N=M*F,k=I*(P+.051*L+.018*Math.sin(I+_)),O=a||x||L===1?4:I===0?8:6,U=E*Math.cos(k)+R*Math.sin(k)-.11*L,X=l.width*F**.79*(x||v>=.83?.82:1),W=_+k,J=.6+.16*Math.sin(2*W);c(w,W,N,N*U,X,e,1,J*N,O,!0)}}let m=[t];for(let b=0;b<o;b++){let _=b/(o-1),v=l.start+(1-l.start)*_,x=Ie(t,f+_*1.5,v*v*.057,v*h);m.push(x)}let y=[t[0],t[1]+.075,t[2]],g=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];d([t,y,g,...m.slice(1)],.016,a?3:6);for(let b=0;b<o;b++)p(m[b+1],f+Xc*b,b/o,!1);p(m[o],f+.94,.76,!0),p(m[o-1],f-1.42,.69,!0),j0(m[o],e,l.flower,l.radius,f,!0,a,r);for(let b=0;b<l.branches;b++){let _=b/l.branches,v=f+1.26+Xc*b,x=m[1+Math.floor(_*5)],M=l.reach*(1+.18*Math.sin(v*2.72))*(u?1:1-.4*_),T=l.crown+(1-l.crown)*_+(i()-.5)*.09,S=t[1]+h*T-x[1],w=[x,Ie(x,v,M*.49,S*.21),Ie(x,v+.07,M*.85,S*.59),Ie(x,v+.12,M,S)];d(w,.008,3),!a&&(b%2===0||l.branches<6)&&p(w[1],v-.57,.44,!0),!a&&l.branches===4&&p(w[2],v+2.13,.64,!0),a||p(w[2],v+.49,.66,!0),p(w[3],v-.28,.86,!0);let A=u?.96:.7+.18*_;j0(w[3],e,l.flower*A,l.radius*A,v,!1,a,r)}}function K0(s,t,e){let n=s.waterfallShape==="Multnomah";if(!n&&s.waterfallShape!=="Latourell")return;let i=-.72,{cos:r,sin:c,PI:a}=Math;function l(o,d,p,m,y,g=0){t(o,d,p,g,y),t(o,p,m,g,y)}function h(o,d,p,m,y){let g=e?3:9,b=(_,v)=>{let x=_/g,M=v%6*a/3+.18*r(y),T=m*(1+.07*c(y+_*5)+.05*c(M*2+y));return[o+T*r(M)+.036*c(y+x*5)+.06*(o-i)*x,-.7+x*(p+.7)+.034*c(M+y),d+T*c(M)+.052*c(x*7+y)]};for(let _=0;_<6;_++){for(let v=0;v<g;v++)l(b(v,_),b(v+1,_),b(v+1,_+1),b(v,_+1),.84+.16*r(y+v*.8));t(b(g,_+1),b(g,_),[o+.06*(o-i),p,d],0,1.12)}}for(let o=-18;o<=18;o++){let d=o*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=c(o*52.8),y=6.1+.18*m+p*(1.16+.98*r(o*.93));if(h(i+d,-3+.23*c(d*3.7),y,.21,o*11.4),!n){let g=.44+.23*m+p*(2.53+1.59*r(d*2.17));h(i+d,-2.58+.13*m,g,.22,o*3.47)}}if(!n)return;for(let o=-10;o<=10;o++){let d=o*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*r(o*2));for(let y=0;y<3;y++)h(i+d,-2.67+y*.48+p*.24,m,.36,o*7+y);p>.45&&h(i+d,-.78,m+.13,.45,o)}function f(o,d,p,m,y,g,b=0){let _=[i+o,p,y],v=[i+d,p+b,y],x=[i+d,m+b,y],M=[i+o,m,y],T=([S,w])=>[S,w,y-g];l(_,v,x,M,1.46,6),l(T(M),T(x),T(v),T(_),1.33,6);for(let[S,w]of[[_,M],[M,x],[x,v],[v,_]])l(S,w,T(w),T(S),1.33,6)}let u=o=>2.24-.26*o*o;for(let o=-20;o<20;o++){let d=o/10;f(d,d+.1,u(d),u(d)+.14,-.46,.38,u(d+.1)-u(d))}f(-2.92,2.92,2.38,2.48,-.44,.42);for(let o of[-.44,-.81]){f(-2.92,2.92,2.67,2.71,o,.05);for(let d=-13;d<=13;d++){let p=d*.216;f(p-.019,p+.019,2.48,2.68,o,.05),d%2===0&&Math.abs(d)<10&&f(p-.036,p+.036,u(p)+.09,2.39,o-.03,.06)}}}var qc=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],$0=.035;function Q0(s,t,e,n,i,r,c,a,l,h,f){let{floor:u,hypot:o,max:d,min:p,sin:m,cos:y}=Math,g=[],b=[],_=(O,U,X)=>{let W=m(O*127.1+U*311.7+X*74.7+a*53.3)*43758.5453;return W-u(W)},v=t-i,x=t+1.02*i*y(c),M=h(e),T=n*M,S=Math.tan(c)*M,w=1/o(1,S),A=S*w,C=.4+.12*_(0,0,1),E=Math.PI*_(0,0,2),R=T*(_(0,0,3)-.5),P=r*(_(0,0,4)-.5),I=.15+.6*_(0,0,5);function L(O,U,X){let W=1.04-.07*(X-v)/(x-v),J=e+U*W,st=[(s*M+O*W*w+S*(X-t))/h(J),X-O*W*A,J];return g.push(st),st}function F(O,U){let X=C*(O+U/2+.52*(_(O,U,6)-.5)),W=C*(U*.866+.52*(_(O,U,7)-.5));return[X*y(E)-W*m(E),X*m(E)+W*y(E)]}let N=new Map,k=Math.ceil(1.6*(T+r)/C);for(let O=-k;O<=k;O++)for(let U=-k;U<=k;U++){let[X,W]=F(O,U),J=d(Math.abs(X)/T,Math.abs(W)/r);if(J>1)continue;let $=x-I*o(X-R,W-P)-.7*_(O,U,8)**2;J>.6&&_(O,U,9)<.3&&($-=x*(.05+.4*_(O,U,10)**2));let st=_(O,U,11)<.2?1.2:.25;N.set(`${O},${U}`,{u:X,w:W,top:$,tu:st*(_(O,U,12)-.5),tw:st*(_(O,U,13)-.5),tone:l*(.86+.28*_(O,U,14))})}for(let[O,U]of N){let[X=0,W=0]=O.split(",").map(Number),{u:J,w:$,top:st,tone:Tt}=U,Xt=qc.map(([At,Ot])=>N.get(`${X+At},${W+Ot}`)),ae=qc.map(([At,Ot],he)=>{let[ve,Be]=qc[(he+1)%6],Ce=F(X+At,W+Ot),an=F(X+ve,W+Be);return[(J+Ce[0]+an[0])/3,($+Ce[1]+an[1])/3]}),$t=(At,Ot)=>{let[he,ve]=ae[Ot];return At?At.top+At.tu*(he-At.u)+At.tw*(ve-At.w):v},we=Xt.map((At,Ot)=>[Ot,(Ot+5)%6].some(he=>$t(U,he)>$t(At,he)-$0)),Pn=(At,Ot,he)=>{let[ve,Be]=ae[At];return L(ve+(J-ve)*he,Be+($-Be)*he,Ot)},ti=f?0:$0,pn=ae.map((At,Ot)=>Pn(Ot,$t(U,Ot),we[Ot]&&we[(Ot+1)%6]?2.4*ti/C:0)),Je=L(J,$,st),rn=[],on=1+1.6*_(X,W,15);for(let At=st-on*(.4+_(X,W,16)),Ot=17;!f&&At>0;Ot++)rn.unshift(At),At-=on*(.6+.8*_(X,W,Ot));for(let At=0;At<6;At++){let Ot=(At+5)%6,he=Tt*(we[At]?1.1:.7);if(b.push([Je,pn[At],pn[Ot],[Tt*1.05,he,he]]),!we[At])continue;let ve=Xt[At],Be=B=>p($t(ve,B),$t(U,B)-ti)-.15,Ce=d(Be(At),Be(Ot)),an=(B,G)=>{let z=(V,Z,j)=>{let et=$t(Xt[G],B)>V,tt=ve&&V<$t(ve,B)+.1?.6:1;return{p:Pn(B,V,et?0:Z),tone:Tt*(et?.5:1.08)*tt*j}};return[z(Be(B),0,1),...rn.filter(V=>V>Ce+.08).flatMap(V=>[z(V-.07,0,1),z(V,.07,.45),z(V+.03,0,1)]),z($t(U,B)-ti,0,1),...f?[]:[{p:pn[B],tone:Tt*1.2}]]},gi=an(Ot,Ot),Fs=an(At,(At+1)%6);for(let B=1;B<gi.length;B++){let G=gi[B-1],z=gi[B],V=Fs[B],Z=Fs[B-1];b.push([G.p,z.p,V.p,[G.tone,z.tone,V.tone]],[G.p,V.p,Z.p,[G.tone,V.tone,Z.tone]])}}}return{points:g,faces:b}}var{sin:mn,cos:Nn,PI:th}=Math;function eh(s,t,e){let n=s.region==="Cavern",i=s.shelter==="Deep cave"||n&&s.shelter==="Landscape",r=i||s.shelter==="Rock shelter";if(!n&&!r)return;function c(o,d,p,m){let y=Array.from({length:o+1},(g,b)=>p(b/o,0));for(let g=1;g<=d;g++){let b=y.map((_,v)=>p(v/o,g/d));for(let _=0;_<o;_++)t(y[_],b[_],y[_+1],6,m),t(y[_+1],b[_],b[_+1],6,m);y=b}}if(n){let o=e?54:104,d=e?42:82,p=(m,y,g)=>{let b=th*m,_=-4.4+y*14.1+mn(b*5.4)*.51+Nn(b*13+y*8)*.11,v=.42*Nn(9*b+.21*_)+.19*mn(b*24+_*.77)+.09*Nn(41*b-1.8*_),x=.43*mn(_*1.47+4*b)+.18*Nn(_*2.62-11*b)+.09*mn(_*4.3+29*b),M=v+x,T=6.74+.45*mn(y*7)+M*.61+g*2.5,S=9.25*s.caveHeight+1.24+.49*Nn(8*y)+M+.23*mn(13*y+6*b)+g*2.5;return[-.52+Nn(b)*T+.21*mn(_),-1.55+mn(b)*S,_]};c(o,d,(m,y)=>p(m,y,0),.77),c(o,d,(m,y)=>p(1-m,y,1),.86),c(o,5,(m,y)=>p(1-m,0,y),.7),c(o,5,(m,y)=>p(m,1,y),.79)}if(!r)return;let{x:a,y:l,z:h}=We,f=(o,d)=>{let p=2*d-1,m=th*(o-.5),y=Math.sqrt(Math.max(0,1-p*p)),b=(i?2.36:2.03)*y*(1+.036*Nn(18*d)+.033*mn(34*d)),_=a-2.94+.14*Nn(9*d),v=.09*mn(21*d+4*m)+.065*Nn(47*d-9*m)+.034*mn(67*d+3*m),x=1.59+b+v,M=3.77+.35*(s.caveHeight-1)+.18*Nn(7*d)+v,T=mn(m)*(.65+.08*Nn(d*33))-.63*Math.min(0,mn(m))**2*(1-y),S=1-Nn(m);return[_+Nn(m)*x,l+M+T+S*(mn(m)>0?2.65:-1.75),h-.45+p*(i?2.26:1.96)]},u=e?22:44;c(u,e?30:64,(o,d)=>f(1-o,d),.74);for(let o of[0,1]){let d=[a-2.94,l+3.28,h-.45+(2*o-1)*(i?2.26:1.96)];for(let p=0;p<u;p++)t(d,f((p+o)/u,o),f((p+1-o)/u,o),6,.73)}}var nh=101325,s1=Ft({gasPressure:[nh,"Air pressure",.01,nh,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),Rw={"Sea level":s1.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var r1=2501e3,o1=333500;var Iw=r1/o1;var Fw=Ft({laminar:[0,"Laminar flow",0,100,1,"%","Smooth the falling sheet into a clearer jet. Rocks still separate and redirect the stream."],laminarReach:[76,"Clear length",0,100,1,"%","Move the end of the smooth core down the fall. Breakup returns gradually below this point."],laminarRipple:[18,"Capillary ripple",0,100,1,"%","Raise fine rings on the clear jet near its breakup point. Surface tension and viscosity change their spacing and strength."],sputter:[0,"Sputter",0,100,1,"%","Interrupt the feed with timed bursts. Full depth shuts the flow between bursts."],sputterHz:[2.3,"Burst rate",.1,12,.01,"Hz","Set bursts per second before irregularity. Travel delay carries the pattern from the lip toward the pool."],sputterDuty:[45,"Open time",5,95,1,"%","Keep the valve open for this fraction of each cycle. Lower values deliver shorter spurts."],sputterDrift:[12,"Irregularity",0,100,1,"%","Vary the spacing and length of the bursts over time. Zero locks the rhythm."],jetSpray:[0,"Spray amount",0,100,1,"%","Break off a spray from the moving water. The valve, flow and ice fraction control how much water leaves."],jetRelease:[9,"Release height",0,96,1,"%","Place the spray source this far from the lip toward the pool."],jetSpeed:[3.2,"Launch speed",0,15,.05,"m/s","Set the outward speed before gravity and air resistance bend the spray."],jetAim:[0,"Aim",-180,180,1,"\xB0","Turn the spray left or right. Zero aims away from the cliff."],jetLift:[12,"Elevation",-85,85,1,"\xB0","Positive angles send the spray above the outlet. Negative angles aim it toward the water."],jetCone:[34,"Fan angle",0,90,1,"\xB0","Spread droplets away from the aim direction. Zero concentrates the stream."],jetAspect:[35,"Fan height",0,100,1,"%","Flatten the spray into a thin fan or expand it into a circular cone."],jetRim:[12,"Hollow core",0,100,1,"%","Move droplets toward the edge of the spray cone. Full strength leaves an open middle."]});var or=6.4;var Jw=Ft({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var ca=-.72,Yc=9.65,Zr=11.61,ih=s=>7.6*s.stackHeight,la=s=>s?8.35:7.55,Zc=s=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,la(s)-.33,-3.49,.64]],ha=s=>[{pitch:1.38,bottom:s?8.6:7.92,top:10.56,z:-7.6,bays:9},{pitch:1.26,bottom:10.78,top:11.97,z:-9.55,bays:7},{pitch:1.07,bottom:6.74,top:8.94,z:-7.74,bays:5}],sh=s=>[la(s),...ha(s).flatMap(({pitch:t,bottom:e,top:n,z:i})=>[t,e+.28,n-.26,i]),...Zc(s).flat()],t5=sh(!0),e5=sh(!1);var kn=1,Kt=2,Nt=3,jc=4,a1=5,ua=6,rh=7,oh=8,Un=9,Jc=10,ar=11,ah=12,qn=13,c1=14,l1=15,h1=16,lh=ha(!1)[2].top+.22;function ch(s,t){return{x:ca+s*(Yc+1.71),post:ca+s*9.115,z:-9.23-t*.91,high:10.75+.08*t,low:lh+1.16}}function Kc(s,t){let e=-s.depth-.4,n=or-(s.riverEnabled?.15:.01),i=ca,[r,c,a]=ha(s.riverEnabled);function l(v,x,M,T,S,w=6){t(v,x,M,w,S),t(v,M,T,w,S)}function h(v,x,M,T,S,w,A,C=T,E=A){let R=[v-x,S,C],P=[v+x,S,C],I=[v+x,S,M],L=[v-x,S,M],F=[v-x,w,T],N=[v+x,w,T],k=[v+x,w,M],O=[v-x,w,M],U=S===e?4:6;l(R,P,N,F,A,U),l(P,I,k,N,A,U),l(I,L,O,k,A,U),l(L,R,F,O,A,U),l(F,N,k,O,E,U),S!==e&&l(R,L,I,P,A)}function f(v,x,M,T,S){for(let w of[.18,.44])h(v,x,M-.02,M+.02,T+w,T+w+.04,Nt);for(let w=0;w<=S;w++)h(v-x+2*x*w/S,.023,M-.025,M+.025,T,T+.48,Nt)}function u(v,x,M,T,S=12,w="y"){function A(C,[E,R]){let P=2*C*Math.PI/S,I=R*Math.cos(P),L=R*Math.sin(P);return w==="y"?[v+I,x+E,M+L]:[v+E,x-I,M+L]}for(let[C,E]of T.entries()){let R=T[C+1];if(!R)break;let P=E[2],I=A(0,E),L=A(0,R);for(let F=1;F<=S;F++){let N=A(F,R),k=A(F,E);E[1]===0?t(I,L,N,6,P):R[1]===0?t(I,L,k,6,P):l(I,L,N,k,P),I=k,L=N}}}function o(v,x,M,T,S,w,A){let C=(E,R,P)=>[v+w*Math.cos(E*Math.PI/6),R,P+w*Math.sin(E*Math.PI/6)];for(let E=0;E<12;E++)l(C(E,x,T),C(E,M,S),C(E+1,M,S),C(E+1,x,T),A)}function d(v){let{x,post:M}=ch(v,0),T=lh;h(x,.39,-11.48,-8.79,T,T+.39,Nt),h(x,.45,-11.54,-8.73,T+.39,T+.46,Un);for(let S=0;S<3;S++){let{z:w,high:A,low:C}=ch(v,S);h(M,.29,w-.087,w+.087,A-.13,A+.05,Nt),o(x,T+.46,C,w,w,.065,Nt);for(let E=0;E<4;E++){let R=T+.5+E*.14;u(x,R,w,[[0,.054,Kt],[0,.133,Kt],[.035,.133,Kt],[.085,.056,Kt]],6)}h(x,.091,w-.083,w+.083,C-.077,C+.044,Un)}}h(i,4.08,-11,s.riverEnabled?-3.38:-3.26,e,n,Kt);for(let v of[-1,1]){let x=i+v*4.09;h(x,.51,-9,-2.86,e,7.78,Kt,-1.71),h(x,.59,-8.8,-2.79,7.78,7.99,Kt),h(x,.41,-5.1,-3.06,7.99,8.38,Nt),h(x,.47,-5.18,-3,8.38,8.46,Un,-3,ar);for(let T of[-1,1])h(x+T*.38,.046,-3.05,-2.796,e,7.78,Nt,-1.65),h(x+T*.38,.075,-3.13,-2.74,7.6,7.78,Kt);let M=i+v*6.26;h(M,1.67,-12,-3.94,e,6.92,Kt,-2.26),h(M,1.72,-9.8,-3.81,6.92,7.12,Kt),f(M,1.63,-3.92,7.12,6);for(let T=0;T<3;T++)h(M+(T-1)*1.02,.125,-4.1,-3.67,e,6.92,Kt,-1.92);for(let T of[-1,1]){let S=M+T*.51,w=A=>-3.58+1.69*(6.92-A)/(6.92-e);o(S,e,6.89,w(e),w(6.89),.192,Nt);for(let A=.52;A<6.9;A+=1.5)h(S,.235,-3.98,w(A),A-.04,A+.04,Nt),u(S,A,w(A),[[-.05,.17,Nt],[-.05,.224,Un],[.05,.224,Nt],[.05,.17,Nt]]);h(S,.24,-4.06,-3.33,6.81,6.99,Nt)}for(let[T,S,w,A]of Zc(s.riverEnabled)){let C=i+v*T;h(C,.038,w-.76,w+.034,S+.14*A,S+.19*A,Nt),u(C,S,w,[[-.08*A,0,rh],[-.06*A,.087*A,rh],[.04*A,.1*A,Kt],[.04*A,.193*A,Nt],[.077*A,.193*A,Nt],[.16*A,.053*A,Nt],[.16*A,0,Nt]])}}let p=la(s.riverEnabled);for(let v=-1;v<=1;v++){let x=i+v*2.4;h(x,1.18,-4.57,-4.15,p-.52,p,ua);for(let M of[-.52,-.063])h(x,1.19,-4.23,-3.87,p+M,p+M+.063,Nt);for(let M=0;M<6;M++){let T=x-1.14+.38*(M+M%2),S=T+(M%2?-.38:.38),w=p-.46,A=p-.06;l([T-.04,w,-3.92],[T+.04,w,-3.92],[S+.04,A,-3.92],[S-.04,A,-3.92],Un);for(let C of[-1,1]){let E=T+C*.04,R=S+C*.04,P=C===-1?-4.15:-3.92,I=C===-1?-3.92:-4.15;l([E,w,P],[E,w,I],[R,A,I],[R,A,P],Nt)}(M%2===0||M===5)&&h(T,.072,-3.96,-3.88,w-.025,w+.051,Nt),M%2===0&&h(S,.072,-3.96,-3.88,A-.051,A+.025,Nt)}h(x,.518,-4.6,-3.9,p+.25,p+.343,Nt);for(let M of[-.394,.394])h(x+M,.079,-4.396,-4.1,p+.343,p+.703,Nt,-3.999),h(x+M,.088,-4.41,-4.091,p+.703,p+.735,Un);u(x,p+.583,-4.25,[[-.534,0,Un],[-.534,.072,Nt],[-.301,.072,Nt],[-.301,.223,Un],[-.254,.223,Nt],[-.254,.145,l1],[.254,.145,Nt],[.254,.223,Un],[.301,.223,Nt],[.301,.072,Nt],[.534,.072,Un],[.534,0,Un]],12,"x")}for(let v of[-1,1])h(i+v*1.2,.11,-8.8,-3.89,n,p,Kt);h(i,4.59,-9,-3.55,p,p+.25,Kt),f(i,3.62,-3.62,p+.25,13);function m(v,x,M,T,S){let w=S.pitch*.5-.18,A=S.bottom+.28,C=S.top-.26,E=Math.min(.255,(C-A)*.17),R=C-E,P=(N,k,O)=>[v+T*N+M*O,k,x-M*N+T*O];for(let N of[-1,1]){let k=N*w,O=N*(w+.047),U=Math.min(k,O),X=Math.max(k,O),W=N===1?.035:-.07,J=N===1?-.07:.035;l(P(k,A,W),P(k,R,W),P(k,R,J),P(k,A,J),Nt),l(P(U,A,.035),P(X,A,.035),P(X,R,.035),P(U,R,.035),Nt)}let I=S===c?6:S===a?8:10,L=P(0,A,-.069);t(L,P(w,A,-.069),P(w,R,-.069),6,jc),t(L,P(-w,R,-.069),P(-w,A,-.069),6,jc);for(let N=0;N<I;N++){let k=2*N/I-1,O=2*(N+1)/I-1,U=w*k,X=w*O,W=C-E*k*k,J=C-E*O*O;t(L,P(X,J,-.069),P(U,W,-.069),6,jc),l(P(U,W,-.07),P(X,J,-.07),P(X,J,.04),P(U,W,.04),Nt),l(P(U,W,.04),P(X,J,.04),P(X,J+.046,.04),P(U,W+.046,.04),Nt);let $=k>=-.25&&O<=.25,st=$?.17:.114;l(P(U,W+.046,.04),P(X,J+.046,.04),P(X,J+st,.04),P(U,W+st,.04),$?Kt:kn),l(P(U,W+st,.04),P(X,J+st,.04),P(X,J+st,-.1),P(U,W+st,-.1),kn)}let F=w+.093;l(P(-F,A,.183),P(F,A,.183),P(F,A,-.1),P(-F,A,-.1),Kt),l(P(-F,A-.09,.17),P(F,A-.09,.17),P(F,A,.183),P(-F,A,.183),Kt),l(P(-F,A-.09,-.1),P(F,A-.09,-.1),P(F,A-.09,.17),P(-F,A-.09,.17),Kt),l(P(F,A-.09,.17),P(F,A-.09,-.1),P(F,A,-.1),P(F,A,.183),Kt),l(P(-F,A-.09,-.1),P(-F,A-.09,.17),P(-F,A,.183),P(-F,A,-.1),Kt)}function y(v,x,M=0){let{bays:T,pitch:S,z:w,bottom:A,top:C}=x,E=T*S*.5;h(v,E,-18.5,w-.1,A,C,kn),h(v,E+.11,-18.69,w+.16,A,A+.126,Kt),h(v,E+.14,-18.72,w+.216,C,C+.135,Kt),h(v,E+.167,-18.76,w+.257,C+.135,C+.22,Un,w+.257,ar);for(let R=0;R<=T;R++){let P=v-E+R*S,I=R===0||R===T,L=I?.157:.122;if(h(P,L,w-.21,w+(I?.23:.112),A+.092,C,kn),h(P,L+.015,w-.12,w+(I?.26:.14),C-.196,C-.083,Kt),R===T)break;m(P+S*.5,w,0,1,x),(x!==r||Math.abs(P+S*.5-i)<4)&&m(P+S*.5,-18.6,0,-1,x)}if(M)for(let R=-4;R<=4;R++)m(v+M*(E+.1),-13.16-R*S,M,0,x)}function g(v,x,M,T){let S=T+.644,w=T+.162;h(v,M+.09,x-.878,x+.878,T,w,ar);for(let A of[-1,1]){let C=v-M*A,E=v+M*A,R=x+A*.8;l([C,w,R],[E,w,R],[E,S,x],[C,S,x],c1),t([E,w,R],[E,w,x-A*.8],[E,S,x],6,Nt)}h(v,M+.05,x-.065,x+.065,S-.039,S+.035,ar)}function b(v,x,M,T){h(v,1.365,x-1.365,x+1.365,e,11.19,kn),h(v,1.546,x-1.546,x+1.546,11.19,11.262,Kt),h(v,1.267,x-1.267,x+1.267,11.262,11.524,kn),h(v,1.315,x-1.315,x+1.315,11.524,Zr,ar);let S=(T?r.top:a.top)+.22;for(let A of[-1,1]){T&&h(v+A*.934,.118,x-1.484,x-1.296,-.25,S,kn);for(let C of[-1,1])h(v+A*1.241,.25,x+C*1.241-.25,x+C*1.241+.25,S,T?11.07:10.784,kn)}function w(A,C){let E=(R,P,I)=>[v+C*R+A*I,P,x-A*R+C*I];l(E(-1,S,1.377),E(1,S,1.377),E(1,11.19,1.377),E(-1,11.19,1.377),ah);for(let R=0;R<6;R++){let P=(R-2.5)*.4,I=R===0||R===5?.106:.067,L=E(P-I,S,1.552),F=E(P+I,S,1.552),N=E(P+I,11.19,1.474),k=E(P-I,11.19,1.474);l(L,F,N,k,kn),l(F,E(P+I,S,1.357),E(P+I,11.19,1.357),N,kn),l(E(P-I,S,1.357),L,k,E(P-I,11.19,1.357),kn)}}w(0,T?-1:1),w(M,0),T||w(0,-1)}if(!s.riverEnabled){h(i,6.55,-18.6,-6.07,e,r.bottom,Nt);for(let v=-1;v<=1;v++)h(i+2.76*v,1.353,-18.676,-18.562,-.25,r.bottom-.22,h1);for(let v of[-1.5,-.5,.5,1.5])h(i+2.76*v,.161,-19.065,-18.538,-.25,r.bottom-.22,Kt);h(i,4.337,-19.119,-18.55,r.bottom-.22,r.bottom,Kt)}y(i,r),y(i,c);let _=c.top+.22;for(let v=0;v<3;v++)g(i,-10.94-v*3.05,3.782,_);for(let v=0;v<3;v++){let x=_+.287*v,M=2.73-v*.695;h(i,M,-9.96,-9.353,x,x+.228,kn),h(i,M+.044,-9.998,-9.312,x+.228,x+.287,ar)}h(i,1.112,-9.36,-9.296,_,_+.704,ah);for(let v of[-1,1])h(i+1.158*v,.066,-9.384,-9.266,_,_+.802,kn);for(let v of[-1,1]){let x=i+v*Yc;h(x,2.7,-18.6,-7.7,e,a.bottom,Kt,-6.35);for(let M=0;M<3;M++)h(x+v*(M*1.07-.535),.11,-8.1,-7.56,e,a.bottom,Kt,-6.16);y(x,a,v);for(let M=0;M<3;M++)g(x,-12.93-M*2.208,1.917,a.top+.22);d(v);for(let M of[!1,!0]){let T=i+v*(M?5.61:7.54),S=M?-17.32:-10.24;b(T,S,v,M);let w=ih(s),A=Zr+w;u(T,Zr,S,[[0,1.04,Kt],[.138,1.04,Un],[.188,.942,qn],[.37,.942,qn],[.428,.982,qn],[.49,.982,Kt],[.54,.81,a1],[w-.81,.575,qn],[w-.735,.575,qn],[w-.708,.622,qn],[w-.644,.622,qn],[w-.626,.58,qn],[w-.385,.58,qn],[w-.358,.622,qn],[w-.294,.622,qn],[w-.276,.58,qn],[w,.58,Kt],[w,.47,ua],[w-1.2,.47,ua],[w-1.2,0,ua]],36);let C=Zr+.54,E=w-1.35,R=Math.round(E/.31),P=I=>S+.81+.108-.235*I;for(let I of[-1,1])o(T+I*.16,C,C+E,P(0),P(1),.021,Jc);for(let I=0;I<R;I++){let L=(I+.5)/R,F=C+E*L,N=P(L);if(h(T,.16,N-.015,N+.015,F-.014,F+.014,Jc),I%4===0||I===R-1)for(let k of[-1,1])h(T+k*.16,.023,N-.16,N,F-.031,F+.031,Jc)}for(let I of[-1,1]){let L=T+.33*v*I;h(L,.116,S+.54*I-.151,S+.54*I+.151,A-.427,A-.375,Nt),u(L,A-.38,S+.609*I,[[0,.101,Nt],[.037,.101,oh],[.169,.086,oh],[.19,.064,Nt],[.19,.093,Nt],[.222,0,Nt]],8)}}}}var ms=6,u1=6.125,hh=6.1875,uh=6.25,f1=6.375,{sin:Si,cos:cr,max:jr,min:fa,hypot:fh,PI:ph}=Math,dh=2*ph,Jr=1.16,da=.77,gn=Jr+8*da,d1=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],p1=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function mh(s,t){let e=90731,n=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),i=(u,o)=>{let d=2.48*(er(s.opening,jr(.6,s.bankStart),o)-1),p=u<0&&s.fire?1.23*fa(1,jr(0,(o-1.6)/1.43)):0;return u*fa(2.85,jr(p,d))};function r(u,o=ms,d=.016){let p=.84+.24*n(),m=[0,1,2].map(b=>u.reduce((_,v)=>_+v[b]/8,0)),y=(...b)=>{let _=b[0];for(let v=2;v<b.length;v++){let x=b[v-1],M=b[v],T=x.map((A,C)=>A-_[C]),S=M.map((A,C)=>A-_[C]);(T[1]*S[2]-T[2]*S[1])*(_[0]-m[0])+(T[2]*S[0]-T[0]*S[2])*(_[1]-m[1])+(T[0]*S[1]-T[1]*S[0])*(_[2]-m[2])>0?t(_,x,M,o,p):t(_,M,x,o,p)}},g=u.map((b,_)=>{let v=d*(.6+2*n()**3);return[1,2,4].map(x=>{let M=[...b];for(let T of[1,2,4]){if(T===x)continue;let S=u[_^T],w=v/fh(S[0]-b[0],S[1]-b[1],S[2]-b[2]);for(let A of[0,1,2])M[A]+=w*(S[A]-b[A])}return M})});for(let b=0;b<3;b++){let _=(b+1)%3,v=(b+2)%3,x=1<<b,M=1<<_,T=1<<v;for(let S of[0,x])y(g[S][b],g[S|M][b],g[S|M|T][b],g[S|T][b]);if(d)for(let S of[0,M,T,M|T])y(g[S][_],g[S|x][_],g[S|x][v],g[S][v])}if(d)for(let[b,_,v]of g)y(b,_,v)}function c(u,o,d,p,m,y,g,b){r(Array.from({length:8},(_,v)=>[u+(v&1?d:-d),v&2?y:m,o+(v&4?p:-p)]),g,b)}function a(u,o,d,p,m){let y=[u-d,m,o+p],g=[u+d,m,o-p];t(y,[u+d,m,o+p],g,4,.9),t(y,g,[u-d,m,o-p],4,.9)}function l(u,o,d){let m=jr(...d.map(([g])=>g)),y=(g,b)=>{let[_,v]=d[g],[x,M]=d[jr(0,g-1)],[T,S]=d[fa(d.length-1,g+1)],w=dh*b/24,A=fh(T-x,S-M),C=[u+_*Si(w),v,o+_*cr(w)],E=[(S-M)/A*Si(w),(x-T)/A,(S-M)/A*cr(w)];return{p:C,n:E,shade:1-1.5*(m-_)}};for(let g=1;g<d.length;g++)for(let b=0;b<24;b++){let _=y(g-1,b),v=y(g-1,b+1),x=y(g,b),M=y(g,b+1);t(_.p,v.p,x.p,ms,[_.shade,v.shade,x.shade],_.n,v.n,x.n),t(x.p,v.p,M.p,ms,[x.shade,v.shade,M.shade],x.n,v.n,M.n)}}function h(u,o,...d){let p=dh/40,m=(g,[b,,_])=>{let v=p*g,x=(.507-.12*(b-Jr)/(gn-Jr))*(g%2?.957:1);return[u+x*Si(v),b+(_?.(v)??0),o+x*cr(v)]},y=d.at(-1);for(let g=0;g<40;g++){let b=p*g,_=b+p,v=[Si(b),0,cr(b)],x=[Si(_),0,cr(_)],[M,T]=g%2?[2,0]:[4,2];for(let S=1;S<d.length;S++){let w=d[S-1],A=d[S],C=m(g+1,w),E=m(g,A);t(m(g,w),C,E,hh,[M+w[1],T+w[1],M+A[1]],v,x,v),t(E,C,m(g+1,A),hh,[M+A[1],T+w[1],T+A[1]],v,x,x)}}for(let g=0;y[2]&&g<20;g++){let b=m(10+g,y),_=m(11+g,y),v=m(9-g,y),x=m(10-g,y);g>0&&t(b,_,x,ms,y[1]),g<19&&t(x,_,v,ms,y[1])}}for(let u of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=u*3.84-.68+i(u,p),y=d===0?u>0?2:4:d===1?6:8;c(m,p,.99,.99,-s.depth-.1,.7,u1),c(m,p,1.02,1.02,.7,.804),a(m,p,.966,.966,.79),c(m,p,.65,.65,.804,.95),l(m,p,d1);for(let g=0;g<y;g++){let b=Jr+g*da,_=.84+.2*n();h(m,p,[b,.4],[b+.03,_],[b+da,_])}if(d<2){let g=Jr+y*da,b=_=>.3+(d?-u:u)*.2*Si(_)+.04*Si(3*_+p)+.02*Si(8*_);h(m,p,[g,.4],[g+.03,.95],[g,1,b]);continue}l(m,p,p1),c(m,p,.655,.655,gn+.31,gn+.385,uh),c(m,p,.69,.69,gn+.385,gn+.47)}let o=u*3.84-.68;for(let d of[-1,1])c(o,-1.7+d*1.4545,.54,1.4545,gn+.47,gn+.8);c(o,-1.7,.53,2.9,gn+.8,gn+.93,f1);for(let d=0;d<24;d++)for(let p of[-1,1])c(o+p*.57,1.1-d*.243,.045,.06,gn+.82,gn+.93,ms,0);for(let d=0;d<5;d++)d!==(u>0?2:1)&&c(o,.66-d*1.18,.64,.59,gn+.93,gn+1.1);u>0&&hs(t,"cornice",(d,p,m)=>[o+d,gn+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,y=u*(2.36+d*.39)-.64+i(u,m),g=fa(.77,d*.18+.108+n()*.036);c(y,m,.222,.62,-s.depth-.08,g+.014,ms,d<2?.011:0),a(y,m,.208,.6,g)}}function f(u,o,d,p,m){r(Array.from({length:8},(y,g)=>{let b=(u+(g&1))*ph/23,_=g&2?d:o;return[-.68+(3.42+_)*cr(b),8.275+(.81+_)*Si(b),g&4?p:-4.56]}),m)}for(let u=0;u<23;u++){if(u===11){f(u,-.06,.94,-3.2,uh);continue}f(u,0,.7,-3.39),f(u,.68,.82,-3.31)}}var Y=2*Math.PI,lr=[0,0,0],Yn=.82,Ae=10,lt=11,ut=12,yn=13,qt=14,un=15,gs=16,pa=18,$c=19,xh=20;function ys(s,[t,e,n],i,r){let c=Math.cos(i)*r,a=Math.sin(i)*r,l=([h,f,u])=>[t+c*h+a*u,e+r*f,n-a*h+c*u];return(h,f,u,o)=>s(l(h),l(f),l(u),o===Yn?4:5.125,o)}function ri(s,t){return(e,n,i,r)=>s(e,n,i,t,r)}function Te(s,t,e,n,i,r){s(t,e,n,r),s(t,n,i,r)}var Ht=(s,t,e)=>[Math.sin(s)*t,e,Math.cos(s)*t],me=(s,t,e)=>[Math.sin(s)*t,Math.cos(s)*t,e];function bt(s,[t,e,n],i,r,c=0){let a=Math.cos(c),l=Math.sin(c);function h(f,[u,o]){let d=f*Y/r,p=o*Math.cos(d);return[t+o*Math.sin(d),e+u*a-p*l,n+u*l+p*a]}for(let[f,u]of i.entries()){let o=i[f+1];if(!o)break;let d=h(0,u),p=h(0,o);for(let m=1;m<=r;m++){let y=h(m,o),g=h(m,u);u[1]&&s(d,g,y,u[2]),o[1]&&s(d,y,p,u[2]),d=g,p=y}}}function Kr(s,t,e,n,i=12){let r=Array.from({length:i/2+1},(c,a)=>[-e*Math.cos(Y*a/i),a===0||a===i/2?0:e*Math.sin(Y*a/i),n]);bt(s,t,r,i)}function H(s,[t,e,n],i,r,c,a,l=0,h=0){let f=Math.cos(l),u=Math.sin(l),o=Math.cos(h),d=Math.sin(h);function p(m,y){let g=m===0||m===3?-i:i,b=m<2?c:-c,_=f*g+u*y;return[t+o*_+d*b,e+f*y-u*g,n-d*_+o*b]}for(let m=0;m<4;m++){let y=(m+1)%4;Te(s,p(m,-r),p(y,-r),p(y,r),p(m,r),a)}Te(s,p(0,r),p(1,r),p(2,r),p(3,r),a),Te(s,p(3,-r),p(2,-r),p(1,-r),p(0,-r),a)}function gh(s,t){return[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]]}function yh([s,t,e]){let n=1/Math.hypot(s,t,e);return[s*n,t*n,e*n]}function _t(s,t,e,n,i,r=6){let c=yh([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),a=yh(gh(c,Math.abs(c[2])>.95?[1,0,0]:[0,0,1])),l=gh(a,c);function h(f,u){let o=n*Math.cos(Y*u/r),d=n*Math.sin(Y*u/r);return[f[0]+o*a[0]+d*l[0],f[1]+o*a[1]+d*l[1],f[2]+o*a[2]+d*l[2]]}for(let f=0;f<r;f++)Te(s,h(t,f),h(e,f),h(e,f+1),h(t,f+1),i)}var sn=0,ce=6+9/256,Q=6+10/256,Lt=6+11/256,ur=6+13/256,vh=6+14/256,m1=6+15/256,xn=6+17/256,wi=6+18/256,g1=6+19/256,hr=6+20/256,bh=6+21/256,Mh=6+22/256,_h=6+23/256,Ti=6+25/256,Xe=[-1,1];function Qc({face:s},t,e,n,i,r,c,a){let l=(f,u,o)=>[Math.sin(f)*u,t+Math.cos(f)*u,e+o],h=Math.PI/c;for(let f=0;f<c;f++){let u=f*2===c-1,o=f*h-Y/4,d=o+h,p=i*(u?.94:1),m=r*(u?1.052:1),y=n+(u?.138:.034*Math.sin(3*f)),g=.84+.11*Math.cos(f*3.62),b=[l(o,p,y),l(d,p,y),l(d,m,y),l(o,m,y)],_=[l(o,p,-n),l(d,p,-n),l(d,m,-n),l(o,m,-n)];s(...b,Ti,g),s(_[3],_[2],_[1],_[0],ce,g);for(let[w,A]of[[0,1],[1,2],[2,3],[3,0]])s(_[w],_[A],b[A],b[w],ce,g*.76);let v=o+h*.076,x=d-h*.076,M=p+.067,T=m-.067,S=y+.054;s(l(v,M,S),l(x,M,S),l(x,T,S),l(v,T,S),u?Lt:a,g),s(l(v,M,y),l(x,M,y),l(x,M,S),l(v,M,S),Q),s(l(v,T,S),l(x,T,S),l(x,T,y),l(v,T,y),Q),s(l(v,M,y),l(v,M,S),l(v,T,S),l(v,T,y),Q),s(l(x,M,S),l(x,M,y),l(x,T,y),l(x,T,S),Q)}}function Sh({face:s},t,e,n,i){for(let r=0;r<i;r++){let c=e-.172*(r+.5),a=.52+r%2*Y/4,l=(h,f)=>{let u=h*Y/8,o=(.081+f)*Math.sin(u);return[t+Math.cos(a)*o,c+(.129+f)*Math.cos(u),n+Math.sin(a)*o]};for(let h=0;h<8;h++)s(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),Q)}return e-.172*i}function wh(s,t,e,n,i,r,c){for(let a=0;a<18;a++){let l=a*2.39996,h=Math.sqrt((a+.5)/18),f=t+i*Math.sin(l)*h,u=n+r*Math.cos(l)*h,o=.085+.035*Math.sin(a*8.31),d=c&&a%3===0?vh:a%4===0?Q:hr;H(s,[f,e+.062*(1-h),u],o,o*.78,o,d,l,l*3.1)}}function fr({block:s,plaque:t,face:e},n,i,r,c,a){s(n,r,c+.096,.062,i-.09,i+a+.07,hr);let l=r+.079;e([n-c,i,l],[n+c,i,l],[n+c,i+a,l],[n-c,i+a,l],Mh);for(let h of Xe){s(n+h*c,r+.087,.044,.079,i,i+a,Q);let f=i+(h>0?a:0);s(n,r+.088,c+.074,.123,f-.054,f+.061,Q),t(n,f,r+.207,.076,.071,.029,Lt,Y/8)}for(let h=-1;h<=1;h++){let f=n+c*h*.48;for(let u of Xe){let o=f+u*.024,d=r+.138;e([f,i,d],[o,i,l],[o,i+a,l],[f,i+a,d],Q)}}for(let h of[.17,.76])s(n,r+.124,c,.033,i+h*a,i+h*a+.048,Q)}function y1({block:s,plaque:t},e,n,i){s(0,n-.52,i,.601,e-.273,e,ce),s(0,n+.093,i,.081,e-.207,e-.057,Q);let r=Math.ceil(i);for(let c=-r;c<=r;c++){let a=(i-.091)*c/r;s(a,n,.035,.042,e,e+.818,Q),s(a,n,.059,.057,e-.247,e+.145,Q),t(a,e-.126,n+.159,.054,.05,.047,Lt,Y/8)}for(let c of[.341,.804])s(0,n,i,.045,e+c-.041,e+c+.039,Q)}function x1(s,t){let{bed:e,block:n,draw:i,plaque:r,turn:c}=s;for(let f of Xe){let u=7.632*f;for(let o of[2.122,5.363]){n(u,o,.621,.744,e,.73,sn),n(u,o,.493,.522,.71,4.69,sn),n(u,o,.698,.791,-.306,.608,ce),n(u,o,.729,.834,.603,.794,Ti),n(u,o,.644,.781,.793,4.169,ce,.87,.521,.569),n(u,o,.644,.668,4.162,4.322,Q),n(u,o,.633,.689,4.31,4.72,ce,1,.717,.981);for(let d of Xe){n(u+d*.394,o+.623,.052,.073,.793,4.164,Q,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])r(u+d*.394,p,o+.699,.049,.055,.036,Lt)}fr(s,u,2.046,o+.71,.216,1.694)}n(u,3.51,.701,3.039,4.716,5.051,ce),n(u,3.539,.771,3.073,4.834,4.944,Q),n(u,3.501,.632,2.719,5.049,9.27,ce),n(u,3.57,.741,2.981,8.176,8.467,Ti),n(u,3.534,.768,3.083,8.179,8.292,Q),fr(s,u,5.801,6.23,.332,1.991);for(let o=0;o<=3;o++)n(u+(o-1.5)*.442,6.512,.031,.035,5.04,5.82,Q);n(u,6.514,.724,.046,5.766,5.841,Q),n(f*7.828,2.667,.418,3.736,e,9.33,sn),n(f*7.828,2.667,.447,3.767,-.148,9.38,ce,.67)}let a=-6.327,l=6.014;n(-6.984,l,1.07,.14,6.98,7.262,ur),n(-7.273,l,.102,.115,5.992,7.004,Q,1,.102,.115,.863);for(let f of[a-.366,a+.254])n(f,l,.052,.182,6.912,7.308,Q),r(f,7.136,l+.176,.043,.061,.047,Lt);bt(i,[a,6.907,l],[[-.167,0,Q],[-.167,.227,Lt],[.165,.226,Q],[.165,.198,Lt],[.182,.179,Q],[.182,0,Q]],12,Y/4);let h=3.961;t?_t(i,[a,6.908,l],[a,h,l],.057,Q):Sh(s,a,6.866,l,17);for(let f of Xe)_t(i,[a,h+.051,l],[a+f*.382,h-.736,l],.031,Q);c(a,l,[[h-1.091,0,Q],[h-1.091,.239,Q],[h-.942,.338,Lt],[h-.856,.359,Q],[h-.741,.415,Lt],[h-.68,.419,Q],[h-.687,0,Q]],t?10:18),wh(i,a,h-.635,l,.282,.297,!0)}function b1({face:s,plaque:t},e,n){let{die:i,z:r}=si;function c(f,u,o,d){return[[i-u+d,f,r+o],[i+u-d,f,r+o],[i+u,f,r+o-d],[i+u,f,r-o+d],[i+u-d,f,r-o],[i-u+d,f,r-o],[i-u,f,r-o+d],[i-u,f,r+o-d]]}let a=c(n,.191,.204,.036),l=c(e+.302,.237,.193,.061),h=a;for(let f of[c(n+.048,.203,.211,.036),c(n+.136,.286,.249,.061),c(e+.229,.286,.249,.061),l]){for(let[u,o]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])s(h[u],h[o],f[o],f[u],wi,u%2?1.34:.86);h=f}for(let[f,u,o]of[[1,2,3],[3,4,5],[5,6,7]])s(a[o],a[u],a[f],a[0],wi),s(l[0],l[f],l[u],l[o],wi);for(let f of Xe){let u=r+f*.247;for(let o of[e+.19,e-.241])t(i,o,u,.224,.024,f*.029,wi,0,.11);t(i,e,u,.142,.141,f*.036,wi,Y/8),t(i,e,u+f*.034,.087,.088,f*.024,wi,Y/8);for(let o of Xe)t(i+o*.187,e,u,.027,.029,f*.022,wi,Y/8)}}function Th(s,t){let{bed:e,block:n,draw:i,plaque:r}=s;x1(s,t);let c=4.72;Qc(s,c,-1.04,.45,2.751,3.633,17,Q),Qc(s,c,0,.594,2.69,3.617,19,Ti);for(let a of Xe){let l=a*3.396;n(l,-.452,.673,1.013,e,c-.047,sn),n(l,-.452,.78,1.158,-.255,.678,ce),n(l,-.452,.711,1.041,.678,c,ce),n(l,-.456,.787,1.129,.678,.912,Ti),n(l,-.416,.794,1.104,4.321,c,Ti),n(l,-.414,.803,1.113,4.322,4.391,Lt);for(let o of Xe)n(l+o*.526,.621,.067,.046,.912,4.327,Q);fr(s,l,1.939,.613,.251,1.401),n(l+a*.078,-.591,.832,.809,c,9.76,ce),n(a*5.978,-.902,1.929,1.631,e,10.89,sn),n(a*5.978,-.902,1.982,1.659,-.291,10.92,ce,.76);for(let o=0;o<3;o++){let d=a*(4.478+1.211*o);for(let p of[1.18,4.651,8.21])fr(s,d,p,.78,.303,1.862);n(d+.57*a,.668,.16,.31,.179,10.83,Ti)}for(let o of[.694,3.61,7.177])n(a*5.994,.739,2.021,.372,o,o+.372,ce),n(a*5.994,1.081,2.057,.071,o+.21,o+.285,Lt);let h=a*2.476;n(h,.903,.149,.73,7.787,8.211,Q),n(h,1.477,.176,.179,7.721,8.349,ur),r(h,7.963,1.656,.112,.111,.043,Lt,Y/8);let f=Sh(s,h,7.854,1.463,t?10:17),u=4.201;t&&_t(i,[h,f,1.463],[h,4.942,1.463],.042,Q),n(h,1.463,.136,.128,u,t?4.98:f,Q);for(let o of[u+.109,u+.529])n(h,1.463,.151,.146,o,o+.074,Lt)}for(let a=-8;a<=8;a++){let l=a*.262,h=7.148-.203*l*l;n(l,-.71,.048,.062,h,8.605,Q),n(l,-.71,.012,.019,h-.16,h,Lt,1,.048,.062)}n(0,-.649,2.801,.091,7.644,7.842,Q),n(0,-1.389,2.816,.093,6.524,8.409,ur),n(0,-1.286,2.817,.071,6.532,6.748,Q);for(let a=-4;a<=4;a++){let l=a*.468;n(l,-1.248,.039,.051,6.715,8.241,Q),r(l,6.638,-1.22,.044,.043,.027,Lt,Y/8)}r(0,6.827,-1.194,.191,.191,.056,Q,Y/8),r(0,6.827,-1.143,.127,.127,.033,Lt,Y/8),n(0,-.863,3.92,.762,8.209,11.673,ce),y1(s,8.523,.993,7.89)}function Ah(s,t){let{bed:e,block:n,draw:i,plaque:r,turn:c}=s;n(0,.491,1.956,2.16,e,.629,sn),n(0,-.082,1.57,1.36,.618,1.43,sn),n(0,-.666,1.551,.779,1.415,3.784,sn),n(0,0,.91,.708,3.813,9.825,sn),n(0,.491,2.032,2.202,-.216,.461,ce,.83),n(0,.491,2.065,2.229,.46,.569,Q);for(let a=-4;a<=4;a++)n(a*.447,.491,.222,2.186,.569,.649,Ti,.78+Math.sin(a*3.2)*.15),r(a*.447,.512,2.697,.06,.055,.04,Lt);n(0,-.072,1.62,1.419,.648,1.332,ce),n(0,-.052,1.73,1.519,1.332,1.512,Q),n(0,-.648,1.607,.861,1.509,3.829,hr);for(let a of Xe){n(a*1.285,.581,.311,.69,1.492,2.419,ce),n(a*1.389,.511,.199,.511,2.419,3.853,ce),n(a*1.662,.19,.254,1.04,.643,3.723,ce,.83,.132,.971,-.177*a,-.138),n(a*1.372,1.327,.272,.094,1.579,2.361,Q),r(a*1.365,2.011,1.417,.139,.144,.075,Lt,Y/8),_t(i,[a*1.782,.981,.728],[a*.815,1.873,.742],.121,Q,8),n(a*1.748,1.024,.138,.196,.636,3.87,Q);for(let l of[.853,1.463,2.468,3.489])n(a*1.748,1.024,.178,.217,l,l+.137,Lt),r(a*1.748,l+.061,1.237,.061,.062,.041,Q,Y/8);fr(s,a*1.273,.854,1.354,.197,.354)}Qc(s,2.419,1.109,.334,.976,1.522,13,Ti);for(let a=0;a<16;a++){let l=(h,f)=>{let u=(h-8)*.128;return[u,1.49+f*(.969+Math.sqrt(1.073-u*u)),.292+.53*u*u]};s.face(l(a,0),l(a+1,0),l(a+1,1),l(a,1),m1,1,.01)}n(0,.819,1.024,.549,1.507,1.611,vh);for(let a=0;a<4;a++)wh(i,(a-1.5)*.456,1.633,1.086,.253,.281,!0);for(let a=-4;a<=4;a++){let l=a*.216;n(l,1.387,.023,.032,1.49,1.863,Q),n(l,1.387,.029,.036,1.862,1.989,Lt,1,.003,.006)}n(0,1.415,1.114,.038,1.711,1.776,Q),n(0,0,1.873,1.541,3.79,4.109,Q),n(0,0,1.774,1.454,4.109,5.951,ce,.89,.977,.765),n(0,0,.977,.765,5.95,9.847,ce);for(let a of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-a)/1.842)),h=1.021+.881*l,f=.811+.75*l;n(0,0,h,f,a,a+.114,Q);for(let u=-2;u<=2;u++)r(h*u*.418,a+.056,f-.002,.053,.049,.026,Lt)}for(let a of Xe)n(a*1.58,1.491,.086,.123,4.106,5.951,Q,1,.086,.114,-a*.712,-.681),n(a*1.099,1.484,.048,.084,4.106,5.951,Lt,1,.048,.093,-a*.484,-.682),fr(s,a*.347,6.88,.786,.232,1.361);bt(i,[0,4.137,1.619],[[-.29,0,Q],[-.29,.428,Q],[-.046,.448,Lt],[.032,.388,Q],[.032,.284,Lt],[.025,0,hr]],t?10:20,Y/4),r(0,4.137,1.641,.161,.161,.049,Lt,Y/8),r(0,4.137,1.682,.091,.091,.029,Mh,Y/8),n(0,1.605,.218,.328,1.295,1.432,Q);for(let a of Xe)n(a*.158,1.672,.068,.274,1.359,1.553,Lt),n(a*.527,2.121,.104,.124,.64,1.133,Q),_t(i,[a*.39,1.018,2.122],[a*.62,1.018,2.122],.068,Q),r(a*.527,1.024,2.235,.059,.06,.046,Lt,Y/8);n(0,2.121,.243,.216,.81,1.106,sn),c(0,2.121,[[.648,.314,Q],[.772,.361,Q],[.866,.422,Lt],[.921,.421,Q],[1.118,.493,Lt],[1.177,.495,Q],[1.177,.413,hr],[1.134,.403,_h],[1.134,0,_h]],t?12:24);for(let a=0;a<4;a++){let l=-1.692+a*.312;n(l,2.114,.139,.313,.643,.813,Q,.78,.106,.302),a<3&&n(l+.146,2.113,.139,.313,.812,.985,Q,.819,.106,.302)}for(let a=0;a<6;a++){let l=.533-a*.156,h=2.861+a*.299;n(-.631,h,1.005,.143,e,l-.017,sn),n(-.631,h,1.053,.151,l-.196,l,ce),n(-.631,h+.149,1.054,.023,l-.061,l+.003,Q)}for(let a of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,f=.535-l*.156;n(a,h,.032,.035,f-.143,f+.641,Q),n(a,h,.049,.051,f+.492,f+.55,Lt)}_t(i,[a,1.193,2.836],[a,.361,4.383],.042,Q)}}function _1({block:s,plaque:t,bed:e},n){let i=n+2.417;s(2.844,0,.504,.694,e,i+.391,sn),s(2.844,0,.543,.728,-.178,i+.427,ce),s(2.844,0,.637,.779,.337,.447,Q);for(let r of[1.238,i-.932,i+.179]){s(2.844,0,.59,.776,r,r+.147,Q);for(let c of Xe)t(2.844+.406*c,r+.072,.767,.058,.054,.027,Lt,Y/8)}s(1.057,0,1.267,.486,i-.11,i,Q),s(1.053,0,1.27,.503,i-.17,i-.104,ur);for(let r of Xe){s(1.052,r*.431,1.271,.061,i,i+.231,ur),s(1.052,r*.431,1.271,.073,i+.211,i+.263,Lt);for(let c of[-.134,.509,1.142,1.766,2.191])s(c,r*.435,.039,.086,i-.173,i+.271,Q),t(c,i+.112,r*.519,.028,.028,r*.021,Lt);s(2.361,r*.411,.112,.062,i-1.269,i-.133,Q,1,.113,.062,-1.111)}s(2.294,0,.102,.368,i-.014,i+.356,hr)}function v1({bed:s,block:t,draw:e,plaque:n},i){for(let r of Xe){let c=r*.866;t(0,c,.347,.169,s,.435,sn),t(0,c,.196,.129,.417,i-.169,sn),t(0,c,.38,.193,-.133,.381,ce),t(0,c,.392,.196,.377,.458,Q),t(0,c,.351,.189,.458,i-.16,ce,.91,.214,.15),t(0,c,.334,.187,i-.29,i-.143,Q);for(let a of Xe)n(a*.253,i-.217,c+.182,.048,.041,.028,Lt);bt(e,[0,i,c],[[-.16,.15,Q],[-.16,.236,Lt],[-.136,.262,Q],[.136,.262,Lt],[.16,.236,Q],[.16,.15,Q]],16,Y/4)}}function Eh(s,t){let{bed:e,block:n,draw:i,plaque:r}=s,{x:c,y:a,z:l,die:h,radius:f,roller:u,half:o,depth:d,cams:p}=si,m=1.79-t,y=m+a,g=y-d,b=g-.389;_1(s,m),v1(s,m),bt(i,[0,m,0],[[1.041,.15,xn],[1.309,.15,xn],[1.352,.212,xn],[1.709,.212,xn],[1.756,.169,xn],[1.788,.173,xn],[1.806,.123,xn],[1.806,0,xn]],16,Y/4);for(let v=0;v<p;v++){let x=v*Y/p,M=T=>[T*Math.sin(x),m-T*Math.cos(x),l];H(i,M(.302),.057,.164,.152,xn,-x),bt(i,M(f),[[-.194,0,xn],[-.194,u,xn],[.183,u,xn],[.201,u*.8,xn],[.201,0,xn]],12,Y/4)}n(-1.236,l,1.625,.504,e,b-.018,sn),n(h,l,.229,.131,b-.031,g-.013,sn),n(-1.236,l,1.657,.521,-.317,b-.073,ce),n(-1.236,l,1.674,.538,b-.073,b,Q);for(let v=0;v<9;v++){let x=-2.778+v*.387;n(x,l+.512,.038,.043,b-.261,b+.017,Q),r(x,b-.071,l+.548,.029,.029,.024,Lt)}for(let v of Xe){let x=l+v*.24;n(c,x,.18,.068,b,y+.054,ur),n(c,x,.208,.083,y-.168,y+.111,Q),n(c,x,.226,.094,b,b+.132,Lt);for(let M of Xe)n(c+.429*M,x,.07,.067,b,y-.116,Q,1,.061,.068,-.315*M)}bt(i,[c,y,l],[[-.35,0,Lt],[-.35,.099,Lt],[.36,.098,Lt],[.361,.147,Q],[.411,.143,Lt],[.431,.111,Lt],[.431,0,Lt]],16,Y/4);let _=c+D0;H(i,[(_+h)/2,y,l],(_-h)/2,o,.119,g1);for(let v of[c-.28,c+.278,h+.43,h+.546])H(i,[v,y,l],.039,.129,.128,wi),r(v,y,l+.124,.03,.031,.021,wi,Y/8);b1(s,y,g),n(h,l,.425,.389,b,g-.286,Q,1,.32,.24),n(h,l,.32,.24,g-.286,g-.187,Q,1,.268,.221),n(h,l,.27,.222,g-.187,g-.144,Q,1,.423,.301),n(h,l,.423,.301,g-.144,g-.074,Q),n(h,l,.467,.161,g-.074,g-.016,bh),n(h,l,.467,.161,g-.016,g,bh,1,.443,.143)}var be=[-1,1],xs=0,le=6+4/256,K=6+5/256,M1=6+6/256,Ph=6+7/256,It=6+8/256,Et=6+12/256,vt=6+16/256,Ai=6+20/256,Pt=6+24/256;function fi(s,t,e,n,i,r=0){let c=Math.cos(r),a=Math.sin(r),l=([_,v,x])=>[e+i*(c*_+a*x),i*v,n+i*(c*x-a*_)],h=(-t.depth-.12)/i,f=(_,v,x,M)=>s(l(_),l(v),l(x),M,1);function u(_,v,x,M,T,S=1,w=S){let A=l(_),C=l(v),E=l(x),R=l(M);s(A,C,E,T,S===w?S:[S,S,w]),s(A,E,R,T,S===w?S:[S,w,w])}function o(_,v,x,M,T,S,w=le,A=1,C=x,E=M,R=0,P=0,I=A){let L=[_-x,T,v+M],F=[_+x,T,v+M],N=[_+x,T,v-M],k=[_-x,T,v-M],O=[_+R-C,S,v+P+E],U=[_+R+C,S,v+P+E],X=[_+R+C,S,v+P-E],W=[_+R-C,S,v+P-E];u(L,F,U,O,w,A),u(F,N,X,U,w,A),u(N,k,W,X,w,A),u(k,L,O,W,w,A),u(O,U,X,W,w,I),T!==h&&u(k,N,F,L,w,A*.67)}function d(_,v,x,M,T=1){bt((S,w,A,C)=>s(l(S),l(w),l(A),C,T),[_,0,v],x,M)}function p(_,v,x,M,T,S,w,A=0,C=.25){let E=Math.cos(A),R=Math.sin(A);function P(L,F,N){let k=(L===0||L===3?-M:M)*F*Math.sign(S),O=(L<2?-T:T)*F;return[_+E*k-R*O,v+R*k+E*O,x+N]}let I=L=>P(L,1-C,S);for(let L=0;L<4;L++){let F=(L+1)%4;u(P(L,1,0),P(F,1,0),I(F),I(L),w)}u(I(0),I(1),I(2),I(3),w)}function m(_,v,x,M,T,S,w){let A=Math.ceil((S-T)/.21),C=(x-M)/A,E=(S-T)/A;o(_,(x+M)/2,v+.21,(x-M)/2,h,T-.22,xs);for(let R=0;R<A;R++){let P=x-R*C,I=T+R*E;o(_,P-.5*C,v,C*.51,T-.25,I+E,Pt,.56+.08*Math.sin(R*3.79),v,C*.51,0,0,1.19),o(_,P,v,.037,I+E-.036,I+E+.004,Pt,1.15)}for(let R of be){let P=_+R*(v+.12);o(P,x-.17,.18,.31,T-.29,S+.18,le,.94,.18,.31,0,M-x),o(P,x+.03,.16,.12,T+.06,S+.24,w,.94,.16,.12,0,M-x),o(P,x+.127,.057,.047,T+.117,S+.28,K,.92,.057,.047,0,M-x),o(P,M,.229,.251,S-.12,S+.29,K),o(P,M,.264,.273,S+.29,S+.367,w),o(P,x,.36,.432,T-.39,T+.53,le,.94,.29,.37),o(P,x,.31,.39,T+.34,T+.46,w),o(P,x,.33,.407,T+.481,T+.573,Pt),p(P,T+.104,x+.395,.196,.196,.091,w,Y/8),p(P,T+.104,x+.483,.102,.102,.051,K,Y/8)}}function y(_,v,x,M,T,S,w,A){o(0,0,v+.06,x+.06,h,S-.18,xs),o(0,0,v+.18,x+.18,S-.26,S,Pt,.77);let C=(v-M)/_,E=(x-T)/_,R=(w-S)/_;for(let P=0;P<_;P++){let I=S+P*R,L=v-P*C,F=x-P*E,N=L-C*.46,k=F-E*.46;o(0,0,L,F,I,I+R*.78,le,.85,N,k),o(0,0,N+.06,k+.06,I+R*.78,I+R*.91,P%2?A:Pt),o(0,0,N+.086,k+.086,I+R*.91,I+R*.963,K,.72,N+.144,k+.144),o(0,0,N+.144,k+.144,I+R*.963,I+R,Pt,1.04);for(let O of be){let U=Math.min(.287,R*.287);o(O*(L-U),F-U+.043,U,U,I,I+R*.778,K,.84,U,U,O*(N-L),k-F)}}}function g(_,v){let x=t.terraceRelief*1.91;if(!x)return;let M=x/3,T=v/4.5;for(let S of be)for(let w=0;w<3;w++){let A=_+w*M,C=4-w,E=S*(.428-.105*w),R=T*(C+.489);o(0,E,R,.168,A,A+.193*M,w===1?It:K);for(let P=-C;P<=C;P++){let I=T*(P===0?.512:.244);o(P*T,E,I,.132,A+.193*M,A+M,K,.921,I*.94,.127,0,-S*.106)}S===1&&(p(0,A+M*.597,E+.121,T*.473,M*.401,.079,w===1?Et:It),p(0,A+M*.597,E+.196,T*.217,M*.227,.049,Pt))}o(0,0,T*2.46,.362,_+x,_+x+.23*M,K),o(0,0,T*1.48,.317,_+x+.23*M,_+x+.43*M,It)}function b(_,v,x,M,T,S,w,A=!1){let C=x/S;for(let E=-S+1;E<S;E+=2){let R=_+E*C,P=A&&E===0?.25/256:0;o(R,v-.035,.939*C,.107,M,M+T,w,.74);for(let I of be){let L=M+T*(I>0?.651:.055);p(R+I*.412*C,L+T*.14,v+.062,.521*C,T*.146,.071,K+P,0,.119),p(R+I*.672*C,M+T*.496,v+.063,.214*C,T*.17,.069,K+P,0,.119)}p(R,M+T*.493,v+.071,Math.min(.295*C,.186*T),.178*T,.062,Et+P,Y/8)}}return{bed:h,draw:f,block:o,face:u,turn:d,stairs:m,platform:y,comb:g,frieze:b,plaque:p,world:l}}function S1({block:s,stairs:t,platform:e,comb:n,frieze:i,plaque:r},c){e(c,5.18,4.28,2.62,1.65,.81,7.09,It),t(0,1.12,5.32,1.76,.6,7.1,It),s(0,-1.05,2.32,.43,7.09,9.19,le,.35);for(let a of be){s(a*2.04,.16,.3,1.22,7.09,9.19,le),s(a*.64,1.1,.18,.28,7.09,9.19,Pt),s(a*1.77,1.1,.24,.29,7.09,9.19,Pt),s(a*2.04,1.36,.29,.1,7.18,9.1,It);for(let l of[a*.64,a*1.77]){s(l,1.104,.257,.332,7.09,7.35,K),s(l,1.104,.26,.333,8.916,9.102,vt),s(l,1.104,.289,.374,9.102,9.19,K),r(l,8.135,1.39,.156,.695,.072,It,0,.121);for(let h of[7.802,8.147,8.492])r(l,h,1.459,.093,.102,.018,K,Y/8)}s(a*.853,-.562,.283,.223,7.09,8.704,It,.61)}s(0,-.503,.59,.141,8.532,8.791,K,.61),s(0,0,2.422,1.516,9.154,9.27,Et),s(0,0,2.52,1.6,9.19,9.4,Pt),s(0,0,2.47,1.54,9.4,10.12,It,.9,2.1,1.24),i(0,1.5,2.29,9.45,.39,9,Pt),s(0,0,2.23,1.34,10.12,10.24,Pt),n(10.24,2.14)}function w1({block:s,stairs:t,platform:e,frieze:n,plaque:i,draw:r},c){e(c,9.7,4.92,5.35,2.18,4.76,10.62,It);for(let a of be){let l=a*2.68,h=a>0?It:Et;t(l,1.67,6.07,2.35,6.43,10.62,h),s(l,0,2.18,1.84,10.62,10.98,Pt),s(l,0,2.07,1.73,10.98,11.08,h),s(l,-.68,1.9,.75,11.08,12.96,Ai,.65);for(let f of be){s(l+f*1.38,.08,.58,1.56,11.08,12.96,Pt),s(l+f*1.38,1.65,.47,.055,11.13,12.96,h);let u=l+f*1.38;s(u,1.719,.349,.038,11.416,12.619,K,.87),i(u,12.016,1.756,.293,.491,.065,h),bt(r,[u,12.016,1.797],[[0,.249,K],[.084,.238,vt],[.114,.196,K],[.114,.127,Et],[.093,.078,h],[.093,0,h]],10,Y/4);for(let d of[11.123,12.816])s(u,1.68,.549,.134,d,d+.096,vt);let o=l+f*1.824;s(o,5.899,.393,.419,6.425,7.183,le,.86,.266,.286),s(o,5.899,.297,.312,7.183,7.312,h),i(o,6.814,6.21,.213,.232,.13,h,Y/8)}s(l,0,2.16,1.83,12.96,13.16,vt),s(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),n(l,1.82,2.07,13.22,.44,7,Pt),s(l,0,2.04,1.7,14.02,14.17,Pt),s(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let f=-2;f<=2;f++){let u=l+f*.719,o=14.859+(f===0?.317:Math.abs(f)===2?.167:0);s(u,.553,.183,.393,14.458,o,h,1.13,.244,.411),s(u,.553,.253,.438,o,o+.115,Pt),i(u,(14.458+o)*.5,.948,.134,.173,.083,vt,Y/8)}}}function T1({bed:s,block:t,comb:e,frieze:n,turn:i,draw:r,plaque:c}){for(let a of be){let l=a*4.28;t(l,0,1.26,1.27,s,1.12,xs),t(l,0,1.43,1.42,.84,1.31,Pt),t(l,0,1.21,1.14,1.31,5.49,le),t(l,1.112,1.19,.113,1.348,1.562,Et),t(l,1.124,1.213,.144,1.562,1.712,K),t(l,1.138,.758,.086,1.715,5.431,It,.78);for(let f of be){let u=l+f*.972;i(u,1.133,[[1.711,.224,K],[1.927,.231,vt],[2.032,.171,K],[4.989,.171,Et],[5.056,.193,K],[5.208,.231,K]],8),t(u,1.167,.234,.229,5.183,5.486,K)}for(let f=0;f<3;f++){let u=2.362+f*1.183;c(l,u,1.224,.537,.537,.087,K,Y/8,.078),c(l,u,1.302,.389,.389,.082,Et,Y/8,.094),bt(r,[l,u,1.384],[[-.031,.34,K],[.051,.321,vt],[.076,.289,K],[.076,.189,It],[.114,.151,Et],[.118,0,Et]],12,Y/4)}t(l,0,1.34,1.29,5.49,5.78,Pt),t(l,0,1.31,1.25,5.78,5.91,Et);for(let f=0;f<7;f++){let u=5.91+f*.354,o=2.79-.298*f,d=5.49-.045*f;t(a*(o+d)*.5,0,(d-o)*.5,1.13,u,u+.354,le,.83+.04*f),t(a*(o+.21),0,.21,1.27,u,u+.354,Pt),t(a*(o+.491),1.19,.077,.099,u,u+.354,Et),t(a*(o+.179),1.25,.117,.052,u+.057,u+.297,vt,.89),t(a*(d-.201),1.152,.217,.077,u,u+.354,K)}let h=a*3.829;c(h,7.255,1.117,.931,.888,.086,It,0,.074);for(let f of be){let u=h+f*.601;t(u,1.231,.182,.089,6.838,7.672,K);for(let o of be){let d=7.255+o*.592;t(h+f*.211,1.231,.207,.089,d-.168,d+.168,K),c(u,d,1.196,.132,.121,.074,vt,Y/8)}}c(h,7.255,1.194,.273,.273,.129,Et,Y/8),c(h,7.255,1.323,.152,.152,.078,K,Y/8)}t(0,0,5.27,1.29,8.388,8.62,Pt),t(0,0,5.16,1.17,8.62,9.13,It),n(0,1.17,5.1,8.67,.4,17,Pt),t(0,0,5.31,1.32,9.13,9.31,Pt),e(9.31,3.76)}function A1({bed:s,block:t,plaque:e},n,i){let r=Math.ceil(n/.74),c=Math.min(.215,n*.1),a=(n-4*c)/r;for(let l=0;l<r+4;l++){let h=l<r?a:c,f=l<r?(l+.5)*a:r*a+(l-r+.5)*c,u=l<r?.68+(i-.68)*Math.max(0,1-l/Math.min(7,r)):.68-(l-r+1)*.18;t(0,f,.95,h*.5,s,u-.055,xs),t(0,f,1.01,h*.5,u-.18,u-.035,le,.61);for(let o=-1;o<=1;o++){let d=Math.cos(l*31+o*7.79);t(o*.68,f,.335,h*.487,u-.04,u+.015*d,Pt,.94+.063*d)}if(!(l>=r))for(let o of be){if(t(o*.97,f,.12,h*.496,u-.09,u+.14,Pt),l%4)continue;let d=o*.952;t(d,f,.237,.246,u,u+.579,le,.93,.19,.207),t(d,f,.244,.254,u+.467,u+.54,Et),t(d,f,.269,.274,u+.579,u+.663,Pt),t(d,f,.221,.232,u+.663,u+.758,K,1,.124,.138),e(d,u+.287,f+.212,.101,.104,.058,It,Y/8)}}}function E1({block:s,stairs:t,platform:e,turn:n,draw:i,face:r},c,a){e(c,4.51,3.89,2.68,2.6,.84,4.93,Et),t(0,1.28,5.56,2.66,.64,4.93,vt);let l=a?24:48;n(0,0,[[4.93,2.58,Pt],[5.19,2.46,It],[5.29,2.45,K],[5.29,0,K]],l);let h=5.29,f=6.934;function u(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:f}function o(d,p,m){let y=Y*d/l,g=m?2.45-(p-h)*.135:1.763;return[g*Math.sin(y),p,g*Math.cos(y)]}for(let d=0;d<l;d++){let p=u(d);p>h&&(r(o(d,h,!0),o(d+1,h,!0),o(d+1,p,!0),o(d,p,!0),le),r(o(d+1,h,!1),o(d,h,!1),o(d,p,!1),o(d+1,p,!1),le,.62)),p<f&&(p!==h&&r(o(d,p,!0),o(d+1,p,!0),o(d+1,p,!1),o(d,p,!1),K),u(d-1)===f&&r(o(d,p,!0),o(d,p,!1),o(d,f,!1),o(d,f,!0),vt),u(d+1)===f&&r(o(d+1,p,!1),o(d+1,p,!0),o(d+1,f,!0),o(d+1,f,!1),vt))}s(0,2.535,.804,.172,4.93,5.104,K),s(0,2.362,.721,.148,5.104,5.294,K),s(0,2.132,.957,.238,6.932,7.21,vt),n(0,0,[[5.28,.767,le],[6.94,.767,le]],l,.51);for(let d=0;d<7;d++){let p=.343*d;H(i,[1.197*Math.sin(p),h+.181*d,1.197*Math.cos(p)],.273,.102,.493,K,0,p)}n(0,0,[[f,0,K],[f,2.228,le],[7.2,2.19,Pt],[7.21,2.39,Pt],[7.4,2.39,Et],[7.54,2.26,Pt],[7.59,0,Pt]],l);for(let d=0;d<12;d++){let p=(d+.5)*Y/12,m=Math.sin(p),y=Math.cos(p);if(n(1.78*m,1.78*y,[[7.52,.37,Pt],[7.78,.37,It],[7.95,.33,le],[9.21,.29,vt],[9.34,.36,Pt],[9.49,.38,Pt]],8),H(i,[1.837*m,9.309,1.837*y],.404,.143,.331,K,0,p),H(i,[1.842*m,7.765,1.842*y],.391,.189,.356,It,0,p),d<=1||d>=10)continue;let g=2.333*m,b=2.333*y;s(g,b,.162,.162,5.297,7.217,It,.92,.114,.114,-.14*m,-.14*y),H(i,[g,5.448,b],.2,.105,.238,vt,0,p)}n(0,0,[[7.56,.75,le],[9.44,.75,le]],l,.57),n(0,0,[[9.45,0,Pt],[9.45,2.29,Pt],[9.58,2.38,It],[9.84,2.38,vt],[9.96,2.29,K],[10.118,2.247,K],[10.118,1.791,le],[10.624,1.73,Et],[10.708,1.814,K],[10.82,1.782,Pt],[10.82,0,Pt]],l);for(let d=0;d<24;d++){let p=d*Y/24,m=2.373*Math.sin(p),y=2.373*Math.cos(p);if(H(i,[m,9.725,y],.181,.147,.064,K,Y/8,p),H(i,[m*1.023,9.725,y*1.023],.107,.091,.039,Et,Y/8,p),d%6===0)continue;let g=.152+.092*(1+Math.cos(p*3));H(i,[1.536*Math.sin(p),10.812+g,1.536*Math.cos(p)],.209,g,.202,le,0,p)}}function P1({draw:s,block:t},e,n){let r=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,K,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,It,.87);let c=[[-.171,.386,Ai],[-.192,.424,K],[-.201,.47,vt],[-.185,.497,K],[-.185,.848,vt],[-.207,.874,K],[-.194,.914,K],[-.13,.958,It],[.13,.958,K],[.194,.914,K],[.207,.874,vt],[.185,.848,K],[.185,.497,vt],[.201,.47,K],[.192,.424,Ai],[.171,.386,K],[-.171,.386,K]],a=n?24:48,l=(f,u,o,d)=>{let p=([m,y,g])=>[g*e,3.24+y*e,r-m*e];s(p(f),p(u),p(o),d)};bt(l,[0,0,0],c,a,Y/4);for(let f of be){let u=(o,d,p,m)=>{let y=([g,b,_])=>[g*f,b,_*f];l(y(o),y(d),y(p),m)};for(let o of be){let d=function(m,y,g){let b=Y*m/a,_=.673+.111*o*Math.sin(3*b)+y*(g?.034:.061),v=g?.235+.028*o*Math.cos(3*b):.181;return[_*Math.sin(b),_*Math.cos(b),v]};var h=d;let p=o>0?Et:It;for(let m=0;m<a;m++){let y=d(m,-1,!0),g=d(m,1,!0),b=d(m+1,1,!0),_=d(m+1,-1,!0);u(y,_,b,p),u(y,b,g,p);for(let v of be){let x=d(m,v,!1),M=d(m+1,v,!1);v>0?(u(x,g,b,K),u(x,b,M,K)):(u(x,M,_,K),u(x,_,y,K))}}}for(let o=0;o<6;o++){let d=(o+.5)*Y/6;bt(u,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,It],[.224,.068,vt],[.242,.054,K],[.242,.031,Et],[.239,0,Et]],n?6:10,Y/4)}}}function C1(s){let t=(e,n,i,r)=>{let c=([a,l,h])=>[a,.947+.746*l+.666*h,.963-.666*l+.746*h];s(c(e),c(n),c(i),r)};for(let e=-5;e<=5;e++){let n=1.202*e;H(t,[n,0,-.026],.583,.557,.054,K),H(t,[n,0,.034],.247,.247,.031,It,Y/8),H(t,[n,0,.067],.157,.157,.028,Et,Y/8),H(t,[n,0,.102],.087,.087,.024,vt,Y/8);for(let i of be)H(t,[n+i*.271,-i*.428,.046],.259,.049,.047,Pt),H(t,[n+i*.477,-i*.087,.044],.052,.299,.048,Pt),H(t,[n+i*.407,i*.242,.047],.122,.058,.043,Pt)}}function R1(s,t,e,n){let{block:i,bed:r,draw:c,plaque:a,frieze:l}=s;i(0,-.28,6.77,1.78,r,.259,xs),i(0,-.26,6.81,1.85,-.176,.332,le,.71),i(0,-.26,6.84,1.88,.332,.426,K),i(0,-.304,6.72,1.733,.426,1.47,le,.73,6.72,1.267,0,-.466),C1(c),i(0,-.71,6.797,1.284,1.47,1.56,It),i(0,-.71,6.837,1.307,1.56,1.68,K),i(0,-.954,6.698,.913,1.68,4.962,le,.78),i(0,-.885,6.747,1.023,1.68,1.84,K,.69,6.7,.984),i(0,-.906,6.712,.935,1.84,1.91,Et);for(let u of be){let o=u*6.354;i(o,-.7,.381,1.014,1.624,4.89,le);for(let p of[1.91,4.499])i(o,-.703,.416,1.046,p,p+.128,It),i(o,-.703,.448,1.088,p+.128,p+.203,Pt);let d=u*.68;i(d,.012,.049,.053,1.91,4.664,It);for(let p of[2.043,4.403])a(d,p,.054,.116,.116,.096,Et,Y/8)}for(let u of[1.918,4.635])i(0,.006,.68,.056,u,u+.063,It);i(0,-.946,6.77,1.04,4.73,4.828,K),i(0,-.946,6.823,1.097,4.828,4.91,Et),i(0,-.955,6.788,1.022,4.91,5.26,It,.71),l(0,.078,6.694,4.936,.291,19,K),i(0,-.955,6.826,1.09,5.26,5.331,vt),i(0,-.955,6.89,1.134,5.331,5.45,Pt),P1(s,n,t);let h=-e*4.51,f=e>0?6.88:6.4;i(h,-.994,1.993,1.107,5.45,5.562,It);for(let u=-2;u<=2;u++){let o=h+u*.837;if(!(e>0&&u===0))for(let d of[-1.58,-.36])i(o,d,.182,.229,5.562,5.73,Pt),i(o,d,.141,.18,5.73,f-.139,K,.77),i(o,d,.179,.221,f-.139,f,vt)}if(e>0&&i(h,-1.697,1.817,.212,5.561,f,le,.55),i(h,-.972,2.022,1.102,f,f+.159,K),i(h,-.972,1.973,1.048,f+.159,f+.477,It,.9,1.817,.94),i(h,-.972,1.864,.987,f+.477,f+.561,K),l(h,.08,1.903,f+.203,.223,9,vt,e===1),e>0)for(let u=-3;u<=3;u++){let o=.112*(4-Math.abs(u));i(h+u*.49,-1.155,.189,.274,f+.561,f+.56+o,K)}}function I1({block:s,bed:t,turn:e,world:n,draw:i,plaque:r},c,a,l){s(0,0,1.77,.79,t,.08,xs),s(0,0,1.53,.59,.08,.615,xs),s(0,0,1.83,.85,-.22,.112,le,.68,1.79,.81),s(0,0,1.78,.81,.112,.17,Pt,.82,1.68,.71),s(0,0,1.67,.7,.17,.408,It,.42);for(let m of be){for(let y=-5;y<=5;y++){let g=y*.297;s(g,m*.712,.133,.019,.182,.392,K,.86),H(i,[g,.287,m*.741],.073,.073,.014,Et,Y/8),H(i,[g,.287,m*.756],.039,.039,.014,vt,Y/8)}for(let y=-2;y<=2;y++)s(m*1.68,y*.268,.019,.118,.182,.392,K,.86),H(i,[m*1.704,.287,y*.268],.06,.06,.014,Et,Y/8,Y/4)}s(0,0,1.69,.71,.398,.442,Et),s(0,0,1.7,.72,.442,.491,Pt,.86,1.75,.772),s(0,0,1.75,.772,.491,.543,K,.94),s(0,0,1.62,.643,.543,.62,K,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function f(m,y,g=1,b=a?10:20,_){let v=[];for(let[x,M]of y.entries()){let[T,S,w,A]=M,C=y[x-1]??M,E=y[x+1]??M,R=Math.atan2(E[1]-C[1],E[0]-C[0]),P=[];for(let I=0;I<b;I++){let L=I*Y/b,F=w*h(Math.cos(L)),N=T-F*Math.sin(R);P.push(n([N,S+.6+F*Math.cos(R),m+A*h(Math.sin(L))+(_?.(N)??0)]))}if(x){let I=C[4]??K,L=P.map((F,N)=>{let k=w?P:v,O=k[(N+b-1)%b],U=k[(N+1)%b],X=v[N];if(!O||!U||!X)throw new Error("Missing contour point");let W=U[0]-O[0],J=U[1]-O[1],$=U[2]-O[2],st=F[0]-X[0],Tt=F[1]-X[1],Xt=F[2]-X[2],ae=J*Xt-$*Tt,$t=$*st-W*Xt,we=W*Tt-J*st,Pn=Math.max(1e-9,Math.hypot(ae,$t,we));return[ae/Pn,$t/Pn,we/Pn]});for(let F=0;F<b;F++){let N=(F+1)%b,k=v[F],O=v[N],U=P[N],X=P[F];if(!k||!O||!U||!X)throw new Error("Incomplete carving");C[2]&&c(k,O,U,I,g,L[F],L[N],L[N]),w&&c(k,U,X,I,g,L[F],L[N],L[F])}}v=P}}function u(m,y,g,b,_,v,x=K,M=1){f(g,[[m,y-_,0,0,x],[m,y-_*.65,b*.81,v*.81,x],[m,y,b,v,x],[m,y+_*.65,b*.81,v*.81,x],[m,y+_,0,0]],M,a?8:12)}f(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,It],[.132,.225,.26,.441,vt],[.098,.23,.278,.464,Et],[-.022,.235,.281,.462,vt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,Et],[-.848,.97,.212,.313,vt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let o=(m,y,g,b)=>{let _=([v,x,M])=>[-.525-.661*x+.75*M,1.514+.75*x+.661*M,-v];i(_(m),_(y),_(g),b)};for(let m of be){H(o,[m*.169,.024,-.036],.137,.093,.063,Et,-m*.17),H(o,[m*.259,.042,-.034],.062,.124,.069,vt,-m*.17),H(o,[m*.198,.022,.036],.069,.058,.015,It,-m*.17);for(let y=0;y<3;y++)H(o,[m*(.115+.041*y),-.086,.009],.018,.069-y*.011,.027,K,m*(.11+y*.17))}bt(o,[0,0,0],[[-.09,.118,It],[.041,.117,vt],[.057,.103,Et],[.057,.077,K],[.077,.046,K],[.077,0,K]],16,Y/4);for(let m of be){let y=m*.228;f(y,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,It],[.643,.848,.2,.212,vt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,vt],[1.079,.338,.15,.166,Et],[1.102,.248,.143,.16,vt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),u(1.245,.059,y,.287,.058,.185,It,.7),u(1.211,.144,y,.225,.106,.166),u(1.285,.174,y,.076,.087,.175,Et);for(let g=0;g<5;g++){let b=y+m*(.063*g-.132),_=1-g*.084;u(1.419-g*.01,.139,b,.105*_,.063*_,.041*_)}r(1.089,.892,m*.354,.08,.066,.051*m,vt,.197),f(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,vt],[-.899,.557,.176,.152,Et],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,vt],[-.42,.447,.155,.139,Et],[-.332,.516,.154,.135,vt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),u(-.124,.636,m*.416,.148,.117,.096);for(let g=0;g<4;g++){let b=.574+.05*g,_=.108+.014*g;f(m*(.414+.017*g),[[-.201,b-.044,0,0],[-.137,b-.018,.039,.05],[-.063,b,.033,.05],[.013,b+.004,.033,.045],[_-.039,b+.008,.03,.041],[_-.011,b+.009,.025,.033],[_,b+.008,0,0]],1,a?8:12,v=>-m*1.69*(v-.016)**2)}f(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),bt(i,[-.378,1.076,m*.521],[[-.026,.074,It],[.026,.07,vt],[.036,.048,Et],[.036,0,Et]],10,m*Y/4),bt(i,[.04,.853,m*.453],[[-.016,.099,It],[.026,.103,vt],[.038,.078,Et],[.05,.049,K],[.05,0,K]],12,m*Y/4)}if(e(.021,0,[[1.069,0,K],[1.069,.214,K],[1.117,.248,It],[1.154,.278,K],[1.246,.393,vt],[1.267,.414,It],[1.31,.443,Et],[1.337,.458,K],[1.386,.467,vt],[1.404,.451,K],[1.404,.392,K],[1.37,.37,K],[1.267,.196,K],[1.267,0,K]],a?24:48,.91),l>0){let m=1.267+.128*l/100,y=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,y+.001,Ph],[m,0,Ph]],a?24:48)}let d=-.906;f(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,a?16:32);for(let m of be){let _=function(v,x,M,T,S,w,A,C=1){let E=[];for(let R of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let P=1-Math.abs(R)**2;E.push([g+x*R,v+.013*R*m+w*P,M*P**.58,S*P**.49,A])}f(T,E,C,a?8:12,b)};var p=_;u(d+m*.276,1.274,.037,.085,.153,.095);let y=d+m*.307;r(y,1.823,.078,.084,.155,.046,It,0,.09),bt(i,[y,1.83,.113],[[-.047,.118,K],[.041,.118,vt],[.063,.109,Et],[.077,.085,Et],[.077,.063,K],[.068,.054,Ai],[.048,.046,Ai],[.048,.023,vt],[.061,.018,vt],[.061,0,vt]],a?12:24,Y/4);let g=d+m*.122,b=v=>-1.04*(v-d)**2;_(1.264,.118,.069,.236,.066,.002,K),_(1.334,.111,.043,.275,.025,.001,Ai,.65),_(1.334,.094,.029,.283,.022,.001,M1,.68),_(1.334,.036,.027,.303,.006,0,Ai,.97),_(1.349,.128,.039,.274,.053,.037,K),_(1.327,.115,.022,.272,.036,-.025,K),u(d+m*.053,1.233,.296,.045,.038,.046),u(d+m*.047,1.215,.327,.024,.012,.019,Ai,.66)}f(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),u(d,1.133,.277,.113,.019,.024,Ai,.76),f(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),f(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),f(0,[[d,1.423,0,0],[d,1.423,.308,.31,vt],[d,1.456,.322,.326,It],[d,1.597,.321,.327,Et],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,a?16:32);for(let m=-2;m<=2;m++){let y=d+m*.116,g=.321-.013*m*m,b=m===0?.092:.062;bt(i,[y,2.127,g],[[-.029,b,vt],[.029,b,K],[.041,b*.82,Et],[.041,b*.52,Et],[.035,0,Et]],6,Y/4)}for(let m of be)for(let y=-2;y<=2;y++)u(d+m*(.316-.009*y*y),1.52,.108*y,.027,.062,.039,K)}function Ch(s,t,e){let n=Math.round(s.terraceLevels);if(s.oreForge){let c=s.oreForge;if(Th(fi(t,s,-.72,-.92,c),e),Ah(fi(t,s,...I0(c),c,R0),e),s.tideWheel){let[a,,l]=Hr(s);Eh(fi(t,s,a,l,s.tideWheel,Vr(s)),s.tideDraft)}}let i=-.72-7.65*s.terraceSpread*Math.max(.8,s.rainTemple),r=.398;if(s.rainTemple){let c=fi(t,s,i,-4.32,s.rainTemple,r);S1(c,n),hs(t,"lintel",(a,l,h)=>c.world([a,9.154-h,.981+l]))}if(s.twinShrines){let c=s.riverEnabled?23.5:2.2;w1(fi(t,s,-.72,-c-7.75*s.twinShrines,s.twinShrines),n)}if(s.stoneGateway){let c=fi(t,s,-.72,-1.39,s.stoneGateway);T1(c),y0(t,(a,l,h)=>c.world([3.266+a,3.36+l,1.113+h]),e)}if(s.causeway){let c=4.42*s.rainTemple,a=c?i+Math.sin(r)*c:-6.28,l=c?-4.32+Math.cos(r)*c:.42;A1(fi(t,s,a,l,1,.57),s.causeway,Math.max(.84,2.24*s.rainTemple))}if(s.roundLookout){let c=-.72+7.05*s.terraceSpread*Math.max(.8,s.roundLookout);E1(fi(t,s,c,-3.51,s.roundLookout,-.59),n,e)}if(s.courtWalls)for(let c of be){let a=-.72+c*4.75*s.terraceSpread,l=fi(t,s,a,5.03,s.courtWalls,-c*Y/4);R1(l,e,c,s.courtRing),c===1&&hs(t,"brow",(h,f,u)=>l.world([-4.51+h,7.194+f,.086+u]))}s.chacMool&&I1(fi(t,s,-.72,3.31,s.chacMool,s.chacYaw*Y/360),t,e,s.chacWater)}var Ih=[[0,1],[1,2],[2,3],[3,0]],el=0,bs=4,bn=5,L1=6,Wi=12,oi=25,te=26,Xi=27,Jt=126,_s=127,ga=-.72,di=[-1,1];function Ke(s,[t,e,n],i=0,r=1){let c=Math.cos(i)*r,a=Math.sin(i)*r,l=([h,f,u])=>[t+c*h+a*u,e+r*f,n+c*u-a*h];return(h,f,u,o)=>s(l(h),l(f),l(u),o)}function qe(s,t,e,n,i,r){H(s,[0,(i+n)/2,0],t,(i-n)/2,e,r);let c=i-.004;Te(s,[-t,c,e],[t,c,e],[t,c,-e],[-t,c,-e],el)}function Gi(s,t,e,n,i,r,c){bt(s,t,[[-i,e-n,r],[-i,e,r],[i,e,r],[i,e-n,r],[-i,e-n,r]],c,Math.PI/2)}function ma(s,t,e,n,i,r,c,a){let l=(o,d,p)=>[Math.sin(o)*d,Math.cos(o)*d,r+p],h=o=>[l(t,n,o),l(e,n,o),l(e,i,o),l(t,i,o)],f=h(c),u=h(-c);Te(s,f[0],f[1],f[2],f[3],a),Te(s,u[3],u[2],u[1],u[0],a);for(let[o,d]of Ih)Te(s,f[d],f[o],u[o],u[d],a)}function tl(s,t,e,n,i){let r=Ke(s,t,0,e);if(bt(r,[0,0,0],[[-.31,.93,te],[.04,1,Jt],[.17,.91,te],[.17,.75,Jt],[.21,.68,n],[.39,.47,n],[.45,0,n]],i?8:16,Math.PI/2),!i)for(let a=0;a<4;a++){let l=a*Y/4;H(r,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,Jt,l)}}function nl(s,t,e,n){let i=Ke(s,t,0,e);if(bt(i,[0,0,0],[[0,.34,oi],[.12,.33,Jt],[.18,.23,_s],[.52,.185,te],[.54,.26,Jt],[.71,.11,te],[.91,0,te]],n?6:10),!n){for(let r=0;r<6;r++){let c=r*Y/6;H(i,[.206*Math.sin(c),.35,.206*Math.cos(c)],.018,.187,.022,te,0,c)}bt(i,[0,.27,0],[[0,.223,Jt],[.032,.22,Jt]],10)}}function D1(s,t,e,n){let i=e*4.37;for(let a of di){let l=Ke(s,[a*4.42,0,0]);qe(l,1.29,1.25,t,.36,oi),qe(l,1.19,1.17,.36,.66,bn),qe(l,.96,.89,.66,.66+i,bs);let h=Ke(l,[0,.66+i,0]);for(let o of di)H(l,[o*.805,.66+i/2,.937],.09,i/2,.117,Wi),H(l,[o*.805,.66+i/2,1.06],.022,i/2,.014,Jt),H(h,[0,-.12,o*.957],1.09,.137,.097,te);H(h,[0,0,0],1.17,.084,1.19,bn),H(h,[0,.128,0],1.04,.047,1.13,Jt);let f=Ke(h,[a*.765,.17,0]),u=a<0?2.85:1.73;H(f,[0,.18,0],.71,.18,.82,oi);for(let o of di)H(f,[o*.405,.33+u/2,0],.165,u/2,.66,bs),H(f,[o*.405,.33+u/2,.68],.084,u/2,.056,Wi),n||H(f,[o*.405,.33+u/2,.743],.018,u/2,.012,Jt);if(H(f,[0,u+.44,0],.74,.125,.89,bn),H(f,[0,u+.65,0],.58,.092,.68,te),nl(f,[0,u+.72,0],.98,n),!n)for(let o=0;o<9;o++){let d=o%4===1?Xi:Jt;H(h,[(o-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let r=Ke(s,[0,.826+i,0]),c=Math.PI/35;for(let a=-17;a<=17;a++){let l=a*c,h=l-c*.5,f=l+c*.5,u=.83+(a%4===0?.068:.007*Math.sin(3*a)),o=a%4===0;ma(r,h,f,3.49,o?4.52:4.28+.049*Math.sin(7*a),0,u,o?bn:bs),ma(r,h,f,3.54,3.82,u,.05,Wi),n||(ma(r,h,f,3.79,3.86,u+.065,.034,Jt),ma(r,h+.006,f-.006,3.62,3.69,u+.057,.023,o?Xi:te),o&&H(r,[4.085*Math.sin(l),4.085*Math.cos(l),u+.03],.123,.123,.054,Jt,l+Math.PI/4))}if(Gi(r,[0,4.18,.978],.65,.21,.164,te,n?14:32),tl(r,[0,4.18,1.134],.537,_s,n),!n)for(let a=0;a<16;a++){let l=a*Y/16;H(r,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,a%2?.102:.19,.047,Jt,l)}}function F1(s,t,e,n){for(let i of di){let r=Ke(s,[ga+i*5.83,0,.29]),c=2.24,a=i>0||e>2;for(let l=0;l<=e;l++){let h=Ke(r,[0,0,l*c]),f=l===e&&a,u=f?1.14+.28*i:3.97+.44*i;if(qe(h,.72,.67,t,.26,oi),qe(h,.57,.57,.26,.54,bn),qe(h,.374,.38,.54,u,bs),f){H(h,[.04,u,.026],.335,.108,.351,bn,-.19);continue}if(H(h,[0,u-.21,0],.452,.086,.45,te),H(h,[0,u-.034,0],.527,.11,.534,bn),l===e||l===e-1&&a){nl(h,[0,u+.07,0],.84,n);continue}if(H(h,[0,u+.238,c/2],.483,.171,c/2,bs),H(h,[0,u+.476,c/2],.555,.071,c/2,oi),H(h,[-.49*i,u+.224,c/2],.051,.075,c/2,Wi),!n){for(let o of di)H(h,[-.38*i,u/2+.21,.261*o],.048,(u-.71)/2,.059,bn);for(let o=0;o<6;o++)H(h,[-.546*i,u+.224,(o+.5)*c/6],.016,.051,.051,o%3?Jt:_s)}}}}function N1(s,t,e,n,i){let r=Ke(s,[ga+e*4.28,0,1.31],-.67*e);qe(r,.88,.93,t,.45,oi),qe(r,.73,.8,.45,1.21,bs),qe(r,.84,.89,1.21,1.36,te),qe(r,.78,.83,1.36,1.57,bn);let c=Ke(r,[0,1.57,0],0,n),a=(f,[u,o,d],p,m=0)=>{let y=Ke(c,f),g=([b,_,v])=>[b*u,_*o,v*d+_*m];Kr((b,_,v,x)=>y(g(b),g(_),g(v),x),[0,0,0],1,p,i?6:10)};a([0,.25,-.12],[.46,.286,.66],oi),a([0,.923,-.135],[.525,.744,.811],bn,.35),a([0,1.77,.335],[.215,.858,.254],L1,.132),a([0,2.504,.515],[.316,.289,.39],Wi,.054),bt(c,[0,2.693,.538],[[0,.258,te],[.079,.284,Jt],[.124,.176,te],[.39,0,te]],8);for(let f of di)if(a([f*.27,2.551,.672],[.061,.1,.103],Jt),a([f*.301,2.552,.696],[.042,.064,.061],Xi),a([f*.445,.848,-.237],[.181,.506,.769],Wi,.467),!i)for(let u=0;u<7;u++){let o=f*(.61-.009*(u-3)**2),d=.762+.077*u;_t(c,[o,d+.183,.256-.033*u],[o*.897,d-.39,-.587-.051*u],.041,u%3===0?Jt:te)}bt(c,[0,2.12,.381],[[-.134,.236,Jt],[-.11,.246,te],[.048,.227,Jt],[.073,.224,Jt]],10);let l=i?4:9,h=(f,u)=>{let o=f/l,d=.128*(1-o),p=u*Y/8;return[d*Math.sin(p),2.484-.723*o*o+d*Math.cos(p),.798+1.12*o-.283*o*o]};for(let f=0;f<l;f++)for(let u=0;u<8;u++){let o=f===0||f===l-1?Jt:te;c(h(f,u),h(f+1,u),h(f,u+1),o),f<l-1&&c(h(f,u+1),h(f+1,u),h(f+1,u+1),o)}}function k1(s,t,e,n){let i=Ke(s,[-4.935,0,2.454]);qe(i,.98,.56,t,1.523,bs),qe(i,1.025,.56,1.523,1.662,bn);for(let l of di)H(i,[l*.887,1.664,0],.038,.006,.56,Jt),H(i,[l*.755,1.664,0],.018,.006,.56,te);let r=Ke(s,[1.13,0,3.014]),c=(l,h,f)=>[-h*Math.cos(l*.059),f,h*Math.sin(l*.059)],a=(l,h,f,u,o,d)=>{let p=g=>[c(l,h,g),c(l+1,h,g),c(l+1,h+o,g),c(l,h+o,g)],m=p(f),y=p(u);Te(r,m[3],m[2],m[1],m[0],d);for(let[g,b]of Ih)Te(r,m[g],m[b],y[b],y[g],d);if(u===t){let g=p(f-.004);Te(r,g[3],g[2],g[1],g[0],el)}};for(let l=0;l<e;l++){let h=1.662-.152*l,f=l<3?2.05:1.75+.074*Math.cos(6*l);if(a(l,5.04,h,t,f,l%4?bn:oi),!n&&l%4===0){let u=(l+.5)*.059,o=5.04+.5*f;H(r,c(l+.5,o,h+.003),.107,.006,.107,Jt,0,Math.PI/4+u),H(r,c(l+.5,o,h+.012),.071,.005,.071,Wi,0,Math.PI/4+u)}if(!n||l%4===0)for(let u of[5.14,4.864+f])a(l,u,h+.009,h-.025,.076,l%4?te:Xi)}}function Rh(s,t,e,n){let i=Ke(s,[ga+1.92*e,0,4.86],-.29*e);qe(i,.425,.41,t,-.37,oi),qe(i,.268,.211,-.37,1.645,bn),qe(i,.31,.256,1.645,1.753,te),H(i,[0,.691,.213],.198,.903,.031,te);for(let r of di)H(i,[.19*r,.691,.249],.013,.91,.016,Jt);for(let r=0;r<=14;r++){let c=r%5===0,a=c?.158:.082;H(i,[a-.158,r/10,.248],a,c?.021:.012,.014,c?Xi:_s),!n&&r>0&&r%5===0&&H(i,[0,r/10,.282],.044,.044,.022,Jt,Math.PI/4)}nl(i,[0,1.752,0],.768,n)}function U1(s,t,e,n){let i=Ke(s,[3.026,0,3.923],-.481);qe(i,1.05,.7,t,.28,oi),qe(i,.886,.614,.28,.503,bn),qe(i,.566,.402,.503,.805,te);let r=Ke(i,[0,.804+1.37*e,0],0,e),c=[0,0,0],a=(h,f,u)=>[Math.sin(h)*f,Math.cos(h)*f,u],l=n?28:64;Gi(r,c,1.51,.224,.118,te,l),Gi(r,[0,0,.125],1.524,.048,.033,Jt,l),Gi(r,[0,0,.131],1.31,.039,.022,Xi,l),Gi(r,c,.972,.063,.062,Jt,l),Gi(r,c,.377,.076,.073,te,l/2),n||Gi(r,[0,0,.077],.914,.026,.019,te,l);for(let h=0;h<48;h++){let f=h%6===0,u=h*Y/48;if((f||!n)&&H(r,a(u,1.395,.138),f?.041:.017,f?.092:.043,.028,f?_s:Jt,u),!f)continue;let o=a(u,h%12===0?1.346:.968,.02),d=a(u,.28,.137),p=a(u-.371,.315,.019),m=a(u+.371,.315,.019);if(r(p,d,o,Jt),r(d,m,o,te),r(m,p,o,oi),h%12===0&&tl(r,a(u,.956,.107),.127,_s,n),!n){let y=u+Y/16,g=a(y,1.122,.031);Gi(r,g,.168,.034,.045,te,12),H(r,a(y,1.122,.116),.115,.115,.029,Jt,y+Math.PI/4),H(r,a(y,1.122,.154),.07,.07,.019,Wi,y+Math.PI/4),H(r,a(y,1.122,.182),.034,.034,.016,_s,y+Math.PI/4)}}tl(r,[0,0,.193],.374,Xi,n);for(let h of di)_t(r,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,te),n||Kr(r,[h*1.492,0,0],.134,Jt,8)}function Lh(s,t,e){if(!(s.relicGate||s.relicBays||s.relicIbis||s.relicSteps||s.relicGauge||s.relicDial))return 0;let n=(a,l,h,f)=>{f===el?t(a,l,h,4,.72):t(a,l,h,6+f%100/256,f===te||f===Xi?.38:1)},i=-s.depth-.23;if(s.relicGate&&D1(Ke(n,[ga,0,-1.034]),i,s.relicGate,e),s.relicBays&&F1(n,i,s.relicBays,e),s.relicIbis)for(let a of di)N1(n,i,a,s.relicIbis,e);let r=0,c=(a,l,h,f)=>{r+=3,n(a,l,h,f)};return s.relicSteps&&k1(c,i,s.relicSteps,e),s.relicGauge&&Rh(c,i,1,e),s.relicGauge>1&&Rh(c,i,-1,e),s.relicDial&&U1(c,i,s.relicDial,e),r}var fn=[-1,1],ya=0,Ms=32,Ye=33,Ss=34,xt=35,Ne=36,Gt=37,vs=38,B1=39,sl=41,pr=44,$r=45,xa=46,Nh=47,O1=48,z1=49,V1=50,dr=53,Ei=54,Dh=55,H1=95,il=96,Fh=97;function ws({box:s,preview:t},e,n,i,r,c){let a=Math.ceil(2*r/1.45);for(let l=0;l<=a;l++){let h=r*(l*2/a-1);s(e+(c?0:h),n+.5,i+(c?h:0),.026,.51,.026,xt)}for(let l of[.51,1.02])t&&l<1||s(e,n+l,i,c?.025:r,.026,c?r:.025,l>1?Gt:xt)}function rl({box:s,rod:t,preview:e},n,i,r,c){let a=(l,h,f=0)=>[n+c*l,i+h,r+f];for(let l of fn){let h=a(.049*l,.094,.14*l);s(...h,.152,.09,.074,Ei);let f=a(-.053,.57,l*.097);t(h,f,.071,xt,6),t(f,a(.042,.915,l*.09),.094,xt,6);let u=a(.02,1.117,l*.229);t(a(.039,1.361,l*.186),u,.079,il,6),e||t(a(.029,1.273,l*.202),a(.026,1.224,l*.211),.084,Fh,6),t(u,a(-.223,1.126,.093*l),.068,xt,6,!0)}s(...a(.025,1.157),.139,.274,.174,il,.112,.21),s(...a(.018,1.196),.14,.034,.202,Fh),s(...a(.19,1.17),.061,.196,.128,xt),t(a(0,1.386),a(-.043,1.627),.117,Ei,8,!0),t(a(-.034,1.609),a(-.043,1.728),.148,il,8,!0),t(a(-.061,1.589),a(-.061,1.621),.157,Gt,8),e||s(...a(-.163,1.547),.023,.038,.096,pr)}function G1(s,t){let{box:e,rod:n,light:i,preview:r}=s,c=6.48+t.citySluice,a=c+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,ya),e(-.72,3.1,-3.341,2.72,3.2,.105,Ye),e(-.72,6.295,-3.63,2.72,.119,.39,xt),e(-.72,6.417,-3.284,2.75,.024,.103,Gt),e(-.72,6.156,-3.291,2.47,.042,.036,Dh),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,xt),e(-.72,(a+6.09)/2,-5.73,2.86,(a-6.09)/2,.26,Ei),e(-.72,a-.14,-4.56,2.82,.13,1.19,xt),e(-.72,6.57,-5.392,1.89,.061,.048,Dh);for(let f=-7;f<=7;f++)e(-.72+.259*f,(a+6.21)*.5,-5.239,.028,(a-6.21)*.5,.048,xt)}for(let f=-3;f<=3;f++)e(-.72+f*.68,3.06,-3.239,.049,3.11,.051,xt),r||e(-.72+f*.68,1.21,-3.163,.079,.058,.036,Ne);for(let f of[.46,2.37,4.28])e(-.72,f,-3.196,2.33,.043,.031,xt);e(-.72,c+.372,-3.98,2.53,.37,.135,Ye),e(-.72,c+.078,-3.818,2.53,.08,.069,xt),e(-.72,c+.647,-3.805,2.53,.069,.053,Gt);for(let f=-3;f<=3;f++)e(-.72+f*.71,c+.355,-3.782,.028,.28,.064,xt);for(let f of fn){let u=S=>-.72+f*S,o=f<0?pr:$r,d=u(2.56),p=u(t.cityChannel),m=(h-2.37)*.5,y=u(2.37+m);e(y,3,-3.44,m,3.34,.51,Ms),e(y,(a+5.84)/2,-4.53,m,(a-5.84)/2,1.27,Ye),e(1.18*f,.106,.49,.124,.312,.51,H1),e(d,(a-.27)/2,-2.9,.429,(a+.27)/2,.419,Ms,.342,.286),e(d,a-.048,-2.85,.455,.138,.451,xt),e(d,3.24,-2.44,.284,2.93,.123,xt),e(d,3.13,-2.28,.194,2.49,.057,Ei),i(d,3.15,-2.215,.053,2.39,o);for(let S of fn)e(d+.235*S,3.21,-2.298,.033,2.83,.051,Gt);for(let S=0;S<7;S++){let w=.54+S*.843;e(d,w,-2.199,.291,.046,.064,Ne),r||(e(d+f*.233,w,-2.121,.042,.042,.018,Gt),e(d-f*.229,w,-2.12,.041,.043,.017,Gt))}e(d,6.869,-2.451,.312,.602,.127,Ye),i(d,6.79,-2.27,.099,.241,Nh);let g=u(1.57);n([g,c+.211,-3.643],[g,a+.13,-3.643],.081,Gt,8),n([g,c+.436,-3.643],[g,a-.131,-3.643],.141,Ne,10,!0),e(g,c+.28,-3.637,.123,.092,.148,xt),i(u(.804),c+.053,-3.721,.594,.036,o),e(u(1.986),c+.075,-3.712,.411,.081,.054,vs);let b=(t.cityChannel-2.65)*.5+.68;e(u(2.37+b),6.096,-2.477,b,.113,.659,Ss),ws(s,u(2.62+b),6.206,-1.892,b-.233,!1);let _=p+f*.37,v=c+2.2+f*.48,x=S=>[_,S,-4.41];n(x(a-.36),x(a+.216),.422,xt,12,!0),n(x(a+.148),x(a+.204),.439,Gt,12),n(x(a-.23),x(v-.06),.337,Ne,r?9:15),n(x(v-.45),x(v-.248),.367,o,12),n(x(v-.245),x(v),.397,xt,12,!0),n(x(v),x(v+.013),.304,Ei,12,!0),e(_+f*.59,a+.495,-4.51,.328,.497,.486,dr);let M=Math.ceil((a-6.21)/.31),T=u(3.203);for(let S of fn)e(T+S*.231,(a+6.788)*.5,-2.666,.024,(a-5.622)*.5,.035,Gt);for(let S=0;S<M;S++)e(T,6.307+S*(a-6.255)/M,-2.65,.243,.021,.031,Gt)}e(-.72,a-.131,-3.314,h,.131,.779,xt),e(-.72,a-.151,-2.523,2.23,.12,.057,Ye),e(-.72,a-.261,-2.453,2.13,.032,.067,Gt),ws(s,-.72,a,-2.609,2.886,!1),t.cityWorks>.82&&rl(s,-.72+1.79,a,-3.015,1)}function W1({rod:s,box:t,preview:e},n,i){let r=Math.round(n.cityPipes);if(!r)return;let c=7.51+n.citySluice;for(let l=0;l<r;l++){let h=-.72+i*(3.227+l*.404),f=l%2?.117:.168,u=5.55-.283*l,o=(m,y=-2.044)=>[h,m,y];s(o(-.29),o(u-.34),f,Ne,e?6:10);let d=m=>o(u-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)s(d(m/p),d((m+1)/p),f,Ne,e?6:10);s(d(1),o(u,-3.04),f,Ne,e?6:10);for(let m of[.45,1.86,3.36,u-.57])s(o(m-.06),o(m+.06),f+.034,Gt,8,!0);if(l===0){let m=[h,2.51,-1.51];s(o(2.51),m,.079,Gt,8,!0);let y=b=>[h+.312*Math.cos(b),2.51+.312*Math.sin(b),-1.507],g=e?8:16;for(let b=0;b<g;b++){let _=b*2*Math.PI/g,v=y(_);s(v,y((b+1)*2*Math.PI/g),.035,Ne,5),b%(g/4)===0&&s(m,v,.024,Gt,4)}}e||(s(o(u,-2.85),o(u,-2.742),f+.054,vs,10,!0),s(o(.58),o(.78),f+.011,xt,8))}for(let l of[.45,1.86,3.36]){let h=-.72+i*(3.228+(r-1)*.202);t(h,l,-1.813,r*.207,.054,.051,xt);for(let f of fn)t(h+f*(r*.206),l,-2.386,.042,.047,.566,xt)}let a=-.72+i*(n.cityChannel+1.05);t(a,c+.041,-3.285,.96,.088,.521,Ss),t(a,c+.537,-3.061,.54,.41,.387,dr),t(a,c+.984,-3.061,.567,.059,.397,Gt)}function X1(s,t,e,n,i){let{box:r,rod:c,preview:a}=s,l=-.72+e*t.cityChannel,h=E=>l+e*E,f=t.outfallHeight,u=.5*t.outfallWidth,o=f-u-.113,d=f-u>i+.28,p=e===-1?pr:$r,m=h(2.49),y=E=>[m,E,n];r(h(.824),o,n,1.001,.098,u+.182,xt),r(h(.791),o+.095,n,.925,.034,u+.162,Ye),r(h(-.188),o,n,.041,.072,u+.169,vs),r(h(-.183),f+u+.11,n,.091,.072,.131,Nh),c([h(-.435),f,n],[h(-.368),f,n],u+.061,p,a?10:18,!0);let g=h(.258),b=f+u+.29;c([g,f+u,n],[g,b,n],.046,Gt,6),c([g,b,n-.092],[g,b,n+.084],.167,xt,12,!0),c([g,b,n+.085],[g,b,n+.091],.131,xa,12,!0),a||c([g,b,n+.102],[g+.055,b+.087,n+.102],.017,Ei,5,!0);for(let E of fn){let R=n+E*(u+.13);o>.67&&c([h(-.07),o-.037,R],[h(1.16),Math.max(.32,o-.88),R],.058,Gt,5),r(h(.59),o-.078,R,.752,.081,.051,Ne)}if(!d){if(f+u+.091>i){let E=(f+u+.29-i)/2;r(m,i+E,n,.782,E,u+.178,Ye),r(m,i+E*2,n,.842,.065,u+.216,xt)}return}let _=Math.max(i+.16,f-u-1.31),v=f-i>2.4,x=f+u+(v?2.27:1.57),M=_-.167;if(M>i){let E=Math.max(1,Math.ceil((M-i)/2.42));for(let R of fn){let P=n+.779*R;for(let I of[.264,1.73,3.27])r(h(I),(M+i)/2,P,.112,(M-i)/2,.102,xt),r(h(I),i+.119,P,.204,.142,.2,Gt);for(let I=0;I<E;I++){let L=i+(M-i)*I/E,F=i+(M-i)*(I+1)/E;r(h(1.774),L,P,1.638,.104,.125,xt);for(let N of[0,1.49])c([h(.26+N),L,P],[h(1.744+N),F,P],.072,Gt,4),a||c([h(.26+N),F,P],[h(1.744+N),L,P],.06,Ne,4)}}c([h(1.11),i-.08,n],[h(1.11),o,n],.227,Ne,10),c([h(1.11),o-.21,n],[h(1.11),o+.08,n],.276,Gt,10,!0)}if(r(h(1.896),_-.116,n,1.918,.117,1.024,xt),r(h(1.897),_-.132,n+1.022,1.851,.063,.029,Gt),r(h(.633),_-.134,n+1.071,.373,.054,.028,p),r(h(1.31),o-.158,n,.894,.075,u+.15,xt),o-_>.14)for(let E of fn)r(h(.637),(_+o)/2,n+E*(u+.129),.084,(o-_)/2,.074,xt);let T=a?12:20,S=v&&t.outfallCount<=2?1.254:.881,w=x-(v?.728:.461),A=(E,R,P)=>[m+Math.sin(P*2*Math.PI/T)*S*R,E,n+Math.cos(P*2*Math.PI/T)*S*R],C=[[_,.79,xt],[_+.224,1,Ye],[w,1,Ne],[w+.158,.947,Ye],[x-.091,.64,Gt],[x,.43,xt]];for(let[E,[R,P,I]]of C.entries()){let L=C[E+1];if(!L)break;let[F,N]=L;for(let k=0;k<T;k++)s.face(A(R,P,k),A(R,P,k+1),A(F,N,k+1),A(F,N,k),I),!a&&E===1&&c(A(R,1,k),A(F,1,k),.039,xt,5)}c(y(x-.049),y(x+.024),.53*S,xt,T,!0);for(let E of[_+.11,f+u+.202,w])c(y(E-.069),y(E+.069),S+.042,Gt,T,!0);if(c(y(w-.255),y(w-.124),S+.022,p,T),c(y(x),y(x+.35),.217,xt,T,!0),c(y(x+.34),y(x+.471),.178,O1,T,!0),v&&t.outfallCount<=2){r(h(1.934),_-.154,n,2.014,.121,S+.483,Ss),ws(s,h(1.92),_,n+S+.41,1.827,!1);let E=w-.5;for(let R=0;R<T;R++){let P=A(E,1.16,R),I=A(E,1.16,R+1),L=A(E+.576,1.16,R),F=A(E+.576,1.16,R+1);c(P,I,.056,xt,5),c(L,F,.029,Gt,5),R%2===0&&(c(P,L,.026,xt,4),c(A(E,.976,R),P,.042,Gt,5))}e===1&&rl(s,h(.69),_,n+1.11,e)}}function q1(s,t,e){let{box:n,rod:i,preview:r}=s,c=-.72+e*t.cityChannel,a=g=>c+e*g,l=e<0?pr:$r,h=.465,f=h+6.09*t.cityWorks,u=-t.depth-.28,o=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,y=(p-d)/2;if(n(a(2.56),(u+.312)/2,m,2.53,(.312-u)/2,y,ya),n(a(2.555),-.013,m,2.578,.369,y+.016,Ms),n(a(2.55),.389,m,2.625,.076,y+.048,Ss),t.cityWorks>0){n(a(3.243),(f+h)/2,m,1.981,(f-h)/2,y,Ms),n(a(3.243),f-.074,m,2.119,.087,y+.065,Ye);let g=Math.max(1,Math.floor((f-h)/2.64)),b=(f-h)/g;for(let _=-1;_<=4;_++){let v=-.27+2.18*_,x=_>=0&&_<o,M=v+.989;n(a(1.182),(h+f)/2,M,.146,(f-h)/2,.093,Ye),_<4&&(n(a(-.081),.274,v,.044,.031,.84,l),n(a(-.114),.058,M,.099,.39,.135,Ei),n(a(-.116),.441,M,.107,.06,.148,vs));for(let T=0;T<g;T++){let S=h+b*T,w=S+b,A=x&&Math.abs(w-t.outfallHeight)<.5*t.outfallWidth+.268,C=x&&t.outfallHeight+.5*t.outfallWidth>S&&t.outfallHeight-.5*t.outfallWidth<w,E=v-.994,R=v+.994;if(C)n(a(1.189),(w+S)/2,v,.121,b*.451,.898,xt),n(a(1.065),(w+S)/2,v,.047,b*.411,.831,dr);else if(b>2.23&&(_===3||_===1&&T===0))n(a(1.198),S+1.061,v,.081,1.062,.57,xt),n(a(1.093),S+1.03,v,.043,1.029,.451,Ye),n(a(1.048),S+1.576,v,.014,.279,.366,Ei),n(a(1.027),S+1.572,v,.011,.223,.307,sl),n(a(1.012),S+1.054,v+.318,.046,.027,.101,Gt),n(a(1.066),S+2.177,v,.18,.082,.428,xt),n(a(1.042),S+2.117,v,.136,.037,.314,xa);else if(b>1.26){let P=(_+T+(e<0?0:1))%3,I=w-.875;if(n(a(1.231),I,v,.069,.491,.836,xt),n(a(1.163),I,v,.027,.437,.743,P===1?dr:sl),!r){for(let L of fn)n(a(1.089),I,v+.456*L,.054,.46,.032,Gt);n(a(1.167),I-.484,v,.233,.052,.874,Ye)}}if(A||(n(a(.744),w-.095,v,.593,.087,1.09,Ss),n(a(.152),w-.109,v,.087,.116,1.091,xt),(_+2*T)%3!==1?n(a(.194),w-.192,v,.099,.041,.708,l):n(a(.051),w-.103,v,.031,.077,.516,vs),b>1.08&&i([a(.274),w-.184,M],[a(1.196),w-.863,M],.078,xt,4),(!x||t.outfallHeight+.5*t.outfallWidth<=w||t.outfallHeight-.5*t.outfallWidth>w+1.1)&&ws(s,a(.181),w,v,1.088,!0)),!r)for(let P of[E,R])n(a(1.063),(w+S)/2,P,.053,b*.499,.025,Gt)}}if(f>2.92){let v=Math.ceil((f-h)/.302),x=a(.684);for(let M of fn)n(x+.237*M,(f+h)/2+.446,6.184,.026,(f-h)/2+.45,.036,Gt);for(let M=1;M<=v;M++)n(x,h+(f-h)*M/v,6.184,.251,.025,.033,xt);n(x,f-.094,6.184,.367,.093,.197,vs),o<2&&(n(a(2.35),f+.36,2.851,1.041,.356,.937,dr),n(a(2.35),f+.781,2.851,1.083,.071,.985,Ye),e<0&&o===1&&t.outfallHeight<f-1.1&&rl(s,a(.673),f,1.475,e))}}else o>0&&n(a(2.41),.321,-.27+1.09*(o-1),1.43,.149,1.09*o,Ms);for(let g=0;g<o;g++)X1(s,t,e,-.27+g*2.18,f);if(t.cityWorks&&o>=2){let g=f+.74,b=Math.min(2,Math.max(1,Math.round(t.cityPipes)));n(a(4.38),f+.09,m,.746,.079,y,Ss),ws(s,a(5.02),f+.162,m,y,!0);for(let _=0;_<b;_++){let v=3.977+.61*_,x=T=>[a(v),g,T],M=_===0?.236:.169;i(x(-3.124),x(8.695),M,Ne,10,!0),i(x(8.627),[a(v),f-.14,8.627],M,Ne,8,!0);for(let T=0;T<6;T++){let S=-2.15+T*1.984;n(a(v),g-.337,S,.17,.29,.152,xt),i(x(S-.069),x(S+.069),M+.065,T%2?Gt:vs,10,!0)}}for(let _=0;_<o;_++){let v=-.27+_*2.18,x=Math.min(g,t.outfallHeight);i([a(2.49),x,v],[a(3.98),x,v],.159,Ne,8,!0),x<g&&i([a(3.98),x,v],[a(3.98),g,v],.157,Ne,8,!0),x<t.outfallHeight&&i([a(2.49),x,v],[a(2.49),t.outfallHeight,v],.162,Ne,8,!0)}}}function Y1(s,t){let{box:e,rod:n,preview:i}=s,r=-t.depth-.32,c=t.basin-10,a=-16;e(-.72,(r+.11)*.5,-11.22,9,(.11-r)*.5,5.16,ya),e(-.72,.108,-11.23,9.01,.058,5.21,Ye),e(-.72,-.048,-73.9,96,.111,58.07,Ye);for(let l of fn){let h=m=>-.72+l*(t.cityChannel+m),f=l<0?pr:$r,u=c-a;e(h(15.08),(r+.11)*.5,a+u*.5,15,(.11-r)*.5,u*.5,ya),e(h(45.08),.092,a+u*.5,45.026,.071,u*.5,Ye);let o=(9.76+c)*.5,d=(c-9.76)*.5;e(h(1.96),.12,o,1.989,.265,d,Ms),e(h(1.96),.425,o,2.058,.04,d,Ss);for(let m=11.16;m<c-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,f),e(h(.69),.741,m,.107,.276,.106,xt),e(h(.69),1.041,m,.089,.072,.091,xa);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let y=-3.68+6.39*m,g=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),b=h(9.29);e(b,g*.5,y,2.37,g*.5,2.87,Ye),e(b,g+.06,y,2.469,.093,2.931,xt),e(h(6.921),g-.763,y,.101,.458,2.49,sl),e(h(6.824),g-.185,y,.016,.041,2.619,f);for(let _ of fn){let v=M=>[b,M,y+1.344*_],x=g+.98+(m===0?2.18*_+2.49:.13*_);n(v(g),v(x),.551,Ne,i?6:10,!0),n(v(x-.24),v(x-.11),.638,Gt,i?6:10,!0),n(v(x),v(x+.012),.45,Ei,i?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,Ms);for(let m=-1;m<=1;m++){let y=p+m*2.47,g=2.24+.19*m;e(y,(g+.39)/2,-10.31,.875,(g-.39)/2,2.31,xt),e(y,1.31,-7.972,.796,.628,.052,dr),e(y,g,-10.31,.914,.074,2.46,Gt);for(let b of fn){let _=y+.51*b;n([_,g,-9.31],[_,g+.732,-9.31],.097,Ne,6,!0),e(_,g+.77,-9.31,.101,.045,.102,m?xt:xa)}}ws(s,p,.405,-6.91,3.856,!1),ws(s,h(4.945),.405,-10.67,3.764,!0)}}function Z1({box:s,rod:t,preview:e},n,i){let r=-.72+i*n.cityChannel,c=i<0?pr:$r;for(let a=i<0?0:1;a<Math.round(n.citySigns);a+=2){let l=Math.floor(a/2),h=.82+2.18*l,f=r-i*(.504+.089*(l%2)),u=5.17+Math.sin(a*2.73)*.95+.58*l,o=.378+.083*(a%3),d=1.196+.183*(a%2),p=r+i*.362;s(p,u*.5+d*.51,h-.189,.069,u*.5+d*.51,.086,xt);for(let m of fn)s((f+p)*.5,u+m*d*.69,h-.119,.51,.05,.091,Gt),s(f+m*o,u,h,.033,d,.087,m===i?c:Gt);if(s(f,u,h,o+.063,d+.094,.094,xt),s(f,u,h+.124,o,d,.023,a%3===0?V1:z1),s(f+i*o,u,h+.158,.024,d,.038,c),s(f,u-d,h+.141,o,.023,.026,c),l===0){let m=r+i*.544,y=7.51+n.citySluice;for(let g=0;g<(e?1:3);g++){let b=_=>[p+(m-p+.146*g)*_,(u+d)*(1-_)+y*_-4*_*(1-_)*(.772+g*.238),h-.176-_*3.7];for(let _=0;_<9;_++)t(b(_/9),b((_+1)/9),.018,B1,4)}}}}function kh(s,t){Y1(s,t),G1(s,t);for(let e of fn)q1(s,t,e),W1(s,t,e),Z1(s,t,e)}var Me=-.72,_e=[-1,1],mr=2*Math.PI,al=0,j1=32,J1=34,_n=35,Qr=37,K1=39,$1=46,Bh=48,_a=53,Ct=56,pt=57,ie=58,Pi=59,ge=60,gr=61,cl=62,qi=63,Q1=92,ol=93,tg=94,Ts=95,xr=96,Uh=97,eg=98,ba=99;function yr(s,t,e,n,i,r){let c=(a,[l,h])=>[t+h*Math.sin(a*mr/i),e+l,n+h*Math.cos(a*mr/i)];for(let[a,l]of r.entries()){let h=r[a+1];if(!h)break;for(let f=0;f<i;f++)s.face(c(f,l),c(f+1,l),c(f+1,h),c(f,h),l[2])}}function ng(s,t){let{box:e,face:n,rod:i,preview:r}=s,c=na(t,0)[0],a=-3.9,l=t.cityChannel+.63,h=2.35,f=-t.depth,u=r?6:12,o=(b,_,v)=>{let x=Math.floor(b/(u+1))%4,M=(x+b%(u+1)/u)*Math.PI*.5,T=Me+(x<2?1:-1)*(l-h),S=x===0||x===3?c-h:a+h;return[T+(h+v)*Math.sin(M),_,S+(h+v)*Math.cos(M)]},d=[[f,0,Uh],[.18,0,pt],[.24,-.046,Ct],[.32,-.052,Ct],[.32,.45,pt],[.22,.53,ie],[-.07,.52,pt],[-.12,.53,Ct],[-.26,.46,ie],[f+.14,.04,pt],[f-.22,-.88,ie]];for(let b=0;b<(u+1)*4;b++){for(let[x,[M,T,S]]of d.entries()){let w=d[x+1];if(!w)break;let[A,C]=w;n(o(b,M,T),o(b,A,C),o(b+1,A,C),o(b+1,M,T),S)}n(o(b,.15,.02),o(b+1,.15,.02),o(b+1,.15,.41),o(b,.15,.41),al);let _=[Me,f,0],v=[Me,f-.22,0];s.cap(_,o(b,f,0),o(b+1,f,0),Uh),s.cap(v,o(b+1,f-.22,-.88),o(b,f-.22,-.88),ie),b%(u+1)%(u/3)===0&&(i(o(b,-.07,.54),o(b,f+.12,.08),.1,Ct,6),i(o(b,.32,.23),o(b,.43,.23),.083,xr,6,!0))}let m=(l-h)/3.5;for(let b=-3;b<=3;b++){let _=Me+b*m,v=b===2?ge:_n;if(e(_,-.47,c+.467,m*.43,.179,.039,v),e(_,-.47,c+.514,m*.34,.064,.031,b===0?xr:_a),!r)for(let x of _e)i([_+x*m*.433,-.14,c+.537],[_+x*m*.405,f+.11,c+.066],.046,pt,5),e(_+x*m*.382,-.45,c+.54,.031,.039,.032,Qr)}let y=Me+l-.13,g=c-2.7;e(y,.14,g,.18,.36,.92,ie),e(y-.06,.52,g,.27,.039,.98,pt);for(let b=-5;b<=5;b++)e(y-.197,.12,g+b*.157,.03,.23,.018,Qr);for(let b of _e){let _=Me+b*(l+.4),v=b===1?6:4,x=Math.min(3.36,c-.89);for(let M=0;M<v;M++){let T=-1.55+x*M/v;e(_,.27+M*.105,T,.53,.078,.5*x/v,Ct),e(_+b*.45,.54+M*.105,T,.026,.27,.026,ge),M&&i([_+b*.45,.698+M*.105,T-x/v],[_+b*.45,.803+M*.105,T],.035,pt,5)}e(_,.23,-1.55+.5*x,.5,.23,.47*x,ie);for(let M=0;M<3;M++){let T=-.94+M*(c-1.74)/2;e(_,.37,T,.15,.056,.23,pt),e(_,.54,T,.075,.14,.085,ie),e(_,.68,T,.14,.036,.14,pt)}}}function Oh(s,t){let e=Math.imul(t+13,2654435761)^Math.imul(s+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function ll(s,t,e,n,i,r){yr(s,t,e,n,s.preview?10:18,[[0,i,Ct],[.08*i,i,qi],[.23*i,.92*i,pt],[.29*i,1.06*i,r],[.55*i,.91*i,r],[.78*i,.63*i,r],[.92*i,.24*i,pt],[.98*i,.17*i,pt],[1.4*i,.02*i,pt]]),s.box(t,e+1.42*i,n,.047,.069,.047,Bh)}function ig(s,t){let{box:e,rod:n,preview:i}=s;for(let r=0;r<Math.round(t.cityTowers);r++){let c=Oh(t.citySeed,r),a=Math.floor(r/8),l=Math.floor(r%8/2),h=r%2?1:-1,f=a===0,u=8.2*t.citySpread,o=f?.5*t.cityOpenSpan+5.1:(a%2?1.4:4.5)-(a>1?4:0),d=Me+h*(o+(l+.34*c())*u)*(1+.18*a),p=-11.5-t.citySetback-a*11.1-c()*5.4,m=(1.42+1.35*c())*Math.sqrt(t.citySpread),y=-.83+t.cityLift*(.46+.88*c())-.87*a,g=(6+c()*13+a*1.21)*t.cityHeight,b=m*(.67+.21*c()),_=f&&!i?20:a<2?12:7,v=r%3===1?pt:ge;if(yr(s,d,y,p,_,[[-1.38*m,.07*m,pt],[-1.13*m,.23*m,ie],[-.87*m,.34*m,xr],[-.82*m,.41*m,ie],[-.42*m,m,Ct],[-.18*m,1.29*m,pt],[-.14*m,1.36*m,ie],[0,1.36*m,Ct],[.06*m,1.33*m,Ct],[.06*m,.03,Ct]]),f||!i&&a<3){for(let M=0;M<8;M++){let T=Math.sin(mr*M/8)*m,S=Math.cos(mr*M/8)*m;n([d+T*.24,y-1.13*m,p+S*.24],[d+T*1.28,y-.17*m,p+S*1.28],.08,Ct,5)}let x=d+h*.83*m;e(x,y+g*.18,p,m*.29,g*.18,m*.32,ba),e(x,y+g*.36,p,m*.34,.12,m*.35,Ct),e(x,y+g*.36+.39,p,m*.19,.32,m*.18,ge,.04,.05)}if(r%4===3||r%5===2){e(d,y+g*.35,p,b,g*.35,b*.71,ba),e(d,y+g*.7,p,b+.17,.18,b*.74,Ct),e(d,y+g*.845,p,b*.75,g*.155,b*.64,gr),e(d,y+g,p,b*.76,.13,b*.7,v),e(d,y+g+.67,p,.045,.67,.044,Qr);for(let x of _e)e(d+x*b*.85,y+g*.38,p+b*.71,.11,g*.38,.14,Ct)}else{if(yr(s,d,y,p,_,[[0,b,gr],[.54*g,b*.88,Ct],[.54*g+.22,b,ie],[.54*g+.44,b*.94,gr],[g-.7,b*.66,Ct],[g-.53,b*.82,qi],[g-.19,b*.82,pt],[g,b*.84,Ct],[g,.03,Ct]]),f||!i&&a<3)for(let x=0;x<7;x++){let M=Math.sin(mr*x/7)*b,T=Math.cos(mr*x/7)*b;n([d+M,y,p+T],[d+M*.69,y+g-.43,p+T*.69],.092,Ct,5)}r%3!==0?ll(s,d,y+g,p,.68*b,v):(e(d,y+g+.54*b,p,.42*b,.54*b,.42*b,ge,.14,.14),e(d,y+g+1.09*b+1,p,.043,1,.043,pt))}if((f||a===1)&&r%3!==1)for(let x of _e){let M=d+x*.81*m,T=p+.54*m,S=g*(.25+.34*c()),w=m*(.16+.18*c());yr(s,M,y,T,i?6:9,[[0,w,ba],[S*.77,w,Ct],[S*.78+.09,w*1.15,gr],[S,w*.96,ge],[S+w*.43,w*.84,pt],[S+1.1*w,.034,pt]]),i||(e(M,y+S+w+.61,T,.035,.64,.039,_n),e(M,y+S+w+1.31,T,.051,.069,.05,Bh))}if(!i&&f){let x=d-h*1.12*m;e(x,y-1.1,p,.096,1.11,.088,_n),e(x,y-2.26,p,.072,.108,.076,$1)}}}function sg(s,t,e,n,i,r){let{box:c,rod:a,face:l}=s;for(let h of _e){let f=t+h*.39,u=t+h*i,o=(d,p,m=0)=>[f+(u-f)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),n+r*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,y=h>0?p:m,g=h>0?m:p;l(o(y,1),o(g,1),o(g,-1),o(y,-1),pt),l(o(y,-1,-.12),o(g,-1,-.12),o(g,1,-.12),o(y,1,-.12),ie);for(let b of _e)l(o(p,b,-.13),o(m,b,-.13),o(m,b),o(p,b),Ct),s.preview||a(o(p,b,-.14),o(m,b,-.14),.026,pt,4);d%3===0&&a(o(p,1),o(p,-1),.047,ge,5)}for(let d of _e){let p=t+h*(i-.49),m=n+d*(r-.45);c(p,e-1.14,m,.075,1.29,.078,ge),a([p,e-.62,m],[p-h*.81,e+.24,m],.057,pt,5),a([p,e+.08,m],[f,e+.14,m],.07,_n,5),c(p,e-.76,m,.105,.18,.11,qi)}}}function rg(s,t,e,n){let{box:i,rod:r}=s;for(let c of _e)r([t+.16*c,e+.05,n+.08*c],[t+.089*c,e+.79,n],.079,ie,5),r([t+.18*c,e+1.25,n],[t+.24*c,e+.88,n+.11],.063,Pi,5);i(t,e+1,n,.16,.31,.118,Pi,.205,.127),i(t,e+1.12,n,.205,.044,.133,Ct),i(t,e+1.47,n,.123,.147,.11,pt),i(t,e+1.62,n,.17,.054,.149,Pi,.117,.128)}function og(s,t){let{box:e,rod:n,preview:i}=s,r=-4.12,c=Me-t-2.91,a=6.77;e(c,a-.28,r,3.15,.26,2.5,ie),e(c,a-.09,r,3.23,.09,2.62,Ct),e(c+2.03,a-.81,r,.89,.36,1.67,ge,1.09,2.03);for(let p of _e){let m=r+1.42*p;n([c+2.03,4.76,m],[c-1.81,a-.49,m],.13,pt,7),e(c+.25,a-.56,m,2.56,.097,.14,_n)}e(c,a+1.13,r-1.46,3,1.14,.81,ie,2.84,.76,.16);for(let p=0;p<3;p++){let m=c+(p-1)*1.9;if(e(m,a+1.03,r-.58,.84,1.04,.1,pt),e(m,a+.95,r-.43,.74,.95,.07,p===2?qi:_a),e(m,a+2.19,r-.41,.74,.081,.11,qi),p!==2&&e(m,a+.26,r-.33,.27,.046,.038,Ct),!i)for(let y of _e)e(m+.74*y,a+1,r-.31,.045,1,.057,_n)}sg(s,c,a+2.46,r,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=r+2.48+.21*p;if(e(c-1.63,a-.066-l*p,m,.663,.074,.126,Ct),p%3===0)for(let y of _e)e(c-1.63+y*.61,a+.27-l*p,m,.029,.31,.031,ge)}for(let p of _e){let m=c-1.63+p*.61;n([m,a+.58,r+2.48],[m,a+.58-l*11,r+4.79],.042,pt,6),n([m,a-.18,r+2.44],[m,a-.18-l*11,r+4.79],.097,ge,5)}let h=a-.27-11*l;e(c-1.63,h,r+5.03,1.23,.19,.54,ie),e(c-2.63,h,r+3.47,.41,.19,1.62,ie),e(c-2.63,h+.19,r+3.47,.42,.038,1.62,Ct),e(c-2.63,h-.27,r+1.8,.47,.31,.39,ge),e(c-2.97,h+.73,r+3.51,.037,.041,1.71,pt);for(let p of[2.02,3.63,5.13])e(c-2.97,h+.45,r+p,.039,.29,.039,_n);e(c-1.67,h+.76,r+5.46,1.25,.041,.04,pt);for(let p of _e)e(c-1.67+p*1.22,h+.45,r+5.46,.045,.31,.043,_n);n([c-1.63,a-.55-11*l,r+5.02],[c-.7,a-2.51,r+1.24],.139,pt),e(c-2.84,a+.37,r+2.57,.4,.034,.039,ge),e(c-.19,a+.37,r+2.57,.81,.034,.039,ge);for(let p of[-3.17,-2.48,-.96,.54])e(c+p,a+.186,r+2.57,.024,.184,.022,pt);rg(s,c+2.03,a,r+1.63);let f=c+1.19,u=r+3.14;e(f,a+1.46,r+1.34,.105,1.47,.11,ge),e(f,a+2.91,r+2.24,.12,.128,1.4,Pi),n([f,a+1.64,r+1.34],[f,a+2.91,r+3.23],.081,pt),n([f-.18,a+2.76,u],[f+.18,a+2.76,u],.16,_n,10,!0);for(let p of _e)e(f+.29*p,5.6,u,.03,3.97,.03,tg),e(f+.31*p,1.27,u,.054,.51,.544,ol);e(f,1.27,u,.586,.47,.498,Q1),e(f,1.27,u+.508,.16,.078,.015,ol),e(f,1.74,u,.59,.059,.55,ol),e(f,.62,u,.81,.14,.74,Ct);let o=c+3.72;e(o,6.49,-7.7,.87,.2,3.48,ie),e(o,6.675,-7.7,.72,.04,3.21,cl),e(o,6.76,-7.1,.49,.18,1.59,pt,.55,1.25),e(o,7.06,-7.45,.44,.21,.7,Pi),e(o,7.31,-7.48,.46,.07,.74,Ct),i||(e(o,7.86,-7.46,.022,.58,.031,Qr),e(o+.26,8.25,-7.46,.23,.136,.026,Pi));let d=c-2.17;yr(s,d,a,-6.48,12,[[0,1.32,Ct],[3.17,1.13,gr],[4.13,1.25,pt],[4.31,1.25,pt]]),ll(s,d,a+4.31,-6.48,1.27,ge)}function ag(s,t){let{box:e,face:n}=s;e(Me,5.86,-6.92,t,.31,3.7,ie),e(Me,6.22,-3.42,t+.06,.071,.31,pt);for(let i of _e){let r=(c,a,l)=>[i*(1+a),l,c/24];for(let c=0;c<24;c++)n(r(c,0,-.34),r(c+1,0,-.34),r(c+1,0,.21),r(c,0,.21),Ts),n(r(c,0,.21),r(c+1,0,.21),r(c+1,.31,.21),r(c,.31,.21),Ts),n(r(c,.31,.21),r(c+1,.31,.21),r(c+1,.31,-.42),r(c,.31,-.42),Ts),n(r(c,-1,-.32),r(c,0,-.32),r(c+1,0,-.32),r(c+1,-1,-.32),Ts);n(r(24,-1,-.42),r(24,.31,-.42),r(24,.31,.24),r(24,-1,.24),Ts),n(r(24,-1,.24),r(24,.31,.24),r(23.63,.31,.24),r(23.63,-1,.24),Ts),n(r(23.63,-1,.24),r(23.63,.31,.24),r(23.63,.31,-.42),r(23.63,-1,-.42),Ts)}}function cg(s,t){let{box:e,face:n,rod:i}=s,r=t.outfallHeight,c=t.outfallWidth*.84,a=t.cityChannel-.53,l=a+c+.32,h=r+.2*t.outfallWidth,f=(u,o,d)=>{let p=u/24-1;return[Me+p*l,o,-5.23+1.43*p*p-6.13*d]};for(let u=0;u<48;u++){n(f(u,h,0),f(u+1,h,0),f(u+1,h,1),f(u,h,1),cl),n(f(u,r-.85,1),f(u+1,r-.85,1),f(u+1,r-.85,0),f(u,r-.85,0),ge);for(let o of[0,1]){let d=h+(o?.37:0);n(f(u,r-.85,o),f(u+1,r-.85,o),f(u+1,d,o),f(u,d,o),ie),(o===1||Math.abs(u-23.5)*l/24<a-c)&&(i(f(u,d,o),f(u+1,d,o),o?.094:.061,pt,5),o||i(f(u,r-.73,o),f(u+1,r-.73,o),.058,Ct,5))}}for(let u of _e){let o=Me+u*a;if(e(o,r-.49,-4.25,c+.17,.29,1.87,ie),e(o,r-.21,-2.36,c+.15,.086,.081,pt),u<0||t.outfallCount>1){let p=[o-c,h,-2.32],m=[o+c,h,-2.32];n(p,m,[o+c,h+.007,-5.5],[o-c,h+.007,-5.5],cl)}else e(o,h,-4.22,c,.049,1.88,J1);for(let p of _e){let m=o+p*(c+.091);e(m,r-.16,-3.32,.105,.62,1.05,Ct),e(m,r+.48,-3.32,.12,.067,1.14,pt),e(m,r-.01,-2.23,.083,.31,.045,xr)}if(e(o+u*(c+.18),r-.12,-6.87,.13,.66,3.08,Ct),e(o+u*(c+.18),r+.58,-6.87,.17,.058,3.14,pt),e(o,r+.05,-9.99,c+.23,.68,.32,ge),e(o,r+.64,-9.99,c+.31,.089,.43,pt),e(o,h+.23,-9.64,.55,.153,.072,_a),!s.preview)for(let p of _e)e(o+p*.72,h+.23,-9.61,.028,.159,.074,xr)}}function lg(s,t,e,n){let{box:i,face:r,rod:c,preview:a}=s,l=t.outfallCount>0,h=n-.51,f=e+.72,u=(d,p,m)=>{let y=d*Math.PI/36;return[Me+f*Math.cos(y),.16+Math.max(.15,h-.46)*Math.sin(y)+p,m]},o=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=u(d,0,o),m=u(d+1,0,o);r(m,p,[p[0],h,o],[m[0],h,o],ie),r(u(d,0,o-1.1),u(d+1,0,o-1.1),m,p,ge);for(let y of[0,.31])c(u(d,y,o+.03),u(d+1,y,o+.03),y?.064:.148,y?pt:Ct,6);if(d%3===1){let y=u(d,.18,o+.08);i(...y,.065,.078,.036,qi)}}if(i(Me,h-.08,o-.57,f,.096,.61,pt),i(Me,h-.28,o-.57,f,.12,.6,ie),!l){i(Me,h*.49,o-.84,f,h*.53,.31,ie);for(let d=-5;d<=5;d++){let p=Me+d*f/5.6;i(p,h*.48,o-.5,.137,h*.52,.11,_n,.046,.054),a||i(p+.047,h*.41,o-.374,.018,h*.46,.021,pt)}for(let d of _e){let p=Me+d*f*.61;i(p,2.16,o-.48,.32,1.81,.059,ge),i(p,2.57,o-.39,.047,1.22,.028,qi),i(p,.91,o-.38,.38,.34,.084,pt),i(p,.91,o-.282,.31,.23,.025,_a)}}}function hg(s,t,e,n){let{box:i,rod:r,face:c,preview:a}=s,l=Math.max(1.64,n-.79);for(let h of _e){let f=Me+h*(e+.88);i(f,l*.5,-4.21,.77,l*.5+.29,1.39,j1),i(f,-.02,-3.82,1.02,.54,1.09,al),i(f,.45,-3.65,1.16,.23,1.28,Ct),i(f,l*.54,-2.8,.72,l*.48,.39,ie,.86,.49);for(let v of _e){let x=f+v*.74;i(x,l*.49,-2.53,.122,l*.5,.18,Ct,.21,.23,.124*v),i(x,l-.57,-2.42,.218,.051,.26,pt)}i(f,l-.69,-3.2,.86,.63,.78,ge,1.66,1.08),i(f,l+.054,-3.22,1.72,.105,1.18,Ct);let u=h>0?2:3,o=u*.9,d=f+h*(o+.77),p=l*(h>0?.31:.49),m=.51;i(d,m-.14,-4.14,o+.22,.18,1.62,ie),i(d,m+.033,-4.14,o+.29,.069,1.73,Ct),i(d,-.32,-4.14,o*.46,.46,.67,ge,o+.15,1.51,-h*.03),i(d,-.83,-4.14,o*.47,.057,.69,pt);for(let v of _e){let x=d+v*(o-.19);r([x-v*o*.46,-.76,-3.45],[x,m,-2.58],.088,pt,6),r([x-v*.76,-.42,-3.45],[x,m,-2.58],.048,_n,6)}i(d,p+1.1,-4.06,o+.33,.12,1.59,ie),i(d,p+1.25,-4.06,o+.33,.039,1.59,pt),yr(s,d+h*.45,p+1.22,-4.1,12,[[0,.99,Ct],[.16,.96,gr],[.91,.96,Ct],[1,.97,Ct]]),ll(s,d+h*.45,p+2.2,-4.1,1.08,h<0?pt:ge);for(let v=0;v<u;v++){let x=f+h*(1.65+v*1.73),M=Oh(t.citySeed,100+h*7+v),T=p;if(i(x,(T+1.05+m)*.5,-4.32,.885,(T+1.05-m)*.5,1.07,ge),i(x,(T+1+m)*.5,-3.24,.85,(T+1-m)*.5,.051,ba),i(x-h*.81,(T+1+m)*.5,-3.14,.07,(T+1-m)*.5,.11,Ct),i(x,m+.39,-2.47,.84,.021,.032,pt),i(x-h*.84,m+.21,-2.47,.024,.21,.025,_n),i(x,T-.57,-3.03,.9,.071,.57,Ct),i(x,T+.98,-3.64,.887,.091,1.03,pt),i(x,T+.84,-2.66,.26,.037,.048,qi),i(x,T+.17,-2.53,.87,.036,.038,Qr),i(x-.84*h,T-.19,-2.53,.04,.39,.04,_n),M()<.61){let S=M()<.47?Pi:ge,w=[x-.82,T+.87,-3.19],A=[x+.82,T+.87,-3.19];c([x-.82,T+.54,-2.42],[x+.82,T+.54,-2.42],A,w,S),i(x,T+.49,-2.42,.82,.06,.047,S),a||i(x-.47,T+.46,-2.37,.13,.054,.03,Ct)}else{r([x-.83,T+.73,-2.74],[x+.83,T+.73,-2.74],.019,K1,4);for(let S=0;S<4;S++){let w=.13+M()*.16;i(x-.58+.37*S,T+.73-w,-2.73,.13,w,.022,S===1?Pi:Ct)}}}let y=Me+h*Math.min(e+.81,t.cityChannel-.01),g=Me+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),b=(v,x)=>[g,x,v];i(y,.06,-.98,.29,.18,.29,al),r([y,-.41,-.98],[y,.77,-.98],.48,ie,12,!0),r([y,.71,-.98],b(-1.84,1.27),.28,pt,12,!0),r(b(-1.84,1.17),b(-1.84,l+.19),.247,pt,12,!0),r(b(-1.84,l+.16),b(-2.23,l+.53),.251,pt,12,!0),r(b(-2.23,l+.53),b(-4.61,l+.53),.251,pt,12,!0);let _=t.outfallCount?t.cityChannel-.53:e-.55;r(b(-4.6,l+.53),[Me+h*_,l+.53,-4.6],.264,pt,12,!0);for(let v=0;v<=5;v++){let x=1.16+(l-1.07)*v/5;r(b(-1.84,x-.067),b(-1.84,x+.068),.304,v===3?Pi:Ct,10,!0),r(b(-1.84,x),[f,x,-2.74],.058,_n,5)}if(r([y,.52,-.98],[y,.64,-.98],.51,xr,12,!0),!a){let v=f+h*.6;for(let x of _e)i(v+x*1.11,l-1.37,-5.31,.047,1.56,.048,pt);i(v,l-1.29,-5.31,1.11,1.29,.024,eg),i(v,l-2.63,-5.31,1.27,.083,.16,Ct)}}}function zh(s,t){let e=.5*t.cityOpenSpan,n=t.outfallCount?t.outfallHeight:6.48;ng(s,t),ig(s,t),lg(s,t,e,Math.max(1.59,n)),hg(s,t,e,n),t.outfallCount&&cg(s,t),(!t.outfallCount||t.riverEnabled)&&ag(s,e),og(s,e)}var to=2*Math.PI,Yi=[-1,1],pi=-.72,Ma=0,br=32,_r=33,hl=34,Se=35,va=36,Le=37,As=38,ug=39,ul=40,Wh=41,Vh=42,fg=43,Xh=44,qh=45,Yh=46,dl=47,fl=48,dg=49,pg=50,Sa=52,vr=53,mg=54,gg=55,yg=64;function Hh(s,t){return[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]]}function Gh([s,t,e]){let n=1/Math.hypot(s,t,e);return[s*n,t*n,e*n]}function xg(s,t){function e(a,l,h,f,u){let o=u===Ma?4:5.125,d=u===Ma?.84:u;s(a,l,h,o,d),s(a,h,f,o,d)}function n(a,l,h,f,u,o,d,p=f,m=o,y=0){let g=(b,_)=>[a+(_?y:0)+(b===0||b===3?-1:1)*(_?p:f),l+(_?u:-u),h+(b<2?1:-1)*(_?m:o)];for(let b=0;b<4;b++){let _=(b+1)%4;e(g(b,!1),g(_,!1),g(_,!0),g(b,!0),d)}e(g(0,!0),g(1,!0),g(2,!0),g(3,!0),d),e(g(0,!1),g(3,!1),g(2,!1),g(1,!1),d)}function i(a,l,h,f,u=t?5:8,o=!1){let d=Gh([l[0]-a[0],l[1]-a[1],l[2]-a[2]]),p=Gh(Hh(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=Hh(d,p);function y(g,b){let _=h*Math.cos(b*to/u),v=h*Math.sin(b*to/u);return[g[0]+p[0]*_+m[0]*v,g[1]+p[1]*_+m[1]*v,g[2]+p[2]*_+m[2]*v]}for(let g=0;g<u;g++){let b=y(a,g),_=y(a,g+1),v=y(l,g+1),x=y(l,g);e(b,_,v,x,f),o&&(s(a,_,b,5.125,f),s(l,x,v,5.125,f))}}function r(a,l,h,f,u,o){n(a,l,h,f+.048,u+.048,.061,Se),n(a,l,h+.069,f,u,.014,o)}function c(a,l,h,f){s(a,l,h,5.125,f)}return{box:n,face:e,rod:i,light:r,cap:c,preview:t}}function bg({box:s,rod:t,light:e,preview:n},i){let r=ea(i),c=i.citySeed|0,a=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296);for(let l=0;l<Math.round(i.cityTowers);l++){let h=Math.floor(l/10),f=l%10,u=[1,2,0,3,4][Math.floor(f/2)]??0,o=f%2?1:-1,d=r?2.16:1,p=pi+((u+.5)*o+a()*.23-.115+.48*(h%2))*5.27*i.citySpread*d,m=(-12.8-h*6.3+a()*1.19)*d-i.citySetback,y=(1.46+a()*.82)*i.citySpread*d,g=(1.55+.85*a())*d,b=i.cityLift,_=-.4+b*(.84+.51*a()),v=(u===0&&h===0?.54:1)*i.cityHeight*(r?1.71:1),x=_+(8.7+h*3.2+a()*(11+h*3))*v,M=l%3===1?qh:Xh,T=[ul,Wh,Vh,fg][Math.floor(a()*4)]??ul,S=m+g,w=x-(1.1+3.6*a())*v,A=(a()-.5)*y*.62;s(p,(_+w)/2,m,y,(w-_)/2,g,T);let C=T===Vh?.27*o:0;if(s(p+A,(w+x)/2,m,y*.66,(x-w)/2,g*.88,T,y*(.66-Math.abs(C)),g*.88,C*y),s(p,w,m,y+.14,.11,g+.14,Le),s(p+A+C*y,x,m,(.71-Math.abs(C))*y,.146,g*.91,Se),s(p-y*.76,(w+_)/2,S,.13,(w-_)/2,.14,Se),l%3!==2&&e(p-y*.76,(w+_)/2,S+.13,.038,(w-_)*.43,M),l%4===0||h<2){let E=Math.max(1,Math.floor((w-_)/(r?8.2:4.8)));for(let R=1;R<E;R++){let P=_+(w-_)*R/E;s(p,P,m,y+.12,.079,g+.14,Se),R%3===1&&s(p,P-.084,S+.11,y*.91,.027,.029,M)}if(s(p+.49*y,x+.34,m,.23*y,.34,.65*g,vr),s(p+A,x+.77,m,.098,.77,.098,Se),s(p+A,x+1.58,m,.09,.1,.09,fl),!n&&(s(p+.14*y,x+.65,m-.41,.054,.65,.054,Le),s(p-.5*y,w+.57,m+.54*g,.32,.52,.31,_r),h<2&&l%3===1)){let R=p+A+C*y;t([R,x+.16,m],[R,x+3.06,m],.058,Le,5),s(R,x+2.13,m,.33,.46,.13,vr),s(R,x+3.12,m,.085,.074,.09,fl)}}if(b>0){s(p,_-.49,m,y*.48,.92,g*.48,_r,y+.28,g+.28),s(p,_+.41,m,y+.31,.13,g+.31,Se),s(p,_+.54,m,y+.29,.061,g+.29,M),s(p,_-1.56,m,y*.42,.14,g*.41,Se),s(p,_-1.7,m,y*.37,.034,g*.37,Sa);for(let E of Yi){let R=p+E*y*.77;if(s(R,_-.43,m,y*.21,.72,g*.53,Se,y*.35,g*.62),s(R,_-1.16,m,y*.19,.048,g*.47,Sa),!n&&h<3){s(R,_-1.81,m,.049,.63,.049,Le),s(R,_-2.43,m,.055,.073,.055,dl);for(let P of Yi)t([R,_-.97,m+P*g*.49],[p+E*y*1.03,_+.49,m+P*g],.076,Le,5),s(R,_-.51,m+P*g*.57,.21*y,.29,.081,vr)}}}}}function _g({box:s,rod:t,light:e,preview:n},i,r){let c=pi+r*i.cityChannel,a=pi+r*3.23,l=6.12*i.cityWorks,h=-i.depth-.38,f=r===-1?Xh:qh;if(i.cityWorks>0){let u=c+r*2.47;s(u,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,Ma),s(u,.04,2.44,2.49,.36,6,br),s(u,.41,2.44,2.57,.08,6.04,hl),s(c-r*.113,.28,2.44,.039,.032,6,f),s(c+r*3.48,l*.5,2.29,2.35,l*.5,5.67,br),s(c+r*3.48,l,2.29,2.41,.16,5.77,_r);let o=Math.max(1,Math.floor(l/1.93));for(let g=0;g<o;g++){let b=.67+l*(g+.9)/o;s(c+r*1.37,b,2.31,1.13,.095,5.48,Se),s(c+r*.19,b+.021,2.31,.08,.08,5.5,Le);for(let _=0;_<6;_++){let v=-2.04+1.82*_;s(c+r*1.1,b-.83,v,.063,.45,.64,_%3===0?vr:Wh),s(c+r*.21,b+.36,v,.042,.36,.04,Se),(2*g+_+r)%4!==0&&s(c+r*.34,b-.097,v,.093,.021,.71,f),(g+_)%3===0&&s(c+r*.091,b+.021,v,.021,.081,.47,As),n||t([c+r*.31,b-.11,v],[c+r*1.17,b-.72,v],.061,Se,4)}s(c+r*.21,b+.69,2.24,.051,.042,5.44,Le)}let d=Math.max(.66,(i.cityChannel-2.64)*.53),p=pi+r*(2.63+d);s(p,3.22,-2.94,d,3.2,.29,br),s(a,3.31,-2.41,.48,3.09,.31,_r),s(a,6.52,-2.48,.67,.21,.52,Le),e(a,3.59,-2.08,.091,2.13,f);for(let g of Yi)s(a+g*.35,3.36,-2.07,.046,2.92,.094,Se);for(let g=0;g<6;g++)s(a,1.14+.85*g,-2.07,.47,.043,.062,Se),n||s(a+r*.39,1.14+.85*g,-1.97,.053,.068,.039,Le);let m=c+r*1.54,y=l*.51+5.56;s(m,6.45,-4.76,2.22,2.34,1.57,_r),s(m,y,-4.65,1.93,2.6,1.32,ul),s(m,y+2.61,-4.65,2.09,.11,1.48,Le),s(m,y+2.52,-3.13,2.1,.06,.04,f),s(m,y+2.97,-4.38,.95,.37,.64,vr),s(m-r*.86,y+3.76,-4.75,.48,1.04,.46,va),s(m-r*.86,y+4.73,-4.75,.49,.071,.47,fl);for(let g of Yi)s(c+r*.61+.24*g,4.28,-1.86,.027,3.76,.047,Le);for(let g=0;g<25;g++)s(c+r*.61,.64+g*.307,-1.84,.26,.024,.04,As);if(r===-1){s(pi,3.12,-3.31,2.74,3.21,.32,br),s(pi,6.33,-3.25,2.78,.073,.17,As),s(pi,6.06,-2.96,2.74,.065,.043,gg);for(let g=0;g<7;g++)s(pi-2.54+g*.845,3.29,-2.89,.048,2.67,.086,Se)}}for(let u=0;u<Math.round(i.cityPipes);u++){let o=a+r*(.71+.36*u),d=6.8+(.77+.36*u)*i.cityWorks,p=u%2?.12:.19;t([o,.24,-1.82],[o,d,-1.82],p,va,12,!0),t([o,d,-5.4],[o,d,-1.78],p,va,12,!0);for(let m=0;m<=4;m++){let y=.52+(d-.52)*m/4;t([o,y-.057,-1.82],[o,y+.057,-1.82],p+.047,m===3?As:Le,10,!0)}u%2===0&&s(o,d+.06,-1.68,.06,.091,.08,dl)}for(let u=r<0?0:1;u<Math.round(i.citySigns);u+=2){let o=Math.floor(u/2),d=-1.02+2.24*o,p=c+r*(.23+.2*(o%2)),m=4.85+Math.sin(u*2.73)*1.4+o*.51,y=.41+.14*(u%3),g=1.34+.45*(u%2);s(p+r*.49,m*.5,d-.29,.082,m*.52,.094,Se);for(let b of Yi)s(p,m+g*.71*b,d-.22,y+.19,.054,.043,Le);s(p,m,d,y+.097,g+.124,.14,Se),s(p,m,d+.16,y,g,.026,u%3===0?pg:dg),s(p+y*r,m,d+.211,.026,g,.027,f),s(p,m-g,d+.22,y,.031,.024,f);for(let b of Yi)s(p+(y+.081)*b,m,d+.014,.031,g*.92,.16,Le);if(o===0)for(let b=0;b<3;b++){let _=a+r*(1.04+.37*b),v=x=>[p+x*(_-p),m+g+x*(7.5-m-g)-4*x*(1-x)*(1.2+b*.33),d-.28-x*1.86];for(let x=0;x<9;x++)t(v(x/9),v((x+1)/9),.022,ug,4)}}}function vg({box:s,rod:t,preview:e},n,i=0){let r=n.outfallWidth*.5,c=n.outfallHeight;for(let a=i;a<Math.round(n.outfallCount);a++){let l=a%2?1:-1,h=pi+l*(n.cityChannel-.53),f=-.27+Math.floor(a/2)*2.18,u=d=>[h+l*d,c,f],o=e?12:24;t(u(0),u(3.41),r+.045,va,o,!0),t(u(-.025),u(.087),r+.093,Le,o,!0),t(u(-.027),u(-.026),r,mg,o,!0);for(let d of[.19,1.26,2.48,3.32])t(u(d),u(d+.089),r+.085,As,o,!0);if(!e)for(let d=0;d<10;d++){let p=d*to/10,m=Math.sin(p)*(r+.054),y=Math.cos(p)*(r+.054);s(h-.032*l,c+m,f+y,.028,.024,.023,Se)}if(!ea(n)){if(s(h+l*2.01,c-r-.15,f,1.42,.098,r+.25,_r),c<5.7)s(h+l*2.19,c*.5-.25,f,.36,c*.5+.25,.41,br);else{s(h+l*2.07,c+1.57,f,1.43,.168,r+.27,Se),s(h+l*2.07,c+1.73,f,1.51,.067,r+.31,Le),s(h+l*2.07,c-r-.31,f,1.07,.096,r+.13,Se);for(let p of Yi){s(h+l*1.4,c+.58,f+p*(r+.19),.061,1.04+r,.064,Le),s(h+l*2.72,c+.58,f+p*(r+.19),.061,1.04+r,.064,Le);let m=f+p*(r+.24);s(h+l*2.06,c+2.32,m,1.45,.038,.031,Le);for(let y of[.67,1.38,2.07,2.69,3.43])s(h+l*y,c+2.06,m,.029,.28,.031,Se);s(h+l*2.04,c-r-.37,f+p*r,.86,.06,.058,Sa),e||(t([h+l*1.39,c-r-.21,m],[h+l*2.73,c+1.56,m],.05,Le,5),t([h+l*2.73,c-r-.21,m],[h+l*1.39,c+1.56,m],.048,Se,5),s(h+l*3.04,c+1.56,m,.32,.063,.039,As),s(h+l*1.08,c+1.56,m,.43,.059,.039,Yh))}let d=h+l*2.08;s(d,c+2.04,f,.59,.26,r+.04,vr),s(d,c+2.34,f,.61,.055,r+.09,Se),s(d,c-r-.42,f,.84,.035,.48*r,Sa)}s(h+l*.58,c+r+.12,f,.122,.063,.082,dl)}}}function Mg({box:s,face:t,rod:e,preview:n},i){let r=i.barrelScale;for(let[a,{x:l,y:h,z:f}]of b0(i).entries()){let g=function(b,_,v){return[l+r*v*Math.sin(to*b/m),h+r*_,f+r*v*Math.cos(to*b/m)]};var c=g;let u=a%2?1:-1,o=-i.depth-.3,d=Math.max(.04,h-.13*r);if(s(l,(o+d)/2,f,.54*r,(d-o)/2,.49*r,Ma),s(l,d-.23*r,f,.567*r,.24*r,.516*r,br),s(l,h-.098*r,f,.638*r,.058*r,.526*r,As),s(l,h-.025*r,f,.65*r,.025*r,.528*r,hl),s(l,h-.077*r,f+.527*r,.09*r,.025*r,.015*r,Yh),i.cityWorks>0){let b=pi+u*(i.cityChannel+.47),_=Math.abs(l-b)*.5;_>.65*r&&s((l+b)/2,h-.081*r,f,_,.078*r,.374*r,hl)}let p=yg+4*a,m=n?16:32,y=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[b,[_,v,x]]of y.entries()){let M=y[b+1];if(!M)break;let[T,S]=M;for(let w=0;w<m;w++)t(g(w,_,v),g(w+1,_,v),g(w+1,T,S),g(w,T,S),x)}if(e([l,h+.675*r,f],[l,h+.699*r,f],.286*r,p+3,m,!0),!n)for(let b=0;b<6;b++){let _=2.37*b+a;e([l+.09*r*Math.sin(_),h+.7*r,f+.08*r*Math.cos(_)],[l+.239*r*Math.cos(_),h+(.72+.14*(b%3)/2)*r,f+.22*r*Math.sin(_)],.045*r,p+2,6,!0)}}}function Zh(s,t,e=!1){if(!s.cityBasin&&!s.citySluice&&!s.cityTowers&&!s.cityWorks&&!s.citySigns&&!s.cityPipes&&!s.outfallCount&&!s.barrelCount)return;let n=xg(t,e);if(s.cityBasin>0?zh(n,s):bg(n,s),ea(s))kh(n,s);else for(let i of Yi)_g(n,s,i);vg(n,s,s.cityBasin>0?2:0),Mg(n,s)}function vn(s){function t(n,i,r,c,a){s(n,i,r,5.125,a),s(n,r,c,5.125,a)}function e(n,i,r,c,a,l,h,f=!1){if(c<=0||a<=0||l<=0)return;let u=n-c/2,o=n+c/2,d=i-a/2,p=i+a/2,m=r+l/2,y=r-l/2;if(t([u,d,m],[o,d,m],[o,p,m],[u,p,m],h),t([o,d,y],[u,d,y],[u,p,y],[o,p,y],h),t([u,d,y],[u,d,m],[u,p,m],[u,p,y],h),t([o,d,m],[o,d,y],[o,p,y],[o,p,m],h),t([u,p,m],[o,p,m],[o,p,y],[u,p,y],h),t([u,d,y],[o,d,y],[o,d,m],[u,d,m],h),f){let g=p-.014;s([u+.004,g,m-.004],[o-.004,g,m-.004],[o-.004,g,y+.004],4,.74),s([u+.004,g,m-.004],[o-.004,g,y+.004],[u+.004,g,y+.004],4,.74)}}return{face:t,block:e}}var Es=114,jh=115,Ps=116,Mn=117,pl=118,Zi=119;function ml(s,t,e,n,i,r,c,a=!1){let{block:l}=vn(s),h=nt+t*(n-.25),f=a?Mn:102,u=Math.max(c+.084,Math.min(-.32,i-1.53));if(i-u<.23)return;let o=r?5:a?8:10,d=r?4:6;for(let g of[-1,1]){let _=function(x,M){let T=Math.cos(x),S=Math.sin(x),w=h+t*.313*(1-T);return Array.from({length:d},(A,C)=>{let E=C*Y/d,R=[T*Math.cos(E),-t*S*Math.cos(E),Math.sin(E)],P=[w+.034*R[0],M+.034*R[1],b+.034*R[2]];return{n:R,v:P}})};var y=_;let b=e+g*.334,v=_(0,u);for(let x=0;x<=o+1;x++){let M=Math.PI*Math.min(x,o)/o,T=_(M,x>o?i:i+.36+Math.sin(M)*.313);for(let S=0;S<d;S++){let w=(S+1)%d,A=v[S],C=T[S],E=T[w],R=v[w];s(A.v,C.v,E.v,5.125,f,A.n,C.n,E.n),s(A.v,E.v,R.v,5.125,f,A.n,E.n,R.n)}v=T}l(h+t*.376,i+.027,b,.14,.055,.14,a?pl:103),l(h+t*.11,u,b,.3,.068,.071,f)}let p=Math.max(1,Math.round((i-u-.08)/.29)),m=(i-u-.08)/p;for(let g=0;g<p;g++)l(h,i-(g+.56)*m,e,.1,.048,.676,f)}function Sg(s,t,e){for(let n=0;n<t.seats;n++){let i=n%2?1:-1,r=i>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),c=dt+t.service+(t.length-t.service)*(Math.floor(n/2)+.5)/r,a=nt+i*(t.half+t.deck*.59),l=ys(s,[a,t.edge-.05,c],i>0?0:Math.PI,1),h=2.36+.12*Math.sin(n*17),f=Math.min(1.57,t.deck*.39);_t(l,[0,0,0],[0,h+.09,0],.033,Mn),bt(l,[0,0,0],[[0,.23,Mn],[.12,.18,Mn],[.19,0,Mn]],8);let u=e?12:24,o=(d,p,m)=>{let y=d*Y/u+n*.54;return[f*p*Math.cos(y),h-m,f*p*Math.sin(y)]};for(let d=0;d<u;d++){let p=Math.floor(d/(u/12))%2?Zi:Ps,m=x=>!e&&x%2?.047:0,y=o(d,.48,.112+m(d)*.33),g=o(d+1,.48,.112+m(d+1)*.33),b=o(d+1,1,.52+m(d+1)),_=o(d,1,.52+m(d));l([0,h,0],g,y,p),l(y,g,b,p),l(y,b,_,p);let v=o(d,.99,.655+m(d)*1.62);l(_,b,v,p),l(b,o(d+1,.99,.655+m(d+1)*1.62),v,p)}for(let d of[-1,1]){let p=d*.63;H(l,[-.37,.36,p],.64,.05,.322,Ps),H(l,[.54,.575,p],.36,.05,.322,Zi,-.65),H(l,[.7,.764,p],.107,.044,.257,Ps,-.65),H(l,[-.55,.418,p],.13,.014,.331,Zi);for(let m of[-.76,.31])H(l,[m,.178,p],.033,.186,.281,Mn,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let y=p+m;_t(l,[-1.02,.36,y],[.26,.36,y],.027,Mn),_t(l,[.26,.36,y],[.847,.8,y],.027,Mn)}}}}function wg(s,t,e,n){let{block:i}=vn(s),r=ri(s,5.125),c=dt+t.service,a=t.end-c;if(a<.4)return;let l=Math.ceil(a/2.33);for(let h of[-1,1]){let f=nt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),u=t.edge-.05+e;for(let o=0;o<=l;o++){let d=c+.08+(a-.16)*o/l;_t(r,[f,t.edge-.084,d],[f,u,d],.044,Mn),n||i(f,t.edge-.035,d,.17,.058,.17,Mn)}_t(r,[f,u,c],[f,u,t.end],.049,Zi,8),e>.28&&_t(r,[f,u-e*.45,c],[f,u-e*.45,t.end],.033,Mn),i(f,t.edge+.008,c+a*.5,.075,.133,a,Zi)}}function Tg(s,t,e,n){let{block:i}=vn(s),r=ri(s,5.125),c=t.stepRun/n,a=Math.min(.235,(t.edge+e-t.rise)/(n+1)),l=Math.min(2.68,t.half*.89),h=nt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<n;d++){let p=t.edge-(d+1)*a,m=t.end-(d+.5)*c;i(h,(p-e)*.5,m,l,p+e,c,Es,!0),i(h,p-.015,m-c*.5+.021,l+.003,.039,.061,Zi)}let f=h-l*.5+.118,u=[f,t.edge+.81,t.end+.106],o=[f,t.edge+.81-a*n,t.end-c*(n-.5)];for(let d of[u,o])_t(r,[d[0],d[1]-.836,d[2]],d,.034,Mn);_t(r,u,o,.042,Mn)}function Ag(s,t,e){let{face:n}=vn(s),{radius:i,half:r,edge:c,end:a,coping:l}=t,h=Math.min(l,t.apron),f=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function u(p,m,y,g){return f.map(([b,_])=>[p+y*(b===1?l:b),c+_,m+g*(b===1?h:b)])}function o(p,m){for(let g=1;g<p.length;g++)n(p[g-1],m[g-1],m[g],p[g],jh);let y=([g,,b])=>[g,c-.014,b];s(y(p[5]),y(m[5]),y(m[6]),4,.74),s(y(p[5]),y(m[6]),y(p[6]),4,.74)}for(let p of[-1,1]){let m=nt+p*r,y=u(m,dt+i,p,0),g=u(m,a-i,p,0);p>0?o(y,g):o(g,y)}if(o(u(nt+r-i,a,0,1),u(nt-r+i,a,0,1)),!i)return;let d=Math.max(3,Math.ceil(Math.sqrt(i)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let y=nt+p*r,g=m>0?a:dt,b=c-.047,_=([M,,T])=>[M,e,T],v=[0,0,0],x=[];for(let M=0;M<=d;M++){let S=(p===m?M:d-M)*Math.PI/(2*d),w=p*Math.cos(S),A=m*Math.sin(S),C=[y+i*(w-p),b,g+i*(A-m)],E=u(C[0],C[2],w,A);M&&(s([y,b,g],v,C,5.125,Ps),s([y,b-.014,g],[v[0],b-.014,v[2]],[C[0],b-.014,C[2]],4,.74),n(v,_(v),_(C),C,Es),o(x,E)),x=E,v=C}}}function Eg(s,t,e){let{block:n}=vn(e);if(s.riverEnabled||t.channel||t.indoor&&s.hallBack||s.region==="Power station")return;let i=t.half+t.deck;if(t.indoor||s.resortWeir<=t.edge){n(nt,(t.edge-8)/2,dt-.58,i*2,t.edge+8,1.16,Es,!0);return}let r=Math.min(2.95,t.half),c=s.resortWeir;n(nt,(c-8)/2,dt-1.26,r*2,c+8,2.44,Es,!0),n(nt,c-.002,dt-.67,r*2+.13,.111,1.63,Mn),n(nt,c-.139,dt+.068,r*2+.13,.12,.15,Zi),n(nt,c*.5-.205,dt-.005,r*2-.25,c-.03,.084,pl);for(let a of[-1,1]){let l=i-r;for(let h=0;h<3;h++){let f=nt+a*(r+(h+.5)*l/3),u=c*(1-h*.288);n(f,(u-8)/2,dt-1.12,l/3,u+8,2.23,Ps,!0),n(f,u+.057,dt-1.12,l/3+.13,.143,2.35,jh),n(f,u-.106,dt,l/3,.146,.047,Zi)}}}function Jh(s,t,e=!1){let n=ia(s),{half:i,length:r,end:c,rise:a,edge:l,deck:h,apron:f}=n,{face:u,block:o}=vn(t),d=dt+r*.5,p=-s.depth,m=p-.04,y=nt-i,g=nt+i,b=w=>[[y,p+a+w,c],[g,p+a+w,c],[g,p+w,dt],[y,p+w,dt]];u(...b(.036),Es);let[_,v,x,M]=b(0);t(_,v,x,4,.74),t(_,x,M,4,.74);let T=l-.053,S=i+h;Eg(s,n,t);for(let w of[-1,1]){let A=nt+w*i,C=A+w*h*.5;o(C,(T+m)*.5,d,h,T-m,r,Es,!0),o(C,T-.029,d,h-.012,.07,r-.003,Ps),n.grate>0&&o(A+w*(n.coping+n.grate*.5+.025),T,d,n.grate,.03,r,pl)}o(nt,(T+m)*.5,c+f*.5,S*2,T-m,f,Es,!0),o(nt,T-.026,c+f*.5,S*2-.013,.067,f-.003,Ps),Ag(t,n,p),s.resortSteps&&Tg(t,n,s.depth,Math.round(s.resortSteps)),s.resortRail&&wg(t,n,s.resortRail,e),n.seats&&Sg(t,n,e);for(let w of[-1,1])for(let A of _0(s,n,w).places){let C=p+a*(A+.37)/r+.036;ml(t,w,dt+A,i,l,e,C,!0)}return n}var Ee=100,Zn=101,Sn=102,jn=103,gl=104,Pg=105,Kh=106,ji=107,Cg=108,eo=109,$h=110,Rg=111,Qh=112,Ig=113;function Lg(s,t,e,n){let{block:i,face:r}=vn(t),{hallHeight:c,hallDeck:a,hallWidth:l,hallLength:h}=s,f=h*s.hallPassages,u=Math.min(s.hallBeam,e*.36),o=Math.min(e-u*1.5,h-u),d=a+Math.min(c-a-.48,3.35+s.hallArch*1.62),p=Math.min(s.hallArch*o*.51,d-a-1.9),m=s.hallBack&&!s.riverEnabled,y=Math.min(2.85,l-.1);if(m){i(nt,-1.32,dt-1.78,l*2,15.32,2.78,Ee,!0),i(nt,2.6,dt-.335,l*2-.04,7.12,.14,Cg),i(nt,6.356,dt-.93,y*2,.115,2.06,Sn),i(nt,6.216,dt+.001,y*2+.08,.179,.16,jn),i(nt,6.128,dt+.025,y*2-.04,.036,.127,Rg),i(nt,6.84,dt-2.22,l*2,1.17,.26,eo),i(nt,6.72,dt-2.06,y*2-.21,.056,.07,$h);let g=Math.min(c,7.26);i(nt,g+.19,dt-1.31,l*2,.38,2.82,Zn),i(nt,g+.02,dt+.04,l*2+.03,.064,.16,ji),s.hallCeiling===1&&i(nt,(c+g)/2,dt-.64,l*2,c-g,1.31,Ee);for(let b of[-1,1]){let _=nt+b*l,v=l-y;i(_-b*v*.5,6.49,dt-.87,v,.31,1.85,Ee),i(_-b*.12,2.9,dt-.19,.24,6.74,.38,ji),i(_-b*.12,2.9,dt+.02,.05,6.67,.056,Sn),v>.48&&i(_-b*v*.5,(g+6.4)*.5,dt-.96,v,g-6.4,1.82,Ee)}}for(let g of[-1,1]){let b=nt+g*l,_=b+g*u*.5,v=_+g*o*.5,x=e-o-u*.5,M=dt-f*.5,T=(c+a)*.5;i(b+g*e*.5,(a-9)/2,M,e,a+9,f,Ee,!0),i(v,c-.11,M,o+.04,.24,f,eo),i(b,(c-9)/2,M,u-.025,c+9,f,eo),i(_+g*(o+x*.5),T,M,x,c-a,f,eo),i(v,T,dt-f,o+.18,c-a,.25,jn);for(let S=0;S<s.hallPassages;S++){let w=dt-S*h+.018,A=w-.48,C=d-.002;if(i(v,(c+d)/2,(w+A)*.5,o+.02,c-d,.48,Ee),p>.01){let R=n?6:14;for(let P=0;P<R;P++){let I=Math.PI*P/R,L=Math.PI*(P+1)/R,F=v-o*.5*Math.cos(I),N=v-o*.5*Math.cos(L),k=C-p*(1-Math.sin(I)),O=C-p*(1-Math.sin(L)),U=d+.008;r([F,k,w],[N,O,w],[N,U,w],[F,U,w],Ee),r([F,k,A],[F,U,A],[N,U,A],[N,O,A],eo),r([F,k,A],[N,O,A],[N,O,w],[F,k,w],ji)}}let E=w-.36*h;i(v,d+.1,E,o+.064,.25,.28,jn),i(v,d-.06,E,o*.56,.08,.152,$h);for(let R of[-1,1])i(v+R*(o*.5-.038),a+.15,w-h*.5,.095,.29,h-.035,ji),n||i(v+R*(o*.5-.025),a+1.09,w-h*.5,.084,.046,h-.022,Sn)}}}function tu(s,t,e=!1){if(s.resortEnabled&&Jh(s,t,e),s.hallBypass||!s.hallBays)return;let{face:n,block:i}=vn(t),r=Math.round(s.hallBays),c=s.hallLength,a=s.hallHeight,l=s.hallDeck,h=s.hallWidth,f=s.hallBeam,u=Math.min((c-f)*.63*s.hallArch,a-l-.82),o=Math.round(s.hallAisles),d=2.5+o*c,p=dt+r*c,m=(dt+p)/2,y=h+d,g=r*c,b=c*.48,v=u*(1-Math.sqrt(1-Math.min(1,b/(c-f))**2))>.21,x=9;function M(w,A,C,E,R,P){i(w,(A-x)/2,C,E,A+x,R,P,!0)}if(M(nt,-s.depth+.014,m,y*2+.2,g+.2,Ee),s.hallPassages&&Lg(s,t,d,e),s.hallBack&&!s.hallPassages){if(!s.riverEnabled){M(nt,6.36,dt-1.22,y*2,2.37,Ee),i(nt,6.354,dt-.23,Math.min(h*2,8),.083,.65,Sn),i(nt,6.23,dt-.004,Math.min(h*2,8),.17,.085,jn),i(nt,a-.1,dt-1.5,y*2,.23,3,Zn),i(nt,(a+6.2)/2,dt-2.71,y*2,a-6.17,.32,jn);for(let w of[-1,1])i(nt+w*(h+d/2),6.46,dt-.93,d,.24,1.8,Zn),i(nt+w*(h+d/2),a-.28,dt-2.34,d,.032,.1,gl)}}else s.hallBack||(i(nt,6.63,dt-.2,2*h,.23,.57,Sn),i(nt,(a+6.69)/2,dt-.37,2*h,a-6.69,.15,Zn));i(nt,(a-x)/2,p+.75,y*2,a+x,.2,Zn);let T=s.hallCeiling*y,S=y-T;if(s.hallSlats&&S>.12){let w=Math.min(1.31,S*.39),A=a+w;if(i(nt,a+w*.5,dt,S*2+.51,w,.79,Ee),s.hallBack&&s.hallPassages&&!s.riverEnabled){let E=a-7.5;i(nt,a-E*.5,dt-.22,h*2,E,.61,Ee)}for(let E of[-1,1])i(nt+E*S,a+w*.5,m,.32,w,g+.45,Ee);let C=Math.min(s.hallSlats,Math.ceil(S/.45));for(let E=1;E<C;E++){let R=nt+S*(2*E/C-1);i(R,A-.123,m,.112,.23,g,Sn),i(R,A-.268,m,.155,.061,g,jn)}for(let E=0;E<=r;E++){let R=dt+E*c;i(nt,A-.26,R,S*2+.36,.56,.22,Zn),i(nt,A-.54,R,S*2+.28,.052,.31,ji)}}for(let w of[-1,1]){let A=nt+w*(h+d/2);M(A,l,m,d,g,Ee),i(nt+w*(h+.018),l-.046,m,.097,.105,g,ji),s.hallPassages&&(i(nt+w*(h+.14),l+.003,m,.083,.017,g-.06,jn),i(nt+w*(h+.32),l+.004,m,.18,.016,g-.08,s.hallSigns?Kh:ji)),i(nt+w*y,(a-x)/2,m,.26,a+x,g+.71,Ee),i(nt+w*(y-T/2),a+.17,m,T,.34,g+.48,Zn);for(let C=0;C<=o;C++){let E=nt+w*(h+.24+C*c);for(let R=0;R<=r;R++){let P=dt+R*c;if(M(E,a+.03,P,f,f,Ee),i(E,l+.13,P,f+.113,.27,f+.113,ji),i(E,a-.34,P,f+.21,.36,f+.18,Zn),R===r)continue;let I=P+c/2;if(i(E,a-.22,I,f,.44,c,Zn),u>0){let F=e?6:16,N=(c-f)/2,k=E-f/2,O=E+f/2,U=a-.431,X=U+.006;for(let W=0;W<F;W++){let J=Math.PI*W/F,$=Math.PI*(W+1)/F,st=I-N*Math.cos(J),Tt=I-N*Math.cos($),Xt=U-u*(1-Math.sin(J)),ae=U-u*(1-Math.sin($));n([k,Xt,st],[k,ae,Tt],[k,X,Tt],[k,X,st],Ee),n([O,Xt,st],[O,X,st],[O,X,Tt],[O,ae,Tt],Ee),n([k,Xt,st],[O,Xt,st],[O,ae,Tt],[k,ae,Tt],Ee)}}let L=E+w*(C===o?1.07:c*.5);if(Math.abs(L-nt)>y-T||C===0){let F=C===0?E-w*(f*.5+.065):L,N=a-(C===0?.68:.132);i(F,N,I,.36,.13,b+.12,jn);for(let k of[-1,1]){i(F+k*.077,N-.072,I,.069,.047,b,gl);let O=I+k*b*.37;C>0?i(F,a-.034,O,.21,.11,.074,Sn):v||i(F+w*.102,a-.508,O,.17,.285,.071,Sn)}}}}if(!s.resortEnabled)for(let C=0;C<s.hallRails;C++){if((C%2?1:-1)!==w)continue;let E=dt+c*(.53+Math.floor(C/2));if(E>p-.56)break;ml(t,w,E,h,l,e,-s.depth+.014)}}for(let w=0;w<=r;w++){let A=dt+w*c;if(T<y&&s.hallPassages)for(let C of[-1,1]){let E=Math.max(T,d+.1);i(nt+C*(y-E*.5),a-.15,A,E,.3,.27,Zn)}else i(nt,a-.15,A,y*2,.3,.27,Zn);if(w<s.hallSigns){let C=nt+(w%2?1:-1)*(h-1.12),E=a-1.24;i(C,E,A,1.29,.53,.137,jn),i(C,E,A,1.17,.434,.182,Pg);for(let R of[-.48,.48])i(C+R,E+.61,A,.025,.83,.025,Sn);if(s.hallPassages&&s.hallCeiling<1&&i(C,a-.16,A,2.92,.24,.19,Zn),!s.hallStairs&&w<r){let R=w%2?1:-1,P=nt+R*(h+1.09),I=A+c*.5,L=Math.min(2.47,c-f-.24);for(let F of[-1,1])i(P,l+.198,I+F*L*.34,.44,.39,.087,jn),i(P,l+.019,I+F*L*.34,.57,.055,.14,Sn),i(P+R*.207,l+.58,I+F*L*.34,.067,.51,.054,Sn);for(let F=0;F<3;F++)i(P+R*(F-1)*.165,l+.419,I,.153,.061,L,Qh);i(P+R*.193,l+.75,I,.076,.24,L,Qh)}}}for(let w=0;w<Math.min(r*2,s.hallStairs);w++){let A=w%2?1:-1,C=Math.floor(w/2),E=dt+(C+.16)*c,R=Math.min(c,d-.24),P=nt+A*(h+.24+R*.5),I=Math.min(2.24,R*.68,R-f),L=Math.min(s.hallStep,a-l-2.32),F=Math.ceil(L/.179),N=c*.72/F;for(let O=0;O<F;O++){let U=l+L*(O+1)/F,X=E+(F-O-.5)*N;i(P,(l+U)/2,X,I,U-l,N,Ee,!0),i(P,U-.016,X+N*.47,I,.033,.042,Kh)}let k=l+L;i(P,l+L*.5,E-.37,I,L,.74,Ee,!0),i(P,(a+l)*.5,E-.752,I+.14,a-l,.34,Ee),i(P,k+.97,E-.541,I*.66,1.94,.092,jn);for(let O of[-1,1]){i(P+O*I*.149,k+.93,E-.489,I*.292,1.85,.017,Ig);let U=P+O*(I*.5-.081),X=ri(t,5.125),W=[U,k+.85,E+N*.47],J=[U,l+.85+L/F,E+(F-.53)*N];_t(X,W,J,.037,Sn),_t(X,[U,W[1],E-.58],W,.037,Sn);for(let $ of F===2?[0,1]:[0,Math.floor(F*.5),F-1]){let st=E+($+.47)*N,Tt=k-L*$/F;_t(X,[U,Tt,st],[U,Tt+.85,st],.029,Sn)}}i(P,k+1.984,E-.52,I*.7,.098,.23,jn),i(P,k+1.987,E-.391,I*.62,.06,.047,gl)}}var mt=-.72,ke=Math.PI*2,Mt=[-1,1],wn=120,Ea=121,Kn=122,Bn=123,Ci=124,eu=125,Tn=126,no=127,it=140,se=141,wt=142,Wt=143,De=144,Ze=145,Ue=146,An=147,$e=148,yl=149,io=150,$n=151,Mr=152,Pa=153,Qe=154,ai=155,tn=156,nu=157,Ji=158,Fe=159,xl=160,ct=161,je=162,iu=163,Ca=164,su=165,bl=166,ru=167,ou=168,au=169,cu=170,rt=[0,0,1],Rt=[0,1,0],{sin:wa,cos:Ta,hypot:Aa}=Math;function D(s,t,e=1){return[s[0]+t[0]*e,s[1]+t[1]*e,s[2]+t[2]*e]}function fe(s,t,e){return D(s,D(t,s,-1),e)}function mi(s,t){return[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]]}function Jn(s){let t=Aa(...s)||1;return[s[0]/t,s[1]/t,s[2]/t]}function kt(s,t,e,n){return i=>{let r=1-i,c=r*r*r,a=3*r*r*i,l=3*r*i*i,h=i*i*i;return[c*s[0]+a*t[0]+l*e[0]+h*n[0],c*s[1]+a*t[1]+l*e[1]+h*n[1],c*s[2]+a*t[2]+l*e[2]+h*n[2]]}}function lu(s,t){let{block:e,face:n}=vn(s);function i(o,d,p,m,y=8,g=1,b=!0,_=rt){let v=t?Math.ceil(m*.58):m,x=t?Math.max(4,Math.ceil(y*.6)):y,M=A=>typeof d=="number"?d:d(A),T=[],S=[],w=_;for(let A=0;A<=v;A++){let C=A/v,E=o(C),R=Math.max(0,C-.001),P=Math.min(1,C+.001),I=D(o(P),o(R),-1),L=Jn(I),F=mi(w,L),N=Jn(Aa(...F)<.01?mi(Math.abs(L[2])>.94?Rt:rt,L):F);w=mi(L,N);let k=M(C),O=(M(P)-M(R))/Math.max(1e-6,Aa(...I)),U=[],X=[];for(let W=0;W<x;W++){let J=ke*W/x,$=Ta(J),st=wa(J);U.push(D(D(E,N,$*k),w,st*k*g)),X.push(Jn(D(D(D([0,0,0],N,$),w,st/g),L,-O)))}for(let W=0;W<x;W++){let J=(W+1)%x,$=U[W],st=U[J],Tt=T[W],Xt=T[J];!$||!st||(Tt&&Xt&&(s(Tt,Xt,st,5.125,p,S[W],S[J],X[J]),s(Tt,st,$,5.125,p,S[W],X[J],X[W])),b&&A===0&&s(E,st,$,5.125,p),b&&A===v&&s(E,$,st,5.125,p))}T=U,S=X}}function r(o,d,p,m,y=9){i(g=>fe(o,d,g),p,m,1,y)}function c(o,d,p,m,y=20){r(D(o,rt,-p/2),D(o,rt,p/2),d,m,y)}function a(o,d,p,m){i(y=>D(o,[Ta(ke*y)*d,wa(ke*y)*d,0]),p,m,44,8,1,!1)}function l(o,d,p,m,y,g=0){let b=Ta(g),_=wa(g),v=(E,R,P)=>D(o,[E*b-R*_,E*_+R*b,P]),x=m/2,M=.16*Math.min(d,p),T=t?0:Math.min(.08,M*.31,.32*m),S=(E,R=0)=>{let P=d/2-R,I=p/2-R;return[v(-P+M,-I,E),v(P-M,-I,E),v(P,-I+M,E),v(P,I-M,E),v(P-M,I,E),v(-P+M,I,E),v(-P,I-M,E),v(-P,-I+M,E)]},w=S(-x),A=S(x-T),C=T?S(x,T):A;for(let E of[0,1,2,3,4,5,6,7]){let R=[1,2,3,4,5,6,7,0][E];n(w[E],w[R],A[R],A[E],y),T&&n(A[E],A[R],C[R],C[E],y),E&&E<7&&(s(C[0],C[E],C[R],5.125,y),s(w[0],w[R],w[E],5.125,y))}}function h(o,d,p=1,m=An){let y=Math.max(1,Math.ceil(Aa(...D(d,o,-1))/1.25));for(let g=0;g<=y;g++){let b=fe(o,d,g/y);e(b[0],b[1]+p/2,b[2],.055,p,.055,m)}r(D(o,Rt,p),D(d,Rt,p),.036,m,6),t||r(D(o,Rt,p*.49),D(d,Rt,p*.49),.023,m,5)}function f(o,d,p,m,y,g=p){let b=Jn(mi(D(d,o,-1),rt));function _(M,T,S,w){return D(D(M,b,S*T*.5),rt,w*m*.5)}let v=[_(o,p,-1,-1),_(o,p,1,-1),_(o,p,1,1),_(o,p,-1,1)],x=[_(d,g,-1,-1),_(d,g,1,-1),_(d,g,1,1),_(d,g,-1,1)];for(let M of[0,1,2,3]){let T=[1,2,3,0][M];n(v[M],x[M],x[T],v[T],y)}n(v[0],v[1],v[2],v[3],y),n(x[3],x[2],x[1],x[0],y)}function u(o,d,p){r(D(o,Rt,-4),o,d,p,16);let m=y=>D(o,[d*.94*Ta(y*ke/10),-.034,d*.94*wa(y*ke/10)]);for(let y=0;y<10;y++)s(D(o,Rt,-.034),m(y+1),m(y),4,.74)}return{tube:i,rod:r,disc:c,torus:a,beam:f,block:e,face:n,panel:l,railing:h,foot:u,preview:t}}var{sin:so,cos:Ra}=Math;function uu({disc:s,torus:t,panel:e,beam:n,preview:i},r,c){let a=r.machineIris,l=Math.round(r.machineArmor),h=ke/Math.max(l,8);s(D(c,rt,-.13*a),1.11*a,.19*a,ct,56);for(let f of[1.13,.82,.57])t(D(c,rt,.12*a),f*a,.046*a,f>.9?wt:it);t(D(c,rt,.24*a),.486*a,.019*a,Ze);for(let f=0;f<l;f++){let u=Math.PI/2+(f-(l-1)*.5)*h,o=f%3===0?.039:0,d=(y,g,b)=>D(c,[y*Ra(u)-g*so(u),y*so(u)+g*Ra(u),b+o],a),p=h*.84*a,m=f%4===1?Qe:f%2?je:ct;if(e(d(.995,0,.106),.47*a,p,.36*a,m,u-.105),e(d(1.069,-.012,.293),.263*a,.79*p,.058*a,it,u),e(d(1.09,-.01,.339),.184*a,.68*p,.061*a,m,u),e(d(.765,0,.173),.3*a,.6*p,.244*a,ct,u-.27),n(d(.94,.015,.342),d(.655,.083,.344),.064*a,.046*a,wt,.047*a),s(d(.864,0,.367),.067*a,.047*a,it,10),s(d(.864,0,.395),.039*a,.023*a,f%3?wt:Ze,8),f%2===0)e(d(1.26,-.004,.068),.21*a,.45*p,.31*a,ct,u),e(d(1.29,-.004,.237),.067*a,.32*p,.037*a,f%4?ct:Ue,u),e(d(1.07,.009,.375),.084*a,.61*p,.017*a,De,u);else for(let y of[-1,0,1])e(d(1.093,y*h*.118,.375),.119*a,.019*a,.022*a,y?Wt:Ze,u);if(!i)for(let y of Mt)s(d(.984,y*h*.31,.302),.018*a,.048*a,wt,6)}}function hu({rod:s,block:t},e,n){s(e,D(e,Rt,n),.052,it,6),s(e,D(e,Rt,n*.57),.096,ct,7),t(e[0],e[1]+n,e[2],.12,.22,.12,Ue)}function _l({block:s,beam:t,railing:e},n,i,r,c){s(n,i,r,c,.18,1.32,$n),s(n,i-.13,r+.63,c,.16,.13,ct);for(let a of Mt){let l=n+a*(c/2-.53);t([l,i-.83,r-.55],[l-.37*a,i-.1,r+.37],.16,.27,it),s(l,i-.18,r+.68,1.05,.13,.14,De)}e([n-c/2,i+.08,r+.61],[n+c/2,i+.08,r+.61],.89,An)}function fu(s,t){let{block:e,panel:n,beam:i,rod:r,disc:c,tube:a,preview:l}=s,h=t.machinePylons;for(let f of Mt){let u=h*(f===1?.87:1),o=mt+f*(t.machineWidth+2.48),d=(y,g,b)=>[o+f*y,g,b];e(o,u*.5-1.8,-4.51,4.25,u+3.6,5.42,ai,!0),e(o+f*2.1,u*.45-1.6,-6.9,2.74,u*.9+3.2,4.82,ct,!0),n(d(.3,u*.51,-1.87),3.58,u*.95,.53,it);let p=Math.max(1,Math.round(u/3.3)),m=u/p;for(let y=0;y<p;y++){let g=(y+.5)*m;n(d(.14,g,-1.34),3.48,m*.86,.62,y%2?ct:je),n(d(.64,g,-.99),1.94,m*.59,.22,$e);for(let b=0;b<4;b++)e(o+f*(.03+b*.36),g,-.863,.16,m*.48,.12,it);if(n(d(-1.16,g,-1.02),.72,m*.74,.31,y%2?Qe:ct),n(d(-1.16,g+.21*m,-.84),.34,.13*m,.09,y%2?Ue:Ze),!l)for(let b of Mt)c(d(1.49,g+b*m*.33,-.995),.076,.09,it,6)}for(let y of Mt){let g=d(y*2.39,-.56,-.89),b=d(y*1.41,u*.49,-1.11);i(g,b,.98,1.22,ct,.66),i(D(g,rt,.68),D(b,rt,.68),.58,.27,Qe,.41),i(D(g,rt,.86),D(b,rt,.86),.29,.17,it,.17);let _=o+f*(2.32+.32*y);r([_,-1,-.78],[_,u*.81,-.78],.121,tn,8);for(let v=0;v<p;v++){let x=(v+.21)*m*.83;r([_,x,-.78],[_,x+.123,-.78],.169,ct,8)}}n(d(0,u-.3,-3.49),4.81,1.17,4.43,ct),n(d(0,u-.13,-1.09),3.76,.61,.44,Ji),e(o,u+.23,-.86,4.88,.11,.49,wt),u>5&&_l(s,o,u*.43,-.23,4.74),u>10&&_l(s,o,u-.73,-.46,4.94);for(let y=0;y<3;y++){hu(s,d(1.51-y*1.15,u,-2.93),1.41+(y===0?2.19:.41*y));let g=d(1.01+y*.29,u*.83,-.72);a(kt(g,D(g,[0,-2.3,.17]),d(5.23,u*.37,.11*y),d(7.9,u*.76,-6)),.045+.016*y,Wt,13,6)}e(o+f*6.54,u*.54-1.8,-9.62,4.23,u*1.08+3.6,5.61,ct);for(let y=0;y<4;y++){let g=-10.2-y*.46,b=4.8+1.05*y,_=u*(1.02+.26*so(.73+3*y+f));e(o+f*b,_*.5-1.6,g,1.76,_+3.2,4.7,ai),e(o+f*b,_-.51,g+2.37,1.42,.29,.14,Ji),y%2&&hu(s,d(b,_,g),1.93)}if(t.machineIris>0){let y=t.machineIris;for(let g of Mt){let b=[mt+f*.86*y,6.5+(.63+.28*g)*y,-3.4+.2*y],_=d(-1.87,u*(.56+g*.21),-2.28);r(b,_,.218,it),r(D(b,rt,.36),D(_,rt,.36),.081,wt)}}}}function Dg({disc:s,torus:t,rod:e,tube:n,block:i},r,c,a){let l=(h,f,u)=>D(r,[c*h,f,u],a);n(kt(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*a,tn,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*a,tn,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*a,ct,10);i(...l(0,0,.19),.55*a,.43*a,.51*a,it),s(l(0,0,.47),.25*a,.24*a,wt,12),s(l(0,0,.64),.083*a,.37*a,ct,8),t(l(0,0,.83),.41*a,.053*a,io);for(let h=0;h<5;h++){let f=ke*h/5;e(l(0,0,.83),l(.4*so(f),.4*Ra(f),.83),.032*a,io,6)}}function du(s,t){let{block:e,rod:n,beam:i,tube:r,panel:c,disc:a,railing:l}=s,h=Math.round(t.machineLab),f=Math.max(5.6,t.machineWidth+1.39),u=6.43+h*3.36;e(mt,u/2-1.72,-6.86,2*f+3.8,u+3.44,1.55,ai,!0);for(let o=0;o<h;o++){let d=6.41+3.36*o,p=mt+(o%2?1.89:-1.89);e(mt,d+2.86,-5.17,2*f+1,.48,1.88,ct),e(p,d+1.69,-5.69,6.8,1.99,.81,it);for(let m=0;m<9;m++){let y=p+(m-4)*.73;e(y,d+1.89,-5.21,.64,1.17,.15,m===2+o?Wt:Ji),e(y,d+1.12,-5.24,.64,.33,.14,$e)}_l(s,mt,d+.12,-4.42,f*2+.4);for(let m of Mt){let y=mt+m*(f-.17);e(y,d+2.47,1.44,.56,1.51,14.76,ct);for(let g of[-3,1.21,5.42])i([y,d+.89,g],[y-1.47*m,d+2.66,g],.23,.23,ct),e(y-m*1.27,d+2.16,g,1.59,.21,.38,Wt),e(y-m*1.27,d+2.01,g,1.43,.087,.19,nu)}}for(let o of Mt){let d=mt+o*f,p=(g,b,_)=>[d+g*o,b,_];e(d+o*1.08,u*.5-1.75,1.24,1.81,u+3.5,15.29,ai,!0);for(let g=0;g<4;g++){let b=-3.86+g*3.88;e(d,u*.5,b,.68,u,1.1,ct),e(d-o*.2,1.12,b,.44,2.26,1.29,Fe),o===1&&e(mt,u-.08,b,f*2,.52,.46,it),Dg(s,p(-.59,3.29-g*.17,b+.9),o,1.24-g*.063);for(let _=0;_<3;_++){let v=5.54+.42*_,x=p(-.42,v,b),M=p(-.42,v,b+3.88);n(x,M,_===2?.132:.183,_===1?Fe:ct,9),n(x,D(x,rt,.15),.221,wt)}}e(d-.49*o,1.74,1.27,1.39,.18,14.45,$n),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,tn);let m=mt+o*2.42,y=[m,5.27,-2.72];r(kt([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,ct,16,12);for(let g=0;g<3;g++){let b=m+o*(1.21+g*.56),_=6.63+g*.21;r(kt([b,3.47,-3.01],[b,7.62,-3.01],[b,_,-3.14],[b,_,-6.54]),.13,g===1?tn:it,11,8)}c(D(y,Rt,.18),1.02,.71,.2,it),e(mt+o*2.64,5.59,-2.62,.43,.098,.11,Ue),a(D(y,rt,.13),.107,.08,wt,8),e(mt+o*1.66,3.16,-2.982,.14,6.17,.15,De),e(d-o*.33,6.78,1.72,.56,.49,13.04,it)}}function pu({rod:s,tube:t,block:e,preview:n},i){let r=Math.round(i.machineCables),c=Math.max(4.75,i.machineWidth+.93),a=Math.max(7.92,i.machinePylons*.91,6.23+Math.round(i.machineLab)*2.84);for(let l=0;l<r;l++){let h=-2.85+l*1.48,f=a+.61*so(l*4.77),u=.83+1.69*(.5+.5*Ra(l*13.79));for(let o of Mt){let d=mt+o*c;s([d,-2,h],[d,f+.29,h],.157,ct,8),e(d,f,h,.73,.51,.46,it),e(d,f+.28,h,.43,.11,.28,Ue),l&&s([d,f-.23,h],[d,f-1.1,h-1.48],.093,ct,7)}for(let o=0;o<(n?2:4);o++){let d=[mt-c,f,h+.087*o],p=[mt+c,f-.13,h+.087*o],m=u*(1+o*.16),y=kt(d,D(d,[.29*c,-m,.57]),D(p,[-.44*c,-m+.22*o,.57]),p);if(t(y,o===0?.094:.049,o===3?tn:Wt,20,6),o===0)for(let g of[.14,.89])s(y(g-.008),y(g+.008),.138,wt,7)}}}function Fg({block:s,beam:t,foot:e,railing:n,rod:i,torus:r,panel:c},a,l,h){let f=1.18*h;for(let u of Mt){let o=a+u*.77*f;e([o,.23,l],.24*h,it),s(o,.33,l,.21*h,.16,1.43*h,tn),s(o,.5,l+.52*h,.26*h,.09,.17*h,ct),i([o-.17*h,.59,l+.52*h],[o+.17*h,.59,l+.52*h],.05,wt,7),s(a+u*.59*f,.24,l+.71*h,.53*f,.19,.06,De);let d=[o,.19,l+.81*h];r(d,.16*h,.067*h,Wt),i([o,.38,l+.68*h],D(d,Rt,.14*h),.034,it)}s(a,.36,l,2*f,.24,1.41*h,$n),s(a,.17,l,1.81*f,.15,1.32*h,it),s(a-f-1.23,.36,l,2.46,.24,1.41*h,$n),t([a-.69*f,.01,l],[a-f-1.4,.24,l],.13,.47,ct),n([a-f-2.43,.46,l+.63*h],[a-f-.08,.46,l+.63*h],.89,ct),n([a-f-2.43,.46,l-.63*h],[a-.35*f,.46,l-.63*h],.89,Fe),c([a-f-1.25,.86,l+.66*h],.74,.42,.07,it),s(a-f-1.25,.96,l+.71*h,.48,.06,.08,Ze)}function mu(s,t){let{block:e,beam:n,disc:i,rod:r,tube:c,panel:a,torus:l,preview:h}=s,{x:f,z:u,reach:o,elbow:d}=d0(t);Fg(s,f,u,Math.max(.63,o));let p=(M,T,S)=>[f+o*M,.48+o*T,u+o*S],m=(M,T,S,w)=>{i(M,T*o,S*o,it,14),i(D(M,rt,(S/2+.012)*o),T*.79*o,.045*o,w,12),i(D(M,rt,(S/2+.053)*o),T*.36*o,.059*o,wt,6)};for(let M of Mt){let T=p(.36*M-.047,.23,.17*M),S=p(.36*M+.121,.807,.23*M),w=p(.186*M,1.37,.043*M),A=D(T,[.067,-.139,.05],o);e(...A,.47*o,.18*o,.54*o,Wt),a(D(A,Rt,.088*o),.47*o,.17*o,.54*o,ct),a(D(A,[.16,.046,.13],o),.22*o,.146*o,.36*o,De);for(let E of Mt)r(D(T,rt,.114*o*E),D(S,rt,.114*o*E),.049*o,wt,7),r(D(T,rt,.114*o*E),D(fe(T,S,.63),rt,.114*o*E),.078*o,it,7);n(D(T,rt,.161*o),D(S,rt,.161*o),.133*o,.11*o,je,.24*o),n(w,S,.282*o,.269*o,it,.185*o),n(D(w,rt,.141*o),D(fe(w,S,.68),rt,.141*o),.264*o,.11*o,M>0?je:se,.192*o),n(D(fe(w,S,.27),rt,.21*o),D(fe(w,S,.43),rt,.21*o),.241*o,.022*o,Fe),m(T,.117,.38,se),m(S,.162,.37,M>0?se:je),m(w,.141,.33,ct);let C=kt(w,D(w,[-.42,.03,-.09],o),D(S,[-.29,-.1,-.12],o),S);c(C,.036*o,Wt,8,6)}a(p(0,1.391,0),.571*o,.293*o,.44*o,ct),a(p(.023,1.42,.229),.431*o,.17*o,.043*o,De),r(p(0,1.48,0),p(.06,2.06,0),.156*o,wt);for(let M of Mt){let T=p(.168*M,1.5,0),S=p(.27*M+.072,2.07,.044);r(T,S,.079*o,it),r(fe(T,S,.21),fe(T,S,.79),.093*o,tn),c(kt(p(.19*M,1.57,-.075),p(.44*M,1.73,-.24),p(.52*M,1.87,-.24),S),.042*o,Wt,8)}a(p(-.159,2.12,-.288),.87*o,.92*o,.38*o,ct),a(p(-.508,2.12,-.271),.27*o,.76*o,.41*o,Fe),r(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*o,it,6),r(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*o,Ue,6),c(kt(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*o,Wt,13),a(p(.028,2.18,0),.81*o,.657*o,.57*o,ct,-.092),a(p(.072,2.22,.258),.702*o,.463*o,.19*o,je,-.092),a(p(.014,2.26,.369),.436*o,.174*o,.079*o,$e,-.092),a(p(.232,2.094,.387),.272*o,.093*o,.048*o,Fe,-.092);for(let M=0;M<3;M++)e(...p(-.213+M*.074,2.11,.39),.043*o,.09*o,.026*o,M===2?Ue:xl);r(p(.116,2.38,0),p(.174,2.87,.086),.141*o,Wt),r(p(.139,2.512,0),p(.175,2.64,.064),.187*o,wt),a(p(.185,2.831,.078),.706*o,.491*o,.532*o,se,-.09),a(p(.216,2.841,.319),.626*o,.341*o,.166*o,it,-.09),a(p(.2,3.073,.113),.763*o,.132*o,.592*o,je,-.09);for(let[M,T,S,w]of[[.21,2.86,.132,Ze],[-.004,2.862,.061,xl],[.42,2.837,.062,Ue]])i(p(M,T,.403),S*o,.067*o,Pa,14),i(p(M,T,.443),S*.75*o,.027*o,w,14),h||l(p(M,T,.436),S*.85*o,S*.088*o,wt);for(let M of Mt)r(p(.21+M*.32,2.61,.431),p(.21+M*.32,2.98,.427),.021*o,it,6);r(p(-.11,2.61,.431),p(.53,2.61,.431),.028*o,wt,6);let y=p(-.468,2.31,-.026),g=p(-.84,1.746,.059),b=p(-.692,1.254,.084);n(y,g,.241*o,.22*o,it),n(g,b,.199*o,.26*o,se,.16*o),r(D(g,rt,.14*o),D(b,rt,.14*o),.043*o,wt),a(D(y,rt,.087*o),.412*o,.37*o,.33*o,se,-.36),m(y,.152,.57,je),m(g,.13,.32,ct),m(b,.124,.29,je),l(p(-.72,.911,.077),.236*o,.062*o,tn);for(let M of Mt)n(b,p(-.69+M*.087,1.104,.087),.071*o,.155*o,it),n(p(-.69+M*.087,1.104,.087),p(-.7+M*.04,1.053,.087),.071*o,.155*o,ct);let _=p(.524,2.35,.152),v=p(1.353,1.78,.29),x=p(1.53,1.61,.29);n(_,d,.212*o,.274*o,it),r(D(_,rt,.133*o),D(d,rt,.133*o),.054*o,tn),a(_,.403*o,.317*o,.376*o,Qe,-.12),m(_,.146,.42,se),n(d,v,.241*o,.234*o,Ca,.154*o),n(D(d,rt,.111*o),D(fe(d,v,.74),rt,.111*o),.217*o,.135*o,su,.169*o),n(D(fe(d,v,.31),rt,.194*o),D(fe(d,v,.57),rt,.194*o),.152*o,.041*o,ru),c(kt(d,D(d,[.09,.31,0],o),D(v,[-.12,.31,0],o),v),.031*o,au,8,6),m(d,.157,.432,je),i(v,.139*o,.26*o,Ca,12),i(D(v,rt,.144*o),.075*o,.059*o,ou,9),r(v,x,.082*o,bl,8);for(let M of Mt){let T=D(x,[M*.176,-.171,0],o);n(x,T,.108*o,.143*o,Ca,.091*o),n(T,D(x,[M*.074,-.332,0],o),.082*o,.123*o,bl,.031*o)}}function vl(s,t,e){let{block:n,foot:i,beam:r,panel:c,rod:a,tube:l,preview:h}=s,{y:f,z:u}=p0(t),o=mt+e*Or(t),d=(m,y,g)=>[o+m*e,f+y,u+g];i(d(.15,-.23,-.19),.439,ct);for(let m=0;m<3;m++){let y=-.31-m*.27;a(d(.15,y-.059,-.19),d(.15,y+.059,-.19),.464,m===1?se:it,14)}for(let m of Mt)r(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,wt);n(...d(.21,-.221,-.17),1.62,.197,.98,it),n(...d(.21,-.217,.34),1.46,.132,.034,De),c(d(.21,-.091,-.21),1.38,.123,.81,Qe),n(...d(.29,-.023,.013),.56,.048,.063,Ue);for(let m of Mt){let y=d(.24+m*.54,.003,-.19);a(D(y,Rt,-.17),D(y,Rt,.087),.057,ct,7),n(...y,.26,.111,.16,tn)}if(t.machineArms<.5)r(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,ct),r(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,ct);else{let m=d(t.machineWidth-Or(t),1.52-f,.12);l(kt(m,D(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,Wt,13,7)}c(d(.034,.796,-.14),.288,.386,.387,ct),l(kt(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,Wt,9,6),a(d(.061,.683,-.114),d(.026,.27,-.045),.119,tn),a(d(.027,.31,-.052),d(0,.078,0),.076,wt),a(d(0,.089,0),d(0,-.009,0),.078,iu,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let y=.033+.019*Math.sin(ke*.29*m);a(d(0,-y,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),cu+m/256,5)}}function gu(s,t){let{block:e,beam:n,rod:i,disc:r,torus:c,face:a,railing:l,panel:h,tube:f,preview:u}=s,o=t.machineHull,d=o+.07,p=mt+t.machineWidth+4.11,m=t.machineZ+6.37,y=E=>[p+3.12*(1-E),0,m-15.86*(1-E)],g=(E,R,P)=>D(y(E),[.981*P,R,.193*P]),b=E=>3.07*Math.sqrt(Math.max(0,1-E**5))+.021,_=(E,R,P,I=0)=>{let L=Math.max(.014,b(R)-I)*(.78+.22*P);return g(R,o*P,E*L)},v=16,x=6,M=t.machineBreach;for(let E of[.16,.32,.48,.64,.8,.91])s.foot(g(E,Math.min(.16,.34*o),0),.76*b(E),it);for(let E=0;E<v;E++){let R=E/v,P=(E+1)/v;a(_(-1,R,1),_(-1,P,1),_(1,P,1),_(1,R,1),$n);for(let I of Mt){let L=(W,J,$=0)=>_(I,W,J,$),F=L(R,1),N=L(P,1),k=L(R,0),O=L(P,0),U=(W,J,$,st,Tt)=>{I<0?a(W,J,$,st,Tt):a(st,$,J,W,Tt)};U(D(k,Rt,-3),D(O,Rt,-3),O,k,Fe),U(L(R,0,.54),L(P,0,.54),L(P,1,.54),L(R,1,.54),it),E>0&&E<v-1&&(i(L(R,.04,.15),L(R,1,.15),.107,Fe,7),i(L(R,.17,.13),L(P,.17,.13),.076,tn,6));let X=.729+.027*Math.sin(E);for(let W=0;W<x;W++){let J=W/x,$=(W+1)/x,st=Math.hypot(((R+P)*.5-X)*3.3,((J+$)*.5-.57)*1.37),Tt=I<0?M*(.71+.15*Math.sin(E*2.61+W*7.43))-st:-1;if(Tt>.071)continue;let Xt=Tt>0?-.43:0,ae=W===0?Fe:W===x-1?je:E%7===4&&W===1?Qe:ct;U(L(R,J),L(P,J,Xt),L(P,$),L(R,$),ae)}if(i(F,N,.103,it,7),I>0||R<.46||R>.79||M<.43?l(F,N,.81,ct):i(F,D(F,[-M*.66,.64,M*.31]),.042,Fe,6),E===v-1){i(N,O,.094,Fe,8);for(let W=1;W<11;W++){let J=W*.061;i(L(.979,J,-.032),L(W%2?.994:.987,J,-.065),.036,je,6)}}}}let T=_(-1,.947,.76,-.11);r(T,.416,.25,Fe,16),r(D(T,rt,.13),.31,.061,Wt,16),c(D(T,rt,.17),.35,.054,ct);let S=kt(D(T,rt,.21),D(T,[.24,-1.17,.54]),g(1.02,.17,-1.33),g(1.06,-.78,-1.22));if(f(S,.068,it,19,7),!u)for(let E=0;E<18;E+=2)i(S(E/18),S((E+1)/18),.09,tn,6);let w=g(.27,d,0),A=(E,R,P)=>D(w,[E,R,P]);e(...A(0,1.01,0),4.13,2.02,3.97,je),e(...A(0,2.11,0),4.37,.19,4.21,ct),h(A(-.17,2.98,.32),4.61,1.61,3.47,je);for(let E=0;E<6;E++)e(...A(-2+E*.72,3.08,2.082),.605,.81,.143,Ji),e(...A(-2+E*.72,1.06,2.007),.603,.73,.12,$e);e(...A(-.19,3.24,2.17),4.33,.06,.061,ct);for(let E of Mt){let R=g(.84,d,E*1.09);i(R,D(R,Rt,.57),.084,ct,8),i(D(R,[0,.56,-.2]),D(R,[0,.56,.2]),.071,wt,7)}for(let E=0;E<4;E++)e(...A(-2.481,3.08,-.86+E*.79),.18,.81,.63,Ji);e(...A(-.12,3.86,.31),4.99,.21,3.81,ct),l(A(-2.29,4,2),A(2.13,4,2),.83);for(let E of Mt){let R=g(.56,d,1.79*E);i(R,D(R,Rt,1.03),.284,Fe,10),i(D(R,Rt,.94),D(R,Rt,1.16),.328,ct,10),e(...g(.76,d+.26,E*.81),.33,.52,.46,it);let P=A(1.21*E,4.17,0),I=A(.21,7.87,.53);i(P,I,.032,Wt,6)}i(A(.21,3.81,.53),A(.21,8.41,.53),.093,ct),e(...A(.21,7.14,.53),2.43,.106,.16,Fe),e(...A(.21,8.52,.53),.18,.25,.18,Ue);let C=g(.68,d,0);i(C,D(C,Rt,3.67),.117,it),i(D(C,Rt,3.49),D(C,Rt,3.76),.156,Ze);for(let E of Mt){let R=g(.41,d+3.91,E*1.67);f(kt(R,D(R,Rt,-1.62),D(C,Rt,1.49),D(C,Rt,3.41)),.033,Wt,10,6)}n(g(.59,d,1.47),g(.64,d+2.93,.84),.31,.41,Qe),n(g(.64,d+2.93,.84),g(.81,d+1.36,1.63),.264,.43,Fe)}function Ng(s,t,e,n){let{block:i,beam:r,rod:c,panel:a,railing:l,tube:h,disc:f}=s,u=(b,_,v=0)=>D(t,[b*e,_,v]);i(...u(0,-1.86),7.31,5.39,5.47,ai);for(let b of Mt){let _=u(b*2.8,.73),v=u(b*1.41,n*.59);r(_,v,1.48,1.86,ct,.91),r(D(_,rt,1.06),D(v,rt,1.06),.33,.31,Fe),c(u(b*2.91,.73,-1.81),v,.31,ct,7)}let o=n*.59;i(...u(0,o),5.73,.77,4.21,ct),i(...u(0,o-.28,2.17),5.61,.36,.19,De),l(u(-2.76,o+.36,2.01),u(2.76,o+.36,2.01),.93,ct),c(u(0,o+.24),u(0,o+1.43),1.69,it,12),a(u(-1.09,o+2.43),4.51,2.46,3.62,Qe),i(...u(-3.26,o+1.76),2.22,1.68,3.95,ai),i(...u(1.31,o+1.59,1.63),1.68,2.23,2.05,je),i(...u(1.31,o+1.79,2.69),1.44,1.43,.12,Ji);let d=u(.63,o+2.83,1.46),p=u(8.81,n+3.27,1.46),m=u(-1.01,n+.43);for(let b of Mt)r(u(-.93+b*1.81,o+2.81),m,.32,.37,ct);for(let b of[-.65,.65])c(D(m,[0,0,b]),D(p,[0,0,b]),.058,Wt,6);c(m,u(-3.36,o+1.46),.084,Wt,6);let y=(b,_)=>D(fe(d,p,b),[e*_*(.86-.34*b),0,0]);for(let b of Mt)r(y(0,b),y(1,b),.23,.49,Fe,.17);for(let b=0;b<11;b++){let _=b%2?1:-1;r(y(b/11,_),y((b+1)/11,-_),.107,.18,ct)}f(d,.91,1.11,ct,12),f(p,.48,.74,it,10),i(...D(m,Rt,.19),.26,.47,.27,Ue);let g=D(p,Rt,-n*.42);for(let b of Mt)c(D(p,[b*.22,0,0]),D(g,[b*.22,0,0]),.043,Wt,6);a(g,.77,.86,.59,De),h(kt(D(g,Rt,-.35),D(g,Rt,-1.62),D(g,[.82,-1.38,0]),D(g,[.52,-.79,0])),.091,it,8,7)}function yu(s,t){let e=Math.round(t.machineCranes);for(let n=0;n<e;n++){let i=n%2?1:-1,r=Math.floor(n/2),c=mt+i*(t.machineWidth+5.63+r*7.71),a=-14.42-r*4.42-n%2*6.37,l=11.93+1.91*Math.cos(7.21*n);Ng(s,[c,0,a],-i,l),s.block(c,-1.66,a-1.21,12.63,4.75,6.71,ai)}}var{sin:ee,cos:Cs,hypot:kg}=Math;function Ug({tube:s,foot:t,disc:e,preview:n},i){let r=i.machineWidth,c=i.machineHeight,a=Math.round(i.machineRibs),l=i.machineRibStep,h=Math.round(i.machineJoints);for(let f=0;f<a;f++){let u=i.machineZ+f*l;for(let d of Mt){let p=g=>{let b=ee(g*Math.PI),_=r*(1-g*g*g-.165*b+.18*b*b*b);return[mt+d*_,c*g+.41*b,u-.69*b-.28*ee(g*ke)]},m=p(0);t(D(m,Rt,.29),.69,Kn),s(p,g=>.26+.29*(1-g)**6+.13*g**4,Ea,30,12,1.12);for(let g=0;g<h;g++){let b=(g+.5)/h,_=p(b),v=ee(Math.PI*b),x=.36+.33*(1-b)**7+.21*b**6,M=S=>p(b+(S-.5)*.87/h);s(M,S=>x*(.94+.15*ee(S*Math.PI)-.17*S),wn,4,10,1.08);let T=D(_,rt,x*.97);if(i.machineNerves>=.5&&(g+f)%3)for(let S of Mt){let w=kt(D(M(.09),rt,.69*x),D(T,[.79*S,.38,.29],x),D(T,[.44*S,.67,.72],x),D(M(1),[.17*S,.04,1.21],x));s(w,A=>x*(.041+.234*ee(Math.PI*A)),S<0?Tn:Bn,6,6,.71)}else e(T,x*.39,x*.42,Kn,10),(!n||g%2===0)&&e(D(T,rt,x*.231),x*.19,x*.075,g%4===0?Ci:Bn,8);if(i.machineSweep>0){let S=i.machineNerves>=.5?1+.21*ee(b*ke+f*1.19):1,w=(.52+.77*v)*i.machineSweep*S,A=kt(_,D(_,[d*.74,.17,.31],w),D(_,[d*.97,.71,.38],w),D(_,[d*.83,1.17,.14],w));s(A,C=>.011+x*.57*(1-C)**1.35,Bn,5,6,.72)}}for(let g of Mt)s(_=>D(p(_),[g*.26*d,.04*_,.37+.24*(1-_)**4+.15*_**7]),.066,g>0?Tn:Bn,25,6);for(let g=0;g<Math.round(i.machineNerves);g++){let b=.22+.138*g,_=x=>D(p(x),[-d*(.439+.043*g-.17*(1-x)**14),-.11*x,.22+.073*g+.063*ee(14*x+g)]);s(x=>_(b*x),.021+g*.003,no,16,6);let v=_(b);if(e(v,.104,.11,Kn,9),e(D(v,rt,.061),.061,.043,Ci,8),f+1<a){let x=D(v,rt,l),M=kt(v,D(v,[-d*.28,-.41,.34*l]),D(x,[-d*.17,-.84,-.33*l]),x);s(M,.038,g%2?no:Tn,13,6)}}if(i.machineNerves>=.5){for(let b=0;b<4;b++){let _=.625+b*.072,v=p(_),x=kt(v,D(v,[-.37*d,.74,.49]),[mt+d*(.41+b*.16),c-.16,u-.61+b*.17],[mt+d*(.37+.15*b),c-.91-.13*b,u+.41]);s(x,M=>.024+.152*(1-M)+.049*ee(M*Math.PI),b%2?Tn:Bn,12,8,.87),!n&&b===1&&s(M=>D(x(M),rt,.12*(1-M)+.034),.024,no,12,6)}let g=p(.05);s(kt(g,D(g,[d*.19,.47,.81]),D(g,[-d*.71,.97,.72]),D(g,[-d*.72,1.41,.19])),b=>.019+.174*(1-b),Bn,9,8)}let y=D(m,[-.46*d,1.16,.42]);if(e(y,.144,.19,Tn,14),e(D(y,rt,.097),.102,.023,Ci,12),f+1<a)for(let g=0;g<4;g++){let b=.52+.13*g,_=p(b),v=D(_,[0,0,l]),x=kt(_,D(_,[-.52*d,-.53,.93]),D(v,[-.45*d,-.96,-1.1]),v);s(x,M=>.074+.13*(1-ee(Math.PI*M)),g%2?wn:Tn,9)}}let o=[mt,c-.23,u];if(i.machineNerves>=.5)for(let d of Mt){let p=kt(D(o,[d*.23,.05,.22]),D(o,[d*1.46,.25,.34]),D(o,[d*1.13,-.71,1.21]),D(o,[d*.22,-1.03,.87]));s(p,m=>.03+.19*(1-m)+.071*ee(m*Math.PI),Bn,11,8,.76),s(m=>D(p(m),rt,.161-.12*m),.038,no,11,6)}s(d=>D(o,[0,-.67*Cs(d*Math.PI),.74*ee(d*Math.PI)]),d=>.02+.65*ee(d*Math.PI),Kn,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=D(o,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?Ci:Tn,12)}}a>1&&s(f=>[mt,c+.07,i.machineZ+l*(a-1)*f],.35,wn,1,14,1,!0,Rt)}function Bg({tube:s,foot:t,disc:e,torus:n,rod:i,beam:r,preview:c},a,l){let h=l%2?1:-1,f=Math.floor(l/2),u=a.machineZ+3.08*f,o=a.machineScale*(1-.13*f),d=[mt+a.machineWidth*h,0,u],p=(g,b,_)=>D(d,[h*g,b,_],o);t(D(d,Rt,.37),.74*o,Kn);let m=kt(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));s(m,g=>o*(.46-.2*ee(Math.PI*g)+.19*g**4),Kn,22,18,1,!1,[1,0,0]);for(let g=0;g<12;g++){let b=(g+.5)/12;s(_=>m(b+(_-.5)*.047),_=>o*(.52-.19*ee(Math.PI*b)+.19*b**4+.031*ee(_*Math.PI)),g%3===2?Tn:wn,2,12,1,!1,[1,0,0])}let y=p(-.61,3.29,.64);if(e(y,.49*o,.09*o,Ea),e(D(y,rt,.051*o),.23*o,.047*o,Ci),e(D(y,rt,.085*o),.17*o,.048*o,Kn),n(p(-.61,3.29,.81),.66*o,.069*o,Bn),a.machineLab>=.5){let g=p(-.61,3.29,.79),b=(x,M,T)=>D(g,[Cs(x)*M,ee(x)*M,T],o);n(g,.731*o,.071*o,ct);for(let x=0;x<10;x++){let M=ke*x/10;e(b(M,.731,.062),.045*o,.057*o,x%5?wt:De,6),x%5||r(b(M,.7,.052),b(M,.92,.045),.19*o,.14*o,Qe,.137*o)}let _=p(.71,2.96,-.24),v=p(.89,4.47,-.32);i(_,v,.127*o,ct),i(v,D(v,Rt,.15),.143*o,Ue),s(kt(p(-.61,3.35,-.48),p(.43,3.61,-.72),_,v),.071*o,Wt,11,7);for(let x of Mt){let M=p(.06,1.4+x*.31,.18);i(D(M,Rt,-.069),D(M,Rt,.069),.47*o,ct,12),i(M,D(M,[1.78*h,0,0]),.084*o,wt)}}for(let g=0;g<8;g++){let b=g/7,_=kt(p(.05+.51*b,.09,.19),p(1.5+b,.75,-.47*b),p(1.53+b,4.4+b,-.83),p(.32+.84*b,5.58+.25*ee(ke*b)-2.11*b,-.86));if(s(_,x=>o*(.035+.139*ee(x*Math.PI)),g%2?wn:Kn,12,7),g%2||c&&g%4)continue;let v=kt(p(-.15,.09,.12),p(-1.5-.6*b,.81,-1.1*b),p(.15-.55*b,1.39,.74),p(-.52+.23*b,3.07,.28));s(v,(.061+.017*b)*o,g%2?Tn:Bn,12,7)}for(let g of Mt){let b=kt(p(-.61,3.82,-.68),p(-.61+g*1.54,4.17,.77),p(-.61+g*.85,2.83,1.16),p(-.61+g*.32,1.92,1.31));s(b,_=>o*(.008+.211*(1-_)),wn,13,8)}}function Og(s,t){let{disc:e,torus:n,tube:i,foot:r,preview:c}=s,a=t.machineIris,{y:l,z:h}=f0(t),f=[mt,l,h],u=(d,p,m)=>D(f,[d*Cs(p),d*ee(p),m],a);e(f,.93*a,.17*a,Kn,56);for(let[d,p,m,y]of[[.98,0,.073,wn],[.84,.09,.034,Bn],[.47,.153,.025,Ci],[.37,.22,.074,wn],[.262,.244,.025,Tn]])n(D(f,rt,p*a),d*a,m*a,y);let o=36;for(let d=0;d<o;d++){let p=d*ke/o;i(g=>u(.39+.58*g,p-.29+.52*g**.78,.119+.084*ee(g*Math.PI)),g=>a*(.022+.055*ee(g*Math.PI)),d%4?wn:Bn,7,8,.75);let y=kt(u(.83,p,.08),u(1.09,p+.08,.13),u(1.25,p+.22,-.02),u(1.29+.17*Cs(4*p),p+.37,-.03));t.machineArmor<.5&&i(y,g=>a*(.004+.073*(1-g)),d%2?Tn:wn,6,7,.74),(!c||d%2===0)&&e(u(.72,p+.06,.241),.022*a,.043*a,d%3?Kn:Ci,7)}t.machineArmor>=.5&&uu(s,t,f),e(D(f,rt,.189*a),.28*a,.12*a,Ci,40),i(d=>D(f,rt,a*(.246+.138*d)),d=>a*(.005+.197*Math.sqrt(1-d*d)),eu,10,28,1,!0,Rt);for(let d of Mt){let p=[mt+d*(.72+a),.32,h+.61];r(p,.52,wn);for(let m=0;m<6;m++){let y=D(p,[d*(m-2.5)*.16,0,.11*ee(m)]),g=kt(y,D(y,[d*2,.34*l,-.13*m]),D(y,[-d*1.26,.51*l,.27*m]),D(f,[d*(.83+.017*m)*a,-.14*a,-.11*m]));i(g,.086+m*.013,m%2?Tn:wn,17,7)}if(t.machineArmor>=.5){let m=D(f,[d*.84,-.37,.098],a),y=D(p,[d*.4,2.62,.96]);s.beam(p,y,.93,.81,ct,.69),s.beam(y,m,.74,.76,Qe,.57),s.rod(D(m,rt,.47),D(y,rt,.47),.123,wt),Sr(s,m,.51,.97),Sr(s,y,.61,1.07)}}}function zg({block:s,tube:t,rod:e,panel:n},i){if(!zi(i)||i.riverEnabled)return;let r=i.machineBays+i.machineArms+i.machineHoist+i.machineCrew+i.machineLab+i.machinePylons+i.machineHull+i.machineRobot+i.machineWeld+i.machineCranes>0,c=Math.max(5.23,i.machineWidth+1.2);s(mt,1.17,-4.71,2*c,10.31,2.66,r?it:Ea,!0),s(mt,6.34,-3.42,2*c,.135,.32,r?wt:Bn);for(let a of Mt){if(r){s(mt+a*(c+.17),2.83,-4.25,.87,7.15,2.86,ai,!0);for(let l=0;l<3;l++){let h=mt+a*(1.43+(c-1.44)*(l+.5)/3);n([h,5.66,-3.02],(c-1.51)*.311,.94,.28,l===1?Qe:ct),n([h,1.07,-3.02],(c-1.51)*.311,1.82,.25,ct)}}for(let l=0;l<11;l++){let h=mt+a*((l+1)*c/11-.21);if(r)s(h,2.69,-3.26,c*.079,7.14,.25,l%4?$e:se),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,wt,6);else{let f=kt([h,-.67,-3.3],[h-a*1.26,1.95,-2.93],[h+a*.91,4.12,-3.51],[h,6.24,-3.29]),u=i.machineNerves>=.5&&l<3?Kn:l%3?wn:Tn;t(f,o=>c*(.035+.014*Cs(ke*3*o)),u,18)}}}}function Sr({disc:s,preview:t},e,n,i){s(e,n,i,it);for(let r of Mt){let c=a=>D(e,rt,r*(i*.5+a*n));if(s(c(.063),n*.916,n*.14,se),s(c(.15),n*.56,.096*n,Wt),s(c(.21),n*.394,.097*n,wt,12),s(c(.27),n*.262,.081*n,it,6),!(t||r<0))for(let a=0;a<8;a++){let l=ke*a/8;s(D(c(.146),[Cs(l),ee(l),0],n*.726),n*.063,.079*n,wt,6)}}}function Vg(s,t,e){let{rod:n,block:i,beam:r,foot:c,tube:a,disc:l}=s,h=t.machineZ,f=mt+e*t.machineWidth,u=[f,1.92,h],o=[mt+e*Or(t),t.machineLift,h],d=D(o,u,-1),p=kg(...d)*.5,m=Math.sqrt(3.75**2-p*p),y=D(fe(u,o,.5),Jn(mi(d,rt)),e*m);c([f,.49,h],1.3,it);for(let[_,v,x,M]of[[.55,.17,1.34,De],[.71,.23,1.21,Wt],[.93,.24,1.14,se],[1.13,.17,.98,wt]])n([f,_-v/2,h],[f,_+v/2,h],x,M,22);i(f,1.43,h,1.52,.61,1.28,se);for(let _ of Mt)i(f+_*.64,1.6,h,.21,.72,1.35,it);i(f,1.44,h+.651,.84,.16,.063,$e);function g(_,v,x){let M=D(v,_,-1),T=Jn(mi(M,rt)),S=(w,A,C)=>D(D(fe(_,v,w),T,x*A),rt,C);r(_,v,x,.79,it,x*.7);for(let w of Mt){let A=(R,P,I)=>S(R,P,w*I);r(A(.03,0,.46),A(.74,.03,.46),x*.93,.187,se,x*.71),r(A(.19,.16,.56),A(.51,.15,.56),x*.31,.041,$e),r(A(.22,-.17,.56),A(.62,-.11,.56),x*.12,.022,An),r(A(.64,0,.56),A(.83,0,.54),x*.68,.079,De,x*.53);let C=S(.062,w*.6,0),E=S(.87,w*.53,0);r(S(.064,w*.31,0),C,.33,.54,se),r(S(.87,w*.24,0),E,.26,.46,se),n(C,fe(C,E,.56),.146,it),n(fe(C,E,.49),fe(C,E,.58),.163,An),n(fe(C,E,.58),E,.087,wt);for(let R=0;R<3;R++){let P=w*(.29-.11*R),I=kt(S(.026,.16,P),S(.06,1.81+R*.19,P),S(.74,.85+.21*R,P),S(.92,.25,P));a(I,R===0?.064:.042,R===2?wt:Wt,14,6)}}}g(u,y,1.21),g(y,o,.91),Sr(s,u,.82,1.55),Sr(s,y,.72,1.29),Sr(s,o,.49,1.09);let b=D(o,Rt,-.58);i(b[0],b[1],h,.81,.39,.79,it),i(b[0],b[1],h+.41,.73,.23,.053,se),i(b[0],b[1],h+.46,.43,.092,.043,Ze),n(D(o,Rt,-.74),D(o,Rt,-.81),.25,Ze);for(let _ of Mt){let v=D(o,[_*.327,-.68,0]),x=D(o,[_*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),M=D(o,[_*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);r(v,x,.23,.48,se,.19),r(x,M,.193,.44,wt,.047),l(v,.143,.58,it,12),l(x,.12,.55,it,12),l(D(x,rt,.28),.068,.034,An,6)}}function Hg(s,t){let{block:e,disc:n,rod:i,torus:r,beam:c,tube:a,preview:l}=s,h=Math.round(t.machineBays),f=4.3;for(let u of Mt){let o=mt+u*(t.machineWidth+1.78),d=mt+u*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*f,y=8.7+(u===1?1.71:0)+p%2*1.34,g=m-f*.5,b=o+u*2.09;e(d,-1.65,g,4.18,4.23,f,it,!0),e(d,.51,g,4.31,.21,f,$n),e(b,(y+.36)/2,g,4.15,y-.36,f,it),e(b,3.1,m,4.07,4.71,.073,se),e(b,y-.61,m,3.97,1.16,.12,$e),e(o,y*.51,g,.34,y,f*.89,$e),e(o,.51*y,m,.43,y,.41,se),e(b,y+.1,g,4.42,.21,f,wt),e(b,y+.73,g,2.73,1.13,2.61,$e);for(let x of[1.81,5.31,7.74]){let M=o-.47*u;e(M,x,g,1.28,.17,f,it),e(M-.71*u,x-.12,g,.071,.19,f,De),e(M-.65*u,x+.91,g,.07,.064,f,An),e(M-.65*u,x+.51,g,.046,.042,f,wt);for(let T=0;T<4;T++){let S=m-T*f/4;e(M-.65*u,x+.47,S,.067,.9,.067,An),e(o-.21*u,x+.94,S-.57,.04,1.1,.91,yl)}e(M-.76*u,x-.19,g,.051,.033,1.57,Ze)}e(o-u*1.3,2.72,m+.57,.18,.23,.41,Ze),e(o-u*.61,2.89,m+.38,1.74,.11,.176,it);for(let x=0;x<4;x++){let M=b+(x-1.5)*.95,T=y+1.6+1.41*ee(x+p+u);i([M,y,g+.91],[M,T,g+.91],.189,wt),i([M,T-.14,g+.91],[M,T,g+.91],.233,se),e(M,2.97,m+.12,.74,4.07,.14,$e)}let _=[b,6.31,m+.27];n(_,1.92,.62,An,32),n(D(_,rt,.35),1.63,.14,Wt,32),r(D(_,rt,.47),1.75,.14,it);let v=(x,M,T)=>D(_,[Cs(x)*M,ee(x)*M,T]);for(let x=0;x<12;x++){let M=x*ke/12;c(v(M,.29,.55),v(M+.42,1.55,.51),.25,.11,x%3?it:wt,.51),n(v(M+.14,1.89,.32),.052,.091,wt,6),x%2===0&&i(v(M,.27,.69),v(M,1.76,.69),.038,it,5)}n(D(_,rt,.63),.41,.37,se),n(D(_,rt,.83),.23,.074,wt),l||r(D(_,rt,.69),1.17,.024,wt);for(let x=0;x<3;x++){let M=b+(x-1)*.56;a(kt([M,4.51,m+.31],[M,.97,m+.31],[M,1.76,m+1.17],[M,-.04,m+1.17]),.207,x===0?se:wt,9),i([M,3.14,m+.371],[M,3.44,m+.371],.247,it)}}}}function Gg({block:s,beam:t},e,n,i){s(e,n,i,2.34,1.02,.081,io);let r=(c,a,l,h)=>{t([e+c,n+a,i+.048],[e+l,n+h,i+.048],.067,.023,An)};r(-.47,.39,-.47,-.36),r(-.47,-.35,-.61,-.3),r(-.83,.12,-.59,.12),r(-.59,.12,-.68,-.091),r(-.68,-.091,-.88,-.26),r(-.19,.237,-.394,.034),r(-.45,.11,-.33,-.135),r(-.33,-.135,-.11,-.28),r(.2,.31,.89,.31),r(.23,.31,.21,-.12),r(.21,-.12,.091,-.36)}function Wg(s,t){let{block:e,beam:n,tube:i,rod:r,foot:c}=s,a=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,f=mt+l*.31;for(let o of Mt){let d=mt+o*l;c([d,.41,h],.67,it),e(d,a/2,h,.62,a,.77,se),e(d,a/2,h+.41,.33,a,.074,$e),e(d,a+.49,h,.87,.84,.92,it);let p=2.25;for(let m=0;m<2;m++){let y=o<0?1:-1,g=h+.28*m;i(kt([d,a,g],[d,a-p-.25*m,g+.47],[d+y*l*.62,a-p,g+.51],[mt,a,g]),.039,Wt,17,5)}n([d,a*.69,h],[d-o*1.73,a,h],.24,.39,it),e(d,a+1.37,h,.13,.93,.13,it),e(d,a+1.91,h,.21,.27,.21,Ue)}for(let o of[0,1.04])e(mt,a+o,h,l*2+.83,.23,.81,se),e(mt,a+o,h+.41,l*2+.83,.093,.051,De);for(let o=0;o<16;o++){let d=mt-l+o*l/8,p=a+o%2*1.04,m=a+(o+1)%2*1.04;n([d,p,h],[d+l/8,m,h],.117,.24,it)}if(t.machineHull||t.machineWeld>=.5){s.railing([mt-l,a+1.15,h+.39],[mt+l,a+1.15,h+.39],.91,ct);for(let o of Mt){let d=mt+o*(l-.39);for(let p=0;p<Math.floor(a/.37);p++)e(d,.32+.37*p,h+.58,.52,.047,.08,wt);e(d-.27,a*.5,h+.58,.055,a,.08,ct),e(d+.27,a*.5,h+.58,.055,a,.08,ct),e(d-.68*o,a-.15,h+.33,.85,.12,.52,it),e(d-.68*o,a-.24,h+.38,.71,.087,.18,Ze)}}Gg(s,mt,a+.51,h+.46),e(mt,a-.32,h,1.47,.36,.69,it),e(mt,a-.55,h,1.15,.14,.49,Ze),e(f,a+.23,h,1.53,1.22,1.31,se),e(f,a+.27,h+.69,1.29,.63,.11,yl);let u=[f,Math.max(.14,a-2.71),h+.78];for(let o of Mt){let d=f+o*.22;r([d,a+.11,h+.78],[d,u[1],h+.78],.043,Wt,6)}Sr(s,u,.35,.53),i(o=>D(u,[.21*ee(4.6*o),-.24-.5*o+.088*ee(6.9*o),0]),.067,wt,11,7)}function Xg({block:s,foot:t,rod:e,tube:n,disc:i,railing:r},c,a){let l=mt+a*(c.machineWidth*.61+.27),h=c.machineZ+2.08,f=(o,d,p)=>[l-a*o,d+.33,h+p];for(let o of Mt)t(f(.63*o,-.094,.01),.28,it),s(l,.216,h+.49*o,2.1,.19,.096,De);if(s(l,.22,h,2.13,.22,.96,$n),c.machineHull&&c.machineHoist){let o=mt+a*(c.machineWidth+1.5),d=l+a*1.04;s((d+o)/2,.24,h,Math.abs(o-d),.18,.92,$n),s(o,.24,h-1.02,.96,.18,2.98,ct),r([d,.33,h-.41],[o,.33,h-.41],.84,Qe),r([o+.41*a,.33,h+.41],[o+.41*a,.33,c.machineZ],.84,Qe),e([o,.19,h],[o,-3.3,h],.23,it)}s(l-a*.56,.78,h,.22,.93,.42,it),s(l-a*.55,1.26,h,.39,.25,.56,se),s(l-a*.56,1.39,h,.32,.022,.42,Wt);for(let o of Mt){s(l-a*(.56+.093*o),1.407,h,.066,.019,.26,o===1?Ue:Ze);let d=f(o*.18,.117,o*.083),p=f(.076+o*.105,.491,o*.114);s(d[0]-.041*a,.412,d[2],.31,.15,.168,Wt),e(d,p,.105,Mr),e(p,f(o*.067,.86,o*.102),.119,Mr),e(fe(d,p,.49),fe(d,p,.65),.11,An),i(p,.079,.18,it,9);let m=f(.13,1.258,o*.206),y=f(.212,1.037,o*.292),g=f(.445,1.132,o*.134);e(m,y,.091,Mr),e(y,g,.081,Mr),e(fe(y,g,.59),fe(y,g,.8),.086,An),e(fe(y,g,.83),g,.086,Wt),e(f(-.189,.866,.09*o),f(-.112,1.382,.09*o),.087,it)}let u=o=>f(o*.132,.79+o*.591,0);n(u,o=>.147+.053*ee(Math.PI*o),Mr,5,10,1.25),e(u(.19),u(.32),.218,it),e(u(.94),u(1.1),.142,Wt),n(o=>f(.189,1.365+.375*o,0),o=>.046+.151*ee(Math.PI*o)**.66,An,8,12),n(o=>f(.287,1.488+.156*o,0),o=>.091+.055*ee(Math.PI*o),Pa,5,10),i(f(.141,1.557,0),.073,.419,it,9),n(kt(f(-.107,1.24,.13),f(-.224,1.28,.32),f(.117,1.01,.34),f(.195,1.53,.193)),.027,Wt,11,6),s(l+.63*a,.606,h,.46,.56,.74,it),s(l+.63*a,.617,h+.38,.36,.32,.03,$e),s(l+.63*a,.93,h,.34,.091,.53,De),e(f(-.81,.64,-.18),f(-.81,1.42,-.18),.028,wt,6),e(f(-.81,1.43,-.18),f(-.81,1.54,-.18),.045,Ue,7)}function xu(s,t,e=!1){if(!Cc(s))return;let n=lu(t,e);zg(n,s),s.machineRibs>=.5&&Ug(n,s);for(let i=0;i<Math.round(s.machinePods);i++)Bg(n,s,i);s.machineIris&&Og(n,s),s.machinePylons&&fu(n,s),s.machineLab>=.5&&du(n,s),s.machineCables>=.5&&pu(n,s),s.machineBays>=.5&&Hg(n,s);for(let i=0;i<Math.round(s.machineArms);i++)Vg(n,s,i?1:-1);s.machineRobot&&mu(n,s),s.machineWeld>=.5&&(vl(n,s,-1),s.machineArms>=1.5&&vl(n,s,1)),s.machineHoist&&Wg(n,s),s.machineHull&&gu(n,s),s.machineCranes>=.5&&yu(n,s);for(let i=0;i<Math.round(s.machineCrew);i++)Xg(n,s,i?1:-1)}var qg=2*Math.PI,at=s=>Math.exp(-s*s),Ri=(s,t)=>Math.sign(s)*Math.abs(s)**t;function re(s,t,e){let n=Math.min(1,Math.max(0,(e-s)/(t-s)));return n*n*(3-2*n)}var Rs=220;function Ml(s){let t=s.maskScale,e=t*s.maskWidth,n=t*(.74+.26*s.maskCrane);return(i,r,c,a=Rs)=>({p:[s.maskX+e*i,s.maskY+n*r,s.maskZ+t*c],n:[0,0,0],finish:a})}function Ii(s,t,e,n,i="vertical"){let r=Array.from({length:t},(f,u)=>{let o=qg*u/t;return i==="face"?o-.62*Math.sin(o):o}),c=Array.from({length:e+1},(f,u)=>{let o=n(u/e);if(u>0&&u<e)return r.map(o);let d=o(0);return d.n[1]=u===0?-1:1,Array(t).fill(d)});function a(f,u){let o=c[f]?.[u];if(!o)throw new RangeError("Spillway vertex outside the sampled rings");return o}for(let f=1;f<e;f++)for(let u=0;u<t;u++){let o=a(f,u),d=a(f,(u+t-1)%t).p,p=a(f,(u+1)%t).p,m=a(f-1,u).p,y=a(f+1,u).p,g=p[0]-d[0],b=p[1]-d[1],_=p[2]-d[2],v=y[0]-m[0],x=y[1]-m[1],M=y[2]-m[2],T=b*M-_*x,S=_*v-g*M,w=g*x-b*v,A=Math.sqrt(T*T+S*S+w*w);o.n[0]=T/A,o.n[1]=S/A,o.n[2]=w/A}if(i==="shaft")for(let f of[0,e]){let u=a(f,0),o=f?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=a(o,p);d[0]+=u.p[0]-m[0],d[1]+=u.p[1]-m[1],d[2]+=u.p[2]-m[2]}u.n=Jn(d)}function l(f,u){return(f.p[0]-u.p[0])**2+(f.p[1]-u.p[1])**2+(f.p[2]-u.p[2])**2}function h(f,u,o){let d=f.finish===u.finish&&f.finish===o.finish?f.finish:[f.finish,u.finish,o.finish];s(f.p,u.p,o.p,5.125,d,f.n,u.n,o.n)}for(let f=0;f<e;f++)for(let u=0;u<t;u++){let o=(u+1)%t,d=a(f,u),p=a(f,o),m=a(f+1,o),y=a(f+1,u);f===0?h(p,m,y):f===e-1?h(d,p,y):l(d,m)<l(p,y)?(h(d,p,m),h(d,m,y)):(h(d,p,y),h(p,m,y))}}var Yg=225,Sl=232,Zg=233,{sin:En,cos:On,PI:ro}=Math,jg=.442;function bu(s,t,e,n,i,r,c,a){Ii(s,a?10:18,a?14:28,l=>{let h=e(l),f=Jn(D(e(l+.002),e(l-.002),-1)),u=Jn(mi(f,n)),o=mi(u,f),d=i(l)*En(ro*l)**.24,p=c===Sl?.743+.119*On(6.3*l):.21+.29*On(5*l),m=.73*p+.176*En(11*l),y=c===Sl?.62*re(0,.24,l)*(1-re(.57,.88,l)):0;return g=>{let b=Ri(En(g),.79),_=Ri(On(g),.79),v=at((_-p)/.193)*at((l-.49)/.43)+y*at((_+m)/.183),[x,M,T]=D(D(h,u,r*d*b*(1-.23*v)),o,d*_);return t(x,M,T,c+.36*v+.089*(1-re(0,.21,l)))}},"shaft")}function _u(s,t,e,n,i){let r=s.maskCheeks-.45,c=1.946+.16*r,a=kt([n*1.16,1.19,.52],[n*(c+.32),1.44,.884],[n*(c+.29),1.049,-.91],[n*1.49,1.29,-1.82]);if(bu(t,e,a,Rt,f=>.147+.221*at((f-.109)/.197)+.106*at((f-.82)/.147)+.058*r,1.084,Rs,i),!s.maskJaw)return;let l=s.maskJaw;if(Ii(t,i?20:40,i?18:34,f=>{let u=1.365*f-2.19*l*(1-f),o=at((f-.19)/.215),d=1.731-.086*o+.213*at((f-.61)/.341),p=En(ro*f)**.32,m=(.302+.193*o+.038*On(f*6)+.066*at((f-.82)/.112)+.059*r)*p,y=p*(1.215+.946*o+.064*f);return g=>{let b=Ri(En(g),.79),_=Ri(On(g),.69),v=at((f-.61)/.24)*at((_-.47*f+.17)/.46),x=at((f-.244)/.132)*at((_-.742)/.183),M=at((_+.45-.461*f)/.139)*at((f-.63)/.249),T=at((f-.782-.073*_)/.044),S=at((f-.227)/.041)*at((_-.606)/.081)*re(.21,.63,n*b),w=-.641+y*_+.191*o-.332*f;return e(n*(d-.363*o*_)+m*b*(1-.38*v-.227*x+.183*M-.114*T-.313*S),u+l*(.21*o*_+.111*o*n*b+.109*o*_*_),w,Rs+.323*v+.26*x+.201*T+.311*S+.231*(1-re(0,.21,f)))}}),!s.maskTusks)return;let h=Math.min(1,1.19*l)*s.maskTusks;for(let f=0;f<3;++f){let u=f===0,o=1.046-.346*f,d=1.367+f*.061,p=.264-l*(1.524-.036*f),m=.218+h*(u?1.096+.057*s.maskOdd*n:.813-.069*f);Ii(t,i?10:16,i?8:14,y=>{let g=En(y*ro)**(u?.503:.226),b=(u?.243*(1-.711*y):.132)*g,_=h*y*(u?.056+.342*y:.178),v=h*y*(1-.96*y)*(u?.52:.134);return x=>{let M=Ri(En(x),.73),T=Ri(On(x),.764),S=at((M+.083*T)/.26)*(u?.24:1);return e(n*(d-_)+b*M,p+m*y-.071*S*y*g,o+1.227*b*T*(1-.18*S)+v,Zg+Math.min(.477,.431*(1-re(.136,.568,y))+.109*S))}})}}function vu(s,t,e,n,i){let r=Math.round(s.maskRibs);for(let c=0;c<r;++c){let a=.085*s.maskOdd*n*On(1.8*c),l=s.maskRibSpan*(1.91+1.01*c+a),h=kt([n*1.47,.41-.279*c,-1.36],[n*(2.61+l),.221-.142*c,.36+.61*c],[n*(2.34+.63*l),-2.73-.79*c+a,2.738+.76*c],[n*(1.24+.53*c),-3.06-.91*c,.86+.21*c]);bu(t,e,h,[0,0,1],f=>(.172+.29*(1-f)**5+.085*at((f-.23)/.116)+.059*at((f-.391)/.058)-.032*at((f-.46)/.053)-.081*f**4)/(1+.086*c),1.32,Sl,i)}}function Jg(s,t,e,n){let i=(2*n+1)/e-1,r=Math.abs(i),c=s.maskOdd*En(n*8.17+.52),a=s.maskOdd*On(n*3.713-.32),l=at((r-jg)/.084),h=at(r/.228),f=re(.51,.76,r),u=at((r-.62)/.114),o=i*1.172,d=.182+.019*r*r,p=(.114*c-.131*a)/(1+.52*s.maskOdd**2),m=s.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*u-.082*f),y=Math.min(.32,(1.383+.142*h-.114*l)/e),g=1.402*En(o),b=1.199-1.569*(1-On(o))-.466*r**6;return _=>{let v=En(ro*_)**(.211+.26*l+.056*f),x=at((_-.63)/.156),M=y*v*(1.013+.113*x-(.616*l+.125*f)*(1-_)),T=(.181+.048*f-.076*h*(1-_)**2)*v,S=.5-.5*On(ro*_),w=S+(_-S)*(.31+.69*l),A=d-m+(m+.332)*w,C=y*(1-_)*(.481*c+.191*i+(.31*c+.096*a)*_),E=o+(1-_)*.157*c,R=s.maskBite*(1-_)*(.132+.081*c+.025*a+.112*h+.404*l*(_-.223));return P=>{let I=Ri(En(P),.685),L=Ri(On(P),.788),F=at((I+.113*a)/.279)*f,N=at((I+.618*a)/.296)*Math.max(0,c),k=at((I-.279+.046*a)/.151)*(1-l),O=at((I+.51*a+.122*En(_*16))/.122)*at((_-.123)/.22),U=C+M*I*(1+.074*a*I-.112*N*at(_/.22)),X=T*L*(1-.113*k-.069*O)+R,W=.423*Math.abs(I)**6+.127*k*v+.39*O+.511*re(.417,.811,_);return t(g+U*On(E)+X*En(E),A+v*(.058*c*I+(.098*F+.115*N)*at(_/.168)),b-U*En(E)+X*On(E),Yg+Math.min(.477,W))}}}function Mu(s,t,e,n){let i=Math.round(s.maskFangs);for(let r=0;r<i;r++)Ii(t,n?12:24,n?10:16,Jg(s,e,i,r))}var i6=new Array(16).fill(0);function Su(s,t,e){let n=s.maskRegalia;if(!n)return;let i=s.maskScale,r=i*(.74+.26*s.maskCrane);function c(u,o,d){return[s.maskX+u*i*s.maskWidth,s.maskY+r*(o+Math.max(0,o-2.67)*(s.maskCrane-1)*.68),s.maskZ+d*i]}function a(u,o,d,p,m=.18,y=0){let g=0,b=0,_=0,v=u.at(-1);if(!v)return;for(let w of u)g+=w[0],b+=w[1],_+=v[0]*w[1]-v[1]*w[0],v=w;g/=u.length,b/=u.length,_<0&&u.reverse();let x=u.map(([w,A])=>{let C=o-y*(w-g);return{back:c(w,A,C-d),bevel:c(w,A,C-Math.min(.11,d*.56)),face:c(w+(g-w)*m,A+(b-A)*m,C+y*(w-g)*m)}});function M(w,A,C){let E=A[0]-w[0],R=A[1]-w[1],P=A[2]-w[2],I=C[0]-w[0],L=C[1]-w[1],F=C[2]-w[2],N=R*F-P*L,k=P*I-E*F,O=E*L-R*I,U=Math.hypot(N,k,O),X=[N/U,k/U,O/U];t(w,A,C,5.125,p,X,X,X)}let T=x[0],S=x.at(-1);if(!(!S||!T))for(let w of x)M(S.back,w.back,w.bevel),M(S.back,w.bevel,S.bevel),M(S.bevel,w.bevel,w.face),M(S.bevel,w.face,S.face),S!==T&&w!==T&&(M(T.face,S.face,w.face),M(T.back,w.back,S.back)),S=w}function l(u,o,d,p,m,y=e?10:18){let g=[];for(let b=0;b<y;++b){let _=b*2*Math.PI/y;g.push([u+Math.sin(_)*p,o+Math.cos(_)*p])}a(g,d,.22,m,.15)}for(let u=-5;u<=5;u++){let p=function(y,g){return[y*Math.sin(o+g),1.99+y*Math.cos(o+g)]};var h=p;let o=(.18+.051*n)*u,d=2.65+.76*n-.057*Math.abs(u)-.18*Math.abs(u%2),m=.084+.025*n;a([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),a([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(u)%2?228:229,.26)}for(let u of[-1,1]){let o=function(m,y,g,b,_=.24,v=.17){a(m.map(([x,M])=>[x*u,M]),y,g,b,v,_*u)};var f=o;let d=-.13-2.34*s.maskJaw;o([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let y=1.67+.4*m;o([[y,d],[y+.365,d],[y+.4,1.55],[y,1.51]],1.11-.13*m,1.08,227),o([[y+.116,d+.33],[y+.254,d+.33],[y+.266,1.47],[y+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}o([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),o([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),o([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*u*s.maskOdd;o([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),o([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),o([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),o([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),o([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),o([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(u*2.53,1.87,1.33,.72,227),l(u*2.53,1.87,1.47,.53,228),l(u*2.53,1.87,1.58,.4,229,8),l(u*2.53,1.87,1.7,.26,230,4),o([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),o([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}a([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),a([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),a([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var Kg=222,$g=226,Is=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function Qg(s){let t=s*(Is.length-1),e=Math.min(Math.floor(t),Is.length-2),n=t-e,i=Is[Math.max(0,e-1)],r=Is[e],c=Is[e+1],a=Is[Math.min(e+2,Is.length-1)];if(!i||!r||!c||!a)throw new RangeError("Height outside the skull profile");let l=h=>{let f=c[h]-r[h],u=(c[h]-i[h])*.5,o=(a[h]-r[h])*.5;return r[h]+n*(u+n*(3*f-2*u-o+n*(u+o-2*f)))};return[l(0),l(1),l(2),l(3)]}function wu(s,t,e=!1){if(!s.maskScale)return;let n=s.maskOdd,i=s.maskCheeks-.45,r=s.maskRegalia>0?1:0,c=Math.round(s.maskFangs),a=Ml(s);function l(u){let o=E0(s,u);return{x:.996+.05*n*u,y:2.04+.178*n*u,rx:.743*o,ry:.668*o}}let h=l(-1),f=l(1);Ii(t,e?94:176,e?54:99,u=>{let[o,d,p,m]=Qg(u),y=.5*(p+m),g=d+.24*i*at((o-1.24)/.42)*re(0,.9,o),b=n*.056*re(2.67,3.88,o),_=o+Math.max(0,o-2.67)*(s.maskCrane-1)*.68,v=re(0,.126,u)*(1-re(.814,1,u));return x=>{let M=Math.cos(x),T=Math.sin(x)*g,S=Math.abs(T),w=_+T*b,A=y+(p-y)*M;if(!u||u===1)return a(T,w,A);let C=T,E=0;if(S>1.09&&A<.08&&o<3.72){let j=re(1.09,1.62,S)*(1-re(-.49,.08,A)),et=Math.hypot((A+.919+.219*(o-2.22))/1.118,(o-2.087+.106*A)/.89),tt=1-re(.436,1.136,et),gt=at((et-1.136)/.174)*re(1.49,2.07,o),yt=Math.hypot((A+2.093+.27*(o-1.45))/.167,(o-1.45)/.205),Ut=1-re(.237,1.148,yt),ht=at((yt-1.189)/.416),Bt=at((o-1.057)/.288)*at((A+2.242)/.267);C+=Math.sign(T)*j*(.103*gt-.36*tt+.086*ht-.196*Ut+.189*Bt),w-=j*.165*Bt,E=j*Math.max(.23*tt,.509*Ut)}if(M<=0)return a(C,w,A,Rs+E);let R=T<0?h:f,P=(S-R.x)/R.rx,I=(o-R.y-.096*(S-R.x))/R.ry,L=P-.094*I+.106*I*I,F=(Math.abs(L)**2.42+Math.abs(I+.092*P*P)**2.5)**.406,N=(1-re(.58,1.01,F))*(1+.22*at(F/.56)),k=at((F-1.098)/.171),O=at((S-1.766)/.261)*at((o-1.902)/.733),U=at((o-R.y-R.ry-.21*(S-R.x))/.216)*at((S-.86)/.77),X=at((S-.62)/.089)*at((o-R.y-R.ry+.06)/.21),W=(o-1.14)/.55,J=S/Math.max(.15,.331-.157*W),$=.545*at(S/.082)*(1-re(-.69,-.21,W)),st=(J**2.45+Math.abs(W-$)**2.71)**.395,Tt=1-re(.59,1.015,st),Xt=at(S/.305)*at((o-1.57)/.604),ae=at(S/.183)*at((o-1.7)/.226),we=at((o-1.22-.21*(S-1.35))/.295)*at((S-1.57)/.57),Pn=at((S-.878)/.088)*at((o-R.y+R.ry+.267)/.091),ti=at((S-1.057+.23*(o-.93))/.3)*at((o-.82)/.33),pn=at((S-.68-.09*Math.sin(5.1*o))/.19)*at((o-.65)/.406),Je=at((S-.475)/.46)*at((o-3.49)/.641),rn=at((S-.184-.32*(o-2.62))/.105)*at((o-2.84)/.453),on=at((S-1.84+.416*(o-2.77))/.206)*at((o-3.14)/.74),At=at((o-.27)/.329)*(1-re(1.14,1.36,S)),Ot=.138*rn+.192*on+.164*X+.214*ti+.221*Pn,he=re(.095,.63,M)*v,ve=Math.min(.56,.224*S*S)*(1-re(2.52,3.58,o)),Be=c?Math.cos(Math.PI*(c%2+c*.853*Math.asin(Math.min(1,S/1.402)))):0,Ce=at(S/.064)*at((o-1.065)/.246),an=Math.max(N,Tt-.612*Ce),gi=.864*O+.171*k+.276*U-1.286*N,B=.386*Xt+.205*ae+.414*Ce+.113*at((st-1.07)/.164)-1.116*Tt,G=(.423+.25*i)*we+.135*pn-.044*At*Be,z=A+he*(ve+gi+.12*Je+B+G-Ot);w+=he*At*.028*Be,r&&(z=Math.min(z,1.34-.19*S));let V=.344*Math.sign(T)*he*N*re(.719,1.674,S),Z=he*Math.min(1,Math.max(an,1.42*Ot,.276*At*Be));return a(C-V,w,z,Rs+Math.max(E,Z))}},"face");for(let u of[-1,1]){if(_u(s,t,a,u,e),vu(s,t,a,u,e),s.maskPop<=.015)continue;let o=u<0?h:f,d=.93*o.rx*Math.min(1,s.maskPop*1.68),p=(.968-.52*r)*d,m=(.9-.24*r)*d,y=o.x*u,g=.44+.568*s.maskPop,b=u*s.maskLook*.364,_=-.18-.059*n*u,v=u*r*.2*d;Ii(t,e?24:40,e?14:28,S=>{let w=Math.PI*(S-.5),A=Math.sin(w),C=Math.cos(w);return E=>{let R=Math.sin(E)*C,P=Math.cos(E)*C,I=Math.hypot(R-b,A-_),L=(P>0?2*(1-re(.094,.587,I)):0)-.38*(1-re(0,.42,P)),F=P<0?Math.max(m,g+.48):m;return a(y+d*R,o.y+p*A+v*R,g+F*P,Kg+L)}},"face");let x=b-.105,M=_+.138,T=g+m*Math.sqrt(1-x*x-M*M);Ii(t,e?8:12,e?5:8,S=>w=>a(y+d*(x+.073*Math.sin(S*Math.PI)*Math.sin(w)),o.y+p*(M-.08*Math.cos(S*Math.PI))+v*x,T+m*.037*Math.sin(S*Math.PI)*Math.cos(w),$g))}Su(s,t,e),Mu(s,t,a,e)}var Ia=Y/4,Yt=28,wr=24,wl=[-1,1];function Tu(s,t){let e=t?wr:3*wr;bt(s,[0,0,0],[[-.46,1.331,Yt],[-.46,1.387,Yt],[.46,1.387,Yt],[.46,1.331,Yt],[-.46,1.331,Yt]],e,Ia),bt(s,[0,0,0],[[-1.04,0,ut],[-1.04,.15,Yt],[-.57,.15,ut],[-.57,.391,Yt],[-.53,.425,Yt],[-.314,.425,ut],[-.27,.22,Yt],[.27,.22,ut],[.314,.425,Yt],[.53,.425,Yt],[.57,.391,ut],[.57,.15,Yt],[1.05,.15,Yt],[1.05,0,Yt]],t?16:32,Ia);for(let n of wl){let i=n*.439;bt(s,[0,0,i],[[-.052,1.306,ut],[-.052,1.64,Yt],[-.026,1.665,Yt],[.037,1.665,ut],[.069,1.637,Yt],[.069,1.585,ut],[.046,1.569,Yt],[.046,1.388,ut],[.077,1.371,Yt],[.077,1.313,ut],[.045,1.286,Yt],[-.052,1.306,Yt]],e,n*Ia),bt(s,[0,0,i],[[-.052,.646,Yt],[-.052,.711,ut],[.058,.711,Yt],[.077,.689,ut],[.077,.646,Yt],[-.052,.646,Yt]],e,n*Ia);for(let r=0;r<wr;r++){let c=r*Y/wr;if(H(s,me(c,1.483,n*.493),.105,.071,.013,Yt,c),H(s,me(c,1.483,n*.517),.046,.046,.013,ut,c+Y/8),!(r%2)){H(s,me(c,.858,i),.061,.489,.053,Yt,c),H(s,me(c,.837,i+.056*n),.019,.461,.009,ut,c);for(let a of wl){let l=me(c+a*.181,1.323,i),h=me(c+a*.061,.865,i);_t(s,h,l,.038,Yt,5),H(s,h,.043,.043,.049,Yt,c)}if(H(s,me(c,.39,i),.083,.088,.093,Yt,c),H(s,me(c,.383,n*.556),.037,.037,.02,lt,c+Y/8),!t)for(let a of[.678,1.34])H(s,me(c,a,n*.517),.028,.028,.016,lt,c+Y/8)}}}for(let n=0;n<wr;n++){let i=n*Y/wr,r=(c,a,l)=>me(i+a,c,.401*l);Te(s,r(1.346,-.08,1),r(1.62,-.042,1),r(1.62,-.042,-1),r(1.346,-.08,-1),Yt),Te(s,r(1.62,-.042,1),r(1.773,.034,1),r(1.773,.034,-1),r(1.62,-.042,-1),Yt);for(let c of wl)H(s,r(1.66,-.019,c),.041,.132,.018,Yt,i+.71);H(s,me(i+.034,1.754,0),.043,.015,.414,ut,i+.54)}}var Au=26,La=27,Ls=28,Tl=29,Eu=30,Da=24,Tr=Y/4;function t2(s,t,e,n){let i=(r,c,a)=>[r*Math.sin(t)+c*Math.cos(t),r*Math.cos(t)-c*Math.sin(t),e+a];for(let r of[-1,1]){let c=.059*r;Te(s,i(.3,-.078*r,c),i(.3,.078*r,c),i(1.419,.05*r,c),i(1.419,-.05*r,c),La),Te(s,i(.3,.078*r,c),i(.3,.078*r,-c),i(1.419,.05*r,-c),i(1.419,.05*r,c),La)}H(s,i(.398,0,0),.087,.073,.072,ut,t),H(s,i(.86,0,0),.078,.066,.063,Ls,t),H(s,i(.86,0,n*.064),.034,.034,.011,lt,t+Y/8),H(s,i(1.331,0,0),.068,.056,.065,ut,t),_t(s,i(.866,.054,0),me(t+Y/12,1.39,e),.017,lt,5)}function e2(s,t,e){let n=t*.43,i=e?24:72;bt(s,[0,0,n],[[-.052,1.35,lt],[-.08,1.375,La],[-.08,1.523,lt],[-.065,1.55,Ls],[.065,1.55,lt],[.08,1.523,La],[.08,1.375,lt],[.052,1.35,qt],[-.052,1.35,qt]],i,Tr),bt(s,[0,0,n],[[-.035,.823,lt],[-.035,.897,ut],[.035,.897,lt],[.035,.823,ut],[-.035,.823,ut]],i,Tr);for(let r=0;r<Da;r++){let c=Y*r/Da;r%2===0&&t2(s,c,n,t),H(s,me(c,1.45,t*.517),.036,.091,.013,ut,c),e||bt(s,me(c,1.45,t*.529),[[0,.041,un],[.018,.041,lt],[.026,.033,lt],[.026,0,lt]],6,t*Tr)}}function n2(s){for(let t=0;t<Da;t++){let e=Y*t/Da;H(s,me(e,1.52,0),.04,.136,.402,Au,e),H(s,me(e+.018,1.702,0),.036,.082,.395,Au,e+.44),H(s,me(e+.034,1.753,0),.044,.021,.408,ut,e+.44);for(let n of[-1,1])H(s,me(e+.013,1.649,n*.387),.054,.112,.018,Ls,e+.31)}}function i2(s,t,e,n){let i=.81*t;for(let r of[-1,1]){let c=r*.73;bt(s,[c,0,i],[[e,.274,Yn],[-1.225,.247,Yn],[-1.225,0,Yn]],8),bt(s,[c,0,i],[[n-.09,.277,Ae],[n+.055,.268,ut],[n+.079,.272,Ae],[-1.236,.253,Ae],[-1.124,.256,ut],[-1.115,.285,Ae],[-1.041,.283,Ae],[-1.013,.25,Ae],[-1.013,0,Ae]],8);let a=-.602*r;H(s,[c/2,-.52,i],.109,.678,.109,qt,a),H(s,[c*.914,-.95,i],.127,.066,.124,Ls,a),H(s,[c*.39,-.405,i],.115,.055,.116,ut,a),H(s,[c*.71,-.742,i],.106,.089,.131,ut);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])bt(s,[c*l,h,i+t*.111],[[0,.047,un],[.037,.047,lt],[.037,0,lt]],6,t*Tr)}H(s,[0,-.742,i],.69,.078,.118,qt),H(s,[0,-.81,i],.698,.013,.125,Ls),H(s,[0,-.205,i],.36,.064,.161,Ls),bt(s,[0,0,i],[[-.14,0,un],[-.14,.283,ut],[.14,.283,lt],[.14,.218,yn],[.14,0,un]],16,Tr)}function s2(s){bt(s,lr,[[-1.08,0,lt],[-1.08,.165,un],[-.59,.165,lt],[-.57,.36,ut],[-.38,.36,qt],[-.31,.22,qt],[.31,.22,qt],[.38,.36,ut],[.57,.36,lt],[.59,.165,un],[1.01,.165,ut],[1.019,.35,lt],[1.079,.36,lt],[1.09,.326,Ls],[1.09,.178,lt],[1.146,.143,Tl],[1.182,.09,Tl],[1.194,0,Tl]],32,Tr);for(let t=0;t<16;t++){let e=Y*t/16;H(s,me(e,.38,1.052),.037,.051,.033,ut,e);let n=t%4===0?.322:.266,i=me(e,.17,1.128),r=me(e,n,1.097);s(me(e-.154,.174,1.089),i,r,lt),s(i,me(e+.154,.174,1.089),r,ut)}}function r2(s,t,e){let n=Math.ceil(t*(e?.8:2.4));for(let i=0;i<n;i++){let r=.011+.016*(i*.618%1),c=[i,r*1.6,0],a=[i,-r*1.6,0],l=[i+r,0,0],h=[[i,0,-r],[i-r,0,0],[i,0,r],l],f=l;for(let u of h)s(f,u,c,Eu),s(u,f,a,Eu),f=u}}function Pu(s,t,e){let n=t.tideWheel,i=Hr(t),r=ys(s,i,Vr(t),n),c=ri(s,5.25);if(t.oreForge)Tu(c,e);else{let a=(-t.depth-.28-i[1])/n;for(let l of[-1,1])e2(c,l,e),i2(r,l,a,-i[1]/n);n2(c),s2(c)}t.tideSpray>0&&r2(ri(s,5.265625),t.tideSpray,e)}function o2(s,t,e){let n=e?24:48;bt(s,lr,[[t,2.06,Yn],[1.43,1.87,Yn],[1.43,0,Yn]],16),bt(s,lr,[[-.15,2.06,Ae],[.45,2.02,Ae],[.5,2.08,Ae],[.63,2.08,ut],[.68,1.98,Ae],[1.36,1.88,Ae],[2.48,1.74,Ae],[2.6,1.51,ut],[2.75,1.5,lt],[2.78,1.43,Ae],[5.56,1.24,Ae],[5.74,1.73,ut],[5.96,1.74,lt],[6.02,1.74,Ae],[6.07,1.09,Ae],[9.66,.96,ut],[9.94,1.44,yn],[10.06,1.93,ut],[10.23,1.94,lt],[10.28,1.94,Ae],[10.31,1.28,yn],[10.68,1.26,lt],[10.74,1.26,ut],[10.81,1.15,gs],[12.47,1.15,ut],[12.51,1.34,yn],[12.64,1.37,lt],[12.7,1.72,ut],[12.78,1.73,ut],[12.88,1.43,ut],[13.29,1.23,ut],[13.74,.9,ut],[14.12,.42,lt],[14.19,.51,lt],[14.27,.51,yn],[14.31,.3,gs],[14.8,.3,lt],[14.91,.44,ut],[15.16,.14,lt],[16.27,0,lt]],n),H(s,[0,1.709,1.88],.51,.73,.12,yn);for(let i of[-1,1])H(s,[.218*i,1.72,2.006],.21,.643,.029,qt),H(s,[.45*i,1.72,2.013],.018,.67,.021,lt),H(s,[.23*i,1.822,2.041],.19,.026,.009,ut),_t(s,[i*.608,.48,1.86],[i*.608,.986,2.506],.061,ut);bt(s,[0,2.094,2.034],[[0,.218,lt],[.039,.216,lt],[.047,.163,gs],[.053,0,gs]],16,Y/4),H(s,[0,1.013,2.219],.723,.055,.418,qt),H(s,[0,1.01,2.642],.73,.058,.027,ut);for(let i=0;i<12;i++){let r=Y*i/12,c=Y*(i+1)/12;H(s,Ht(r,1.16,11.62),.062,.88,.073,yn,0,r),_t(s,Ht(r,1.225,10.79),Ht(r,1.225,12.5),.032,lt);for(let a of[10.82,11.65])_t(s,Ht(r,1.21,a),Ht(c,1.21,a+.82),.016,un,4),_t(s,Ht(c,1.21,a),Ht(r,1.21,a+.82),.016,un,4);_t(s,Ht(r,1.47,12.85),Ht(r,1.25,13.31),.035,lt),_t(s,Ht(r,1.25,13.31),Ht(r,.92,13.76),.033,lt),_t(s,Ht(r,.92,13.76),Ht(r,.42,14.16),.03,lt),_t(s,Ht(r,.96,8.96),Ht(r,1.77,10.05),.069,ut),_t(s,Ht(r,1.84,10.29),Ht(r,1.84,10.97),.037,un);for(let a of[10.6,10.95,11.66])_t(s,Ht(r,a>11?1.21:1.84,a),Ht(c,a>11?1.21:1.84,a),.027,lt);if(i%2===0)for(let[a,l]of[[1.4,3.99],[1.07,7.97]])H(s,Ht(r,a,l),.197,.51,.081,yn,0,r),H(s,Ht(r,a+.081,l),.134,.43,.008,gs,0,r),H(s,Ht(r,a+.1,l),.143,.023,.017,lt,0,r),H(s,Ht(r,a+.053,l-.5),.237,.05,.11,ut,0,r),H(s,Ht(r,a+.045,l+.501),.219,.04,.095,Ae,0,r)}for(let i=0;i<22;i++){let r=1.99+i*Y/24;if(_t(s,Ht(r,1.683,6),Ht(r,1.683,6.73),.022,un,4),i<21)for(let c of[6.41,6.725])_t(s,Ht(r,1.683,c),Ht(r+Y/24,1.683,c),.023,lt,4)}for(let i=0;i<28;i++){let r=1.9-.153*i,c=6.05+.153*i;H(s,Ht(r,1.37,c),.154,.081,.424,qt,0,r),H(s,Ht(r,1.792,c),.144,.054,.018,ut,0,r),_t(s,Ht(r,1.73,c),Ht(r,1.73,c+.76),.022,un),_t(s,Ht(r,1.73,c+.76),Ht(r-.153,1.73,c+.913),.037,lt)}Kr(s,[0,15.37,0],.15,lt)}function Cu(s,t,e,n){bt(s,[t,e,n],[[0,.092,yn],[.05,.144,ut],[.091,.11,gs],[.33,.137,lt],[.35,.174,ut],[.376,.171,ut],[.471,.038,lt],[.53,0,lt]],8);for(let i=0;i<4;i++){let r=Y*i/4;_t(s,[t+.113*Math.cos(r),e+.08,n+.113*Math.sin(r)],[t+.141*Math.cos(r),e+.35,n+.141*Math.sin(r)],.013,yn,4)}}function a2(s,t,e,n){let i=Math.max(1,Math.round(e/.23)),r=e/i;for(let l=0;l<i;l++){let h=r*(l+.5),f=.027*Math.sin(l*3.735);if(H(s,[f,.368+.006*Math.sin(1.33*l),h],.931,.047,r*.473,qt),!n&&r>.12)for(let u of[-.64,.64])H(s,[u,.42,h],.021,.009,.021,un)}let c=Math.max(1,Math.round(e/2.15)),a=e/c;for(let l of[-1,1]){let h=l*.79;H(s,[.64*l,.243,e*.5],.077,.09,.5*e,qt);for(let f=0;f<=c;f++){let u=f*a;if(bt(s,[h,0,u],[[t,.104,Yn],[.32,.104,Yn],[.32,0,Yn]],8),bt(s,[h,0,u],[[-.14,.114,qt],[.075,.114,un],[.118,.114,qt],[.31,.113,ut],[.49,.113,qt],[1.01,.098,pa],[1.139,.105,qt],[1.23,.098,ut],[1.245,.124,lt],[1.29,.124,lt],[1.31,0,lt]],10),f%2===0&&Cu(s,h,1.29,u),f===c)break;let o=p=>[h,1.071-.414*a*p*(1-p),u+p*a],d=n?6:12;for(let p=0;p<d;p++)_t(s,o(p/d),o((p+1)/d),.026,pa)}}}function c2(s,t,e){let n=ri(s,5.9375),i=t?10:18,r=[[-.31,0,qt],[-.274,.28,qt],[-.126,.7,xh],[.106,.887,$c],[.159,.921,yn],[.304,.97,lt],[.335,.976,yn],[.386,1,qt],[.4,1.038,qt],[.452,1.04,lt],[.455,.921,qt],[.317,.87,qt],[.109,.739,qt],[.109,0,qt]];function c(l,h,[f,u]){let o=.033+.609*Math.sin(Math.PI*l)**.71+.31*l**4,d=.23*(1-l)**4+.088*l**4;return[h*u*o,f+d,3.52*l-1.84]}for(let l of[-1,1]){for(let[f,u]of r.entries()){let o=r[f+1];if(!o)break;for(let b=0;b<i;b++){let _=b/i,v=(b+1)/i,x=l>0?_:v,M=l>0?v:_;Te(n,c(x,l,u),c(x,l,o),c(M,l,o),c(M,l,u),u[2])}if(f>=9)continue;let d=l>0?1:0,p=c(d,-1,u),m=c(d,1,u),y=c(d,-1,o),g=c(d,1,o);u[1]&&n(p,d?m:g,d?g:m,u[2]),o[1]&&n(p,d?g:y,d?y:g,u[2])}for(let f=2;f<i;f+=2){let u=f/i;_t(n,c(u,l,[.101,.72,qt]),c(u,l,[.421,.9,qt]),.029,ut)}let h=.201*l;_t(n,[h,.378,-1.19],[h,.378,.8],.028,qt),_t(n,[h,.378,-.21],[h,.378,-.043],.034,lt),H(n,[h,.378,1.051],.087,.023,.28,qt),H(n,[h,.378,1.261],.088,.024,.036,$c),bt(n,[l*.65,.438,-.07],[[0,.035,lt],[.093,.035,lt],[.123,.058,lt],[.134,0,lt]],8)}for(let[l,h]of[[-.95,.462],[-.06,.61],[.91,.552]]){H(n,[0,.312,l],h,.037,.153,qt);for(let f of[-1,1])H(n,[f*h*.82,.35,l],.023,.006,.023,lt)}let a=(l,h)=>{let[f,,u]=c(l,h,[0,.935,qt]);return[f,.518,u]};for(let l=0;l<6;l++){let h=.032*l,f=h+.032;Te(n,a(h,-1),a(f,-1),a(f,1),a(h,1),qt)}H(n,[0,.49,-1.166],.406,.029,.023,ut);for(let l of[-.28,.28])H(n,[l,.548,-1.34],.025,.031,.035,ut),H(n,[l,.586,-1.34],.023,.014,.085,lt);if(e>0){let l=([f,u,o])=>[f*e,.518+u*e,o*e-1.34],h=(f,u,o,d)=>n(l(f),l(u),l(o),d);bt(h,lr,[[0,.16,ut],[.038,.16,lt],[.045,0,lt]],12),Cu(h,0,.037,0)}}function Ru(s,t,e=!1){let n=-s.depth-.28;if(s.signalTower>0&&o2(ys(t,[s.towerX,0,s.towerZ],0,s.signalTower),n/s.signalTower,e),s.tideWheel>0&&Pu(t,s,e),s.skiff>0&&c2(t,e,s.skiffLamp),s.jetty>0){let i=ys(t,[s.jettyX,0,s.jettyZ],s.jettyYaw*Y/360,1);if(a2(i,n,s.jetty,e),s.skiff>0){let[r,c]=P0(s),a=ri(t,5.28125),l=h=>[(1-h)*(.79-r)/s.skiff-.28*h,(1-h)*1.07/s.skiff+.555*h-.69*h*(1-h),(h-1)*c/s.skiff-1.34*h];for(let h=0;h<8;h++)_t(a,l(h/8),l((h+1)/8),.021/s.skiff,pa)}}}var Ki=240,Li=241,dn=242,Iu=243,Al=244,El=245,Fa=246,{sin:Qn,cos:ci,PI:oo}=Math,Ar=oo*2;function Lu(s,t,e){let n=s.palaceHeight;if(!n)return;let{block:i,face:r}=vn(t),c=s.palaceBulb,a=-.72,l=-3.84,h=s.palaceSpan/2,f=Math.round(s.palaceBays);function u(M,T,S,w){let A=Ar/S,C=(R,P)=>Array.from({length:S},(I,L)=>[M+P*Qn((L-.5)*A),R,T+P*ci((L-.5)*A)]),E=[];for(let[R,P,I]of w){let L=C(R,P);if(I!==void 0)for(let F=0;F<S;F++){let N=(F+1)%S,k=E[F],O=E[N],U=L[N],X=L[F];if(!k||!O||!U||!X)throw new Error("A palace finish needs two complete rings");P===0?t(k,O,X,5.125,I):r(k,O,U,X,I)}E=L}}function o(M,T,S,w,A,C){let E=(P,I,L)=>[M+A*P*ci(w)+L*Qn(w),T+C*I,S-A*P*Qn(w)+L*ci(w)];function R(P,I,L,F){let N=E(-P,.71,L),k=E(P,.71,L);r(E(-P,I,L),E(P,I,L),k,N,F),t(N,k,E(0,.71+P*.56,L),5.125,F)}R(.5,0,.008,El),R(.39,.07,.015,dn),R(.314,.11,.021,Al),e||(r(E(-.04,.1,.025),E(.04,.1,.025),E(.04,.9,.025),E(-.04,.9,.025),El),r(E(-.315,.59,.025),E(.315,.59,.025),E(.315,.63,.025),E(-.315,.63,.025),El))}function d(M,T,S,w,A,C){for(let E=0;E<S;E++){let R=E*Ar/S,P=w*ci(oo/S);o(M+Qn(R)*P,A,T+ci(R)*P,R,1.36*w*Qn(oo/S),C)}}function p(M,T,S,w,A,C){let E=[[S-.18*w,.91*w],[S-.045*w,1.02*w,Li],[S,1.025*w,dn],[S+.05*w,.9*w,Iu]],R=e?7:14;for(let I=1;I<=R;I++){let L=I/R,F=.87*(1-L)**1.5+.039+c*.41*Qn(oo*L**.82)**2;E.push([S+.05*w+L*A,F*w,Iu])}let P=S+.05*w+A;E.push([P+w*.045,w*.081,dn],[P+w*.13,w*.085,Fa],[P+w*.19,w*.032,dn],[P+w*.58,0,dn]),u(M,T,C,E)}function m(M,T,S,w,A,C,E,R=-3.5){let P=w-1.64*S,I=[[R,S],[P-.37*S,S,Ki],[P-.19*S,1.14*S,Li],[P-.12*S,1.14*S,dn],[P,1.08*S,Ki],[P+.08*S,.91*S,Li],[w-.34*S,.91*S,Ki],[w-.29*S,S,dn],[w-.15*S,1.08*S,Ki]];if(u(M,T,C,I),d(M,T,C,.91*S,P+.134*S,1.09*S),E){for(let L=0;L<C;L++){let F=N=>[M+1.07*S*Qn(N),.316,T+1.07*S*ci(N)];t([M,.316,T],F((L-.5)*Ar/C),F((L+.5)*Ar/C),4,.74)}u(M,T,C,[[-.24,1.08*S],[.33,1.08*S,Li],[.43,S,dn]]),P>2.4&&(d(M,T,C,S,.96,Math.min(P-1.72,2.26)),u(M,T,C,[[.51,S*1.008],[.655,S*1.022,Ki],[.71,S*1.022,dn],[.813,S,Li]]))}p(M,T,w,1.22*S,A,C)}function y(M,T,S,w,A,C,E){let R=e?12:24,P=(N,k,O)=>S?[M-S*O,k,T+S*N]:[M+N,k,T+O],I=A+C+.39,L=(N,k,O)=>{let U=oo*N/R,X=Qn(U);return P(-ci(U)*(w*.5+k),A+(C+k)*X*(.72+.28*X**7),O)};for(let N=0;N<R;N++){r(L(N,0,-E),L(N+1,0,-E),L(N+1,0,E),L(N,0,E),Li);for(let k of[-E,E]){let O=k>0?N:N+1,U=k>0?N+1:N,X=L(O,0,k),W=L(U,0,k),J=st=>[st[0],I,st[2]];r(X,W,J(W),J(X),Ki);let $=k*1.034;r(L(O,-.013,$),L(U,-.013,$),L(U,.175,$),L(O,.175,$),N%3===1?dn:Li),r(L(O,.174,$),L(U,.174,$),L(U,.224,$),L(O,.224,$),dn)}}let F=(N,k,O,U)=>i(M,N,T,S?O:w+.08,k,S?w+.08:O,U);F(I+.045,.1,2.22*E,dn),F(I+.184,.18,2.16*E,Li)}let g=7.1+2.6*n,b=Math.min(.79,.287*(g-6.52)),_=g-b*1.29,v=l+.19;function x(M,T,S,w){let A=(E,R)=>{let P=ci(E)*(S+R*w),I=Qn(E)*(S+R*w),L=P*ci(M);return[a+L*ci(T)+I*Qn(T),_+I*ci(T)-L*Qn(T),v+P*Qn(M)]},C=e?18:40;for(let E=0;E<C;E++){let R=Ar*E/C,P=Ar*(E+1)/C;r(A(R,-1),A(R,1),A(P,1),A(P,-1),Fa)}}i(a,g-.1*b,v,.084,.52*b,.081,dn),x(0,0,b,.055),x(1.12,.54,b*.82,.043),x(-1.15,-.54,b*.66,.032),u(a,v,10,[[_-b,.025],[_-b*.24,.029,dn],[_-b*.19,b*.176,Fa],[_,b*.257,Al],[_+b*.19,b*.176,Al],[_+b*.24,.029,Fa],[_+b,.025,dn]]),y(a,l-1.08,0,h*2+.44,6.58,g-6.58,1.64);for(let M of[-1,1]){let T=a+M*(h+.86);m(T,l,1.18,g+1.46,3.4*n,12,!0);let S=a+M*(h+4.04);m(S,l-2.4,1.44,7.42+1.48*n,2.67*n,12,!1),i((T+S)/2,5.82,l-1.67,3.6,4.56,2.5,Ki),p((T+S)/2,l-1.42,8.12,.86,1.51*n,10);for(let w=0;w<f;w++){let A=l+3*w,C=A+3,E=4.2+.6*n;if(w+1===f)m(T,C,.79,E+.56,1.83*n,10,!0);else{i(T,(E-3.5)/2,C,.67,E+3.5,.66,Ki,!0);for(let R of[.28,2.59,E-.11])i(T,R,C,.86,.18,.85,Li);p(T,C,E,.56,1.33*n,8)}y(T,A+1.5,M,3,2.56,E-3.21,.32)}}m(a,l-1.08,1.55,g+3.48,3.89*n,16,!1,g+.25);for(let M of[-1,1])m(a+M*1.78,l-2.03,.47,g+2.08,1.9*n,8,!1,g+.28)}var lo=(s,t,e,n,i,r,c=!1)=>({group:s,glass:t,chrome:e,paper:n,bar:i,ink:r,stripes:c}),ao=lo.bind(null,"Early desktops"),Pe=lo.bind(null,"Windows"),$i=lo.bind(null,"Macintosh"),Er=(s,t,e,n,i)=>lo("Workstations",s,t,e,n,i),zn="#000",oe="#fff",Na="#000080",co=192/255*100,Pr=[220,240,0,0,100,100,0,0],Du=[210,215,0,0,100,100,0,0],Fu="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",l2="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",Nu="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",ku={"Amiga Workbench":ao([210,33,100,0,100,100,0,0],"workbench",33,oe,"#0055aa",!0),"Atari ST":ao([150,140,0,0,100,100,0,0],"gem",100,oe,zn,!0),"GEOS 64":ao([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",zn,!0),"PC/GEOS":ao([185,187,7,0,100,100,0,0],"motif",78,"#00676b",oe,!0),"Windows 1.0":Pe([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",oe),"Windows 2.0":Pe([227,240,0,0,100,100,0,0],"win2",100,zn,oe),"Windows 3.0":Pe(Pr,"win3",76,"#000080",oe),"Windows 3.1":Pe(Pr,"win3",co,Na,oe),"Windows 3.11":Pe(Pr,"win3",co,Na,oe),"Windows 3.11 Rainy Day":Pe([204,215,24,0,100,100,0,0],"win3",75,"#40566d",oe),"Windows 3.11 Hot Dog":Pe([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":Pe([180,189,31,0,100,100,0,0],"win3",76,"#005b61",oe),"Windows NT 3.51":Pe([182,186,11,0,100,100,0,0],"win3",76,"#004f58",oe),"Windows 95":Pe(Pr,"classic",co,Na,oe),"Windows NT 4.0":Pe(Pr,"classic",co,Na,oe),"Windows 98":Pe(Pr,"classic",co,"linear-gradient(90deg,#000080,#1084d0)",oe),"Windows 2000":Pe([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",oe),"Windows Me":Pe([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",oe),"Windows XP":Pe([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",oe),"Windows XP Olive":Pe([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",oe),"Windows Vista":Pe([194,209,36,42,91,81,16,8],"aero",90,Nu+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":Pe([210,207,45,45,95,84,14,7],"aero",92,Nu+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":Pe([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",zn),"Windows 10":Pe([213,207,0,0,25,100,0,0],"fluent",97,oe,zn),"Windows 11":Pe([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",oe),"Mac System 1":$i(Du,"system",100,oe,zn,!0),"Mac System 6":$i(Du,"system",100,oe,zn,!0),"Mac System 7":$i([226,226,3,0,100,100,0,0],"system",92,"#ddd",zn,!0),"Mac OS 8":$i([235,240,0,0,100,100,0,0],"platinum",87,Fu,zn,!0),"Mac OS 9 Platinum":$i([234,238,0,0,100,100,0,0],"platinum",87,Fu,zn,!0),"Mac OS X Aqua":$i([215,213,12,12,95,98,5,10],"aqua",96,l2,"#121516",!0),"Mac OS X Brushed":$i([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":$i([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",oe),"DOS ASCII":ao([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:Er([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",oe),"Solaris OpenWindows":Er([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",zn),"Sun NeWS":Er([211,210,0,0,100,100,0,0],"news",96,oe,zn),"OSF/Motif":Er([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",oe),NeXTSTEP:Er([210,210,0,0,100,100,0,0],"nextstep",67,zn,oe),"SGI IRIX":Er([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":lo("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",oe)},h2=Object.keys(ku);var Uu=Object.fromEntries(h2.map(s=>[s,ku[s].glass]));var Pl=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],T6=Ft({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var Bu=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],P6=Ft({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var D6=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...Bu];var F6=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Pl],N6=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Pl,"Retro","Medieval","Film"],Ou=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon"];var u2=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],k6=["Stick",...u2];var f2={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...Uu},U6=Object.keys(f2);function d2(s,t,e){return s<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(s+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(s-1.63-.19*(1-t/6.32))<.69/2+.08}function Hu(s,t,e,n){let i=[],r=n&&us(n),c=n&&!n.riverEnabled&&n.region!=="Power station",a=0,l=0,h=0;for(let f of t){let u=Math.floor(s[f.start+6]),o=u===10?"hemp":u===11?"bamboo":"grass",d=o==="grass"?fs(e,f.x,f.z,o,n,1,void 0,r):fs(e,f.x,f.z,o,n,25,i,r);if(a&&s.copyWithin(h-a,h,d?f.end:f.start),h=f.end,!d){a+=f.end-f.start;continue}f.start-=a,f.end-=a,t[l++]=f;let p=d.x-f.x,m=d.z-f.z,y=d.y-.074,g=y-f.y;f.x+=p,f.z+=m;let b=c&&u===8&&d2(f.x,d.y,f.z);o!=="grass"&&i.push(f);for(let _=f.start;_<f.end;_+=8){let v=s[_+1]-f.y,x=u===8?Math.max(0,1-v*2.4):1;if(u===8&&v<1e-5?(s[_]=f.x+(s[_]+p-f.x)*.32,s[_+1]=d.y-.01,s[_+2]=f.z+(s[_+2]+m-f.z)*.32):(s[_]=s[_]+p*x,s[_+1]=s[_+1]+g,s[_+2]=s[_+2]+m*x),u===10||u===11)s[_+3]=f.x,s[_+4]=y,s[_+5]=f.z;else{b&&(s[_+7]=s[_+7]+8388608);let M=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let T=3;T<=5;T++)s[_+T]=s[_+T]*M}}f.y=y}return a&&s.copyWithin(h-a,h),t.length=l,s.subarray(0,s.length-a)}var Ds=2*Math.PI,zu=[0,1,0],Cl=(s,t)=>Math.sign(s)*Math.abs(s)**t;function p2(s){let t=new Ur(1,s).getAttribute("position"),e=[],n=new Uint16Array(t.count),i=new Map;for(let c=0;c<t.count;c++){let a=[t.getX(c),t.getY(c),t.getZ(c)],l=a.join(","),h=i.get(l);h===void 0&&(h=e.push(a)-1,i.set(l,h)),n[c]=h}let r=e.map(([c,a,l])=>{let h=5*c+3*a,f=4*l,u=9*a+8*l+5*c,o=20*c-12*a;return[.04*Math.sin(h-f),.05*Math.sin(u)+.025*Math.cos(o),.05*Math.cos(u)-.025*Math.sin(o),.04*Math.sin(h+f),.04*Math.cos(h+f)]});return{points:e,indices:n,waves:r,shapes:new Map}}function m2(s,t,e,n){let i=1/(Math.abs(s)+Math.abs(t)+Math.abs(e)),r=e>=0?s*i:(1-Math.abs(t)*i)*(s<0?-1:1),c=e>=0?t*i:(1-Math.abs(s)*i)*(t<0?-1:1);return Math.round((1+c)*31.5)<<18|Math.round((1+r)*31.5)<<12|n}var Vu=new Map;function Gu(s,t=!1,e,n=!1){let i=s.space==="Gorge",r=Ou.indexOf(s.region),c=[],a=r===10&&s.flow===0,l=r>=6||r===1||r===3||r===4,h=Math.round(s.terrainSeed),f=736+r*16493+Math.imul(h,2654435761);function u(){return f=Math.imul(f,1664525)+1013904223>>>0,f/4294967296}let o=s.cityBasin>0||s.citySluice>0,d=t||n,p=o&&!s.foliage?1:d?s.foliage?6:4:s.foliage?19:14,m=e??new Float32Array(p*1024*1024),y=0,g=!1,b=us(s),_=b?.pool,v=o||zi(s),x=B=>er(s.opening,s.bankStart,B),M=s.oreForge,T=t?[0,1,2,3]:n?[0,1,2,4]:[1,2,4,7],S=[],w=[],A=[0,0,0];function C(B){if(y+B<=m.length)return;let G=new Float32Array(Math.max(y+B,m.length*2));G.set(m),m=G}function E(B,G,z,V,Z,j){m[y++]=B[0],m[y++]=B[1],m[y++]=B[2],m[y++]=G,m[y++]=z,m[y++]=V,m[y++]=Z,m[y++]=j}function R(B,G,z,V,Z,j,et){let tt=G[0]-B[0],gt=G[1]-B[1],yt=G[2]-B[2],Ut=z[0]-B[0],ht=z[1]-B[1],Bt=z[2]-B[2],St=gt*Bt-yt*ht,Qt=yt*Ut-tt*Bt,Zt=tt*ht-gt*Ut,ft=1/(Math.sqrt(St*St+Qt*Qt+Zt*Zt)||1);E(B,St*ft,Qt*ft,Zt*ft,V,Z),E(G,St*ft,Qt*ft,Zt*ft,V,j),E(z,St*ft,Qt*ft,Zt*ft,V,et)}function P(B,G,z,V,Z,j,et,tt){C(24),g&&V===0&&(V=.01);let gt=g?-1:1,yt=gt*(typeof Z=="number"?Z:Z[0]),Ut=gt*(typeof Z=="number"?Z:Z[1]),ht=gt*(typeof Z=="number"?Z:Z[2]);if(V>=10&&V<11&&(j=A),!j)return R(B,G,z,V,yt,Ut,ht);et??=j,tt??=et,E(B,j[0],j[1],j[2],V,yt),E(G,et[0],et[1],et[2],V,Ut),E(z,tt[0],tt[1],tt[2],V,ht)}function I(B,G,z,V,Z,j,et=.55,tt=0,gt=(u()-.5)*.6,yt,Ut){if(a&&G>1.4&&z<0||tt===4||tt===5&&i||!yt&&tt===0&&Math.abs(B)>3.1&&z>-2&&z<10.5&&G>.8&&G<4&&V<2.1||tt===0&&z>2&&Math.abs(B)<4.15&&G<.32&&G>=-.12)return;let ht=u()*9,Bt=(.56+.72*u())*(yt==="sill"||yt==="abutment"?-1:1);if(v&&!g)return;let St=b&&!g;if(St&&v0(b,B,z,V,Z,j,gt,x)||M&&!g&&sa(M,B,z))return;if(r===4&&et===.28){let ue=Q0(B,G,z,V,Z,j,gt,ht,Bt,x,d);if(St&&!Nc(b,ue.points,ue.points.length,x))return;for(let[Rn,ln,es,ns]of ue.faces)P(Rn,ln,es,0,ns);return}let Qt=Math.cbrt(V*Z*j),Zt=T[Qt<.19?0:Qt<.6?1:Qt<1.4?2:3],ft=Vu.get(Zt);ft||(ft=p2(Zt),Vu.set(Zt,ft));let{points:de,indices:ne,shapes:yi,waves:Cn}=ft,Oe=yi.get(et);Oe||(Oe=de.map(([ue,Rn,ln])=>[Cl(ue,et),Cl(Rn,et),Cl(ln,et)]),yi.set(et,Oe));let cn=Math.cos(gt),li=Math.sin(gt),ei=tt===0&&!g&&!yt&&Zt>=2,Ns=Math.round(Bt*2048),ks=Math.cos(ht),ho=Math.sin(ht),Us=Math.cos(2*ht),Qi=Math.sin(2*ht);for(let ue=0;ue<de.length;ue++){let[Rn,ln,es]=de[ue],ns=Cn[ue],ka=ns[0]+ns[1]*ks+ns[2]*ho+ns[3]*Us+ns[4]*Qi,Ua=1+ka,is=V*Oe[ue][0]*Ua,uo=Z*Oe[ue][1]*Ua,fo=j*Oe[ue][2]*Ua;S[ue]??=[0,0,0];let ye=S[ue];if(ye[0]=B+cn*is+li*uo,ye[1]=G+cn*uo-li*is,ye[2]=z+fo+is*.09,Ut!==void 0&&ye[1]<-.1){let hi=Math.min(1,(-.1-ye[1])*1.95);ye[1]+=hi*Math.min(0,Ut-ye[1]),ye[0]+=.27*hi*is,ye[2]+=.15*hi*fo}if(ei){let hi=fo?es*es/fo:0,Cr=(is?Rn*Rn/is:0)-.09*hi,po=uo?ln*ln/uo:0;w[ue]=m2(cn*Cr+li*po,cn*po-li*Cr,hi,Ns)}if(yt==="sill"){let hi=Math.max(0,Math.min(1,(ln+.14)/.55)),Cr=hi*hi*(3-2*hi),po=.017*Math.sin(8*B+6*ye[2])+.011*Math.sin(5*ye[0]-2.1*ye[2]),Rl=Math.max(0,Math.min(1,Math.abs(ye[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*ye[0]+ht)+ka),Il=z+1.82*Oe[ue][2]+.03*is+.046*Math.sin(5*ye[0]+ht)+.67*Rl,qu=-Il-3.91+.287*Math.sin(2.86*ye[0])+.172*Math.cos(4.8*ye[0]+ht)+.173*Math.min(1,Math.abs(ye[0]+.72)),Ba=Math.max(0,Math.min(1,qu/.97)),Yu=.283+.09*Math.sin(3*B+ye[2])+.164*Math.cos(1.97*ye[0]+ht)+.63*ka,Zu=Ba*Ba*(3-2*Ba)*Math.max(.103,Yu),ju=or+po+.025*(ln-1)+Rl+Zu;ye[1]+=(ju-ye[1])*Cr,ye[2]+=(Il-ye[2])*Cr}}if(St&&!Nc(b,S,de.length,x))return;C(ne.length*8);let ts=g&&tt===0?.01:tt,Bs=g?-Bt:Bt;for(let ue=0;ue<ne.length;ue+=3){let Rn=ne[ue],ln=ne[ue+1],es=ne[ue+2];R(S[Rn],S[ln],S[es],ts,ei?w[Rn]:Bs,ei?w[ln]:Bs,ei?w[es]:Bs)}}P([-40,-s.depth,-40],[-40,-s.depth,54],[40,-s.depth,54],0,1,zu),P([-40,-s.depth,-40],[40,-s.depth,54],[40,-s.depth,-40],0,1,zu);let L=h*Math.PI*(3-Math.sqrt(5));function F(B,G){let z=s.basin*.5*(.73+G*.064)+Math.max(0,G-6)**1.34,V=Math.sin(B)*z,Z=Math.cos(B)*z+(s.basin-24)*.5;if(b&&Math.abs(V-nt)<b.width+1.2&&Z>b.start-1.2&&Z<b.end+1.2)return[V,-s.depth-.02,Z];let j=Math.sin(.43*V+.19*Z+L)+Math.cos(.52*Z-.17*V)+Math.sin(.25*V+Math.cos(.78*Z)),et=.24*Math.sin(2.56*V+.92*Z)*Math.cos(Z*2.45),tt=.62*Math.sin(.16*V+Math.cos(.11*Z)+L)+.36*Math.cos(.26*Z+.2*V-L),gt=Math.max(0,G-5)*(s.cityTowers>0?Math.max(0,1-s.cityLift/9):1),yt=Math.min(1.2,(G-2.35)*.88)+j*.31+et,Ut=Math.abs(Math.sin(V*.54+Z*.18+.69*j)),ht=gt*(.54+tt*.35+.073*Ut),Bt=Math.sin(4.3*ht+.49*j)*.14,St=gt*(.29+tt*.19)+.38*Math.sin(.59*V+.26*Z+tt),Qt=gt*(.58+.21*tt)+.43*j,Zt=2.6*Math.floor(Qt/2.6)+.24*(Qt%2.6),ft=r===13?Zt+Ut*.22:r===11?St:ht+Bt+(Ut-.5)*.83,de=G===0?-s.depth-.02:yt+ft*Math.min(1,gt*.33);return[V,de,Z]}let N=d?156:336,k=B=>Array.from({length:27},(G,z)=>F(Ds*B/N,z));if(!o){let B=k(0);for(let G=1;G<=N;G++){let z=k(G);for(let V=1;V<z.length;V++)P(B[V-1],B[V],z[V],0,.8),P(z[V],z[V-1],B[V-1],0,.8);B=z}}_&&!_.indoor&&!o&&s.region==="Power station"&&Kc(s,P);let O=s.cityBasin>0?0:y;for(let B=0;B<10;B++){let G=-6.4+B*1.17,z=s.riverEnabled?.96:0,V=s.region==="Power station"?2:0,Z=!s.riverEnabled&&!V;I(G,2.45-z,-5.7-V,1.35,3.26+u()*.38,2.25,.31,0,.04,Z?"abutment":void 0,-s.depth-.18),I(G,or-.75-z-u()*.23,-4.86-V,1.05,.75,1.62,.44,0,.07,Z?"sill":void 0)}for(let B=0;B<28;B++){let G=u()*12-6.8,z=-2.95-u()*.65;I(G,u()*1.1-.3,z,.55+u(),.55+u()*1.25,.35+u()*.65)}for(let B of[-1,1]){for(let G=0;G<54;G++){let z=u()*25-12,V=B*(6.4+u()*4.5+Math.sin(z*.56)*1.1)-.6,Z=(z<0?6.2:2.2)+u()*5+Math.max(0,-z*.37),j=l?Math.max(.12,.45-.04*z):r===5?.6:1,et=s.rockHeight*(r>=6?1.4+2.1*u():r===4?2+u()*12:j*Z),tt=s.rockWidth*(r===4?.56:1+u()*1.8),gt=V*(l?1.2:1)+(s.riverEnabled&&z<-2?3.2*B:0);I(gt,et/2-1,z,tt,et/2+1,r===4?.72:1.2+u(),r===4?.28:.42,0,(u()-.5)*.28+s.rockTilt*B*.45)}for(let G=0;G<78;G++){let z=u()*15-4,V=B*(4.8+u()*2.4+Math.sin(z*.67)*.8)-.55,Z=u()*1.6+.22,j=u()*Z*1.35;I(V,j*.34-.13,z,Z,j,Z*.86)}for(let G=0;G<95;G++){let z=u()*12-2,V=B*(3+u()*2+Math.sin(z*.7))-.6,Z=u()**3*.56+.06;I(V,-.08,z,Z,Z*.72,Z*.87,.69)}}for(let B=0;B<280;B++){let G=.1+u()**2*.58,z=u()*13-7,V=-s.depth+G*(.07+u()*.32);I(z,V,u()*15-3,G,G*.85,G,.78)}I(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),I(2.15,.32,-1.72,.96,1.07,1.12,.62),I(-3.8,.05,6.7,1.44,.76,1.32),I(3.35,.02,5.95,1.64,.91,1.42),I(-2.72,-.1,6.32,.65,.47,.65),I(s.region==="Cavern"?3.62:1.6,s.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let B=0;B<50;B++){let G=Ds*B/50,z=32+u()*24,V=8+u()*12+Math.sin(G*6)*6;I(Math.cos(G)*z,V*.23,Math.sin(G)*z,9,V*.8,10,.83,4)}for(let B=0;B<25;B++){let G=u()*1.3+.2;I(u()*25-12,7+u()*6,u()*18-12,G,G*.83,G,.6,5)}for(let B of[-1,1])for(let G=0;G<60;G++){let z=u()*9.2-7.5,V=B*(4.83+u()*1.86)-.77,Z=.35+u()*1.14,j=u()*(l?2.4:6.95);I(V,j,z,Z,.48+u(),Z*1.17,.5,0,B*(u()-.22))}let U=h&&s.riverEnabled?.95:0,X=s.region==="Power station"?1.24:0,W=!s.riverEnabled&&!X?"abutment":void 0;if(I(1.08,4.86-U-X,-3.34-X,.65,1.55,.54,.47,0,void 0,W),I(-1.64,5.99-U-X,-3.46-X,.42,.53,.49,.58,0,void 0,W),I(-3.84,.96,-3.03,.74,1.93,.81,.48),s.region==="Redwall canyon")for(let B of[-1,1])for(let G=0;G<12;G++){let z=-13+G*2.57,V=B*(7.12+1.26*Math.sin(G*1.75+B)+Math.max(z,0)*.49),Z=Math.max(2,Math.round(s.rockHeight*(7+Math.sin(3.5+B*G*1.09)*2-Math.max(z,0)*.36)));for(let j=0;j<Z;j++){let et=(2.26-1.12*j/Z)*s.rockWidth;I(V+B*(.18*j+s.rockTilt),j*1.28-.34,z,et,1.11,2.27,.42,0,.037*B,"foundation")}}if(!b&&!v&&(K0(s,P,t),T0(s,P,t),eh(s,P,t)),r===3)for(let B=0;B<95;B++){let G=B/94*Math.PI,z=8,V=u()*2-2;I(-.78+Math.cos(G)*6.8,Math.sin(G)*z+1.35,V,.8+u()*1.8,.68+u()*1.35,1+u(),.48,6)}for(let B=10.7;B<s.basin-10;B+=1.36)for(let G of[-1,1]){let z=4.7+.75*Math.sin(B*.78);I(G*z,-.27,B,1.45,.66+u()*.8,1.62,.58),I(G*(z+2.2),.01,B,2.6,1.44+u()*1.3,2.55,.59)}for(let B=-5;B<=5;B++)I(B*1.25,-.35,s.basin-12.5+u(),1.7,1.16+u()*.82,1.5,.59);let J=y;if(s.altar){let B=f,G=-.52,z=3.14;I(G,-.42,z,1.59,.67,1.25,.36,0,-.024);for(let V=0;V<17;V++){let Z=Ds*(V+u()*.5)/17,j=.23+u()*.37,et=G+Math.cos(Z)*1.46,tt=z+Math.sin(Z)*1.21;I(et,-.23,tt,j,.31+u()*.23,j*.86,.42),I(et+.24*Math.cos(Z),-.17,tt+.24*Math.sin(Z),.19,.22,.26)}f=B,z0(s,P)}let $=f;if(s.fire){I(We.x,-.24,We.z,1.12,.69,1,.38,0,0);for(let B=0;B<13;B++){let G=Ds*B/13;I(We.x+Math.cos(G)*.65,.49,We.z+Math.sin(G)*.65,.23,.17,.2,.68)}}if(f=$,!_&&s.region==="Power station"){Kc(s,P);for(let B of[-1,1])I(-.72+B*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,B*.15),I(-.72+B*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,B*.11);f=$}let st=6.125,Tt=6.25,Xt=6.375,ae=6.4375;function $t(B,G,z,V,Z,j){P(B,G,z,Z,j),P(B,z,V,Z,j)}function we(B,G,z,V,Z,j,et=1,tt=6){let gt=(ht,Bt)=>[[B-z*Bt,ht,G+V*Bt],[B+z*Bt,ht,G+V*Bt],[B+z*Bt,ht,G-V*Bt],[B-z*Bt,ht,G-V*Bt]],yt=gt(Z,1),Ut=gt(j,et);for(let ht=0;ht<4;ht++){let Bt=(ht+1)%4;$t(yt[ht],yt[Bt],Ut[Bt],Ut[ht],tt,.93)}$t(Ut[0],Ut[1],Ut[2],Ut[3],Z<0?4:tt,.97),Z>0&&$t(yt[3],yt[2],yt[1],yt[0],tt,.71)}if(s.region==="Pyramids"){let B=f;for(let[G,z,V]of[[-8.8,-17.8,14.1],[9.4,-14,11.25],[1.1,-32,19.1]]){let Z=V*s.monumentHeight,j=G*s.monumentSpacing,et=Z/s.tiers,tt=.78*V/s.tiers,gt=Math.max(1,Math.round(s.tiers*.069));for(let yt=0;yt<4;yt++){let Ut=.54+yt*Math.PI*.5,ht=Math.sin(Ut),Bt=Math.cos(Ut),St=(Zt,ft,de)=>[j+ht*de+Bt*Zt,ft,z+Bt*de-ht*Zt],Qt=tt*s.tiers;P([j,.05,z],St(-Qt,.05,Qt),St(Qt,.05,Qt),4,.8);for(let Zt=0;Zt<s.tiers;Zt++){let ft=(s.tiers-Zt)*tt,de=et*Zt,ne=de+et;if(s.tiers-Zt<=gt){P(St(-ft,de,ft),St(ft,de,ft),[j,Z,z],Tt,1);break}let yi=Zt===0?-s.depth-.2:de;$t(St(-ft,yi,ft),St(ft,yi,ft),St(ft,ne,ft),St(-ft,ne,ft),st,.72);let Cn=ft-tt;Cn===0?P(St(-ft,ne,ft),St(ft,ne,ft),[j,ne,z],Tt,.96):$t(St(-ft,ne,ft),St(ft,ne,ft),St(Cn,ne,Cn),St(-Cn,ne,Cn),st,.96);let Oe=Math.ceil(2*ft/(t?2.25:1.03)),cn=Zt%2*.45,li=-ft;for(let ei=1;ei<=Oe;ei++){let Ns=ei===Oe?ft:-ft+2*ft*(ei-cn)/Oe,ks=Math.min(.135,tt*.56)*(.44+.56*u()),ho=ne-et*(.02+.09*u()),Us=.77+.38*u(),Qi=li+.007,ts=Ns-.007,Bs=St(Qi,de,ft+ks),ue=St(ts,de,ft+ks),Rn=St(ts,ho,ft+ks*.89),ln=St(Qi,ho,ft+ks*.89);$t(Bs,ue,Rn,ln,ae,Us),$t(ln,Rn,St(ts,ne,ft),St(Qi,ne,ft),ae,Us),$t(St(Qi,de,ft),Bs,ln,St(Qi,ne,ft),ae,Us),$t(ue,St(ts,de,ft),St(ts,ne,ft),Rn,ae,Us),li=Ns}}}}for(let G of[-1,1]){let z=-.72+G*6.04;we(z,-4.15,1.06,1.12,-s.depth-.1,4.63,.88),G===1&&hs(P,"ship",(V,Z,j)=>{let et=4.04+Z,tt=1-.12*((et+s.depth+.1)/(4.73+s.depth));return[z+V,et,-4.15+1.12*tt+j]}),we(z,-4.15,.96,1.03,4.63,4.94,1.07,Xt),we(z,-4.15,.67,.67,4.94,5.21,.92),we(z,-4.15,.42,.42,5.21,8.06,.67,Xt),we(z,-4.15,.282,.282,8.06,8.64,.01,Tt);for(let V=0;V<5;V++){let Z=z+G*(1.68+V*1.43),j=4.18-V*.58+u()*.22;we(Z,-4.4,.72,1.21,-s.depth-.1,j,.97),we(Z,-4.4,.75,1.25,j,j+.18,.97,Xt)}}f=B}if(s.region==="Ancient ruins"){mh(s,P);for(let B=0;B<4923;B++)u()}b&&(y=J);let Pn=y;v&&(y=s.cityBasin>0?0:O);let ti=or+.08,pn=-.72,Je=-3.26;if(s.riverEnabled&&!s.cityBasin){g=!0;let B=d?66:126,G=d?36:72,z=j=>{let et=26*j/B,tt=[];for(let gt=-G;gt<=G;gt++){let yt=Math.abs(gt)/G,Ut=yt<.5?yt*10:5+(yt-.5)*32,ht=pn+Math.sign(gt)*Ut,Bt=Je-et,St=kc(ht,Bt);tt.push([ht,St,Bt])}return tt},V=z(0),Z=([j,,et])=>[j,-s.depth-4,et-.56];for(let j=1;j<V.length;j++){let et=V[j-1],tt=V[j];P(et,Z(et),tt,0,.68),P(tt,Z(et),Z(tt),0,.68)}for(let j=1;j<=B;j++){let et=z(j);for(let tt=1;tt<et.length;tt++){let gt=V[tt-1],yt=V[tt],Ut=et[tt-1],ht=et[tt];P(gt,yt,Ut,0,.84),P(Ut,yt,ht,0,.84)}V=et}for(let j of[-1,1]){for(let et=0;et<11;et++){let tt=pn+j*(3.83+.81*et),gt=2.1+1.34*u();I(tt,ti-gt-u()*1.5,Je,.72+u(),gt,.69+u(),.42)}for(let et=0;et<(t?54:146);et++){let tt=.09+u()**2*.72,gt=pn+j*(2.86+u()**2*2.36);I(gt,ti-tt*.39,Je-u()*23,tt,tt*.85,tt*1.22,.57)}for(let et=0;et<16;et++){let tt=.65+u()*1.1,gt=pn+j*(4.4+u()*3.14);I(gt,ti-tt*.92,Je-u()*24,tt,tt*1.43,tt*1.24,.46)}}g=!1}let rn=y;Zh(s,P,t),tu(s,P,t),xu(s,P,t),wu(s,P,t),Ru(s,P,t),Lu(s,P,t);let on=y;Ch(s,P,t);let At=Lh(s,P,t),Ot=y/8;function he(){let{opening:B,bankStart:G}=s;for(let z=O;B!==1&&z<y&&(!v&&z===J&&(z=Pn),z===rn&&(z=Ot*8),!(z>=y));z+=8){let V=m[z],Z=m[z+2];if(Math.abs(V)>35)continue;let j=er(B,G,Z);m[z]=V*j,Math.floor(m[z+6])===10&&(m[z+3]=m[z+3]*j)}}let ve,Be=()=>({vertices:m.subarray(0,y),solidCount:Ot,roots:c,branches:ve,architecture:{start:rn/8,end:on/8}});if(!s.foliage)return he(),Be();let{blade:Ce,stem:an}=Y0(P,t),gi=d?2:3,Fs=(B,G,z,V,Z,j,et)=>{Ce(B,G,z,V,Z,j,et,.3*V,gi),Ce(B,G+2.1,.12+.32*V+z,.48*V,Z,j,et*.92,1.6*V,gi+1)};if(s.riverEnabled&&!s.cityBasin){g=!0;let B=d?Ce:Fs;for(let G of[-1,1])for(let z=0;z<(t?58:142);z++){let V=pn+G*(3.08+u()*1.4),Z=Je-u()*23,j=8+u()*.98;for(let et=0;et<13;et++){let tt=V+u()*.22,gt=Z+u()*.22,yt=[tt,kc(tt,gt)-.114,gt],Ut=y;B(yt,u()*Ds,.12+u()*.24,.16+u()*.64,.008,j,.81);for(let ht=Ut;ht<y;ht+=8){let Bt=m[ht+1]-yt[1],St=1+Math.max(0,Bt-.085);for(let Qt=3;Qt<=5;Qt++)m[ht+Qt]=m[ht+Qt]*St}}}g=!1}f=318271+r*8071+Math.imul(h,2654435761);for(let B=0;B<145;B++){let G=B%2===0?-1:1,z=u()*11.6-3.3,V=G*(3.76+u()*1.35+Math.sin(z*.65)*.53)-.57;if(s.fire&&Math.hypot(We.x-V,We.z-z)<1.65)continue;let Z=u()*.62-.06,j=.45+u(),et=zr(u()*.95,V,z,s.plantLayout);for(let tt=0;tt<23;tt++){let gt=.38+u()*.87,yt=u()*Ds,Ut=y,ht=[V+u()*.4,Z,z+u()*.4],Bt=.095+u()*.23,St=.0045+u()*.0045,Qt=nr(s,ht[0],ht[2]);if(b&&Math.abs(Qt-nt)<b.width&&ht[2]>b.start&&ht[2]<b.end){if(tt%8===0)for(let Zt=0;Zt<21;Zt++)u();continue}if(Fs(ht,yt,Bt,gt,St,8+et,j),tt%8===0){let ft=gt+.24,de=tt%16===0;de&&Ce(ht,yt,.27,ft,.0028,8+et,j,0,3);for(let ne=0;ne<7;ne++){let yi=u()-.5,Cn=.12+u()*.15,Oe=.14+u()*.27,cn=1-.3*(1-ne/7)/ft,li=.27*cn*(.39+.61*cn),ei=[ht[0]+li*Math.cos(yt),Z+ft*cn,ht[2]+li*Math.sin(yt)];if(de)for(let Ns of[0,1])Ce(ei,yt+ne*2.4+Ns*2.8+yi,Cn*.38,Oe*.46,.003,9+et,j,.06,gi)}}c.push({x:Qt,y:Z,z:ht[2],start:Ut,end:y})}}if(r===5)for(let B of[-1,1])for(let G=0;G<20;G++){let z=u()*7-4.2,V=B*(3.71+u()*1.58)-.73,Z=u()*4.65+6.13,j=y;an([V,0,z],Z,.067,11.01,13,0);for(let et=1;et<=13;et++){let tt=[V,et/13*Z,z],gt=et*3.46+G*2.4;for(let yt=0;yt<8;yt++){let Ut=gt+(u()-.5)*2.4+(yt>5?Math.PI:0),ht=.18+u()*.53,Bt=u()*.52-ht*.35;yt<4+(G*7+et*3)%5&&Ce(tt,Ut,ht,Bt,.023+ht*.027,11.01,.72+ht*.4,.51,4)}}c.push({start:j,end:y,x:nr(s,V,z),y:0,z})}he();for(let B=0;B<(t?11:38);B++){f=1288+r*1237+Math.imul(h,2654435761)+Math.imul(B+1,2246822507);let G=B%2===0?-1:1,z=s.plantLayout==="Cultivated",V=z?7.83-Math.floor(B/2)*.55+.062*u():B<4?6.32+B*.27:u()*9-2,Z=z?G*(3.73+.08*u())-.52:B<4?(G<0?-3.92:2.85)+.25*u():G*(3.27+u()*.92)-.51,j=nr(s,Z,V);if(s.fire&&Math.hypot(j-We.x,V-We.z)<2)continue;let et=Math.max(.16,s.basin/256)*4.23;if(b&&Math.abs(j-nt)<b.width-et&&V>b.start+et&&V<b.end-et)continue;let tt=B<4?.43:.04+u()*.51,gt=10+(B<4?B*.11+.02:zr(u(),j,V,s.plantLayout)),yt=B<4?1.55+u()*.35:.92+u()*.89,Ut=y;if(A=[j,tt,V],s.hempForm!=="Classic fans"){J0(s.hempForm,A,gt,yt,u,P,Ce,t),c.push({x:j,y:tt,z:V,start:Ut,end:y});continue}let ht=t?16:28;an(A,yt,.013,gt,ht,.19);let Bt=u()*Ds;for(let St=0;St<ht;St++){let Qt=St/ht,Zt=Bt+St*2.4,ft=[j,tt+yt*(.19+Qt*.81),V],de=.13+(1-Qt)*.31,ne=.05+u()*.14;Ce(ft,Zt,de,ne,.005,gt,.6,.06);let yi=[j+de*Math.cos(Zt),ft[1]+ne,V+de*Math.sin(Zt)],Cn=(.25+u()*.22)*(1.3-.48*Qt);for(let Oe=-3;Oe<=3;Oe++){let cn=1-Math.abs(Oe)*.192;Ce(yi,Zt+Oe*.41,Cn*cn,Cn*cn*(Qt*.54-.47),.029*cn,gt,.54+u()*.53,.25+.2*cn*Cn,t?4:8)}}c.push({x:j,y:tt,z:V,start:Ut,end:y})}if(Ic(s)){Lc(m.subarray(0,rn),s,t,P);let B=(Ot-At)*8;on<B&&Lc(m.subarray(on,B),s,t,P)}if(Fc(s)){let B=G0(m.subarray(0,Ot*8),s,t);ve=q0(B,t,P)}return Be()}function Wu(s,t=!1,e,n=!1){let{vertices:i,solidCount:r,roots:c,architecture:a,branches:l}=Gu(s,t,e,n),h=!t&&s.space==="Gorge"&&!s.riverEnabled&&s.region!=="Power station",f=new oa(i,r,s.basin,s.depth,h);f.branches=l;let u=k0(s,f),o=Hu(i,c,f,s),d=o.length/8,p=[];for(let y=c.length-1;y>=0;y--){let g=c[y],b=o[g.start+6];if(Math.floor(b)!==10)break;let _=g.start/8,v=g.end/8;v===d&&(d=_),p.push({first:_,end:v,threshold:b-10})}let m=O0(o,a.start);return{vertices:o,solidCount:r,withoutHemp:d,hemp:p.reverse(),architecture:{...a,bounds:m},terrain:f,field:u}}var Xu;self.onmessage=({data:s})=>{if("scans"in s)return N0(s.scans);let{vertices:t,solidCount:e,withoutHemp:n,hemp:i,architecture:r,terrain:c,field:a}=Wu(s.settings,s.miniature,Xu,s.compact);Xu=s.compact?void 0:new Float32Array(t.buffer);let l=s.compact?t:t.slice();self.postMessage({id:s.id,vertices:l,solidCount:e,withoutHemp:n,hemp:i,architecture:r,heights:c.heights,face:c.face,branches:c.branches,field:a},{transfer:[l.buffer,r.bounds.buffer,c.heights.buffer,a.values.buffer,...c.face?[c.face.buffer]:[]]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
