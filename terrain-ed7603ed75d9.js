"use strict";(()=>{var hm=Object.create;var Au=Object.defineProperty;var um=Object.getOwnPropertyDescriptor;var fm=Object.getOwnPropertyNames;var dm=Object.getPrototypeOf,pm=Object.prototype.hasOwnProperty;var mm=(n,t)=>()=>{try{return t||n((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var gm=(n,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of fm(t))!pm.call(n,r)&&r!==e&&Au(n,r,{get:()=>t[r],enumerable:!(i=um(t,r))||i.enumerable});return n};var bm=(n,t,e)=>(e=n!=null?hm(dm(n)):{},gm(t||!n||!n.__esModule?Au(e,"default",{value:n,enumerable:!0}):e,n));var ud=mm(()=>{"use strict"});var Hu=1;var Gu=3;var el=0,nl=1,il=2,rl=3,ol=4,sl=5,al=6,cl=7,Wu=0,qu=1,Xu=2;var vl=1,Sl=2,_l=3,wl=4,Al=5,Tl=6,Pl=7;var El=300;var Yu=302;var ll=1e3,ra=1001,hl=1002;var ju=1006;var Zu=1008;var Ju=1009;var Ku=1015;var $u=1023;var sa=2300,p0=2301,u0=2302,ul=2303,fl=2400,dl=2401,pl=2402;var Rl="",Ti="srgb",ml="srgb-linear",gl="linear",f0="srgb";var Qu=35044;var oa=2e3,m0=2001;function xm(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function ym(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function bl(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var Tu={},g0=null;function tf(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function dn(...n){n=tf(n);let t="THREE."+n.shift();if(g0)g0("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function Xe(...n){n=tf(n);let t="THREE."+n.shift();if(g0)g0("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function d0(...n){let t=n.join(" ");t in Tu||(Tu[t]=!0,dn(...n))}var Mm={[el]:el,[il]:al,[ol]:ol,[rl]:sl,[nl]:nl,[al]:il,[cl]:cl,[sl]:rl},xo=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let o=r.indexOf(e);o!==-1&&r.splice(o,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let o=0,a=r.length;o<a;o++)r[o].call(this,t);t.target=null}}},Un=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var c5=Math.PI/180,vm=180/Math.PI;function N0(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Un[n&255]+Un[n>>8&255]+Un[n>>16&255]+Un[n>>24&255]+"-"+Un[t&255]+Un[t>>8&255]+"-"+Un[t>>16&15|64]+Un[t>>24&255]+"-"+Un[e&63|128]+Un[e>>8&255]+"-"+Un[e>>16&255]+Un[e>>24&255]+Un[i&255]+Un[i>>8&255]+Un[i>>16&255]+Un[i>>24&255]).toLowerCase()}function de(n,t,e){return Math.max(t,Math.min(e,n))}function Sm(n,t){return(n%t+t)%t}function Hc(n,t,e){return(1-e)*n+e*t}function Cl(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function _m(n,t){if(t.constructor===Float32Array)return n;let e=Cl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function wm(n,t){if(t.constructor===Float32Array)return n;let e=Cl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}var pn=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(de(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),o=this.x-t.x,a=this.y-t.y;return this.x=o*i-a*r+t.x,this.y=o*r+a*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},pr=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,o,a,s){let l=i[r+0],h=i[r+1],u=i[r+2],f=i[r+3],c=o[a+0],d=o[a+1],p=o[a+2],m=o[a+3];if(f!==m||l!==c||h!==d||u!==p){let b=l*c+h*d+u*p+f*m;b<0&&(c=-c,d=-d,p=-p,m=-m,b=-b);let x=1-s;if(b<.9995){let g=Math.acos(b),y=Math.sin(g);x=Math.sin(x*g)/y,s=Math.sin(s*g)/y,l=l*x+c*s,h=h*x+d*s,u=u*x+p*s,f=f*x+m*s}else{l=l*x+c*s,h=h*x+d*s,u=u*x+p*s,f=f*x+m*s;let g=1/Math.sqrt(l*l+h*h+u*u+f*f);l*=g,h*=g,u*=g,f*=g}}t[e]=l,t[e+1]=h,t[e+2]=u,t[e+3]=f}static multiplyQuaternionsFlat(t,e,i,r,o,a){let s=i[r],l=i[r+1],h=i[r+2],u=i[r+3],f=o[a],c=o[a+1],d=o[a+2],p=o[a+3];return t[e]=s*p+u*f+l*d-h*c,t[e+1]=l*p+u*c+h*f-s*d,t[e+2]=h*p+u*d+s*c-l*f,t[e+3]=u*p-s*f-l*c-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,o=t._z,a=t._order,s=Math.cos,l=Math.sin,h=s(i/2),u=s(r/2),f=s(o/2),c=l(i/2),d=l(r/2),p=l(o/2);switch(a){case"XYZ":this._x=c*u*f+h*d*p,this._y=h*d*f-c*u*p,this._z=h*u*p+c*d*f,this._w=h*u*f-c*d*p;break;case"YXZ":this._x=c*u*f+h*d*p,this._y=h*d*f-c*u*p,this._z=h*u*p-c*d*f,this._w=h*u*f+c*d*p;break;case"ZXY":this._x=c*u*f-h*d*p,this._y=h*d*f+c*u*p,this._z=h*u*p+c*d*f,this._w=h*u*f-c*d*p;break;case"ZYX":this._x=c*u*f-h*d*p,this._y=h*d*f+c*u*p,this._z=h*u*p-c*d*f,this._w=h*u*f+c*d*p;break;case"YZX":this._x=c*u*f+h*d*p,this._y=h*d*f+c*u*p,this._z=h*u*p-c*d*f,this._w=h*u*f-c*d*p;break;case"XZY":this._x=c*u*f-h*d*p,this._y=h*d*f-c*u*p,this._z=h*u*p+c*d*f,this._w=h*u*f+c*d*p;break;default:dn("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],o=e[8],a=e[1],s=e[5],l=e[9],h=e[2],u=e[6],f=e[10],c=i+s+f;if(c>0){let d=.5/Math.sqrt(c+1);this._w=.25/d,this._x=(u-l)*d,this._y=(o-h)*d,this._z=(a-r)*d}else if(i>s&&i>f){let d=2*Math.sqrt(1+i-s-f);this._w=(u-l)/d,this._x=.25*d,this._y=(r+a)/d,this._z=(o+h)/d}else if(s>f){let d=2*Math.sqrt(1+s-i-f);this._w=(o-h)/d,this._x=(r+a)/d,this._y=.25*d,this._z=(l+u)/d}else{let d=2*Math.sqrt(1+f-i-s);this._w=(a-r)/d,this._x=(o+h)/d,this._y=(l+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(de(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,o=t._z,a=t._w,s=e._x,l=e._y,h=e._z,u=e._w;return this._x=i*u+a*s+r*h-o*l,this._y=r*u+a*l+o*s-i*h,this._z=o*u+a*h+i*l-r*s,this._w=a*u-i*s-r*l-o*h,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,o=t._z,a=t._w,s=this.dot(t);s<0&&(i=-i,r=-r,o=-o,a=-a,s=-s);let l=1-e;if(s<.9995){let h=Math.acos(s),u=Math.sin(h);l=Math.sin(l*h)/u,e=Math.sin(e*h)/u,this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),o=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),o*Math.sin(e),o*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},tt=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Pu.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Pu.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[3]*i+o[6]*r,this.y=o[1]*e+o[4]*i+o[7]*r,this.z=o[2]*e+o[5]*i+o[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=t.elements,a=1/(o[3]*e+o[7]*i+o[11]*r+o[15]);return this.x=(o[0]*e+o[4]*i+o[8]*r+o[12])*a,this.y=(o[1]*e+o[5]*i+o[9]*r+o[13])*a,this.z=(o[2]*e+o[6]*i+o[10]*r+o[14])*a,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,o=t.x,a=t.y,s=t.z,l=t.w,h=2*(a*r-s*i),u=2*(s*e-o*r),f=2*(o*i-a*e);return this.x=e+l*h+a*f-s*u,this.y=i+l*u+s*h-o*f,this.z=r+l*f+o*u-a*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*r,this.y=o[1]*e+o[5]*i+o[9]*r,this.z=o[2]*e+o[6]*i+o[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this.z=de(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this.z=de(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,o=t.z,a=e.x,s=e.y,l=e.z;return this.x=r*l-o*s,this.y=o*a-i*l,this.z=i*s-r*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Gc.copy(this).projectOnVector(t),this.sub(Gc)}reflect(t){return this.sub(Gc.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(de(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Gc=new tt,Pu=new pr,ae=class{static{this.prototype.isMatrix3=!0}constructor(t,e,i,r,o,a,s,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,a,s,l,h)}set(t,e,i,r,o,a,s,l,h){let u=this.elements;return u[0]=t,u[1]=r,u[2]=s,u[3]=e,u[4]=o,u[5]=l,u[6]=i,u[7]=a,u[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,a=i[0],s=i[3],l=i[6],h=i[1],u=i[4],f=i[7],c=i[2],d=i[5],p=i[8],m=r[0],b=r[3],x=r[6],g=r[1],y=r[4],v=r[7],M=r[2],S=r[5],w=r[8];return o[0]=a*m+s*g+l*M,o[3]=a*b+s*y+l*S,o[6]=a*x+s*v+l*w,o[1]=h*m+u*g+f*M,o[4]=h*b+u*y+f*S,o[7]=h*x+u*v+f*w,o[2]=c*m+d*g+p*M,o[5]=c*b+d*y+p*S,o[8]=c*x+d*v+p*w,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],a=t[4],s=t[5],l=t[6],h=t[7],u=t[8];return e*a*u-e*s*h-i*o*u+i*s*l+r*o*h-r*a*l}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],a=t[4],s=t[5],l=t[6],h=t[7],u=t[8],f=u*a-s*h,c=s*l-u*o,d=h*o-a*l,p=e*f+i*c+r*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=f*m,t[1]=(r*h-u*i)*m,t[2]=(s*i-r*a)*m,t[3]=c*m,t[4]=(u*e-r*l)*m,t[5]=(r*o-s*e)*m,t[6]=d*m,t[7]=(i*l-h*e)*m,t[8]=(a*e-i*o)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,o,a,s){let l=Math.cos(o),h=Math.sin(o);return this.set(i*l,i*h,-i*(l*a+h*s)+a+t,-r*h,r*l,-r*(-h*a+l*s)+s+e,0,0,1),this}scale(t,e){return d0("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Wc.makeScale(t,e)),this}rotate(t){return d0("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Wc.makeRotation(-t)),this}translate(t,e){return d0("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Wc.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Wc=new ae,Eu=new ae().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Ru=new ae().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Am(){let n={enabled:!0,workingColorSpace:ml,spaces:{},convert:function(r,o,a){return this.enabled===!1||o===a||!o||!a||(this.spaces[o].transfer===f0&&(r.r=fr(r.r),r.g=fr(r.g),r.b=fr(r.b)),this.spaces[o].primaries!==this.spaces[a].primaries&&(r.applyMatrix3(this.spaces[o].toXYZ),r.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===f0&&(r.r=as(r.r),r.g=as(r.g),r.b=as(r.b))),r},workingToColorSpace:function(r,o){return this.convert(r,this.workingColorSpace,o)},colorSpaceToWorking:function(r,o){return this.convert(r,o,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===Rl?gl:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,o=this.workingColorSpace){return r.fromArray(this.spaces[o].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,o,a){return r.copy(this.spaces[a].fromXYZ).multiply(this.spaces[o].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[ml]:{primaries:t,whitePoint:i,transfer:gl,toXYZ:Eu,fromXYZ:Ru,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ti},outputColorSpaceConfig:{drawingBufferColorSpace:Ti}},[Ti]:{primaries:t,whitePoint:i,transfer:f0,toXYZ:Eu,fromXYZ:Ru,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ti}}}),n}var Ai=Am();function fr(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function as(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var $o,b0=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{$o===void 0&&($o=bl("canvas")),$o.width=t.width,$o.height=t.height;let r=$o.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=$o}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=bl("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),o=r.data;for(let a=0;a<o.length;a++)o[a]=fr(o[a]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(fr(e[i]/255)*255):e[i]=fr(e[i]);return{data:e,width:t.width,height:t.height}}else return dn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Tm=0,x0=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Tm++}),this.uuid=N0(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let o;if(Array.isArray(r)){o=[];for(let a=0,s=r.length;a<s;a++)r[a].isDataTexture?o.push(qc(r[a].image)):o.push(qc(r[a]))}else o=qc(r);i.url=o}return e||(t.images[this.uuid]=i),i}};function qc(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?b0.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(dn("Texture: Unable to serialize Texture."),{})}var Pm=0,Xc=new tt,cs=class n extends xo{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=ra,r=ra,o=ju,a=Zu,s=$u,l=Ju,h=n.DEFAULT_ANISOTROPY,u=Rl){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Pm++}),this.uuid=N0(),this.name="",this.source=new x0(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=o,this.minFilter=a,this.anisotropy=h,this.format=s,this.internalFormat=null,this.type=l,this.offset=new pn(0,0),this.repeat=new pn(1,1),this.center=new pn(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ae,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Xc).x}get height(){return this.source.getSize(Xc).y}get depth(){return this.source.getSize(Xc).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){dn(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){dn(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==El)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case ll:t.x=t.x-Math.floor(t.x);break;case ra:t.x=t.x<0?0:1;break;case hl:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case ll:t.y=t.y-Math.floor(t.y);break;case ra:t.y=t.y<0?0:1;break;case hl:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};cs.DEFAULT_IMAGE=null;cs.DEFAULT_MAPPING=El;cs.DEFAULT_ANISOTROPY=1;var xl=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=this.w,a=t.elements;return this.x=a[0]*e+a[4]*i+a[8]*r+a[12]*o,this.y=a[1]*e+a[5]*i+a[9]*r+a[13]*o,this.z=a[2]*e+a[6]*i+a[10]*r+a[14]*o,this.w=a[3]*e+a[7]*i+a[11]*r+a[15]*o,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,o,l=t.elements,h=l[0],u=l[4],f=l[8],c=l[1],d=l[5],p=l[9],m=l[2],b=l[6],x=l[10];if(Math.abs(u-c)<.01&&Math.abs(f-m)<.01&&Math.abs(p-b)<.01){if(Math.abs(u+c)<.1&&Math.abs(f+m)<.1&&Math.abs(p+b)<.1&&Math.abs(h+d+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let y=(h+1)/2,v=(d+1)/2,M=(x+1)/2,S=(u+c)/4,w=(f+m)/4,_=(p+b)/4;return y>v&&y>M?y<.01?(i=0,r=.707106781,o=.707106781):(i=Math.sqrt(y),r=S/i,o=w/i):v>M?v<.01?(i=.707106781,r=0,o=.707106781):(r=Math.sqrt(v),i=S/r,o=_/r):M<.01?(i=.707106781,r=.707106781,o=0):(o=Math.sqrt(M),i=w/o,r=_/o),this.set(i,r,o,e),this}let g=Math.sqrt((b-p)*(b-p)+(f-m)*(f-m)+(c-u)*(c-u));return Math.abs(g)<.001&&(g=1),this.x=(b-p)/g,this.y=(f-m)/g,this.z=(c-u)/g,this.w=Math.acos((h+d+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this.z=de(this.z,t.z,e.z),this.w=de(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this.z=de(this.z,t,e),this.w=de(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Kn=class n{static{this.prototype.isMatrix4=!0}constructor(t,e,i,r,o,a,s,l,h,u,f,c,d,p,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,a,s,l,h,u,f,c,d,p,m,b)}set(t,e,i,r,o,a,s,l,h,u,f,c,d,p,m,b){let x=this.elements;return x[0]=t,x[4]=e,x[8]=i,x[12]=r,x[1]=o,x[5]=a,x[9]=s,x[13]=l,x[2]=h,x[6]=u,x[10]=f,x[14]=c,x[3]=d,x[7]=p,x[11]=m,x[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/Qo.setFromMatrixColumn(t,0).length(),o=1/Qo.setFromMatrixColumn(t,1).length(),a=1/Qo.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*o,e[5]=i[5]*o,e[6]=i[6]*o,e[7]=0,e[8]=i[8]*a,e[9]=i[9]*a,e[10]=i[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,o=t.z,a=Math.cos(i),s=Math.sin(i),l=Math.cos(r),h=Math.sin(r),u=Math.cos(o),f=Math.sin(o);if(t.order==="XYZ"){let c=a*u,d=a*f,p=s*u,m=s*f;e[0]=l*u,e[4]=-l*f,e[8]=h,e[1]=d+p*h,e[5]=c-m*h,e[9]=-s*l,e[2]=m-c*h,e[6]=p+d*h,e[10]=a*l}else if(t.order==="YXZ"){let c=l*u,d=l*f,p=h*u,m=h*f;e[0]=c+m*s,e[4]=p*s-d,e[8]=a*h,e[1]=a*f,e[5]=a*u,e[9]=-s,e[2]=d*s-p,e[6]=m+c*s,e[10]=a*l}else if(t.order==="ZXY"){let c=l*u,d=l*f,p=h*u,m=h*f;e[0]=c-m*s,e[4]=-a*f,e[8]=p+d*s,e[1]=d+p*s,e[5]=a*u,e[9]=m-c*s,e[2]=-a*h,e[6]=s,e[10]=a*l}else if(t.order==="ZYX"){let c=a*u,d=a*f,p=s*u,m=s*f;e[0]=l*u,e[4]=p*h-d,e[8]=c*h+m,e[1]=l*f,e[5]=m*h+c,e[9]=d*h-p,e[2]=-h,e[6]=s*l,e[10]=a*l}else if(t.order==="YZX"){let c=a*l,d=a*h,p=s*l,m=s*h;e[0]=l*u,e[4]=m-c*f,e[8]=p*f+d,e[1]=f,e[5]=a*u,e[9]=-s*u,e[2]=-h*u,e[6]=d*f+p,e[10]=c-m*f}else if(t.order==="XZY"){let c=a*l,d=a*h,p=s*l,m=s*h;e[0]=l*u,e[4]=-f,e[8]=h*u,e[1]=c*f+m,e[5]=a*u,e[9]=d*f-p,e[2]=p*f-d,e[6]=s*u,e[10]=m*f+c}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Em,t,Rm)}lookAt(t,e,i){let r=this.elements;return pi.subVectors(t,e),pi.lengthSq()===0&&(pi.z=1),pi.normalize(),Br.crossVectors(i,pi),Br.lengthSq()===0&&(Math.abs(i.z)===1?pi.x+=1e-4:pi.z+=1e-4,pi.normalize(),Br.crossVectors(i,pi)),Br.normalize(),i0.crossVectors(pi,Br),r[0]=Br.x,r[4]=i0.x,r[8]=pi.x,r[1]=Br.y,r[5]=i0.y,r[9]=pi.y,r[2]=Br.z,r[6]=i0.z,r[10]=pi.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,a=i[0],s=i[4],l=i[8],h=i[12],u=i[1],f=i[5],c=i[9],d=i[13],p=i[2],m=i[6],b=i[10],x=i[14],g=i[3],y=i[7],v=i[11],M=i[15],S=r[0],w=r[4],_=r[8],A=r[12],P=r[1],R=r[5],T=r[9],E=r[13],C=r[2],I=r[6],L=r[10],k=r[14],D=r[3],F=r[7],U=r[11],N=r[15];return o[0]=a*S+s*P+l*C+h*D,o[4]=a*w+s*R+l*I+h*F,o[8]=a*_+s*T+l*L+h*U,o[12]=a*A+s*E+l*k+h*N,o[1]=u*S+f*P+c*C+d*D,o[5]=u*w+f*R+c*I+d*F,o[9]=u*_+f*T+c*L+d*U,o[13]=u*A+f*E+c*k+d*N,o[2]=p*S+m*P+b*C+x*D,o[6]=p*w+m*R+b*I+x*F,o[10]=p*_+m*T+b*L+x*U,o[14]=p*A+m*E+b*k+x*N,o[3]=g*S+y*P+v*C+M*D,o[7]=g*w+y*R+v*I+M*F,o[11]=g*_+y*T+v*L+M*U,o[15]=g*A+y*E+v*k+M*N,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[12],a=t[1],s=t[5],l=t[9],h=t[13],u=t[2],f=t[6],c=t[10],d=t[14],p=t[3],m=t[7],b=t[11],x=t[15],g=l*d-h*c,y=s*d-h*f,v=s*c-l*f,M=a*d-h*u,S=a*c-l*u,w=a*f-s*u;return e*(m*g-b*y+x*v)-i*(p*g-b*M+x*S)+r*(p*y-m*M+x*w)-o*(p*v-m*S+b*w)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[1],a=t[5],s=t[9],l=t[2],h=t[6],u=t[10];return e*(a*u-s*h)-i*(o*u-s*l)+r*(o*h-a*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],a=t[4],s=t[5],l=t[6],h=t[7],u=t[8],f=t[9],c=t[10],d=t[11],p=t[12],m=t[13],b=t[14],x=t[15],g=e*s-i*a,y=e*l-r*a,v=e*h-o*a,M=i*l-r*s,S=i*h-o*s,w=r*h-o*l,_=u*m-f*p,A=u*b-c*p,P=u*x-d*p,R=f*b-c*m,T=f*x-d*m,E=c*x-d*b,C=g*E-y*T+v*R+M*P-S*A+w*_;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let I=1/C;return t[0]=(s*E-l*T+h*R)*I,t[1]=(r*T-i*E-o*R)*I,t[2]=(m*w-b*S+x*M)*I,t[3]=(c*S-f*w-d*M)*I,t[4]=(l*P-a*E-h*A)*I,t[5]=(e*E-r*P+o*A)*I,t[6]=(b*v-p*w-x*y)*I,t[7]=(u*w-c*v+d*y)*I,t[8]=(a*T-s*P+h*_)*I,t[9]=(i*P-e*T-o*_)*I,t[10]=(p*S-m*v+x*g)*I,t[11]=(f*v-u*S-d*g)*I,t[12]=(s*A-a*R-l*_)*I,t[13]=(e*R-i*A+r*_)*I,t[14]=(m*y-p*M-b*g)*I,t[15]=(u*M-f*y+c*g)*I,this}scale(t){let e=this.elements,i=t.x,r=t.y,o=t.z;return e[0]*=i,e[4]*=r,e[8]*=o,e[1]*=i,e[5]*=r,e[9]*=o,e[2]*=i,e[6]*=r,e[10]*=o,e[3]*=i,e[7]*=r,e[11]*=o,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),o=1-i,a=t.x,s=t.y,l=t.z,h=o*a,u=o*s;return this.set(h*a+i,h*s-r*l,h*l+r*s,0,h*s+r*l,u*s+i,u*l-r*a,0,h*l-r*s,u*l+r*a,o*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,o,a){return this.set(1,i,o,0,t,1,a,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,o=e._x,a=e._y,s=e._z,l=e._w,h=o+o,u=a+a,f=s+s,c=o*h,d=o*u,p=o*f,m=a*u,b=a*f,x=s*f,g=l*h,y=l*u,v=l*f,M=i.x,S=i.y,w=i.z;return r[0]=(1-(m+x))*M,r[1]=(d+v)*M,r[2]=(p-y)*M,r[3]=0,r[4]=(d-v)*S,r[5]=(1-(c+x))*S,r[6]=(b+g)*S,r[7]=0,r[8]=(p+y)*w,r[9]=(b-g)*w,r[10]=(1-(c+m))*w,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let o=this.determinantAffine();if(o===0)return i.set(1,1,1),e.identity(),this;let a=Qo.set(r[0],r[1],r[2]).length(),s=Qo.set(r[4],r[5],r[6]).length(),l=Qo.set(r[8],r[9],r[10]).length();o<0&&(a=-a),zi.copy(this);let h=1/a,u=1/s,f=1/l;return zi.elements[0]*=h,zi.elements[1]*=h,zi.elements[2]*=h,zi.elements[4]*=u,zi.elements[5]*=u,zi.elements[6]*=u,zi.elements[8]*=f,zi.elements[9]*=f,zi.elements[10]*=f,e.setFromRotationMatrix(zi),i.x=a,i.y=s,i.z=l,this}makePerspective(t,e,i,r,o,a,s=oa,l=!1){let h=this.elements,u=2*o/(e-t),f=2*o/(i-r),c=(e+t)/(e-t),d=(i+r)/(i-r),p,m;if(l)p=o/(a-o),m=a*o/(a-o);else if(s===oa)p=-(a+o)/(a-o),m=-2*a*o/(a-o);else if(s===m0)p=-a/(a-o),m=-a*o/(a-o);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+s);return h[0]=u,h[4]=0,h[8]=c,h[12]=0,h[1]=0,h[5]=f,h[9]=d,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,i,r,o,a,s=oa,l=!1){let h=this.elements,u=2/(e-t),f=2/(i-r),c=-(e+t)/(e-t),d=-(i+r)/(i-r),p,m;if(l)p=1/(a-o),m=a/(a-o);else if(s===oa)p=-2/(a-o),m=-(a+o)/(a-o);else if(s===m0)p=-1/(a-o),m=-o/(a-o);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+s);return h[0]=u,h[4]=0,h[8]=0,h[12]=c,h[1]=0,h[5]=f,h[9]=0,h[13]=d,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},Qo=new tt,zi=new Kn,Em=new tt(0,0,0),Rm=new tt(1,1,1),Br=new tt,i0=new tt,pi=new tt,Cu=new Kn,Iu=new pr,yo=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,o=r[0],a=r[4],s=r[8],l=r[1],h=r[5],u=r[9],f=r[2],c=r[6],d=r[10];switch(e){case"XYZ":this._y=Math.asin(de(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-a,o)):(this._x=Math.atan2(c,h),this._z=0);break;case"YXZ":this._x=Math.asin(-de(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(s,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-f,o),this._z=0);break;case"ZXY":this._x=Math.asin(de(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-a,h)):(this._y=0,this._z=Math.atan2(l,o));break;case"ZYX":this._y=Math.asin(-de(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(c,d),this._z=Math.atan2(l,o)):(this._x=0,this._z=Math.atan2(-a,h));break;case"YZX":this._z=Math.asin(de(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,h),this._y=Math.atan2(-f,o)):(this._x=0,this._y=Math.atan2(s,d));break;case"XZY":this._z=Math.asin(-de(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(c,h),this._y=Math.atan2(s,o)):(this._x=Math.atan2(-u,d),this._y=0);break;default:dn("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Cu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Cu,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Iu.setFromEuler(this),this.setFromQuaternion(Iu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};yo.DEFAULT_ORDER="XYZ";var y0=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Cm=0,Lu=new tt,ts=new pr,hr=new Kn,r0=new tt,ta=new tt,Im=new tt,Lm=new pr,ku=new tt(1,0,0),Du=new tt(0,1,0),Fu=new tt(0,0,1),Nu={type:"added"},km={type:"removed"},es={type:"childadded",child:null},Yc={type:"childremoved",child:null},Mo=class n extends xo{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Cm++}),this.uuid=N0(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new tt,e=new yo,i=new pr,r=new tt(1,1,1);function o(){i.setFromEuler(e,!1)}function a(){e.setFromQuaternion(i,void 0,!1)}e._onChange(o),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Kn},normalMatrix:{value:new ae}}),this.matrix=new Kn,this.matrixWorld=new Kn,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new y0,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ts.setFromAxisAngle(t,e),this.quaternion.multiply(ts),this}rotateOnWorldAxis(t,e){return ts.setFromAxisAngle(t,e),this.quaternion.premultiply(ts),this}rotateX(t){return this.rotateOnAxis(ku,t)}rotateY(t){return this.rotateOnAxis(Du,t)}rotateZ(t){return this.rotateOnAxis(Fu,t)}translateOnAxis(t,e){return Lu.copy(t).applyQuaternion(this.quaternion),this.position.add(Lu.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(ku,t)}translateY(t){return this.translateOnAxis(Du,t)}translateZ(t){return this.translateOnAxis(Fu,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(hr.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?r0.copy(t):r0.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),ta.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?hr.lookAt(ta,r0,this.up):hr.lookAt(r0,ta,this.up),this.quaternion.setFromRotationMatrix(hr),r&&(hr.extractRotation(r.matrixWorld),ts.setFromRotationMatrix(hr),this.quaternion.premultiply(ts.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Xe("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Nu),es.child=t,this.dispatchEvent(es),es.child=null):Xe("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(km),Yc.child=t,this.dispatchEvent(Yc),Yc.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),hr.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),hr.multiply(t.parent.matrixWorld)),t.applyMatrix4(hr),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Nu),es.child=t,this.dispatchEvent(es),es.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let a=this.children[i].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let o=0,a=r.length;o<a;o++)r[o].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ta,t,Im),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(ta,Lm,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,o=this.matrix.elements;o[12]+=e-o[0]*e-o[4]*i-o[8]*r,o[13]+=i-o[1]*e-o[5]*i-o[9]*r,o[14]+=r-o[2]*e-o[6]*i-o[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let o=this.children;for(let a=0,s=o.length;a<s;a++)o[a].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(s=>({...s,boundingBox:s.boundingBox?s.boundingBox.toJSON():void 0,boundingSphere:s.boundingSphere?s.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(s=>({...s})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function o(s,l){return s[l.uuid]===void 0&&(s[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=o(t.geometries,this.geometry);let s=this.geometry.parameters;if(s!==void 0&&s.shapes!==void 0){let l=s.shapes;if(Array.isArray(l))for(let h=0,u=l.length;h<u;h++){let f=l[h];o(t.shapes,f)}else o(t.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(o(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let s=[];for(let l=0,h=this.material.length;l<h;l++)s.push(o(t.materials,this.material[l]));r.material=s}else r.material=o(t.materials,this.material);if(this.children.length>0){r.children=[];for(let s=0;s<this.children.length;s++)r.children.push(this.children[s].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let s=0;s<this.animations.length;s++){let l=this.animations[s];r.animations.push(o(t.animations,l))}}if(e){let s=a(t.geometries),l=a(t.materials),h=a(t.textures),u=a(t.images),f=a(t.shapes),c=a(t.skeletons),d=a(t.animations),p=a(t.nodes);s.length>0&&(i.geometries=s),l.length>0&&(i.materials=l),h.length>0&&(i.textures=h),u.length>0&&(i.images=u),f.length>0&&(i.shapes=f),c.length>0&&(i.skeletons=c),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=r,i;function a(s){let l=[];for(let h in s){let u=s[h];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Mo.DEFAULT_UP=new tt(0,1,0);Mo.DEFAULT_MATRIX_AUTO_UPDATE=!0;Mo.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var ef={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Or={h:0,s:0,l:0},o0={h:0,s:0,l:0};function jc(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var vn=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ti){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Ai.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=Ai.workingColorSpace){return this.r=t,this.g=e,this.b=i,Ai.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=Ai.workingColorSpace){if(t=Sm(t,1),e=de(e,0,1),i=de(i,0,1),e===0)this.r=this.g=this.b=i;else{let o=i<=.5?i*(1+e):i+e-i*e,a=2*i-o;this.r=jc(a,o,t+1/3),this.g=jc(a,o,t),this.b=jc(a,o,t-1/3)}return Ai.colorSpaceToWorking(this,r),this}setStyle(t,e=Ti){function i(o){o!==void 0&&parseFloat(o)<1&&dn("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let o,a=r[1],s=r[2];switch(a){case"rgb":case"rgba":if(o=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return i(o[4]),this.setRGB(Math.min(255,parseInt(o[1],10))/255,Math.min(255,parseInt(o[2],10))/255,Math.min(255,parseInt(o[3],10))/255,e);if(o=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return i(o[4]),this.setRGB(Math.min(100,parseFloat(o[1]))/100,Math.min(100,parseFloat(o[2]))/100,Math.min(100,parseFloat(o[3]))/100,e);break;case"hsl":case"hsla":if(o=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(s))return i(o[4]),this.setHSL(parseFloat(o[1])/360,parseFloat(o[2])/100,parseFloat(o[3])/100,e);break;default:dn("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let o=r[1],a=o.length;if(a===3)return this.setRGB(parseInt(o.charAt(0),16)/15,parseInt(o.charAt(1),16)/15,parseInt(o.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(o,16),e);dn("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ti){let i=ef[t.toLowerCase()];return i!==void 0?this.setHex(i,e):dn("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=fr(t.r),this.g=fr(t.g),this.b=fr(t.b),this}copyLinearToSRGB(t){return this.r=as(t.r),this.g=as(t.g),this.b=as(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ti){return Ai.workingToColorSpace(Bn.copy(this),t),Math.round(de(Bn.r*255,0,255))*65536+Math.round(de(Bn.g*255,0,255))*256+Math.round(de(Bn.b*255,0,255))}getHexString(t=Ti){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Ai.workingColorSpace){Ai.workingToColorSpace(Bn.copy(this),e);let i=Bn.r,r=Bn.g,o=Bn.b,a=Math.max(i,r,o),s=Math.min(i,r,o),l,h,u=(s+a)/2;if(s===a)l=0,h=0;else{let f=a-s;switch(h=u<=.5?f/(a+s):f/(2-a-s),a){case i:l=(r-o)/f+(r<o?6:0);break;case r:l=(o-i)/f+2;break;case o:l=(i-r)/f+4;break}l/=6}return t.h=l,t.s=h,t.l=u,t}getRGB(t,e=Ai.workingColorSpace){return Ai.workingToColorSpace(Bn.copy(this),e),t.r=Bn.r,t.g=Bn.g,t.b=Bn.b,t}getStyle(t=Ti){Ai.workingToColorSpace(Bn.copy(this),t);let e=Bn.r,i=Bn.g,r=Bn.b;return t!==Ti?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(Or),this.setHSL(Or.h+t,Or.s+e,Or.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(Or),t.getHSL(o0);let i=Hc(Or.h,o0.h,e),r=Hc(Or.s,o0.s,e),o=Hc(Or.l,o0.l,e);return this.setHSL(i,r,o),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,o=t.elements;return this.r=o[0]*e+o[3]*i+o[6]*r,this.g=o[1]*e+o[4]*i+o[7]*r,this.b=o[2]*e+o[5]*i+o[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Bn=new vn;vn.NAMES=ef;var Ki=class{constructor(t=new tt(1/0,1/0,1/0),e=new tt(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Vi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Vi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Vi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let o=i.getAttribute("position");if(e===!0&&o!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,s=o.count;a<s;a++)t.isMesh===!0?t.getVertexPosition(a,Vi):Vi.fromBufferAttribute(o,a),Vi.applyMatrix4(t.matrixWorld),this.expandByPoint(Vi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),s0.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),s0.copy(i.boundingBox)),s0.applyMatrix4(t.matrixWorld),this.union(s0)}let r=t.children;for(let o=0,a=r.length;o<a;o++)this.expandByObject(r[o],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Vi),Vi.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(ea),a0.subVectors(this.max,ea),ns.subVectors(t.a,ea),is.subVectors(t.b,ea),rs.subVectors(t.c,ea),zr.subVectors(is,ns),Vr.subVectors(rs,is),mo.subVectors(ns,rs);let e=[0,-zr.z,zr.y,0,-Vr.z,Vr.y,0,-mo.z,mo.y,zr.z,0,-zr.x,Vr.z,0,-Vr.x,mo.z,0,-mo.x,-zr.y,zr.x,0,-Vr.y,Vr.x,0,-mo.y,mo.x,0];return!Zc(e,ns,is,rs,a0)||(e=[1,0,0,0,1,0,0,0,1],!Zc(e,ns,is,rs,a0))?!1:(c0.crossVectors(zr,Vr),e=[c0.x,c0.y,c0.z],Zc(e,ns,is,rs,a0))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Vi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Vi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(ur[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),ur[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),ur[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),ur[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),ur[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),ur[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),ur[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),ur[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(ur),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},ur=[new tt,new tt,new tt,new tt,new tt,new tt,new tt,new tt],Vi=new tt,s0=new Ki,ns=new tt,is=new tt,rs=new tt,zr=new tt,Vr=new tt,mo=new tt,ea=new tt,a0=new tt,c0=new tt,go=new tt;function Zc(n,t,e,i,r){for(let o=0,a=n.length-3;o<=a;o+=3){go.fromArray(n,o);let s=r.x*Math.abs(go.x)+r.y*Math.abs(go.y)+r.z*Math.abs(go.z),l=t.dot(go),h=e.dot(go),u=i.dot(go);if(Math.max(-Math.max(l,h,u),Math.min(l,h,u))>s)return!1}return!0}var cn=new tt,l0=new pn,Dm=0,dr=class extends xo{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Dm++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Qu,this.updateRanges=[],this.gpuType=Ku,this.version=0,this._normalizationScale=t!==void 0?Cl(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,o=this.itemSize;r<o;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)l0.fromBufferAttribute(this,e),l0.applyMatrix3(t),this.setXY(e,l0.x,l0.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)cn.fromBufferAttribute(this,e),cn.applyMatrix3(t),this.setXYZ(e,cn.x,cn.y,cn.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)cn.fromBufferAttribute(this,e),cn.applyMatrix4(t),this.setXYZ(e,cn.x,cn.y,cn.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)cn.fromBufferAttribute(this,e),cn.applyNormalMatrix(t),this.setXYZ(e,cn.x,cn.y,cn.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)cn.fromBufferAttribute(this,e),cn.transformDirection(t),this.setXYZ(e,cn.x,cn.y,cn.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,o){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r),o=this._normalize(o)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=o,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):_m(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):wm(t,this.array)}};var M0=class extends dr{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var v0=class extends dr{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var bo=class extends dr{constructor(t,e,i){super(new Float32Array(t),e,i)}},Fm=new Ki,na=new tt,Jc=new tt,S0=class{constructor(t=new tt,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):Fm.setFromPoints(t).getCenter(i);let r=0;for(let o=0,a=t.length;o<a;o++)r=Math.max(r,i.distanceToSquared(t[o]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;na.subVectors(t,this.center);let e=na.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(na,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Jc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(na.copy(t.center).add(Jc)),this.expandByPoint(na.copy(t.center).sub(Jc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Nm=0,wi=new Kn,Kc=new Mo,os=new tt,mi=new Ki,ia=new Ki,Mn=new tt,_0=class n extends xo{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Nm++}),this.uuid=N0(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(xm(t)?v0:M0)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let o=new ae().getNormalMatrix(t);i.applyNormalMatrix(o),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return wi.makeRotationFromQuaternion(t),this.applyMatrix4(wi),this}rotateX(t){return wi.makeRotationX(t),this.applyMatrix4(wi),this}rotateY(t){return wi.makeRotationY(t),this.applyMatrix4(wi),this}rotateZ(t){return wi.makeRotationZ(t),this.applyMatrix4(wi),this}translate(t,e,i){return wi.makeTranslation(t,e,i),this.applyMatrix4(wi),this}scale(t,e,i){return wi.makeScale(t,e,i),this.applyMatrix4(wi),this}lookAt(t){return Kc.lookAt(t),Kc.updateMatrix(),this.applyMatrix4(Kc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(os).negate(),this.translate(os.x,os.y,os.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,o=t.length;r<o;r++){let a=t[r];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new bo(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let o=t[r];e.setXYZ(r,o.x,o.y,o.z||0)}t.length>e.count&&dn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ki);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Xe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new tt(-1/0,-1/0,-1/0),new tt(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let o=e[i];mi.setFromBufferAttribute(o),this.morphTargetsRelative?(Mn.addVectors(this.boundingBox.min,mi.min),this.boundingBox.expandByPoint(Mn),Mn.addVectors(this.boundingBox.max,mi.max),this.boundingBox.expandByPoint(Mn)):(this.boundingBox.expandByPoint(mi.min),this.boundingBox.expandByPoint(mi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Xe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new S0);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Xe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new tt,1/0);return}if(t){let i=this.boundingSphere.center;if(mi.setFromBufferAttribute(t),e)for(let o=0,a=e.length;o<a;o++){let s=e[o];ia.setFromBufferAttribute(s),this.morphTargetsRelative?(Mn.addVectors(mi.min,ia.min),mi.expandByPoint(Mn),Mn.addVectors(mi.max,ia.max),mi.expandByPoint(Mn)):(mi.expandByPoint(ia.min),mi.expandByPoint(ia.max))}mi.getCenter(i);let r=0;for(let o=0,a=t.count;o<a;o++)Mn.fromBufferAttribute(t,o),r=Math.max(r,i.distanceToSquared(Mn));if(e)for(let o=0,a=e.length;o<a;o++){let s=e[o],l=this.morphTargetsRelative;for(let h=0,u=s.count;h<u;h++)Mn.fromBufferAttribute(s,h),l&&(os.fromBufferAttribute(t,h),Mn.add(os)),r=Math.max(r,i.distanceToSquared(Mn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Xe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Xe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,o=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==i.count)&&(a=new dr(new Float32Array(4*i.count),4),this.setAttribute("tangent",a));let s=[],l=[],h=new Uint8Array(i.count);for(let A=0;A<i.count;A++)s[A]=new tt,l[A]=new tt;let u=new tt,f=new tt,c=new tt,d=new pn,p=new pn,m=new pn,b=new tt,x=new tt;function g(A,P,R){h[A]=h[P]=h[R]=1,u.fromBufferAttribute(i,A),f.fromBufferAttribute(i,P),c.fromBufferAttribute(i,R),d.fromBufferAttribute(o,A),p.fromBufferAttribute(o,P),m.fromBufferAttribute(o,R),f.sub(u),c.sub(u),p.sub(d),m.sub(d);let T=1/(p.x*m.y-m.x*p.y);isFinite(T)&&(b.copy(f).multiplyScalar(m.y).addScaledVector(c,-p.y).multiplyScalar(T),x.copy(c).multiplyScalar(p.x).addScaledVector(f,-m.x).multiplyScalar(T),s[A].add(b),s[P].add(b),s[R].add(b),l[A].add(x),l[P].add(x),l[R].add(x))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let A=0,P=y.length;A<P;++A){let R=y[A],T=R.start,E=R.count;for(let C=T,I=T+E;C<I;C+=3)g(t.getX(C+0),t.getX(C+1),t.getX(C+2))}let v=new tt,M=new tt,S=new tt,w=new tt;function _(A){S.fromBufferAttribute(r,A),w.copy(S);let P=s[A];v.copy(P),v.sub(S.multiplyScalar(S.dot(P))).normalize(),M.crossVectors(w,P);let T=M.dot(l[A])<0?-1:1;a.setXYZW(A,v.x,v.y,v.z,T)}for(let A=0,P=i.count;A<P;++A)h[A]&&_(A);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new dr(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let c=0,d=i.count;c<d;c++)i.setXYZ(c,0,0,0);let r=new tt,o=new tt,a=new tt,s=new tt,l=new tt,h=new tt,u=new tt,f=new tt;if(t)for(let c=0,d=t.count;c<d;c+=3){let p=t.getX(c+0),m=t.getX(c+1),b=t.getX(c+2);r.fromBufferAttribute(e,p),o.fromBufferAttribute(e,m),a.fromBufferAttribute(e,b),u.subVectors(a,o),f.subVectors(r,o),u.cross(f),s.fromBufferAttribute(i,p),l.fromBufferAttribute(i,m),h.fromBufferAttribute(i,b),s.add(u),l.add(u),h.add(u),i.setXYZ(p,s.x,s.y,s.z),i.setXYZ(m,l.x,l.y,l.z),i.setXYZ(b,h.x,h.y,h.z)}else for(let c=0,d=e.count;c<d;c+=3)r.fromBufferAttribute(e,c+0),o.fromBufferAttribute(e,c+1),a.fromBufferAttribute(e,c+2),u.subVectors(a,o),f.subVectors(r,o),u.cross(f),i.setXYZ(c+0,u.x,u.y,u.z),i.setXYZ(c+1,u.x,u.y,u.z),i.setXYZ(c+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Mn.fromBufferAttribute(t,e),Mn.normalize(),t.setXYZ(e,Mn.x,Mn.y,Mn.z)}toNonIndexed(){function t(s,l){let h=s.array,u=s.itemSize,f=s.normalized,c=new h.constructor(l.length*u),d=0,p=0;for(let m=0,b=l.length;m<b;m++){s.isInterleavedBufferAttribute?d=l[m]*s.data.stride+s.offset:d=l[m]*u;for(let x=0;x<u;x++)c[p++]=h[d++]}return new dr(c,u,f)}if(this.index===null)return dn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let s in r){let l=r[s],h=t(l,i);e.setAttribute(s,h)}let o=this.morphAttributes;for(let s in o){let l=[],h=o[s];for(let u=0,f=h.length;u<f;u++){let c=h[u],d=t(c,i);l.push(d)}e.morphAttributes[s]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let s=0,l=a.length;s<l;s++){let h=a[s];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let h=i[l];t.data.attributes[l]=h.toJSON(t.data)}let r={},o=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],u=[];for(let f=0,c=h.length;f<c;f++){let d=h[f];u.push(d.toJSON(t.data))}u.length>0&&(r[l]=u,o=!0)}o&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let s=this.boundingSphere;return s!==null&&(t.data.boundingSphere=s.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let h in r){let u=r[h];this.setAttribute(h,u.clone(e))}let o=t.morphAttributes;for(let h in o){let u=[],f=o[h];for(let c=0,d=f.length;c<d;c++)u.push(f[c].clone(e));this.morphAttributes[h]=u}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let h=0,u=a.length;h<u;h++){let f=a[h];this.addGroup(f.start,f.count,f.materialIndex)}let s=t.boundingBox;s!==null&&(this.boundingBox=s.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var w0=class n extends _0{constructor(t=[],e=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:r};let o=[],a=[];s(r),h(i),u(),this.setAttribute("position",new bo(o,3)),this.setAttribute("normal",new bo(o.slice(),3)),this.setAttribute("uv",new bo(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function s(g){let y=new tt,v=new tt,M=new tt;for(let S=0;S<e.length;S+=3)d(e[S+0],y),d(e[S+1],v),d(e[S+2],M),l(y,v,M,g)}function l(g,y,v,M){let S=M+1,w=[];for(let _=0;_<=S;_++){w[_]=[];let A=g.clone().lerp(v,_/S),P=y.clone().lerp(v,_/S),R=S-_;for(let T=0;T<=R;T++)T===0&&_===S?w[_][T]=A:w[_][T]=A.clone().lerp(P,T/R)}for(let _=0;_<S;_++)for(let A=0;A<2*(S-_)-1;A++){let P=Math.floor(A/2);A%2===0?(c(w[_][P+1]),c(w[_+1][P]),c(w[_][P])):(c(w[_][P+1]),c(w[_+1][P+1]),c(w[_+1][P]))}}function h(g){let y=new tt;for(let v=0;v<o.length;v+=3)y.x=o[v+0],y.y=o[v+1],y.z=o[v+2],y.normalize().multiplyScalar(g),o[v+0]=y.x,o[v+1]=y.y,o[v+2]=y.z}function u(){let g=new tt;for(let y=0;y<o.length;y+=3){g.x=o[y+0],g.y=o[y+1],g.z=o[y+2];let v=b(g)/2/Math.PI+.5,M=x(g)/Math.PI+.5;a.push(v,1-M)}p(),f()}function f(){for(let g=0;g<a.length;g+=6){let y=a[g+0],v=a[g+2],M=a[g+4],S=Math.max(y,v,M),w=Math.min(y,v,M);S>.9&&w<.1&&(y<.2&&(a[g+0]+=1),v<.2&&(a[g+2]+=1),M<.2&&(a[g+4]+=1))}}function c(g){o.push(g.x,g.y,g.z)}function d(g,y){let v=g*3;y.x=t[v+0],y.y=t[v+1],y.z=t[v+2]}function p(){let g=new tt,y=new tt,v=new tt,M=new tt,S=new pn,w=new pn,_=new pn;for(let A=0,P=0;A<o.length;A+=9,P+=6){g.set(o[A+0],o[A+1],o[A+2]),y.set(o[A+3],o[A+4],o[A+5]),v.set(o[A+6],o[A+7],o[A+8]),S.set(a[P+0],a[P+1]),w.set(a[P+2],a[P+3]),_.set(a[P+4],a[P+5]),M.copy(g).add(y).add(v).divideScalar(3);let R=b(M);m(S,P+0,g,R),m(w,P+2,y,R),m(_,P+4,v,R)}}function m(g,y,v,M){M<0&&g.x===1&&(a[y]=g.x-1),v.x===0&&v.z===0&&(a[y]=M/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function x(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.detail)}};var A0=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){dn("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),o=0;e.push(0);for(let a=1;a<=t;a++)i=this.getPoint(a/t),o+=i.distanceTo(r),e.push(o),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,o=i.length,a;e?a=e:a=t*i[o-1];let s=0,l=o-1,h;for(;s<=l;)if(r=Math.floor(s+(l-s)/2),h=i[r]-a,h<0)s=r+1;else if(h>0)l=r-1;else{l=r;break}if(r=l,i[r]===a)return r/(o-1);let u=i[r],c=i[r+1]-u,d=(a-u)/c;return(r+d)/(o-1)}getTangent(t,e){let r=t-1e-4,o=t+1e-4;r<0&&(r=0),o>1&&(o=1);let a=this.getPoint(r),s=this.getPoint(o),l=e||(a.isVector2?new pn:new tt);return l.copy(s).sub(a).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new tt,r=[],o=[],a=[],s=new tt,l=new Kn;for(let d=0;d<=t;d++){let p=d/t;r[d]=this.getTangentAt(p,new tt)}o[0]=new tt,a[0]=new tt;let h=Number.MAX_VALUE,u=Math.abs(r[0].x),f=Math.abs(r[0].y),c=Math.abs(r[0].z);u<=h&&(h=u,i.set(1,0,0)),f<=h&&(h=f,i.set(0,1,0)),c<=h&&i.set(0,0,1),s.crossVectors(r[0],i).normalize(),o[0].crossVectors(r[0],s),a[0].crossVectors(r[0],o[0]);for(let d=1;d<=t;d++){if(o[d]=o[d-1].clone(),a[d]=a[d-1].clone(),s.crossVectors(r[d-1],r[d]),s.length()>Number.EPSILON){s.normalize();let p=Math.acos(de(r[d-1].dot(r[d]),-1,1));o[d].applyMatrix4(l.makeRotationAxis(s,p))}a[d].crossVectors(r[d],o[d])}if(e===!0){let d=Math.acos(de(o[0].dot(o[t]),-1,1));d/=t,r[0].dot(s.crossVectors(o[0],o[t]))>0&&(d=-d);for(let p=1;p<=t;p++)o[p].applyMatrix4(l.makeRotationAxis(r[p],d*p)),a[p].crossVectors(r[p],o[p])}return{tangents:r,normals:o,binormals:a}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function Il(){let n=0,t=0,e=0,i=0;function r(o,a,s,l){n=o,t=s,e=-3*o+3*a-2*s-l,i=2*o-2*a+s+l}return{initCatmullRom:function(o,a,s,l,h){r(a,s,h*(s-o),h*(l-a))},initNonuniformCatmullRom:function(o,a,s,l,h,u,f){let c=(a-o)/h-(s-o)/(h+u)+(s-a)/u,d=(s-a)/u-(l-a)/(u+f)+(l-s)/f;c*=u,d*=u,r(a,s,c,d)},calc:function(o){let a=o*o,s=a*o;return n+t*o+e*a+i*s}}}var Uu=new tt,Bu=new tt,$c=new Il,Qc=new Il,tl=new Il,aa=class extends A0{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new tt){let i=e,r=this.points,o=r.length,a=(o-(this.closed?0:1))*t,s=Math.floor(a),l=a-s;this.closed?s+=s>0?0:(Math.floor(Math.abs(s)/o)+1)*o:l===0&&s===o-1&&(s=o-2,l=1);let h,u;this.closed||s>0?h=r[(s-1)%o]:(Bu.subVectors(r[0],r[1]).add(r[0]),h=Bu);let f=r[s%o],c=r[(s+1)%o];if(this.closed||s+2<o?u=r[(s+2)%o]:(Uu.subVectors(r[o-1],r[o-2]).add(r[o-1]),u=Uu),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,p=Math.pow(h.distanceToSquared(f),d),m=Math.pow(f.distanceToSquared(c),d),b=Math.pow(c.distanceToSquared(u),d);m<1e-4&&(m=1),p<1e-4&&(p=m),b<1e-4&&(b=m),$c.initNonuniformCatmullRom(h.x,f.x,c.x,u.x,p,m,b),Qc.initNonuniformCatmullRom(h.y,f.y,c.y,u.y,p,m,b),tl.initNonuniformCatmullRom(h.z,f.z,c.z,u.z,p,m,b)}else this.curveType==="catmullrom"&&($c.initCatmullRom(h.x,f.x,c.x,u.x,this.tension),Qc.initCatmullRom(h.y,f.y,c.y,u.y,this.tension),tl.initCatmullRom(h.z,f.z,c.z,u.z,this.tension));return i.set($c.calc(l),Qc.calc(l),tl.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new tt().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var ca=class n extends w0{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,o,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};function nf(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(Ou(r))r.isRenderTargetTexture?(dn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(Ou(r[0])){let o=[];for(let a=0,s=r.length;a<s;a++)o[a]=r[a].clone();t[e][i]=o}else t[e][i]=r.slice();else t[e][i]=r}}return t}function Wn(n){let t={};for(let e=0;e<n.length;e++){let i=nf(n[e]);for(let r in i)t[r]=i[r]}return t}function Ou(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function ss(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function h0(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Hr=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],o=e[i-1];n:{t:{let a;e:{i:if(!(t<r)){for(let s=i+2;;){if(r===void 0){if(t<o)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===s)break;if(o=r,r=e[++i],t<r)break t}a=e.length;break e}if(!(t>=o)){let s=e[1];t<s&&(i=2,o=s);for(let l=i-2;;){if(o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=o,o=e[--i-1],t>=o)break t}a=i,i=0;break e}break n}for(;i<a;){let s=i+a>>>1;t<e[s]?a=s:i=s+1}if(r=e[i],o=e[i-1],o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,o,r)}return this.interpolate_(i,o,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,o=t*r;for(let a=0;a!==r;++a)e[a]=i[o+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},T0=class extends Hr{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:fl,endingEnd:fl}}intervalChanged_(t,e,i){let r=this.parameterPositions,o=t-2,a=t+1,s=r[o],l=r[a];if(s===void 0)switch(this.getSettings_().endingStart){case dl:o=t,s=2*e-i;break;case pl:o=r.length-2,s=e+r[o]-r[o+1];break;default:o=t,s=i}if(l===void 0)switch(this.getSettings_().endingEnd){case dl:a=t,l=2*i-e;break;case pl:a=1,l=i+r[1]-r[0];break;default:a=t-1,l=e}let h=(i-e)*.5,u=this.valueSize;this._weightPrev=h/(e-s),this._weightNext=h/(l-i),this._offsetPrev=o*u,this._offsetNext=a*u}interpolate_(t,e,i,r){let o=this.resultBuffer,a=this.sampleValues,s=this.valueSize,l=t*s,h=l-s,u=this._offsetPrev,f=this._offsetNext,c=this._weightPrev,d=this._weightNext,p=(i-e)/(r-e),m=p*p,b=m*p,x=-c*b+2*c*m-c*p,g=(1+c)*b+(-1.5-2*c)*m+(-.5+c)*p+1,y=(-1-d)*b+(1.5+d)*m+.5*p,v=d*b-d*m;for(let M=0;M!==s;++M)o[M]=x*a[u+M]+g*a[h+M]+y*a[l+M]+v*a[f+M];return o}},P0=class extends Hr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,a=this.sampleValues,s=this.valueSize,l=t*s,h=l-s,u=(i-e)/(r-e),f=1-u;for(let c=0;c!==s;++c)o[c]=a[h+c]*f+a[l+c]*u;return o}},E0=class extends Hr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},R0=class extends Hr{interpolate_(t,e,i,r){let o=this.resultBuffer,a=this.sampleValues,s=this.valueSize,l=t*s,h=l-s,u=this.inTangents,f=this.outTangents;if(!u||!f){let p=(i-e)/(r-e),m=1-p;for(let b=0;b!==s;++b)o[b]=a[h+b]*m+a[l+b]*p;return o}let c=s*2,d=t-1;for(let p=0;p!==s;++p){let m=a[h+p],b=a[l+p],x=d*c+p*2,g=f[x],y=f[x+1],v=t*c+p*2,M=u[v],S=u[v+1],w=Bm(i,e,g,M,r);o[p]=rf(w,m,y,S,b)}return o}};function rf(n,t,e,i,r){let o=1-n;return o*o*o*t+3*o*o*n*e+3*o*n*n*i+n*n*n*r}function Um(n,t,e,i,r){let o=1-n;return 3*o*o*(e-t)+6*o*n*(i-e)+3*n*n*(r-i)}function Bm(n,t,e,i,r){let o=(n-t)/(r-t);for(let a=0;a<8;a++){let s=rf(o,t,e,i,r)-n;if(Math.abs(s)<1e-10)break;let l=Um(o,t,e,i,r);if(Math.abs(l)<1e-10)break;o=Math.max(0,Math.min(1,o-s/l))}return o}var gi=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=ss(e,this.TimeBufferType),this.values=ss(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:ss(t.times,Array),values:ss(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),h0(t.settings)&&(i.settings={inTangents:ss(t.settings.inTangents,Array),outTangents:ss(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new E0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new P0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new T0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new R0(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case sa:e=this.InterpolantFactoryMethodDiscrete;break;case p0:e=this.InterpolantFactoryMethodLinear;break;case u0:e=this.InterpolantFactoryMethodSmooth;break;case ul:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return dn("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return sa;case this.InterpolantFactoryMethodLinear:return p0;case this.InterpolantFactoryMethodSmooth:return u0;case this.InterpolantFactoryMethodBezier:return ul}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t;h0(this.settings)&&(zu(this.settings.inTangents,t),zu(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;h0(this.settings)&&(Vu(this.settings.inTangents,t),Vu(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,o=0,a=r-1;for(;o!==r&&i[o]<t;)++o;for(;a!==-1&&i[a]>e;)--a;if(++a,o!==0||a!==r){o>=a&&(a=Math.max(a,1),o=a-1);let s=this.getValueSize();this.times=i.slice(o,a),this.values=this.values.slice(o*s,a*s)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Xe("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,o=i.length;o===0&&(Xe("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let s=0;s!==o;s++){let l=i[s];if(typeof l=="number"&&isNaN(l)){Xe("KeyframeTrack: Time is not a valid number.",this,s,l),t=!1;break}if(a!==null&&a>l){Xe("KeyframeTrack: Out of order keys.",this,s,l,a),t=!1;break}a=l}if(r!==void 0&&ym(r))for(let s=0,l=r.length;s!==l;++s){let h=r[s];if(isNaN(h)){Xe("KeyframeTrack: Value is not a valid number.",this,s,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===u0,o=t.length-1,a=1;for(let s=1;s<o;++s){let l=!1,h=t[s],u=t[s+1];if(h!==u&&(s!==1||h!==t[0]))if(r)l=!0;else{let f=s*i,c=f-i,d=f+i;for(let p=0;p!==i;++p){let m=e[f+p];if(m!==e[c+p]||m!==e[d+p]){l=!0;break}}}if(l){if(s!==a){t[a]=t[s];let f=s*i,c=a*i;for(let d=0;d!==i;++d)e[c+d]=e[f+d]}++a}}if(o>0){t[a]=t[o];for(let s=o*i,l=a*i,h=0;h!==i;++h)e[l+h]=e[s+h];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,h0(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function zu(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]+=t}function Vu(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}gi.prototype.ValueTypeName="";gi.prototype.TimeBufferType=Float32Array;gi.prototype.ValueBufferType=Float32Array;gi.prototype.DefaultInterpolation=p0;var Gr=class extends gi{constructor(t,e,i){super(t,e,i)}};Gr.prototype.ValueTypeName="bool";Gr.prototype.ValueBufferType=Array;Gr.prototype.DefaultInterpolation=sa;Gr.prototype.InterpolantFactoryMethodLinear=void 0;Gr.prototype.InterpolantFactoryMethodSmooth=void 0;var C0=class extends gi{constructor(t,e,i,r){super(t,e,i,r)}};C0.prototype.ValueTypeName="color";var I0=class extends gi{constructor(t,e,i,r){super(t,e,i,r)}};I0.prototype.ValueTypeName="number";var L0=class extends Hr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,a=this.sampleValues,s=this.valueSize,l=(i-e)/(r-e),h=t*s;for(let u=h+s;h!==u;h+=4)pr.slerpFlat(o,0,a,h-s,a,h,l);return o}},la=class extends gi{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new L0(this.times,this.values,this.getValueSize(),t)}};la.prototype.ValueTypeName="quaternion";la.prototype.InterpolantFactoryMethodSmooth=void 0;var Wr=class extends gi{constructor(t,e,i){super(t,e,i)}};Wr.prototype.ValueTypeName="string";Wr.prototype.ValueBufferType=Array;Wr.prototype.DefaultInterpolation=sa;Wr.prototype.InterpolantFactoryMethodLinear=void 0;Wr.prototype.InterpolantFactoryMethodSmooth=void 0;var k0=class extends gi{constructor(t,e,i,r){super(t,e,i,r)}};k0.prototype.ValueTypeName="vector";var D0=class{constructor(t,e,i){let r=this,o=!1,a=0,s=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(u){s++,o===!1&&r.onStart!==void 0&&r.onStart(u,a,s),o=!0},this.itemEnd=function(u){a++,r.onProgress!==void 0&&r.onProgress(u,a,s),a===s&&(o=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(u){r.onError!==void 0&&r.onError(u)},this.resolveURL=function(u){return u=u.normalize("NFC"),l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,f){return h.push(u,f),this},this.removeHandler=function(u){let f=h.indexOf(u);return f!==-1&&h.splice(f,2),this},this.getHandler=function(u){for(let f=0,c=h.length;f<c;f+=2){let d=h[f],p=h[f+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},of=new D0,F0=class{constructor(t){this.manager=t!==void 0?t:of,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,o){i.load(t,r,e,o)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};F0.DEFAULT_MATERIAL_NAME="__DEFAULT";var Ll="\\[\\]\\.:\\/",Om=new RegExp("["+Ll+"]","g"),kl="[^"+Ll+"]",zm="[^"+Ll.replace("\\.","")+"]",Vm=/((?:WC+[\/:])*)/.source.replace("WC",kl),Hm=/(WCOD+)?/.source.replace("WCOD",zm),Gm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",kl),Wm=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",kl),qm=new RegExp("^"+Vm+Hm+Gm+Wm+"$"),Xm=["material","materials","bones","map"],yl=class{constructor(t,e,i){let r=i||Oe.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,o=i.length;r!==o;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Oe=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Om,"")}static parseTrackName(t){let e=qm.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let o=i.nodeName.substring(r+1);Xm.indexOf(o)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=o)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(o){for(let a=0;a<o.length;a++){let s=o[a];if(s.name===e||s.uuid===e)return s;let l=i(s.children);if(l)return l}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,o=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){dn("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let h=e.objectIndex;switch(i){case"materials":if(!t.material){Xe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Xe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Xe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===h){h=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Xe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Xe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){Xe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(h!==void 0){if(t[h]===void 0){Xe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let a=t[r];if(a===void 0){let h=e.nodeName;Xe("PropertyBinding: Trying to update property for track: "+h+"."+r+" but it wasn't found.",t);return}let s=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?s=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(s=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(o!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){Xe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Xe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[o]!==void 0&&(o=t.morphTargetDictionary[o])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=o}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][s]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Oe.Composite=yl;Oe.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Oe.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Oe.prototype.GetterByBindingType=[Oe.prototype._getValue_direct,Oe.prototype._getValue_array,Oe.prototype._getValue_arrayElement,Oe.prototype._getValue_toArray];Oe.prototype.SetterByBindingTypeAndVersioning=[[Oe.prototype._setValue_direct,Oe.prototype._setValue_direct_setNeedsUpdate,Oe.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Oe.prototype._setValue_array,Oe.prototype._setValue_array_setNeedsUpdate,Oe.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Oe.prototype._setValue_arrayElement,Oe.prototype._setValue_arrayElement_setNeedsUpdate,Oe.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Oe.prototype._setValue_fromArray,Oe.prototype._setValue_fromArray_setNeedsUpdate,Oe.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var l5=new Float32Array(1);var Ml=class{static{this.prototype.isMatrix2=!0}constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let o=this.elements;return o[0]=t,o[2]=e,o[1]=i,o[3]=r,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?dn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var jm=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Zm=`#ifdef USE_ALPHAHASH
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
#endif`,Jm=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Km=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,$m=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Qm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,t2=`#ifdef USE_AOMAP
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
#endif`,e2=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,n2=`#ifdef USE_BATCHING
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
#endif`,i2=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,r2=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,o2=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,s2=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,a2=`#ifdef USE_IRIDESCENCE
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
#endif`,c2=`#ifdef USE_BUMPMAP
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
#endif`,l2=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,h2=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,u2=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,f2=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,d2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,p2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,m2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,g2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,b2=`#define PI 3.141592653589793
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
} // validated`,x2=`vec3 transformedNormal = objectNormal;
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
#endif`,y2=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,M2=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,v2=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,S2=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,_2="gl_FragColor = linearToOutputTexel( gl_FragColor );",w2=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,A2=`#ifdef USE_ENVMAP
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
#endif`,T2=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,P2=`#ifdef USE_ENVMAP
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
#endif`,E2=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,R2=`#ifdef USE_ENVMAP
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
#endif`,C2=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,I2=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,L2=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,k2=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,D2=`#ifdef USE_GRADIENTMAP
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
}`,F2=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,N2=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,U2=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,B2=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,O2=`#ifdef USE_ENVMAP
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
#endif`,z2=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,V2=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,H2=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,G2=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,W2=`PhysicalMaterial material;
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
#endif`,q2=`uniform sampler2D dfgLUT;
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
}`,X2=`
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
#endif`,Y2=`#if defined( RE_IndirectDiffuse )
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
#endif`,j2=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,Z2=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,J2=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,K2=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,$2=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Q2=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,tg=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,eg=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,ng=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,ig=`#if defined( USE_POINTS_UV )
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
#endif`,rg=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,og=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,sg=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,ag=`#if defined( USE_MORPHCOLORS )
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
#endif`,cg=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,lg=`#ifdef USE_MORPHTARGETS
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
#endif`,hg=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ug=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,fg=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,dg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,pg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,mg=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,gg=`#ifdef USE_NORMALMAP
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
#endif`,bg=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,xg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,yg=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Mg=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,vg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,Sg=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,_g=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,wg=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,Ag=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Tg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Pg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Eg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Rg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Cg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Ig=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Lg=`float getShadowMask() {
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
}`,kg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,Dg=`#ifdef USE_SKINNING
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
#endif`,Fg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Ng=`#ifdef USE_SKINNING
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
#endif`,Ug=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Bg=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Og=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,zg=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Vg=`#ifdef USE_TRANSMISSION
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
#endif`,Hg=`#ifdef USE_TRANSMISSION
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
#endif`,Gg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Wg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,qg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Xg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Yg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,jg=`uniform sampler2D t2D;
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
}`,Zg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Jg=`uniform float backgroundBlurriness;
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
}`,Kg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,$g=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Qg=`#include <common>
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
}`,tb=`#if DEPTH_PACKING == 3200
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
}`,eb=`#define DISTANCE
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
}`,nb=`#define DISTANCE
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
}`,ib=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,rb=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ob=`uniform float scale;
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
}`,sb=`uniform vec3 diffuse;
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
}`,ab=`#include <common>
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
}`,cb=`uniform vec3 diffuse;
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
}`,lb=`#define LAMBERT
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
}`,hb=`#define LAMBERT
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
}`,ub=`#define MATCAP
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
}`,fb=`#define MATCAP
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
}`,db=`#define NORMAL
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
}`,pb=`#define NORMAL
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
}`,mb=`#define PHONG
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
}`,gb=`#define PHONG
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
}`,bb=`#define STANDARD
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
}`,xb=`#define STANDARD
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
}`,yb=`#define TOON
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
}`,Mb=`#define TOON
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
}`,vb=`uniform float size;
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
}`,Sb=`uniform vec3 diffuse;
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
}`,_b=`#include <common>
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
}`,wb=`uniform vec3 color;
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
}`,Ab=`uniform float rotation;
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
}`,Tb=`uniform vec3 diffuse;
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
}`,me={alphahash_fragment:jm,alphahash_pars_fragment:Zm,alphamap_fragment:Jm,alphamap_pars_fragment:Km,alphatest_fragment:$m,alphatest_pars_fragment:Qm,aomap_fragment:t2,aomap_pars_fragment:e2,batching_pars_vertex:n2,batching_vertex:i2,begin_vertex:r2,beginnormal_vertex:o2,bsdfs:s2,iridescence_fragment:a2,bumpmap_pars_fragment:c2,clipping_planes_fragment:l2,clipping_planes_pars_fragment:h2,clipping_planes_pars_vertex:u2,clipping_planes_vertex:f2,color_fragment:d2,color_pars_fragment:p2,color_pars_vertex:m2,color_vertex:g2,common:b2,defaultnormal_vertex:x2,displacementmap_pars_vertex:y2,displacementmap_vertex:M2,emissivemap_fragment:v2,emissivemap_pars_fragment:S2,colorspace_fragment:_2,colorspace_pars_fragment:w2,envmap_fragment:A2,envmap_common_pars_fragment:T2,envmap_pars_fragment:P2,envmap_pars_vertex:E2,envmap_physical_pars_fragment:O2,envmap_vertex:R2,fog_vertex:C2,fog_pars_vertex:I2,fog_fragment:L2,fog_pars_fragment:k2,gradientmap_pars_fragment:D2,lightmap_pars_fragment:F2,lights_lambert_fragment:N2,lights_lambert_pars_fragment:U2,lights_pars_begin:B2,lights_toon_fragment:z2,lights_toon_pars_fragment:V2,lights_phong_fragment:H2,lights_phong_pars_fragment:G2,lights_physical_fragment:W2,lights_physical_pars_fragment:q2,lights_fragment_begin:X2,lights_fragment_maps:Y2,lights_fragment_end:j2,lightprobes_pars_fragment:Z2,logdepthbuf_fragment:J2,logdepthbuf_pars_fragment:K2,logdepthbuf_pars_vertex:$2,logdepthbuf_vertex:Q2,map_fragment:tg,map_pars_fragment:eg,map_particle_fragment:ng,map_particle_pars_fragment:ig,metalnessmap_fragment:rg,metalnessmap_pars_fragment:og,morphinstance_vertex:sg,morphcolor_vertex:ag,morphnormal_vertex:cg,morphtarget_pars_vertex:lg,morphtarget_vertex:hg,normal_fragment_begin:ug,normal_fragment_maps:fg,normal_pars_fragment:dg,normal_pars_vertex:pg,normal_vertex:mg,normalmap_pars_fragment:gg,clearcoat_normal_fragment_begin:bg,clearcoat_normal_fragment_maps:xg,clearcoat_pars_fragment:yg,iridescence_pars_fragment:Mg,opaque_fragment:vg,packing:Sg,premultiplied_alpha_fragment:_g,project_vertex:wg,dithering_fragment:Ag,dithering_pars_fragment:Tg,roughnessmap_fragment:Pg,roughnessmap_pars_fragment:Eg,shadowmap_pars_fragment:Rg,shadowmap_pars_vertex:Cg,shadowmap_vertex:Ig,shadowmask_pars_fragment:Lg,skinbase_vertex:kg,skinning_pars_vertex:Dg,skinning_vertex:Fg,skinnormal_vertex:Ng,specularmap_fragment:Ug,specularmap_pars_fragment:Bg,tonemapping_fragment:Og,tonemapping_pars_fragment:zg,transmission_fragment:Vg,transmission_pars_fragment:Hg,uv_pars_fragment:Gg,uv_pars_vertex:Wg,uv_vertex:qg,worldpos_vertex:Xg,background_vert:Yg,background_frag:jg,backgroundCube_vert:Zg,backgroundCube_frag:Jg,cube_vert:Kg,cube_frag:$g,depth_vert:Qg,depth_frag:tb,distance_vert:eb,distance_frag:nb,equirect_vert:ib,equirect_frag:rb,linedashed_vert:ob,linedashed_frag:sb,meshbasic_vert:ab,meshbasic_frag:cb,meshlambert_vert:lb,meshlambert_frag:hb,meshmatcap_vert:ub,meshmatcap_frag:fb,meshnormal_vert:db,meshnormal_frag:pb,meshphong_vert:mb,meshphong_frag:gb,meshphysical_vert:bb,meshphysical_frag:xb,meshtoon_vert:yb,meshtoon_frag:Mb,points_vert:vb,points_frag:Sb,shadow_vert:_b,shadow_frag:wb,sprite_vert:Ab,sprite_frag:Tb},It={common:{diffuse:{value:new vn(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ae},alphaMap:{value:null},alphaMapTransform:{value:new ae},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ae}},envmap:{envMap:{value:null},envMapRotation:{value:new ae},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ae}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ae}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ae},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ae},normalScale:{value:new pn(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ae},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ae}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ae}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ae}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new vn(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new vn(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ae},alphaTest:{value:0},uvTransform:{value:new ae}},sprite:{diffuse:{value:new vn(16777215)},opacity:{value:1},center:{value:new pn(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ae},alphaMap:{value:null},alphaMapTransform:{value:new ae},alphaTest:{value:0}}},sf={basic:{uniforms:Wn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.fog]),vertexShader:me.meshbasic_vert,fragmentShader:me.meshbasic_frag},lambert:{uniforms:Wn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.fog,It.lights,{emissive:{value:new vn(0)},envMapIntensity:{value:1}}]),vertexShader:me.meshlambert_vert,fragmentShader:me.meshlambert_frag},phong:{uniforms:Wn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.fog,It.lights,{emissive:{value:new vn(0)},specular:{value:new vn(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:me.meshphong_vert,fragmentShader:me.meshphong_frag},standard:{uniforms:Wn([It.common,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.roughnessmap,It.metalnessmap,It.fog,It.lights,{emissive:{value:new vn(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:me.meshphysical_vert,fragmentShader:me.meshphysical_frag},toon:{uniforms:Wn([It.common,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.gradientmap,It.fog,It.lights,{emissive:{value:new vn(0)}}]),vertexShader:me.meshtoon_vert,fragmentShader:me.meshtoon_frag},matcap:{uniforms:Wn([It.common,It.bumpmap,It.normalmap,It.displacementmap,It.fog,{matcap:{value:null}}]),vertexShader:me.meshmatcap_vert,fragmentShader:me.meshmatcap_frag},points:{uniforms:Wn([It.points,It.fog]),vertexShader:me.points_vert,fragmentShader:me.points_frag},dashed:{uniforms:Wn([It.common,It.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:me.linedashed_vert,fragmentShader:me.linedashed_frag},depth:{uniforms:Wn([It.common,It.displacementmap]),vertexShader:me.depth_vert,fragmentShader:me.depth_frag},normal:{uniforms:Wn([It.common,It.bumpmap,It.normalmap,It.displacementmap,{opacity:{value:1}}]),vertexShader:me.meshnormal_vert,fragmentShader:me.meshnormal_frag},sprite:{uniforms:Wn([It.sprite,It.fog]),vertexShader:me.sprite_vert,fragmentShader:me.sprite_frag},background:{uniforms:{uvTransform:{value:new ae},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:me.background_vert,fragmentShader:me.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ae}},vertexShader:me.backgroundCube_vert,fragmentShader:me.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:me.cube_vert,fragmentShader:me.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:me.equirect_vert,fragmentShader:me.equirect_frag},distance:{uniforms:Wn([It.common,It.displacementmap,{referencePosition:{value:new tt},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:me.distance_vert,fragmentShader:me.distance_frag},shadow:{uniforms:Wn([It.lights,It.fog,{color:{value:new vn(0)},opacity:{value:1}}]),vertexShader:me.shadow_vert,fragmentShader:me.shadow_frag}};sf.physical={uniforms:Wn([sf.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ae},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ae},clearcoatNormalScale:{value:new pn(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ae},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new ae},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ae},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ae},sheen:{value:0},sheenColor:{value:new vn(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ae},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ae},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ae},transmissionSamplerSize:{value:new pn},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ae},attenuationDistance:{value:0},attenuationColor:{value:new vn(0)},specularColor:{value:new vn(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ae},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ae},anisotropyVector:{value:new pn},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ae}}]),vertexShader:me.meshphysical_vert,fragmentShader:me.meshphysical_frag};var Pb=new ae;Pb.set(-1,0,0,0,1,0,0,0,1);var F6={[vl]:"LINEAR_TONE_MAPPING",[Sl]:"REINHARD_TONE_MAPPING",[_l]:"CINEON_TONE_MAPPING",[wl]:"ACES_FILMIC_TONE_MAPPING",[Tl]:"AGX_TONE_MAPPING",[Pl]:"NEUTRAL_TONE_MAPPING",[Al]:"CUSTOM_TONE_MAPPING"};var N6=new Float32Array(16),U6=new Float32Array(9),B6=new Float32Array(4);var O6={[vl]:"Linear",[Sl]:"Reinhard",[_l]:"Cineon",[wl]:"ACESFilmic",[Tl]:"AgX",[Pl]:"Neutral",[Al]:"Custom"};var z6={[Hu]:"SHADOWMAP_TYPE_PCF",[Gu]:"SHADOWMAP_TYPE_VSM"};var V6={[Yu]:"ENVMAP_MODE_REFRACTION"};var H6={[Wu]:"ENVMAP_BLENDING_MULTIPLY",[qu]:"ENVMAP_BLENDING_MIX",[Xu]:"ENVMAP_BLENDING_ADD"};var Eb=new ae;Eb.set(-1,0,0,0,1,0,0,0,1);var G6=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var U0=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],mr=Object.fromEntries(U0.map((n,t)=>[n,t])),On={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},Dl=On.fore[2][1];function qr({leg:n,deep:t,long:e,wide:i,neck:r,skull:o,bone:a,muscle:s,mane:l=On.mane,tail:h=1}){let u=w=>w<Dl?w*n:Dl*n+(w-Dl)*t,f=([w,_,A])=>[w*i,u(_),A*e],c=w=>w.map(f),[d,p,m,...b]=On.spine,[,x,g]=On.spine[3],[,y,v]=f(On.spine[3]),M=b.map(([,w,_])=>{let A=r.long*(w-x),P=r.long*(_-g),R=Math.sin(r.up),T=Math.cos(r.up);return[0,y+A*T+P*R,v+P*T-A*R]}),S=o/On.skull;return{spine:[...c([d,p,m]),...M],tail:[f(On.tail[0]),f(On.tail[1].map((w,_)=>On.tail[0][_]+h*(w-On.tail[0][_])))],switch:h,fore:c(On.fore),hind:c(On.hind),skull:o,ring:On.ring.map(w=>w*S*(1+.3*(r.girth[2]/S-1))),trunk:On.trunk.map(([w,_,A,P,R])=>[w*e,u(_),A*i,P*t,R*t]),neck:On.neck.map((w,_)=>w.map(A=>A*r.girth[_])),bone:a,muscle:s,mane:l,upper:[i,t,e],lower:[a,n,a]}}var Rb={"White-tailed deer":{male:qr({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:On,fawn:qr({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:qr({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:qr({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:qr({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:qr({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:qr({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:qr({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},af=new Map;function $n(n){let t=`${n.kind} ${n.role}`,e=af.get(t);return e||(e=Cb(n,Rb[n.kind][n.role]),af.set(t,e)),e}function Cb(n,t){let e={},[i,r,o,a,s,l,h]=t.spine;Object.assign(e,{pelvis:i,loin:r,chest:o,neck1:a,neck2:s,neck3:l,head:h,tail1:t.tail[0],tail2:t.tail[1]});for(let[p,m]of[["L",1],["R",-1]]){let b=(x,g)=>x.forEach((y,v)=>{let[M,S,w]=g[v];e[y+p]=[m*M,S,w]});b(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),b(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[u,f,c]=t.ring,d=t.skull;return{animal:n,build:t,at:e,skull:d,ring:{middle:[0,-.09*d,-.06*d],axis:[0,.78,.626],wide:u,nape:f,throat:c}}}var Yr={fur:0,horn:1,antler:2,gland:3},Xr=(n,t=0,e=1)=>Math.min(e,Math.max(t,n)),Ib=(n,t,e,i,r)=>t+.5*r*(e-n+r*(2*n-5*t+4*e-i+r*(3*(t-e)+i-n))),B0=31,ls=class{data;limbs=[];owner;reach;constructor(t,e=3){let i=[],r=[],o=t.flatMap(a=>a.pair?[a,Lb(a)]:[a]);for(let a of[...o.filter(s=>!s.carve),...o.filter(s=>s.carve)]){let s=a.stations,l=s.length-1,h=r.length,u=typeof a.joint=="string"?[a.joint]:a.joint,f=p=>{let m=Math.min(l-1,Math.floor(p)),b=p-m,x=g=>s[Xr(m+g,0,l)];return x(0).map((g,y)=>{let v=Ib(x(-1)[y],x(0)[y],x(1)[y],x(2)[y],b);return y<3?v:Math.max(5e-4,v)})},c=l*(l>1?e*(a.swept?2:1):1),d=p=>{let m=f(Math.max(0,p-1)*l/c),b=f(Math.min(c,p+1)*l/c),x=[0,1,2].map(y=>b[y]-m[y]),g=Math.hypot(...x)||1e-6;return x.map(y=>y/g)};for(let p=0;p<c;p++){let m=f(p*l/c),b=f((p+1)*l/c),x=[b[0]-m[0],b[1]-m[1],b[2]-m[2]],g=Math.hypot(...x)||1e-6,y=x.map(P=>P/g),v=a.side??[1,0,0],M=v[0]*y[0]+v[1]*y[1]+v[2]*y[2],S=v.map((P,R)=>P-M*y[R]),w=Math.hypot(...S),_=S.map(P=>P/w),A=[y[1]*_[2]-y[2]*_[1],y[2]*_[0]-y[0]*_[2],y[0]*_[1]-y[1]*_[0]];i.push(m[0],m[1],m[2],x[0],x[1],x[2],..._,...A,...y,m[3],m[4],m[5],b[3],b[4],b[5],p*l/c,(p+1)*l/c,1/(g*g),a.swept?1+(p===0?1:0)+(p===c-1?2:0):0,...d(p),...d(p+1)),r.push(this.limbs.length)}this.limbs.push({tube:a,first:h,last:r.length,blend:a.blend??.02,soft:a.soft??.015,joints:s.map((p,m)=>mr[u[Math.min(m,u.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let a=0;a<r.length;a++){let s=a*B0,l=this.data;this.reach[a]=.5/Math.sqrt(l[s+23])+Math.max(l[s+15],l[s+16],l[s+17],l[s+18],l[s+19],l[s+20])}}near(t,e,i,r){let{data:o,reach:a,limbs:s}=this,l=[];for(let h of s)for(let u=h.first;u<h.last;u++){let f=u*B0,c=t-o[f]-.5*o[f+3],d=e-o[f+1]-.5*o[f+4],p=i-o[f+2]-.5*o[f+5],m=r+h.blend+a[u];c*c+d*d+p*p<m*m&&l.push(u)}return l}along=0;elsewhere=!1;piece(t,e,i,r,o=!1){let a=this.data,s=t*B0,l=e-a[s],h=i-a[s+1],u=r-a[s+2],f=(l*a[s+3]+h*a[s+4]+u*a[s+5])*a[s+23],c=!1;this.elsewhere=!1;let d=a[s+24];if(d){let I=l*a[s+25]+h*a[s+26]+u*a[s+27],L=(a[s+3]-l)*a[s+28]+(a[s+4]-h)*a[s+29]+(a[s+5]-u)*a[s+30];if(c=I>=0&&L>=0,c?f=I/(I+L||1):this.elsewhere=I<0?!(d-1&1):!(d-1&2),o&&this.elsewhere)return 9}f=Xr(f);let p=l-f*a[s+3],m=h-f*a[s+4],b=u-f*a[s+5],x=p*a[s+6]+m*a[s+7]+b*a[s+8],g=p*a[s+9]+m*a[s+10]+b*a[s+11],y=c?0:p*a[s+12]+m*a[s+13]+b*a[s+14],v=a[s+15]+f*(a[s+18]-a[s+15]),M=g>0?16:17,S=a[s+M]+f*(a[s+M+3]-a[s+M]),w=Math.min(v,.5*(a[s+16]+a[s+17]+f*(a[s+19]+a[s+20]-a[s+16]-a[s+17])));this.along=a[s+21]+f*(a[s+22]-a[s+21]);let _=x/v,A=g/S,P=y/w,R=Math.sqrt(_*_+A*A+P*P);if(R<1e-4)return-Math.min(v,S);let T=_/v,E=A/S,C=P/w;return R*(R-1)/Math.sqrt(T*T+E*E+C*C)}tube={d:9,u:0,piece:0,next:0};nearest(t,e,i,r,o){let{owner:a,tube:s}=this,l=a[t[e]],h=!1;for(s.d=9,s.u=0,s.piece=t[e];e<t.length&&a[t[e]]===l;e++){let u=this.piece(t[e],i,r,o,h),f=!this.elsewhere;(f===h?u>=s.d:h)||(h=f,s.d=u,s.u=this.along,s.piece=t[e])}return s.next=e,s}distance(t,e,i,r){let o=9;for(let a=0;a<r.length;){let s=this.limbs[this.owner[r[a]]],{d:l,next:h}=this.nearest(r,a,t,e,i);a=h;let u=s.blend,f=s.tube.carve?o+l:o-l,c=Math.max(0,u-Math.abs(f))/u,d=c*c*u*.25;o=s.tube.carve?Math.max(o,-l)+d:Math.min(o,l)-d}return o}owners(t,e,i,r){let{data:o}=this,a=[];for(let b=0;b<r.length;){let x=this.limbs[this.owner[r[b]]],{d:g,u:y,piece:v,next:M}=this.nearest(r,b,t,e,i);b=M,!x.tube.carve&&!x.tube.relief&&a.push({d:g,u:y,limb:x,piece:v})}let s=Math.min(...a.map(({d:b})=>b)),l=new Float32Array(U0.length),h=[0,0,0],u=0,f=0,c=0,d=a[0];for(let b of a){let{limb:x,d:g,u:y,piece:v}=b,{tube:M}=x;g===s&&(d=b);let S=Math.exp((s-g)/.06);if(S>.004)for(let R=0;R<3;R++)h[R]+=S*(M.flow?.[R]??(M.lay??1)*o[v*B0+12+R]);let w=Math.exp((s-g)/x.soft);if(w<.004)continue;let _=Math.min(x.joints.length-2,Math.floor(y)),A=y-_,P=A*A*(3-2*A);l[x.joints[_]]+=w*(1-P),l[x.joints[_+1]]+=w*P,u+=w*(M.fur??.012),f+=w*(M.breath??0),c+=w}let p=[...l.keys()].sort((b,x)=>l[x]-l[b]).slice(0,4),m=p.reduce((b,x)=>b+l[x],0);return{joints:p,weights:p.map(b=>l[b]/m),lay:h,fur:u/c,breath:f/c,skin:Yr[d.limb.tube.skin??"fur"]}}},Fl=n=>n.replace(/[LR]$/,t=>t==="L"?"R":"L"),Lb=n=>({...n,joint:typeof n.joint=="string"?Fl(n.joint):n.joint.map(Fl),stations:n.stations.map(([t,...e])=>[-t,...e]),...n.side?{side:[n.side[0],-n.side[1],-n.side[2]]}:{},...n.flow?{flow:[-n.flow[0],n.flow[1],n.flow[2]]}:{}}),Nl=U0.map(n=>mr[Fl(n)]),gr=40;var kb=.16,ha=class{room=4096;view=new DataView(new ArrayBuffer(this.room*gr));indices=[];count=0;add(t){if(this.count===this.room){let l=new Uint8Array(this.view.buffer);this.room*=2;let h=new Uint8Array(this.room*gr);h.set(l),this.view=new DataView(h.buffer)}let{view:e}=this,i=this.count*gr,r=(l,h)=>e.setInt16(l,Math.round(32767*Xr(h,-1)),!0),o=(l,h)=>e.setInt8(l,Math.round(127*Xr(h,-1))),a=(l,h)=>e.setUint8(l,Math.round(255*Xr(h)));for(let[l,h]of t.p.entries())e.setFloat32(i+4*l,h,!0);for(let[l,h]of t.n.entries())r(i+12+2*l,h);r(i+18,t.breath??0);for(let[l,h]of(t.lay??[0,-1,0]).entries())o(i+20+l,h);o(i+23,(t.fur??0)/kb);let s=255;for(let l=0;l<4;l++){e.setUint8(i+24+l,t.joints[l]??0);let h=l===0?0:Math.round(255*(t.weights[l]??0));s-=h,l&&e.setUint8(i+28+l,h)}return e.setUint8(i+28,s),e.setUint8(i+32,t.skin),a(i+33,t.shade??1),a(i+34,t.thin??0),a(i+35,t.spare??0),e.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*gr),indices:new Uint32Array(this.indices)}}};function Ul(n,t,e,i){let[r,o,a]=t.cell,s=t.min[0]<=0,l=s?-.5*r:t.min[0],[,h,u]=t.min,f=Math.ceil((t.max[0]-l)/r)+1,c=Math.ceil((t.max[1]-h)/o)+1,d=Math.ceil((t.max[2]-u)/a)+1,p=.4*Math.min(r,a),m=new Float32Array(f*c*d).fill(1),b=(R,T,E)=>R+f*(T+c*E),x=6,g=Math.ceil((f-1)/x),y=Math.ceil((c-1)/x),v=Math.ceil((d-1)/x),M=[],S=.5*x*Math.hypot(r,o,a);for(let R=0;R<v;R++)for(let T=0;T<y;T++)for(let E=0;E<g;E++){let C=l+(E+.5)*x*r,I=h+(T+.5)*x*o,L=u+(R+.5)*x*a,k=n.near(C,I,L,S+.03),D=k.length?n.distance(C,I,L,k):9,F=Math.abs(D)>2.2*S+.01;if(M.push(F?void 0:k),!(F&&D>0))for(let U=R*x;U<=Math.min(d-1,(R+1)*x);U++)for(let N=T*x;N<=Math.min(c-1,(T+1)*x);N++)for(let B=E*x;B<=Math.min(f-1,(E+1)*x);B++){let z=b(B,N,U);F?m[z]=-1:m[z]===1&&(m[z]=n.distance(l+B*r,h+N*o,u+U*a,k)-p)}}let w=(R,T,E,C,I)=>{let k=(U,N,B)=>n.distance(U-.01*I[0],N-.01*I[1],B-.01*I[2],C),D=[k(R+.03,T,E)-k(R-.03,T,E),k(R,T+.03,E)-k(R,T-.03,E),k(R,T,E+.03)-k(R,T,E-.03)],F=Math.hypot(...D)||1;return[D[0]/F,D[1]/F,D[2]/F]},_=new Map,A=(R,T,E)=>{let C=b(R,T,E),I=_.get(C);if(I)return I;let L=M[Math.floor(R/x)+g*(Math.floor(T/x)+y*Math.floor(E/x))]??[],k=0,D=0,F=0,U=0;for(let W=0;W<12;W++){let Y=W>>2,it=W&1,nt=W>>1&1,lt=Y===0?[0,it,nt]:Y===1?[it,0,nt]:[it,nt,0],xt=m[b(R+lt[0],T+lt[1],E+lt[2])],gt=m[b(R+lt[0]+ +(Y===0),T+lt[1]+ +(Y===1),E+lt[2]+ +(Y===2))];if(xt<0==gt<0)continue;let V=xt/(xt-gt);k+=lt[0]+(Y===0?V:0),D+=lt[1]+(Y===1?V:0),F+=lt[2]+(Y===2?V:0),U++}k=l+(R+k/U)*r,D=h+(T+D/U)*o,F=u+(E+F/U)*a;let N=s&&R===0;N&&(k=0);let B=[0,1,0];for(let W=0;W<2;W++){let it=n.distance(k,D,F,L),nt=N?0:n.distance(k+8e-4,D,F,L)-n.distance(k-8e-4,D,F,L),lt=n.distance(k,D+8e-4,F,L)-n.distance(k,D-8e-4,F,L),xt=n.distance(k,D,F+8e-4,L)-n.distance(k,D,F-8e-4,L),gt=Math.hypot(nt,lt,xt)||1;if(B=[nt/gt,lt/gt,xt/gt],W)break;let V=Xr(it*2*8e-4/gt,-.7*o,.7*o);N||(k-=V*B[0]),D-=V*B[1],F-=V*B[2]}let z=n.owners(k,D,F,L),et=W=>Xr(n.distance(k+W*B[0],D+W*B[1],F+W*B[2],L)/W),Q=Xr(.35*et(.012)+.35*et(.03)+.3*et(.06)),ot=z.lay[0]*B[0]+z.lay[1]*B[1]+z.lay[2]*B[2],ct=z.lay.map((W,Y)=>W-ot*B[Y]),yt=Math.hypot(...ct)||1,Mt=ct.map(W=>W/yt),Et=[k,D,F],{skin:Vt,fur:he,breath:se}=z,O={shade:Q,skin:Vt,fur:he,breath:se,...i?.(Et,w(k,D,F,L,B),he)},G=e.add({...O,p:Et,n:B,lay:Mt,joints:z.joints,weights:z.weights}),Z=N?G:e.add({...O,p:[-k,D,F],n:[-B[0],B[1],B[2]],lay:[-Mt[0],Mt[1],Mt[2]],joints:z.joints.map(W=>Nl[W]),weights:z.weights}),rt={left:G,right:Z,p:Et};return _.set(C,rt),rt},P=R=>t.keep?.(...R)??1;for(let R=0;R<d-1;R++)for(let T=0;T<c-1;T++)for(let E=0;E<f-1;E++){let C=m[b(E,T,R)]<0;for(let I=0;I<3;I++){let L=m[b(E+ +(I===0),T+ +(I===1),R+ +(I===2))]<0;if(C===L)continue;let[k,D]=I===0?[[0,1,0],[0,0,1]]:I===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(E<k[0]+D[0]||T<k[1]+D[1]||R<k[2]+D[2])continue;let F=[[0,0],[1,0],[1,1],[0,1]].map(([ot,ct])=>A(E-ot*k[0]-ct*D[0],T-ot*k[1]-ct*D[1],R-ot*k[2]-ct*D[2]));if(F.every(({p:ot})=>P(ot)<=0))continue;C||F.reverse();let[U,N,B,z]=F,et=(ot,ct)=>(ot[0]-ct[0])**2+(ot[1]-ct[1])**2+(ot[2]-ct[2])**2,Q=et(U.p,B.p)<et(N.p,z.p)?[U,N,B,U,B,z]:[N,B,z,N,z,U];e.face(...Q.map(ot=>ot.left)),e.face(...Q.reverse().map(ot=>ot.right))}}}function cf(n,t,e){let i=t[0].length,r=(l,h)=>[l[0]-h[0],l[1]-h[1],l[2]-h[2]],o=l=>{let h=Math.hypot(...l);return h>1e-12?[l[0]/h,l[1]/h,l[2]/h]:void 0},a=[0,-1,0],s=t.map((l,h)=>{let u=l.map((f,c)=>{let d=r(l[(c+1)%i],l[(c+i-1)%i]),p=r(t[Math.min(t.length-1,h+1)][c],t[Math.max(0,h-1)][c]);return o([d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]])});return a=o(u.reduce((f,c)=>c?[f[0]+c[0],f[1]+c[1],f[2]+c[2]]:f,[0,0,0]))??a,l.map((f,c)=>n.add({...e(h,c),p:f,n:u[c]??a}))});for(let l=0;l+1<t.length;l++)for(let h=0;h<i;h++){let u=(h+1)%i,[f,c,d,p]=[s[l][h],s[l][u],s[l+1][u],s[l+1][h]];n.face(f,c,d,f,d,p)}}var Db={"White-tailed deer":{beam:[[0,0,0],[1.6,4,-2.6],[6,8.6,-6],[12.5,12.6,-7],[18.3,16,-3],[21.4,18.6,4],[20.8,20.6,11.5],[17,22,18],[12,23.2,22.5]],radius:[[0,1.95],[.06,1.75],[.3,1.6],[.6,1.3],[.85,.85],[1,.16]],plane:[0,1,.2],tines:[{at:.38,to:[-1.5,21,-1.5],bow:[.8,0,-1.6],from:.18,thick:.62},{at:.075,to:[-.6,10,2.6],bow:[.5,0,.9],from:.3,thick:.5},{at:.58,to:[-2.6,18,.5],bow:[1,0,-1.3],from:.42,thick:.62},{at:.77,to:[-3,10.5,1.5],bow:[.8,0,-.6],from:.68,thick:.62}],pitch:.4,foot:[.025,.058,.046]},"Red deer":{beam:[[0,0,0],[3,6.5,-5],[9,17,-13],[17,30,-19],[25,44,-21],[31,58,-18.5],[34,70,-14],[34.5,81,-10]],radius:[[0,3.3],[.05,2.8],[.35,2.25],[.7,1.95],[.84,2.1],[.93,1.2],[1,.2]],plane:[0,0,1],tines:[{at:.03,to:[5,9,29],bow:[2.5,-5.5,0],from:.18,thick:.56},{at:.46,to:[6,9,24],bow:[2,-4,0],from:.3,thick:.5},{at:.83,to:[-9,17,-7],bow:[1,0,-3],from:.42,thick:.62},{at:.13,to:[6.5,9.5,23],bow:[2.5,-4.5,0],from:.55,thick:.46},{at:.85,to:[6,15,10],bow:[2,-1.5,1],from:.66,thick:.6},{at:.88,to:[8,13,-8],bow:[2,-2,-1],from:.78,thick:.56},{at:.9,to:[-8,13,6],bow:[-1,-1.5,1],from:.9,thick:.52}],pitch:.33,foot:[.026,.056,.048]},"Fallow deer":{beam:[[0,0,0],[2.2,4.5,-4.6],[6.8,11.5,-10.8],[12.6,20,-15.2],[17.6,28.5,-16.4],[20.8,37,-14.6],[22.4,45,-10.8],[22.6,52,-6]],radius:[[0,2.1],[.06,1.75],[.35,1.45],[.55,1.05],[.9,.7],[1,.3]],palm:[[0,0],[.42,0],[.58,2.8],[.75,5],[.87,5.3],[.94,4.6],[.98,3],[1,.8]],plane:[.25,0,1],tines:[{at:.035,to:[2,6,15],bow:[1,-3,0],from:.18,thick:.55},{at:.4,to:[3,6.5,12.5],bow:[1,-2.5,0],from:.32,thick:.52},{at:.55,to:[.4,-3.2,-8],bow:[0,1.2,0],from:.5,thick:.62,flat:1.7},{at:.66,to:[.5,-.4,-7.5],bow:[0,-.7,0],from:.58,thick:.66,flat:2.1},{at:.75,to:[.3,1.8,-7.4],bow:[0,-.8,0],from:.66,thick:.7,flat:2.2},{at:.83,to:[.2,3.8,-7],bow:[0,-.7,0],from:.74,thick:.74,flat:2.2},{at:.9,to:[0,5.8,-5.5],bow:[0,-.5,-.3],from:.8,thick:.9,flat:2.1},{at:.95,to:[-.2,7,-1.5],bow:[0,0,.4],from:.86,thick:.9,flat:2},{at:.93,to:[-.4,5.5,4.2],bow:[0,0,.5],from:.92,thick:.9,flat:1.9}],pitch:.34,foot:[.0235,.058,.055]}},{PI:lf,abs:Fb,cos:Bl,exp:ua,max:xr,min:O0,sin:br}=Math,fa=(n,t,e)=>n+(t-n)*e,$i=(n,t,e)=>{let i=O0(1,xr(0,(e-n)/(t-n)));return i*i*(3-2*i)},da=([n,t,e])=>new tt(n,t,e),z0=n=>new aa(n,!1,"centripetal");function hf(n,t){let e=n.findIndex(([l])=>l>=t),i=e<0?n.length-1:xr(1,e),[r,o]=n[i-1],[a,s]=n[i];return fa(o,s,O0(1,xr(0,(t-r)/(a-r))))}function pa(n,t,e){let i=br(n*127.1+t*311.7+e*74.7)*43758.5453;return i-Math.floor(i)}var uf=(n,t,e,i)=>1+i*(2*pa(n,t,e)-1),Nb=n=>$i(.08,.4,n);function Ub({beam:n},t,e,i){let r=fa(.2,1,$i(.02,.95,t)),o=1.5*r*(pa(e,i,20)-.5),a=z0(n.map(da)).getLength(),s=1-Nb(t);return z0(n.map((l,h)=>{let u=h/(n.length-1),f=o*u**2,c=new tt(.3,.92,.24*u).multiplyScalar(.8*a*u);return da(l).lerp(c,s).multiplyScalar(r*uf(e,i,0,.05)).add(new tt(f,0,-f))}))}var Bb=({from:n},t,e,i,r)=>$i(n-.04,n+.3,e)*uf(i,r,t+1,.16);function Ob(n,t,e,i){let{radius:r,palm:o,plane:a,tines:s}=n,l=fa(.42,1,$i(0,1,t)),h=$i(.42,.95,t),u=Ub(n,t,e,i),f=u.getLength(),c=y=>l*hf(r,y),d=y=>o?h*hf(o,y):0,p=c(.06),m=s.map((y,v)=>Bb(y,v,t,e,i)),b=y=>m[y]>=.06&&(y<=2||pa(e,i,y+40)>=.12),x=y=>s.reduce((v,{at:M,flat:S},w)=>v+(b(w)&&!S?.2*m[w]*ua(-(((y-M)*f/(1.6*p))**2)):0),1+.05*br(.8*y*f+40*pa(e,i,30))*$i(0,.1,y)),g=[{part:"stalk",start:-4,pale:0,plane:new tt(0,0,1),curve:z0([new tt(-.6,-3.4,1.4),new tt(-.3,-1.6,.6),new tt(0,.15,0)]),size:y=>[fa(1.02,.86,y)*p,fa(1.02,.86,y)*p]},{part:"beam",start:0,pale:0,plane:da(a),curve:u,size:y=>[c(y)*x(y)+d(y),c(y)*x(y)]}];return s.forEach(({at:y,to:v,bow:M,thick:S,flat:w=0},_)=>{if(!b(_))return;let A=m[_],P=da(v).multiplyScalar(A),R=da(M).multiplyScalar(A),T=c(y),E=u.getPointAt(y).addScaledVector(P.clone().normalize(),(w?.55:.72)*d(y)),C=(k,D)=>E.clone().addScaledVector(P,k).addScaledVector(R,D),I=xr(.35,S*T*(.6+.4*A)),L=P.length();g.push({part:"tine",start:y*f,pale:$i(.6,1,y),flat:w>0,curve:z0([E,C(.36,1),C(.72,.75),C(1,0)]),plane:w?u.getTangentAt(y):Fb(v[2])>v[1]?new tt(1,0,0):new tt(0,0,1),size:k=>{let D=w?1:1+.75*ua(-xr(0,k*L-.6*T)/(.55*T)),F=I*D*(.08+.92*(1-k)**.62);return[F+h*w*A*(1-$i(0,.85,k)),F]}})}),g}function zb(n,{pitch:t,foot:e},i){let{at:{head:r},skull:o}=$n(n),a=o/.3,s=Bl(t),l=br(t),h=({x:f,y:c,z:d})=>[i*f,c*s+d*l,d*s-c*l];return{turn:h,place:f=>{let[c,d,p]=h(f);return[i*e[0]*a+c/100,r[1]+e[1]*a+d/100,r[2]+e[2]*a+p/100]}}}function ff(n,t,e,i,r){if(t<=0)return;let o=Db[n.kind],a=[24,14,7,5][i],s=[.55,1.1,2.4,5][i];for(let l of[1,-1]){let{turn:h,place:u}=zb(n,o,l);for(let{part:f,curve:c,size:d,plane:p,start:m,pale:b,flat:x}of Ob(o,t,e,l)){let g=c.getLength(),y=xr(3,Math.round(g/s)),v=f==="stalk",M=f==="beam",S=Array.from({length:y+1},(L,k)=>k/y);M&&i<2&&S.splice(1,1,...[.15,.35,.6,.85,1.15].map(L=>L/g));let w=S.map(L=>{let k=c.getPointAt(L),D=c.getTangentAt(L),F=L*g,[U,N]=d(L),B=p.clone().addScaledVector(D,-p.dot(D)).normalize(),z=D.clone().cross(B),et=xr(0,L-.1/g),Q=O0(1,L+.1/g),[ot,ct]=d(et),[yt,Mt]=d(Q),Et=(Q-et)*g,Vt=M?.24*ua(-(((F-.6)/.45)**2)):0;return Array.from({length:a+1},(he,se)=>{let O=2*lf*se/a,G=Bl(O),Z=br(O),rt=Vt*(.55+.9*pa(e,3*l,se%a)),W=v?0:.05*(1-$i(.45,.85,L))*(br(5*O+2.4*br(.23*F+9*e))+.5*br(3*O-1.7*br(.31*F+4*e))),Y=1+rt+W*(U>2*N?.3:1),it=(G*G*(yt-ot)+Z*Z*(Mt-ct))/Et-2*N*rt*(F-.6)/.45**2;return r.add({p:u(k.clone().addScaledVector(B,U*Y*G).addScaledVector(z,N*Y*Z)),n:h(B.clone().multiplyScalar(G/U).addScaledVector(z,Z/N).normalize().addScaledVector(D,-xr(-1.5,O0(1.5,it))).normalize()),lay:h(D),joints:[mr.head],weights:[1],fur:0,skin:Yr.antler,shade:1-(M?.4*ua(-2*F):v||x?0:.45*ua(-F/1.6)),thin:se/a,spare:xr(b,$i(M?.6:.35,1,L)),own:(m+F)/100})})}),_=(L,k,D)=>r.face(...l>0?[L,k,D]:[L,D,k]);for(let L=0;L+1<w.length;L++)for(let k=0;k<a;k++){let[D,F,U,N]=[w[L][k],w[L][k+1],w[L+1][k],w[L+1][k+1]];_(D,F,U),_(F,N,U)}let[A,...P]=w.at(-1);for(let L=0;L+2<a;L++)_(A,P[L],P[L+1]);if(!M)continue;let R=c.getTangentAt(0).negate(),[T]=d(0),E=p.clone().addScaledVector(R,-p.dot(R)).normalize(),C=E.clone().cross(R),I=Array.from({length:a},(L,k)=>{let D=2*lf*k/a;return r.add({p:u(E.clone().multiplyScalar(1.1*T*Bl(D)).addScaledVector(C,1.1*T*br(D))),n:h(R),lay:h(E),joints:[mr.head],weights:[1],fur:0,skin:Yr.antler,shade:.5,thin:k/a,spare:0,own:0})});for(let L=1;L+1<a;L++)_(I[0],I[L+1],I[L])}}}var Rn=(n,t,e)=>[n[0]+e*(t[0]-n[0]),n[1]+e*(t[1]-n[1]),n[2]+e*(t[2]-n[2])],Qi=[0,-1,-.12],Vb=[0,-.12,-1];function Ol(n){let{build:{trunk:t}}=$n(n);return e=>{let i=t.findIndex(([c])=>c>e),r=i<0?t.length-2:Math.max(0,i-1),o=t[r],a=t[r+1],s=Math.min(1,Math.max(0,(e-o[0])/(a[0]-o[0]))),[,l,h,u,f]=o.map((c,d)=>c+s*(a[d]-c));return{middle:l,half:h,above:u,below:f}}}function V0(n){let{at:t,ring:e,skull:i,build:{trunk:r,neck:o,bone:a,muscle:s,mane:l,switch:h,upper:u,lower:f}}=$n(n),[c,d,p]=u,m=(k,D,F,U)=>{let N=t[k],B=/^(cannon|pastern|hoof|shank|fetlock|claw)/.test(k)?f:u;return[N[0]+B[0]*D,N[1]+B[1]*F,N[2]+B[2]*U]},b=([k,D,F],U,N=U,B=N)=>[k,D,F,s*U,s*N,s*B],x=([k,D,F],U,N=U,B=N)=>[k,D,F,a*U,a*N,a*B],g=([k,D,F],[U,N,B])=>[k,D,F,U,N,B],[y,v,M]=e.middle,S=[t.head[0]+y,t.head[1]+v,t.head[2]+M],w=[0,S[1]+i/6*e.axis[1],S[2]+i/6*e.axis[2]],_=.7,A=Ol(n),P=(k,D,F)=>{let{middle:U,half:N,above:B,below:z}=A(k),et=D*Math.PI/2;return[(N-F)*Math.cos(et),U+((D>0?B:z)-F)*Math.sin(et),k]},R=[{joint:["pelvis","pelvis","pelvis","loin","loin","chest","chest","chest","chest"],lay:-1,soft:.05,breath:.5,fur:.014,stations:r.map(([k,D,F,U,N])=>[0,D,k,F,U,N])},{joint:["chest","neck1","neck2","neck3","head","head"],lay:-1,blend:.08,soft:.05,fur:l,swept:!0,stations:[g(Rn(t.chest,t.neck1,.55),[1.02*o[0][0],1.05*o[0][1],o[0][2]]),g(t.neck1,o[0]),g(t.neck2,o[1]),g(Rn(t.neck2,S,.55),o[2]),g(S,[e.wide,e.nape,e.throat]),g(w,[_*e.wide,_*e.nape,_*e.throat])]},{joint:["tail1","tail1","tail2","tail2","tail2"],blend:.035,fur:.07*h,stations:[b(m("tail1",0,.005,.03),.032,.024,.022),b(Rn(t.tail1,t.tail2,.5),.034,.015,.017),b(t.tail2,.042,.013,.016),b(m("tail2",0,-.085*h,-.012),.042,.012,.014),b(m("tail2",0,-.165*h,-.016),.013,.007,.007)]},{joint:["pelvis","loin","loin","chest","chest"],relief:!0,blend:.04,stations:[-.32,-.18,0,.16,.29].map(k=>{let[,D]=P(p*k,1,.012*a);return x([0,D,p*k],.012)})}],T=Array.from({length:9},(k,D)=>{let F=(.205-.036*D)*p;return{pair:!0,joint:"chest",relief:!0,blend:.012,stations:[.62,.3,-.05,-.38+.03*D].map((U,N)=>x(P(F-(.0066*N+.00165*D)*N*p,U,.0105*a),.0052,.0068))}}),E=[{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.45,-.9],stations:[b(m("bladeL",.006,-.005,.012),.022,.03,.03),b(Rn(m("bladeL",.034,0,.028),t.armL,.5),.028,.034,.03),b(m("armL",.002,.018,.008),.026,.03,.03)]},{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.5,-.87],stations:[b(m("bladeL",.01,-.015,-.045),.02,.04,.035),b(Rn(m("bladeL",.036,0,-.05),t.armL,.45),.03,.045,.045),b(m("armL",.004,.03,-.03),.028,.03,.035)]},{pair:!0,joint:["bladeL","bladeL","armL"],relief:!0,blend:.014,stations:[x(m("bladeL",.032,-.02,0),.006),x(Rn(m("bladeL",.072,0,.006),t.armL,.5),.0075),x(m("armL",.03,.032,-.006),.008)]},{pair:!0,joint:["armL","armL","forearmL"],blend:.045,soft:.03,flow:[0,-.75,-.6],stations:[b(m("armL",0,.012,0),.032,.034,.04),b(Rn(t.armL,t.forearmL,.5),.038,.034,.044),b(m("forearmL",.004,.01,.008),.032,.032,.034)]},{pair:!0,joint:["bladeL","armL","forearmL"],blend:.045,soft:.035,flow:[0,-.7,-.7],stations:[b(m("bladeL",.036,-.105,-.035),.026,.05,.045),b(m("forearmL",.008,.12,.015),.036,.055,.052),b(m("forearmL",.004,.025,-.022),.026,.032,.026)]},{pair:!0,joint:"forearmL",blend:.012,soft:.02,flow:Qi,stations:[x(m("forearmL",-.002,.032,-.034),.0125,.013,.012),x(m("forearmL",-.004,.004,-.03),.012,.012,.011)]},{pair:!0,joint:["chest","chest","chest"],blend:.06,flow:Qi,stations:[b([.03*c,t.armL[1]+.02*d,t.armL[2]+.018*p],.03,.034,.034),b([.038*c,t.armL[1]-.065*d,t.armL[2]-.02*p],.034,.036,.034),b([.04*c,t.forearmL[1]-.008*d,t.forearmL[2]+.02*p],.028,.03,.03)]}],C=[{pair:!0,joint:"pelvis",relief:!0,blend:.035,stations:[x(m("thighL",.018,.062,.135),.014),x(m("thighL",.004,.078,.085),.012)]},{pair:!0,joint:["pelvis","pelvis","thighL","pelvis"],blend:.06,soft:.05,flow:Vb,stations:[b(m("thighL",-.012,.055,.12),.04,.042,.04),b(m("thighL",-.008,.035,.045),.052,.055,.06),b(m("thighL",-.01,.015,-.04),.05,.052,.06),b(m("thighL",-.03,-.015,-.128),.03,.034,.036)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.75,-.66],stations:[b(m("thighL",.01,.03,.105),.032,.03,.05),b(m("thighL",.022,-.07,.078),.04,.04,.07),b(m("thighL",.028,-.16,.075),.038,.032,.06),b(m("gaskinL",.002,.008,.012),.026,.022,.03)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.8,-.6],stations:[b(m("thighL",-.028,0,-.128),.032,.05,.032),b(m("thighL",-.004,-.085,-.095),.046,.085,.04),b(m("thighL",.008,-.17,-.055),.042,.085,.034),b(m("thighL",.008,-.25,-.055),.026,.045,.02)]},{pair:!0,joint:["loin","pelvis","gaskinL"],blend:.05,soft:.05,flow:[0,-.7,-.7],stations:[b(m("gaskinL",-.012,.075,.125),.012,.03,.03),b(m("gaskinL",-.008,.05,.065),.012,.024,.03),b(m("gaskinL",-.004,.015,.02),.014,.016,.024)]}],I=(k,D,F,U)=>[{pair:!0,joint:[k,k,k,D],blend:.012,flow:Qi,fur:.007,stations:[x(Rn(t[k],t[D],U),.0125,.0135,.0125),x(Rn(t[k],t[D],.45),.0105,.0112,.0095),x(Rn(t[k],t[D],.86),.0118,.0112,.0105),x(t[D],.0155,.0145,.0145)]},{pair:!0,joint:[k,k,D],blend:.005,flow:Qi,fur:.009,stations:[x(m(k,0,-.035,-.0165),.0085,.006,.0075),x(Rn(m(k,0,0,-.0185),m(D,0,0,-.018),.5),.0068,.0055,.0062),x(m(D,0,.006,-.015),.0115,.008,.0085)]},...[-1,1].map(N=>({pair:!0,joint:[D,D,F],blend:.007,flow:Qi,fur:.008,stations:[x(m(D,.0055*N,-.004,.001),.0092,.0125,.0125),x(Rn(m(D,.0078*N,0,.002),m(F,.0092*N,0,-.002),.55),.0088,.0112,.0112),x(m(F,.0098*N,.003,-.004),.0098,.0128,.0145)]}))],L=[{pair:!0,joint:["forearmL","forearmL","forearmL","cannonL"],blend:.03,soft:.02,flow:Qi,fur:.009,stations:[x(m("forearmL",.002,0,.004),.032,.036,.036),x(Rn(t.forearmL,t.cannonL,.28),.0265,.031,.031),x(Rn(t.forearmL,t.cannonL,.62),.018,.0205,.0195),x(Rn(t.forearmL,t.cannonL,.9),.0165,.0175,.0165)]},{pair:!0,joint:"cannonL",blend:.012,soft:.012,flow:Qi,fur:.007,stations:[x(m("cannonL",0,.018,.003),.0182,.0165,.0155),x(m("cannonL",0,-.016,.001),.0162,.0145,.0145)]},{pair:!0,joint:"forearmL",blend:.012,soft:.012,flow:Qi,stations:[x(m("cannonL",-.002,.018,-.014),.008,.008,.0095),x(m("cannonL",-.002,0,-.0145),.0075,.007,.0085)]},...I("cannonL","pasternL","hoofL",.06),{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.035,soft:.025,flow:[0,-.9,-.4],fur:.01,stations:[x(m("gaskinL",-.002,-.004,-.008),.034,.034,.05),x(Rn(t.gaskinL,t.shankL,.32),.0315,.031,.04),x(Rn(t.gaskinL,t.shankL,.66),.0205,.0205,.0215),x(m("shankL",0,.012,.008),.0165,.0165,.015)]},{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.03,soft:.02,flow:[0,-.9,-.4],fur:.012,stations:[b(m("gaskinL",0,-.03,-.125),.028,.06,.04),x(m("gaskinL",-.005,-.095,-.135),.0145,.05,.028),x(m("shankL",-.001,.082,-.012),.0095,.042,.014),x(m("shankL",0,.046,-.03),.0095,.03,.011)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:Qi,fur:.01,stations:[x(m("shankL",0,.046,-.032),.0098,.0085,.0085),x(m("shankL",0,.006,-.022),.0125,.017,.0125),x(m("shankL",0,-.032,-.0145),.0118,.015,.0105)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:Qi,fur:.008,stations:[x(m("shankL",0,.012,.004),.0178,.0165,.016),x(m("shankL",0,-.026,.001),.0145,.014,.013)]},...I("shankL","fetlockL","clawL",.1)];return[...R,...C,...E,...L,...T].map(k=>({...k,blend:s*(k.blend??.02),soft:s*(k.soft??.015)}))}function H0(n){let{at:t,ring:{middle:[e,i,r],axis:o}}=$n(n);return(a,s,l)=>(a-t.head[0]-e)*o[0]+(s-t.head[1]-i)*o[1]+(l-t.head[2]-r)*o[2]}var df=32;function pf({vertices:n,indices:t},e){let i=new DataView(n),r=new DataView(new ArrayBuffer(e*df)),o=new Float64Array(t.length/3),a=(f,c)=>i.getFloat32(f*gr+4*c,!0),s=(f,c)=>i.getInt8(f*gr+c),l=0;for(let f=0;f<o.length;f++){let[c,d,p]=[t[3*f],t[3*f+1],t[3*f+2]];if(i.getUint8(c*gr+32)===Yr.fur){let m=[0,1,2].map(x=>a(d,x)-a(c,x)),b=[0,1,2].map(x=>a(p,x)-a(c,x));l+=Math.hypot(m[1]*b[2]-m[2]*b[1],m[2]*b[0]-m[0]*b[2],m[0]*b[1]-m[1]*b[0])}o[f]=l}let h=7,u=()=>(h=Math.imul(h^h>>>15,739982445)+1831565813|0,((h^h>>>13)>>>0)/2**32);for(let f=0,c=0;f<e;f++){let d=l*(f+u())/e;for(;c<o.length-1&&o[c]<d;)c++;let p=[t[3*c],t[3*c+1],t[3*c+2]],m=Math.sqrt(u()),b=u(),x=[1-m,m*(1-b),m*b],g=p[x.indexOf(Math.max(...x))],y=f*df,v=g*gr;for(let M=0;M<3;M++)r.setFloat32(y+4*M,p.reduce((S,w,_)=>S+x[_]*a(w,M),0),!0),r.setInt8(y+12+M,Math.round(i.getInt16(v+12+2*M,!0)/258)),r.setInt8(y+16+M,s(g,20+M));r.setInt8(y+15,Math.round(254*u()-127)),r.setInt8(y+19,Math.min(127,Math.round(s(g,23)*(.7+.5*u()+.35*u()**6))));for(let M=0;M<8;M++)r.setUint8(y+20+M,i.getUint8(v+24+M));for(let M=0;M<3;M++)r.setUint8(y+28+M,i.getUint8(v+33+M));r.setUint8(y+31,Math.round(255*Math.min(1,Math.max(0,i.getFloat32(v+36,!0)/.64))))}return r.buffer}var{max:hs,min:Gl}=Math;function Qn(n,t){let e=n.findIndex(([c])=>c>=t),i=e<0?n.length-1:hs(1,e),r=c=>{let[d,p]=[n[c-1],n[c]];return d&&p?(p[1]-d[1])/(p[0]-d[0]):void 0},o=c=>{let d=r(c)??r(c+1),p=r(c+1)??d;return d*p<=0?0:2*d*p/(d+p)},[a,s]=n[i-1],[l,h]=n[i],u=l-a,f=Gl(1,hs(0,(t-a)/u));return s+f*(u*o(i-1)+f*(3*(h-s)-u*(2*o(i-1)+o(i))+f*(u*(o(i-1)+o(i))-2*(h-s))))}var mf={net:[[[0,9.5,276],[0,8.5,286],[0,1,293],[0,-11,295.5],[0,-22,292.5],[0,-32,284.5],[0,-39,273],[0,-46.5,266],[0,-51.5,255],[0,-52.5,241]],[[0,10.5,270],[8.5,9.5,281],[12,1.5,290.5],[13,-11,292.5],[12.5,-22,290],[11,-32,283],[9.5,-39.5,272],[9,-47.5,264],[7.5,-52.5,252.5],[0,-54,234]],[[0,11.5,257],[14.5,10.5,266],[23.5,4,275],[27,-8,278],[25.5,-20,276.5],[21.5,-32,271],[18.5,-40,262],[16.5,-47.5,254],[12,-52.5,243],[0,-54.5,224]],[[0,16,239],[13.5,14,245],[22.5,6.5,250],[26,-5.5,252],[27.5,-18.5,252],[25,-31.5,249],[22.5,-41,244],[19.5,-49.5,237],[13,-55,229],[0,-56.5,209]],[[0,24.5,217],[13.5,23,220],[22.5,14.5,223],[27.5,-.5,225],[29,-15.5,225],[28,-29.5,223],[25.5,-41,219],[20.5,-51.5,213.5],[13.5,-57,206],[0,-58.5,193]],[[0,33.5,192],[14,32,194],[24.5,22,196],[30,6,197],[33.5,-11.5,197],[33,-27.5,196],[29,-41,194],[22.5,-53,190],[14.5,-58.5,185],[0,-59.5,175]],[[0,42.5,167],[16,41,169],[27.5,30.5,170.5],[34.5,13,171.5],[38.5,-6.5,171.5],[38,-25.5,171],[33.5,-41.5,169],[25.5,-54.5,166],[16,-60.5,162],[0,-60.5,155]],[[0,51,144],[19,50,145],[33,40.5,146],[40,22.5,147],[45,-.5,147],[44,-23,146.5],[38,-42.5,145],[28.5,-57.5,142.5],[17.5,-63.5,139],[0,-62,134]],[[0,58.5,120],[23.5,58.5,120.5],[42,50,121],[48,28.5,121.5],[50.5,4.5,122],[47.5,-21,122],[41.5,-43.5,121],[31,-60.5,119.5],[18.5,-66,117],[0,-62.5,114]],[[0,62.5,97],[25.5,62.5,97],[46.5,53.5,97.5],[52.5,30,98],[54,5.5,98.5],[50,-20.5,98.5],[44,-44.5,98],[32.5,-62.5,97],[19.5,-68.5,95],[0,-62.5,93]],[[0,63,73],[24,62.5,73],[43.5,52.5,73],[48.5,31.5,73],[51,8,73.5],[50,-19,74],[45.5,-44.5,74],[34.5,-63.5,74],[21,-69.5,73],[0,-61.5,72]],[[0,60.5,47],[22.5,59,47],[40,49.5,47],[46,32.5,47],[48.5,8.5,47.5],[49.5,-18.5,48],[46,-43,49],[36,-61.5,51],[23,-68,58],[0,-65,60]],[[0,56,20],[21.5,53.5,20],[39,44.5,19],[46.5,29.5,18],[48.5,7,18],[48.5,-19,24],[45,-42,32],[36,-59,41],[22.5,-68,49],[0,-70,53]],[[0,40,-28],[21,37,-28],[38,26,-24],[48,8,-14],[51,-12,-2],[51,-32,12],[47,-50,26],[37,-65,38],[22,-74,47],[0,-77,51]],[[0,12,-66.5],[18.5,9.5,-63.5],[34.5,2.5,-55],[47,-7.5,-42],[53,-20.5,-26.5],[53,-36.5,-6],[47,-54.5,16.5],[34.5,-69,34.5],[18.5,-79,46.5],[0,-82,50.5]]],relief:[[44,14,139,9,4.5,6,-3.2],[41,8.5,146,9,4,6,-2],[48,5,128,9,5,16,1.9],[38,-7,163,9,5,18,1.9],[31,-13,192,8,4,14,.9],[37,-20,158,14,12,20,-1.3],[47,-26,78,12,22,24,2.2],[50,34,70,10,12,11,-2.6],[48,40,92,10,5,12,1.4],[22,11,205,9,5,26,-1.2],[22,-18,256,9,8,12,1.3],[33,-2,188,8,3,16,.5],[37,3,166,8,3,12,.4],[0,-20,288,1.7,9,8,-1.3],[0,57,104,9,14,20,-1.2]],mouth:4.7,eye:{at:[36.5,24,107],axis:[.87,.13,.47],tilt:.24,radius:17.5,width:16.6,upper:10.8,lower:8.4,iris:.15},nose:{at:[15,-7.5,288],axis:[.56,.02,.83],length:8.2,height:3.9,back:275,pad:[[-36,9],[-30,14],[-24,13.5],[-16,11.5],[-10,12.5],[-4,17],[1,18],[6,17],[14,14]]},ear:{at:[38,46,12],axis:[.7,.68,-.2],face:[.35,.05,.93],length:160,width:42,base:19},tear:[[45,16,129],[40,6,152]],jaw:[0,14,52],coat:{cheek:[7758161,6839377],forehead:[7753785,5852223],bridge:[5919051,5458757],crown:[5652272,4602674],throat:[13156531,12893619],chin:[13486271,13288893],eyeRing:[12299931,11840157],earBack:[7494729,6576463],earRim:[3024416,2762274],earInside:[12827567,12696498],noseRing:[4931898,4603705],band:1,lipSpot:1}},zl=[44,36,0],Vl={cheek:[6639935,5786946],forehead:[6307627,4997175],bridge:[5194555,4603705],crown:[5059620,3879466],throat:[8745824,7892321],chin:[11116434,10722192],eyeRing:[8548445,7826527],earBack:[8020816,6971479],band:.12,lipSpot:.35},Hl={cheek:[8546639,7168341],forehead:[6242862,4997432],bridge:[7166022,5919049],crown:[4534049,3682346],eyeRing:[12035727,11247762],earBack:[8086349,6905427],earRim:[4864558,4471346],band:.3,lipSpot:.25},Hb={"White-tailed deer":{male:{along:[[0,0],[107,117],[215,235],[295,320]],above:[[0,1.12],[107,1.1],[165,1.1],[225,1.15],[290,1.14]],below:[[0,1.12],[75,1.18],[165,1.15],[225,1.14],[290,1.14]],wide:[[0,1.1],[60,1.17],[107,1.17],[165,1.16],[225,1.17],[290,1.17]],eye:1.04,iris:.15,ear:{length:165,width:44,base:20,axis:[.93,.2,-.3],at:zl},coat:{}},female:void 0,fawn:{along:[[0,0],[107,73],[215,131],[295,180]],above:[[0,.66],[50,.84],[107,.8],[165,.62],[225,.56],[290,.56]],below:[[0,.62],[75,.64],[165,.56],[225,.52],[290,.54]],wide:[[0,.64],[50,.76],[107,.77],[165,.63],[225,.55],[290,.55]],eye:.8,iris:.05,ear:{length:112,width:32,base:13},coat:{cheek:[8282960,7233104],forehead:[8146227,6048316]}}},"Red deer":{male:{along:[[0,0],[107,153],[215,326],[295,446]],above:[[0,1.48],[50,1.5],[107,1.46],[165,1.42],[225,1.52],[290,1.62]],below:[[0,1.5],[75,1.54],[165,1.44],[225,1.42],[290,1.55]],wide:[[0,1.48],[60,1.52],[107,1.5],[165,1.4],[225,1.46],[290,1.66]],eye:1.18,iris:.75,ear:{length:205,width:52,base:26,axis:[.93,.24,-.3],at:zl},coat:Vl},female:{along:[[0,0],[107,133],[215,283],[295,386]],above:[[0,1.25],[50,1.22],[107,1.18],[165,1.2],[225,1.28],[290,1.36]],below:[[0,1.27],[75,1.24],[165,1.2],[225,1.22],[290,1.32]],wide:[[0,1.26],[60,1.22],[107,1.21],[165,1.17],[225,1.22],[290,1.36]],eye:1.12,iris:.55,ear:{length:208,width:50,base:25,axis:[.66,.72,-.22]},coat:Vl},fawn:{along:[[0,0],[107,94],[215,174],[295,236]],above:[[0,.84],[50,1.02],[107,.96],[165,.8],[225,.77],[290,.8]],below:[[0,.8],[75,.82],[165,.74],[225,.71],[290,.76]],wide:[[0,.81],[50,.93],[107,.92],[165,.79],[225,.74],[290,.8]],eye:.93,iris:.2,ear:{length:142,width:38,base:17},coat:{...Vl,cheek:[7690820,6510668],forehead:[7029805,5457467]}}},"Fallow deer":{male:{along:[[0,0],[107,109],[215,211],[295,291]],above:[[0,1],[50,1.07],[107,1.07],[165,.99],[225,.93],[290,.92]],below:[[0,1],[75,1.06],[165,.98],[225,.9],[290,.92]],wide:[[0,1],[60,1.09],[107,1.09],[165,.98],[225,.9],[290,.92]],eye:1,iris:.35,ear:{length:132,width:39,base:18,axis:[.94,.16,-.3],at:zl},coat:Hl},female:{along:[[0,0],[107,98],[215,189],[295,261]],above:[[0,.88],[50,.95],[107,.94],[165,.85],[225,.8],[290,.8]],below:[[0,.88],[75,.9],[165,.84],[225,.78],[290,.8]],wide:[[0,.88],[60,.92],[107,.92],[165,.84],[225,.78],[290,.8]],eye:.95,iris:.3,ear:{length:126,width:37,base:17},coat:Hl},fawn:{along:[[0,0],[107,70],[215,124],[295,170]],above:[[0,.62],[50,.84],[107,.8],[165,.6],[225,.52],[290,.51]],below:[[0,.58],[75,.61],[165,.54],[225,.48],[290,.5]],wide:[[0,.6],[50,.75],[107,.77],[165,.6],[225,.51],[290,.51]],eye:.77,iris:.15,ear:{length:84,width:29,base:12},coat:{...Hl,cheek:[8940624,7431255]}}}};function Gb({along:n,above:t,below:e,wide:i,eye:r,iris:o,ear:a,coat:s},l){let h=985*l/n.at(-1)[1],u=f=>f.map(([c,d])=>[c,d*h]);return{along:u(n),above:u(t),below:u(e),wide:u(i),eye:r*h,iris:o,coat:s,ear:{...a,length:a.length*h,width:a.width*h,base:a.base*h}}}function Wb(n,{along:t,above:e,below:i,wide:r,eye:o,iris:a,ear:s,coat:l}){let h=t.map(([P,R])=>[R,P]),u=t.at(-1)[1]/t.at(-1)[0],f=(P,R)=>R<0?R*u:Qn(P,R),c=([P,R,T])=>[P*Qn(r,T),R*Qn(R>0?e:i,T),f(t,T)],{at:d,axis:p,radius:m,width:b,upper:x,lower:g,tilt:y}=n.eye,v=n.nose,M=v.at[2],S=Qn(r,M),w=c(d),_=o,A=m*(_-Qn(r,d[2]));return{net:n.net.map(P=>P.map(c)),relief:n.relief.map(([P,R,T,E,C,I,L])=>{let k=Qn(r,T);return[...c([P,R,T]),E*k,C*k,I*u,L*Math.sqrt(u)]}),mouth:n.mouth,jaw:c(n.jaw),tear:[c(n.tear[0]),c(n.tear[1])],eye:{at:[w[0]-.8*A,w[1],w[2]-.3*A],axis:p,tilt:y,radius:m*_,width:b*_,upper:x*_,lower:g*_,iris:a},nose:{at:c(v.at),axis:v.axis,length:v.length*S,height:v.height*S,back:f(t,v.back),pad:v.pad.map(([P,R])=>[P*Qn(P>0?e:i,M),R*S])},ear:{at:c(s.at??n.ear.at),axis:s.axis??n.ear.axis,face:n.ear.face,length:s.length,width:s.width,base:s.base},coat:{...n.coat,...l},from:{plain:n,home:({x:P,y:R,z:T})=>{let E=T<0?T/u:Qn(h,T);return new tt(P/Qn(r,E),R/Qn(R>0?e:i,E),E)}}}}function qb(n,{ring:t,skull:e,at:i},r){let a=new tt(...t.middle).multiplyScalar(1e3),s=new tt(...t.axis).normalize(),l=new tt(0,s.z,-s.y),h=e/.3,u=n[0].length-1,f=(g,y,v)=>{let M=1e3*(1-g/(700*h)),S=Math.cos(y);return a.clone().addScaledVector(s,g).addScaledVector(l,(M*(S>0?t.nape:t.throat)+v)*S).add(new tt((M*t.wide+v)*Math.sin(y),0,0))},c=g=>{let y=g.clone().sub(a).addScaledVector(s,-d(g)).normalize();for(let v=0;v<6;v++){let[M,S,w]=[g.x,g.y,g.z].map((_,A)=>_/1e3+i.head[A]);g.addScaledVector(y,-1e3*r.distance(M,S,w,r.near(M,S,w,.05))-.8)}return g},d=g=>g.clone().sub(a).dot(s),p=n.slice(0,-1).map((g,y)=>g.map(v=>{let M=new tt(...v),S=d(M);if(y<n.length-6||S>60*h)return M;let w=M.clone().sub(a).addScaledVector(s,-S),_=w.dot(l),A=f(hs(0,S),Math.atan2(w.x/t.wide,_/(_>0?t.nape:t.throat)),2),P=w.length()<A.clone().sub(a).addScaledVector(s,-hs(0,S)).length(),R=Gl(1,hs(0,P?(60*h-S)/(36*h):(34*h-S)/(26*h)));return M.lerp(A,P?R:R*R*(3-2*R))})),m=p.at(-1),b=m.map((g,y)=>c(f(-6*h,y*Math.PI/u,0))),x=m.map((g,y)=>f(Gl(14*h,.5*hs(0,d(g))),y*Math.PI/u,1));return[...p,x,b].map(g=>g.map(({x:y,y:v,z:M},S)=>[S%u?y:0,v,M]))}var gf=new Map;function bf(n){let t=`${n.kind} ${n.role}`,e=gf.get(t);if(e)return e;let i=Hb[n.kind][n.role],r=$n(n),o=i?Wb(mf,Gb(i,r.skull)):mf,{middle:[a,s,l],axis:h}=r.ring,u={...o,net:qb(o.net,r,new ls(V0(n))),neck:{at:[1e3*a,1e3*s,1e3*l],axis:h}};return gf.set(t,u),u}var tn={skull:0,ear:1,upperLid:2,lowerLid:3,jaw:4,nostril:5,eye:6},We={fur:0,leather:1,rim:2,ear:3,eye:4,dark:5,mouth:6};function Xb({ear:{at:n,axis:t,face:e,length:i,width:r,base:o}}){let a=Sn(n),s=Sn(t).normalize(),l=Sn(e).addScaledVector(s,-Sn(e).dot(s)).normalize(),h=l.clone().cross(s),u=[[0,Mr],[.05,Mr],[.14,2.5],[.28,1.7],[.5,1.24],[.8,1.05],[1,.9]],f=[[0,o],[.06,o*1.08],[.17,r*.7],[.32,r*.93],[.52,r],[.68,r*.9],[.82,r*.67],[.92,r*.4],[.975,r*.19],[1,.6]],c=i/160;function d(p,m,b){let x=Qn(u,Ze(0,p)),y=Qn(f,Ze(0,p))*(1+.09*Rt(.1,.4,p)*m*m*(m>0?-1:1))/(x>Mr/2?1:Cn(x)),v=m*x,M=l.clone().multiplyScalar(Hi(v)).addScaledVector(h,-Cn(v));return a.clone().addScaledVector(s,p*i).addScaledVector(l,-.5*y*(1-Hi(x))+y-9*c*p*p).addScaledVector(h,c*(5*Cn(Mr*p)-6*p*p)).addScaledVector(M,b*c-y)}return{shell:d,root:a,out:s,front:l,across:h}}var{PI:Mr,abs:Ln,atan2:Wl,cos:Hi,exp:Gi,hypot:ql,max:Ze,min:yr,sin:Cn,sqrt:Xl}=Math,bi=(n,t=0,e=1)=>yr(e,Ze(t,n)),Ce=(n,t,e)=>n+(t-n)*e,Rt=(n,t,e)=>{let i=bi((e-n)/(t-n));return i*i*(3-2*i)},Sn=([n,t,e])=>new tt(n,t,e);function Yb({net:n,relief:t,mouth:e}){let i=n.length,r=n[0].length,o=r-1,a=r/2,s=n.map(m=>m.map(Sn)),l=s.map(m=>m.map(b=>b.clone())),h=r+4,u=new Float64Array(3*h*(i+4));function f(m,b){if(m<0||b<0||b>o){let[y,v,M]=f(Ln(m),b<0?-b:b>o?2*o-b:b);return[m<0!=(b<0||b>o)?-y:y,v,M]}if(m<i)return l[m][b].toArray();let x=f(i-1,b),g=f(2*i-2-m,b);return[2*x[0]-g[0],2*x[1]-g[1],2*x[2]-g[2]]}let c=()=>{for(let m=-2;m<i+2;m++)for(let b=-2;b<r+2;b++)u.set(f(m,b),3*((m+2)*h+b+2))},d=m=>[(1-m)**3/6,(3*m**3-6*m*m+4)/6,(3*(m+m*m-m**3)+1)/6,m**3/6];function p(m,b){let x=bi(Math.floor(m),-1,i-1),g=bi(Math.floor(b),-1,o),y=d(m-x),v=d(b-g),M=0,S=0,w=0;for(let _=0;_<4;_++)for(let A=0;A<4;A++){let P=y[_]*v[A],R=3*((x+_+1)*h+g+A+1);M+=P*u[R],S+=P*u[R+1],w+=P*u[R+2]}return new tt(M,S,w)}c();for(let m=0;m<4;m++)l=l.map((b,x)=>b.map((g,y)=>g.clone().add(s[x][y]).sub(p(x,y)))),c();return(m,b)=>{let x=p(m,b),g=.02,y=0;for(let[v,M,S,w,_,A,P]of t){let R=((Ln(x.x)-v)/w)**2+((x.y-M)/_)**2+((x.z-S)/A)**2;R<9&&(y+=P*Gi(-R))}if(y-=(1-Rt(e-.4,e+.5,m))*2.6*Gi(-(((b-a)/.17)**2)),Ln(y)>.001){let v=p(m+g,b).sub(p(m-g,b));x.addScaledVector(p(m,b+g).sub(p(m,b-g)).cross(v).normalize(),y)}return(b===0||b===o||m===0)&&(x.x=0),x}}var us=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],In=(n,t,e)=>[Ce(n[0],t[0],e),Ce(n[1],t[1],e),Ce(n[2],t[2],e)];function xf(n,t){let e=Object.fromEntries(Object.entries(n.coat).map(([p,m])=>[p,us(typeof m=="number"?0:m[t])])),{band:i,lipSpot:r}=n.coat,{plain:o,home:a}=n.from??{plain:n,home:p=>p},{eye:s,nose:l,ear:h}=o,u=Sn(s.at).addScaledVector(Sn(s.axis).normalize(),s.radius*.9),f=l.at[2],c=Sn(h.at),d={from:Sn(o.tear[0]),to:Sn(o.tear[1])};return(p,m)=>{let b=a(p),x=Ln(b.x),g=f-b.z,y=Rt(.2,.85,m.y),v=In(e.cheek,e.bridge,Ze(y,1-Rt(42,122,g-.8*Ze(0,b.y+8))));v=In(v,e.forehead,y*Rt(120,170,g)),v=In(v,e.crown,Rt(.5,.95,m.y)*Rt(195,235,g)*(1-Rt(14,40,x)));let M=Rt(.35,.8,-m.y);v=In(v,e.throat,M*Rt(70,130,g)*(1-Rt(205,245,g)));let S=Rt(25.5,30,-b.y)*(1-Rt(45,80,g));v=In(v,e.chin,S);let w=Rt(3,12,x-.4*Ze(0,b.y)),_=g-16-.3*Ze(0,b.y+6);v=In(v,e.noseRing,(1-Rt(6,12,_))*(1-S)),v=In(v,e.chin,i*w*(.42+.38*Rt(-14,2,b.y))*Rt(6,12,_)*(1-Rt(13,25,_)));let A=Gi(-(((g-41)/9)**2)-((b.y+34)/5)**2)*Rt(8,16,x);v=In(v,[.13,.1,.085],r*bi(1.25*A));let P=new tt(x,b.y,b.z).sub(u),R=ql(P.z*.8,P.y*1.05,P.x*.5),T=.62+.38*Rt(4,12,Ln(P.y));v=In(v,e.eyeRing,.9*T*Gi(-(((R-17.5)/4.6)**2))),v=In(v,e.noseRing,.85*Rt(14,11,R));let E=bi((b.z-d.from.z)/(d.to.z-d.from.z)),C=d.from.clone().lerp(d.to,E);v=In(v,e.noseRing,.8*(1-.6*E)*Gi(-(C.sub(P.add(u)).lengthSq()/8)));let I=new tt(x,b.y,b.z).distanceTo(c);return In(v,e.earInside,.6*Gi(-((I/15)**2))*Rt(0,8,b.z-c.z))}}function yf(n,t=2,e=t<2?0:11e4){let i=[.34,.62,1][t],r=O=>Ze(2,Math.round(O*i)),o=Yb(n),a=n.net.length-1,s=n.net[0].length-1,l=(s+1)/2,h=[],u=[],f=new tt(0,0,-1);function c({p:O,flow:G=f,part:Z=tn.skull,stuff:rt=We.fur,share:W=0,sky:Y=1,cover:it=1,uv:nt=[0,0],dye:lt}){return h.push({p:O,flow:G,part:Z,stuff:rt,share:W,sky:Y,cover:it,uv:nt,dye:lt}),h.length-1}let d=(O,G,Z,rt)=>u.push(O,G,Z,G,rt,Z),p={u:[7.05,10.1],v:[1.8,4.2]},m={u:[10.4,13.8],v:[.4,3.5]},b={u:[.4,2.45],v:[1.35,3.8]};function x(O){let G=[0],Z=0;for(let[rt,W]of O){let Y=r(W);for(let it=1;it<=Y;it++)G.push(it===Y?rt:Ce(Z,rt,it/Y));Z=rt}return G}let g=x([[b.u[0],5],[b.u[1],18],[n.mouth,14],[p.u[0],18],[p.u[1],22],[m.u[0],3],[m.u[1],20],[a,9]]),y=x([[m.v[0],4],[b.v[0],7],[p.v[0],4],[m.v[1],12],[b.v[1],4],[p.v[1],4],[l,8],[s,26]]),v=n.nose.length/8.2,[M,S]=[0,n.mouth].map(O=>o(O,l).z),w=n.jaw[2],_=O=>{let{z:G}=o(yr(O,n.mouth),l);return bi((G-S)/(M-S)*(M-w)/(G-w))},A=(O,G)=>Ce(_(O),1,Rt(l,l+2.2,G))*(1-Rt(8.6,11.4,O));function P(O,G,Z){let rt=Ln(O.x),W=Rt(-1.4,1.4,(Qn(n.nose.pad,O.y)-rt)/v)*Rt(-1.6,1.6,(O.z-n.nose.back)/v-.012*(rt/v)**2+8*Rt(-6,-20,O.y/v)),Y=Ce(1,.4,Rt(n.mouth-3,n.mouth,G)),it=(1-Rt(n.mouth-.3,n.mouth+.15,G))*(1-Rt(.07*Y,.26*Y,Ln(Z-l)));return Ze(W,it)}function R(O,G){let Z=o(O,G),rt=.03,W=o(yr(a,O+rt),G).sub(o(Ze(0,O-rt),G));if(W.normalize(),n.neck){let{at:nt,axis:lt}=n.neck,xt=Sn(lt).normalize().negate(),gt=-Z.clone().sub(Sn(nt)).dot(xt);W.lerp(xt,1-Rt(12,45,gt)).normalize()}let Y=P(Z,O,G),it=G>l||G===l&&O>n.mouth;return{p:Z,flow:W,part:it?tn.jaw:tn.skull,stuff:Y>.5?We.leather:We.fur,share:it?A(O,G):0,sky:1-.45*Gi(-(((G-l)/.12)**2))*(1-Rt(n.mouth-.2,n.mouth+.4,O))-.3*Rt(6.6,9,G),cover:1-Y,uv:[300-Z.z+.3*Z.y,12*v*G],dye:void 0}}let T=(O,G,Z)=>G>O.u[0]&&G<O.u[1]&&Z>O.v[0]&&Z<O.v[1],E=[p,m,b],C=g.map(O=>y.map(G=>E.some(Z=>T(Z,O,G))?-1:c(R(O,G)))),I=y.indexOf(l),L=g.indexOf(n.mouth),k=g.slice(0,L).map(O=>c({...R(O,l),part:tn.jaw,share:A(O,l)})),D=(O,G,Z)=>Z&&G===I&&O<L?k[O]:C[O][G];for(let O=0;O+1<g.length;O++)for(let G=0;G+1<y.length;G++){let Z=(g[O]+g[O+1])/2,rt=(y[G]+y[G+1])/2;if(E.some(Y=>T(Y,Z,rt)))continue;let W=G>=I;d(D(O,G,W),D(O,G+1,W),D(O+1,G,W),D(O+1,G+1,W))}function F(O){let[G,Z]=O.u.map(nt=>g.indexOf(nt)),[rt,W]=O.v.map(nt=>y.indexOf(nt)),Y=[],it=(nt,lt)=>Y.push({id:C[nt][lt],u:g[nt],v:y[lt]});for(let nt=rt;nt<W;nt++)it(G,nt);for(let nt=G;nt<Z;nt++)it(nt,W);for(let nt=W;nt>rt;nt--)it(Z,nt);for(let nt=Z;nt>G;nt--)it(nt,rt);return Y}function U(O,G,Z){let rt=O;for(let W=1;W<=G;W++){let Y=O.map((it,nt)=>c(Z(W/G,nt)));Y.forEach((it,nt)=>{let lt=(nt+1)%Y.length;d(rt[nt],rt[lt],it,Y[lt])}),rt=Y}return rt}function N(O,G,Z){let rt=1/0,W=[0,0],Y=new tt;for(let it=1,[nt,lt]=[Ce(O.u[0],O.u[1],.5),Ce(O.v[0],O.v[1],.5)];it>.004;it*=.35){for(let xt=-4;xt<=4;xt++)for(let gt=-4;gt<=4;gt++){let V=nt+xt/8*it*(O.u[1]-O.u[0]),$=lt+gt/8*it*(O.v[1]-O.v[0]),J=Y.copy(o(V,$)).sub(G).cross(Z).lengthSq();J<rt&&(rt=J,W=[V,$])}[nt,lt]=W}return W}function B(O,G,Z,rt,W,Y,it){let nt=(at,st)=>{let ft=o(at,st).sub(G);return[ft.dot(rt),ft.dot(W),ft.dot(Z)]},lt=O.dot(rt),xt=O.dot(W),gt=.04,[V,$,J]=nt(Y,it);for(let at=0;at<4&&ql(lt-V,xt-$)>.02;at++){let[st,ft]=nt(Y+gt,it),[H,X]=nt(Y,it+gt),j=(st-V)/gt,K=(H-V)/gt,dt=(ft-$)/gt,ht=(X-$)/gt,mt=j*ht-K*dt;if(Ln(mt)<.001)break;Y+=bi((ht*(lt-V)-K*(xt-$))/mt,-.4,.4),it+=bi((j*(xt-$)-dt*(lt-V))/mt,-.4,.4),[V,$,J]=nt(Y,it)}return{u:Y,v:it,height:J}}function z(){let{at:O,axis:G,tilt:Z,radius:rt,width:W,upper:Y,lower:it}=n.eye,nt=Sn(O),lt=Sn(G).normalize(),xt=new tt(0,0,1).addScaledVector(lt,-lt.z).normalize(),gt=xt.clone().multiplyScalar(Hi(Z)).addScaledVector(lt.clone().cross(xt),Cn(Z)*(lt.clone().cross(xt).y>0?-1:1)),V=lt.clone().cross(gt);V.y<0&&V.negate();let $=F(p),J=$.map(({u:Dt,v:Nt})=>{let Bt=o(Dt,Nt).sub(nt),Ft=Bt.dot(V),fe=Wl(Ft/(Ft>0?Y:it),Bt.dot(gt)/W),Ae=Ze(0,Hi(fe))**8;return{a:fe,x:W*Hi(fe)*(1+.16*Ae),y:(Ft>0?Y:it)*Math.sign(Cn(fe))*Ln(Cn(fe))**1.25-1.8*Ae}}),at=(Dt,Nt,Bt)=>{let{x:Ft,y:fe}=J[Dt],Ae=ql(Ft,fe),Ee=(Ae+Nt)/rt;return nt.clone().addScaledVector(lt,Bt*Hi(Ee)).addScaledVector(gt,Bt*Cn(Ee)*Ft/Ae).addScaledVector(V,Bt*Cn(Ee)*fe/Ae)},st=Dt=>Dt.clone().sub(nt).addScaledVector(lt,-Dt.clone().sub(nt).dot(lt)),ft=[[5,2,1],[3.5,2.1,.85],[2.2,1.9,.5],[1.15,1.5,.15],[.4,.95,0],[-.1,.3,0],[-.1,-.4,0]],H=r(14),X=H+ft.length,j=rt+ft[0][1],K=$.map(({u:Dt,v:Nt})=>st(o(Dt,Nt))),dt=$.map((Dt,Nt)=>st(at(Nt,ft[0][0],j))),ht=dt.map(Dt=>Dt.clone().multiplyScalar(1.5)),mt=(Dt,Nt)=>Nt<.45?K[Dt].clone().lerp(ht[Dt],.5*Rt(0,.45,Nt)+.5*Nt/.45):ht[Dt].clone().lerp(dt[Dt],(Nt-.45)/.55),St=$.map(({u:Dt,v:Nt})=>({u:Dt,v:Nt,height:0})),At=h.length;U($.map(({id:Dt})=>Dt),X,(Dt,Nt)=>{let Bt=Math.round(Dt*X),Ft=J[Nt].y>0,fe=Ln(Cn(J[Nt].a)),Ae=Ft?tn.upperLid:tn.lowerLid,Ee=(.9*Y+.55*it)/rt/(Mr/2)*fe*(Ft?.86:.2),Se=Bt-H-1,[Fe,xn,Hn]=ft[Ze(0,Se)],Gn=yr(1,Bt/(H+1)),jn=Se<0?mt(Nt,Gn):st(at(Nt,Fe,rt+xn));Hn>0&&(St[Nt]=B(jn,nt,lt,gt,V,St[Nt].u,St[Nt].v));let pe=St[Nt],qe=Xl(Ze(0,(rt+xn)**2-jn.lengthSq())),an=1.6,Qe=(qe-pe.height)/an,Zn=pe.height+an*(Qe>30?Qe:Math.log1p(Gi(Qe))),lr=Se<0?Ce(pe.height,Zn,Rt(0,.4,Gn)):Ce(qe,Zn,Hn),Oi=Se<0?(Ft?1.2:.4)*fe*Gi(-(((Gn-.88)/.08)**2)):0,Ge=R(pe.u,pe.v),yn=Se<0?0:Rt(1.5,3,Se);return Ge.p.copy(nt).add(jn).addScaledVector(lt,lr-Oi),Ge.flow.addScaledVector(jn.clone().normalize(),.9*Rt(.2,.9,Gn)).normalize(),{...Ge,part:Ae,share:Ee*(Se<0?.6*Rt(.6,1,Gn):Ce(.6,1,Rt(0,3,Se))),stuff:yn>.5?We.rim:We.fur,cover:1-yn,sky:1-.22*Rt(.3,1,Gn)-.25*Oi}});let Tt=r(44),_t=r(18),Ot=[c({p:nt.clone().addScaledVector(lt,rt+1.9),part:tn.eye,stuff:We.eye,cover:0,flow:lt})];for(let Dt=1;Dt<=_t;Dt++){let Nt=Dt/_t*1.45,Bt=rt+1.9*(1-Rt(0,.72,Nt)),Ft=Array.from({length:Tt},(Ae,Ee)=>{let Se=2*Mr*Ee/Tt,Fe=nt.clone().addScaledVector(lt,Bt*Hi(Nt)).addScaledVector(gt,Bt*Cn(Nt)*Hi(Se)).addScaledVector(V,Bt*Cn(Nt)*Cn(Se));return c({p:Fe,part:tn.eye,stuff:We.eye,cover:0,flow:lt})}),fe=gt.clone().cross(V).dot(lt)>0;Ft.forEach((Ae,Ee)=>{let Se=(Ee+1)%Tt,[Fe,xn]=fe?[Ee,Se]:[Se,Ee];Ot.length===1?u.push(Ot[0],Ft[Fe],Ft[xn]):d(Ot[Fe],Ft[Fe],Ot[xn],Ft[xn])}),Ot=Ft}let Yt=At+(H+3)*$.length;return $.map((Dt,Nt)=>Yt+Nt)}function et(){let{shell:O,root:G,out:Z,front:rt,across:W}=Xb(n),Y=F(m),it=Y.map(({u:K,v:dt})=>{let ht=o(K,dt).sub(G);return Wl(ht.dot(W),-ht.dot(rt))/Mr}),nt=it.indexOf(yr(...it)),lt=K=>[...K.slice(nt),...K.slice(0,nt)],xt=lt(Y),gt=lt(it),[V,$]=N(m,G,Z),J=U(xt.map(({id:K})=>K),r(14),(K,dt)=>{let{u:ht,v:mt}=xt[dt],St=R(Ce(ht,V,.62*K),Ce(mt,$,.62*K)),At=K**2.4,Tt=St.flow.clone().lerp(Z,At).normalize();return St.p.lerp(O(-.16*(1-K),gt[dt],0),At),{...St,flow:Tt,part:tn.ear,share:.3*At,sky:1-.3*At,stuff:We.fur,cover:1}}),at=[...gt,1],st=r(46),ft=K=>Ce(.3,1,Rt(0,.16,K));function H(K){let dt=[];for(let ht=0;ht<=st;ht++){let mt=K&&ht===0?-.1:1-(1-ht/st)**1.25;dt.push(at.map((St,At)=>{if(!K&&ht===0)return J[At%J.length];let Tt=At===0?-1:St,_t=Ze(Rt(.75,1,Ln(Tt))*Rt(.12,.3,mt),Rt(.9,1,mt)),Ot=K?Ce(Ce(3.4,1.8,Rt(0,.4,mt)),.7,_t):0,Yt=O(mt,Tt,Ot),Dt=O(yr(1,mt+.01),Tt,Ot).sub(O(mt-.01,Tt,Ot)).normalize(),Nt=K?Dt.addScaledVector(W,-.9*Tt).addScaledVector(rt,.5).normalize():Dt.addScaledVector(W,.25*Tt).normalize();return c({p:Yt,flow:Nt,part:tn.ear,share:ft(mt),stuff:We.ear,uv:[mt,Tt],cover:K?.999:1,sky:K?Ce(.2,.95,Rt(.02,.55,mt)*(.6+.4*Ln(Tt)))*Rt(-.1,.03,mt):1})}))}for(let ht=0;ht<st;ht++)for(let mt=0;mt<at.length-1;mt++){let[St,At,Tt,_t]=[dt[ht][mt],dt[ht][mt+1],dt[ht+1][mt],dt[ht+1][mt+1]];K?d(At,St,_t,Tt):d(St,At,Tt,_t)}if(K){let ht=c({p:O(-.2,0,0).lerp(O(-.2,1,0),.5),part:tn.ear,stuff:We.dark,cover:0,sky:0});for(let mt=0;mt<at.length-1;mt++)u.push(ht,dt[0][mt],dt[0][mt+1])}return dt}let X=H(!1),j=H(!0);for(let K=0;K<st;K++){let dt=at.length-1;d(X[K][dt],j[K][dt],X[K+1][dt],j[K+1][dt]),d(j[K][0],X[K][0],j[K+1][0],X[K+1][0])}for(let K=0;K<at.length-1;K++)d(X[st][K],X[st][K+1],j[st][K],j[st][K+1])}function Q(){let{at:O,axis:G,length:Z,height:rt}=n.nose,W=Sn(G).normalize(),[Y,it]=N(b,Sn(O),W),nt=o(Y,it),lt=new tt(.86,.35,-.5).addScaledVector(W,-W.dot(new tt(.86,.35,-.5))).normalize(),xt=W.clone().cross(lt);xt.y<0&&xt.negate();let gt=F(b),V=gt.map(({u:X,v:j})=>{let K=o(X,j).sub(nt),dt=Wl(K.dot(xt)/rt,K.dot(lt)/Z),ht=Z*Hi(dt),mt=rt*Cn(dt)*(1-.45*Hi(dt));return{x:ht,y:mt+.045*Ze(0,ht+3)**2-1.2}}),$=(X,j)=>{let{x:K,y:dt}=V[X];return nt.clone().addScaledVector(lt,K*j).addScaledVector(xt,dt*j)},J=r(12),at=[[1,-.3],[.95,.5],[.87,2],[.76,5],[.6,9.5],[.32,14],[0,16]],st=J+at.length,ft=gt.map(({u:X,v:j})=>{let K=o(X,j).sub(nt);return K.addScaledVector(W,-K.dot(W))}),H=gt.map(({u:X,v:j})=>({u:X,v:j,height:0}));U(gt.map(({id:X})=>X),st,(X,j)=>{let K=Math.round(X*st),{x:dt,y:ht}=V[j],mt=lt.clone().multiplyScalar(dt).addScaledVector(xt,1.6*ht).normalize(),St=Rt(-4,5,dt);if(K>J){let Nt=K-J-1,[Bt,Ft]=at[Nt];return{p:$(j,Bt).addScaledVector(W,.8*St-Ft).addScaledVector(new tt(-.35,.1,0),Ft),flow:mt,part:tn.nostril,share:1-.1*Nt,stuff:We.leather,cover:0,sky:[.85,.6,.34,.14,.05,.02,.02][Nt]}}let At=K/(J+1),Tt=ft[j].clone().lerp($(j,1).sub(nt),At),_t=B(Tt,nt,W,lt,xt,H[j].u,H[j].v),Ot=R(_t.u,_t.v);H[j]=_t;let Yt=(.7+1.3*St)*Gi(-(((At-.8)/.24)**2));Ot.p.copy(nt).add(Tt).addScaledVector(W,Ce(_t.height,.8*St+.3,Rt(.45,1,At))+Yt);let Dt=Ot.cover*(1-Rt(.7,.92,At));return{...Ot,cover:Dt,stuff:Dt<.5?We.leather:We.fur,flow:Dt>.5?Ot.flow:mt,part:tn.nostril,share:Rt(.2,1,At)}})}function ot(){let O=v,G=r(7),Z=[.4,.24,.22],rt=[.1,.075,.075],W=[.74,.69,.57],Y=g.slice(0,L+1).map(st=>({u:st,p:o(st,l)})),it=st=>{let ft=st?tn.jaw:tn.skull,H=[...Y,{u:n.mouth,p:Y.at(-1).p.clone().add(new tt(-6*O,0,-26*O))}].map(({u:X,p:j})=>Array.from({length:G+1},(K,dt)=>{let ht=dt/G,mt=Rt(n.mouth-2.5,n.mouth,X),St=st?0:.5*Cn(j.z/O*1.3)*Rt(.3,.7,ht);return c({p:new tt(j.x*(1-ht),j.y+(st?-5:7)*O*Cn(ht*Mr/2)+St*O,j.z-9*O*ht),part:ft,stuff:We.mouth,share:st?A(X,l):0,cover:0,sky:.75*(1-.85*mt)*(1-.5*ht),dye:In(rt,Z,Rt(.12,.45,ht))})}));for(let X=0;X+1<H.length;X++)for(let j=0;j<G;j++){let[K,dt,ht,mt]=[H[X][j],H[X+1][j],H[X][j+1],H[X+1][j+1]];st?d(K,dt,ht,mt):d(dt,K,mt,ht)}return H.at(-1)},[nt,lt]=[it(!1),it(!0)];for(let st=0;st<G;st++)d(nt[st],nt[st+1],lt[st],lt[st+1]);let xt=Y[0].p,gt=Y.at(-1).p,V=xt.z-gt.z-8*O,$=r(8),J=r(14),at=Array.from({length:J+1},(st,ft)=>{let H=ft/J,X=9.5*O*Xl(Ze(0,1-(1-yr(1,H/.35))**2))+.05,j=xt.z-11*O-V*H,K=o(n.mouth*yr(1,.45+.6*H),l).y-2*O;return Array.from({length:$+1},(dt,ht)=>{let mt=Mr*ht/$;return c({p:new tt(Ze(0,X*Cn(mt)),K+.36*X*Hi(mt)-.5*O*Gi(-((X*Cn(mt)/(1.5*O))**2)),j),part:tn.jaw,share:1,stuff:We.mouth,cover:0,sky:.75*(1-.8*H),dye:[.47,.3,.29]})})});for(let st=0;st<J;st++)for(let ft=0;ft<$;ft++)d(at[st][ft],at[st][ft+1],at[st+1][ft],at[st+1][ft+1]);for(let st=0;st<4;st++){let ft=.25+.42*st,H=o(ft,l),X=o(ft+.2,l).sub(o(Ze(0,ft-.2),l)).normalize(),j=(2.5-.35*st)*O,K=new tt(-X.z,0,X.x).normalize().multiplyScalar(H.x>0?1:-1);K.z>0&&K.negate();let dt=H.clone().addScaledVector(K,4.5*O),ht=[[-.6,-5],[.6,-5],[1,1.5],[.8,3.4-.3*st],[-.8,3.4-.3*st],[-1,1.5]],[mt,St]=[0,1.6].map(_t=>ht.map(([Ot,Yt])=>c({p:dt.clone().addScaledVector(X,Ot*j).addScaledVector(K,_t*O*(1-.12*(Yt+5))).add(new tt(0,Yt*O,0)),part:tn.jaw,share:1,stuff:We.mouth,cover:0,sky:.8,dye:In(rt,W,Rt(-4,-1,Yt))}))),At=new tt().crossVectors(h[mt[1]].p.clone().sub(h[mt[0]].p),h[mt[2]].p.clone().sub(h[mt[0]].p)).dot(K)<0,Tt=(_t,Ot,Yt)=>At?u.push(_t,Ot,Yt):u.push(_t,Yt,Ot);for(let _t=1;_t<5;_t++)Tt(mt[0],mt[_t],mt[_t+1]),Tt(St[0],St[_t+1],St[_t]);for(let _t=0;_t<6;_t++){let Ot=(_t+1)%6;Tt(mt[_t],St[_t],mt[Ot]),Tt(mt[Ot],St[_t],St[Ot])}}}let ct=[[.09,.075,.07],[.09,.075,.07]],yt=[[.3,.27,.24],[.3,.27,.24]],Mt=Mf(907),Et=[];function Vt(O){let{at:G,axis:Z}=n.eye,rt=Sn(G),W=Sn(Z).normalize();O.forEach((Y,it)=>{let{p:nt,part:lt,share:xt}=h[Y],gt=h[O[(it+1)%O.length]].p,V=lt===tn.upperLid,$=nt.clone().sub(rt),J=$.addScaledVector(W,-$.dot(W)).normalize(),at=gt.clone().sub(nt).normalize(),st=bi(Ln(J.y)*1.25-.18)*(J.z>0?1-.45*J.z:1);for(let ft=0;ft<(V?2:1);ft++){let H=.5*(Mt()-.5)-.25*J.z;Et.push({p:nt.clone().lerp(gt,Mt()).addScaledVector(W,.15*ft),n:J.clone().addScaledVector(W,.2).normalize(),flow:W.clone().addScaledVector(J,V?.25:.7).addScaledVector(at,H).normalize(),curl:.3*(Mt()-.5),lift:V?.75:.2,joint:lt,share:xt,sky:.9,chance:0,length:Ze(1.5,(V?11:4.5)*st*(.8+.35*Mt())),width:V?.24:.16,dyes:ct})}})}function he(){let O=[{u:[1.8,4.2],v:[3.5,4.7],rows:4,each:5,length:34,fall:.35},{u:[1.2,3.8],v:[5.5,7.6],rows:3,each:5,length:30,fall:.9},{u:[7,8],v:[1.6,2],rows:1,each:3,length:34,fall:-.6},{u:[7.2,9.2],v:[4.5,5.1],rows:2,each:3,length:42,fall:.6}];for(let{u:[G,Z],v:[rt,W],rows:Y,each:it,length:nt,fall:lt}of O)for(let xt=0;xt<Y;xt++)for(let gt=0;gt<it;gt++){let V=Ce(G,Z,(gt+.25+.5*Mt())/it),$=Ce(rt,W,(xt+.25+.5*Mt())/Y),J=.03,at=R(V,$),st=o(V,$+J).sub(o(V,$-J)).cross(o(V+J,$).sub(o(V-J,$))).normalize();Et.push({p:at.p,n:st,flow:at.flow.clone().addScaledVector(st,1.3).add(new tt(0,-lt,.2)).normalize(),curl:.5*(Mt()-.5),lift:-.15,joint:at.part,share:at.share,sky:1,chance:.02+.98*Mt(),length:nt*(.6+.6*Mt()),width:.17,dyes:Mt()<.5?ct:yt})}}let se=z();return et(),Q(),t&&(ot(),Vt(se),he()),jb(n,h,u,e,Et)}function Mf(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function jb(n,t,e,i,r){let o=t.length,a=new Map,s=new Int32Array(o),l=[];t.forEach(({p:y,part:v,stuff:M},S)=>{let w=Math.round(y.x*64)*73856093^Math.round(y.y*64)*19349663^Math.round(y.z*64)*83492791,_=(M===We.mouth?3:0)+(v===tn.jaw?1:M===We.eye?2:0),A=w*6+_,P=a.get(A);P===void 0&&(P=l.length,a.set(A,P),l.push(new tt)),s[S]=P});let h=new tt,u=new tt;for(let y=0;y<e.length;y+=3){let[v,M,S]=[e[y],e[y+1],e[y+2]];h.copy(t[M].p).sub(t[v].p).cross(u.copy(t[S].p).sub(t[v].p));for(let w of[v,M,S])l[s[w]].add(h)}let f=t.map(({p:y},v)=>{let M=l[s[v]].clone();return Ln(y.x)<1e-4&&(M.x=0),M.lengthSq()>1e-12?M.normalize():M.set(0,0,1)}),c=new ArrayBuffer(2*o*48),d=new DataView(c),p=[xf(n,0),xf(n,1)],m=t.map((y,v)=>p.map((M,S)=>Zb(n,y,f[v],M,S))),b=y=>Math.round(bi(y,-1,1)*32767),x=y=>Math.round(bi(y)*255);for(let y of[1,-1])t.forEach(({p:v,flow:M,part:S,stuff:w,share:_,sky:A,cover:P,uv:R},T)=>{let E=(y>0?T:o+T)*48,C=f[T];for(let I of[y*v.x,v.y,v.z])d.setFloat32(E,I/1e3,!0),E+=4;for(let I of[y*C.x,C.y,C.z,A,y*M.x,M.y,M.z,P])d.setInt16(E,b(I),!0),E+=2;for(let I of[S,w,x(_),y>0?0:1])d.setUint8(E++,I);for(let I of R)d.setFloat32(E,I,!0),E+=4;for(let I of m[T]){for(let L of I)d.setUint8(E++,x(L));d.setUint8(E++,255)}});let g=new Uint32Array(2*e.length);g.set(e);for(let y=0;y<e.length;y+=3)g[e.length+y]=e[y]+o,g[e.length+y+1]=e[y+2]+o,g[e.length+y+2]=e[y+1]+o;return{vertices:c,indices:g,hairs:$b(n,t,f,m,e,i,r)}}function Zb(n,t,e,i,r){if(t.dye)return t.dye;if(t.stuff===We.leather||t.stuff===We.rim)return[.11,.095,.09];if(t.stuff!==We.ear)return i(t.p,e);let{earBack:o,earRim:a,earInside:s}=n.coat,[l,h]=t.uv,u=Ze(Rt(.8,1,Ln(h))*Rt(.2,.4,l),Rt(.86,1,l));if(t.cover<1)return In(us(s[r]),us(a[r]),.75*Rt(.35,1,u));let f=In(us(o[r]),us(a[r]),.85*u);return In(i(t.p,e),f,Rt(0,.12,l))}function Jb(n,{p:t,stuff:e,cover:i,uv:r,part:o},a){if(e===We.ear){let[f,c]=r;if(i<1){let d=Ze(Rt(.45,.9,Ln(c)),1-Rt(.12,.4,f));return{length:Ce(26,9,Ze(Rt(.6,1,Ln(c)),Rt(.7,1,f))),width:.2,lift:.55,dense:Ce(.14,.6,d)}}return{length:Ce(8,5,Rt(0,.3,f)),width:.24,lift:.22,dense:1}}let{plain:s,home:l}=n.from??{plain:n,home:f=>f},h=s.nose.at[2]-l(t).z,u=Ce(2.2,6.5,Rt(12,110,h));return u=Ce(u,9.5,Rt(.4,.95,a.y)*Rt(170,240,h)),u=Ce(u,15,Rt(.1,.8,-a.y)*Rt(130,230,h)),u=Ce(u,13,Rt(255,300,h)),(o===tn.upperLid||o===tn.lowerLid)&&(u=yr(u,3.4)),{length:u,width:Ce(.2,.3,Rt(2,9,u)),lift:.24,dense:Rt(.35,.9,i)}}function Kb(n){let t=new ArrayBuffer(n*32),e=new DataView(t),i=a=>Math.round(bi(a,-1,1)*127),r=a=>Math.round(bi(a)*255);function o(a,{p:s,n:l,flow:h,curl:u,lift:f,joint:c,share:d,sky:p,chance:m,length:b,width:x,dyes:[g,y]},v){let M=a*32;for(let S of[v*s.x,s.y,s.z])e.setFloat32(M,S/1e3,!0),M+=4;for(let S of[v*l.x,l.y,l.z,u,v*h.x,h.y,h.z,f])e.setInt8(M++,i(S));for(let S of[c,r(d),r(p),r(m)])e.setUint8(M++,S);for(let S of[...g,Xl(b/100),...y,x])e.setUint8(M++,r(S))}return{buffer:t,put:o}}function $b(n,t,e,i,r,o,a){let s=2*a.length,{buffer:l,put:h}=Kb(s+o);if(a.forEach((y,v)=>{h(2*v,y,1),h(2*v+1,y,-1)}),!o)return l;let u=t.map((y,v)=>y.cover>.3&&(y.stuff===We.fur||y.stuff===We.ear)?Jb(n,y,e[v]):void 0),f=new Float64Array(r.length/3),c=new tt,d=new tt,p=0;for(let y=0;y<f.length;y++){let v=[r[3*y],r[3*y+1],r[3*y+2]],M=c.copy(t[v[1]].p).sub(t[v[0]].p).cross(d.copy(t[v[2]].p).sub(t[v[0]].p)).length()/2,S=0;for(let w of v){let _=u[w];_&&(S+=_.dense/(_.length*_.width)/3)}p+=M*S,f[y]=p}let m=Mf(4117),b=Math.round(o*.618),x=(y,v)=>v?x(v,y%v):y;for(;x(b,o)>1;)b++;let g=0;for(let y=0;y<o;y++){let v=(y+m())/o*p;for(;g<f.length-1&&f[g]<v;)g++;let M=m(),S=m();M+S>1&&(M=1-M,S=1-S);let w=[[r[3*g],1-M-S],[r[3*g+1],M],[r[3*g+2],S]],_=new tt,A=new tt,P=new tt,R=[0,0,0,0,0,0],T=0,E=0,C=0,I=0,L=0,k=0;for(let[B,z]of w){let et=t[B],Q=u[B];_.addScaledVector(et.p,z),A.addScaledVector(e[B],z),P.addScaledVector(et.flow,z),I+=z*et.share,L+=z*et.sky,i[B].flat().forEach((ot,ct)=>{R[ct]+=z*ot}),Q&&(T+=z*Q.length,E+=z*Q.width,C+=z*Q.lift,k+=z)}let D=m()<.5?1:-1,F=.8+.4*m();T*=F/k,E/=k,C/=k,A.normalize(),P.addScaledVector(A,-P.dot(A)).normalize().addScaledVector(c.copy(A).cross(P),.42*(m()-.5)).normalize();let U=.91+.18*m(),N=R.map(B=>B*U);h(s+y*b%o,{p:_,n:A,flow:P,curl:m()-.5,lift:C*(.7+.6*m()),joint:t[w[0][0]].part,share:I,sky:L,chance:0,length:T,width:E,dyes:[N.slice(0,3),N.slice(3)]},D)}return l}var vf=[[0,0,.93],[.08,.05,.98],[.3,.24,.97],[.62,.58,.98],[.93,.95,1],[1,1,.98]],Qb=[18,12,8,6];function Sf(n,t,e){let{at:i,build:{bone:r}}=$n(n),o=Qb[t],a=Array.from({length:o},(h,u)=>2*Math.PI*u/o),s=t>1?vf.filter((h,u)=>u!==1&&u!==3):vf,l=(h,u,f=!1)=>{for(let c of[1,-1]){let d=c>0?u:u.map(m=>m.map(([b,x,g])=>[-b,x,g]).reverse()),p=[c>0?mr[h]:Nl[mr[h]]];cf(e,d,m=>({joints:p,weights:[1],skin:Yr.horn,lay:[0,-1,0],shade:f?.3:.55+.45*Math.min(1,m/2)}))}};for(let[h,u,f]of[["hoofL","pasternL",1],["clawL","fetlockL",.94]]){let[c,d,p]=i[h],[m,b,x]=i[u],g=r*f;for(let y of[-1,1]){let v=(A,P,R)=>a.map(T=>{let E=Math.cos(T),C=-Math.sin(T),I=Math.max(0,E),L=.013+.029*P,k=.0225-.003*P,D=C*y>0?.0112:.0082,F=1-(.12+.4*P)*I*I;return[c+g*(.0108*y+D*R*C*F-.0034*y*P*I**2),A,p+g*(-.001+(E>0?L:-k)*Math.abs(E)**.86)]}),M=d-.001*g;l(h,s.map(([A,P,R])=>v(M*(1-A),P,R)));let S=v(0,1,.98),w=[c+.0108*g*y,.0025*g,p+.004*g];if(l(h,[S,S.map(A=>[0,1,2].map(P=>A[P]+.55*(w[P]-A[P]))),S.map(()=>w)],!0),t>2)continue;l(u,[[0,.0062],[.35,.0066],[.7,.0046],[.92,.0022],[1,3e-4]].map(([A,P])=>a.filter((R,T)=>t<1||T%2===0).map(R=>[m+g*(y*(.0105+.004*A)+P*-Math.sin(R)*.85),b+g*(.004-.021*A+.35*P*Math.cos(R)),x+g*(-.0195-.009*A+P*Math.cos(R))])))}}}var $t=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},{max:fs,min:_f,abs:Yl,hypot:wf}=Math;function Af(n){let{at:t,build:{upper:[e,i,r],trunk:o,switch:a,mane:s}}=$n(n),l=Ol(n),h=H0(n),u=t.thighL,f=[u[0]-.03*e,u[1]-.01*i,u[2]-.13*r],c=t.forearmL,d=t.shankL,p=t.cannonL,m=n.kind==="Red deer",b=n.kind==="Fallow deer",x=o[0][0],[,g,y]=t.tail1,v=t.tail2[1]-.165*a*i;return([M,S,w],[_,A,P])=>{let R=Yl(M),T=M<0?-_:_,{middle:E,half:C,above:I,below:L}=l(fs(x,w)),k=(S-E)/(S>E?I:L),D=R/C,F=Math.atan2(k,D)/(Math.PI/2),U=E+I-S+.45*R,N=$t(1.5,1.15,wf(k,D))*$t(x-.06,x+.02,w),B=$t(y+.015*e,y-.015*e,w)*$t(g+.02,g-.02,S)*$t(.075*e,.05*e,R)*$t(f[1]-.27*i,f[1]-.2*i,S),z=$t(.02*r,-.2*r,w),et=N*$t(.1,-.35,A)*$t(-.4+.14*z,-.62+.14*z,F)*$t(t.armL[2]+.03*r,c[2],w),Q=$t(.15,.75,-T)*$t(.02*e,.05*e,R),ot=Q*$t(0,-.12*r,w)*$t(d[1]+.02*i,d[1]+.15*i,S)*$t(u[1]-.05,u[1]-.16*i,S),ct=Q*$t(.05*r,.12*r,w)*$t(p[1]-.02,p[1]+.12*i,S)*$t(c[1]+.1*i,c[1]-.02,S),yt=wf(R/(m?.115*e:.095*e),(S-f[1]+(m?.02:.055)*i)/((m?.15:.13)*i)),Mt=$t(1.15,.85,yt)*$t(.15,.6,-P),Et=$t(.85,.98,-P)*$t(u[1]-.3*i,u[1]-.2*i,S)*$t(f[1]+.03,f[1]-.03,S)*$t(.09*e,.05*e,R),Vt=B*fs($t(-.1,.5,P),$t(.018*e,.028*e,R),b?0:$t(v+.07*i,v+.03*i,S)),he=b?.9*N*$t(.075,.04,Yl(F+.3+.05*Math.sin(41*w)))*$t(c[2]+.01,c[2]-.06,w)*$t(u[2]+.02*r,u[2]+.1*r,w):0,se=m||b?fs(he,.8*et,.55*ot,.4*ct,Mt*(1-B),b?Vt:0):fs(et,ot,.8*ct,Et,Vt),O=N*$t(.86,.98,F),G=N*$t(.3,.98,F),Z=$t(t.neck1[1],t.neck2[1],S)*$t(-.2,-.8,P)*$t(0,.1,-h(M,S,w)),rt=$t(.5,0,Yl(yt-1.12)/.3)*$t(.1,.5,-P)*(1-B)*$t(.25,.6,R/(.1*e)),W=m&&s>.03?.5*$t(t.neck1[2]-.16*r,t.neck1[2]+.06*r,w)*$t(c[1],c[1]+.15*i,S)*$t(0,-.12,h(M,S,w)):0,Y=b?fs(.85*O,.16*G,.9*rt,B*(1-Vt)):fs(.62*O,.42*G,.42*Z,m?.55*rt:0,W,.25*B*(1-Vt)),it=$t(t.neck1[2]-.1*r,t.neck1[2],w)*$t(.2,-.5,A)*$t(0,-.1,h(M,S,w)),nt=$t(.1,.7,-P)*$t(1.9,1,yt);return{longer:1+.9*it+.8*nt*(1-B)+.5*et,white:_f(1,se),dark:_f(1,Y)*(1-.8*se),down:U}}}var G0=[{trunk:.009,leg:[.0045,.011],head:2,hairs:6e4},{trunk:.016,leg:[.007,.02],head:1,hairs:18e3},{trunk:.03,leg:[.0105,.036],head:0,hairs:0},{trunk:.05,leg:[.015,.06],head:0,hairs:0}],T8=G0.length;function t3(n,t){let{at:e,skull:i,build:{upper:[r,o,a],bone:s}}=$n(n),l=new ls(V0(n)),{trunk:h,leg:u}=G0[t],[f,c]=u.map(S=>S*Math.min(1,s)),d=H0(n),p=.3*h,m=e.forearmL[1]-.07*o,b=-.72*a,x=new ha,g=Af(n),y=(S,w,_)=>{let{white:A,dark:P,down:R,longer:T}=g(S,w);return{thin:P,spare:A,own:R,fur:_*T}};Ul(l,{min:[0,m-.08,b],max:[.34*r,e.head[1]+.3*i,e.head[2]+.7*i],cell:[h,h,h],keep:(S,w,_)=>Math.min(w-m+p,.04*i-d(S,w,_))},x,y);let v=Math.max(e.pasternL[1],e.fetlockL[1])+.03*s,M=.3*f;for(let[S,w,_]of[[v-M,m+p,c],[-1,v+M,f]])Ul(l,{min:[.02*r,Math.max(-.01,S-2*_),b],max:[.2*r,w+.05,.5*a],cell:[f,_,f],keep:(A,P)=>Math.min(P-S,w-P)},x,y);return Sf(n,t,x),x.done()}function Tf({part:n,animal:t,level:e,age:i=0,seed:r=0}){if(n==="body"){let a=t3(t,e),{hairs:s}=G0[e];return s?{...a,hairs:pf(a,s)}:a}if(n==="head")return yf(bf(t),G0[e].head);let o=new ha;return ff(t,i,r,e,o),o.done()}function Xt(n){let t={},e={},i={};for(let r of Object.keys(n)){let[o,a,s,l,h,u,f]=n[r];t[r]=o,e[r]=[a,s,l,h,u],i[r]=f}return{controls:e,defaults:t,advice:i}}var jl=Xt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),e3={...jl.defaults,worksEnabled:!1,worksDivider:!0},C8=["worksEnabled","worksDivider",...Object.keys(jl.controls)],W0=2.2;var q0=1.4,ps=24;function ds(n,t,e){return{name:n,description:t,patch:{...jl.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var I8=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...e3,worksEnabled:!0}},ds("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),ds("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),ds("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),ds("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),ds("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),ds("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var n3=.08,L8=1+n3,k8=1.5*Math.sqrt(3);var U8=Xt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function X0(n){return n.machineIris>0||n.machineHoist>0||n.machinePylons>0||n.machineRobot>0||n.machineHull>0||Math.max(n.machineRibs,n.machinePods,n.machineArms,n.machineBays,n.machineCrew,n.machineLab,n.machineCables,n.machineWeld,n.machineCranes)>=.5}function vr(n){return n.machineCut>0&&X0(n)}function ma(n){let t=Math.min(5.35,n.machineWidth-1.1);return n.machineWidth-1.2-(t-1.2)*(n.machineReach-.1)/.9}function Pf(n){let t=n.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function Ef(n){let t=n.machineRobot/3.2,e=-.72-Math.max(.56*n.machineWidth,1.28*t+.6),i=n.machineZ+n.machineRobotZ;return{x:e,z:i,reach:t,elbow:[e+.69*t,.48+1.94*t,i+.26*t]}}function Rf(n){return{y:Math.max(.34,n.machineLift-1.72),z:n.machineZ+.19}}var Y0=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},jr=(n,t,e)=>n+(t-n)*e;function ms(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)&16777215)/16777216}function en(n,t,e){let i=Math.floor(n),r=Math.floor(t),o=Y0(0,1,n-i),a=Y0(0,1,t-r);return jr(jr(ms(i,r,e),ms(i+1,r,e),o),jr(ms(i,r+1,e),ms(i+1,r+1,e),o),a)}var Cf=(n,t,e)=>t?n.wander*(2*en(.83*e+3.7*t,1.5+t,n.seed)-1):0,i3=(n,t)=>1-(1-Math.min(1,Math.max(0,t/n.nose)))**n.curve;function r3({across:n,y:t,size:e},i,r,o){let a=(i-n)/e,s=(r-t)/e,l=a*a+(s>0?4:.6)*s*s+.5*(en(2.1*i/e+50,2.3*r/e,o)-.5);return l<1?.95*e*Math.min(1,1-l)**.6:0}function vo(n,t,e){let i=t-n.x,{steps:r}=n,o=Math.min(n.top-n.foot,Math.max(0,n.top-e))/n.top,a=n.run*o+4*n.bulge*o*Math.max(0,1-o),s=r[0].middle,l=r[0].half;for(let p=0;p<r.length;p++){let m=r[p],b=m.y+Cf(n,p,i)-e;if(b<=0)break;let x=i3(m,b);a+=m.depth*(p?1+(.4+2*n.wander)*(en(1.17*i,9.5+p,n.seed)-.5):1)*x;let g=(b-m.nose)/Math.max(.05,m.y-m.nose-(r[p+1]?.y??n.foot));s=jr(s,m.middle,x),l=jr(l,m.half*jr(1,m.flare,Math.min(1,Math.max(0,g))),x),g>0&&g<1&&(a-=m.cut*Math.sin(Math.PI*g**.6))}let h=Math.max(0,Math.abs(i-s)-l);a+=n.notch*(1-Math.exp(-h*h/.2));let u=(e+.5*n.bed*en(.6*i,21.5,n.seed))/n.bed,f=Math.floor(u),c=jr(ms(f,5,n.seed),ms(f+1,5,n.seed),Y0(.72,1,u-f))-.5;a+=n.beds*c*(.3+1.4*en(.9*i,.7*f,n.seed)),a+=n.lumps*(en(.71*i+40,.93*e,n.seed)+.4*en(2.3*i,2.9*e+20,n.seed)-.7);let d=Math.min(1,Math.abs(i)/n.half);return a+=n.bow*(1-d*d),n.boss&&(a+=r3(n.boss,i,e,n.seed)),n.z-r[0].depth+jr(a,r[0].depth-n.back,Y0(n.half,n.half+n.fade,Math.abs(i)))}function ga(n,t){return n.steps.map((e,i)=>{let r=e.y+Cf(n,i,t-n.x),o=r-e.nose;return{y:r,back:vo(n,t,r),nose:o,brink:vo(n,t,o)}})}var Zl=n=>Math.min(1,Math.max(0,n)),xi=n=>{let t=Zl(n);return t*t*(3-2*t)},If=(n,t,e)=>n+e*(t-n);function Lf(n,t){let e=Zl(t/n.riverLength),i=xi((e-.71)/.29);return-.72+n.meander*Math.min(1,n.riverLength/12)*(Math.sin(5*e)*xi(e/.3)-.41*i)}function So(n,t){let e=xi((t/n.riverLength-.71)/.29),i=xi(t/Math.min(4.5,n.riverLength*.51)),r=If(3.9*n.lip,n.riverWidth*(1+.052*Math.sin(t*1.45)+.033*Math.sin(t*2.7)),i);return{x:Lf(n,t),half:r*(.5-.21*e),y:6.48+(n.riverGrade*t+.11)*xi(t/1.35)}}function _o(n){return n.fallStrength>0&&(n.waterfallShape==="Horseshoe"||n.waterfallShape==="Victoria")}function Jl(n,t,e){let i=n.fallStrength*.01*(1-xi(t/Math.min(5,n.riverLength)));return n.waterfallShape==="Victoria"?3.1*e*i:n.waterfallShape!=="Horseshoe"?0:3.7*i*(Math.sin(2.73*e)-1.75*e+17.6*e**5*(1-.7*xi(t/3)))}function o3(n,t,e,i){let r=n.fallStrength*.01*(1-xi(t/Math.min(5,n.riverLength)));if(n.waterfallShape==="Victoria")return e/(i+3.1*r);if(n.waterfallShape!=="Horseshoe"||!r)return e/i;let o=3.7*r,a=17.6*(1-.7*xi(t/3)),s=Math.max(-.5,Math.min(.5,e/(i+.98*o)));for(let l=0;l<5;l++){let h=a*s**4,u=i*s+o*(Math.sin(2.73*s)+s*(h-1.75))-e;if(Math.abs(u)<1e-10)break;let f=i+o*(2.73*Math.cos(2.73*s)-1.75+5*h);s=Math.max(-.5,Math.min(.5,s-u/f))}return s}function s3(n,t){return(n.waterfallShape==="Victoria"?.23*Math.sin(12*t)+.17*Math.sin(27*t):3.7*(1-Math.cos(2.73*t)))*n.fallStrength*.01}function a3(n,t,e,i){if(n+e+i<-1e-8)return-1;let r=Math.max(0,n);for(let o=0;o<6;o++){let a=Zl(r/1.45),s=r/t,l=n-r+e*(1-xi(a))+i*(1-xi(s));if(Math.abs(l)<1e-10)break;let h=1+6*e*a*(1-a)/1.45+6*i*s*(1-s)/t;r=Math.max(0,Math.min(t,r+l/h))}return r}function ba(n,t){let e=-3.26-t,i=Math.abs(n+.72),r=Math.min(1,Math.max(0,(i-2.7)/2.2)+Math.max(0,(e-20)/3)),o=.64*Math.sin(n*.8+t*.74)+.52*Math.cos(t*.64-n*.23),a=Math.sin(n*4.35+t*2.17)*Math.cos(t*3.71-n)*.24;return 6.48+r*(.55+o+a)-Math.max(0,i-10,1.7*(e-22))**1.45}var gs=(n,t)=>So(n,t).half+(_o(n)?Jl(n,t,.5):0),Kl=(n,t)=>_o(n)?s3(n,Math.min(.5,Math.max(-.5,o3(n,0,t- -.72,3.9*n.lip)))):0;function $l(n,t,e){let i=n.riverEnabled?Math.min(5,n.riverLength):5;if(!_o(n)||-3.26-e>=i)return e;let r=Kl(n,t),o=Math.max(0,-3.26-e);for(let a=0;a<4;a++){let s=Math.abs(t-Lf(n,o))-gs(n,o);if(o=a3(-3.26-e,i,0,r*(1-xi((s-1.2)/3.8))),o<0)return e}return-3.26-o}function kf(n,t,e){let i=Math.max(0,-3.26-e),{x:r,y:o}=So(n,i),a=gs(n,i),s=Math.abs(t-r)-a,l=n.riverLength,h=-.72+(s>0?Math.sign(t-r)*(3+s):3*(t-r)/a),u=i+Math.min(1,.07*l)*(.55+.33*Math.sin(2.2*t)+.19*Math.sin(4.1*t)),f=.8+Math.sin(e*2.13+t)*.06+.065*Math.sin(t*1.74-e*.7),c=1.06+.29*Math.sin(1.74*t)+.44*Math.cos(e+.91*t);return o+If(f,Math.max(f,c),xi((u-l+1.19)/1.03))+ba(h,e)-6.48}function tr({dials:n,choices:t,texts:e,...i}){let r=Object.entries(t??{}),o=Object.entries(e??{}),a=Object.fromEntries(r.map(([s,[l]])=>[s,l]));return{...i,controls:n?.controls??{},starts:a,defaults:{...Object.fromEntries(o.map(([s,[l]])=>[s,l])),...n?.defaults,...a},readers:Object.fromEntries(o.map(([s,[,,l]])=>[s,l])),advice:{...n?.advice,...Object.fromEntries([...r.map(([s,[,,,l]])=>[s,l]),...o.map(([s,[,l]])=>[s,l])])},choices:Object.fromEntries(r.map(([s,[,l,h]])=>[s,[l,h]]))}}var Ff=Xt({slideRun:[0,"Rock slope",0,8,.05,"m","Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall."],slideSteps:[3,"Steps",1,7,1,"","Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope."],slideLedge:[.55,"Ledge depth",0,1,.01,"\xD7","Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more."],slideRound:[.5,"Rounded edges",0,1,.01,"\xD7","Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear."],slideBulge:[0,"Bulge",-1.5,2,.01,"m","Swell the middle of the rock outward, or hollow it into a bowl."],slideCut:[0,"Undercut",0,1,.01,"m","Hollow the rock below each edge. The water falls free in front of it."],slideGather:[.3,"Gather or spread",-1,1,.01,"\xD7","Draw the water into a narrow chute on its way down, or let it spread into a fan."],slideBeds:[.15,"Thin beds",0,1,.01,"\xD7","Roughen smooth stone with thin layers. The water turns white where it trips over them."]}),c3=Object.keys(Ff.defaults),X8=tr({lock:"Falls & river",dials:Ff,ground:c3});function l3(n){return n.space!=="Gorge"||n.pattern!=="None"?"This world has no gorge, so the falls have no rock to run down.":n.region==="Power station"?"The power station takes the place of the falls here.":n.riverEnabled?"Upstream river is on, and its falls don\u2019t run down rock yet.":n.hardFloor?"Hard floor is on, and falls onto it don\u2019t run down rock yet.":["Horseshoe","Victoria","Multnomah","Latourell"].includes(n.waterfallShape)?`${n.waterfallShape} falls take a path of their own that doesn\u2019t run down rock yet.`:""}var bs=n=>n.slideRun>0&&!l3(n);var Nf=(n,t,e,i,r,o)=>{let a=Math.abs(n+.72);return t<1.4&&t+r>.4&&a>2.4&&a-i<3.9&&e+o>-2.4&&e-o<2.6};var xa=6.43,Df=(n,t,e)=>n+(t-n)*e;function Ql(n){let t=Math.round(n.terrainSeed)+11,e=Math.round(n.slideSteps),i=(w,_)=>en(5.5*w+.5,3.5*_+.5,t),r=(w,_,A)=>{let P=Array.from({length:e},(T,E)=>(_+i(E,w))**A),R=P.reduce((T,E)=>T+E,0);return P.map(T=>T/R)},o=r(1,.3,2.2),a=r(2,.4,1.4),s=e>1?n.slideRun*n.slideLedge:0,l=1.95*n.lip,h=n.slideGather,u=1-a[0],f=xa,c=0,d=.6*Math.min(1,Math.max(0,l-1)),p=o.map((w,_)=>{let A=w*xa,P=f,R=e>1?_/(e-1):0;f-=A,_&&(c+=(.35+.3*Math.max(0,h))*Math.min(1,1.2/l)*(2*i(_,3)-1)),_===e-1&&(c=.19);let T=h>0?Df(1,1-.78*h,R**1.3):Df(1,1-1.5*h,R),E=(h<0&&e===1?l:l*T*(_?.68+.62*i(_,4):1))+.06;return{y:P,middle:c,half:E,nose:Math.min(.72*A,.07+n.slideRound*(_?.5:.32)),depth:_?s*a[_]/u:2.55+d,curve:_?4:5,cut:n.slideCut*(_?.75:1),flare:e>1?1:h<0?1-h*(.5+1.8/Math.max(.3,n.lip)):1-.7*h}}),m=Math.max(...p.map(w=>Math.abs(w.middle)+w.half*Math.max(1,w.flare))),b={x:-.72,top:xa,z:d-3.24,foot:-n.depth,half:Math.max(2.6,m+.9),fade:1.7,back:1.7,run:n.slideRun-s,bulge:n.slideBulge,notch:.16+.5*Math.max(0,h),beds:.02+.22*n.slideBeds,bed:.17+.16*i(0,5),lumps:.1+.08*n.slideBeds,wander:e>1?Math.min(.42,.45*Math.min(...p.map((w,_)=>o[_]*xa-w.nose))):0,bow:.22,seed:t,steps:p},x=e>2?h3(b):b,g=p.map((w,_)=>({v:w,i:_,height:o[_]*xa})).filter(({v:w,height:_},A)=>A&&_>1&&w.half>.8).sort((w,_)=>_.height-w.height)[0];if(!g)return x;let{v:y,i:v}=g,M=Math.min(.38,.14+.1*y.half),S=y.middle+(i(0,6)>.5?1:-1)*(.2+.4*i(1,6))*y.half;return{...x,boss:{across:S,y:ga(x,x.x+S)[v].nose-.3*M,size:M}}}function h3(n){let t=.7*Math.max(...n.steps.map(i=>i.half));return Array.from({length:8},(i,r)=>{let o={...n,seed:n.seed+r},a=ga(o,n.x-t),l=ga(o,n.x+t).map((h,u)=>h.y-a[u].y);return{front:o,least:Math.min(...l.slice(1).map((h,u)=>Math.abs(h-l[u])))}}).reduce((i,r)=>r.least>i.least?r:i).front}var u3=Xt({cliffBelly:[62,"Cliff face",-100,100,1,"%","Turn the face from an undercut bowl into a bulging slope. Zero stands it upright."],cliffShore:[-62,"Shoreline",-100,100,1,"%","Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove."],cliffCap:[.8,"Cap overhang",0,1.5,.01,"m","Let the hard gray beds at the top reach out over the softer stone below them."],cliffLedges:[50,"Ledges",0,100,1,"%","Wear the soft beds back so that the hard ones stand out as ledges. Zero leaves the face smooth."],cliffSeeps:[60,"Mineral stripes",0,100,1,"%","Stain the cliff with iron, manganese and algae where water seeps out between the beds."],cliffCaves:[50,"Shore caves",0,100,1,"%","Let the waves cut caves and a notch into the foot of the cliff."],cliffTrees:[60,"Trees on the edge",0,100,1,"%","Grow birch, maple and spruce along the top. Some lean out over the lake."],cliffShallows:[4,"Shallow water",0,14,.1,"m","Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue."]}),Uf=["cliffBelly","cliffShore","cliffCap","cliffLedges","cliffCaves","cliffShallows"],t7=tr({lock:"Landscape",dials:u3,ground:Uf,words:"sandstone lake shore headland"}),To=n=>n.region==="Lake cliff";var Ao=(n,t,e)=>Math.min(e,Math.max(t,n)),ze=(n,t,e)=>n+(t-n)*e,Me=(n,t,e)=>{let i=Ao((e-n)/(t-n),0,1);return i*i*(3-2*i)},Sr=-.72,wo=-3.26,th=6.48,qn=5.62,eh=1.12,_r=.15,f3=n=>Math.round(n.terrainSeed)%997+11;function d3(n){let t=Math.max(0,n.cliffBelly/100),e=Math.max(0,-n.cliffBelly/100),i=n.cliffLedges/50;return{x:Sr,top:6.44,z:wo+.06,foot:-n.depth-.4,half:400,fade:1,back:0,run:.55+5.4*t-.2*e,bulge:-1.15*t-1.75*e,notch:0,beds:.03+(.085-.04*t)*i,bed:_r,lumps:.1+.05*t,wander:.06,bow:0,seed:f3(n),steps:[{y:6.44,nose:.14,depth:2.4,curve:5,middle:0,half:400,cut:.2+.5*Math.min(1,n.cliffCap),flare:1},{y:eh,nose:.12,depth:.16+.12*i,curve:3,middle:0,half:400,cut:.95*t,flare:1}]}}function nh(n){let t=d3(n),e={...t,beds:0},{seed:i}=t,r=bs(n)?Ql(n):void 0,o=!r&&_o(n),a=1.95*n.lip+(o?Jl(n,0,.5):0),s=r?r.half-.6:a+.5,l=r&&{...r,half:400,bow:0},h=(O,G)=>vo(l,Sr+O,G)-wo+ze(-.07,.04,Me(r.half-.7,r.half-.05,Math.abs(O)))+r.bow*(1-Math.min(1,Math.abs(O)/r.half)**2),u=(O,G,Z=0)=>en(O,Z+100*G,i),f=(O,G)=>en(O,100*G,i),c=n.cliffShore/100,d=Math.max(0,n.cliffBelly/100),p=n.cliffCaves/100,m=.25,b=110,x=b/m,g=.61*i,y=r?Math.max(0,r.half-2.6):o?Math.max(0,a-1.4):0,v=O=>{let G=Math.sign(O),Z=Math.abs(O),rt=Math.max(0,Z-y),W=c<0?(G<0?1.75:.16)*-c*Me(3.6,9.2,rt):.98*G*c*Me(2.6,8.2,rt),Y=Me(G<0?15:22,G<0?30:40,Z),it=.42*Math.sin(.113*Z+.7*G+g)*Me(9,26,Z)+.2*Math.sin(.31*Z+2*g)*Me(6,14,Z);return W*(1-(c<0&&G<0?.66:.86)*Y)+it-1.25*G*Me(82,102,Z)},M=O=>O.map(G=>({...G,z:G.z+Kl(n,G.x)*(1-Me(a+.8,a+8,Math.abs(G.x-Sr)))})),S=O=>{let G=[{x:Sr,z:0,nx:0,nz:1}],Z=Sr,rt=0;for(let W=1;W<=x;W++){let Y=v(O*(W-.5)*m);Z+=O*Math.cos(Y)*m,rt+=O*Math.sin(Y)*m;let it=v(O*W*m);G.push({x:Z,z:rt,nx:-Math.sin(it),nz:Math.cos(it)})}return o?M(G):G},w=S(-1),_=S(1),A=(O,G)=>G.some(({x:Z,z:rt})=>rt>-1||rt<-n.riverLength-2?!1:O*(Z-So(n,-rt).x)<gs(n,-rt)+3.4);for(;n.riverEnabled&&y<14&&(A(-1,w)||A(1,_));)y++,w=S(-1),_=S(1);function P(O){let G=O<0?w:_,Z=Math.min(x-1e-6,Math.abs(O)/m),rt=Math.floor(Z),W=Z-rt,Y=G[rt],it=G[rt+1],nt=ze(Y.nx,it.nx,W),lt=ze(Y.nz,it.nz,W),xt=Math.hypot(nt,lt);return{x:ze(Y.x,it.x,W),z:ze(Y.z,it.z,W)+wo,nx:nt/xt,nz:lt/xt}}let R=Array.from({length:34},(O,G)=>{let Z=G%2?1:-1,rt=f(G,33)<.4,W=(.4+.9*f(G,2)**2)*(rt?1.8:1),Y=(.45+.75*f(G,3))*(rt?.45:1),it=Z*(4.1+2.9*Math.floor(G/2)+2.2*f(G,1));return[0,1,2].map(nt=>({at:it+nt*(nt%2?1:-1)*W*(.45+.5*f(3*G+nt,34)),wide:W*(nt?.45+.6*f(3*G+nt,35):1),high:Y*(nt?.35+.75*f(3*G+nt,36):1),deep:(.9+1.2*f(G,4))*(nt?.5+.5*f(3*G+nt,37):1),lean:1.5*(f(3*G+nt,42)-.5)}))}).flat(),T=O=>Math.floor(O*.43+.8*f(Math.floor(O/5),4));function E(O,G){let Z=.55+.95*f(G,5),rt=nt=>nt/Z+2.7*u(nt*.21,6)+5*f(G,3),W=rt(O),Y=Math.abs(W-Math.round(W))*Z,it=Y<.08?Math.abs(rt(O+.02)-rt(O-.02))*Z/.04:1;return{crack:Y/Math.min(1,Math.max(.01,it)),id:Math.floor(W)+131*G}}let C=O=>.42*f(E(O,90).id,15)**2+.16*u(O*2.3,16),I=O=>1-Me(a+.1,a+.55,Math.abs(O)),L=O=>Me(s,s+2.8,Math.abs(O)),k=O=>1.95*n.lip+(a-1.95*n.lip)*(1-Me(0,5,O));function D(O,G){let Z=o?$l(n,O,G):G,rt=Math.max(0,wo-Z),W=Math.abs(O-Sr),Y=.5*Math.sin(.21*O+.13*Z+g)+.32*Math.sin(.47*O-.3*Z+1.3)+.09*Math.sin(1.9*O+1.1*Z),it=7.5+.034*Ao(O,-10,26)+.34*Y+.05*Math.min(rt,14);if(!n.riverEnabled){let at=k(rt)+.12+.2*Math.sin(rt);return ze(it,6.44+.3*Me(1.9,3.4,rt),(1-Me(at,at+.45,W))*(1-Me(4,7,rt)))}let nt=Me(.12,.6,rt),{x:lt,y:xt}=So(n,rt),gt=Math.abs(O-lt)-gs(n,rt),V=ze(kf(n,O,Z)-.05,it,Math.max(Me(3.8,9,gt),Me(18,21.5,rt))),$=ze(.12+.2*Math.sin(rt),.9,nt),J=(1-Me($,$+ze(.45,.8,nt),gt))*(1-Me(n.riverLength,n.riverLength+2,rt));return ze(ze(it,V,nt),ze(6.44,Math.min(th-1.05,xt-n.riverDepth-.3),nt),J)}function F(O,G){let Z=Math.max(0,wo-(o?$l(n,O,G):G));return n.riverEnabled?Math.abs(O-So(n,Z).x)-gs(n,Z):Math.abs(O-Sr)-k(Z)}let U=n.riverEnabled?Math.min(th-1.05,So(n,0).y-n.riverDepth-.3):1/0,N=NaN,B=[];function z(O,G,Z){let{x:rt,z:W,nx:Y,nz:it}=P(O);O!==N&&(B=[]),N=O;let nt=Z;for(let lt=.16,xt=0;-lt>nt-.1;lt+=.08,xt++){let gt=lt+.4,V=B[xt]??D(rt-Y*gt,W-it*gt),$=V-.12-G;B[xt]=V,nt=Math.max(nt,.1-lt-2.5*Math.max(0,$))}return nt}let et=(O,G)=>Me(.36,.5,en(.13*G,6000.5+3.7*O,i));function Q(O,G){let Z=G/_r+.5*en(.6*O,21.5,i),rt=Math.floor(Z),W=Me(.72,1,Z-rt),Y=lt=>{let xt=f(lt,61);return 1.5*(f(lt,60)-.5)+(xt>.8?2*Me(.4,.75,en(.16*O,6200.5+2.9*lt,i)):0)},it=lt=>ze(Y(lt),ze(Y(lt-1),ze(Y(lt-2),Y(lt-3),et(lt-2,O)),et(lt-1,O)),et(lt,O)),nt=W>0?ze(it(rt),it(rt+1),W):it(rt);return t.beds*nt*ze(1,.35,Me(qn-1.3,qn-.5,G))*(.2+1.5*en(.9*O,.7*rt+6400,i))}let ot=ct();function ct(){let O=[],Z=[];for(let W=Math.ceil(qn/_r);W<8.4/_r;W++){let Y=T(W),it=Z.at(-1);it?.course===Y?it.high=W:Z.push({course:Y,low:W,high:W})}let rt=(W,Y)=>.34*f(E(Y,W).id,7)+.13*f(W,9);for(let W=1;W<Z.length-1;W++){let{course:Y,low:it,high:nt}=Z[W],lt=Z[W-1].course,xt=Z[W+1].course;if(nt-it>2)continue;let gt=E(-45,Y).id;for(let V=-45;V<45;V+=.05){let $=E(V,Y).id;if($===gt)continue;gt=$;let J=[rt(Y,V-.1),rt(Y,V+.1),rt(lt,V),rt(xt,V)],at=1-Me(.08,.18,Math.max(...J)-Math.min(...J));at>0&&O.push({at:V,low:it,high:nt,depth:1-.85*at})}}return O}function yt(O,G){for(let Z of ot)if(G>=Z.low&&G<=Z.high&&Math.abs(O-Z.at)<.3)return Z.depth;return 1}function Mt(O,G){let Z=I(O),rt=L(O),W=vo(rt<1?t:e,Sr+O,G)-wo;if(rt>0&&(W=rt<1?ze(W,vo(e,Sr+O,G)-wo+Q(O,G),rt):W+Q(O,G)),G>qn-.25&&Z<1){let Y=G/_r+.5*en(.6*O,21.5,i),it=Math.floor(Y),nt=Me(.72,1,Y-it),lt=V=>{let $=T(V),{crack:J,id:at}=E(O,$);return .34*(f(at,7)-.55)-.13*(J<.08?(1-Me(0,.08,J))*yt(O,V):0)+.13*(f($,9)-.5)+.07*(f(V,10)-.5)*(.3+1.4*u(O*1.4+7*V,10))},gt=n.cliffCap*(.5+.8*u(O*.33,8))+ze(lt(it),lt(it+1),nt)-.25*Me(6.9,7.7,G)**2;W=ze(W,r?Math.max(gt,h(O,G)+.2+.5*gt):gt,Me(qn-.16,qn+.02,G)*(1-Z))}if(rt>0&&G<2.1&&d>0){let Y=G/.31+.8*en(.35*O,41.5,i),it=Math.floor(Y),nt=Me(.66,1,Y-it),lt=ze(f(it,17),f(it+1,17),nt)*(.35+u(O*.8+5*it,18));W+=rt*.42*(n.cliffLedges/50)*d*Me(2.1,1.1,G)*(lt-.3)}if(rt>0&&G<qn){let Y=Ao((qn-G)/qn,0,1),it=u(O*.13,11)-.45;W+=rt*Y*(3*d*it+.8*(u(O*.42,12)-.5)+.3*(u(O*1.6,13,.3*G)-.5)),W+=rt*Y**1.4*2*d*Math.max(0,-c)*Math.exp(-(((O+4.6)/3.2)**2))}if(r){let Y=Me(s,s+6.5,Math.abs(O));Y<1&&(W=ze(h(O,G),W,ze(Y,1,Me(qn-.16,qn+.02,G)*(1-Z))))}else if(rt<1&&G<6.2){let Y=1.42*n.reach*Math.sqrt(1-Math.max(0,G)/th)-.42,it=Math.max(0,W-Y+.12);W-=(1-rt)*(it*it)/(it+.24)}return W<0&&G<6.2&&G>U-.9?z(O,G,W):W}function Et(O,G){let Z=Mt(O,G),rt=L(O);if(rt<=0||G>=1.7)return Z;let W=(.1+.6*p*u(O*.38,14))*Math.exp(-(((Math.max(G,-.1)-.05)/.27)**2)),Y=0;if(p>0){let it=.62*(u(O*1.9,38,.8*G)-.5)+.34*(u(O*4.3,39,2.6*G)-.5)+.16*(u(O*9.7,40,6.5*G)-.5);for(let nt of R){let lt=(O-nt.at+.3*it+nt.lean*Math.max(0,G))/(nt.wide*(.55+.75*p));if(Math.abs(lt)>=1.4)continue;let xt=nt.high*(.5+.8*p),gt=G>0?G/xt:0,V=lt*lt+gt*gt+.9*it;V<1&&(Y=Math.max(Y,nt.deep*p*Me(0,Math.max(.3,.27/xt),1-V)*(.8+.4*u(O*2.7,41,2*G))))}}return Z-=rt*(W+Y),Z}let Vt=(O,G)=>_r*(G-.5*en(.6*O,21.5,i)),he=O=>r?Me(r.half-.6,r.half+2.5,Math.abs(O)):1,se=p>0?R.flatMap(O=>[-1,1].map(G=>{let Z=O.wide*(.55+.75*p);return{at:O.at+G*Z,wide:.45*Z+.2}})):[];return{seed:i,front:t,spot:P,notch:I,top:D,bankEdge:F,broken:C,mouths:se,face:Mt,out:Et,veers:he,bedLine:Vt,chance:f,noise:u,reach:b-1}}function Bf({face:n,veers:t}){let a=Math.round(160)+1,s=new Float32Array(a*15),l=(h,u)=>{let f=Ao((u+60)/.75,0,a-1.001),c=Math.floor(f),d=f-c,p=h*a+c;return ze(s[p],s[p+1],d)};for(let h=1;h<15;h++){let u=qn-(h-.5)*.4;for(let f=0;f<a;f++){let c=f*.75-60,d=(n(c+.6,u)-n(c-.6,u))/1.2,p=(n(c,u-.45)-n(c,u+.3))/.75,m=c+.4*Ao(d*Math.max(0,p)/(1+d*d),-.9,.9);s[h*a+f]=Ao(l(h-1,m)+m-c,-2.9,2.9)}}return(h,u)=>{let f=Ao((qn-u)/.4,0,13.999),c=Math.floor(f);return t(h)*ze(l(c,h),l(c+1,h),f-c)}}var m3=Xt({stainTannin:[0,"Tannin",0,1,.01,"\xD7","Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it."],stainSilt:[0,"Silt",0,1,.01,"\xD7","Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water."],stainClay:[.5,"Clay color",0,1,.01,"","Go from gray through yellow to red clay. Needs Silt."],stainStreaks:[.5,"Clear streaks",0,1,.01,"\xD7","Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt."]}),a7=tr({lock:"Falls & river",dials:m3});var m7=Xt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var x3={time:1e9,gate:W0,head:W0,level:q0,supply:ps,sluice:ps,spill:ps,arrival:ps,outlet:500,bypass:1e6,overflow:1e6,storage:W0*650,basin:q0*950,initial:1e9,supplied:1e12,drained:1e12},C7=Object.keys(x3);var y3=Xt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),xs={...y3.defaults,floodEnabled:!1},N7={"Still pool":xs,"Spring thaw":{...xs,floodEnabled:!0},"Flash flood":{...xs,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...xs,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...xs,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...xs,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};var M3=36;var U7=2*M3;function Of(n){let t=new Map,e=new tt;for(let{start:i,base:r,count:o}of n.meshes){let a=new Ki;for(let s=r;s<r+o;s++)a.expandByPoint(e.fromArray(n.vertices,s*8));t.set(i,a)}return t}var q7=Xt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[1,"Clear natural banks",0,1,1,"","Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function Z0(n){return!n.hallBypass&&n.hallBays>0&&n.hallCut>0}var J7=Xt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),v3={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},rh=Object.keys(v3);function zf(n){return rh[n]==="cornice"?2:1}var ys=6+2/256,Ms=6+3/256;function Vf(n,t,e,i){let r=rh.indexOf(t),o=r<<21,a=zf(r);function s(h,u,f,c){let d=Math.round(1023*(.5+a*(u/e-.5))),p=Math.round(1023*(.5+a*(f/i-.5)));return[h,o|+c<<20|p<<10|d]}function l(h,u,f){let c=[h[1],u[1],f[1]];h[2]&&u[2]&&f[2]?n(h[0],u[0],f[0],Ms,c,h[2],u[2],f[2]):n(h[0],u[0],f[0],Ms,c)}return{draw:l,vertex:s}}var S3={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function Po(n,t,e){let{image:i,bounds:r,size:o,outline:a}=S3[t],{vertex:s,draw:l}=Vf(n,t,...i),[h,u,f,c]=r,[d,p,m]=o,b=(h+f)/2,x=(u+c)/2,g=s(e(0,0,m),b,x,!0);if(t==="ship"){let M=a.map(([R,T],E)=>{let C=d*(R-b)/(f-h),I=p*(x-T)/(c-u),L=1/Math.max(Math.abs(C)/.74,Math.abs(I)/.56),k=Math.sin(4.78*E);return[e(C,I,.003),e(C*1.015,I*1.015,.004),e(C*1.027,I*1.027,.016+k*.002),e(C*1.043,I*1.043,.024),e(C*1.102,I*1.102,.021+k*.002),e(C*L*.9,I*L*.9,.003),e(C*L,I*L,-.003)]}),S=e(0,0,0)[2]-e(0,1,0)[2],w=1/Math.hypot(1,S),_=[0,S*w,w],A=[.39,.48,.81,.92,.94,.96,.96],P=M.at(-1);for(let R of M){for(let T=1;T<R.length;T++){let E=P?.[T-1],C=R[T-1],I=R[T],L=P?.[T],k=A[T-1],D=A[T];if(!E||!C||!I||!L||!k||!D)continue;let F=T>=4?_:void 0;n(E,C,I,ys,[k,k,D],F),n(E,I,L,ys,[k,D,D],F)}P=R}}let y=a.map(([M,S],w)=>{let _=d*(M-b)/(f-h),A=p*(x-S)/(c-u),P=Math.sin(7.51*w+.42),R=.971+.012*P;return[s(e(_*R,A*R,m),b+R*(M-b),x+R*(S-x),!0),s(e(_,A,m-Math.min(m*.63,.016-P*.006)),M,S,!1),s(e(1.013*_,1.013*A,-.007),M,S,!1)]}),v=y.at(-1);for(let M of y)v&&(l(g,M[0],v[0]),l(v[0],M[0],M[1]),l(v[0],M[1],v[1]),l(v[1],M[1],M[2]),l(v[1],M[2],v[2])),v=M}function Hf(n,t,e){let{vertex:i,draw:r}=Vf(n,"column",397,624),o=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],a=e?8:14,s=[];for(let[l,[h,u,f,c]]of o.entries()){let d=1.734*(.5-(h-37)/551),p=l===0||l===o.length-1,m=i(t(0,d,0),(u+f)/2,h,!1),b=[];for(let x=0;x<=a;x++){let g=(x/a-.5)*Math.PI,y=Math.sin(g),v=u+(f-u)*(y+1)*.5,M=t(c*y,d,c*Math.cos(g)),S=i(M,v,h,!p&&x>0&&x<a),w=M[0]-m[0][0],_=M[2]-m[0][2],A=1/Math.hypot(w,_);S[2]=[w*A,0,_*A];let P=b[x-1],R=s[x],T=s[x-1];P&&R&&T&&(r(T,P,S),r(T,S,R)),P&&p&&(l===0?r(m,[P[0],P[1]],[S[0],S[1]]):r(m,[S[0],S[1]],[P[0],P[1]])),b.push(S)}s=b}}var Pi=n=>[50,`Macro ${n}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],_3=Xt({macro1:Pi(1),macro2:Pi(2),macro3:Pi(3),macro4:Pi(4),macro5:Pi(5),macro6:Pi(6),macro7:Pi(7),macro8:Pi(8),macro9:Pi(9),macro10:Pi(10),macro11:Pi(11),macro12:Pi(12)});var w3=Object.keys(_3.controls);function J0(n,t,e=31){return n.macroMap.some(({targets:i},r)=>{let o=n.routes[w3[r]];return o&&(o&e)!==0&&i.some(({key:a})=>t(a))})}var Eo=-.72,Gf=10.5,ya=12.3,Wf=n=>7.6*n.stackHeight-.69,K0=n=>n?8.35:7.55,oh=n=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,K0(n)-.33,-3.49,.64]],$0=n=>[{pitch:2.4,bottom:n?8.6:7.92,top:11,z:-7.6,bays:5},{pitch:1.5,bottom:11.22,top:12.6,z:-9.9,bays:5},{pitch:.9,bottom:6.74,top:9.1,z:-7.74,bays:3}],qf=n=>[K0(n),...$0(n).flatMap(({pitch:t,bottom:e,top:i,z:r})=>[t,e+.28,i-.26,r]),...oh(n).flat()],rA=qf(!0),oA=qf(!1);function sh(n){return n.vineDensity>0||n.vineDrop>0||!!n.routes.vineDensity||!!n.routes.vineDrop||J0(n,t=>t==="vineDensity"||t==="vineDrop")}function Q0(n,t,e,i,r=!1){let o=307+Math.round(t.terrainSeed)*1664525,a=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296),s=[],l=[],h=24,u=[e?90:340,e?128:435],f=[0,0],c=new tt,d=new tt,p=new tt,m=t.region==="Power station";for(let y=0;y<n.length;y+=h){let v=n[y+6];if(v!==0&&v!==4&&Math.floor(v)!==6)continue;let M=v!==0,S=n[y+7];if(S<0||v===6.4375||v===Ms||v===ys||M&&m&&(Math.round(S)===4||Math.round(S)>=6)||n[y+5]<-.66||Math.abs(n[y+4])>.91||(c.fromArray(n,y),Math.abs(c.x)>18||c.z<-12||c.z>16||c.y>18))continue;d.fromArray(n,y+8),p.fromArray(n,y+16);let _=Math.min(c.y,d.y,p.y),A=Math.max(c.y,d.y,p.y);if(A<.47||A-_<(r?.05:.32))continue;let P=d.sub(c).cross(p.sub(c)).length()*.5;if(P<(r?.004:.036)||P>130)continue;let R=Math.min(46,Math.floor(P*(M?2.1:.91)+a())),T=M?1:0,E=M?s:l,C=u[T];for(let I=0;I<R;I++){let L=f[T]+1;f[T]=L;let k=L<=C?L-1:Math.floor(L*a());k<C&&(E[k]=y)}}let b=y=>y.toArray(),x=new tt(0,1,0);for(let y of[s,l]){let v=y===s;for(let M of y){let Q=function(ct){let yt=k?T.clone().addScaledVector(x,-ct*Math.min(D,T.y-.02)):T.clone().lerp(E,F+U*ct);return k?yt.addScaledVector(_,.082*Math.sin(D*ct*3.4+et)*ct):yt.lerp(P,Math.min(.25,.13/Math.max(.2,D))*(.5+.48*Math.sin(et+D*ct*5))),yt.addScaledVector(w,.021+.006*Math.cos(et+13*ct)+(k?.14*ct:0))};var g=Q;let S=[0,8,16].map(ct=>new tt().fromArray(n,M+ct)).sort((ct,yt)=>ct.y-yt.y),w=new tt().fromArray(n,M+3).normalize(),_=w.clone().cross(x).normalize(),A=S[0],P=S[1],R=S[2],T=A.clone().lerp(P,a()*.52),E=R.clone().lerp(P,a()*.44),C=T.z<-1.5||Math.max(...S.map(ct=>Math.abs(ct.x)))<2.6;if(m&&v&&C&&T.y<6.2&&Math.min(T.x,E.x)<Eo+3.4&&Math.max(T.x,E.x)>Eo-3.4)continue;let I=a(),L=.002+.996*a(),k=a()<.37||r;if(E.y<.32||E.y<=T.y+(r?0:.13))continue;T.y<.02&&T.lerp(E,(.02-T.y)/(E.y-T.y));let D=r?.3+1.1*a():Math.min(T.distanceTo(E),.66+3.56*a());if(D<.16)continue;k&&T.copy(E);let F=k?0:a()*(1-D/T.distanceTo(E)),U=D/Math.max(.051,T.distanceTo(E)),N=Math.min(23,Math.ceil(D*6)+1),B=.006+.012*a(),z=(.58+.82*a())*(v?1.04:1),et=6.28*a(),ot=Q(0);for(let ct=1;ct<=N;ct++){let yt=ct/N,Mt=Q(yt);if(Mt.y<0||ot.y<0)break;let Et=(v?2:0)+(k?4:0)+yt*.949,Vt=B*(1-.6*yt),he=b(ot.clone().addScaledVector(_,-Vt)),se=b(ot.clone().addScaledVector(_,Vt)),O=b(Mt.clone().addScaledVector(_,Vt)),G=b(Mt.clone().addScaledVector(_,-Vt)),Z=b(ot);i(he,se,O,13+L,Et,Z),i(he,O,G,13+L,Et,Z);let rt=b(Mt);for(let W=0;W<(e?1:2);W++){let Y=_.clone().multiplyScalar((ct+W)%2===0?1:-1);Y.addScaledVector(w,.22+a()*.76).addScaledVector(x,a()*1.32-.73).normalize();let it=z*(.096+.136*a())*(1-.39*yt),nt=Y.clone().cross(w).normalize().multiplyScalar(it*(.29+.19*a())),lt=b(Mt.clone().addScaledVector(Y,it).addScaledVector(x,-.09*it)),xt=Mt.clone().addScaledVector(Y,it*.41),gt=b(xt.clone().sub(nt)),V=b(xt.clone().add(nt)),$=b(xt.clone().addScaledVector(w,it*.158));i(rt,gt,$,14+L,Et,rt),i($,gt,lt,14+L,Et,rt),i(rt,$,V,14+L,Et,rt),i($,lt,V,14+L,Et,rt)}if(!e&&ct%3===1&&I<.8){let W=Mt.clone().addScaledVector(w,.092),Y=b(W);for(let it=0;it<5;it++){let nt=xt=>b(W.clone().addScaledVector(x,.042*Math.sin(xt)).addScaledVector(_,.042*Math.cos(xt)).addScaledVector(w,.025)),lt=it*Math.PI*.4;i(Y,nt(lt-.49),nt(lt+.49),15+L,Et,rt)}}ot=Mt}}}}var Xf=Xt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),A3=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],yA=["weatherCycle",...A3,"snowCover"],T3={weatherCycle:!1,...Xf.defaults},MA={...Xf.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};function Zr(n,t,e,i,r,o,a,s,l,h,u,f={}){return{...T3,weatherCycle:!0,weather:n,rain:t,wind:e,slant:i,mist:r,haze:o,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:a,stormHold:s,stormClear:l,stormBreak:h,stormPhase:u,...f}}var vA={"Passing shower":Zr("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),"Lake effect":Zr("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":Zr("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":Zr("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:Zr("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":Zr("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":Zr("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":Zr("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var P3=["Carpet","Cushion","Feather","Peat","Curtain","Star","Wild mix"],E3=["Stain","Map","Rosettes","Beards","Red cups","Sunburst","Wild mix"],R3=Xt({mossDepth:[1,"Moss depth",0,3,.01,"\xD7","Let the moss swell further out from the stone. Zero leaves a thin film."],mossShoots:[1,"Shoot size",.5,2.5,.01,"\xD7","Grow finer or coarser shoots, stars and fronds."],mossHang:[.35,"Hanging length",0,1.5,.01,"m","Let moss and beard lichen hang below ledges and roots. Zero grows none."],mossHabitat:[.7,"Natural spots only",0,1,.01,"","Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls."],mossStalks:[.25,"Spore stalks",0,1,.01,"","Raise thin stalks with a capsule at the tip above the moss."],mossBlush:[.5,"Red tips",0,1,.01,"","Turn the heads of peat moss and young spore stalks from green to wine red."],mossGlow:[1,"Backlight",0,3,.01,"\xD7","Let a low sun shine through the tips of the moss."],mossDrops:[.3,"Water drops",0,1,.01,"","Bead water on the tips and let drops fall from hanging moss."],mossDry:[0,"Dryness",0,1,.01,"","Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays."],mossSpread:[100,"Spread",0,100,1,"%","Set how far moss and lichen have come, from the first dots through islands to full cover."],mossSpeed:[0,"Growth speed",-10,10,.1,"%/s","Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it."],lichenCurl:[1,"Lichen relief",0,3,.01,"\xD7","Raise the crusts and curled edges of lichen from the stone."]}),Yf=tr({lock:"Plants",dials:R3,choices:{mossKind:["Carpet","Kind of moss",P3,"Choose the moss that grows here."],lichenKind:["Stain","Kind of lichen",E3,"Choose the lichen that grows here. Raise Lichen cover to see it."]},words:"moss lichen peat feather cushion old man beard crust green damp stone growth"}),AA=Yf.defaults,TA=Yf.starts;var kA=Xt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss cover",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss fuzz",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen cover",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Prefer damp spots",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Growth on buildings",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var ec=128,ah=48;function ch(n){return n.branchCover>0||!!n.routes.branchCover||J0(n,t=>t==="branchCover")}var tc=n=>Math.max(0,Math.min(1,n));function nc(n,t,e){let i=tc(1-t/3.1)*tc(1.8-Math.abs(n)/7.5),r=tc(1-((n+.72)**2+(e+2.64)**2)/61)*tc((8-t)/2);return Math.max(i,r)}var _n=new tt(-2.52,.68,4.32);var ZA=Xt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function jf(n){return Array.from({length:Math.round(n.barrelCount)},(t,e)=>({x:n.barrelX+(e%2?1:-1)*n.barrelSpread,y:n.barrelDeck,z:n.barrelZ+Math.floor(e/2)*Math.max(n.barrelSpacing,1.06*n.barrelScale)}))}function ic(n){return!n.cityBasin&&n.citySluice>0}var I3=[0,0,0,0];function rc(n,t){if(!n.cityBasin)return I3;let e=Math.abs(n.cityMotion),i=6,r=i*2+e*n.cityStop,a=(t*n.cityMotion%r+r)%r,s=Math.min(1,a/i),l=Math.max(0,(a-i-e*n.cityStop)/i),h=s-l,u=h*h*(3-2*h);return[Math.max(2.4+n.cityBasin,Math.floor((n.outfallCount-1)/2)*2.18+1.15),u,0,0]}var wt=-.72,Ut=-3.26,L3=Xt({resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),k3={resortEnabled:!1,...L3.defaults},QA=Object.keys(k3);function oc(n){let t=!n.hallBypass&&n.hallBays>0,e=n.citySluice>0||n.cityBasin>0,i=n.cityBasin?rc(n,0)[0]:1/0,r=!t&&!e&&n.region==="Power station",o=Math.min(n.resortWidth/2,t?n.hallWidth-Math.max(0,n.hallBeam*.5-.28):1/0,e?n.cityChannel-1.05:1/0,n.cityBasin?n.cityOpenSpan*.5-.39:1/0,r?3.56:1/0,n.stoneGateway?Math.max(1.5,n.stoneGateway*2.82):1/0),a=Math.max(r?1.68:0,n.cityBasin?2.84:0,n.stoneGateway?1.87+n.stoneGateway*1.57:0),s=Math.min(n.resortLength,n.basin-9.3,i-1.35-Ut,t?n.hallBays*n.hallLength:1/0),l=Ut+s,h=t?Math.max(n.hallDeck+.085,n.resortEdge):n.resortEdge,u=Math.min(n.resortDeck,t?n.hallWidth-o+.85:1/0,e?n.cityChannel-o-.2:1/0),f=Math.min(u,i-.7-l,t?n.hallBays*n.hallLength+.64-s:1/0),c=Math.min(n.resortRadius,s*.17,o*.57),d=Math.min(n.resortCoping,u-.04),p=Math.min(n.resortGrate,Math.max(0,u-d-.08)),m=t||u<2.8||n.resortRail>0?0:Math.min(Math.round(n.resortShades),Math.max(0,2*Math.floor((s-a)/3.55))),b=Math.min(n.depth-.35,n.depth*n.resortRise/100),x=Math.min(.355*n.resortSteps,s*.39);return{half:o,length:s,end:l,edge:h,deck:u,apron:f,radius:c,coping:d,grate:p,seats:m,rise:b,indoor:t,channel:e,service:a,stepRun:x}}function Zf(n,t,e){let i=Math.max(t.radius,t.service)+.46,r=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,o=[],a=n.hallBeam*.5+.5,s=t.indoor&&t.half+.45>n.hallWidth+.18-n.hallBeam*.5;function l(c){return c<i||c>r||s&&Math.abs(c-Math.round(c/n.hallLength)*n.hallLength)<a-1e-6?!1:o.every(d=>Math.abs(c-d)>=1.04-1e-6)}if(t.indoor)for(let c=e>0?1:0;c<n.hallRails;c+=2){let d=(Math.floor(c/2)+.5)*n.hallLength;l(d)&&o.push(d)}let h=o.length,u=h?o[h-1]+.52:i-.46,f=Math.min(e<0?Math.ceil(n.resortLadders/2):Math.floor(n.resortLadders/2),Math.max(0,Math.floor((r+.46-u)/1.04)));for(let c=0;c<f;c++){let d=u+(r+.46-u)*(c+.5)/f,p=s?Math.round(d/n.hallLength)*n.hallLength:d,m=Math.sign(d-p)||1,b=[d,p+m*a,p-m*a].find(l);b!==void 0&&o.push(b)}return{places:o,count:o.length-h}}var tT=new Array(32).fill(0);function wr(n){let t=n.resortEnabled?oc(n):void 0;if(Z0(n)){let i=n.hallWidth+2.5+n.hallLength*n.hallAisles+.14,r=Ut-Math.max(3.2,n.hallPassages*n.hallLength+.14),o=Ut+n.hallLength*n.hallBays+.85;return{pool:t,width:i,start:r,end:o}}if(!t)return null;let e=n.riverEnabled||n.region==="Power station"||t.channel?.05:t.indoor||n.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:Ut-e,end:t.end+t.apron}}function Jf(n,t,e,i,r,o,a,s){let l=1.24*(o+i*.09);if(e-l<n.start||e+l>n.end)return!1;let h=1.12*(i+Math.abs(a)*r),u=Math.max(s(e-l),s(e+l));return(t-h)*u>wt-n.width&&(t+h)*u<wt+n.width}function lh(n,t,e,i){let r=1/0,o=-1/0,a=1/0,s=-1/0;for(let g=0;g<e;g++){let y=t[g];if(!y)return!1;let v=y[0]*i(y[2])-wt;r=Math.min(r,v),o=Math.max(o,v),a=Math.min(a,y[2]),s=Math.max(s,y[2])}if(r>=n.width||o<=-n.width||a>=n.end||s<=n.start)return!0;let l=Math.max(o,-r)-n.width,h=n.start-a,u=s-n.end,f=Math.max(l,h,u),c=f===l,d=c?o-r:s-a;if(f<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=c?o>-r?1:-1:f===h?-1:1,m=c?wt+p*n.width:p<0?n.start:n.end,b=Math.min(f,2),x=b/(b+d-f);for(let g=0;g<e;g++){let y=t[g];if(!y)return!1;let v=c?i(y[2]):1,M=c?0:2,S=(y[M]*v-m)*p;S>=b||(y[M]=(m+p*(b+(S-b)*x))/v)}return!0}var hh=new WeakMap;function Kf(n){for(;;){let t=hh.get(n)??Object.getPrototypeOf(n);if(!t||t.lip===void 0)return n;n=t}}var er=.25,F3=n=>er+.07*n,ed=n=>n>.03&&n<.47,{sin:Wi,cos:Ar,PI:Ma}=Math,$f=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],Qf=n=>_o(n)?n.waterfallShape+n.fallStrength:"";function nd(n){if(!To(n))return n;let t=Kf(n);if($f.every(i=>n[i]===t[i])&&Qf(n)===Qf(t))return n;let e={};for(let i in n)e[i]=n[i];for(let i of[...$f,"waterfallShape","fallStrength"])e[i]=t[i];return hh.set(e,t),e}var Ro=n=>1+n/128;function id(n,t,e,i){let r=e[0]-n[0],o=e[1]-n[1],a=e[2]-n[2],s=i[0]-t[0],l=i[1]-t[1],h=i[2]-t[2],u=o*h-a*l,f=a*s-r*h,c=r*l-o*s,d=Math.sqrt(u*u+f*f+c*c)||1;return[u/d,f/d,c/d]}function N3(n,t){let e=t?.2:.1,i=r=>{let o=[],a=0,s=e;for(;a<n.reach;){o.push(r*a),a>9&&(s=Math.min(t?4:2,s*(t?1.09:1.045)));let l=!t&&a<22&&n.mouths.some(h=>Math.abs(r*a-h.at)<h.wide);a+=l?Math.min(s,.034+.0016*a):s}return[...o,r*n.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function U3(n,t,e,i){let r=[-e-.3,-1.3,-.62,-.28,-.08,.02];for(let a of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(a);if(!i){for(let a=-4;a<3;a++)r.push(eh+.03*a);for(let a=.06;a<1.4;a+=.04)r.push(a)}let o=Math.ceil(9.4/_r);for(let a=1;a<o;a++){let s=n.bedLine(t,a);r.push(s+.72*_r),i||r.push(s+.01)}return r.sort((a,s)=>a-s)}function rd(n,t,e=!1){let i=nd(n),r=nh(i),o=Bf(r),a=N3(r,e),s=0,l=0,h=a.map(g=>{let{x:y,z:v,nx:M,nz:S}=r.spot(g),_=r.top(y+.4*M,v+.4*S)-r.broken(g)*(1-r.notch(g)),A=U3(r,g,i.depth,e).map(P=>{let R=Math.min(P,_),T=r.out(g,R);return R<qn&&(l=Math.min(l,T)),[y+M*T,R,v+S*T]});return s=A.length-1,A}),u=Math.max(.7,.3-l),f=u-.7,c=7+f,d=[.08,.3,.7,1.4,2.5,4.2,...f?[4.2+f]:[],c],p=h.map((g,y)=>{let{nx:v,nz:M}=r.spot(a[y]),S=g[s],w=-.8*v,_=-.8*M-.35,A=Math.hypot(w,_);for(let R of d){let T=S[0]+w/A*R,E=S[2]+_/A*R;g.push([T,r.top(T,E)-(R===c?.15:0),E])}let P=g.at(-1);return g.push([P[0],-i.depth-.3,P[2]]),g}),m=p.map((g,y)=>{let v=p[Math.max(0,y-1)],M=p[Math.min(p.length-1,y+1)];return g.slice(1).map((S,w)=>w>=s&&w<s+d.length?od(r,S[0],S[2]):id(v[w],M[w],M[w+1],v[w+1]))}),b=(g,y)=>g[0]===y[0]&&g[1]===y[1]&&g[2]===y[2],x=[];for(let g=1;g<a.length;g++){let y=p[g-1],v=p[g],M=Ro(a[g-1]),S=Ro(a[g]),w=(P,R)=>P.map((T,E)=>E>s?er:F3(o(R,T[1]))),_=g>1?x:w(y,a[0]),A=w(v,a[g]);x=A;for(let P=1;P<y.length;P++){let R=y[P-1],T=v[P-1],E=v[P],C=y[P],I=m[g-1][P-1],L=m[g][P-1];b(T,E)||t(R,T,E,[_[P-1],A[P-1],A[P]],[M,S,S],I,L,L),b(R,C)||t(R,E,C,[_[P-1],A[P],_[P]],[M,S,M],I,L,I)}}for(let g of[0,a.length-1]){let y=p[g],v=y[s+d.length],M=Ro(a[g]),S=[v[0],-i.depth-.3,v[2]];for(let w=1;w<y.length;w++){let _=y[w-1],A=y[w];g?t(S,A,_,er,M):t(S,_,A,er,M)}}B3(i,r,t,e,u),O3(i,r,t),V3(i,r,t,e),H3(i,r,t,e)}function od(n,t,e){let r=n.top(t-.12,e)-n.top(t+.12,e),o=n.top(t,e-.12)-n.top(t,e+.12),a=Math.hypot(r,2*.12,o);return[r/a,2*.12/a,o/a]}function B3(n,t,e,i,r){let a=[];for(let g=-t.reach;g<=t.reach;g+=1)a.push(t.spot(g));let s=[...a,{x:a.at(-1).x,z:-118},{x:a[0].x,z:-118}],l=(g,y)=>{let v=!1,M=1/0;for(let S=0,w=s.length-1;S<s.length;w=S++){let _=s[w],A=s[S];if(_.z>y!=A.z>y&&g<_.x+(y-_.z)/(A.z-_.z)*(A.x-_.x)&&(v=!v),S&&S<a.length){let P=A.x-_.x,R=A.z-_.z,T=Math.min(1,Math.max(0,((g-_.x)*P+(y-_.z)*R)/(P*P+R*R)));M=Math.min(M,(g-_.x-T*P)**2+(y-_.z-T*R)**2)}}return v?Math.sqrt(M):-1},h=(g,y,v,M)=>{let S=[g],w=Math.sign(y-g),_=i?2:1;for(;(y-S.at(-1))*w>0;){let A=S.at(-1),P=Math.max(0,Math.abs(A-g)-v);S.push(A+w*Math.min(4,_*(.8+M*P)))}return S},u=h(-.72,112,13,.07),f=h(-.72,-112,13,.07),c=[...f.slice(1).reverse(),...u],d=h(16,-118,40,.09).reverse(),p=d.map(g=>c.map(y=>{let v=l(y,g);if(v<r)return;let M=.07*(1-Math.min(1,Math.max(0,(v-r-3.5)/1.6)))+.35*Math.max(0,2.6-v);return{point:[y,t.top(y,g)-M,g],normal:od(t,y,g)}})),m=(g,y)=>{let v=p[y]?.[g],M=p[y]?.[g+1],S=p[y+1]?.[g+1],w=p[y+1]?.[g];return v&&M&&S&&w&&[v,M,S,w]},b=([g,,y])=>[g,-n.depth-.3,y],x=g=>Ro(Math.max(-109,Math.min(109,g[0]+.72)));for(let g=0;g<d.length-1;g++)for(let y=0;y<c.length-1;y++){let v=m(y,g);if(!v)continue;let[M,S,w,_]=v,A=v.map(({point:P})=>x(P));e(M.point,_.point,w.point,er,[A[0],A[3],A[2]],M.normal,_.normal,w.normal),e(M.point,w.point,S.point,er,[A[0],A[2],A[1]],M.normal,w.normal,S.normal);for(let[P,R,T]of[[M,S,m(y,g-1)],[S,w,m(y+1,g)],[w,_,m(y,g+1)],[_,M,m(y-1,g)]])T||(e(P.point,R.point,b(R.point),er,[x(P.point),x(R.point),x(R.point)]),e(P.point,b(R.point),b(P.point),er,[x(P.point),x(R.point),x(P.point)]))}}function O3(n,t,e){let i=[-n.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,n.basin/256),o=.75*n.basin+4,a,s=0,l=f=>i.map((c,d)=>{let p=i[d-1]??c,m=i[d+1]??c,b=Math.ceil((m-p)/.1),x=t.out(f,c);if(d)for(let g=0;g<=b;g++)x=Math.min(x,t.out(f,p+(m-p)*g/b));return x-.09}),h=l(-o-r),u=l(-o);for(let f=-o;f<=o;f+=r){let{x:c,z:d,nx:p,nz:m}=t.spot(f),b=h;h=u,u=l(f+r);let x=1/0,g=i.map((v,M)=>{let S=Math.min(b[M],h[M],u[M]);return v>-.2&&(x=Math.min(x,S)),[c+p*(v>-.2?x:S),v,d+m*(v>-.2?x:S)]}),y=g.at(-1);for(let v of[0,.6,2,5,10,20]){let M=y[0]-.4*p*v,S=y[2]-v;g.push([M,t.top(M,S)-.08,S])}if(a)for(let v=1;v<g.length;v++){let M=Ro(s),S=Ro(f);e(a[v-1],g[v-1],g[v],0,[M,S,S]),e(a[v-1],g[v],a[v],0,[M,S,M])}a=g,s=f}}function z3(n,t){let e=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:o,nx:a,nz:s}=n.spot(i),l=n.face(i,0);e.push({x:r+a*l,z:o+s*l,nx:a,nz:s})}return(i,r)=>{let o=1/0,a=1;for(let s of e){let l=i-s.x,h=r-s.z,u=l*l+h*h;u>=o||(o=u,a=l*s.nx+h*s.nz<0?-1:1)}return a*Math.sqrt(o)}}function fh(n,t,e,i){let r=1+.32*Wi(.41*e+.17*i+1.1)+.2*Wi(.93*e-.52*i),o=Math.max(.2,n.cliffShallows),a=Math.max(0,t)/o*r,s=.12*Wi(.9*e+.5*i)+.09*Ar(1.3*i-.7*e),l=Math.min(1,Math.max(0,(i-n.basin+19)/6))**2,h=1.15*Math.exp(-(((e+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-n.depth,-2.6*l-.42-s*Math.min(1,a+.4)-2.35*(1-Math.exp(-.62*a))-.1*Math.max(0,t-o)-h)}function V3(n,t,e,i){let r=z3(t,.5*n.basin+6),o=Math.ceil(n.basin/(i?1.2:.6)),a=(d,p)=>{let m=n.basin*(d/o-.5),b=-12+n.basin*p/o;return[m,fh(n,r(m,b),m,b),b]},s=Array.from({length:o+1},(d,p)=>a(p,0));for(let d=1;d<=o;d++){let p=s.map((m,b)=>a(b,d));for(let m=1;m<=o;m++){let b=s[m-1],x=s[m],g=p[m],y=p[m-1];Math.max(b[1],x[1],g[1],y[1])<=-n.depth+.001||(e(b,y,g,0,1),e(b,g,x,0,1))}s=p}let l=Math.min(30,3.4*n.cliffShallows)+2,h=.5*n.basin,u=i?40:70,f=d=>{let{x:p,z:m,nx:b,nz:x}=t.spot(d),g=t.face(d,0)-.6;return Array.from({length:11},(y,v)=>{let M=l*(v/10)**1.4,S=p+b*(g+M),w=m+x*(g+M);return[S,fh(n,M-.6,S,w),w]})},c=d=>Math.abs(d[0])<h-1.5&&d[2]>-10.5&&d[2]<n.basin-13.5;for(let d of[-1,1]){let p=f(d*8);for(let m=9;m<=u;m+=1){let b=f(d*m),x=d<0?b:p,g=d<0?p:b;for(let y=1;y<b.length;y++){let v=x[y-1],M=g[y-1],S=g[y],w=x[y];[v,M,S,w].every(c)||(e(v,w,S,er,1),e(v,S,M,er,1))}p=b}}}function H3(n,t,e,i){let r=i?3:5;for(let o=0;o<74;o++){let a=L=>t.chance(o,20+L),s=Math.floor(o/7),h=(s%2?1:-1)*(3.4+3.1*Math.floor(s/2)+2.4*t.chance(s,19))+(a(1)-.5)*3.2,{x:u,z:f,nx:c,nz:d}=t.spot(h),p=t.face(h,0),m=p+.1+2.3*a(2)**1.7,b=u+c*m,x=f+d*m;if(Math.abs(b+.72)<2.3&&x<4)continue;let g=.12+.46*a(3)**2.6,y=g*(.8+.7*a(4)),v=g*(.35+.45*a(5)),M=g*(.7+.5*a(6)),S=fh(n,m-p,b,x)+v*.55,w=a(7)*Ma,_=(a(8)-.5)*.7,A=(a(9)-.5)*.7,P=Ar(w),R=Wi(w),T=(L,k,D)=>{let F=(Math.abs(L)**9+Math.abs(k)**9+Math.abs(D)**9)**-.1111111111111111,U=1+.22*(t.noise(3*(L+2*D)+9*o,30)-.5)+.12*(t.chance(Math.floor(k*2.4+9)+20*o,31)-.5)*(1-Math.abs(k)),N=L*F*y*U,B=k*F*v,z=D*F*M*U,et=N-B*A,Q=z-B*_;return[b+et*P+Q*R,S+B+N*A+z*_,x-et*R+Q*P]},E=[(L,k)=>T(L,k,1),(L,k)=>T(-L,k,-1),(L,k)=>T(1,k,-L),(L,k)=>T(-1,k,L),(L,k)=>T(L,1,-k),(L,k)=>T(L,-1,k)],C=L=>Ro(h+2*(a(10)-.5)+L[0]-b+.7*(L[2]-x)),I=L=>2*L/r-1;for(let L of E)for(let k=0;k<r;k++)for(let D=0;D<r;D++){let F=L(I(k),I(D)),U=L(I(k+1),I(D)),N=L(I(k+1),I(D+1)),B=L(I(k),I(D+1)),z=id(F,U,N,B);e(F,U,N,0,[C(F),C(U),C(N)],z),e(F,N,B,0,[C(F),C(N),C(B)],z)}}}var G3=1,td=2,W3={maple:0,birch:1,spruce:2,bush:3,dead:4},uh=(n,t,e=2)=>Math.round(Math.max(.1,n)*32)/32+(W3[t]+5*e)/1024,q3=n=>(t,e)=>{let{x:i,z:r,nx:o,nz:a}=n.spot(t),s=n.out(t,n.top(i,r)-.1);return{x:i+o*(s-.45*e),z:r+a*s-(.45*a+.9)*e,nx:o,nz:a}};function sd(n,t,e=!1){if(n.cliffTrees<=0)return;let i=nd(n),r=nh(i),o=i.cliffTrees/100,a=e?.3:1,s=1,l=a,h=2,u=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296),f=g=>{s=Math.imul(g+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,u()};function c(g,y,v,M,S){let w=u()*2*Ma,_=(u()-.5)*1.5,A=v*(.5+.5*u()),P=Ar(w)*v,R=_*v*.6,T=Wi(w)*v,E=Math.hypot(...y)||1,[C,I,L]=g;t([C-P,I-R,L-T],[C+P,I+R,L+T],[C-T*.8,I+A,L+P*.8],G3,uh(M,S,h),[y[0]/E,y[1]/E,y[2]/E])}function d(g,y,v,M,S){let w=v<.02?3:5,_=y[0]-g[0],A=y[1]-g[1],P=y[2]-g[2],R=Math.hypot(_,A,P)||1,T=Math.abs(A/R)>.9,E=T?0:-P,C=T?P:0,I=T?-A:_,L=Math.hypot(E,C,I)||1;E/=L,C/=L,I/=L;let k=(A*I-P*C)/R,D=(P*E-_*I)/R,F=(_*C-A*E)/R,U=(N,B,z)=>{let et=2*Ma*z/w,Q=Ar(et),ot=Wi(et),ct=[Q*E+ot*k,Q*C+ot*D,Q*I+ot*F];return[[N[0]+B*ct[0],N[1]+B*ct[1],N[2]+B*ct[2]],ct]};for(let N=0;N<w;N++){let[B,z]=U(g,v,N),[et,Q]=U(g,v,N+1),[ot,ct]=U(y,M,N+1),[yt,Mt]=U(y,M,N);t(B,et,ot,td,uh(1,S),z,Q,ct),t(B,ot,yt,td,uh(1,S),z,ct,Mt)}}function p(g,y,v,M=r.top(g,y)-.05){h=Math.floor(6*u());for(let S=0;S<46*l;S++){let w=u()*2*Ma,_=u(),A=Math.sqrt(1-_*_),P=v*(.55+.45*u()),R=[Ar(w)*A,_,Wi(w)*A];c([g+R[0]*P*1.3,M+R[1]*P,y+R[2]*P*1.3],R,v*.17/Math.sqrt(l),.5+.55*_,"bush")}}function m(g,y,v,M,S,w){let _=r.top(g,y)-.05,A=v*(M==="birch"?.013:.017),P=I=>{let L=v*I*(1.4-.4*I);return[g+S*L,_+v*I*(1-.22*Math.hypot(S,w)),y+w*L]},R=e?2:4;for(let I=0;I<R;I++)d(P(I/R),P((I+1)/R),A*(1-I/R)+.004,A*(1-(I+1)/R)+.004,M);if(M==="spruce"){let I=210*l;for(let L=0;L<I;L++){let k=.1+.9*(L/I),D=Math.abs(k*11%1-.5),F=L*2.4+u(),U=v*.17*(1-k)**.8*(.62+.75*D)+.015,N=P(k),B=U*(.45+.55*u());c([N[0]+Ar(F)*B,N[1]-B*.5,N[2]+Wi(F)*B],[Ar(F),.45,Wi(F)],(.015+.046*(1-k))*v/Math.sqrt(l),.42+.6*(B/(U+.01))*(.5+.5*k),M)}return}let T=M==="birch",E=T?9:8,C=P(.62);for(let I=0;I<E;I++){let L=(T?.4:.34)+.6*((I+u()*.8)/E),k=I*2.4+u()*.9,D=P(L),F=v*(T?.2:.26)*Math.sqrt(1.12-L)*(.7+.6*u()),U=F*(.55+.5*u()),N=[D[0]+Ar(k)*F,D[1]+U,D[2]+Wi(k)*F];if(e||d(D,N,A*.42*(1.1-L)+.003,.0025,M),M==="dead")continue;let B=v*(T?.115:.155)*(.8+.5*u()),z=(T?44:64)*l;for(let et=0;et<z;et++){let Q=2*u()-1,ot=u()*2*Ma,ct=Math.sqrt(1-Q*Q),yt=B*(.5+.5*Math.cbrt(u())),Mt=[Ar(ot)*ct,Q,Wi(ot)*ct],Et=[N[0]+Mt[0]*yt*1.15,N[1]+Q*yt*.8,N[2]+Mt[2]*yt*1.15],Vt=[Mt[0]+3.6*(Et[0]-C[0])/v,Q+.35+2*(Et[1]-C[1])/v,Mt[2]+3.6*(Et[2]-C[2])/v];c(Et,Vt,v*(T?.03:.037)/Math.sqrt(l),.5+.34*(Q+1)*(yt/B),M)}}}let b=q3(r),x=(g,y,v)=>i.riverEnabled?r.bankEdge(g,y)<(y<-3.6?.9:0)+v&&y>-i.riverLength-4:r.bankEdge(g,y)<v&&y>-8;for(let g=0;g<760;g++){f(g);let y=g%2?1:-1,v=g%5<2,M=y*(1.5+58*u()**1.5),S=u(),w=u(),_=u(),A=u(),P=r.noise(.19*M,50+(v?1:0)),R=Math.min(1,Math.max(0,2.2*P-.6));if(S>o*(v?.35+.8*R:.75+.45*R))continue;let T=b(M,v?.12+.6*A:.7+12*A**1.3);if(x(T.x,T.z,.5))continue;let E=w<.36||w>.93?"maple":w<.7?"birch":w<.86?"spruce":"dead",C=(.25+.75*R)*(.3+.7*_),I=(E==="spruce"?1.1:E==="birch"?1.25:.95)+(E==="spruce"?3.3:2.4)*C*(v?.72:1),L=v?.32*u()**2:.05*(u()-.5);l=a*Math.max(.3,Math.min(1,1.15-Math.abs(M)/45))*(v||A<.25?1:.6);let k=v&&g%45===5?.75:L;if(h=Math.min(5,Math.floor(6*(.55*u()+.5*r.noise(.31*M+9,52)))),m(T.x,T.z,I,E,T.nx*k+.06*(u()-.5),T.nz*k+.06*(u()-.5)),!v||A>.7||e)continue;let D=r.top(T.x,T.z),F=I*.009;for(let U=0;U<4;U++){let N=M+(U-1.5)*.16*(.6+u()),{x:B,z,nx:et,nz:Q}=r.spot(N),ot=r.top(B,z)-.02,ct=r.out(N,ot-.1)+.03,yt=.12+.4*u()**2,Mt=.12*(u()-.5),Et=[B+et*ct,ot-.04,z+Q*ct],Vt=[Et[0]+Q*Mt,ot-yt,Et[2]-et*Mt];d([T.x,D+.03,T.z],Et,F,F*.7,E),d(Et,Vt,F*.7,.004,E)}}for(let g=0;g<300;g++){f(3e4+g);let y=g%2?1:-1,v=y*(1.5+62*u()**1.3),M=u(),S=u(),w=u(),_=u();if(M>1.4*o)continue;let A=b(v,.9+4.2*_);if(x(A.x,A.z,.7))continue;let P=S<.5?"maple":S<.75?"birch":"spruce";l=(Math.abs(v)<9?1:Math.abs(v)<18?.6:.3)*a,h=Math.min(5,Math.floor(6*(.55*u()+.5*r.noise(.31*v+9,52)))),m(A.x,A.z,1.5+1.1*w+1.1*_+(P==="spruce"?.5:0),P,.05*(u()-.5),.05*(u()-.5))}l=a;for(let g=0;g<620;g++){f(1e4+g);let y=g%2?1:-1,v=y*(1+42*u()**1.4),M=u(),S=u(),w=u();if(M>.35+.65*o)continue;let _=b(v,-.02+1.5*S**1.6);x(_.x,_.z,.25)||p(_.x,_.z,.12+.24*w)}for(let g=0;g<26;g++){f(2e4+g);let y=(g%2?1:-1)*(4.5+26*u()),v=1.2+2.2*u()**2,{x:M,z:S,nx:w,nz:_}=r.spot(y),A=r.out(y,v);r.out(y,v-.2)-A>.16&&u()<o&&p(M+w*A,S+_*A,.14+.2*u(),v-.03)}}var X3={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},Y3={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},ad={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},cd=[0,1,2,3,4,5,6,7].map(n=>[Math.cos(n*.25*Math.PI),Math.sin(n*.25*Math.PI)]);function Jr(n,t,e){return 1+(n-1)*Math.min(1,Math.max(0,(e-t)/6))}function vs(n,t,e){return t*Jr(n.opening,n.bankStart,e)}function Co(n,t,e,i,r,o=1,a,s=r&&wr(r),l=Y3[i]){let h=Math.max(n.spacing,X3[i]),u=i==="fern"||i==="fungus"||i==="grass",f=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,c,d=-1/0;for(let p=0;p<o;p++){let m=cd[p*3%8],b=p===0?0:Math.max(.16,h)*(.84+Math.floor((p-1)/8)*1.69),x=t+m[0]*b,g=e+m[1]*b,y=n.at(x,g);if(y<.054||y>l)continue;let v=n.samplePosition(x,g);if(s&&v.z>s.start-h&&v.z<s.end+h&&Math.abs(v.x-wt)<s.width+h){let E=s.pool;if(i!=="palm"||!E||E.indoor||E.deck<2.8||r?.resortRail||v.z<Ut+E.service+.5||v.z>E.end-.5||Math.abs(v.x-wt)<E.half+E.deck*.7)continue;let C=v.x>wt?Math.floor(E.seats/2):Math.ceil(E.seats/2);if(C){let I=(E.length-E.service)/C;if(Math.abs((v.z-Ut-E.service)/I%1-.5)*I<1.56)continue}}if(r?.fire&&Math.hypot(v.x-_n.x,v.z-_n.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||a?.some(E=>(E.x-v.x)**2+(E.z-v.z)**2<f**2))continue;let M=0,S=0,w=0,_=0;for(let[E,C]of cd){let I=n.at(x+E*h,g+C*h),L=(I-y)/h;I<-.05||Math.abs(L)>ad[i]+.51||(M++,w+=L*E,_+=L*C,S+=Math.abs(L))}if(M<(u?5:6))continue;w*=2/M,_*=2/M;let A=Math.hypot(w,_);if(A>ad[i])continue;let P=Math.exp(-y*(r?.plantLayout==="Waterside"?2.3:1.23)),R=u||r?.plantLayout==="Waterside"?P:.68-.74*Math.abs(.4-P),T=.22*M+.48*R-.4*A-.073*S-.86*b;if(T>d&&(d=T,c={x:v.x,y,z:v.z,dx:w,dz:_},p===0&&M===8&&A<.43))break}return c}function va(n,t,e,i){if(i==="Cultivated")return n*.9;let r=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,n+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*n-1))))}function ld(n){if(!Math.round(n.terrainSeed))return"";if(n.region==="Open highlands"){if(n.bed==="Slate"&&n.riverEnabled&&n.waterfallShape==="Split fan")return"stack";if(n.bed==="Marble")return"granite";if(n.bed==="Copper"||n.bed==="Jade")return"terraces";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}if(n.region==="Redwall canyon"){if(n.bed==="Marble")return"salt";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}return n.bed==="Glacial ice"&&(n.region==="Open highlands"||n.region==="Frozen moon")?"ice":""}function hd(n,t,e){let i=ld(n);if(!i)return;let{sin:r,cos:o,PI:a}=Math,s=-.72,l=Math.round(n.terrainSeed)*a*(3-Math.sqrt(5)),h=e?16:40;function u(f,c,d,p,m,b=0){let x=l+3.7*f+1.9*c,g=m.at(-1)?.[0];if(!g)return;let y=Math.min(i==="mesa"?.21:.084,g*.13),v=[[-n.depth-.2,1],...m],M=[];for(let[S,w]of v){let _=b*Math.max(0,S)/g,A=[];for(let R=0;R<h;R++){let T=2*a*R/h,E=r(3*T+x+.17*S)+.67*o(7*T-x),C=.086*E+.029*o(13*T+S*3.4),I=i==="mesa"?.071*r(4*T+2.2*S+x):0,L=w*(1+C+I);A.push([f+_+d*L*o(T),S+y*(r(T+x)+.28*E+.6*o(2*T+.47*S)),c+p*L*r(T)])}let P=.86+.11*o(S*2.1+x);for(let[R,T]of A.entries()){let E=(R+1)%h,C=A[E],I=M[R],L=M[E];C&&(I&&L&&(t(I,T,C,0,P),t(I,C,L,0,P)),S===g&&t([f+_,g,c],C,T,0,1.09))}M=A}}if(i==="stack"){u(s+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let f of[-1,1]){if(i==="ice"||i==="salt"||i==="terraces"){for(let c=0;c<6;c++){let d=l+2.36*c+f,p=.25+c*1.29+.36*o(d),m=s+f*(3.94+.53*r(d)),b=1.99+.29*o(d),x=(i==="ice"?.47:i==="salt"?.12:.27)*(1+.46*r(d));u(m,p,b,b*.69,[[-.15,.84],[x*.57,1.05],[x,1],[x+.24,.69],[x+.28,.54]])}if(i!=="ice")continue}for(let c=0;c<5;c++){let d=l+c*2.31+f,p=s+f*(5.37+c*1.83+.43*r(d)),m=-5.18+1.34*o(d),b=(6.92+1.76*r(d)+.89*o(2*d))*n.rockHeight,x=(2.73+.31*o(d))*n.rockWidth;if(i==="granite")u(p,m,x,x*1.08,[[.1,1.12],[b*.35,1.03],[b*.65,.92],[b*.81,.87],[b*.94,.62],[b,.27]],f*(.36+n.rockTilt));else if(i==="ice")u(p,m,x*.86,x,[[.8,1.15],[b*.67,1],[b*.91,.86],[b,.53]],.79*r(d));else{let g=[[.06,1.11]],y=5+Math.round(1.4*r(d));for(let v=1;v<=y;v++){let M=v===y?1:(v+.21*r(3.83*v+d))/y,S=1.1-M*.31+.067*r(2.9*v+d),w=.051+.027*r(d*2.4+v);g.push([b*(M-.2/y),S-w],[b*M,S])}u(p,m,x,x,g,f*(.5+n.rockTilt))}}}}var mh=bm(ud(),1);var ST=Xt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function fd(n,t){return(n.maskEyes-.62*Math.max(0,n.maskEyes-1))*(1+.106*n.maskOdd*t)}var AT=Xt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."],wizardHat:[0,"Wizard hat",0,3.8,.01,"m","Float a soft felt hat on the pool. Set the brim diameter to zero to lift it out. Place it over open water."],wizardHatX:[-1.5,"Hat X",-8,8,.01,"m","Centre the drift path left or right in the pool."],wizardHatZ:[3.4,"Hat Z",-3,12,.01,"m","Move the hat away from the falls toward the near bank."],wizardHatYaw:[12,"Hat turn",-180,180,.1,"\xB0","Rotate the hat and its brass brooch around the crown."],wizardHatDrift:[.45,"Hat drift",0,1.8,.01,"m","Widen the slow eddy around the mooring. At zero, the brim still rises and dips with the waves."],wizardHatHue:[255,"Felt hue",0,360,1,"\xB0","Dye the cloth while keeping the gold piping, leather band and brooch."],wizardHatGem:[.9,"Moonstone",0,4,.01,"\xD7","Light the stone in the brass clasp. Its halo falls across the brim and water."]});var TT=Array(12).fill(0);var{defaults:RT,controls:CT,advice:IT}=Xt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Hang a storm lantern over the skiff\u2019s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var j3=Math.PI/180,Sa=n=>n.tideYaw*j3,_a=n=>[n.tideX,(1.79-n.tideDraft)*n.tideWheel,n.tideZ];function dd(n){return n.jetty?[1.1+.72*n.skiff,.34+1.78*n.skiff]:[0,0]}var pd={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},dh={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},md=.47,gd=n=>[-.72-4.31*n,3.21*n],sc=(n,t,e)=>e>-3.26&&Math.abs(t+.72)<8*n,qi={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},DT=2*Math.PI/qi.cams,bd=qi.roller+qi.half;var FT=Math.PI/30;var NT=-Math.acos((-qi.y-bd)/qi.radius),Z3=Math.hypot(qi.x,qi.y+qi.radius),xd=Math.sqrt(Z3**2-bd**2);var UT=new Float32Array(28);var VT=Xt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...pd,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var HT=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...dh}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...dh,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var qT=Xt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});var J3=Xt({frontHeight:[0,"Ice front",0,800,1,"m","Raise a wall of ice behind the falls that runs from horizon to horizon, with a sea at its foot. Zero is off."],frontDistance:[900,"Front distance",80,4e3,10,"m","Set how far away the wall of ice stands. Needs Ice front."],frontFalls:[48,"Falls off the ice",0,160,1,"","Set how many falls pour off the wall, from one horizon to the other. They fall with Gravity."],frontFlow:[1,"Meltwater",0,3,.01,"\xD7","Give the far falls more or less water. Little water leaves thin threads, much water makes wide curtains."],frontJagged:[.6,"Broken ice",0,1,.01,"\xD7","Break the wall into pillars, cracks and teeth, or leave it smooth and worn."],frontMist:[.5,"Mist at the foot",0,1,.01,"\xD7","Let the spray of the far falls gather in banks along the foot of the wall."]}),JT=tr({lock:"Landscape",dials:J3,words:"glacier ice sheet shelf wall melt horizon planet"}),K3=n=>n.frontHeight>0,ph=n=>K3(n)&&n.space==="Gorge";function Q3(n){let t=new DataView(n.buffer,n.byteOffset,n.byteLength),e=[],i=0,r=0,o=0;for(;i<n.byteLength;){let l=t.getUint32(i,!0),h=t.getUint32(i+4,!0);e.push({base:r,count:l,start:o,length:h}),r+=l,o+=h,i+=8+l*16+h*2,i+=i%4}let a=new Float32Array(r*8),s=new Uint32Array(o);i=0;for(let{base:l,count:h,start:u,length:f}of e){i+=8;for(let c=0;c<h;c++)for(let d=0;d<8;d++)a[(l+c)*8+d]=t.getInt16(i,!0)/(d<3?8192:d<6?32767:16384),i+=2;for(let c=0;c<f;c++,i+=2)s[u+c]=l+t.getUint16(i,!0);i+=i%4}return{meshes:e,vertices:a,indices:s}}var gh=mh.default instanceof Uint8Array?Q3(mh.default):void 0;function Md(n){gh=n}function bh(){if(!gh)throw Error("Landscape scans have not loaded.");return gh}var wa=n=>[n,n,n],yd=new WeakMap;function xh(n){let t=yd.get(n);return t||(t=Of(n),yd.set(n,t)),t}function vd(n,t){let e=bh(),{meshes:i,vertices:r,indices:o}=e,a=wr(n),s=n.cityBasin>0||n.citySluice>0||vr(n),l=a&&!s&&xh(e),h=i.map(()=>[]);if(To(n)&&!s)return{draws:[],values:new Float32Array};let u=n.region==="Cavern",f=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(n.region),c=Math.round(n.terrainSeed),d=68072+Math.imul(c,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new Kn,b=new tt,x=new Float32Array(Math.max(...i.map(A=>A.count))*3),g=!0,y=bs(n);function v(A,P,R,T,E=0,C=0,I=!0,L=0){if(s&&A<5)return;if(a&&!n.foliage&&A>=5){p(),p();return}if(n.oreForge&&A<5&&sc(n.oreForge,P[0],P[2]))return;g&&A<5&&P[2]>-3.8&&n.region!=="Cavern"&&(R=[R[0]*n.rockWidth,R[1]*n.rockHeight,R[2]*n.rockWidth],C+=Math.sign(P[0])*n.rockTilt*.5);let k=y&&I&&A>0&&A<5&&typeof P[1]=="number"&&Nf(P[0],P[1],P[2],...R);k&&(E*=.2,C*=.2);let D=i[A];if(m.makeRotationFromEuler(new yo(E,T,C,"YXZ")).scale(b.fromArray(R)).setPosition(P[0],typeof P[1]=="number"?P[1]:0,P[2]),k||typeof P[1]!="number"){let z=m.elements,et=1/0,Q=-1/0;for(let ot=0;ot<D.count;ot++){let ct=(D.base+ot)*8,yt=z[1]*r[ct]+z[5]*r[ct+1]+z[9]*r[ct+2];et=Math.min(et,yt),Q=Math.max(Q,yt)}z[13]=typeof P[1]=="number"?Math.min(P[1],-et-.34*(Q-et)):-n.depth-Q+Math.min(n.depth*.74,(Q-et)*(1-P[1].embed))}let F=.74+p()*.45,U=p()*6.28;if(A<5&&a&&l){let z=l.get(D.start).clone().applyMatrix4(m);if(z.max.x>wt-a.width&&z.min.x<wt+a.width&&z.max.z>a.start&&z.min.z<a.end)return}let N=m.elements,B=A===0?3:A<5?5:A<7?7:A<9?8:9;if(h[A].push(N[0],N[4],N[8],N[12],N[1],N[5],N[9],N[13],N[2],N[6],N[10],N[14],B,L,F,U),!(B>5||!I)){for(let z=0;z<D.count;z++)b.fromArray(r,(D.base+z)*8).applyMatrix4(m).toArray(x,z*3);t.addIndexed(x,o,D.base,D.start,D.length)}}let M=(A,P)=>vs(n,A,P);{for(let A of[-1,1]){for(let P=0;P<4;P++){let R=P===0&&n.region==="Power station"?-6.6:-4.65+P*3.64,T=f?1.4:3.3+p()*1.85;v(0,[M(A*(5.95+p()*.56)-.64,R),T*.57-.65,R],[2.25,T*.76,1.68],-A*1.56+p()*.3,0,A*.14)}for(let P=0;P<22;P++){let R=P*.56-3.6,T=M(A*(4.02+p()*.94+Math.sin(R)*.4)-.56,R);if(n.fire&&Math.hypot(_n.x-T,_n.z-R)<2.6)continue;let E=.52+p()**2*1.16;v(1+P%4,[T,E*.24-.13,R],[E,E*.74,E],p()*6.28,p()*.45)}}if(n.region!=="Mud flats"||n.flow>0){let A=n.region==="Power station"?-6.62:-4.62;for(let P=0;P<4;P++)v(0,[-4.9+P*2.84,2.55,A],[1.43,2.74,1.27],.04*P)}if((n.region!=="Mud flats"||n.flow>0)&&v(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),c)for(let A of[-1,1]){let P=2.6+p()*4.6,R=2.8+p()*1.1;for(let T=0;T<4;T++){let E=P+(p()-.5)*3.6,C=M(-.6+A*(R+p()-.5),E),I=(T===0?1.25:.3+p()*.55)*(.6+p()*.6);v(T+1,[C,-I*p()*.8,E],[I,I*.72,I*1.16],p()*6.28)}}else{v(2,[M(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),v(4,[M(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),v(1,[u?3.64:1.88,u?-.65:-.16,3.33],[.68,.55,.61],1.9),v(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),v(3,[M(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let A of[-1,1])v(2,[A<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],A*2.43)}for(let A=0;A<45;A++){let P=p()*7-4,R=1+p()*10,T=.12+p()*.31;v(2,[P,{embed:.27+p()*.29},R],wa(T),A*3.8)}}g=!1;let S=n.shelter==="Deep cave"||n.shelter==="Landscape"&&u;if(n.fire||S||n.shelter==="Rock shelter"){let{x:A,y:P,z:R}=_n;v(3,[A-.75,P-1.14,R-.04],[2.22,.99,1.96],1.67),(S||n.shelter==="Rock shelter")&&(v(0,[A-1.15,P+1.06,R-2.4],[1.62,1.64,.88],.42),v(0,[A-2.6,P+1.08,R-.1],[2.11,1.8,.86],1.55),S&&v(2,[A-2.61,P-.26,R+.45],[1.28,.57,.91],1.8))}{for(let A of[-1,1])for(let P=0;P<4;P++){let R=7.85+P*.43,T=A*(2.98+P*.23)-.6,E=M(T,R);v(2,[E,-.24,R],wa(.94),P*2.21);let C=Co(t,E,R,"fern",n,17,void 0,a);C&&v(5,[C.x,C.y-.11,C.z],wa(1.47+P*.25),P*1.61,.26,A*.28,!1,-.14-.23*P)}for(let A=0;A<235;A++){let P=A%2===0?-1:1,R=p()*13-3.86,T=n.plantLayout==="Waterside"?2.44:2.91,E=n.plantLayout==="Waterside"?1.6:2.11,C=M(-.61+P*(T+p()*E),R),I=A%5===0,L=Co(t,C,R,I?"shrub":"fern",n,5,void 0,a);if(!L)continue;let k=I?7+A%2:A%4===0?9:5+Math.floor(p()*2),D=(I?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*L.y)),F=va(p()*.97,L.x,L.z,n.plantLayout);v(k,[L.x,L.y-.094*D,L.z],wa(D),A*2.4,-.16*L.dz,.12*P+.18*L.dx,!1,F)}for(let A of[-1,1])for(let P=0;P<15;P++){let R=p()*9-5.3,T=M(A*(4.62+p()*1.32)-.75,R),E=Co(t,T,R,"shrub",n,9,void 0,a);E&&v(7+P%2,[E.x,E.y-.17,E.z],wa(.9+p()*1.04),p()*6.28,.06,A*.3,!1,p()*.85)}}let w=[],_=[];for(let[A,P]of h.entries())P.length&&(w.push({...i[A],first:_.length/16,instances:P.length/16,plant:A>=5}),_.push(...P));return{draws:w,values:new Float32Array(_)}}var FP=64*512;var tx=(n,t)=>{let e=Math.max(0,Math.floor((n- -1.2)/.4)),i=Math.min(31,Math.floor((t- -1.2)/.4));return e>i?0:-1<<e&-1>>>31-i};var yh=(n,t,e,i,r)=>Math.max(n,t,e)<i||Math.min(n,t,e)>r;function Sd(n,t,e){let i=new Uint32Array(n.heights.length),r=.9*n.spacing,o=(l,h,u)=>Math.max(Math.sqrt(l*l+u*u)/r,Math.abs(h)/(.9*.4)),a=!1,s=(l,h,u,f,c,d,p,m,b)=>{if(yh(l,f,p,-14.5,14.5)||yh(u,d,b,-14.5,14.5)||yh(h,c,m,-1.2,-1.2+32*.4))return;let x=o(f-l,c-h,d-u),g=o(p-f,m-c,b-d),y=o(l-p,h-m,u-b);if(x>g||y>g)return s(f,c,d,p,m,b,l,h,u);if(g>24){let S=(f+p)/2,w=(c+m)/2,_=(d+b)/2;s(l,h,u,f,c,d,S,w,_),s(l,h,u,S,w,_,p,m,b);return}let v=Math.ceil(x)||1,M=Math.ceil(y)||1;for(let S=0;S<=v;S++)for(let w=0;w<=M*(1-S/v);w++){let _=S/v,A=w/M,P=n.cell(l+_*(f-l)+A*(p-l),u+_*(d-u)+A*(b-u));if(P<0)continue;let R=h+_*(c-h)+A*(m-h);i[P]|=tx(R,R),a=!0}};for(let[l,h]of e)for(let u=8*l;u<8*h;u+=24){let f=t[u+6];f===0||f===4||s(t[u],t[u+1],t[u+2],t[u+8],t[u+9],t[u+10],t[u+16],t[u+17],t[u+18])}return a?i:void 0}var Aa=24,_e=256,Mh=160,Ss=.05,ac=-5,vh=-7;var cc=class n{branches;face;behind;rocks;trunks;heights=new Float32Array(_e*_e);solid;built;plants;dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,i=Aa,r=2.4,o=!1){this.dx=i/_e,this.origin=Aa/2/this.dx,this.heights.fill(-r),o&&(this.face=new Float32Array(Mh*Mh).fill(-1)),this.add(t,e)}copy(){let t=new n(new Float32Array,0,this.dx*_e,0);return t.heights.set(this.heights),t.branches=this.branches,t.solid=this.solid,t.built=this.built,t.plants=this.plants,t.trunks=this.trunks,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let i=0;i<e*8;i+=24){let r=t[i+6];r!==0&&r!==4||this.triangle(t,i,i+8,i+16)}}addIndexed(t,e,i,r,o){this.ridges=void 0,this.bed=void 0;for(let a=r;a<r+o;a+=3)this.triangle(t,(e[a]-i)*3,(e[a+1]-i)*3,(e[a+2]-i)*3)}triangle(t,e,i,r){let o=t[e],a=t[e+1],s=t[e+2],l=t[i],h=t[i+1],u=t[i+2],f=t[r],c=t[r+1],d=t[r+2];this.face&&Math.min(o,l,f)<3&&Math.max(o,l,f)>ac&&Math.min(s,u,d)<1&&Math.max(s,u,d)>-3.2&&Math.max(a,h,c)<4&&Math.max(a,h,c)>0&&this.raster(this.face,Mh,(o-ac)/Ss,a,(s-a-vh)/Ss,(l-ac)/Ss,h,(u-h-vh)/Ss,(f-ac)/Ss,c,(d-c-vh)/Ss),this.raster(this.heights,_e,o/this.dx+_e/2,a,s/this.dx+this.origin,l/this.dx+_e/2,h,u/this.dx+this.origin,f/this.dx+_e/2,c,d/this.dx+this.origin)}raster(t,e,i,r,o,a,s,l,h,u,f){let c=Math.max(0,Math.ceil(Math.min(i,a,h))),d=Math.min(e-1,Math.max(i,a,h));if(c>d)return;let p=Math.max(0,Math.ceil(Math.min(o,l,f))),m=Math.min(e-1,Math.max(o,l,f));if(p>m)return;let b=(a-i)*(f-o)-(l-o)*(h-i);if(!(Math.abs(b)<1e-8))for(let x=p;x<=m;x++)for(let g=c;g<=d;g++){let y=((g-i)*(f-o)-(x-o)*(h-i))/b,v=((a-i)*(x-o)-(l-o)*(g-i))/b;if(y<0||v<0||y+v>1)continue;let M=x*e+g;t[M]=Math.max(t[M],r+y*(s-r)+v*(u-r))}}cell(t,e){let i=Math.round(t/this.dx)+_e/2,r=Math.round(e/this.dx+this.origin);return i<0||r<0||i>=_e||r>=_e?-1:i+r*_e}at(t,e){let i=this.cell(t,e);return i<0?-2.4:this.heights[i]}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let r=this.heights;for(let o=0;o<r.length;o++){let a=o%_e<_e-1?o+1:o,s=o<r.length-_e?_e:0;e[o]=Math.min(0,Math.max(r[o]??0,r[a]??0,r[o+s]??0,r[a+s]??0))}}let i=this.dx*(t?1.8:2.4);for(let r=0;r<_e;r++){let o=_e*r;for(let a=o+1;a<o+_e;a++)e[a]=Math.max(e[a],e[a-1]-i);for(let a=o+_e-2;a>=o;a--)e[a]=Math.max(e[a],e[a+1]-i)}for(let r=_e;r<e.length;r++)e[r]=Math.max(e[r],e[r-_e]-i);for(let r=e.length-_e-1;r>=0;r--)e[r]=Math.max(e[r],e[r+_e]-i);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,i,r){let o=e/this.dx+_e/2-r,a=i/this.dx+this.origin-r,s=Math.max(0,Math.min(_e-1,o)),l=Math.max(0,Math.min(_e-1,a)),h=Math.min(_e-2,Math.floor(s)),u=Math.min(_e-2,Math.floor(l)),f=s-h,c=l-u,d=h+u*_e,p=t[d]*(1-f)+t[d+1]*f,m=t[d+_e]*(1-f)+t[d+_e+1]*f;return p*(1-c)+m*c-(Math.abs(o-s)+Math.abs(a-l))*2.4*this.dx}normal(t,e){return new tt(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var ex=.1,nx=2.4,ix=.5;function _d(n,t,e){let{heights:i,spacing:r}=n,o=new Uint8Array(i.length),a=new Int16Array(i.length),s=r*Math.sqrt(i.length),l=!1,h=(u,f)=>{let c=u<0?0:f-i[u];c>ex&&c<nx&&(o[u]=1,l=!0)};for(let u=0;u<8*e;u+=24){let f=t[u+6];if(f===0||f===4)continue;let c=t[u],d=t[u+1],p=t[u+2],m=t[u+8]-c,b=t[u+9]-d,x=t[u+10]-p,g=t[u+16]-c,y=t[u+17]-d,v=t[u+18]-p,M=Math.max(-Aa/2,p+Math.min(0,x,v)),S=Math.min(s-Aa/2,p+Math.max(0,x,v));if(M>S)continue;let w=x*g-m*v,_=Math.max(Math.abs(m),Math.abs(b),Math.abs(x)),A=Math.max(Math.abs(g),Math.abs(y),Math.abs(v));if(f>1&&Math.abs(w)<r*Math.max(_,A)){let E=Math.ceil(_/(.6*r)),C=Math.ceil(A/(.6*r));for(let I=0;I<=E;I++)for(let L=0;L<=C*(1-I/E);L++){let k=I/E,D=L/C;h(n.cell(c+k*m+D*g,p+k*x+D*v),d+k*b+D*y)}}if(Math.abs(w)<1e-9)continue;let P=Math.sign(t[u+4]+t[u+12]+t[u+20]),R=n.samplePosition(Math.max(-s/2,c+Math.min(0,m,g)),M),T=Math.min(s/2,c+Math.max(0,m,g));for(let E=R.z;E<=S;E+=r)for(let C=R.x;C<=T;C+=r){let I=C+.0137*r-c,L=E+.0071*r-p,k=(L*g-I*v)/w,D=(I*x-L*m)/w;if(k<0||D<0||k+D>1)continue;let F=n.cell(C,E),U=d+k*b+D*y;h(F,U),F>=0&&U>i[F]+ix&&(a[F]+=P)}}if(l){for(let[u,f]of a.entries())f>0&&(o[u]=1);return o}}var ws=384,wd=6,_s=.025,XP=20*ws,YP=10*ws,jP=12*ws;function Ad(n,t){let e=Math.floor(t/ws),i=new Float32Array(e*wd);for(let r=0;r<e;r++){let o=r*ws*8,a=1/0,s=1/0,l=1/0,h=-1/0,u=-1/0,f=-1/0;for(let d=o;d<o+ws*8;d+=8){if(n[d+6]!==0&&!ed(n[d+6])||n[d+7]<0){a=1/0;break}let p=n[d],m=n[d+1],b=n[d+2];a=Math.min(a,p),s=Math.min(s,m),l=Math.min(l,b),h=Math.max(h,p),u=Math.max(u,m),f=Math.max(f,b)}if(a>h)continue;let c=r*wd;i[c]=a-_s,i[c+1]=s-_s,i[c+2]=l-_s,i[c+3]=h+_s,i[c+4]=u+_s,i[c+5]=f+_s}return i}var rx=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function Td(n,t){let r=(l,h,u,f,c,d,p=1)=>{let m=Math.min(.12,u*.32),b=Math.min(m*.32,(d-c)*.2);function x(M,S,w=1){let _=(u-S)*w,A=(f-S)*w,P=m*w;return[[l-_+P,M,h+A],[l+_-P,M,h+A],[l+_,M,h+A-P],[l+_,M,h-A+P],[l+_-P,M,h-A],[l-_+P,M,h-A],[l-_,M,h-A+P],[l-_,M,h+A-P]]}let g=x(c,0),y=x(d-b,0,p),v=x(d,b,p);for(let[M,S]of rx)t(g[M],g[S],y[S],4,.67),t(g[M],y[S],y[M],4,.67),t(y[M],y[S],v[S],4,.88),t(y[M],v[S],v[M],4,.88),t([l,d,h],v[M],v[S],4,.92),t([l,c,h],g[S],g[M],4,.56)};if(r(-.52,3.14,1.34,.94,-n.depth-.2,.28),r(-.52,3.14,1.21,.81,.28,.41),r(-.52,3.14,1.03,.6,.41,1.33),r(-.52,3.14,1.11,.66,1.33,1.4),r(-.52,3.14,1.22,.74,1.4,1.56),n.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;r(h,2.56,.13,.14,.26,1.96),r(h,2.56,.16,.17,1.96,2.05)}return}function o(l,h,u,f,c){let d=(m,b,x)=>[-.52+Math.cos(b)*m,l+Math.sin(b)*m,x];function p(m,b,x,g,y){t(m,b,x,4,y),t(m,x,g,4,y)}for(let m=0;m<c;m++){let b=m*f/c,x=(m+1)*f/c,g=2.744,y=2.394,v=_=>d(u,_,g-.033),M=_=>d(h,_,g-.033),S=_=>d(h+.035,_,g),w=_=>d(u-.04,_,g);p(S(b),w(b),w(x),S(x),m%2?.75:.87),p(M(b),S(b),S(x),M(x),.89),p(w(b),v(b),v(x),w(x),.97),p(d(u,b,y),d(u,x,y),v(x),v(b),.83),p(d(h,x,y),d(h,b,y),M(b),M(x),.52),p(d(u,b,y),d(h,b,y),d(h,x,y),d(u,x,y),.63)}}let a=n.altarForm==="Twin spires",s=n.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;r(h,2.56,.245,.242,.255,.53),r(h,2.56,.21,.201,.53,.65),r(h,2.56,.17,.184,.65,1.66),r(h,2.56,.227,.218,1.66,1.79);let u=-.52+l*.766;r(u,3.717,.081,.106,.405,1.33),r(u,3.726,.116,.122,.41,.498),r(u,3.726,.116,.122,1.238,1.33),!s&&(a?(r(h,2.56,.17,.171,1.79,2.495,.72),r(h,2.56,.141,.144,2.495,2.59),r(h,2.56,.129,.131,2.59,2.982,.054),r(-.52+l*.68,2.59,.17,.16,1.56,1.889),r(-.52+l*.68,2.59,.181,.171,1.889,1.965),r(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(r(h,2.56,.154,.15,1.79,2.536),r(h,2.56,.239,.212,2.536,2.65)))}s?(o(1.79,.93,1.251,Math.PI,21),r(-.52,2.56,.135,.23,2.717,3.112,1.25)):a||(o(2.102,.362,.553,2*Math.PI,28),r(-.52,2.56,1.358,.229,2.65,2.783),r(-.52,2.56,1.201,.218,2.783,2.885),r(-.52,2.56,.51,.205,2.885,2.997,.64))}var Sh=-1,Pd=-2,Io=10,lc=12,Ta=12,_h=1.35,Ed=2.2,Pa=class{constructor(t,e,i){this.vertices=t;this.side=e;this.scale=i;this.width=2*Io*i,this.near=e?-_h:Ed,this.depth=new Float32Array(this.width*lc*i).fill(-Ta),this.faces=new Int32Array(this.depth.length).fill(Sh)}vertices;side;scale;width;depth;near;faces;add(t,e){let i=this.vertices,r=this.side?2:0,o=(i[t+r]+Io)*this.scale,a=(i[t+r+8]+Io)*this.scale,s=(i[t+r+16]+Io)*this.scale,l=Math.max(0,Math.ceil(Math.min(o,a,s))),h=Math.min(this.width-1,Math.max(o,a,s));if(l>h)return;let u=i[t+1]*this.scale,f=i[t+9]*this.scale,c=i[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(u,f,c))),p=Math.min(lc*this.scale-1,Math.max(u,f,c));if(d>p)return;let m=this.side?-this.side:1,b=i[t+2-r]*m,x=i[t+10-r]*m,g=i[t+18-r]*m,y=(a-o)*(c-u)-(s-o)*(f-u);if(!(Math.abs(y)<1e-7))for(let v=d;v<=p;v++)for(let M=l;M<=h;M++){let S=((M-o)*(c-u)-(s-o)*(v-u))/y,w=((a-o)*(v-u)-(M-o)*(f-u))/y;if(S<0||w<0||S+w>1)continue;let _=b+S*(x-b)+w*(g-b),A=v*this.width+M;_>this.near||_<=this.depth[A]||(this.depth[A]=_,this.faces[A]=e?Pd:t)}}point(t,e){let i=t%this.width/this.scale-Io,r=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],r,i):e.set(i,r,this.depth[t])}sample(t,e){let i=Math.floor((t+Io)*this.scale),r=Math.floor(e*this.scale);if(i<0||r<1||i+1>=this.width||r+1>=lc*this.scale)return;let o=this.vertices,a=this.side?2:0,s=-Ta,l=Sh;for(let d=0;d<4;d++){let p=this.faces[(r+(d>>1))*this.width+i+(d&1)];if(p===Pd)return;if(p===Sh||p===l)continue;let m=o[p+a],b=o[p+1],x=o[p+a+8]-m,g=o[p+9]-b,y=o[p+a+16]-m,v=o[p+17]-b,M=x*v-y*g,S=((t-m)*v-y*(e-b))/M,w=(x*(e-b)-(t-m)*g)/M;if(S<-1e-6||w<-1e-6||S+w>1.000001)continue;let _=o[p+2-a],A=_+S*(o[p+10-a]-_)+w*(o[p+18-a]-_),P=this.side?-this.side*A:A;P>s&&P<=this.near&&(s=P,l=p)}if(l<0)return;let h=this.side?new tt(-this.side*s,e,t):new tt(t,e,s),u=new tt().fromArray(o,l),f=new tt().fromArray(o,l+8).sub(u).cross(new tt().fromArray(o,l+16).sub(u)).normalize(),c=this.side?-this.side*f.x:f.z;if(!(Math.abs(c)<.26))return c<0&&f.negate(),{p:h,n:f,face:l,lift:0,prop:o[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}step(t,e,i){let r=this.horizontal(t.p),o=i*this.horizontal(e),a=i*e.y,s=this.sample(r+o,t.p.y+a);if(!s||s.prop!==t.prop||s.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(s.p);if(l<.45*i**2||l>2.25*i**2)return;let h=this.sample(r+.5*o,t.p.y+.5*a);if(!h||h.prop!==t.prop)return;let u=h.p.sub(t.p.clone().lerp(s.p,.5));if(!(u.lengthSq()>.026**2))return s.lift=1.1*Math.max(0,u.dot(h.n)),s}};function ox(n,t,e,i,r){let o=e?-1:1,a=.118+.053*r(),s=(i?10:16)*a,l=.7*(r()-.5),h=.26+.23*r(),u=[];for(let x=0;x<(i?30:64);x++){let g=x===0?2*a:r()*s,y=l*g+(.24+h*g)*(r()*2-1),v=n.sample(n.horizontal(t.p)+y,t.p.y+o*g);if(!v||v.prop!==t.prop)continue;let{p:M}=v,S=.35+1.4*nc(M.x,M.y,M.z);u.push({p:M,weight:S,nearest:-1,d2:(a*5.6)**2})}let f=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],c=[],d=new tt,p=i?16:32,m=0;for(let x=0;x<(i?11:19)&&f.length<p;x++){let g=f.length;for(let y of u){if(!y.d2)continue;for(let M=m;M<g;M++){let S=y.p.distanceToSquared(f[M].p);S<y.d2&&(y.nearest=M,y.d2=S)}if(y.d2<=(1.29*a)**2){y.d2=0;continue}let v=y.nearest;v<0||f[v].children.length===2||(c[v]??=new tt,c[v].addScaledVector(d.subVectors(y.p,f[v].p),y.weight/Math.sqrt(y.d2)))}for(let y=0;y<g&&f.length<p;y++){let v=c[y];if(!v||v.lengthSq()<1e-10)continue;let M=f[y],S=M.children.length>0;v.normalize(),!S&&M.parent>=0&&v.addScaledVector(d.subVectors(M.p,f[M.parent].p).normalize(),.44),v.y+=e?-.29:.16,v.projectOnPlane(M.n).normalize();let w=n.step(M,v,a);if(v.set(0,0,0),!w||f.some(T=>w.p.distanceToSquared(T.p)<(.71*a)**2))continue;let{x:_,y:A,z:P}=w.p,R=S?1+Math.floor(61*r()**(.81+.47*nc(_,A,P))):0;M.lift=Math.max(M.lift,w.lift),M.children.push(f.length),f.push({...w,parent:y,depth:M.depth+1,children:[],gate:R,mass:1})}if(f.length===g)break;m=g}if(f.length<(i?4:6))return;let b=new Uint8Array(f.length);for(let x=f.length-1;x>0;x--){let g=f[x];f[g.parent].mass+=g.mass,b[g.parent]=Math.max(b[g.parent],1+b[x])}for(let x=1;x<f.length;x++){let g=f[x],y=f[g.parent];if(g.gate=Math.max(Math.min(g.gate,62-b[x]),y.gate?y.gate+1:0),!e||i||g.mass<3||x%2&&g.depth>2&&g.children.length===1)continue;let v=d.subVectors(g.p,y.p).normalize(),M=new tt().crossVectors(g.n,v).multiplyScalar(x&2?1:-1);M.addScaledVector(v,.84+.57*Math.cos(x*13.41)).normalize();let S=n.step(g,M,Math.min(.2,a*(1.19+.32*Math.sin(x*5.13))));S&&!f.some(w=>w.p.distanceToSquared(S.p)<(.42*a)**2)&&(g.hold=S)}return f}var sx=[10,14,17,21,32,100,101,155,220],ax=(n,t,e)=>{if(t<0||n===Ms||n===ys)return;if(n===0)return"support";let i=Math.round(t);if(n===5.125)return i>=92&&i<=95||i>=164&&i<=170?void 0:sx.includes(i)?"support":"mask";if(!(n!==4&&Math.floor(n)!==6)&&!(n>=6+17/256&&n<=6+19/256))return n===6.4375||e&&(i===4||i>=6)?"mask":"support"};function cx(n){if(n.length<=ah)return n;let t=ah/2,e=Array.from({length:4},()=>[]),i=r=>e[2*Number(r.prop)+Number(r.root)];for(let r of n.slice(t)){let{p:o,n:a}=r.joints[0],s=.05*(o.z+1)**2+.04*(o.y-3.72)**2+.09*(Math.abs(o.x+.72)-3.6)**2,l=.6+.4*Math.max(0,a.z),h=(.36+.014*r.joints.length)*l/(1+s);i(r).push({plant:r,score:h})}for(let r of e)r.sort((o,a)=>o.score-a.score);return n.map((r,o)=>o<t?r:i(r).pop().plant)}function Rd(n,t,e,i=ax){let r=e?9:16,o=new Pa(n,0,r),a=new Pa(n,1,r),s=new Pa(n,-1,r),l=[o,a,s],h=t.region==="Power station";for(let v=0;v<n.length;v+=24){let M=i(n[v+6],n[v+7],h);if(!M)continue;let S=n[v+1],w=n[v+9],_=n[v+17];if(Math.max(S,w,_)<=0||Math.min(S,w,_)>=lc)continue;let A=Math.min(n[v],n[v+8],n[v+16]),P=Math.max(n[v],n[v+8],n[v+16]);if(P<-Ta||A>Ta)continue;let R=Math.min(n[v+2],n[v+10],n[v+18]);if(Math.max(n[v+2],n[v+10],n[v+18])<-Ta||R>Io)continue;let E=M==="mask";R<=Ed&&o.add(v,E),P>=_h&&a.add(v,E),A<=-_h&&s.add(v,E)}let u=[],f=[],c=[],d=[],p=new tt;for(let[v,M]of l.entries())for(let S=0;S<M.faces.length;S+=7){let w=M.faces[S];if(w<0)continue;let _=n[w+6]?f:u,A=S*3+v;_.push(A),M.point(S,p),_===f?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(A):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&c.push(A)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),b=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),x=[],g=e?32:ec,y=[0,0];for(let v=0;v<g*8&&x.length<g;v++){let M=f.length&&(v%2||!u.length),S=M?d:c,w=S.length&&v%5?S:M?f:u;if(!w.length)break;let _=w[Math.floor(b()*w.length)],A=l[_%3];A.point(Math.floor(_/3),p);let P=A.sample(A.horizontal(p),p.y);if(!P||x.some(({joints:I})=>I[0].p.distanceToSquared(P.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&b()<.8||!P.prop&&b()>.24+1.1*nc(p.x,p.y,p.z))continue;let R=y[+P.prop],T=R%2===1,E=ox(A,P,T,e,b);if(!E)continue;y[+P.prop]=R+1;let C=(.002+.61803398875*Math.floor(R/2))%1;x.push({joints:E,prop:P.prop,root:T,priority:C,phase:b()})}return cx(x)}function Ei(n,t,e){return{p:n.toArray(),code:Math.round(t*63)<<11|Math.round(e*127)<<17}}function Id(n,t,e){let{x:i,y:r,z:o}=n.divideScalar(n.manhattanLength()||1),a=o>=0?i:(1-Math.abs(r))*(i<0?-1:1),s=o>=0?r:(1-Math.abs(i))*(r<0?-1:1);return Math.round((.5+.5*a)*t)+(1+t)*Math.round((.5+.5*s)*e)}function Lo(n,t,e,i,r,o){let a=e.clone().projectOnPlane(t).normalize(),s=t.clone().cross(a),l=[];for(let h=0;h<r;h++){let u=2*Math.PI*h/r,f=a.clone().multiplyScalar(Math.cos(u)).addScaledVector(s,Math.sin(u)),c=n.clone().addScaledVector(f,i);if(o!==void 0){let d=1+.13*Math.cos(3*u+o)+.08*Math.sin(5*u-o),p=Math.sin(u)*1.16,m=Math.cos(u)*.76;c.copy(n).addScaledVector(a,m*i*d).addScaledVector(s,p*i*d),f.copy(a).multiplyScalar(m/.76**2).addScaledVector(s,p/1.16**2)}l.push({p:c.toArray(),code:Id(f,63,63)<<11})}return l}function lx(n,t,e,i){let r=n.hold,o=r.p.clone().sub(t).normalize(),a=Math.min(.016,e*.46),s=o.clone().cross(n.n).normalize(),l=Math.sin(6.2*t.y+4.3*t.z),h=t.clone().lerp(r.p,.37).addScaledVector(n.n,a*.63+r.lift).addScaledVector(s,a*1.55*l),u=t.clone().lerp(r.p,.71).addScaledVector(n.n,a*.32+r.lift).addScaledVector(s,a*(l-.78)),f=t.toArray(),c=(m,b,x)=>i(m,b,x,f),d=Lo(h,o,n.n,a*.69,4),p=Lo(u,o,r.n,a*.35,4);Ea(Lo(t,o,n.n,a,4),d,c),Ea(d,p,c),Ea(p,Lo(r.p,o,r.n,a*.07,4),c)}function Ea(n,t,e,i=n){for(let r=0;r<n.length;r++){let o=(r+1)%n.length,a=n[r],s=n[o],l=i[r].p,h=i[o].p;e(a,s,t[r],l,h,l),e(t[r],s,t[o],l,h,h)}}function hx(n,t,e,i,r,o,a){let s=e.clone().sub(i).projectOnPlane(r);if(s.lengthSq()<.14)return;s.multiplyScalar(.125*n.distanceTo(t)).clampLength(0,.01);let l=n.clone().lerp(t,.5).add(s),h=t.clone().sub(n).normalize(),u=Lo(l,h,r,o,8,a);for(let f of u)f.code|=1<<23;return u}var ux=[[1,.06],[2,.6],[3,.95],[4,1],[5,.86],[6,.65],[7,.31]],fx=[[3,.93],[5,.8]],Kr=new tt(0,1,0);function Cd(n,t,e,i,r,o){let a=t.n,s=Kr.clone().cross(a).normalize().multiplyScalar(e).addScaledVector(a,.42+.92*i()).addScaledVector(Kr,1.52*i()-.61);s.addScaledVector(a,Math.max(0,.39-s.dot(a))).normalize();let l=(.145+.115*i())*(t.children.length?1:.81),h=s.clone().cross(a).normalize().applyAxisAngle(s,i()*1.15-.575),u=l*(.23+.19*i()),f=.1+i()*.22,c=e*(.69-3.89*f),d=n.toArray(),p=new tt,m=new tt;function b(S){let w=S/8;return p.copy(s).addScaledVector(Kr,.28-1.02*w).addScaledVector(a,Math.PI*f*Math.cos(w*Math.PI)),m.copy(h).applyAxisAngle(s,c*(w-.49)),w}function x(S,w,_){let A=m.clone().addScaledVector(a,-.43*_).cross(p);return{p:S.toArray(),code:w*3+1+_<<11|Id(A,15,15)<<16}}b(0);let g=x(n,0,0),y=g,v=g;for(let[S,w]of r?fx:ux){let _=b(S),A=.15*Math.sin(11.31*f+3.34*_),P=.12*Math.sin(49*l+19*_),R=w*(1+P+(_-.5)*(f-.21)*3.4),T=n.clone().addScaledVector(s,_*l).addScaledVector(Kr,l*_*(.28-.51*_)).addScaledVector(m,u*A*R).addScaledVector(a,l*f*Math.sin(_*Math.PI)),E=x(T,S,0),C=T.addScaledVector(a,-.23*u*R),I=x(C.clone().addScaledVector(m,-(1+A)*u*R),S,-1),L=x(C.addScaledVector(m,(1-A)*u*R),S,1);g!==y&&(o(g,y,I,d),o(y,v,L,d)),o(y,E,I,d),o(y,L,E,d),g=I,v=L,y=E}b(8);let M=x(n.clone().addScaledVector(s,l).addScaledVector(Kr,-.23*l),8,0);o(g,y,M,d),o(y,v,M,d)}function dx(n,t,e,i){let r=n.toArray(),o=.042+e()*.038,a=t.clone().addScaledVector(Kr,e()-.3).applyAxisAngle(Kr,Math.sin(o*315)*.34).normalize(),s=Kr.clone().cross(a).normalize(),l=a.clone().cross(s),h=n.clone().addScaledVector(a,o*1.61),u=Ei(h,.17,.5),f=e()*Math.PI,c=Ei(h.clone().addScaledVector(a,o*.27),.24,.5),d=p=>Ei(h.clone().addScaledVector(a,o*.13).addScaledVector(s,o*.226*Math.cos(p)).addScaledVector(l,o*.226*Math.sin(p)),.31,.2);i(Ei(n.clone().addScaledVector(s,-.006),0,0),Ei(n.clone().addScaledVector(s,.006),0,1),u,r);for(let p=0;p<5;p++){let m=f+p*Math.PI*.4,b=s.clone().multiplyScalar(Math.cos(m)).addScaledVector(l,Math.sin(m)),x=o*(1+.11*Math.sin(2*m)),g=o*(.39+.18*Math.sin(m)),y=b.clone().cross(a).multiplyScalar(o*.415),v=h.clone().addScaledVector(b,x*.55).addScaledVector(a,g),M=Ei(v.clone().sub(y),.6,0),S=Ei(v.clone().add(y),.6,1),w=Ei(v.addScaledVector(a,-.17*o),.5,.5),_=h.clone().addScaledVector(b,x*.85).addScaledVector(a,g*1.12);i(u,M,w,r),i(u,w,S,r);let A=Ei(_.clone().addScaledVector(y,-.74),.91,.11),P=Ei(_.clone().addScaledVector(y,.78),.91,.89),R=Ei(_.addScaledVector(b,x*.16).addScaledVector(a,-o*.14),1,.5);i(M,A,w,r),i(w,A,R,r),i(w,R,P,r),i(w,P,S,r);let T=d(m-Math.PI*.2),E=d(m+Math.PI*.2);i(u,T,E,r),i(c,T,E,r);let C=h.clone().addScaledVector(b,o*.135).addScaledVector(a,o*.34);i(T,c,Ei(C,.23,1),r)}}function Ld(n,t,e){let i=0;return n.map(({joints:r,prop:o,root:a,priority:s,phase:l},h)=>{let u=Math.floor(l*4294967296),f=()=>(u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296),c=t?3:a?8:4,d=r.map((M,S)=>(a?.0114:.0042)*Math.sqrt(M.mass)*(.8+.36*l)*(S?M.children.length?1:.21:.34)),p=r.map((M,S)=>{let w=a?8e-4+.46*d[S]:.002+.66*d[S];return M.p.clone().addScaledVector(M.n,S?w+M.lift:-1.13*d[S])}),m=r.map((M,S)=>{let w=M.children[0]??S,_=M.parent<0?S:M.parent;return p[w].clone().sub(p[_]).normalize()}),b=r.map((M,S)=>{let w=a?6.28*l+.21*M.depth:void 0;return Lo(p[S],m[S],M.n,d[S],c,w)}),x=[],g=0;for(let M=1;M<r.length;M++){let S=r[M];g=Math.max(g,S.depth);let w=S.parent,_=r[w].children[1]===M,A=S.depth-1|S.gate<<5;_&&x.push(A|S.mass<<11);let P=(k,D=A)=>(F,U,N,B,z=B,et=B)=>{e(F.p,U.p,N.p,k+h/ec,[F.code|D,U.code|D,N.code|D],B,z,et),i+=3},R=p[M],T=p[w],E=_?Lo(T,R.clone().sub(T).normalize(),r[w].n,Math.min(d[w],d[M]*1.13),c):b[w],C=P(a?23:20),I=a&&!t&&!_&&w?hx(T,R,m[w],m[M],S.n,.5*(d[w]+d[M]),6.28*l+.21*(S.depth-.5)):void 0;if(I&&Ea(E,I,C),Ea(I??E,b[M],C,E),S.hold&&lx(S,R,d[M],P(23,A+1+(S.gate?32:0))),a)continue;let L=M%2?1:-1;Cd(R,S,L,f,t,P(21)),!t&&(S.children.length===0||f()<.42)&&Cd(R,S,-L,f,!1,P(21)),!S.children.length&&!t&&dx(R,S.n,f,P(22))}let{p:y,n:v}=r[0];return{x:y.x,y:y.y,z:y.z,nx:v.x,ny:v.y,nz:v.z,prop:o,root:a,priority:s,phase:l,depth:g,forks:Uint16Array.from(x),end:i}})}var px=[],mx=[],wh=1/Math.hypot(.45,.85);function gx(n,t){let e=t?mx:px;return e[n]??=Array.from({length:n},(i,r)=>{let o=r+1===n,a=(r+1)/n,s=Math.round(24*a)<<18,l=t?1-.94*Math.max(0,(a-.35)/.65)**1.6:o?0:Math.sin(Math.PI*a)**.74*(n>4&&r%2?.78:1),h=o?0:Math.min(1,.092*(1-a)+1.07*Math.sin(Math.PI*a));return{breadth:l,envelope:h,left:s,right:s+((o&&!t?1:2)<<16)}}),e[n]}function kd(n,t){let e=[0,0,0];function i(o,a,s,l,h,u,f,c=.2,d=3,p=!1){let m=Math.cos(a),b=Math.sin(a),x=u<10,g=u>=10&&u<11&&d===3,y=p?m*.38-b*.23:m*.56-b*.29,v=(E,C)=>{let I=s*E*(x?.39+.61*E:1),L=C*h+(p?.033*s*(m-b)*E*E:0);return[o[0]+I*m-b*L,o[1]+l*E+c*E*(1-E)+L*y*E,o[2]+I*b+m*L]},M=[m*.45*wh,.85*wh,b*.45*wh],S=p?((Math.round(a*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/s))):Math.round(f*32768),w=p?.092:g?.84:x?.8:.12,_=gx(d,x),A=v(0,-w),P=v(0,w),R=p?S+(Math.round(h*w*500)<<5):S,T=R+(2<<16);for(let E=0;E<d;E++){let C=(E+1)/d,{breadth:I,envelope:L,left:k,right:D}=_[E],F=p?L:I,U=v(C,F);if(x){let z=v(E/d,0),et=v(C,0),Q=1/Math.hypot(et[0]-z[0],et[1]-z[1],et[2]-z[2]);for(let ot of[0,1,2])M[ot]=(et[ot]-z[ot])*Q}e[0]=R,e[1]=T;let N=p?S+(Math.round(h*F*500)<<5):S;if(e[2]=N+D,n(A,P,U,u,e,M),!F)break;let B=v(C,-F);e[1]=N+D,e[2]=N+k,n(A,U,B,u,e,M),A=B,P=U,R=N+k,T=N+D}}function r(o,a,s,l,h,u){let f=t?3:4,c=(3<<16)+Math.round(.87*32768),d=(24<<18)+c,p=[c,d,c],m=[d,d,c],b=g=>{let y=s*(1-.68*g);return Array.from({length:f},(v,M)=>{let S=2*Math.PI*M/f;return[o[0]+y*Math.cos(S),o[1]+a*g,o[2]+y*Math.sin(S)]})},x=b(0);for(let g=u>0?0:1;g<=h;g++){let y=b(u+g/h*(1-u));for(let v=0;v<f;v++){let M=(v+1)%f;n(x[v],y[v],x[M],l,p,o),n(y[v],y[M],x[M],l,m,o)}x=y}}return{blade:i,stem:r}}var{sin:As,cos:Ra,min:Ah,max:bx,round:Tr,PI:$r}=Math,Dd=.14;function Fd(n,t,e,i,r,o){let a=(T,E=0,C=0)=>{let I=As(T*127.1+E*311.7+C*74.7+r*53.3)*43758.5453;return I-Math.floor(I)},s=(T,E,C)=>T|(Tr(E*(32/$r))&63)<<2|Tr((C/$r+.5)*31)<<8,l=(T,E,C,I)=>[T[0]+I*Ra(E)*Ra(C),T[1]+I*As(C),T[2]+I*As(E)*Ra(C)],h=(T,E,C)=>[T[0]-C*As(E),T[1],T[2]+C*Ra(E)];function u(T,E,C,I,L,k){let D=s(2,C,I),F=Q=>D|Tr(Q*2e3)<<14,U=8192,[N,B,z,et]=[h(T,C,-L),h(T,C,L),h(E,C,-k),h(E,C,k)];n(N,B,z,11.01,[F(L),F(L)|U,F(k)],t),n(B,et,z,11.01,[F(L)|U,F(k)|U,F(k)],t)}function f(T,E,C,I,L,k){let D=s(3,E,C)|Tr(L*500)<<15|Tr(k*31)<<19,F=l(T,E,C+.12,I*.34),U=l(T,E,C,I),N=h(F,E,-L),B=h(F,E,L);n(T,N,U,11.01,[D,D|8192,D|24576],t),n(T,U,B,11.01,[D,D|24576,D|16384],t)}function c(T,E,C,I,L,k){for(let D=0;D<L;D++){let F=(D-(L-1)/2)*.7+.5*(a(I,D,1)-.5),U=.32*(.72+.5*a(I,D,2)),N=bx(-1.5,C-.25-.7*a(I,D,3));f(T,E+F,N,U,U*.076,.6*k+.4*a(I,D,4))}}let d=Tr(e/.3),p=Array.from({length:d},(T,E)=>.35+As($r*((E+.5)/d)**.8)),m=e/p.reduce((T,E)=>T+E),b=2*$r*a(1),x=.07*a(2),g=.7+.5*a(3),y=Ah(Dd,i*(.0072*e+.01)),v=[];for(let T=0,E=t,C=0;T<=d;T++){let I=$r/2-x-g*C**3;v.push({p:E,t:C,r:y*(1-C**1.8*.95),pitch:I});let L=(p[T]??0)*m;E=l(E,b,I,L),C+=L/e}let M=o?4:6,S=Tr(15*a(4))<<14,w=T=>Array.from({length:M+1},(E,C)=>{let I=2*$r*C/M,{p:L,r:k}=v[T],D=1|(Tr(64*C/M)&63)<<2|T<<8|S|(o?0:Tr(k*(63/Dd))<<18);return[[L[0]+k*Ra(I),L[1],L[2]+k*As(I)],D]}),_=v.findIndex(({r:T})=>T<.014),A=o?2:1;for(let T=0;T<_;T+=A){let E=w(T),C=w(Ah(_,T+A));for(let I=0;I<M;I++){let[L,k,D,F]=[E[I],C[I],C[I+1],E[I+1]];n(L[0],k[0],F[0],11.01,[L[1],k[1],F[1]],t),n(k[0],D[0],F[0],11.01,[k[1],D[1],F[1]],t)}}for(let T=_;T<d;T++){let E=v[T],C=v[T+1];u(E.p,C.p,b,E.pitch,E.r,C.r)}let P=2*$r*a(5),R=.24+.18*a(6);for(let T=1;T<=d;T++){let{p:E,t:C}=v[T];if(C<R)continue;let I=Ah(1,(C-R)/(1-R));for(let L=0;L<(o||T%3===0?1:2);L++){let k=2*T+L+10,D=(.3+.95*(1-I)**.8)*(L?.62:1)*(.75+.5*a(k,1)),F=P+$r*(T%2)+(L?.45:-.45)+.8*(a(k,2)-.5),U=E,N=L?2:3;for(let B=0;B<N;B++){let z=.62-.45*B,et=l(U,F,z,D/N);u(U,et,F,z,.004-.001*B,.003-.001*B);let Q=(B+T)%2?1:-1;c(et,F+.7*Q,z,4*k+B,o?3:2,B/3),U=et,F+=.3*(a(k,B,7)-.5)}c(U,F,-.4,4*k+3,3,1)}}}var xx={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var Ca=Math.PI*2,Th=2.399963,Nd=n=>Array.from({length:n},(t,e)=>{let i=Ca*e/n;return{theta:i,c:Math.cos(i),s:Math.sin(i)}}),yx={3:Nd(3),6:Nd(6)},ln=(n,t,e,i)=>[n[0]+Math.cos(t)*e,n[1]+i,n[2]+Math.sin(t)*e];function Ud(n,t,e,i,r,o,a,s){let l=[0,0,0],h=(M,S)=>1<<23|S<<21|64+Math.round((M[0]-n[0])*288)<<14|35+Math.round((M[1]-n[1])*240)<<7|64+Math.round((M[2]-n[2])*288);function u(M,S,w,_=0,A=_,P=A){l[0]=h(M,_),l[1]=h(S,A),l[2]=h(w,P),s(M,S,w,t,l)}let f=e*(.995+.063*Math.cos(3*r)),c=M=>ln(n,r+.49*Math.sin(M*8.1+r),i*M*M*.31,M*f),d=a?o?6:4:o?12:6,p=a?5:o?15:8,m=[],b=[];for(let M=0;M<=p;M++){let S=M/p,w=c(S),_=i*Math.sin(Math.PI*S)**.51*(.91-.36*S+.055*Math.sin(18*S+r)+.033*Math.sin(32*S-r)),A=[],P=[];for(let R=0;R<d;R++){let T=r+Ca*(R+.36*M+.136*Math.sin(M*4.72+R*1.92))/d,E=.093*Math.cos(1.98*T+8*S)+.062*Math.sin(T*3.34+M*1.13),C=(M+2*R)%3===0,I=(.24*Math.sin(7.1*T+M)+(C?.15:-.04))*f/p,L=M===0||M===p?w:ln(w,T,_*((C?1.07:.9)+E),I);A.push(L),P.push(M===p?1:+(M>0&&(a&&C||E>.13)))}if(M)for(let R=0;R<d;R++){let T=(R+1)%d;if(!a&&M>1&&M<p&&(M+2*R)%3===0){let E=r+Ca*(R+.36*M+.21*Math.sin(1.97*R+M))/d,C=ln(A[R],E,i*(.117+.058*Math.cos(5*E)),f*.015);u(m[R],m[T],C,b[R],b[T],1),u(m[T],A[R],C,b[T],P[R],1),u(A[R],m[R],C,P[R],b[R],1);let I=(.012+.097*i)*(1.08-.2*S);y(C,E,I,M%2?-1:1),o&&R<3&&M%2===0&&y(C,E,I*.78,-1)}else M>1&&u(m[R],m[T],A[R],b[R],b[T],P[R]);M<p&&u(m[T],A[T],A[R],b[T],P[T],P[R])}m=A,b=P}function x(M,S,w){let _=(T,E)=>2*Math.round((T-E)*.5)+E,A=_(64+(M[0]-n[0])*288,w),P=_(35+(M[1]-n[1])*240,S>>1),R=_(64+(M[2]-n[2])*288,S&1);return 7<<21|A<<14|P<<7|R}function g(M,S,w){let _=(.143+.031*Math.sin(2.6*S))*(1-w*.48),A=.13+.32*Math.cos(2.45*S)+.73*w,P=.12*Math.sin(S*6.1),R=S+.3*Math.sin(4*S),T=N=>ln(M,S+(R-S)*N,_*N,_*(A+.48*(1-N))*N),E=T(1),C=T(a?.5:1/3),I=ln(C,S-1.57,.158*_,-_*P),L=ln(C,S+1.57,.158*_,_*P),k=x(M,0,0),D=x(I,1,0),F=x(L,1,1),U=x(E,3,0);if(s(M,I,L,t,[k,D,F]),a)s(I,E,L,t,[D,U,F]);else{let N=T(.6666666666666666),B=ln(N,R-1.57,.131*_,-.34*_*P),z=ln(N,R+1.57,.131*_,.34*_*P),et=x(B,2,0),Q=x(z,2,1);s(I,B,L,t,[D,et,F]),s(L,B,z,t,[F,et,Q]),s(B,E,z,t,[et,U,Q])}}function y(M,S,w,_){let A=S+_*(.64+.52*Math.sin(2.3*S)),P=w*(.84+.31*Math.sin(S*6.13+_)),R=.6*Math.cos(2.9*S),T=ln(M,A,P*.56,P*.6),E=ln(T,A+_*.91,P*.57,P*(.46+R)),C=A+Math.PI/2,I=ln(M,C,.0023,0),L=ln(T,C+_*.54,.00141,37e-5);u(M,I,L,2),u(M,L,T,2),u(T,L,E,2)}let v=a?3:o?22:7;for(let M=0;M<v;M++){let S=r+Th*M+.19*Math.sin(7.1*M+r),w=(M+.3)*.912/v;g(c(w),S,w)}}function Bd(n,t,e,i,r,o,a,s){let l=xx[n],h=l.height+(i-1.42)*l.scatter,u=r()*Ca,f=n==="Low screen of green",c=8;function d(g,y,v,M){let S=g[0]===t,w=M===void 0?.74:.36,_=[],A=[];for(let P=0;P<g.length;P++){let R=P/(g.length-1),T=g[Math.max(0,P-1)],E=g[Math.min(P+1,g.length-1)],C=E[0]-T[0],I=E[1]-T[1],L=E[2]-T[2],k=M===void 0?0:I/Math.hypot(C,L),D=S&&P===1,F=y*(S&&P===2?1.08:1-w*R),U=S&&P<2?16:21,N=Math.round(24*R)<<18|3<<16|U,B=[],z=yx[v].map(({theta:et,c:Q,s:ot},ct)=>{if(M!==void 0){if(P)B.push(A[ct]|N);else{let Et=M+Math.atan2(Q,-ot*k),Vt=16+Math.round(15*ot/Math.sqrt(1+ot*ot*k*k));B.push(N|(Math.round(64*Et/Ca)&63)<<10|Vt<<5)}return ln(g[P],M+Math.PI/2,F*Q,F*ot)}let yt=D?.48:-(Q*C+ot*L)/Math.max(1e-4,I),Mt=16+Math.round(15*yt/Math.sqrt(1+yt*yt));if(B.push(N|Math.round(64*ct/v)<<10|Mt<<5),D){let Et=Math.cos(3*et+u)+.37*Math.sin(et+u);return ln(g[P],et,y*(1.86+.62*Et),-.008*Et)}return ln(g[P],et,F,0)});if(P)for(let et=0;et<v;et++){let Q=(et+1)%v;o(_[et],z[et],_[Q],e,[A[et],B[et],A[Q]]),o(z[et],z[Q],_[Q],e,[B[et],B[Q],A[Q]])}_=z,A=B}}function p(g,y,v,M){let S=l.length*(1.21-.32*v)*(M?.91:v>.83?.83:1)*(1+.08*Math.sin(y*2.46)),w=S*(.57+.08*Math.cos(y*4.1)),_=(.16+.16*v+.18*Math.sin(y*3.21))*w,A=ln(g,y,w,_),P=n==="Sativa"||n==="Tall stand",R=s&&v>=.6?1:s||M?2:P&&v<.67?4:3,T=(f?-.23:-.44)+.48*v+.16*Math.sin(9.5*y),E=.29*Math.sin(2*y),C=.402+1.51*l.width/l.length;d([g,A],.0049,3,y);for(let I=-R;I<=R;I++){let L=Math.abs(I)/R,k=(1-.63*L**1.49)*(1+.034*Math.sin(13*y+I*3.9)),D=S*k,F=I*(C+.051*L+.018*Math.sin(I+y)),U=s||M||L===1?4:I===0?8:6,N=T*Math.cos(F)+E*Math.sin(F)-.11*L,B=l.width*k**.79*(M||v>=.83?.82:1),z=y+F,et=.6+.16*Math.sin(2*z);a(A,z,D,D*N,B,e,1,et*D,U,!0)}}let m=[t];for(let g=0;g<c;g++){let y=g/(c-1),v=l.start+(1-l.start)*y,M=ln(t,u+y*1.5,v*v*.057,v*h);m.push(M)}let b=[t[0],t[1]+.075,t[2]],x=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];d([t,b,x,...m.slice(1)],.016,s?3:6);for(let g=0;g<c;g++)p(m[g+1],u+Th*g,g/c,!1);p(m[c],u+.94,.76,!0),p(m[c-1],u-1.42,.69,!0),Ud(m[c],e,l.flower,l.radius,u,!0,s,o);for(let g=0;g<l.branches;g++){let y=g/l.branches,v=u+1.26+Th*g,M=m[1+Math.floor(y*5)],S=l.reach*(1+.18*Math.sin(v*2.72))*(f?1:1-.4*y),w=l.crown+(1-l.crown)*y+(r()-.5)*.09,_=t[1]+h*w-M[1],A=[M,ln(M,v,S*.49,_*.21),ln(M,v+.07,S*.85,_*.59),ln(M,v+.12,S,_)];d(A,.008,3),!s&&(g%2===0||l.branches<6)&&p(A[1],v-.57,.44,!0),!s&&l.branches===4&&p(A[2],v+2.13,.64,!0),s||p(A[2],v+.49,.66,!0),p(A[3],v-.28,.86,!0);let P=f?.96:.7+.18*y;Ud(A[3],e,l.flower*P,l.radius*P,v,!1,s,o)}}function Od(n,t,e){let i=n.waterfallShape==="Multnomah";if(!i&&n.waterfallShape!=="Latourell")return;let r=-.72,{cos:o,sin:a,PI:s}=Math;function l(c,d,p,m,b,x=0){t(c,d,p,x,b),t(c,p,m,x,b)}function h(c,d,p,m,b){let x=e?3:9,g=(y,v)=>{let M=y/x,S=v%6*s/3+.18*o(b),w=m*(1+.07*a(b+y*5)+.05*a(S*2+b));return[c+w*o(S)+.036*a(b+M*5)+.06*(c-r)*M,-.7+M*(p+.7)+.034*a(S+b),d+w*a(S)+.052*a(M*7+b)]};for(let y=0;y<6;y++){for(let v=0;v<x;v++)l(g(v,y),g(v+1,y),g(v+1,y+1),g(v,y+1),.84+.16*o(b+v*.8));t(g(x,y+1),g(x,y),[c+.06*(c-r),p,d],0,1.12)}}for(let c=-18;c<=18;c++){let d=c*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=a(c*52.8),b=6.1+.18*m+p*(1.16+.98*o(c*.93)),x=-3+.23*a(d*3.7);if(h(r+d,i&&p<.1?Math.min(x,-3.34):x,b,.21,c*11.4),!i){let g=.44+.23*m+p*(2.53+1.59*o(d*2.17));h(r+d,-2.58+.13*m,g,.22,c*3.47)}}if(!i)return;for(let c=-10;c<=10;c++){let d=c*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*o(c*2));for(let b=0;b<3;b++)h(r+d,-2.67+b*.48+p*.24,m,.36,c*7+b);p>.45&&h(r+d,-.78,m+.13,.45,c)}function u(c,d,p,m,b,x,g=0){let y=[r+c,p,b],v=[r+d,p+g,b],M=[r+d,m+g,b],S=[r+c,m,b],w=([_,A])=>[_,A,b-x];l(y,v,M,S,1.46,6),l(w(S),w(M),w(v),w(y),1.33,6);for(let[_,A]of[[y,S],[S,M],[M,v],[v,y]])l(_,A,w(A),w(_),1.33,6)}let f=c=>2.24-.26*c*c;for(let c=-20;c<20;c++){let d=c/10;u(d,d+.1,f(d),f(d)+.14,-.46,.38,f(d+.1)-f(d))}u(-2.92,2.92,2.38,2.48,-.44,.42);for(let c of[-.44,-.81]){u(-2.92,2.92,2.67,2.71,c,.05);for(let d=-13;d<=13;d++){let p=d*.216;u(p-.019,p+.019,2.48,2.68,c,.05),d%2===0&&Math.abs(d)<10&&u(p-.036,p+.036,f(p)+.09,2.39,c-.03,.06)}}}var ka=(n,t,e,i,r,o,a=!1)=>({group:n,glass:t,chrome:e,paper:i,bar:r,ink:o,stripes:a}),Ia=ka.bind(null,"Early desktops"),nn=ka.bind(null,"Windows"),Qr=ka.bind(null,"Macintosh"),Ts=(n,t,e,i,r)=>ka("Workstations",n,t,e,i,r),yi="#000",Ie="#fff",hc="#000080",La=192/255*100,Ps=[220,240,0,0,100,100,0,0],zd=[210,215,0,0,100,100,0,0],Vd="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",Mx="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",Hd="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",Gd={"Amiga Workbench":Ia([210,33,100,0,100,100,0,0],"workbench",33,Ie,"#0055aa",!0),"Atari ST":Ia([150,140,0,0,100,100,0,0],"gem",100,Ie,yi,!0),"GEOS 64":Ia([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",yi,!0),"PC/GEOS":Ia([185,187,7,0,100,100,0,0],"motif",78,"#00676b",Ie,!0),"Windows 1.0":nn([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",Ie),"Windows 2.0":nn([227,240,0,0,100,100,0,0],"win2",100,yi,Ie),"Windows 3.0":nn(Ps,"win3",76,"#000080",Ie),"Windows 3.1":nn(Ps,"win3",La,hc,Ie),"Windows 3.11":nn(Ps,"win3",La,hc,Ie),"Windows 3.11 Rainy Day":nn([204,215,24,0,100,100,0,0],"win3",75,"#40566d",Ie),"Windows 3.11 Hot Dog":nn([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":nn([180,189,31,0,100,100,0,0],"win3",76,"#005b61",Ie),"Windows NT 3.51":nn([182,186,11,0,100,100,0,0],"win3",76,"#004f58",Ie),"Windows 95":nn(Ps,"classic",La,hc,Ie),"Windows NT 4.0":nn(Ps,"classic",La,hc,Ie),"Windows 98":nn(Ps,"classic",La,"linear-gradient(90deg,#000080,#1084d0)",Ie),"Windows 2000":nn([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",Ie),"Windows Me":nn([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",Ie),"Windows XP":nn([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",Ie),"Windows XP Olive":nn([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",Ie),"Windows Vista":nn([194,209,36,42,91,81,16,8],"aero",90,Hd+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":nn([210,207,45,45,95,84,14,7],"aero",92,Hd+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":nn([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",yi),"Windows 10":nn([213,207,0,0,25,100,0,0],"fluent",97,Ie,yi),"Windows 11":nn([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",Ie),"Mac System 1":Qr(zd,"system",100,Ie,yi,!0),"Mac System 6":Qr(zd,"system",100,Ie,yi,!0),"Mac System 7":Qr([226,226,3,0,100,100,0,0],"system",92,"#ddd",yi,!0),"Mac OS 8":Qr([235,240,0,0,100,100,0,0],"platinum",87,Vd,yi,!0),"Mac OS 9 Platinum":Qr([234,238,0,0,100,100,0,0],"platinum",87,Vd,yi,!0),"Mac OS X Aqua":Qr([215,213,12,12,95,98,5,10],"aqua",96,Mx,"#121516",!0),"Mac OS X Brushed":Qr([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":Qr([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",Ie),"DOS ASCII":Ia([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:Ts([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",Ie),"Solaris OpenWindows":Ts([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",yi),"Sun NeWS":Ts([211,210,0,0,100,100,0,0],"news",96,Ie,yi),"OSF/Motif":Ts([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",Ie),NeXTSTEP:Ts([210,210,0,0,100,100,0,0],"nextstep",67,yi,Ie),"SGI IRIX":Ts([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":ka("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",Ie)},vx=Object.keys(Gd);var Wd=Object.fromEntries(vx.map(n=>[n,Gd[n].glass]));var Ph=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],h9=Xt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var qd=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],d9=Xt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var x9=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...qd];var y9=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Ph],M9=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Ph,"Retro","Medieval","Film"],uc=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon","Lake cliff"];var Sx=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],v9=["Stick",...Sx];var _x={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...Wd},S9=Object.keys(_x);var Xd=27,wx=(n,t)=>n.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function Yd(n){let t=uc.indexOf(n.region),e=wr(n),i=ph(n),r=Math.round(n.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(a,s){let l=wx(n,s),h=Math.sin(a)*l,u=Math.cos(a)*l+(n.basin-24)*.5;if(e&&Math.abs(h-wt)<e.width+1.2&&u>e.start-1.2&&u<e.end+1.2)return[h,-n.depth-.02,u];let f=Math.sin(.43*h+.19*u+r)+Math.cos(.52*u-.17*h)+Math.sin(.25*h+Math.cos(.78*u)),c=.24*Math.sin(2.56*h+.92*u)*Math.cos(u*2.45),d=.62*Math.sin(.16*h+Math.cos(.11*u)+r)+.36*Math.cos(.26*u+.2*h-r),p=Math.max(0,s-5)*(n.cityTowers>0?Math.max(0,1-n.cityLift/9):1),m=Math.min(1.2,(s-2.35)*.88)+f*.31+c,b=Math.abs(Math.sin(h*.54+u*.18+.69*f)),x=p*(.54+d*.35+.073*b),g=Math.sin(4.3*x+.49*f)*.14,y=p*(.29+d*.19)+.38*Math.sin(.59*h+.26*u+d),v=p*(.58+.21*d)+.43*f,M=2.6*Math.floor(v/2.6)+.24*(v%2.6),S=t===13?M+b*.22:t===11?y:x+g+(b-.5)*.83,w=s===0?-n.depth-.02:m+S*Math.min(1,p*.33);if(i&&s>4){let _=Math.max(0,-Math.cos(a)),A=Math.min(1,Math.max(0,(s-8-4*_)/5)),P=Math.min(w,1+.4*f+p*.55*_);return[h,P+(-1.6-P)*A*A*(3-2*A),u]}return[h,w,u]}}var Eh=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],jd=.035;function Zd(n,t,e,i,r,o,a,s,l,h,u){let{floor:f,hypot:c,max:d,min:p,sin:m,cos:b}=Math,x=[],g=[],y=(U,N,B)=>{let z=m(U*127.1+N*311.7+B*74.7+s*53.3)*43758.5453;return z-f(z)},v=t-r,M=t+1.02*r*b(a),S=h(e),w=i*S,_=Math.tan(a)*S,A=1/c(1,_),P=_*A,R=.4+.12*y(0,0,1),T=Math.PI*y(0,0,2),E=w*(y(0,0,3)-.5),C=o*(y(0,0,4)-.5),I=.15+.6*y(0,0,5);function L(U,N,B){let z=1.04-.07*(B-v)/(M-v),et=e+N*z,ot=[(n*S+U*z*A+_*(B-t))/h(et),B-U*z*P,et];return x.push(ot),ot}function k(U,N){let B=R*(U+N/2+.52*(y(U,N,6)-.5)),z=R*(N*.866+.52*(y(U,N,7)-.5));return[B*b(T)-z*m(T),B*m(T)+z*b(T)]}let D=new Map,F=Math.ceil(1.6*(w+o)/R);for(let U=-F;U<=F;U++)for(let N=-F;N<=F;N++){let[B,z]=k(U,N),et=d(Math.abs(B)/w,Math.abs(z)/o);if(et>1)continue;let Q=M-I*c(B-E,z-C)-.7*y(U,N,8)**2;et>.6&&y(U,N,9)<.3&&(Q-=M*(.05+.4*y(U,N,10)**2));let ot=y(U,N,11)<.2?1.2:.25;D.set(`${U},${N}`,{u:B,w:z,top:Q,tu:ot*(y(U,N,12)-.5),tw:ot*(y(U,N,13)-.5),tone:l*(.86+.28*y(U,N,14))})}for(let[U,N]of D){let[B=0,z=0]=U.split(",").map(Number),{u:et,w:Q,top:ot,tone:ct}=N,yt=Eh.map(([W,Y])=>D.get(`${B+W},${z+Y}`)),Mt=Eh.map(([W,Y],it)=>{let[nt,lt]=Eh[(it+1)%6],xt=k(B+W,z+Y),gt=k(B+nt,z+lt);return[(et+xt[0]+gt[0])/3,(Q+xt[1]+gt[1])/3]}),Et=(W,Y)=>{let[it,nt]=Mt[Y];return W?W.top+W.tu*(it-W.u)+W.tw*(nt-W.w):v},Vt=yt.map((W,Y)=>[Y,(Y+5)%6].some(it=>Et(N,it)>Et(W,it)-jd)),he=(W,Y,it)=>{let[nt,lt]=Mt[W];return L(nt+(et-nt)*it,lt+(Q-lt)*it,Y)},se=u?0:jd,O=Mt.map((W,Y)=>he(Y,Et(N,Y),Vt[Y]&&Vt[(Y+1)%6]?2.4*se/R:0)),G=L(et,Q,ot),Z=[],rt=1+1.6*y(B,z,15);for(let W=ot-rt*(.4+y(B,z,16)),Y=17;!u&&W>0;Y++)Z.unshift(W),W-=rt*(.6+.8*y(B,z,Y));for(let W=0;W<6;W++){let Y=(W+5)%6,it=ct*(Vt[W]?1.1:.7);if(g.push([G,O[W],O[Y],[ct*1.05,it,it]]),!Vt[W])continue;let nt=yt[W],lt=J=>p(Et(nt,J),Et(N,J)-se)-.15,xt=d(lt(W),lt(Y)),gt=(J,at)=>{let st=(ft,H,X)=>{let j=Et(yt[at],J)>ft,K=nt&&ft<Et(nt,J)+.1?.6:1;return{p:he(J,ft,j?0:H),tone:ct*(j?.5:1.08)*K*X}};return[st(lt(J),0,1),...Z.filter(ft=>ft>xt+.08).flatMap(ft=>[st(ft-.07,0,1),st(ft,.07,.45),st(ft+.03,0,1)]),st(Et(N,J)-se,0,1),...u?[]:[{p:O[J],tone:ct*1.2}]]},V=gt(Y,Y),$=gt(W,(W+1)%6);for(let J=1;J<V.length;J++){let at=V[J-1],st=V[J],ft=$[J],H=$[J-1];g.push([at.p,st.p,ft.p,[at.tone,st.tone,ft.tone]],[at.p,ft.p,H.p,[at.tone,ft.tone,H.tone]])}}}return{points:x,faces:g}}var{sin:ti,cos:Mi,PI:Jd}=Math;function Kd(n,t,e){let i=n.region==="Cavern",r=n.shelter==="Deep cave"||i&&n.shelter==="Landscape",o=r||n.shelter==="Rock shelter";if(!i&&!o)return;function a(c,d,p,m){let b=Array.from({length:c+1},(x,g)=>p(g/c,0));for(let x=1;x<=d;x++){let g=b.map((y,v)=>p(v/c,x/d));for(let y=0;y<c;y++)t(b[y],g[y],b[y+1],6,m),t(b[y+1],g[y],g[y+1],6,m);b=g}}if(i){let c=e?54:104,d=e?42:82,p=(m,b,x)=>{let g=Jd*m,y=-4.4+b*14.1+ti(g*5.4)*.51+Mi(g*13+b*8)*.11,v=.42*Mi(9*g+.21*y)+.19*ti(g*24+y*.77)+.09*Mi(41*g-1.8*y),M=.43*ti(y*1.47+4*g)+.18*Mi(y*2.62-11*g)+.09*ti(y*4.3+29*g),S=v+M,w=6.74+.45*ti(b*7)+S*.61+x*2.5,_=9.25*n.caveHeight+1.24+.49*Mi(8*b)+S+.23*ti(13*b+6*g)+x*2.5;return[-.52+Mi(g)*w+.21*ti(y),-1.55+ti(g)*_,y]};a(c,d,(m,b)=>p(m,b,0),.77),a(c,d,(m,b)=>p(1-m,b,1),.86),a(c,5,(m,b)=>p(1-m,0,b),.7),a(c,5,(m,b)=>p(m,1,b),.79)}if(!o)return;let{x:s,y:l,z:h}=_n,u=(c,d)=>{let p=2*d-1,m=Jd*(c-.5),b=Math.sqrt(Math.max(0,1-p*p)),g=(r?2.36:2.03)*b*(1+.036*Mi(18*d)+.033*ti(34*d)),y=s-2.94+.14*Mi(9*d),v=.09*ti(21*d+4*m)+.065*Mi(47*d-9*m)+.034*ti(67*d+3*m),M=1.59+g+v,S=3.77+.35*(n.caveHeight-1)+.18*Mi(7*d)+v,w=ti(m)*(.65+.08*Mi(d*33))-.63*Math.min(0,ti(m))**2*(1-b),_=1-Mi(m);return[y+Mi(m)*M,l+S+w+_*(ti(m)>0?2.65:-1.75),h-.45+p*(r?2.26:1.96)]},f=e?22:44;a(f,e?30:64,(c,d)=>u(1-c,d),.74);for(let c of[0,1]){let d=[s-2.94,l+3.28,h-.45+(2*c-1)*(r?2.26:1.96)];for(let p=0;p<f;p++)t(d,u((p+c)/f,c),u((p+1-c)/f,c),6,.73)}}function nr(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}var Da=.132,Fa=.06,to=Math.cos(.31),eo=Math.sin(.31),$d=5;function Na(n){let t=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;n[0]/=t,n[1]/=t,n[2]/=t}function Rh(n){let t=new Float32Array(1600),e=new Float32Array(1600);for(let r=0;r<1600;r++){let o=r/50-8,a=o/1.9+.3*Math.sin(1.7*o+n%7),s=Math.floor(a),l=a-s;t[r]=(.45+.75*nr(s,21,n))*(l<.9?(l/.9)**1.5:(1-l)*10)-.3,e[r]=.45+(s&1)*.85+.35*nr(s,22,n)}let i=r=>Math.max(0,Math.min(1599,Math.floor((r+8)*50)));return{out:r=>t[i(r)],pale:r=>e[i(r)]}}function Qd(n,t,e,i,r,o,a,s,l,h,u,f,c=m=>m,d=()=>0,p=e[1]){let m=(H,X,j)=>{let K=(H*to-j*eo)*r,dt=(H*eo+j*to)*r;return[K,X*r+Da*K+Fa*dt,dt]},b=(H,X,j)=>{let K=(H*to-j*eo)*r,dt=(H*eo+j*to)*r;return t(K,X*r+Da*K+Fa*dt,dt)},x=([H,X,j])=>[(H*to+j*eo)/r,(X-Da*H-Fa*j)/r,(j*to-H*eo)/r],g=[1/0,1/0,1/0],y=[-1/0,-1/0,-1/0];for(let H=0;H<8;H++){let X=x([H&1?i[0]:e[0],H&2?i[1]:e[1],H&4?i[2]:e[2]]);for(let j=0;j<3;j++)g[j]=Math.min(g[j],X[j]),y[j]=Math.max(y[j],X[j])}let[v,M,S]=g.map(H=>2*Math.floor(H/2)),w=Math.ceil((y[0]-v)/o)+1,_=Math.ceil((y[1]-M)/o)+1,A=Math.ceil((y[2]-S)/o)+1,P=H=>2*Math.max(1,Math.round(H/r/2)),R=[],T=-P(8);for(let H=T,X=0;H<M+_*o;X++){let j=X%2&&nr(X,11,a)>.3?.19+.11*nr(X,13,a):0,K=P(X%2?.3:.3+.8*nr(X,12,a)),dt={seam:j,tone:(X%2?.84:.9)+.16*nr(X,16,a)};for(let ht=0;ht<K;ht++)R.push(dt);H+=K}let E=[s,.45*s,s],C=[v,M,S].map((H,X)=>Math.floor(H*r/E[X])-1),[I,L,k]=[w,_,A].map((H,X)=>Math.ceil(H*o*r/E[X])+4),D=new Float32Array(I*L*k*7),F=.2,U=(H,X,j)=>b(H/r,X/r,j/r),N=(H,X,j)=>{let K=[U(H+F,X,j)-U(H-F,X,j),U(H,X+F,j)-U(H,X-F,j),U(H,X,j+F)-U(H,X,j-F)];return Na(K),K};for(let H=0,X=0;H<k;H++)for(let j=0;j<L;j++)for(let K=0;K<I;K++,X+=7){let dt=Nt=>nr(K+C[0]+Nt,j+C[1],H+C[2]+a),ht=(K+C[0]+.15+.7*dt(0))*E[0],mt=(j+C[1]+.15+.7*dt(311))*E[1],St=(H+C[2]+.15+.7*dt(733))*E[2],At=U(ht,mt,St);if(At>-.19*s||At<-1.2*s){D[X]=1/0;continue}let Tt=N(ht,mt,St),_t=At*Tt[0],Ot=At*Tt[1],Yt=At*Tt[2],Dt=N(ht-_t,mt-Ot,St-Yt);Dt[0]+=.8*(dt(1511)-.5),Dt[1]+=.8*(dt(1789)-.5),Dt[2]+=.8*(dt(1999)-.5),Na(Dt),D.set([ht,mt,St,Dt[0]*_t+Dt[1]*Ot+Dt[2]*Yt+.38*dt(1201)**3+.04,...Dt],X)}let B=.42,z=new Int32Array(w*_*A);function et(H,X,j,K){let dt=v+(H+.5)*o,ht=M+(X+.5)*o,mt=S+(j+.5)*o,St=b(dt,ht,mt);if(St<-B||St>h)return St;let At=dt*r,Tt=ht*r,_t=mt*r,Ot=Math.floor(At/E[0])-C[0],Yt=Math.floor(Tt/E[1])-C[1],Dt=Math.floor(_t/E[2])-C[2],Nt=1/0,Bt=-1;for(let Se=Dt-1;Se<=Dt+1;Se++)for(let Fe=Yt-1;Fe<=Yt+1;Fe++)for(let xn=Ot-1;xn<=Ot+1;xn++){let Hn=7*(xn+I*(Fe+L*Se)),Gn=At-D[Hn],jn=Tt-D[Hn+1],pe=_t-D[Hn+2],qe=Gn*Gn+$d*jn*jn+pe*pe;qe<Nt&&(Nt=qe,Bt=Hn)}if(Bt<0)return St;let Ft=At*to-_t*eo,fe=d(Ft,Tt+Da*Ft+Fa*(At*eo+_t*to)),Ae=D[Bt+3]+D[Bt+4]*(At-D[Bt])+D[Bt+5]*(Tt-D[Bt+1])+D[Bt+6]*(_t-D[Bt+2])+R[Math.floor(ht)-T].seam*(1-fe),Ee=(l+(B-l)*Math.max(0,D[Bt+6])**4)*(1-.5*fe);return Ae<St-h||Ae>St+Ee?Ae<St?St-h:St+Ee:(z[K]=Bt+1,Ae)}let Q=new Float32Array(w*_*A),ot=Math.max(2,Math.round(.6/r/o)),ct=.5+.87*ot*o*r,yt=Math.ceil(w/ot),Mt=Math.ceil(_/ot),Et=Math.ceil(A/ot),Vt=new Float32Array(yt*Mt*Et),he=H=>Math.abs(Vt[H]+.25)>ct;for(let H=0,X=0;H<Et;H++)for(let j=0;j<Mt;j++)for(let K=0;K<yt;K++,X++)Vt[X]=b(v+(K+.5)*ot*o,M+(j+.5)*ot*o,S+(H+.5)*ot*o);let se=[];for(let H=0,X=0;H<Et;H++)for(let j=0;j<Mt;j++)for(let K=0;K<yt;K++,X++){let dt=Vt[X],ht=(Ot,Yt)=>Ot&&Vt[Yt]<0!=dt<0&&he(Yt),mt=he(X)&&!ht(K>0,X-1)&&!ht(K<yt-1,X+1)&&!ht(j>0,X-yt)&&!ht(j<Mt-1,X+yt)&&!ht(H>0,X-yt*Mt)&&!ht(H<Et-1,X+yt*Mt),St=K*ot,At=j*ot,Tt=H*ot,_t=Math.min(w,St+ot);mt||se.push([St,At,Tt]);for(let Ot=Tt;Ot<Math.min(A,Tt+ot);Ot++)for(let Yt=At;Yt<Math.min(_,At+ot);Yt++){let Dt=w*(Yt+_*Ot);if(mt)Q.fill(dt,Dt+St,Dt+_t);else for(let Nt=St;Nt<_t;Nt++)Q[Dt+Nt]=et(Nt,Yt,Ot,Dt+Nt)}}let O=new Int32Array(Q.length),G=[1,w,w*_],Z=o*r,rt=[0,1,w,w+1,w*_,w*_+1,w*_+w,w*_+w+1],W=[],Y=[],it=new Float64Array(48),nt=(H,X,j,K)=>{let dt=R[Math.floor(M+(j+.5)*o)-T]!==R[Math.floor(M+(j+1.5)*o)-T],ht=(v+(X+.5)*o)*r,mt=(M+(j+.5)*o)*r,St=(S+(K+.5)*o)*r,At=0,Tt=0,_t=0,Ot=0,Yt=0;for(let Bt=0;Bt<8;Bt++)for(let Ft=0;Ft<3;Ft++){let fe=Bt|1<<Ft;if(fe===Bt)continue;let Ae=Q[H+rt[Bt]],Ee=Q[H+rt[fe]];if(Ae<0==Ee<0)continue;let Se=[(Bt&1)*Z,(Bt>>1&1)*Z,(Bt>>2)*Z],Fe=Ee<0,xn=z[H+rt[Fe?fe:Bt]]-1,Hn=z[H+rt[Fe?Bt:fe]]-1,Gn=Fe?Ee:Ae,jn=Fe?Ae:Ee,pe=Fe?-Z:Z,qe=Gn/(Gn-jn);if(xn>=0&&Hn>=0){let an=1,Qe=[0,0,0];if(xn!==Hn){let Ge=0;for(let yn=0;yn<3;yn++){let po=yn===1?$d:1,Re=D[xn+yn],Jn=D[Hn+yn];Qe[yn]=po*(Jn-Re),Ge+=po*(Jn-Re)*((yn?yn===1?mt:St:ht)+Se[yn]+(yn===Ft&&Fe?Z:0)-(Re+Jn)/2)}an=Math.max(0,Math.min(1,-Ge/(Qe[Ft]*pe||1))),Na(Qe)}else dt&&Ft===1&&(an=.5,Qe[1]=1);let Zn=-Gn/(D[xn+4+Ft]*pe),lr=1+jn/(D[Hn+4+Ft]*-pe),Oi=xn;if(Zn>=0&&Zn<=an?qe=Zn:lr>an&&lr<=1?(qe=lr,Oi=Hn):(qe=an,Oi=-1),Oi>=0)for(let Ge=0;Ge<3;Ge++)Qe[Ge]=D[Oi+4+Ge];Se[Ft]+=(Fe?1-qe:qe)*Z;for(let Ge=0;Ge<3;Ge++)it[4*Yt+Ge]=Qe[Ge];it[4*Yt+++3]=Qe[0]*Se[0]+Qe[1]*Se[1]+Qe[2]*Se[2]}else Se[Ft]+=(Fe?1-qe:qe)*Z;Tt+=Se[0],_t+=Se[1],Ot+=Se[2],At++}Tt/=At,_t/=At,Ot/=At;for(let Bt=0;Bt<6;Bt++)for(let Ft=0;Ft<4*Yt;Ft+=4){let fe=it[Ft+3]-it[Ft]*Tt-it[Ft+1]*_t-it[Ft+2]*Ot;Tt+=fe*it[Ft],_t+=fe*it[Ft+1],Ot+=fe*it[Ft+2]}let Dt=(Bt,Ft)=>(Ft+Math.max(0,Math.min(Z,Bt)))/r;O[H]=Y.length/3+1,W.push(X&&j&&K?H:-1);let Nt=m(Dt(Tt,ht),Dt(_t,mt),Dt(Ot,St));Y.push(Nt[0],Nt[1],Nt[2])},lt=H=>{let X=Q[H]<0;for(let j=1;j<8;j++)if(Q[H+rt[j]]<0!==X)return!0;return!1};for(let[H,X,j]of se)for(let K=Math.max(0,j-1);K<Math.min(A-1,j+ot);K++)for(let dt=Math.max(0,X-1);dt<Math.min(_-1,X+ot);dt++)for(let ht=Math.max(0,H-1);ht<Math.min(w-1,H+ot);ht++){let mt=ht+w*(dt+_*K);O[mt]||(lt(mt)?nt(mt,ht,dt,K):O[mt]=-1)}let xt=new Float64Array(Y.length),gt=[],V=[];for(let H of W){if(H<0)continue;let X=Q[H]<0;for(let j=0;j<3;j++){if(X===Q[H+G[j]]<0)continue;let K=G[(j+1)%3],dt=G[(j+2)%3],ht=O[H]-1,mt=O[H-(X?K:dt)]-1,St=O[H-K-dt]-1,At=O[H-(X?dt:K)]-1;if(mt<0||St<0||At<0)continue;let Tt=3*ht,_t=3*mt,Ot=3*St,Yt=3*At,Dt=Y[Ot]-Y[Tt],Nt=Y[Ot+1]-Y[Tt+1],Bt=Y[Ot+2]-Y[Tt+2],Ft=Y[Yt]-Y[_t],fe=Y[Yt+1]-Y[_t+1],Ae=Y[Yt+2]-Y[_t+2],Ee=[Nt*Ae-Bt*fe,Bt*Ft-Dt*Ae,Dt*fe-Nt*Ft];for(let Se of[Tt,_t,Ot,Yt])for(let Fe=0;Fe<3;Fe++)xt[Se+Fe]+=Ee[Fe];Na(Ee),gt.push(ht,mt,St,At),V.push(Ee[0],Ee[1],Ee[2])}}let $=Int32Array.from({length:Y.length/3},(H,X)=>X),J=new Int32Array($.length),at=H=>{for(;$[H]!==H;)H=$[H]=$[$[H]];return H};for(let H=0;H<gt.length;H++)$[at(gt[H])]=at(gt[H-H%4]);for(let H=0;H<gt.length;H+=4)J[at(gt[H])]++;let{pale:st}=Rh(a),ft=[];for(let H=0;H<Y.length;H+=3){let X=[Y[H],Y[H+1],Y[H+2]],j=X[1]<e[1],K=c(j?[X[0],p,X[2]]:X);if(!K){ft.push(void 0);continue}let dt=[xt[H],xt[H+1],xt[H+2]];Na(dt);let ht=Tt=>Math.max(0,Math.min(1,t(X[0]+Tt*dt[0],X[1]+Tt*dt[1],X[2]+Tt*dt[2])/(.85*Tt))),mt=(X[1]-Da*X[0]-Fa*X[2])/r,St=R[Math.min(R.length-1,Math.floor(mt-.5*dt[1])-T)],At=st(mt*r-.1*dt[1])*(1+u*dt[1])*St.tone*(.2+.32*ht(.4)+.58*ht(1.2));ft.push({at:K,n:dt,shade:f+(1-f)*Math.max(.12,Math.min(2.6,At)),low:j})}for(let H=0;H<gt.length;H+=4){let X=ft[gt[H]],j=ft[gt[H+1]],K=ft[gt[H+2]],dt=ft[gt[H+3]];if(!X||!j||!K||!dt||X.low&&j.low&&K.low&&dt.low||J[at(gt[H])]<100)continue;let ht=H/4*3,mt=[V[ht],V[ht+1],V[ht+2]],St=_t=>_t[0]*mt[0]+_t[1]*mt[1]+_t[2]*mt[2]>.95?_t:mt,At=St(X.n),Tt=St(K.n);n(X.at,j.at,K.at,6,[X.shade,j.shade,K.shade],At,St(j.n),Tt),n(X.at,K.at,dt.at,6,[X.shade,K.shade,dt.shade],At,Tt,St(dt.n))}}function t1(n,t,e,i,r,o){for(let E of[-1,1])t.push({x:-.78+7*E,y:1,rx:2,ry:2,tilt:0});let a=.3,s=-12,l=-1.5,h=76,u=50,f=E=>Float32Array.from({length:h*u},(C,I)=>E(s+I%h*a,l+Math.floor(I/h)*a)),c=E=>(C,I)=>{let L=Math.max(0,Math.min(h-1.01,(C-s)/a)),k=Math.max(0,Math.min(u-1.01,(I-l)/a)),D=Math.floor(L),F=Math.floor(k),U=L-D,N=k-F,B=D+h*F;return(E[B]*(1-U)+E[B+1]*U)*(1-N)+(E[B+h]*(1-U)+E[B+h+1]*U)*N},d=c(f((E,C)=>{let I=1/0;for(let L of t){let k=E-L.x,D=C-L.y,F=(k-L.tilt*D)/L.rx,U=(D+L.tilt*k)/L.ry,N=(Math.sqrt(Math.sqrt(F*F*F*F+U*U*U*U))-1)*Math.min(L.rx,L.ry);I=Math.min(I,N)}return I})),p=f((E,C)=>{let I=(E+.78)/6.8,L=Math.max(0,C-1.35)/8,k=Math.hypot(I,L),D=(k<1?-.25:.25)/(Math.hypot(I/6.8,L/8)||1),F=Math.abs(k-1)*7.3-1.4;for(let U=0;U<14;U++)F=Math.min(F,d(E+U*D*I/6.8,C+U*D*L/8));return F}),m=E=>{let C=[];return E.forEach((I,L)=>{let k=L%h,D=Math.floor(L/h),F=k+1<h?E[L+1]:I,U=D+1<u?E[L+h]:I;I<0!=F<0&&C.push(k+I/(I-F),D),I<0!=U<0&&C.push(k,D+I/(I-U))}),E.map((I,L)=>{let k=1/0;for(let D=0;D<C.length;D+=2)k=Math.min(k,(C[D]-L%h)**2+(C[D+1]-Math.floor(L/h))**2);return Math.sign(I)*a*Math.sqrt(k)})},b=.8,x=m(m(p).map(E=>E-b)),g=c(m(x.map(E=>E+2*b)).map(E=>E-b)),y=E=>Jr(n.opening,n.bankStart,E),v=Math.round(n.terrainSeed)*7919+5,M=Rh(v),S=new Float32Array(28).fill(3),w=y(2);for(let E=0;E<o.length;E+=24){if(Math.abs(o[E+2]-2)>.8||Math.abs(o[E])>12)continue;let C=Math.round(o[E])+13;for(let I=C-1;I<=C+1;I++)S[I]=Math.max(S[I],Math.min(4.6,o[E+1]+1))}let _=(E,C)=>{if(C>9)return-1;let I=Math.max(0,Math.min(26.9,E/w+13)),L=Math.floor(I);return S[L]+(S[L+1]-S[L])*(I-L)+.132*(E-(E<0?-6.5:6.5))-C},A=(E,C)=>Math.max(0,Math.min(1,4*_(E,C))),P=(E,C,I)=>{let L=E/y(I),k=(L+.78)/6.8,D=Math.max(0,C-1.35)/8,F=Math.sqrt(k*k+D*D),U=C-.132*E-.06*I,N=Math.floor(U/.8),B=nr(N,31,v),z=Math.max(0,Math.ceil((I+.5+1.2*B)/1.2))*(.55+.35*nr(N,32,v)),et=g(L,Math.max(1.3,C))+.05+(F<1?z*Math.min(1,5-5*F,Math.max(0,C-2)/2.5):0),Q=F<1?1:Math.max(0,Math.min(1,-et/2)),ot=_(E,C),ct=Math.max(0,Math.min(1,4*ot)),yt=M.out(U)*(1-ct)+.5*ct,Mt=I-1-(.45+yt+.15*Math.max(0,ot))*Q,Et=-2.35-I,Vt=Math.max(Mt,Et),he=Math.max(0,et+.5),se=Math.max(0,Vt+.5);return Math.sqrt(he*he+se*se)-.5+Math.min(0,Math.max(et,Vt)+.5)},R=(E,C)=>Math.min(C,1.15+3*Math.max(0,E[1]-3)),T=Math.max(1,y(2.6));Qd((E,C,I,L,k,...D)=>{e(E,C,I,L,[R(E,k[0]),R(C,k[1]),R(I,k[2])],...D)},P,[-11*T,-.5,-3],[9.4*T,12.6,2.8],r?.3:.22,i?2:1,v,1.5,.1,0,.75,.25,([E,C,I])=>[E/y(I),C,I],A,-n.depth-.6)}var e1=101325,Ax=Xt({gasPressure:[e1,"Air pressure",.01,e1,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),O9={"Sea level":Ax.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var Tx=2501e3,Px=333500;var z9=Tx/Px;var n1=49,Rx=168,Cx=4,Ix=4*Cx,Lx=Ix+84;var kx=Lx+8*n1*Rx;var Dx=4*n1,X9=kx+4*Dx,Fx=9.81;var Y9={slow:1,x:0,z:0,half:1,speed:Math.sqrt(2*6.4*Fx)};var Es=6.4;var iE=Xt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var zn=1,ce=2,Jt=3,Ch=4,Ih=5,Ua=6,i1=7,r1=8,Ri=9,Lh=10,Ba=11,kh=12,Xi=13,Nx=14,Ux=15,Bx=16,Ox=17,o1={core:-.5,pane:-.42,wall:.03,ring:.09},a1=$0(!1)[2].top+.22;function s1(n,t){return{x:Eo+n*10.62,post:Eo+n*9.17,z:-9.23-t*.91,high:10.75+.08*t,low:a1+1.16}}function Dh(n,t){let e=-n.depth-.4,i=Es-(n.riverEnabled?.15:.01),r=Eo,[o,a,s]=$0(n.riverEnabled);function l(S,w,_,A,P,R=6){t(S,w,_,R,P),t(S,_,A,R,P)}function h(S,w,_,A,P,R,T,E=A,C=T){let I=[S-w,P,E],L=[S+w,P,E],k=[S+w,P,_],D=[S-w,P,_],F=[S-w,R,A],U=[S+w,R,A],N=[S+w,R,_],B=[S-w,R,_],z=P===e?4:6;l(I,L,U,F,T,z),l(L,k,N,U,T,z),l(k,D,B,N,T,z),l(D,I,F,B,T,z),l(F,U,N,B,C,z),P!==e&&l(I,D,k,L,T)}function u(S,w,_,A,P){for(let R of[.18,.44])h(S,w,_-.02,_+.02,A+R,A+R+.04,Jt);for(let R=0;R<=P;R++)h(S-w+2*w*R/P,.023,_-.025,_+.025,A,A+.48,Jt)}function f(S,w,_,A,P=12,R="y"){function T(E,[C,I]){let L=2*E*Math.PI/P,k=I*Math.cos(L),D=I*Math.sin(L);return R==="y"?[S+k,w+C,_+D]:[S+C,w-k,_+D]}for(let[E,C]of A.entries()){let I=A[E+1];if(!I)break;let L=C[2],k=T(0,C),D=T(0,I);for(let F=1;F<=P;F++){let U=T(F,I),N=T(F,C);C[1]===0?t(k,D,U,6,L):I[1]===0?t(k,D,N,6,L):l(k,D,U,N,L),k=N,D=U}}}function c(S,w,_,A,P,R,T,E=12){let C=(I,L,k)=>[S+R*Math.cos(2*I*Math.PI/E),L,k+R*Math.sin(2*I*Math.PI/E)];for(let I=0;I<E;I++)l(C(I,w,A),C(I,_,P),C(I+1,_,P),C(I+1,w,A),T)}function d(S){let{x:w,post:_}=s1(S,0),A=a1;h(w,.42,-11.6,-8.67,A,A+.07,ce),h(w,.27,-11.42,-8.85,A+.07,A+.42,Jt),h(w,.31,-11.46,-8.81,A+.42,A+.46,Jt);for(let R=0;R<17;R++){let T=-11.32+R*.149;for(let E of[-1,1])h(w+E*.335,.065,T-.02,T+.02,A+.1,A+.4,Jt)}for(let R of[-1,1])h(w+R*.2,.025,-11.34,-11.26,A+.46,A+.7,Jt);f(w,A+.78,-11.3,[[-.36,0,Jt],[-.36,.13,Jt],[.36,.13,Jt],[.36,0,Jt]],10,"x");let P=[];for(let R=0;R<7;R++)P.push([R*.075,.115,ce],[R*.075+.045,.058,ce]);for(let R=0;R<3;R++){let{z:T,high:E,low:C}=s1(S,R);h(_,.29,T-.087,T+.087,E-.13,E+.05,Jt),f(w,A+.46,T,[[0,.1,Jt],[.05,.1,Jt],[.05,0,Jt]],8),f(w,A+.52,T,[...P,[.53,.05,ce]],8),f(w,A+1.05,T,[[0,.05,Ri],[.09,.05,Ri],[.12,.075,Ri],[.16,.075,Ri],[.16,0,Ri]],8);for(let I=0;I<4;I++){let L=.05+I*.032,k=E+(C-E)*L-4*(.33+.09*R)*L*(1-L);f(_+(w-_)*L,k-.012,T,[[0,0,ce],[0,.062,ce],[.024,.062,ce],[.024,0,ce]],7)}}}h(r,4.08,-11,n.riverEnabled?-3.38:-3.26,e,i,ce);for(let S of[-1,1]){let w=r+S*4.17;h(w,.59,-9,-2.86,e,7.62,ce,-1.7),h(w,.7,-8.8,-2.74,7.62,7.86,ce),h(w,.5,-5.2,-2.94,7.86,8.26,ce),h(w,.36,-5,-3.1,8.26,8.62,ce),h(w,.44,-5.1,-3.02,8.62,8.72,Ba);let _=r+S*6.26;h(_,1.67,-12,-3.94,e,6.92,ce,-2.9),h(_,1.75,-9.8,-3.2,6.92,7.16,ce),u(_,1.63,-3.32,7.16,6);for(let A of[-1,0,1])h(_+A*1.5,.19,-4.1,-3.3,e,6.92,ce,-1.7);for(let A of[-1,1]){let P=_+A*.75,R=T=>-3.72+.82*(6.92-T)/(6.92-e);c(P,e,6.9,R(e),R(6.9),.36,Ox,16);for(let T=.6;T<6.9;T+=1.05)f(P,T,R(T),[[-.07,.35,Jt],[-.07,.43,Jt],[.07,.43,Jt],[.07,.35,Jt]],16)}for(let[A,P,R,T]of oh(n.riverEnabled)){let E=r+S*A;h(E,.038,R-.76,R+.034,P+.14*T,P+.19*T,Jt),f(E,P,R,[[-.08*T,0,i1],[-.06*T,.087*T,i1],[.04*T,.1*T,ce],[.04*T,.193*T,Jt],[.077*T,.193*T,Jt],[.16*T,.053*T,Jt],[.16*T,0,Jt]])}}let p=K0(n.riverEnabled);for(let S=-1;S<=1;S++){let w=r+S*2.4;h(w,1.18,-4.57,-4.15,p-.52,p,Ua);for(let _ of[-.52,-.063])h(w,1.19,-4.23,-3.87,p+_,p+_+.063,Jt);for(let _=0;_<6;_++){let A=w-1.14+.38*(_+_%2),P=A+(_%2?-.38:.38),R=p-.46,T=p-.06;l([A-.04,R,-3.92],[A+.04,R,-3.92],[P+.04,T,-3.92],[P-.04,T,-3.92],Ri);for(let E of[-1,1]){let C=A+E*.04,I=P+E*.04,L=E===-1?-4.15:-3.92,k=E===-1?-3.92:-4.15;l([C,R,L],[C,R,k],[I,T,k],[I,T,L],Jt)}(_%2===0||_===5)&&h(A,.072,-3.96,-3.88,R-.025,R+.051,Jt),_%2===0&&h(P,.072,-3.96,-3.88,T-.051,T+.025,Jt)}h(w,.518,-4.6,-3.9,p+.25,p+.343,Jt);for(let _ of[-.394,.394])h(w+_,.079,-4.396,-4.1,p+.343,p+.703,Jt,-3.999),h(w+_,.088,-4.41,-4.091,p+.703,p+.735,Ri);f(w,p+.583,-4.25,[[-.534,0,Ri],[-.534,.072,Jt],[-.301,.072,Jt],[-.301,.223,Ri],[-.254,.223,Jt],[-.254,.145,Ux],[.254,.145,Jt],[.254,.223,Ri],[.301,.223,Jt],[.301,.072,Jt],[.534,.072,Ri],[.534,0,Ri]],12,"x")}for(let S of[-1,1])h(r+S*1.2,.11,-8.8,-3.89,i,p,ce);h(r,4.59,-9,-3.55,p,p+.25,ce),u(r,3.62,-3.62,p+.25,13);function m(S,w,_,A){let P=(T,E,C)=>[S+A*T+_*C,E,w-_*T+A*C];function R(T,E,C,I,L,k,D){l(P(T-E,L,I),P(T+E,L,I),P(T+E,k,I),P(T-E,k,I),D),l(P(T+E,L,I),P(T+E,L,C),P(T+E,k,C),P(T+E,k,I),D),l(P(T-E,L,C),P(T-E,L,I),P(T-E,k,I),P(T-E,k,C),D),l(P(T-E,k,I),P(T+E,k,I),P(T+E,k,C),P(T-E,k,C),D),l(P(T-E,L,C),P(T+E,L,C),P(T+E,L,I),P(T-E,L,I),D)}return{at:P,slab:R}}function b(S,w,_,A,P,R,T=.16){let{pitch:E,bottom:C,top:I}=P,{core:L,pane:k,wall:D,ring:F}=o1,{at:U,slab:N}=m(S,w,_,A),B=E*.37,z=C+.28,et=I-.26,Q=Math.min(.84*B,(et-z)*.3),ot=P===o?14:8,ct=(Mt,Et=0)=>et-Q*(1-Math.sqrt(1-Mt*Mt))+Et,yt=P===o?.36:.17;for(let Mt=0;Mt<=R;Mt++){if(P===a&&A>0&&Mt>0&&Mt<R-1)continue;let Et=(Mt-R/2)*E,Vt=Mt===0||Mt===R,he=Vt?T:E*.09,se=Vt?Et+Math.sign(Et)*(T-.16):Et,O=P===o?I+.56:I-.1;if(N(se,he,L,yt,C+.092,O,zn),N(se,he+.05,L,yt+.05,O,O+.1,ce),Mt===R)break;let G=Et+E*.5,Z=(nt,lt,xt)=>U(G+nt,lt,xt),rt=et-Q,W=Z(0,z,k);t(W,Z(B,z,k),Z(B,rt,k),6,Ch),t(W,Z(-B,rt,k),Z(-B,z,k),6,Ch);let Y=(nt,lt,xt,gt,V,$,J)=>l(Z(nt,xt,V),Z(lt,xt,$),Z(lt,gt,$),Z(nt,gt,V),J);Y(-B,B,C,z,D,D,zn),Y(-E*.5,-B,C,I,D,D,zn),Y(B,E*.5,C,I,D,D,zn),Y(-B,-B,z,rt,D,k,zn),Y(B,B,z,rt,k,D,zn);let it=E*.075;for(let nt=0;nt<ot;nt++){let lt=-Math.cos(Math.PI*nt/ot),xt=-Math.cos(Math.PI*(nt+1)/ot),gt=B*lt,V=B*xt,$=(J,at,st,ft)=>l(Z(gt,ct(lt,J),st),Z(V,ct(xt,J),st),Z(V,ct(xt,at),st),Z(gt,ct(lt,at),st),ft);t(W,Z(V,ct(xt),k),Z(gt,ct(lt),k),6,Ch),$(0,it,F,ce),l(Z(gt,ct(lt),k),Z(V,ct(xt),k),Z(V,ct(xt),F),Z(gt,ct(lt),F),ce),l(Z(gt,ct(lt,it),F),Z(V,ct(xt,it),F),Z(V,ct(xt,it),D),Z(gt,ct(lt,it),D),ce),l(Z(gt,ct(lt,it),D),Z(V,ct(xt,it),D),Z(V,I,D),Z(gt,I,D),zn)}N(G,E*.045,k,.15,et-.05,Math.min(I,et+.24),ce),N(G,B+.06,k,.16,z-.12,z,ce)}}function x(S,w,_=0){let{bays:A,pitch:P,z:R,bottom:T,top:E}=w,C=A*P*.5,{core:I}=o1,L=_?.32:0,k=(F,U,N,B)=>h(S+_*L,C+F+L,-18.6-F,R+F,U,N,B),D=_?.25:.2;h(S+_*(L-D),C+L-D,-18.6-I,R+I,T,E,zn),k(.2,T,T+.126,ce),k(.24,E,E+.135,ce),k(.24,E+.135,E+.22,Ba),b(S,R,0,1,w,A),w===o?b(S,-18.6,0,-1,w,3,.4):b(S,-18.6,0,-1,w,A),_&&b(S+_*(C+.64),-13.16,_,0,w,11,.4)}function g(S,w,_,A){let P=A+.644,R=A+.162;h(S,_+.09,w-.878,w+.878,A,R,Ba);for(let T of[-1,1]){let E=S-_*T,C=S+_*T,I=w+T*.8;l([E,R,I],[C,R,I],[C,P,w],[E,P,w],Nx),t([C,R,I],[C,R,w-T*.8],[C,P,w],6,Jt)}h(S,_+.05,w-.065,w+.065,P-.039,P+.035,Ba)}function y(S,w,_,A){let P=w-(A?1.45:1.9),R=A?w+1.6:-7.2,T=A?11.38:7.16;A?h(S,1.6,P,R,e,11.2,zn):(h(S,1.72,P-.05,R+.2,e,T+.3,ce,-5.6),h(S,1.32,P+.28,R-.28,T,11.2,zn),E(S,R,0,1,T+.3),E(S+_*1.6,w,_,0,s.top+.22)),h(S,1.68,P-.08,R+.08,11.2,11.38,ce);for(let C of[-1,1])for(let I of[P+.26,R-.26])h(S+C*1.34,.26,I-.26,I+.26,T,11.72,zn),h(S+C*1.34,.31,I-.31,I+.31,11.72,11.82,ce);h(S,1.3,P+.5,R-.45,11.38,11.9,zn),h(S,1.37,P+.43,R-.38,11.9,12.02,ce),h(S,1.18,w-1.18,Math.max(w+1.18,R-.9),12.02,ya,ce);function E(C,I,L,k,D){let{at:F,slab:U}=m(C,I,L,k),N=1.08;l(F(-N,D,-.27),F(N,D,-.27),F(N,11.2,-.27),F(-N,11.2,-.27),kh);let B=N/2;for(let z=1;z<4;z++)U(z*B-N,.11,-.28,-.05,D,11.2,zn);U(0,N,-.28,-.02,D-.02,D+.16,ce)}}function v(S){h(S,.44,-8.05-.5,-8.05+.7,e,s.bottom,ce,-5.9),h(S,.4,-8.05-.45,-8.05+.6,s.bottom,10.3,zn),h(S,.46,-8.05-.51,-8.05+.66,10.3,10.42,ce),h(S,.29,-8.05-.34,-8.05+.45,10.42,10.8,zn),h(S,.35,-8.05-.4,-8.05+.51,10.8,10.9,Ba),h(S,.09,-8.05+.59,-8.05+.615,s.bottom+.5,10.05,kh)}if(!n.riverEnabled){h(r,6,-18.6,-6.07,e,o.bottom,Jt);for(let S=-1;S<=1;S++)h(r+2.76*S,1.353,-18.676,-18.562,-.25,o.bottom-.22,Bx);for(let S of[-1.5,-.5,.5,1.5])h(r+2.76*S,.161,-19.065,-18.538,-.25,o.bottom-.22,ce);h(r,4.337,-19.119,-18.55,o.bottom-.22,o.bottom,ce)}if(!n.riverEnabled)for(let S of[-1,1])h(r+S*5.32,.71,-7.5,-6.03,6.9,o.bottom+.03,ce);x(r,o),x(r,a);let M=a.top+.22;for(let S=0;S<3;S++)g(r,-11.4-S*2.9,3.4,M);for(let S=0;S<3;S++){let w=2.3-S*.58,_=M+.36*S-.36;h(r,w,-10.5,-9.62+.03*S,S?_:a.bottom,_+.36,zn),h(r,w+.06,-10.56,-9.56+.03*S,_+.36,_+.45,ce)}for(let S=-2;S<=2;S++)h(r+S*.42,.1,-9.6,-9.48,a.bottom+.3,M+.9,kh);for(let S of[-1,1]){let w=r+S*Gf;h(r+S*10.72,1.75,-18.6,-7.7,e,s.bottom,ce,-6.35);for(let _ of[-.45,.45])h(w+S*_,.2,-8.1,-7.2,e,s.bottom,ce,-5.3);x(w,s,S),v(r+S*12.1);for(let _=0;_<3;_++)g(w+S*.2,-13.1-_*2.1,1.35,s.top+.22);d(S);for(let _ of[!1,!0]){let A=r+S*(_?5.61:7.54),P=_?-17.32:-10.24;y(A,P,S,_);let R=Wf(n),T=ya+R;f(A,ya,P,[[0,1.14,ce],[.16,1.14,Xi],[.22,1.05,Xi],[.4,1.05,Ih],[.4,.8,Ih]],32);let E=ya+.4,C=R-1.5,I=(D,F)=>{let U=D*Math.PI/32,N=.98-.4*F-.055*(1-Math.cos(16*U))*.5;return[A+N*Math.cos(U),E+C*F,P+N*Math.sin(U)]};for(let D=0;D<64;D++)l(I(D,0),I(D,1),I(D+1,1),I(D+1,0),Ih);f(A,T,P,[[-1.16,.5,Xi],[-1.12,.63,Xi],[-1.02,.63,Xi],[-.92,.77,Xi],[-.8,.77,Xi],[-.8,.62,Xi],[-.34,.6,Xi],[-.26,.7,Xi],[-.05,.7,Xi],[0,.66,Ua],[0,.5,Ua],[-1,.5,Ua],[-1,0,Ua]],32);let L=Math.round(C/.31),k=D=>P+.98+.085-.4*D;for(let D of[-1,1])c(A+D*.16,E,E+C,k(0),k(1),.021,Lh);for(let D=0;D<L;D++){let F=(D+.5)/L,U=E+C*F,N=k(F);if(h(A,.16,N-.015,N+.015,U-.014,U+.014,Lh),D%4===0||D===L-1)for(let B of[-1,1])h(A+B*.16,.023,N-.16,N,U-.031,U+.031,Lh)}for(let D of[.16,.34])f(A,T-.8+D,P,[[0,.72,Jt],[0,.76,Jt],[.04,.76,Jt],[.04,.72,Jt]],24);for(let D=0;D<12;D++){let F=D*Math.PI/6+.2,U=A+.74*Math.cos(F),N=P+.74*Math.sin(F);h(U,.02,N-.02,N+.02,T-.8,T-.42,Jt)}for(let D of[-1,1]){let F=A+.33*S*D;h(F,.035,P+.64*D-.035,P+.64*D+.035,T-.8,T-.38,Jt),f(F,T-.38,P+.64*D,[[0,.101,Jt],[.037,.101,r1],[.169,.086,r1],[.19,.064,Jt],[.19,.093,Jt],[.222,0,Jt]],8)}}}}var ko=6,zx=6.125,c1=6.1875,l1=6.25,Vx=6.375,{sin:Pr,cos:Rs,max:Oa,min:fc,hypot:h1,PI:f1}=Math,u1=2*f1,za=1.16,dc=.77,ei=za+8*dc,Hx=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],Gx=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function d1(n,t){let e=90731,i=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),r=(f,c)=>{let d=2.48*(Jr(n.opening,Oa(.6,n.bankStart),c)-1),p=f<0&&n.fire?1.23*fc(1,Oa(0,(c-1.6)/1.43)):0;return f*fc(2.85,Oa(p,d))};function o(f,c=ko,d=.016){let p=.84+.24*i(),m=[0,1,2].map(g=>f.reduce((y,v)=>y+v[g]/8,0)),b=(...g)=>{let y=g[0];for(let v=2;v<g.length;v++){let M=g[v-1],S=g[v],w=M.map((P,R)=>P-y[R]),_=S.map((P,R)=>P-y[R]);(w[1]*_[2]-w[2]*_[1])*(y[0]-m[0])+(w[2]*_[0]-w[0]*_[2])*(y[1]-m[1])+(w[0]*_[1]-w[1]*_[0])*(y[2]-m[2])>0?t(y,M,S,c,p):t(y,S,M,c,p)}},x=f.map((g,y)=>{let v=d*(.6+2*i()**3);return[1,2,4].map(M=>{let S=[...g];for(let w of[1,2,4]){if(w===M)continue;let _=f[y^w],A=v/h1(_[0]-g[0],_[1]-g[1],_[2]-g[2]);for(let P of[0,1,2])S[P]+=A*(_[P]-g[P])}return S})});for(let g=0;g<3;g++){let y=(g+1)%3,v=(g+2)%3,M=1<<g,S=1<<y,w=1<<v;for(let _ of[0,M])b(x[_][g],x[_|S][g],x[_|S|w][g],x[_|w][g]);if(d)for(let _ of[0,S,w,S|w])b(x[_][y],x[_|M][y],x[_|M][v],x[_][v])}if(d)for(let[g,y,v]of x)b(g,y,v)}function a(f,c,d,p,m,b,x,g){o(Array.from({length:8},(y,v)=>[f+(v&1?d:-d),v&2?b:m,c+(v&4?p:-p)]),x,g)}function s(f,c,d,p,m){let b=[f-d,m,c+p],x=[f+d,m,c-p];t(b,[f+d,m,c+p],x,4,.9),t(b,x,[f-d,m,c-p],4,.9)}function l(f,c,d){let m=Oa(...d.map(([x])=>x)),b=(x,g)=>{let[y,v]=d[x],[M,S]=d[Oa(0,x-1)],[w,_]=d[fc(d.length-1,x+1)],A=u1*g/24,P=h1(w-M,_-S),R=[f+y*Pr(A),v,c+y*Rs(A)],T=[(_-S)/P*Pr(A),(M-w)/P,(_-S)/P*Rs(A)];return{p:R,n:T,shade:1-1.5*(m-y)}};for(let x=1;x<d.length;x++)for(let g=0;g<24;g++){let y=b(x-1,g),v=b(x-1,g+1),M=b(x,g),S=b(x,g+1);t(y.p,v.p,M.p,ko,[y.shade,v.shade,M.shade],y.n,v.n,M.n),t(M.p,v.p,S.p,ko,[M.shade,v.shade,S.shade],M.n,v.n,S.n)}}function h(f,c,...d){let p=u1/40,m=(x,[g,,y])=>{let v=p*x,M=(.507-.12*(g-za)/(ei-za))*(x%2?.957:1);return[f+M*Pr(v),g+(y?.(v)??0),c+M*Rs(v)]},b=d.at(-1);for(let x=0;x<40;x++){let g=p*x,y=g+p,v=[Pr(g),0,Rs(g)],M=[Pr(y),0,Rs(y)],[S,w]=x%2?[2,0]:[4,2];for(let _=1;_<d.length;_++){let A=d[_-1],P=d[_],R=m(x+1,A),T=m(x,P);t(m(x,A),R,T,c1,[S+A[1],w+A[1],S+P[1]],v,M,v),t(T,R,m(x+1,P),c1,[S+P[1],w+A[1],w+P[1]],v,M,M)}}for(let x=0;b[2]&&x<20;x++){let g=m(10+x,b),y=m(11+x,b),v=m(9-x,b),M=m(10-x,b);x>0&&t(g,y,M,ko,b[1]),x<19&&t(M,y,v,ko,b[1])}}for(let f of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=f*3.84-.68+r(f,p),b=d===0?f>0?2:4:d===1?6:8;a(m,p,.99,.99,-n.depth-.1,.7,zx),a(m,p,1.02,1.02,.7,.804),s(m,p,.966,.966,.79),a(m,p,.65,.65,.804,.95),l(m,p,Hx);for(let x=0;x<b;x++){let g=za+x*dc,y=.84+.2*i();h(m,p,[g,.4],[g+.03,y],[g+dc,y])}if(d<2){let x=za+b*dc,g=y=>.3+(d?-f:f)*.2*Pr(y)+.04*Pr(3*y+p)+.02*Pr(8*y);h(m,p,[x,.4],[x+.03,.95],[x,1,g]);continue}l(m,p,Gx),a(m,p,.655,.655,ei+.31,ei+.385,l1),a(m,p,.69,.69,ei+.385,ei+.47)}let c=f*3.84-.68;for(let d of[-1,1])a(c,-1.7+d*1.4545,.54,1.4545,ei+.47,ei+.8);a(c,-1.7,.53,2.9,ei+.8,ei+.93,Vx);for(let d=0;d<24;d++)for(let p of[-1,1])a(c+p*.57,1.1-d*.243,.045,.06,ei+.82,ei+.93,ko,0);for(let d=0;d<5;d++)d!==(f>0?2:1)&&a(c,.66-d*1.18,.64,.59,ei+.93,ei+1.1);f>0&&Po(t,"cornice",(d,p,m)=>[c+d,ei+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,b=f*(2.36+d*.39)-.64+r(f,m),x=fc(.77,d*.18+.108+i()*.036);a(b,m,.222,.62,-n.depth-.08,x+.014,ko,d<2?.011:0),s(b,m,.208,.6,x)}}function u(f,c,d,p,m){o(Array.from({length:8},(b,x)=>{let g=(f+(x&1))*f1/23,y=x&2?d:c;return[-.68+(3.42+y)*Rs(g),8.275+(.81+y)*Pr(g),x&4?p:-4.56]}),m)}for(let f=0;f<23;f++){if(f===11){u(f,-.06,.94,-3.2,l1);continue}u(f,0,.7,-3.39),u(f,.68,.82,-3.31)}}var pt=2*Math.PI,Va=[0,0,0],Yi=.82,on=10,qt=11,Ht=12,ir=13,Ci=14,vi=15,Cs=16,Ha=18,Fh=19,Nh=20;function Is(n,[t,e,i],r,o){let a=Math.cos(r)*o,s=Math.sin(r)*o,l=([h,u,f])=>[t+a*h+s*f,e+o*u,i-s*h+a*f];return(h,u,f,c)=>n(l(h),l(u),l(f),c===Yi?4:5.125,c)}function no(n,t){return(e,i,r,o)=>n(e,i,r,t,o)}function rn(n,t,e,i,r,o){n(t,e,i,o),n(t,i,r,o)}var be=(n,t,e)=>[Math.sin(n)*t,e,Math.cos(n)*t],Ve=(n,t,e)=>[Math.sin(n)*t,Math.cos(n)*t,e];function Qt(n,[t,e,i],r,o,a=0){let s=Math.cos(a),l=Math.sin(a);function h(u,[f,c]){let d=u*pt/o,p=c*Math.cos(d);return[t+c*Math.sin(d),e+f*s-p*l,i+f*l+p*s]}for(let[u,f]of r.entries()){let c=r[u+1];if(!c)break;let d=h(0,f),p=h(0,c);for(let m=1;m<=o;m++){let b=h(m,c),x=h(m,f);f[1]&&n(d,x,b,f[2]),c[1]&&n(d,b,p,f[2]),d=x,p=b}}}function Ga(n,t,e,i,r=12){let o=Array.from({length:r/2+1},(a,s)=>[-e*Math.cos(pt*s/r),s===0||s===r/2?0:e*Math.sin(pt*s/r),i]);Qt(n,t,o,r)}function ut(n,[t,e,i],r,o,a,s,l=0,h=0){let u=Math.cos(l),f=Math.sin(l),c=Math.cos(h),d=Math.sin(h);function p(m,b){let x=m===0||m===3?-r:r,g=m<2?a:-a,y=u*x+f*b;return[t+c*y+d*g,e+u*b-f*x,i-d*y+c*g]}for(let m=0;m<4;m++){let b=(m+1)%4;rn(n,p(m,-o),p(b,-o),p(b,o),p(m,o),s)}rn(n,p(0,o),p(1,o),p(2,o),p(3,o),s),rn(n,p(3,-o),p(2,-o),p(1,-o),p(0,-o),s)}function p1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function m1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function le(n,t,e,i,r,o=6){let a=m1([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),s=m1(p1(a,Math.abs(a[2])>.95?[1,0,0]:[0,0,1])),l=p1(s,a);function h(u,f){let c=i*Math.cos(pt*f/o),d=i*Math.sin(pt*f/o);return[u[0]+c*s[0]+d*l[0],u[1]+c*s[1]+d*l[1],u[2]+c*s[2]+d*l[2]]}for(let u=0;u<o;u++)rn(n,h(t,u),h(e,u),h(e,u+1),h(t,u+1),r)}var Vn=0,Ne=6+9/256,vt=6+10/256,oe=6+11/256,ks=6+13/256,x1=6+14/256,Wx=6+15/256,ni=6+17/256,Er=6+18/256,qx=6+19/256,Ls=6+20/256,g1=6+21/256,y1=6+22/256,b1=6+23/256,Rr=6+25/256,wn=[-1,1];function Uh({face:n},t,e,i,r,o,a,s){let l=(u,f,c)=>[Math.sin(u)*f,t+Math.cos(u)*f,e+c],h=Math.PI/a;for(let u=0;u<a;u++){let f=u*2===a-1,c=u*h-pt/4,d=c+h,p=r*(f?.94:1),m=o*(f?1.052:1),b=i+(f?.138:.034*Math.sin(3*u)),x=.84+.11*Math.cos(u*3.62),g=[l(c,p,b),l(d,p,b),l(d,m,b),l(c,m,b)],y=[l(c,p,-i),l(d,p,-i),l(d,m,-i),l(c,m,-i)];n(...g,Rr,x),n(y[3],y[2],y[1],y[0],Ne,x);for(let[A,P]of[[0,1],[1,2],[2,3],[3,0]])n(y[A],y[P],g[P],g[A],Ne,x*.76);let v=c+h*.076,M=d-h*.076,S=p+.067,w=m-.067,_=b+.054;n(l(v,S,_),l(M,S,_),l(M,w,_),l(v,w,_),f?oe:s,x),n(l(v,S,b),l(M,S,b),l(M,S,_),l(v,S,_),vt),n(l(v,w,_),l(M,w,_),l(M,w,b),l(v,w,b),vt),n(l(v,S,b),l(v,S,_),l(v,w,_),l(v,w,b),vt),n(l(M,S,_),l(M,S,b),l(M,w,b),l(M,w,_),vt)}}function M1({face:n},t,e,i,r){for(let o=0;o<r;o++){let a=e-.172*(o+.5),s=.52+o%2*pt/4,l=(h,u)=>{let f=h*pt/8,c=(.081+u)*Math.sin(f);return[t+Math.cos(s)*c,a+(.129+u)*Math.cos(f),i+Math.sin(s)*c]};for(let h=0;h<8;h++)n(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),vt)}return e-.172*r}function v1(n,t,e,i,r,o,a){for(let s=0;s<18;s++){let l=s*2.39996,h=Math.sqrt((s+.5)/18),u=t+r*Math.sin(l)*h,f=i+o*Math.cos(l)*h,c=.085+.035*Math.sin(s*8.31),d=a&&s%3===0?x1:s%4===0?vt:Ls;ut(n,[u,e+.062*(1-h),f],c,c*.78,c,d,l,l*3.1)}}function Ds({block:n,plaque:t,face:e},i,r,o,a,s){n(i,o,a+.096,.062,r-.09,r+s+.07,Ls);let l=o+.079;e([i-a,r,l],[i+a,r,l],[i+a,r+s,l],[i-a,r+s,l],y1);for(let h of wn){n(i+h*a,o+.087,.044,.079,r,r+s,vt);let u=r+(h>0?s:0);n(i,o+.088,a+.074,.123,u-.054,u+.061,vt),t(i,u,o+.207,.076,.071,.029,oe,pt/8)}for(let h=-1;h<=1;h++){let u=i+a*h*.48;for(let f of wn){let c=u+f*.024,d=o+.138;e([u,r,d],[c,r,l],[c,r+s,l],[u,r+s,d],vt)}}for(let h of[.17,.76])n(i,o+.124,a,.033,r+h*s,r+h*s+.048,vt)}function Xx({block:n,plaque:t},e,i,r){n(0,i-.52,r,.601,e-.273,e,Ne),n(0,i+.093,r,.081,e-.207,e-.057,vt);let o=Math.ceil(r);for(let a=-o;a<=o;a++){let s=(r-.091)*a/o;n(s,i,.035,.042,e,e+.818,vt),n(s,i,.059,.057,e-.247,e+.145,vt),t(s,e-.126,i+.159,.054,.05,.047,oe,pt/8)}for(let a of[.341,.804])n(0,i,r,.045,e+a-.041,e+a+.039,vt)}function Yx(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:a}=n;for(let u of wn){let f=7.632*u;for(let c of[2.122,5.363]){i(f,c,.621,.744,e,.73,Vn),i(f,c,.493,.522,.71,4.69,Vn),i(f,c,.698,.791,-.306,.608,Ne),i(f,c,.729,.834,.603,.794,Rr),i(f,c,.644,.781,.793,4.169,Ne,.87,.521,.569),i(f,c,.644,.668,4.162,4.322,vt),i(f,c,.633,.689,4.31,4.72,Ne,1,.717,.981);for(let d of wn){i(f+d*.394,c+.623,.052,.073,.793,4.164,vt,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])o(f+d*.394,p,c+.699,.049,.055,.036,oe)}Ds(n,f,2.046,c+.71,.216,1.694)}i(f,3.51,.701,3.039,4.716,5.051,Ne),i(f,3.539,.771,3.073,4.834,4.944,vt),i(f,3.501,.632,2.719,5.049,9.27,Ne),i(f,3.57,.741,2.981,8.176,8.467,Rr),i(f,3.534,.768,3.083,8.179,8.292,vt),Ds(n,f,5.801,6.23,.332,1.991);for(let c=0;c<=3;c++)i(f+(c-1.5)*.442,6.512,.031,.035,5.04,5.82,vt);i(f,6.514,.724,.046,5.766,5.841,vt),i(u*7.828,2.667,.418,3.736,e,9.33,Vn),i(u*7.828,2.667,.447,3.767,-.148,9.38,Ne,.67)}let s=-6.327,l=6.014;i(-6.984,l,1.07,.14,6.98,7.262,ks),i(-7.273,l,.102,.115,5.992,7.004,vt,1,.102,.115,.863);for(let u of[s-.366,s+.254])i(u,l,.052,.182,6.912,7.308,vt),o(u,7.136,l+.176,.043,.061,.047,oe);Qt(r,[s,6.907,l],[[-.167,0,vt],[-.167,.227,oe],[.165,.226,vt],[.165,.198,oe],[.182,.179,vt],[.182,0,vt]],12,pt/4);let h=3.961;t?le(r,[s,6.908,l],[s,h,l],.057,vt):M1(n,s,6.866,l,17);for(let u of wn)le(r,[s,h+.051,l],[s+u*.382,h-.736,l],.031,vt);a(s,l,[[h-1.091,0,vt],[h-1.091,.239,vt],[h-.942,.338,oe],[h-.856,.359,vt],[h-.741,.415,oe],[h-.68,.419,vt],[h-.687,0,vt]],t?10:18),v1(r,s,h-.635,l,.282,.297,!0)}function jx({face:n,plaque:t},e,i){let{die:r,z:o}=qi;function a(u,f,c,d){return[[r-f+d,u,o+c],[r+f-d,u,o+c],[r+f,u,o+c-d],[r+f,u,o-c+d],[r+f-d,u,o-c],[r-f+d,u,o-c],[r-f,u,o-c+d],[r-f,u,o+c-d]]}let s=a(i,.191,.204,.036),l=a(e+.302,.237,.193,.061),h=s;for(let u of[a(i+.048,.203,.211,.036),a(i+.136,.286,.249,.061),a(e+.229,.286,.249,.061),l]){for(let[f,c]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])n(h[f],h[c],u[c],u[f],Er,f%2?1.34:.86);h=u}for(let[u,f,c]of[[1,2,3],[3,4,5],[5,6,7]])n(s[c],s[f],s[u],s[0],Er),n(l[0],l[u],l[f],l[c],Er);for(let u of wn){let f=o+u*.247;for(let c of[e+.19,e-.241])t(r,c,f,.224,.024,u*.029,Er,0,.11);t(r,e,f,.142,.141,u*.036,Er,pt/8),t(r,e,f+u*.034,.087,.088,u*.024,Er,pt/8);for(let c of wn)t(r+c*.187,e,f,.027,.029,u*.022,Er,pt/8)}}function S1(n,t){let{bed:e,block:i,draw:r,plaque:o}=n;Yx(n,t);let a=4.72;Uh(n,a,-1.04,.45,2.751,3.633,17,vt),Uh(n,a,0,.594,2.69,3.617,19,Rr);for(let s of wn){let l=s*3.396;i(l,-.452,.673,1.013,e,a-.047,Vn),i(l,-.452,.78,1.158,-.255,.678,Ne),i(l,-.452,.711,1.041,.678,a,Ne),i(l,-.456,.787,1.129,.678,.912,Rr),i(l,-.416,.794,1.104,4.321,a,Rr),i(l,-.414,.803,1.113,4.322,4.391,oe);for(let c of wn)i(l+c*.526,.621,.067,.046,.912,4.327,vt);Ds(n,l,1.939,.613,.251,1.401),i(l+s*.078,-.591,.832,.809,a,9.76,Ne),i(s*5.978,-.902,1.929,1.631,e,10.89,Vn),i(s*5.978,-.902,1.982,1.659,-.291,10.92,Ne,.76);for(let c=0;c<3;c++){let d=s*(4.478+1.211*c);for(let p of[1.18,4.651,8.21])Ds(n,d,p,.78,.303,1.862);i(d+.57*s,.668,.16,.31,.179,10.83,Rr)}for(let c of[.694,3.61,7.177])i(s*5.994,.739,2.021,.372,c,c+.372,Ne),i(s*5.994,1.081,2.057,.071,c+.21,c+.285,oe);let h=s*2.476;i(h,.903,.149,.73,7.787,8.211,vt),i(h,1.477,.176,.179,7.721,8.349,ks),o(h,7.963,1.656,.112,.111,.043,oe,pt/8);let u=M1(n,h,7.854,1.463,t?10:17),f=4.201;t&&le(r,[h,u,1.463],[h,4.942,1.463],.042,vt),i(h,1.463,.136,.128,f,t?4.98:u,vt);for(let c of[f+.109,f+.529])i(h,1.463,.151,.146,c,c+.074,oe)}for(let s=-8;s<=8;s++){let l=s*.262,h=7.148-.203*l*l;i(l,-.71,.048,.062,h,8.605,vt),i(l,-.71,.012,.019,h-.16,h,oe,1,.048,.062)}i(0,-.649,2.801,.091,7.644,7.842,vt),i(0,-1.389,2.816,.093,6.524,8.409,ks),i(0,-1.286,2.817,.071,6.532,6.748,vt);for(let s=-4;s<=4;s++){let l=s*.468;i(l,-1.248,.039,.051,6.715,8.241,vt),o(l,6.638,-1.22,.044,.043,.027,oe,pt/8)}o(0,6.827,-1.194,.191,.191,.056,vt,pt/8),o(0,6.827,-1.143,.127,.127,.033,oe,pt/8),i(0,-.863,3.92,.762,8.209,11.673,Ne),Xx(n,8.523,.993,7.89)}function _1(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:a}=n;i(0,.491,1.956,2.16,e,.629,Vn),i(0,-.082,1.57,1.36,.618,1.43,Vn),i(0,-.666,1.551,.779,1.415,3.784,Vn),i(0,0,.91,.708,3.813,9.825,Vn),i(0,.491,2.032,2.202,-.216,.461,Ne,.83),i(0,.491,2.065,2.229,.46,.569,vt);for(let s=-4;s<=4;s++)i(s*.447,.491,.222,2.186,.569,.649,Rr,.78+Math.sin(s*3.2)*.15),o(s*.447,.512,2.697,.06,.055,.04,oe);i(0,-.072,1.62,1.419,.648,1.332,Ne),i(0,-.052,1.73,1.519,1.332,1.512,vt),i(0,-.648,1.607,.861,1.509,3.829,Ls);for(let s of wn){i(s*1.285,.581,.311,.69,1.492,2.419,Ne),i(s*1.389,.511,.199,.511,2.419,3.853,Ne),i(s*1.662,.19,.254,1.04,.643,3.723,Ne,.83,.132,.971,-.177*s,-.138),i(s*1.372,1.327,.272,.094,1.579,2.361,vt),o(s*1.365,2.011,1.417,.139,.144,.075,oe,pt/8),le(r,[s*1.782,.981,.728],[s*.815,1.873,.742],.121,vt,8),i(s*1.748,1.024,.138,.196,.636,3.87,vt);for(let l of[.853,1.463,2.468,3.489])i(s*1.748,1.024,.178,.217,l,l+.137,oe),o(s*1.748,l+.061,1.237,.061,.062,.041,vt,pt/8);Ds(n,s*1.273,.854,1.354,.197,.354)}Uh(n,2.419,1.109,.334,.976,1.522,13,Rr);for(let s=0;s<16;s++){let l=(h,u)=>{let f=(h-8)*.128;return[f,1.49+u*(.969+Math.sqrt(1.073-f*f)),.292+.53*f*f]};n.face(l(s,0),l(s+1,0),l(s+1,1),l(s,1),Wx,1,.01)}i(0,.819,1.024,.549,1.507,1.611,x1);for(let s=0;s<4;s++)v1(r,(s-1.5)*.456,1.633,1.086,.253,.281,!0);for(let s=-4;s<=4;s++){let l=s*.216;i(l,1.387,.023,.032,1.49,1.863,vt),i(l,1.387,.029,.036,1.862,1.989,oe,1,.003,.006)}i(0,1.415,1.114,.038,1.711,1.776,vt),i(0,0,1.873,1.541,3.79,4.109,vt),i(0,0,1.774,1.454,4.109,5.951,Ne,.89,.977,.765),i(0,0,.977,.765,5.95,9.847,Ne);for(let s of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-s)/1.842)),h=1.021+.881*l,u=.811+.75*l;i(0,0,h,u,s,s+.114,vt);for(let f=-2;f<=2;f++)o(h*f*.418,s+.056,u-.002,.053,.049,.026,oe)}for(let s of wn)i(s*1.58,1.491,.086,.123,4.106,5.951,vt,1,.086,.114,-s*.712,-.681),i(s*1.099,1.484,.048,.084,4.106,5.951,oe,1,.048,.093,-s*.484,-.682),Ds(n,s*.347,6.88,.786,.232,1.361);Qt(r,[0,4.137,1.619],[[-.29,0,vt],[-.29,.428,vt],[-.046,.448,oe],[.032,.388,vt],[.032,.284,oe],[.025,0,Ls]],t?10:20,pt/4),o(0,4.137,1.641,.161,.161,.049,oe,pt/8),o(0,4.137,1.682,.091,.091,.029,y1,pt/8),i(0,1.605,.218,.328,1.295,1.432,vt);for(let s of wn)i(s*.158,1.672,.068,.274,1.359,1.553,oe),i(s*.527,2.121,.104,.124,.64,1.133,vt),le(r,[s*.39,1.018,2.122],[s*.62,1.018,2.122],.068,vt),o(s*.527,1.024,2.235,.059,.06,.046,oe,pt/8);i(0,2.121,.243,.216,.81,1.106,Vn),a(0,2.121,[[.648,.314,vt],[.772,.361,vt],[.866,.422,oe],[.921,.421,vt],[1.118,.493,oe],[1.177,.495,vt],[1.177,.413,Ls],[1.134,.403,b1],[1.134,0,b1]],t?12:24);for(let s=0;s<4;s++){let l=-1.692+s*.312;i(l,2.114,.139,.313,.643,.813,vt,.78,.106,.302),s<3&&i(l+.146,2.113,.139,.313,.812,.985,vt,.819,.106,.302)}for(let s=0;s<6;s++){let l=.533-s*.156,h=2.861+s*.299;i(-.631,h,1.005,.143,e,l-.017,Vn),i(-.631,h,1.053,.151,l-.196,l,Ne),i(-.631,h+.149,1.054,.023,l-.061,l+.003,vt)}for(let s of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,u=.535-l*.156;i(s,h,.032,.035,u-.143,u+.641,vt),i(s,h,.049,.051,u+.492,u+.55,oe)}le(r,[s,1.193,2.836],[s,.361,4.383],.042,vt)}}function Zx({block:n,plaque:t,bed:e},i){let r=i+2.417;n(2.844,0,.504,.694,e,r+.391,Vn),n(2.844,0,.543,.728,-.178,r+.427,Ne),n(2.844,0,.637,.779,.337,.447,vt);for(let o of[1.238,r-.932,r+.179]){n(2.844,0,.59,.776,o,o+.147,vt);for(let a of wn)t(2.844+.406*a,o+.072,.767,.058,.054,.027,oe,pt/8)}n(1.057,0,1.267,.486,r-.11,r,vt),n(1.053,0,1.27,.503,r-.17,r-.104,ks);for(let o of wn){n(1.052,o*.431,1.271,.061,r,r+.231,ks),n(1.052,o*.431,1.271,.073,r+.211,r+.263,oe);for(let a of[-.134,.509,1.142,1.766,2.191])n(a,o*.435,.039,.086,r-.173,r+.271,vt),t(a,r+.112,o*.519,.028,.028,o*.021,oe);n(2.361,o*.411,.112,.062,r-1.269,r-.133,vt,1,.113,.062,-1.111)}n(2.294,0,.102,.368,r-.014,r+.356,Ls)}function Jx({bed:n,block:t,draw:e,plaque:i},r){for(let o of wn){let a=o*.866;t(0,a,.347,.169,n,.435,Vn),t(0,a,.196,.129,.417,r-.169,Vn),t(0,a,.38,.193,-.133,.381,Ne),t(0,a,.392,.196,.377,.458,vt),t(0,a,.351,.189,.458,r-.16,Ne,.91,.214,.15),t(0,a,.334,.187,r-.29,r-.143,vt);for(let s of wn)i(s*.253,r-.217,a+.182,.048,.041,.028,oe);Qt(e,[0,r,a],[[-.16,.15,vt],[-.16,.236,oe],[-.136,.262,vt],[.136,.262,oe],[.16,.236,vt],[.16,.15,vt]],16,pt/4)}}function w1(n,t){let{bed:e,block:i,draw:r,plaque:o}=n,{x:a,y:s,z:l,die:h,radius:u,roller:f,half:c,depth:d,cams:p}=qi,m=1.79-t,b=m+s,x=b-d,g=x-.389;Zx(n,m),Jx(n,m),Qt(r,[0,m,0],[[1.041,.15,ni],[1.309,.15,ni],[1.352,.212,ni],[1.709,.212,ni],[1.756,.169,ni],[1.788,.173,ni],[1.806,.123,ni],[1.806,0,ni]],16,pt/4);for(let v=0;v<p;v++){let M=v*pt/p,S=w=>[w*Math.sin(M),m-w*Math.cos(M),l];ut(r,S(.302),.057,.164,.152,ni,-M),Qt(r,S(u),[[-.194,0,ni],[-.194,f,ni],[.183,f,ni],[.201,f*.8,ni],[.201,0,ni]],12,pt/4)}i(-1.236,l,1.625,.504,e,g-.018,Vn),i(h,l,.229,.131,g-.031,x-.013,Vn),i(-1.236,l,1.657,.521,-.317,g-.073,Ne),i(-1.236,l,1.674,.538,g-.073,g,vt);for(let v=0;v<9;v++){let M=-2.778+v*.387;i(M,l+.512,.038,.043,g-.261,g+.017,vt),o(M,g-.071,l+.548,.029,.029,.024,oe)}for(let v of wn){let M=l+v*.24;i(a,M,.18,.068,g,b+.054,ks),i(a,M,.208,.083,b-.168,b+.111,vt),i(a,M,.226,.094,g,g+.132,oe);for(let S of wn)i(a+.429*S,M,.07,.067,g,b-.116,vt,1,.061,.068,-.315*S)}Qt(r,[a,b,l],[[-.35,0,oe],[-.35,.099,oe],[.36,.098,oe],[.361,.147,vt],[.411,.143,oe],[.431,.111,oe],[.431,0,oe]],16,pt/4);let y=a+xd;ut(r,[(y+h)/2,b,l],(y-h)/2,c,.119,qx);for(let v of[a-.28,a+.278,h+.43,h+.546])ut(r,[v,b,l],.039,.129,.128,Er),o(v,b,l+.124,.03,.031,.021,Er,pt/8);jx(n,b,x),i(h,l,.425,.389,g,x-.286,vt,1,.32,.24),i(h,l,.32,.24,x-.286,x-.187,vt,1,.268,.221),i(h,l,.27,.222,x-.187,x-.144,vt,1,.423,.301),i(h,l,.423,.301,x-.144,x-.074,vt),i(h,l,.467,.161,x-.074,x-.016,g1),i(h,l,.467,.161,x-.016,x,g1,1,.443,.143)}var Ye=[-1,1],Do=0,Ue=6+4/256,bt=6+5/256,Kx=6+6/256,A1=6+7/256,re=6+8/256,te=6+12/256,jt=6+16/256,Cr=6+20/256,ee=6+24/256;function rr(n,t,e,i,r,o=0){let a=Math.cos(o),s=Math.sin(o),l=([y,v,M])=>[e+r*(a*y+s*M),r*v,i+r*(a*M-s*y)],h=(-t.depth-.12)/r,u=(y,v,M,S)=>n(l(y),l(v),l(M),S,1);function f(y,v,M,S,w,_=1,A=_){let P=l(y),R=l(v),T=l(M),E=l(S);n(P,R,T,w,_===A?_:[_,_,A]),n(P,T,E,w,_===A?_:[_,A,A])}function c(y,v,M,S,w,_,A=Ue,P=1,R=M,T=S,E=0,C=0,I=P){let L=[y-M,w,v+S],k=[y+M,w,v+S],D=[y+M,w,v-S],F=[y-M,w,v-S],U=[y+E-R,_,v+C+T],N=[y+E+R,_,v+C+T],B=[y+E+R,_,v+C-T],z=[y+E-R,_,v+C-T];f(L,k,N,U,A,P),f(k,D,B,N,A,P),f(D,F,z,B,A,P),f(F,L,U,z,A,P),f(U,N,B,z,A,I),w!==h&&f(F,D,k,L,A,P*.67)}function d(y,v,M,S,w=1){Qt((_,A,P,R)=>n(l(_),l(A),l(P),R,w),[y,0,v],M,S)}function p(y,v,M,S,w,_,A,P=0,R=.25){let T=Math.cos(P),E=Math.sin(P);function C(L,k,D){let F=(L===0||L===3?-S:S)*k*Math.sign(_),U=(L<2?-w:w)*k;return[y+T*F-E*U,v+E*F+T*U,M+D]}let I=L=>C(L,1-R,_);for(let L=0;L<4;L++){let k=(L+1)%4;f(C(L,1,0),C(k,1,0),I(k),I(L),A)}f(I(0),I(1),I(2),I(3),A)}function m(y,v,M,S,w,_,A){let P=Math.ceil((_-w)/.21),R=(M-S)/P,T=(_-w)/P;c(y,(M+S)/2,v+.21,(M-S)/2,h,w-.22,Do);for(let E=0;E<P;E++){let C=M-E*R,I=w+E*T;c(y,C-.5*R,v,R*.51,w-.25,I+T,ee,.56+.08*Math.sin(E*3.79),v,R*.51,0,0,1.19),c(y,C,v,.037,I+T-.036,I+T+.004,ee,1.15)}for(let E of Ye){let C=y+E*(v+.12);c(C,M-.17,.18,.31,w-.29,_+.18,Ue,.94,.18,.31,0,S-M),c(C,M+.03,.16,.12,w+.06,_+.24,A,.94,.16,.12,0,S-M),c(C,M+.127,.057,.047,w+.117,_+.28,bt,.92,.057,.047,0,S-M),c(C,S,.229,.251,_-.12,_+.29,bt),c(C,S,.264,.273,_+.29,_+.367,A),c(C,M,.36,.432,w-.39,w+.53,Ue,.94,.29,.37),c(C,M,.31,.39,w+.34,w+.46,A),c(C,M,.33,.407,w+.481,w+.573,ee),p(C,w+.104,M+.395,.196,.196,.091,A,pt/8),p(C,w+.104,M+.483,.102,.102,.051,bt,pt/8)}}function b(y,v,M,S,w,_,A,P){c(0,0,v+.06,M+.06,h,_-.18,Do),c(0,0,v+.18,M+.18,_-.26,_,ee,.77);let R=(v-S)/y,T=(M-w)/y,E=(A-_)/y;for(let C=0;C<y;C++){let I=_+C*E,L=v-C*R,k=M-C*T,D=L-R*.46,F=k-T*.46;c(0,0,L,k,I,I+E*.78,Ue,.85,D,F),c(0,0,D+.06,F+.06,I+E*.78,I+E*.91,C%2?P:ee),c(0,0,D+.086,F+.086,I+E*.91,I+E*.963,bt,.72,D+.144,F+.144),c(0,0,D+.144,F+.144,I+E*.963,I+E,ee,1.04);for(let U of Ye){let N=Math.min(.287,E*.287);c(U*(L-N),k-N+.043,N,N,I,I+E*.778,bt,.84,N,N,U*(D-L),F-k)}}}function x(y,v){let M=t.terraceRelief*1.91;if(!M)return;let S=M/3,w=v/4.5;for(let _ of Ye)for(let A=0;A<3;A++){let P=y+A*S,R=4-A,T=_*(.428-.105*A),E=w*(R+.489);c(0,T,E,.168,P,P+.193*S,A===1?re:bt);for(let C=-R;C<=R;C++){let I=w*(C===0?.512:.244);c(C*w,T,I,.132,P+.193*S,P+S,bt,.921,I*.94,.127,0,-_*.106)}_===1&&(p(0,P+S*.597,T+.121,w*.473,S*.401,.079,A===1?te:re),p(0,P+S*.597,T+.196,w*.217,S*.227,.049,ee))}c(0,0,w*2.46,.362,y+M,y+M+.23*S,bt),c(0,0,w*1.48,.317,y+M+.23*S,y+M+.43*S,re)}function g(y,v,M,S,w,_,A,P=!1){let R=M/_;for(let T=-_+1;T<_;T+=2){let E=y+T*R,C=P&&T===0?.25/256:0;c(E,v-.035,.939*R,.107,S,S+w,A,.74);for(let I of Ye){let L=S+w*(I>0?.651:.055);p(E+I*.412*R,L+w*.14,v+.062,.521*R,w*.146,.071,bt+C,0,.119),p(E+I*.672*R,S+w*.496,v+.063,.214*R,w*.17,.069,bt+C,0,.119)}p(E,S+w*.493,v+.071,Math.min(.295*R,.186*w),.178*w,.062,te+C,pt/8)}}return{bed:h,draw:u,block:c,face:f,turn:d,stairs:m,platform:b,comb:x,frieze:g,plaque:p,world:l}}function $x({block:n,stairs:t,platform:e,comb:i,frieze:r,plaque:o},a){e(a,5.18,4.28,2.62,1.65,.81,7.09,re),t(0,1.12,5.32,1.76,.6,7.1,re),n(0,-1.05,2.32,.43,7.09,9.19,Ue,.35);for(let s of Ye){n(s*2.04,.16,.3,1.22,7.09,9.19,Ue),n(s*.64,1.1,.18,.28,7.09,9.19,ee),n(s*1.77,1.1,.24,.29,7.09,9.19,ee),n(s*2.04,1.36,.29,.1,7.18,9.1,re);for(let l of[s*.64,s*1.77]){n(l,1.104,.257,.332,7.09,7.35,bt),n(l,1.104,.26,.333,8.916,9.102,jt),n(l,1.104,.289,.374,9.102,9.19,bt),o(l,8.135,1.39,.156,.695,.072,re,0,.121);for(let h of[7.802,8.147,8.492])o(l,h,1.459,.093,.102,.018,bt,pt/8)}n(s*.853,-.562,.283,.223,7.09,8.704,re,.61)}n(0,-.503,.59,.141,8.532,8.791,bt,.61),n(0,0,2.422,1.516,9.154,9.27,te),n(0,0,2.52,1.6,9.19,9.4,ee),n(0,0,2.47,1.54,9.4,10.12,re,.9,2.1,1.24),r(0,1.5,2.29,9.45,.39,9,ee),n(0,0,2.23,1.34,10.12,10.24,ee),i(10.24,2.14)}function Qx({block:n,stairs:t,platform:e,frieze:i,plaque:r,draw:o},a){e(a,9.7,4.92,5.35,2.18,4.76,10.62,re);for(let s of Ye){let l=s*2.68,h=s>0?re:te;t(l,1.67,6.07,2.35,6.43,10.62,h),n(l,0,2.18,1.84,10.62,10.98,ee),n(l,0,2.07,1.73,10.98,11.08,h),n(l,-.68,1.9,.75,11.08,12.96,Cr,.65);for(let u of Ye){n(l+u*1.38,.08,.58,1.56,11.08,12.96,ee),n(l+u*1.38,1.65,.47,.055,11.13,12.96,h);let f=l+u*1.38;n(f,1.719,.349,.038,11.416,12.619,bt,.87),r(f,12.016,1.756,.293,.491,.065,h),Qt(o,[f,12.016,1.797],[[0,.249,bt],[.084,.238,jt],[.114,.196,bt],[.114,.127,te],[.093,.078,h],[.093,0,h]],10,pt/4);for(let d of[11.123,12.816])n(f,1.68,.549,.134,d,d+.096,jt);let c=l+u*1.824;n(c,5.899,.393,.419,6.425,7.183,Ue,.86,.266,.286),n(c,5.899,.297,.312,7.183,7.312,h),r(c,6.814,6.21,.213,.232,.13,h,pt/8)}n(l,0,2.16,1.83,12.96,13.16,jt),n(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),i(l,1.82,2.07,13.22,.44,7,ee),n(l,0,2.04,1.7,14.02,14.17,ee),n(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let u=-2;u<=2;u++){let f=l+u*.719,c=14.859+(u===0?.317:Math.abs(u)===2?.167:0);n(f,.553,.183,.393,14.458,c,h,1.13,.244,.411),n(f,.553,.253,.438,c,c+.115,ee),r(f,(14.458+c)*.5,.948,.134,.173,.083,jt,pt/8)}}}function ty({bed:n,block:t,comb:e,frieze:i,turn:r,draw:o,plaque:a}){for(let s of Ye){let l=s*4.28;t(l,0,1.26,1.27,n,1.12,Do),t(l,0,1.43,1.42,.84,1.31,ee),t(l,0,1.21,1.14,1.31,5.49,Ue),t(l,1.112,1.19,.113,1.348,1.562,te),t(l,1.124,1.213,.144,1.562,1.712,bt),t(l,1.138,.758,.086,1.715,5.431,re,.78);for(let u of Ye){let f=l+u*.972;r(f,1.133,[[1.711,.224,bt],[1.927,.231,jt],[2.032,.171,bt],[4.989,.171,te],[5.056,.193,bt],[5.208,.231,bt]],8),t(f,1.167,.234,.229,5.183,5.486,bt)}for(let u=0;u<3;u++){let f=2.362+u*1.183;a(l,f,1.224,.537,.537,.087,bt,pt/8,.078),a(l,f,1.302,.389,.389,.082,te,pt/8,.094),Qt(o,[l,f,1.384],[[-.031,.34,bt],[.051,.321,jt],[.076,.289,bt],[.076,.189,re],[.114,.151,te],[.118,0,te]],12,pt/4)}t(l,0,1.34,1.29,5.49,5.78,ee),t(l,0,1.31,1.25,5.78,5.91,te);for(let u=0;u<7;u++){let f=5.91+u*.354,c=2.79-.298*u,d=5.49-.045*u;t(s*(c+d)*.5,0,(d-c)*.5,1.13,f,f+.354,Ue,.83+.04*u),t(s*(c+.21),0,.21,1.27,f,f+.354,ee),t(s*(c+.491),1.19,.077,.099,f,f+.354,te),t(s*(c+.179),1.25,.117,.052,f+.057,f+.297,jt,.89),t(s*(d-.201),1.152,.217,.077,f,f+.354,bt)}let h=s*3.829;a(h,7.255,1.117,.931,.888,.086,re,0,.074);for(let u of Ye){let f=h+u*.601;t(f,1.231,.182,.089,6.838,7.672,bt);for(let c of Ye){let d=7.255+c*.592;t(h+u*.211,1.231,.207,.089,d-.168,d+.168,bt),a(f,d,1.196,.132,.121,.074,jt,pt/8)}}a(h,7.255,1.194,.273,.273,.129,te,pt/8),a(h,7.255,1.323,.152,.152,.078,bt,pt/8)}t(0,0,5.27,1.29,8.388,8.62,ee),t(0,0,5.16,1.17,8.62,9.13,re),i(0,1.17,5.1,8.67,.4,17,ee),t(0,0,5.31,1.32,9.13,9.31,ee),e(9.31,3.76)}function ey({bed:n,block:t,plaque:e},i,r){let o=Math.ceil(i/.74),a=Math.min(.215,i*.1),s=(i-4*a)/o;for(let l=0;l<o+4;l++){let h=l<o?s:a,u=l<o?(l+.5)*s:o*s+(l-o+.5)*a,f=l<o?.68+(r-.68)*Math.max(0,1-l/Math.min(7,o)):.68-(l-o+1)*.18;t(0,u,.95,h*.5,n,f-.055,Do),t(0,u,1.01,h*.5,f-.18,f-.035,Ue,.61);for(let c=-1;c<=1;c++){let d=Math.cos(l*31+c*7.79);t(c*.68,u,.335,h*.487,f-.04,f+.015*d,ee,.94+.063*d)}if(!(l>=o))for(let c of Ye){if(t(c*.97,u,.12,h*.496,f-.09,f+.14,ee),l%4)continue;let d=c*.952;t(d,u,.237,.246,f,f+.579,Ue,.93,.19,.207),t(d,u,.244,.254,f+.467,f+.54,te),t(d,u,.269,.274,f+.579,f+.663,ee),t(d,u,.221,.232,f+.663,f+.758,bt,1,.124,.138),e(d,f+.287,u+.212,.101,.104,.058,re,pt/8)}}}function ny({block:n,stairs:t,platform:e,turn:i,draw:r,face:o},a,s){e(a,4.51,3.89,2.68,2.6,.84,4.93,te),t(0,1.28,5.56,2.66,.64,4.93,jt);let l=s?24:48;i(0,0,[[4.93,2.58,ee],[5.19,2.46,re],[5.29,2.45,bt],[5.29,0,bt]],l);let h=5.29,u=6.934;function f(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:u}function c(d,p,m){let b=pt*d/l,x=m?2.45-(p-h)*.135:1.763;return[x*Math.sin(b),p,x*Math.cos(b)]}for(let d=0;d<l;d++){let p=f(d);p>h&&(o(c(d,h,!0),c(d+1,h,!0),c(d+1,p,!0),c(d,p,!0),Ue),o(c(d+1,h,!1),c(d,h,!1),c(d,p,!1),c(d+1,p,!1),Ue,.62)),p<u&&(p!==h&&o(c(d,p,!0),c(d+1,p,!0),c(d+1,p,!1),c(d,p,!1),bt),f(d-1)===u&&o(c(d,p,!0),c(d,p,!1),c(d,u,!1),c(d,u,!0),jt),f(d+1)===u&&o(c(d+1,p,!1),c(d+1,p,!0),c(d+1,u,!0),c(d+1,u,!1),jt))}n(0,2.535,.804,.172,4.93,5.104,bt),n(0,2.362,.721,.148,5.104,5.294,bt),n(0,2.132,.957,.238,6.932,7.21,jt),i(0,0,[[5.28,.767,Ue],[6.94,.767,Ue]],l,.51);for(let d=0;d<7;d++){let p=.343*d;ut(r,[1.197*Math.sin(p),h+.181*d,1.197*Math.cos(p)],.273,.102,.493,bt,0,p)}i(0,0,[[u,0,bt],[u,2.228,Ue],[7.2,2.19,ee],[7.21,2.39,ee],[7.4,2.39,te],[7.54,2.26,ee],[7.59,0,ee]],l);for(let d=0;d<12;d++){let p=(d+.5)*pt/12,m=Math.sin(p),b=Math.cos(p);if(i(1.78*m,1.78*b,[[7.52,.37,ee],[7.78,.37,re],[7.95,.33,Ue],[9.21,.29,jt],[9.34,.36,ee],[9.49,.38,ee]],8),ut(r,[1.837*m,9.309,1.837*b],.404,.143,.331,bt,0,p),ut(r,[1.842*m,7.765,1.842*b],.391,.189,.356,re,0,p),d<=1||d>=10)continue;let x=2.333*m,g=2.333*b;n(x,g,.162,.162,5.297,7.217,re,.92,.114,.114,-.14*m,-.14*b),ut(r,[x,5.448,g],.2,.105,.238,jt,0,p)}i(0,0,[[7.56,.75,Ue],[9.44,.75,Ue]],l,.57),i(0,0,[[9.45,0,ee],[9.45,2.29,ee],[9.58,2.38,re],[9.84,2.38,jt],[9.96,2.29,bt],[10.118,2.247,bt],[10.118,1.791,Ue],[10.624,1.73,te],[10.708,1.814,bt],[10.82,1.782,ee],[10.82,0,ee]],l);for(let d=0;d<24;d++){let p=d*pt/24,m=2.373*Math.sin(p),b=2.373*Math.cos(p);if(ut(r,[m,9.725,b],.181,.147,.064,bt,pt/8,p),ut(r,[m*1.023,9.725,b*1.023],.107,.091,.039,te,pt/8,p),d%6===0)continue;let x=.152+.092*(1+Math.cos(p*3));ut(r,[1.536*Math.sin(p),10.812+x,1.536*Math.cos(p)],.209,x,.202,Ue,0,p)}}function iy({draw:n,block:t},e,i){let o=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,bt,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,re,.87);let a=[[-.171,.386,Cr],[-.192,.424,bt],[-.201,.47,jt],[-.185,.497,bt],[-.185,.848,jt],[-.207,.874,bt],[-.194,.914,bt],[-.13,.958,re],[.13,.958,bt],[.194,.914,bt],[.207,.874,jt],[.185,.848,bt],[.185,.497,jt],[.201,.47,bt],[.192,.424,Cr],[.171,.386,bt],[-.171,.386,bt]],s=i?24:48,l=(u,f,c,d)=>{let p=([m,b,x])=>[x*e,3.24+b*e,o-m*e];n(p(u),p(f),p(c),d)};Qt(l,[0,0,0],a,s,pt/4);for(let u of Ye){let f=(c,d,p,m)=>{let b=([x,g,y])=>[x*u,g,y*u];l(b(c),b(d),b(p),m)};for(let c of Ye){let d=function(m,b,x){let g=pt*m/s,y=.673+.111*c*Math.sin(3*g)+b*(x?.034:.061),v=x?.235+.028*c*Math.cos(3*g):.181;return[y*Math.sin(g),y*Math.cos(g),v]};var h=d;let p=c>0?te:re;for(let m=0;m<s;m++){let b=d(m,-1,!0),x=d(m,1,!0),g=d(m+1,1,!0),y=d(m+1,-1,!0);f(b,y,g,p),f(b,g,x,p);for(let v of Ye){let M=d(m,v,!1),S=d(m+1,v,!1);v>0?(f(M,x,g,bt),f(M,g,S,bt)):(f(M,S,y,bt),f(M,y,b,bt))}}}for(let c=0;c<6;c++){let d=(c+.5)*pt/6;Qt(f,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,re],[.224,.068,jt],[.242,.054,bt],[.242,.031,te],[.239,0,te]],i?6:10,pt/4)}}}function ry(n){let t=(e,i,r,o)=>{let a=([s,l,h])=>[s,.947+.746*l+.666*h,.963-.666*l+.746*h];n(a(e),a(i),a(r),o)};for(let e=-5;e<=5;e++){let i=1.202*e;ut(t,[i,0,-.026],.583,.557,.054,bt),ut(t,[i,0,.034],.247,.247,.031,re,pt/8),ut(t,[i,0,.067],.157,.157,.028,te,pt/8),ut(t,[i,0,.102],.087,.087,.024,jt,pt/8);for(let r of Ye)ut(t,[i+r*.271,-r*.428,.046],.259,.049,.047,ee),ut(t,[i+r*.477,-r*.087,.044],.052,.299,.048,ee),ut(t,[i+r*.407,r*.242,.047],.122,.058,.043,ee)}}function oy(n,t,e,i){let{block:r,bed:o,draw:a,plaque:s,frieze:l}=n;r(0,-.28,6.77,1.78,o,.259,Do),r(0,-.26,6.81,1.85,-.176,.332,Ue,.71),r(0,-.26,6.84,1.88,.332,.426,bt),r(0,-.304,6.72,1.733,.426,1.47,Ue,.73,6.72,1.267,0,-.466),ry(a),r(0,-.71,6.797,1.284,1.47,1.56,re),r(0,-.71,6.837,1.307,1.56,1.68,bt),r(0,-.954,6.698,.913,1.68,4.962,Ue,.78),r(0,-.885,6.747,1.023,1.68,1.84,bt,.69,6.7,.984),r(0,-.906,6.712,.935,1.84,1.91,te);for(let f of Ye){let c=f*6.354;r(c,-.7,.381,1.014,1.624,4.89,Ue);for(let p of[1.91,4.499])r(c,-.703,.416,1.046,p,p+.128,re),r(c,-.703,.448,1.088,p+.128,p+.203,ee);let d=f*.68;r(d,.012,.049,.053,1.91,4.664,re);for(let p of[2.043,4.403])s(d,p,.054,.116,.116,.096,te,pt/8)}for(let f of[1.918,4.635])r(0,.006,.68,.056,f,f+.063,re);r(0,-.946,6.77,1.04,4.73,4.828,bt),r(0,-.946,6.823,1.097,4.828,4.91,te),r(0,-.955,6.788,1.022,4.91,5.26,re,.71),l(0,.078,6.694,4.936,.291,19,bt),r(0,-.955,6.826,1.09,5.26,5.331,jt),r(0,-.955,6.89,1.134,5.331,5.45,ee),iy(n,i,t);let h=-e*4.51,u=e>0?6.88:6.4;r(h,-.994,1.993,1.107,5.45,5.562,re);for(let f=-2;f<=2;f++){let c=h+f*.837;if(!(e>0&&f===0))for(let d of[-1.58,-.36])r(c,d,.182,.229,5.562,5.73,ee),r(c,d,.141,.18,5.73,u-.139,bt,.77),r(c,d,.179,.221,u-.139,u,jt)}if(e>0&&r(h,-1.697,1.817,.212,5.561,u,Ue,.55),r(h,-.972,2.022,1.102,u,u+.159,bt),r(h,-.972,1.973,1.048,u+.159,u+.477,re,.9,1.817,.94),r(h,-.972,1.864,.987,u+.477,u+.561,bt),l(h,.08,1.903,u+.203,.223,9,jt,e===1),e>0)for(let f=-3;f<=3;f++){let c=.112*(4-Math.abs(f));r(h+f*.49,-1.155,.189,.274,u+.561,u+.56+c,bt)}}function sy({block:n,bed:t,turn:e,world:i,draw:r,plaque:o},a,s,l){n(0,0,1.77,.79,t,.08,Do),n(0,0,1.53,.59,.08,.615,Do),n(0,0,1.83,.85,-.22,.112,Ue,.68,1.79,.81),n(0,0,1.78,.81,.112,.17,ee,.82,1.68,.71),n(0,0,1.67,.7,.17,.408,re,.42);for(let m of Ye){for(let b=-5;b<=5;b++){let x=b*.297;n(x,m*.712,.133,.019,.182,.392,bt,.86),ut(r,[x,.287,m*.741],.073,.073,.014,te,pt/8),ut(r,[x,.287,m*.756],.039,.039,.014,jt,pt/8)}for(let b=-2;b<=2;b++)n(m*1.68,b*.268,.019,.118,.182,.392,bt,.86),ut(r,[m*1.704,.287,b*.268],.06,.06,.014,te,pt/8,pt/4)}n(0,0,1.69,.71,.398,.442,te),n(0,0,1.7,.72,.442,.491,ee,.86,1.75,.772),n(0,0,1.75,.772,.491,.543,bt,.94),n(0,0,1.62,.643,.543,.62,bt,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function u(m,b,x=1,g=s?10:20,y){let v=[];for(let[M,S]of b.entries()){let[w,_,A,P]=S,R=b[M-1]??S,T=b[M+1]??S,E=Math.atan2(T[1]-R[1],T[0]-R[0]),C=[];for(let I=0;I<g;I++){let L=I*pt/g,k=A*h(Math.cos(L)),D=w-k*Math.sin(E);C.push(i([D,_+.6+k*Math.cos(E),m+P*h(Math.sin(L))+(y?.(D)??0)]))}if(M){let I=R[4]??bt,L=C.map((k,D)=>{let F=A?C:v,U=F[(D+g-1)%g],N=F[(D+1)%g],B=v[D];if(!U||!N||!B)throw new Error("Missing contour point");let z=N[0]-U[0],et=N[1]-U[1],Q=N[2]-U[2],ot=k[0]-B[0],ct=k[1]-B[1],yt=k[2]-B[2],Mt=et*yt-Q*ct,Et=Q*ot-z*yt,Vt=z*ct-et*ot,he=Math.max(1e-9,Math.hypot(Mt,Et,Vt));return[Mt/he,Et/he,Vt/he]});for(let k=0;k<g;k++){let D=(k+1)%g,F=v[k],U=v[D],N=C[D],B=C[k];if(!F||!U||!N||!B)throw new Error("Incomplete carving");R[2]&&a(F,U,N,I,x,L[k],L[D],L[D]),A&&a(F,N,B,I,x,L[k],L[D],L[k])}}v=C}}function f(m,b,x,g,y,v,M=bt,S=1){u(x,[[m,b-y,0,0,M],[m,b-y*.65,g*.81,v*.81,M],[m,b,g,v,M],[m,b+y*.65,g*.81,v*.81,M],[m,b+y,0,0]],S,s?8:12)}u(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,re],[.132,.225,.26,.441,jt],[.098,.23,.278,.464,te],[-.022,.235,.281,.462,jt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,te],[-.848,.97,.212,.313,jt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let c=(m,b,x,g)=>{let y=([v,M,S])=>[-.525-.661*M+.75*S,1.514+.75*M+.661*S,-v];r(y(m),y(b),y(x),g)};for(let m of Ye){ut(c,[m*.169,.024,-.036],.137,.093,.063,te,-m*.17),ut(c,[m*.259,.042,-.034],.062,.124,.069,jt,-m*.17),ut(c,[m*.198,.022,.036],.069,.058,.015,re,-m*.17);for(let b=0;b<3;b++)ut(c,[m*(.115+.041*b),-.086,.009],.018,.069-b*.011,.027,bt,m*(.11+b*.17))}Qt(c,[0,0,0],[[-.09,.118,re],[.041,.117,jt],[.057,.103,te],[.057,.077,bt],[.077,.046,bt],[.077,0,bt]],16,pt/4);for(let m of Ye){let b=m*.228;u(b,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,re],[.643,.848,.2,.212,jt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,jt],[1.079,.338,.15,.166,te],[1.102,.248,.143,.16,jt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),f(1.245,.059,b,.287,.058,.185,re,.7),f(1.211,.144,b,.225,.106,.166),f(1.285,.174,b,.076,.087,.175,te);for(let x=0;x<5;x++){let g=b+m*(.063*x-.132),y=1-x*.084;f(1.419-x*.01,.139,g,.105*y,.063*y,.041*y)}o(1.089,.892,m*.354,.08,.066,.051*m,jt,.197),u(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,jt],[-.899,.557,.176,.152,te],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,jt],[-.42,.447,.155,.139,te],[-.332,.516,.154,.135,jt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),f(-.124,.636,m*.416,.148,.117,.096);for(let x=0;x<4;x++){let g=.574+.05*x,y=.108+.014*x;u(m*(.414+.017*x),[[-.201,g-.044,0,0],[-.137,g-.018,.039,.05],[-.063,g,.033,.05],[.013,g+.004,.033,.045],[y-.039,g+.008,.03,.041],[y-.011,g+.009,.025,.033],[y,g+.008,0,0]],1,s?8:12,v=>-m*1.69*(v-.016)**2)}u(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),Qt(r,[-.378,1.076,m*.521],[[-.026,.074,re],[.026,.07,jt],[.036,.048,te],[.036,0,te]],10,m*pt/4),Qt(r,[.04,.853,m*.453],[[-.016,.099,re],[.026,.103,jt],[.038,.078,te],[.05,.049,bt],[.05,0,bt]],12,m*pt/4)}if(e(.021,0,[[1.069,0,bt],[1.069,.214,bt],[1.117,.248,re],[1.154,.278,bt],[1.246,.393,jt],[1.267,.414,re],[1.31,.443,te],[1.337,.458,bt],[1.386,.467,jt],[1.404,.451,bt],[1.404,.392,bt],[1.37,.37,bt],[1.267,.196,bt],[1.267,0,bt]],s?24:48,.91),l>0){let m=1.267+.128*l/100,b=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,b+.001,A1],[m,0,A1]],s?24:48)}let d=-.906;u(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,s?16:32);for(let m of Ye){let y=function(v,M,S,w,_,A,P,R=1){let T=[];for(let E of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let C=1-Math.abs(E)**2;T.push([x+M*E,v+.013*E*m+A*C,S*C**.58,_*C**.49,P])}u(w,T,R,s?8:12,g)};var p=y;f(d+m*.276,1.274,.037,.085,.153,.095);let b=d+m*.307;o(b,1.823,.078,.084,.155,.046,re,0,.09),Qt(r,[b,1.83,.113],[[-.047,.118,bt],[.041,.118,jt],[.063,.109,te],[.077,.085,te],[.077,.063,bt],[.068,.054,Cr],[.048,.046,Cr],[.048,.023,jt],[.061,.018,jt],[.061,0,jt]],s?12:24,pt/4);let x=d+m*.122,g=v=>-1.04*(v-d)**2;y(1.264,.118,.069,.236,.066,.002,bt),y(1.334,.111,.043,.275,.025,.001,Cr,.65),y(1.334,.094,.029,.283,.022,.001,Kx,.68),y(1.334,.036,.027,.303,.006,0,Cr,.97),y(1.349,.128,.039,.274,.053,.037,bt),y(1.327,.115,.022,.272,.036,-.025,bt),f(d+m*.053,1.233,.296,.045,.038,.046),f(d+m*.047,1.215,.327,.024,.012,.019,Cr,.66)}u(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),f(d,1.133,.277,.113,.019,.024,Cr,.76),u(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),u(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),u(0,[[d,1.423,0,0],[d,1.423,.308,.31,jt],[d,1.456,.322,.326,re],[d,1.597,.321,.327,te],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,s?16:32);for(let m=-2;m<=2;m++){let b=d+m*.116,x=.321-.013*m*m,g=m===0?.092:.062;Qt(r,[b,2.127,x],[[-.029,g,jt],[.029,g,bt],[.041,g*.82,te],[.041,g*.52,te],[.035,0,te]],6,pt/4)}for(let m of Ye)for(let b=-2;b<=2;b++)f(d+m*(.316-.009*b*b),1.52,.108*b,.027,.062,.039,bt)}function T1(n,t,e){let i=Math.round(n.terraceLevels);if(n.oreForge){let a=n.oreForge;if(S1(rr(t,n,-.72,-.92,a),e),_1(rr(t,n,...gd(a),a,md),e),n.tideWheel){let[s,,l]=_a(n);w1(rr(t,n,s,l,n.tideWheel,Sa(n)),n.tideDraft)}}let r=-.72-7.65*n.terraceSpread*Math.max(.8,n.rainTemple),o=.398;if(n.rainTemple){let a=rr(t,n,r,-4.32,n.rainTemple,o);$x(a,i),Po(t,"lintel",(s,l,h)=>a.world([s,9.154-h,.981+l]))}if(n.twinShrines){let a=n.riverEnabled?23.5:2.2;Qx(rr(t,n,-.72,-a-7.75*n.twinShrines,n.twinShrines),i)}if(n.stoneGateway){let a=rr(t,n,-.72,-1.39,n.stoneGateway);ty(a),Hf(t,(s,l,h)=>a.world([3.266+s,3.36+l,1.113+h]),e)}if(n.causeway){let a=4.42*n.rainTemple,s=a?r+Math.sin(o)*a:-6.28,l=a?-4.32+Math.cos(o)*a:.42;ey(rr(t,n,s,l,1,.57),n.causeway,Math.max(.84,2.24*n.rainTemple))}if(n.roundLookout){let a=-.72+7.05*n.terraceSpread*Math.max(.8,n.roundLookout);ny(rr(t,n,a,-3.51,n.roundLookout,-.59),i,e)}if(n.courtWalls)for(let a of Ye){let s=-.72+a*4.75*n.terraceSpread,l=rr(t,n,s,5.03,n.courtWalls,-a*pt/4);oy(l,e,a,n.courtRing),a===1&&Po(t,"brow",(h,u,f)=>l.world([-4.51+h,7.194+u,.086+f]))}n.chacMool&&sy(rr(t,n,-.72,3.31,n.chacMool,n.chacYaw*pt/360),t,e,n.chacWater)}var E1=[[0,1],[1,2],[2,3],[3,0]],Oh=0,Fo=4,ii=5,ay=6,ro=12,ji=25,Te=26,oo=27,we=126,No=127,mc=-.72,or=[-1,1];function kn(n,[t,e,i],r=0,o=1){let a=Math.cos(r)*o,s=Math.sin(r)*o,l=([h,u,f])=>[t+a*h+s*f,e+o*u,i+a*f-s*h];return(h,u,f,c)=>n(l(h),l(u),l(f),c)}function An(n,t,e,i,r,o){ut(n,[0,(r+i)/2,0],t,(r-i)/2,e,o);let a=r-.004;rn(n,[-t,a,e],[t,a,e],[t,a,-e],[-t,a,-e],Oh)}function io(n,t,e,i,r,o,a){Qt(n,t,[[-r,e-i,o],[-r,e,o],[r,e,o],[r,e-i,o],[-r,e-i,o]],a,Math.PI/2)}function pc(n,t,e,i,r,o,a,s){let l=(c,d,p)=>[Math.sin(c)*d,Math.cos(c)*d,o+p],h=c=>[l(t,i,c),l(e,i,c),l(e,r,c),l(t,r,c)],u=h(a),f=h(-a);rn(n,u[0],u[1],u[2],u[3],s),rn(n,f[3],f[2],f[1],f[0],s);for(let[c,d]of E1)rn(n,u[d],u[c],f[c],f[d],s)}function Bh(n,t,e,i,r){let o=kn(n,t,0,e);if(Qt(o,[0,0,0],[[-.31,.93,Te],[.04,1,we],[.17,.91,Te],[.17,.75,we],[.21,.68,i],[.39,.47,i],[.45,0,i]],r?8:16,Math.PI/2),!r)for(let s=0;s<4;s++){let l=s*pt/4;ut(o,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,we,l)}}function zh(n,t,e,i){let r=kn(n,t,0,e);if(Qt(r,[0,0,0],[[0,.34,ji],[.12,.33,we],[.18,.23,No],[.52,.185,Te],[.54,.26,we],[.71,.11,Te],[.91,0,Te]],i?6:10),!i){for(let o=0;o<6;o++){let a=o*pt/6;ut(r,[.206*Math.sin(a),.35,.206*Math.cos(a)],.018,.187,.022,Te,0,a)}Qt(r,[0,.27,0],[[0,.223,we],[.032,.22,we]],10)}}function cy(n,t,e,i){let r=e*4.37;for(let s of or){let l=kn(n,[s*4.42,0,0]);An(l,1.29,1.25,t,.36,ji),An(l,1.19,1.17,.36,.66,ii),An(l,.96,.89,.66,.66+r,Fo);let h=kn(l,[0,.66+r,0]);for(let c of or)ut(l,[c*.805,.66+r/2,.937],.09,r/2,.117,ro),ut(l,[c*.805,.66+r/2,1.06],.022,r/2,.014,we),ut(h,[0,-.12,c*.957],1.09,.137,.097,Te);ut(h,[0,0,0],1.17,.084,1.19,ii),ut(h,[0,.128,0],1.04,.047,1.13,we);let u=kn(h,[s*.765,.17,0]),f=s<0?2.85:1.73;ut(u,[0,.18,0],.71,.18,.82,ji);for(let c of or)ut(u,[c*.405,.33+f/2,0],.165,f/2,.66,Fo),ut(u,[c*.405,.33+f/2,.68],.084,f/2,.056,ro),i||ut(u,[c*.405,.33+f/2,.743],.018,f/2,.012,we);if(ut(u,[0,f+.44,0],.74,.125,.89,ii),ut(u,[0,f+.65,0],.58,.092,.68,Te),zh(u,[0,f+.72,0],.98,i),!i)for(let c=0;c<9;c++){let d=c%4===1?oo:we;ut(h,[(c-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let o=kn(n,[0,.826+r,0]),a=Math.PI/35;for(let s=-17;s<=17;s++){let l=s*a,h=l-a*.5,u=l+a*.5,f=.83+(s%4===0?.068:.007*Math.sin(3*s)),c=s%4===0;pc(o,h,u,3.49,c?4.52:4.28+.049*Math.sin(7*s),0,f,c?ii:Fo),pc(o,h,u,3.54,3.82,f,.05,ro),i||(pc(o,h,u,3.79,3.86,f+.065,.034,we),pc(o,h+.006,u-.006,3.62,3.69,f+.057,.023,c?oo:Te),c&&ut(o,[4.085*Math.sin(l),4.085*Math.cos(l),f+.03],.123,.123,.054,we,l+Math.PI/4))}if(io(o,[0,4.18,.978],.65,.21,.164,Te,i?14:32),Bh(o,[0,4.18,1.134],.537,No,i),!i)for(let s=0;s<16;s++){let l=s*pt/16;ut(o,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,s%2?.102:.19,.047,we,l)}}function ly(n,t,e,i){for(let r of or){let o=kn(n,[mc+r*5.83,0,.29]),a=2.24,s=r>0||e>2;for(let l=0;l<=e;l++){let h=kn(o,[0,0,l*a]),u=l===e&&s,f=u?1.14+.28*r:3.97+.44*r;if(An(h,.72,.67,t,.26,ji),An(h,.57,.57,.26,.54,ii),An(h,.374,.38,.54,f,Fo),u){ut(h,[.04,f,.026],.335,.108,.351,ii,-.19);continue}if(ut(h,[0,f-.21,0],.452,.086,.45,Te),ut(h,[0,f-.034,0],.527,.11,.534,ii),l===e||l===e-1&&s){zh(h,[0,f+.07,0],.84,i);continue}if(ut(h,[0,f+.238,a/2],.483,.171,a/2,Fo),ut(h,[0,f+.476,a/2],.555,.071,a/2,ji),ut(h,[-.49*r,f+.224,a/2],.051,.075,a/2,ro),!i){for(let c of or)ut(h,[-.38*r,f/2+.21,.261*c],.048,(f-.71)/2,.059,ii);for(let c=0;c<6;c++)ut(h,[-.546*r,f+.224,(c+.5)*a/6],.016,.051,.051,c%3?we:No)}}}}function hy(n,t,e,i,r){let o=kn(n,[mc+e*4.28,0,1.31],-.67*e);An(o,.88,.93,t,.45,ji),An(o,.73,.8,.45,1.21,Fo),An(o,.84,.89,1.21,1.36,Te),An(o,.78,.83,1.36,1.57,ii);let a=kn(o,[0,1.57,0],0,i),s=(u,[f,c,d],p,m=0)=>{let b=kn(a,u),x=([g,y,v])=>[g*f,y*c,v*d+y*m];Ga((g,y,v,M)=>b(x(g),x(y),x(v),M),[0,0,0],1,p,r?6:10)};s([0,.25,-.12],[.46,.286,.66],ji),s([0,.923,-.135],[.525,.744,.811],ii,.35),s([0,1.77,.335],[.215,.858,.254],ay,.132),s([0,2.504,.515],[.316,.289,.39],ro,.054),Qt(a,[0,2.693,.538],[[0,.258,Te],[.079,.284,we],[.124,.176,Te],[.39,0,Te]],8);for(let u of or)if(s([u*.27,2.551,.672],[.061,.1,.103],we),s([u*.301,2.552,.696],[.042,.064,.061],oo),s([u*.445,.848,-.237],[.181,.506,.769],ro,.467),!r)for(let f=0;f<7;f++){let c=u*(.61-.009*(f-3)**2),d=.762+.077*f;le(a,[c,d+.183,.256-.033*f],[c*.897,d-.39,-.587-.051*f],.041,f%3===0?we:Te)}Qt(a,[0,2.12,.381],[[-.134,.236,we],[-.11,.246,Te],[.048,.227,we],[.073,.224,we]],10);let l=r?4:9,h=(u,f)=>{let c=u/l,d=.128*(1-c),p=f*pt/8;return[d*Math.sin(p),2.484-.723*c*c+d*Math.cos(p),.798+1.12*c-.283*c*c]};for(let u=0;u<l;u++)for(let f=0;f<8;f++){let c=u===0||u===l-1?we:Te;a(h(u,f),h(u+1,f),h(u,f+1),c),u<l-1&&a(h(u,f+1),h(u+1,f),h(u+1,f+1),c)}}function uy(n,t,e,i){let r=kn(n,[-4.935,0,2.454]);An(r,.98,.56,t,1.523,Fo),An(r,1.025,.56,1.523,1.662,ii);for(let l of or)ut(r,[l*.887,1.664,0],.038,.006,.56,we),ut(r,[l*.755,1.664,0],.018,.006,.56,Te);let o=kn(n,[1.13,0,3.014]),a=(l,h,u)=>[-h*Math.cos(l*.059),u,h*Math.sin(l*.059)],s=(l,h,u,f,c,d)=>{let p=x=>[a(l,h,x),a(l+1,h,x),a(l+1,h+c,x),a(l,h+c,x)],m=p(u),b=p(f);rn(o,m[3],m[2],m[1],m[0],d);for(let[x,g]of E1)rn(o,m[x],m[g],b[g],b[x],d);if(f===t){let x=p(u-.004);rn(o,x[3],x[2],x[1],x[0],Oh)}};for(let l=0;l<e;l++){let h=1.662-.152*l,u=l<3?2.05:1.75+.074*Math.cos(6*l);if(s(l,5.04,h,t,u,l%4?ii:ji),!i&&l%4===0){let f=(l+.5)*.059,c=5.04+.5*u;ut(o,a(l+.5,c,h+.003),.107,.006,.107,we,0,Math.PI/4+f),ut(o,a(l+.5,c,h+.012),.071,.005,.071,ro,0,Math.PI/4+f)}if(!i||l%4===0)for(let f of[5.14,4.864+u])s(l,f,h+.009,h-.025,.076,l%4?Te:oo)}}function P1(n,t,e,i){let r=kn(n,[mc+1.92*e,0,4.86],-.29*e);An(r,.425,.41,t,-.37,ji),An(r,.268,.211,-.37,1.645,ii),An(r,.31,.256,1.645,1.753,Te),ut(r,[0,.691,.213],.198,.903,.031,Te);for(let o of or)ut(r,[.19*o,.691,.249],.013,.91,.016,we);for(let o=0;o<=14;o++){let a=o%5===0,s=a?.158:.082;ut(r,[s-.158,o/10,.248],s,a?.021:.012,.014,a?oo:No),!i&&o>0&&o%5===0&&ut(r,[0,o/10,.282],.044,.044,.022,we,Math.PI/4)}zh(r,[0,1.752,0],.768,i)}function fy(n,t,e,i){let r=kn(n,[3.026,0,3.923],-.481);An(r,1.05,.7,t,.28,ji),An(r,.886,.614,.28,.503,ii),An(r,.566,.402,.503,.805,Te);let o=kn(r,[0,.804+1.37*e,0],0,e),a=[0,0,0],s=(h,u,f)=>[Math.sin(h)*u,Math.cos(h)*u,f],l=i?28:64;io(o,a,1.51,.224,.118,Te,l),io(o,[0,0,.125],1.524,.048,.033,we,l),io(o,[0,0,.131],1.31,.039,.022,oo,l),io(o,a,.972,.063,.062,we,l),io(o,a,.377,.076,.073,Te,l/2),i||io(o,[0,0,.077],.914,.026,.019,Te,l);for(let h=0;h<48;h++){let u=h%6===0,f=h*pt/48;if((u||!i)&&ut(o,s(f,1.395,.138),u?.041:.017,u?.092:.043,.028,u?No:we,f),!u)continue;let c=s(f,h%12===0?1.346:.968,.02),d=s(f,.28,.137),p=s(f-.371,.315,.019),m=s(f+.371,.315,.019);if(o(p,d,c,we),o(d,m,c,Te),o(m,p,c,ji),h%12===0&&Bh(o,s(f,.956,.107),.127,No,i),!i){let b=f+pt/16,x=s(b,1.122,.031);io(o,x,.168,.034,.045,Te,12),ut(o,s(b,1.122,.116),.115,.115,.029,we,b+Math.PI/4),ut(o,s(b,1.122,.154),.07,.07,.019,ro,b+Math.PI/4),ut(o,s(b,1.122,.182),.034,.034,.016,No,b+Math.PI/4)}}Bh(o,[0,0,.193],.374,oo,i);for(let h of or)le(o,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,Te),i||Ga(o,[h*1.492,0,0],.134,we,8)}function R1(n,t,e){if(!(n.relicGate||n.relicBays||n.relicIbis||n.relicSteps||n.relicGauge||n.relicDial))return 0;let i=(s,l,h,u)=>{u===Oh?t(s,l,h,4,.72):t(s,l,h,6+u%100/256,u===Te||u===oo?.38:1)},r=-n.depth-.23;if(n.relicGate&&cy(kn(i,[mc,0,-1.034]),r,n.relicGate,e),n.relicBays&&ly(i,r,n.relicBays,e),n.relicIbis)for(let s of or)hy(i,r,s,n.relicIbis,e);let o=0,a=(s,l,h,u)=>{o+=3,i(s,l,h,u)};return n.relicSteps&&uy(a,r,n.relicSteps,e),n.relicGauge&&P1(a,r,1,e),n.relicGauge>1&&P1(a,r,-1,e),n.relicDial&&fy(a,r,n.relicDial,e),o}var Vh=6,Fs=6.125,C1=6.25,dy=6.375,py=6.4375,{sin:my,cos:gy,max:gc,min:I1,hypot:by,floor:xc,round:L1,imul:bc,PI:xy}=Math;function sr(n,t,e){let i=bc(n,374761393)^bc(t,668265263)^bc(e,1274126177);return i=bc(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function Hh(n,t,e){let i=xc(n),r=xc(t),o=n-i,a=t-r,s=o*o*(3-2*o),l=a*a*(3-2*a);return(1-l)*((1-s)*sr(i,r,e)+s*sr(i+1,r,e))+l*((1-s)*sr(i,r+1,e)+s*sr(i+1,r+1,e))}function k1(n,t,e){let i=(l,h,u,f,c,d,p=[1,1,1,1])=>{t(l,h,u,c,[p[0],p[1],p[2]],d),t(l,u,f,c,[p[0],p[2],p[3]],d)};function r(l,h,u,f){let c=f*n.monumentHeight,d=.78*f,p=c/n.tiers,m=d/n.tiers,b=I1(1,gc(.35,(28-n.tiers)/11)),x=n.tiers-gc(1,L1(n.tiers*.069)),g=e||n.tiers<12?10:18,y=n.tiers<12?.07:0,v=b>.4?64:0,M=[[-n.depth-.2,d,0],[0,d,0]];for(let _=1;_<=x;_++){let A=p*_,P=d-m*(_-b);y&&M.push([A-y,P,128*_]),M.push([A,P-y,128*_+(y&&v)],[A,d-m*_,128*_+v])}let S=d-m*x,w=p*x;for(let _=0;_<4;_++){let A=.54+_*xy/2,P=my(A),R=gy(A),T=(B,z,et)=>[h+P*et+R*B,z,u+R*et-P*B];t([h,.05,u],T(-d,.05,d),T(d,.05,d),4,.8),t(T(-S,w,S),T(S,w,S),[h,c,u],C1,1);let E=(B,z,et,Q)=>{if(Q<=0||B===M.length-1)return 0;let ot=z%g===0,ct=L1(Q/p);if(ot)return .1+.9*sr(ct,l+(_+z/g)%4,5)**3;let yt=l+_;return .07*sr(ct,z,yt)+.12*Hh(et*1.7,Q*1.3,yt)+1.3*gc(0,Hh(et*.5,Q*.36,yt+40)-.6)},C=[];if(M.forEach(([B,z,et],Q)=>{let ot=Array.from({length:g+1},(ct,yt)=>{let Mt=gc(.7*z,z-.45),Et=yt===0?-z:yt===g?z:Mt*(2*(yt-1)/(g-2)-1),Vt=E(Q,yt,Et,B);return{p:T(Et,B,z),d:Q?xc(512*I1(Vt,C[yt].d+B-M[Q-1][0]))/512:0}});for(let ct=0;Q&&ct<g;ct++){let yt=[C[ct],C[ct+1],ot[ct+1],ot[ct]],[Mt,Et,Vt,he]=yt.map(({p:W,d:Y})=>[W[0],W[1]-.5*Y,W[2]]),se=[Vt[0]-Mt[0],Vt[1]-Mt[1],Vt[2]-Mt[2]],O=[he[0]-Et[0],he[1]-Et[1],he[2]-Et[2]],G=!v&&B===M[Q-1][0]?[P*c,d,R*c]:[se[1]*O[2]-se[2]*O[1],se[2]*O[0]-se[0]*O[2],se[0]*O[1]-se[1]*O[0]],Z=by(...G)||1,rt=yt.map(({d:W},Y)=>1+W+2*(et+2*ct+(Y>1?1:0)));i(yt[0].p,yt[1].p,yt[2].p,yt[3].p,py,[G[0]/Z,G[1]/Z,G[2]/Z],rt)}C=ot}),f<19||n.tiers<25)continue;let I=[.88,.88,.88,.88],L=26,k=.2,D=w+.03,F=S-.06,U=(B,z,et=0)=>{let Q=d*(1-z/c)+m*b+.04;return T(B*Q,z,Q-et)},N=B=>c*.74+.17*xc(12*Hh(B*.21,_,l)+2*sr(B,_,l));for(let B=0;B<L;B++){let z=2*B/L-1,et=2*(B+1)/L-1,Q=N(B);i(U(z,Q),U(et,Q),U(et,D),U(z,D),Fs,void 0,I),i(U(z,D),U(et,D),T(et*F,D,F),T(z*F,D,F),Fs,void 0,I),i(U(z,Q,k),U(et,Q,k),U(et,Q),U(z,Q),Fs,[0,-1,0],I);let ot=B?N(B-1):Q,ct=ot>Q?-1:1;ot!==Q&&i(U(z,Q),U(z,ot),U(z,ot,k),U(z,Q,k),Fs,[ct*R,0,-ct*P],I)}}}r(10,-8.8*n.monumentSpacing,-17.8,14.1),r(20,9.4*n.monumentSpacing,-14,11.25),r(30,1.1*n.monumentSpacing,-32,19.1);function o(l,h,u,...f){let c=([x,g,y])=>[[l-g,x,h+y],[l+g,x,h+y],[l+g,x,h-y],[l-g,x,h-y]];for(let x=1;x<f.length;x++){let g=c(f[x-1]),y=c(f[x]);for(let v=0;v<4;v++)i(g[v],g[(v+1)%4],y[(v+1)%4],y[v],u)}let[d,p,m,b]=c(f.at(-1));i(d,p,m,b,u)}function a(l,h,u,f,c){i([l-u,c,h+f],[l+u,c,h+f],[l+u,c,h-f],[l-u,c,h-f],4,void 0,[.9,.9,.9,.9])}let s=-n.depth-.1;for(let l of[-1,1]){let h=-.72+l*6.04,u=-4.15;o(h,u,Fs,[s,1.06,1.12],[4.63,.933,.986]),a(h,u,.92,.97,4.62),l===1&&Po(t,"ship",(f,c,d)=>{let p=4.04+c,m=1-.12*((p+n.depth+.1)/(4.73+n.depth));return[h+f,p,u+1.12*m+d]}),o(h,u,Vh,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),o(h,u,Vh,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),o(h,u,dy,[5.21,.28,.28],[8.02,.185,.185]),o(h,u,C1,[8.02,.185,.185],[8.64,.002,.002]);for(let f=0;f<5;f++){let c=h+l*(1.68+f*1.43),d=4.18-f*.58+.22*sr(f,l,7);o(c,-4.4,Fs,[s,.72,1.21],[d,.72,1.17]),a(c,-4.4,.69,1.16,d-.01);let p=d+.14+.05*sr(f,0,l),m=1.23+.05*sr(0,f,9);o(c,-4.4,Vh,[d,.68,1.15],[d,.76,m],[p,.75,m-.02])}}}var Xn=[-1,1],yc=0,Bo=32,Tn=33,Oo=34,Wt=35,mn=36,xe=37,Uo=38,yy=39,Wh=41,Us=44,Wa=45,Mc=46,N1=47,My=48,vy=49,Sy=50,Ns=53,Ir=54,D1=55,_y=95,Gh=96,F1=97;function zo({box:n,preview:t},e,i,r,o,a){let s=Math.ceil(2*o/1.45);for(let l=0;l<=s;l++){let h=o*(l*2/s-1);n(e+(a?0:h),i+.5,r+(a?h:0),.026,.51,.026,Wt)}for(let l of[.51,1.02])t&&l<1||n(e,i+l,r,a?.025:o,.026,a?o:.025,l>1?xe:Wt)}function qh({box:n,rod:t,preview:e},i,r,o,a){let s=(l,h,u=0)=>[i+a*l,r+h,o+u];for(let l of Xn){let h=s(.049*l,.094,.14*l);n(...h,.152,.09,.074,Ir);let u=s(-.053,.57,l*.097);t(h,u,.071,Wt,6),t(u,s(.042,.915,l*.09),.094,Wt,6);let f=s(.02,1.117,l*.229);t(s(.039,1.361,l*.186),f,.079,Gh,6),e||t(s(.029,1.273,l*.202),s(.026,1.224,l*.211),.084,F1,6),t(f,s(-.223,1.126,.093*l),.068,Wt,6,!0)}n(...s(.025,1.157),.139,.274,.174,Gh,.112,.21),n(...s(.018,1.196),.14,.034,.202,F1),n(...s(.19,1.17),.061,.196,.128,Wt),t(s(0,1.386),s(-.043,1.627),.117,Ir,8,!0),t(s(-.034,1.609),s(-.043,1.728),.148,Gh,8,!0),t(s(-.061,1.589),s(-.061,1.621),.157,xe,8),e||n(...s(-.163,1.547),.023,.038,.096,Us)}function wy(n,t){let{box:e,rod:i,light:r,preview:o}=n,a=6.48+t.citySluice,s=a+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,yc),e(-.72,3.1,-3.341,2.72,3.2,.105,Tn),e(-.72,6.295,-3.63,2.72,.119,.39,Wt),e(-.72,6.417,-3.284,2.75,.024,.103,xe),e(-.72,6.156,-3.291,2.47,.042,.036,D1),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,Wt),e(-.72,(s+6.09)/2,-5.73,2.86,(s-6.09)/2,.26,Ir),e(-.72,s-.14,-4.56,2.82,.13,1.19,Wt),e(-.72,6.57,-5.392,1.89,.061,.048,D1);for(let u=-7;u<=7;u++)e(-.72+.259*u,(s+6.21)*.5,-5.239,.028,(s-6.21)*.5,.048,Wt)}for(let u=-3;u<=3;u++)e(-.72+u*.68,3.06,-3.239,.049,3.11,.051,Wt),o||e(-.72+u*.68,1.21,-3.163,.079,.058,.036,mn);for(let u of[.46,2.37,4.28])e(-.72,u,-3.196,2.33,.043,.031,Wt);e(-.72,a+.372,-3.98,2.53,.37,.135,Tn),e(-.72,a+.078,-3.818,2.53,.08,.069,Wt),e(-.72,a+.647,-3.805,2.53,.069,.053,xe);for(let u=-3;u<=3;u++)e(-.72+u*.71,a+.355,-3.782,.028,.28,.064,Wt);for(let u of Xn){let f=_=>-.72+u*_,c=u<0?Us:Wa,d=f(2.56),p=f(t.cityChannel),m=(h-2.37)*.5,b=f(2.37+m);e(b,3,-3.44,m,3.34,.51,Bo),e(b,(s+5.84)/2,-4.53,m,(s-5.84)/2,1.27,Tn),e(1.18*u,.106,.49,.124,.312,.51,_y),e(d,(s-.27)/2,-2.9,.429,(s+.27)/2,.419,Bo,.342,.286),e(d,s-.048,-2.85,.455,.138,.451,Wt),e(d,3.24,-2.44,.284,2.93,.123,Wt),e(d,3.13,-2.28,.194,2.49,.057,Ir),r(d,3.15,-2.215,.053,2.39,c);for(let _ of Xn)e(d+.235*_,3.21,-2.298,.033,2.83,.051,xe);for(let _=0;_<7;_++){let A=.54+_*.843;e(d,A,-2.199,.291,.046,.064,mn),o||(e(d+u*.233,A,-2.121,.042,.042,.018,xe),e(d-u*.229,A,-2.12,.041,.043,.017,xe))}e(d,6.869,-2.451,.312,.602,.127,Tn),r(d,6.79,-2.27,.099,.241,N1);let x=f(1.57);i([x,a+.211,-3.643],[x,s+.13,-3.643],.081,xe,8),i([x,a+.436,-3.643],[x,s-.131,-3.643],.141,mn,10,!0),e(x,a+.28,-3.637,.123,.092,.148,Wt),r(f(.804),a+.053,-3.721,.594,.036,c),e(f(1.986),a+.075,-3.712,.411,.081,.054,Uo);let g=(t.cityChannel-2.65)*.5+.68;e(f(2.37+g),6.096,-2.477,g,.113,.659,Oo),zo(n,f(2.62+g),6.206,-1.892,g-.233,!1);let y=p+u*.37,v=a+2.2+u*.48,M=_=>[y,_,-4.41];i(M(s-.36),M(s+.216),.422,Wt,12,!0),i(M(s+.148),M(s+.204),.439,xe,12),i(M(s-.23),M(v-.06),.337,mn,o?9:15),i(M(v-.45),M(v-.248),.367,c,12),i(M(v-.245),M(v),.397,Wt,12,!0),i(M(v),M(v+.013),.304,Ir,12,!0),e(y+u*.59,s+.495,-4.51,.328,.497,.486,Ns);let S=Math.ceil((s-6.21)/.31),w=f(3.203);for(let _ of Xn)e(w+_*.231,(s+6.788)*.5,-2.666,.024,(s-5.622)*.5,.035,xe);for(let _=0;_<S;_++)e(w,6.307+_*(s-6.255)/S,-2.65,.243,.021,.031,xe)}e(-.72,s-.131,-3.314,h,.131,.779,Wt),e(-.72,s-.151,-2.523,2.23,.12,.057,Tn),e(-.72,s-.261,-2.453,2.13,.032,.067,xe),zo(n,-.72,s,-2.609,2.886,!1),t.cityWorks>.82&&qh(n,-.72+1.79,s,-3.015,1)}function Ay({rod:n,box:t,preview:e},i,r){let o=Math.round(i.cityPipes);if(!o)return;let a=7.51+i.citySluice;for(let l=0;l<o;l++){let h=-.72+r*(3.227+l*.404),u=l%2?.117:.168,f=5.55-.283*l,c=(m,b=-2.044)=>[h,m,b];n(c(-.29),c(f-.34),u,mn,e?6:10);let d=m=>c(f-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)n(d(m/p),d((m+1)/p),u,mn,e?6:10);n(d(1),c(f,-3.04),u,mn,e?6:10);for(let m of[.45,1.86,3.36,f-.57])n(c(m-.06),c(m+.06),u+.034,xe,8,!0);if(l===0){let m=[h,2.51,-1.51];n(c(2.51),m,.079,xe,8,!0);let b=g=>[h+.312*Math.cos(g),2.51+.312*Math.sin(g),-1.507],x=e?8:16;for(let g=0;g<x;g++){let y=g*2*Math.PI/x,v=b(y);n(v,b((g+1)*2*Math.PI/x),.035,mn,5),g%(x/4)===0&&n(m,v,.024,xe,4)}}e||(n(c(f,-2.85),c(f,-2.742),u+.054,Uo,10,!0),n(c(.58),c(.78),u+.011,Wt,8))}for(let l of[.45,1.86,3.36]){let h=-.72+r*(3.228+(o-1)*.202);t(h,l,-1.813,o*.207,.054,.051,Wt);for(let u of Xn)t(h+u*(o*.206),l,-2.386,.042,.047,.566,Wt)}let s=-.72+r*(i.cityChannel+1.05);t(s,a+.041,-3.285,.96,.088,.521,Oo),t(s,a+.537,-3.061,.54,.41,.387,Ns),t(s,a+.984,-3.061,.567,.059,.397,xe)}function Ty(n,t,e,i,r){let{box:o,rod:a,preview:s}=n,l=-.72+e*t.cityChannel,h=T=>l+e*T,u=t.outfallHeight,f=.5*t.outfallWidth,c=u-f-.113,d=u-f>r+.28,p=e===-1?Us:Wa,m=h(2.49),b=T=>[m,T,i];o(h(.824),c,i,1.001,.098,f+.182,Wt),o(h(.791),c+.095,i,.925,.034,f+.162,Tn),o(h(-.188),c,i,.041,.072,f+.169,Uo),o(h(-.183),u+f+.11,i,.091,.072,.131,N1),a([h(-.435),u,i],[h(-.368),u,i],f+.061,p,s?10:18,!0);let x=h(.258),g=u+f+.29;a([x,u+f,i],[x,g,i],.046,xe,6),a([x,g,i-.092],[x,g,i+.084],.167,Wt,12,!0),a([x,g,i+.085],[x,g,i+.091],.131,Mc,12,!0),s||a([x,g,i+.102],[x+.055,g+.087,i+.102],.017,Ir,5,!0);for(let T of Xn){let E=i+T*(f+.13);c>.67&&a([h(-.07),c-.037,E],[h(1.16),Math.max(.32,c-.88),E],.058,xe,5),o(h(.59),c-.078,E,.752,.081,.051,mn)}if(!d){if(u+f+.091>r){let T=(u+f+.29-r)/2;o(m,r+T,i,.782,T,f+.178,Tn),o(m,r+T*2,i,.842,.065,f+.216,Wt)}return}let y=Math.max(r+.16,u-f-1.31),v=u-r>2.4,M=u+f+(v?2.27:1.57),S=y-.167;if(S>r){let T=Math.max(1,Math.ceil((S-r)/2.42));for(let E of Xn){let C=i+.779*E;for(let I of[.264,1.73,3.27])o(h(I),(S+r)/2,C,.112,(S-r)/2,.102,Wt),o(h(I),r+.119,C,.204,.142,.2,xe);for(let I=0;I<T;I++){let L=r+(S-r)*I/T,k=r+(S-r)*(I+1)/T;o(h(1.774),L,C,1.638,.104,.125,Wt);for(let D of[0,1.49])a([h(.26+D),L,C],[h(1.744+D),k,C],.072,xe,4),s||a([h(.26+D),k,C],[h(1.744+D),L,C],.06,mn,4)}}a([h(1.11),r-.08,i],[h(1.11),c,i],.227,mn,10),a([h(1.11),c-.21,i],[h(1.11),c+.08,i],.276,xe,10,!0)}if(o(h(1.896),y-.116,i,1.918,.117,1.024,Wt),o(h(1.897),y-.132,i+1.022,1.851,.063,.029,xe),o(h(.633),y-.134,i+1.071,.373,.054,.028,p),o(h(1.31),c-.158,i,.894,.075,f+.15,Wt),c-y>.14)for(let T of Xn)o(h(.637),(y+c)/2,i+T*(f+.129),.084,(c-y)/2,.074,Wt);let w=s?12:20,_=v&&t.outfallCount<=2?1.254:.881,A=M-(v?.728:.461),P=(T,E,C)=>[m+Math.sin(C*2*Math.PI/w)*_*E,T,i+Math.cos(C*2*Math.PI/w)*_*E],R=[[y,.79,Wt],[y+.224,1,Tn],[A,1,mn],[A+.158,.947,Tn],[M-.091,.64,xe],[M,.43,Wt]];for(let[T,[E,C,I]]of R.entries()){let L=R[T+1];if(!L)break;let[k,D]=L;for(let F=0;F<w;F++)n.face(P(E,C,F),P(E,C,F+1),P(k,D,F+1),P(k,D,F),I),!s&&T===1&&a(P(E,1,F),P(k,1,F),.039,Wt,5)}a(b(M-.049),b(M+.024),.53*_,Wt,w,!0);for(let T of[y+.11,u+f+.202,A])a(b(T-.069),b(T+.069),_+.042,xe,w,!0);if(a(b(A-.255),b(A-.124),_+.022,p,w),a(b(M),b(M+.35),.217,Wt,w,!0),a(b(M+.34),b(M+.471),.178,My,w,!0),v&&t.outfallCount<=2){o(h(1.934),y-.154,i,2.014,.121,_+.483,Oo),zo(n,h(1.92),y,i+_+.41,1.827,!1);let T=A-.5;for(let E=0;E<w;E++){let C=P(T,1.16,E),I=P(T,1.16,E+1),L=P(T+.576,1.16,E),k=P(T+.576,1.16,E+1);a(C,I,.056,Wt,5),a(L,k,.029,xe,5),E%2===0&&(a(C,L,.026,Wt,4),a(P(T,.976,E),C,.042,xe,5))}e===1&&qh(n,h(.69),y,i+1.11,e)}}function Py(n,t,e){let{box:i,rod:r,preview:o}=n,a=-.72+e*t.cityChannel,s=x=>a+e*x,l=e<0?Us:Wa,h=.465,u=h+6.09*t.cityWorks,f=-t.depth-.28,c=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,b=(p-d)/2;if(i(s(2.56),(f+.312)/2,m,2.53,(.312-f)/2,b,yc),i(s(2.555),-.013,m,2.578,.369,b+.016,Bo),i(s(2.55),.389,m,2.625,.076,b+.048,Oo),t.cityWorks>0){i(s(3.243),(u+h)/2,m,1.981,(u-h)/2,b,Bo),i(s(3.243),u-.074,m,2.119,.087,b+.065,Tn);let x=Math.max(1,Math.floor((u-h)/2.64)),g=(u-h)/x;for(let y=-1;y<=4;y++){let v=-.27+2.18*y,M=y>=0&&y<c,S=v+.989;i(s(1.182),(h+u)/2,S,.146,(u-h)/2,.093,Tn),y<4&&(i(s(-.081),.274,v,.044,.031,.84,l),i(s(-.114),.058,S,.099,.39,.135,Ir),i(s(-.116),.441,S,.107,.06,.148,Uo));for(let w=0;w<x;w++){let _=h+g*w,A=_+g,P=M&&Math.abs(A-t.outfallHeight)<.5*t.outfallWidth+.268,R=M&&t.outfallHeight+.5*t.outfallWidth>_&&t.outfallHeight-.5*t.outfallWidth<A,T=v-.994,E=v+.994;if(R)i(s(1.189),(A+_)/2,v,.121,g*.451,.898,Wt),i(s(1.065),(A+_)/2,v,.047,g*.411,.831,Ns);else if(g>2.23&&(y===3||y===1&&w===0))i(s(1.198),_+1.061,v,.081,1.062,.57,Wt),i(s(1.093),_+1.03,v,.043,1.029,.451,Tn),i(s(1.048),_+1.576,v,.014,.279,.366,Ir),i(s(1.027),_+1.572,v,.011,.223,.307,Wh),i(s(1.012),_+1.054,v+.318,.046,.027,.101,xe),i(s(1.066),_+2.177,v,.18,.082,.428,Wt),i(s(1.042),_+2.117,v,.136,.037,.314,Mc);else if(g>1.26){let C=(y+w+(e<0?0:1))%3,I=A-.875;if(i(s(1.231),I,v,.069,.491,.836,Wt),i(s(1.163),I,v,.027,.437,.743,C===1?Ns:Wh),!o){for(let L of Xn)i(s(1.089),I,v+.456*L,.054,.46,.032,xe);i(s(1.167),I-.484,v,.233,.052,.874,Tn)}}if(P||(i(s(.744),A-.095,v,.593,.087,1.09,Oo),i(s(.152),A-.109,v,.087,.116,1.091,Wt),(y+2*w)%3!==1?i(s(.194),A-.192,v,.099,.041,.708,l):i(s(.051),A-.103,v,.031,.077,.516,Uo),g>1.08&&r([s(.274),A-.184,S],[s(1.196),A-.863,S],.078,Wt,4),(!M||t.outfallHeight+.5*t.outfallWidth<=A||t.outfallHeight-.5*t.outfallWidth>A+1.1)&&zo(n,s(.181),A,v,1.088,!0)),!o)for(let C of[T,E])i(s(1.063),(A+_)/2,C,.053,g*.499,.025,xe)}}if(u>2.92){let v=Math.ceil((u-h)/.302),M=s(.684);for(let S of Xn)i(M+.237*S,(u+h)/2+.446,6.184,.026,(u-h)/2+.45,.036,xe);for(let S=1;S<=v;S++)i(M,h+(u-h)*S/v,6.184,.251,.025,.033,Wt);i(M,u-.094,6.184,.367,.093,.197,Uo),c<2&&(i(s(2.35),u+.36,2.851,1.041,.356,.937,Ns),i(s(2.35),u+.781,2.851,1.083,.071,.985,Tn),e<0&&c===1&&t.outfallHeight<u-1.1&&qh(n,s(.673),u,1.475,e))}}else c>0&&i(s(2.41),.321,-.27+1.09*(c-1),1.43,.149,1.09*c,Bo);for(let x=0;x<c;x++)Ty(n,t,e,-.27+x*2.18,u);if(t.cityWorks&&c>=2){let x=u+.74,g=Math.min(2,Math.max(1,Math.round(t.cityPipes)));i(s(4.38),u+.09,m,.746,.079,b,Oo),zo(n,s(5.02),u+.162,m,b,!0);for(let y=0;y<g;y++){let v=3.977+.61*y,M=w=>[s(v),x,w],S=y===0?.236:.169;r(M(-3.124),M(8.695),S,mn,10,!0),r(M(8.627),[s(v),u-.14,8.627],S,mn,8,!0);for(let w=0;w<6;w++){let _=-2.15+w*1.984;i(s(v),x-.337,_,.17,.29,.152,Wt),r(M(_-.069),M(_+.069),S+.065,w%2?xe:Uo,10,!0)}}for(let y=0;y<c;y++){let v=-.27+y*2.18,M=Math.min(x,t.outfallHeight);r([s(2.49),M,v],[s(3.98),M,v],.159,mn,8,!0),M<x&&r([s(3.98),M,v],[s(3.98),x,v],.157,mn,8,!0),M<t.outfallHeight&&r([s(2.49),M,v],[s(2.49),t.outfallHeight,v],.162,mn,8,!0)}}}function Ey(n,t){let{box:e,rod:i,preview:r}=n,o=-t.depth-.32,a=t.basin-10,s=-16;e(-.72,(o+.11)*.5,-11.22,9,(.11-o)*.5,5.16,yc),e(-.72,.108,-11.23,9.01,.058,5.21,Tn),e(-.72,-.048,-73.9,96,.111,58.07,Tn);for(let l of Xn){let h=m=>-.72+l*(t.cityChannel+m),u=l<0?Us:Wa,f=a-s;e(h(15.08),(o+.11)*.5,s+f*.5,15,(.11-o)*.5,f*.5,yc),e(h(45.08),.092,s+f*.5,45.026,.071,f*.5,Tn);let c=(9.76+a)*.5,d=(a-9.76)*.5;e(h(1.96),.12,c,1.989,.265,d,Bo),e(h(1.96),.425,c,2.058,.04,d,Oo);for(let m=11.16;m<a-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,u),e(h(.69),.741,m,.107,.276,.106,Wt),e(h(.69),1.041,m,.089,.072,.091,Mc);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let b=-3.68+6.39*m,x=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),g=h(9.29);e(g,x*.5,b,2.37,x*.5,2.87,Tn),e(g,x+.06,b,2.469,.093,2.931,Wt),e(h(6.921),x-.763,b,.101,.458,2.49,Wh),e(h(6.824),x-.185,b,.016,.041,2.619,u);for(let y of Xn){let v=S=>[g,S,b+1.344*y],M=x+.98+(m===0?2.18*y+2.49:.13*y);i(v(x),v(M),.551,mn,r?6:10,!0),i(v(M-.24),v(M-.11),.638,xe,r?6:10,!0),i(v(M),v(M+.012),.45,Ir,r?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,Bo);for(let m=-1;m<=1;m++){let b=p+m*2.47,x=2.24+.19*m;e(b,(x+.39)/2,-10.31,.875,(x-.39)/2,2.31,Wt),e(b,1.31,-7.972,.796,.628,.052,Ns),e(b,x,-10.31,.914,.074,2.46,xe);for(let g of Xn){let y=b+.51*g;i([y,x,-9.31],[y,x+.732,-9.31],.097,mn,6,!0),e(y,x+.77,-9.31,.101,.045,.102,m?Wt:Mc)}}zo(n,p,.405,-6.91,3.856,!1),zo(n,h(4.945),.405,-10.67,3.764,!0)}}function Ry({box:n,rod:t,preview:e},i,r){let o=-.72+r*i.cityChannel,a=r<0?Us:Wa;for(let s=r<0?0:1;s<Math.round(i.citySigns);s+=2){let l=Math.floor(s/2),h=.82+2.18*l,u=o-r*(.504+.089*(l%2)),f=5.17+Math.sin(s*2.73)*.95+.58*l,c=.378+.083*(s%3),d=1.196+.183*(s%2),p=o+r*.362;n(p,f*.5+d*.51,h-.189,.069,f*.5+d*.51,.086,Wt);for(let m of Xn)n((u+p)*.5,f+m*d*.69,h-.119,.51,.05,.091,xe),n(u+m*c,f,h,.033,d,.087,m===r?a:xe);if(n(u,f,h,c+.063,d+.094,.094,Wt),n(u,f,h+.124,c,d,.023,s%3===0?Sy:vy),n(u+r*c,f,h+.158,.024,d,.038,a),n(u,f-d,h+.141,c,.023,.026,a),l===0){let m=o+r*.544,b=7.51+i.citySluice;for(let x=0;x<(e?1:3);x++){let g=y=>[p+(m-p+.146*x)*y,(f+d)*(1-y)+b*y-4*y*(1-y)*(.772+x*.238),h-.176-y*3.7];for(let y=0;y<9;y++)t(g(y/9),g((y+1)/9),.018,yy,4)}}}}function U1(n,t){Ey(n,t),wy(n,t);for(let e of Xn)Py(n,t,e),Ay(n,t,e),Ry(n,t,e)}var Je=-.72,je=[-1,1],Bs=2*Math.PI,Yh=0,Cy=32,Iy=34,ri=35,qa=37,Ly=39,ky=46,O1=48,Sc=53,ne=56,zt=57,Le=58,Lr=59,He=60,Os=61,jh=62,so=63,Dy=92,Xh=93,Fy=94,Vo=95,Vs=96,B1=97,Ny=98,vc=99;function zs(n,t,e,i,r,o){let a=(s,[l,h])=>[t+h*Math.sin(s*Bs/r),e+l,i+h*Math.cos(s*Bs/r)];for(let[s,l]of o.entries()){let h=o[s+1];if(!h)break;for(let u=0;u<r;u++)n.face(a(u,l),a(u+1,l),a(u+1,h),a(u,h),l[2])}}function Uy(n,t){let{box:e,face:i,rod:r,preview:o}=n,a=rc(t,0)[0],s=-3.9,l=t.cityChannel+.63,h=2.35,u=-t.depth,f=o?6:12,c=(g,y,v)=>{let M=Math.floor(g/(f+1))%4,S=(M+g%(f+1)/f)*Math.PI*.5,w=Je+(M<2?1:-1)*(l-h),_=M===0||M===3?a-h:s+h;return[w+(h+v)*Math.sin(S),y,_+(h+v)*Math.cos(S)]},d=[[u,0,B1],[.18,0,zt],[.24,-.046,ne],[.32,-.052,ne],[.32,.45,zt],[.22,.53,Le],[-.07,.52,zt],[-.12,.53,ne],[-.26,.46,Le],[u+.14,.04,zt],[u-.22,-.88,Le]];for(let g=0;g<(f+1)*4;g++){for(let[M,[S,w,_]]of d.entries()){let A=d[M+1];if(!A)break;let[P,R]=A;i(c(g,S,w),c(g,P,R),c(g+1,P,R),c(g+1,S,w),_)}i(c(g,.15,.02),c(g+1,.15,.02),c(g+1,.15,.41),c(g,.15,.41),Yh);let y=[Je,u,0],v=[Je,u-.22,0];n.cap(y,c(g,u,0),c(g+1,u,0),B1),n.cap(v,c(g+1,u-.22,-.88),c(g,u-.22,-.88),Le),g%(f+1)%(f/3)===0&&(r(c(g,-.07,.54),c(g,u+.12,.08),.1,ne,6),r(c(g,.32,.23),c(g,.43,.23),.083,Vs,6,!0))}let m=(l-h)/3.5;for(let g=-3;g<=3;g++){let y=Je+g*m,v=g===2?He:ri;if(e(y,-.47,a+.467,m*.43,.179,.039,v),e(y,-.47,a+.514,m*.34,.064,.031,g===0?Vs:Sc),!o)for(let M of je)r([y+M*m*.433,-.14,a+.537],[y+M*m*.405,u+.11,a+.066],.046,zt,5),e(y+M*m*.382,-.45,a+.54,.031,.039,.032,qa)}let b=Je+l-.13,x=a-2.7;e(b,.14,x,.18,.36,.92,Le),e(b-.06,.52,x,.27,.039,.98,zt);for(let g=-5;g<=5;g++)e(b-.197,.12,x+g*.157,.03,.23,.018,qa);for(let g of je){let y=Je+g*(l+.4),v=g===1?6:4,M=Math.min(3.36,a-.89);for(let S=0;S<v;S++){let w=-1.55+M*S/v;e(y,.27+S*.105,w,.53,.078,.5*M/v,ne),e(y+g*.45,.54+S*.105,w,.026,.27,.026,He),S&&r([y+g*.45,.698+S*.105,w-M/v],[y+g*.45,.803+S*.105,w],.035,zt,5)}e(y,.23,-1.55+.5*M,.5,.23,.47*M,Le);for(let S=0;S<3;S++){let w=-.94+S*(a-1.74)/2;e(y,.37,w,.15,.056,.23,zt),e(y,.54,w,.075,.14,.085,Le),e(y,.68,w,.14,.036,.14,zt)}}}function z1(n,t){let e=Math.imul(t+13,2654435761)^Math.imul(n+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function Zh(n,t,e,i,r,o){zs(n,t,e,i,n.preview?10:18,[[0,r,ne],[.08*r,r,so],[.23*r,.92*r,zt],[.29*r,1.06*r,o],[.55*r,.91*r,o],[.78*r,.63*r,o],[.92*r,.24*r,zt],[.98*r,.17*r,zt],[1.4*r,.02*r,zt]]),n.box(t,e+1.42*r,i,.047,.069,.047,O1)}function By(n,t){let{box:e,rod:i,preview:r}=n;for(let o=0;o<Math.round(t.cityTowers);o++){let a=z1(t.citySeed,o),s=Math.floor(o/8),l=Math.floor(o%8/2),h=o%2?1:-1,u=s===0,f=8.2*t.citySpread,c=u?.5*t.cityOpenSpan+5.1:(s%2?1.4:4.5)-(s>1?4:0),d=Je+h*(c+(l+.34*a())*f)*(1+.18*s),p=-11.5-t.citySetback-s*11.1-a()*5.4,m=(1.42+1.35*a())*Math.sqrt(t.citySpread),b=-.83+t.cityLift*(.46+.88*a())-.87*s,x=(6+a()*13+s*1.21)*t.cityHeight,g=m*(.67+.21*a()),y=u&&!r?20:s<2?12:7,v=o%3===1?zt:He;if(zs(n,d,b,p,y,[[-1.38*m,.07*m,zt],[-1.13*m,.23*m,Le],[-.87*m,.34*m,Vs],[-.82*m,.41*m,Le],[-.42*m,m,ne],[-.18*m,1.29*m,zt],[-.14*m,1.36*m,Le],[0,1.36*m,ne],[.06*m,1.33*m,ne],[.06*m,.03,ne]]),u||!r&&s<3){for(let S=0;S<8;S++){let w=Math.sin(Bs*S/8)*m,_=Math.cos(Bs*S/8)*m;i([d+w*.24,b-1.13*m,p+_*.24],[d+w*1.28,b-.17*m,p+_*1.28],.08,ne,5)}let M=d+h*.83*m;e(M,b+x*.18,p,m*.29,x*.18,m*.32,vc),e(M,b+x*.36,p,m*.34,.12,m*.35,ne),e(M,b+x*.36+.39,p,m*.19,.32,m*.18,He,.04,.05)}if(o%4===3||o%5===2){e(d,b+x*.35,p,g,x*.35,g*.71,vc),e(d,b+x*.7,p,g+.17,.18,g*.74,ne),e(d,b+x*.845,p,g*.75,x*.155,g*.64,Os),e(d,b+x,p,g*.76,.13,g*.7,v),e(d,b+x+.67,p,.045,.67,.044,qa);for(let M of je)e(d+M*g*.85,b+x*.38,p+g*.71,.11,x*.38,.14,ne)}else{if(zs(n,d,b,p,y,[[0,g,Os],[.54*x,g*.88,ne],[.54*x+.22,g,Le],[.54*x+.44,g*.94,Os],[x-.7,g*.66,ne],[x-.53,g*.82,so],[x-.19,g*.82,zt],[x,g*.84,ne],[x,.03,ne]]),u||!r&&s<3)for(let M=0;M<7;M++){let S=Math.sin(Bs*M/7)*g,w=Math.cos(Bs*M/7)*g;i([d+S,b,p+w],[d+S*.69,b+x-.43,p+w*.69],.092,ne,5)}o%3!==0?Zh(n,d,b+x,p,.68*g,v):(e(d,b+x+.54*g,p,.42*g,.54*g,.42*g,He,.14,.14),e(d,b+x+1.09*g+1,p,.043,1,.043,zt))}if((u||s===1)&&o%3!==1)for(let M of je){let S=d+M*.81*m,w=p+.54*m,_=x*(.25+.34*a()),A=m*(.16+.18*a());zs(n,S,b,w,r?6:9,[[0,A,vc],[_*.77,A,ne],[_*.78+.09,A*1.15,Os],[_,A*.96,He],[_+A*.43,A*.84,zt],[_+1.1*A,.034,zt]]),r||(e(S,b+_+A+.61,w,.035,.64,.039,ri),e(S,b+_+A+1.31,w,.051,.069,.05,O1))}if(!r&&u){let M=d-h*1.12*m;e(M,b-1.1,p,.096,1.11,.088,ri),e(M,b-2.26,p,.072,.108,.076,ky)}}}function Oy(n,t,e,i,r,o){let{box:a,rod:s,face:l}=n;for(let h of je){let u=t+h*.39,f=t+h*r,c=(d,p,m=0)=>[u+(f-u)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),i+o*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,b=h>0?p:m,x=h>0?m:p;l(c(b,1),c(x,1),c(x,-1),c(b,-1),zt),l(c(b,-1,-.12),c(x,-1,-.12),c(x,1,-.12),c(b,1,-.12),Le);for(let g of je)l(c(p,g,-.13),c(m,g,-.13),c(m,g),c(p,g),ne),n.preview||s(c(p,g,-.14),c(m,g,-.14),.026,zt,4);d%3===0&&s(c(p,1),c(p,-1),.047,He,5)}for(let d of je){let p=t+h*(r-.49),m=i+d*(o-.45);a(p,e-1.14,m,.075,1.29,.078,He),s([p,e-.62,m],[p-h*.81,e+.24,m],.057,zt,5),s([p,e+.08,m],[u,e+.14,m],.07,ri,5),a(p,e-.76,m,.105,.18,.11,so)}}}function zy(n,t,e,i){let{box:r,rod:o}=n;for(let a of je)o([t+.16*a,e+.05,i+.08*a],[t+.089*a,e+.79,i],.079,Le,5),o([t+.18*a,e+1.25,i],[t+.24*a,e+.88,i+.11],.063,Lr,5);r(t,e+1,i,.16,.31,.118,Lr,.205,.127),r(t,e+1.12,i,.205,.044,.133,ne),r(t,e+1.47,i,.123,.147,.11,zt),r(t,e+1.62,i,.17,.054,.149,Lr,.117,.128)}function Vy(n,t){let{box:e,rod:i,preview:r}=n,o=-4.12,a=Je-t-2.91,s=6.77;e(a,s-.28,o,3.15,.26,2.5,Le),e(a,s-.09,o,3.23,.09,2.62,ne),e(a+2.03,s-.81,o,.89,.36,1.67,He,1.09,2.03);for(let p of je){let m=o+1.42*p;i([a+2.03,4.76,m],[a-1.81,s-.49,m],.13,zt,7),e(a+.25,s-.56,m,2.56,.097,.14,ri)}e(a,s+1.13,o-1.46,3,1.14,.81,Le,2.84,.76,.16);for(let p=0;p<3;p++){let m=a+(p-1)*1.9;if(e(m,s+1.03,o-.58,.84,1.04,.1,zt),e(m,s+.95,o-.43,.74,.95,.07,p===2?so:Sc),e(m,s+2.19,o-.41,.74,.081,.11,so),p!==2&&e(m,s+.26,o-.33,.27,.046,.038,ne),!r)for(let b of je)e(m+.74*b,s+1,o-.31,.045,1,.057,ri)}Oy(n,a,s+2.46,o,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=o+2.48+.21*p;if(e(a-1.63,s-.066-l*p,m,.663,.074,.126,ne),p%3===0)for(let b of je)e(a-1.63+b*.61,s+.27-l*p,m,.029,.31,.031,He)}for(let p of je){let m=a-1.63+p*.61;i([m,s+.58,o+2.48],[m,s+.58-l*11,o+4.79],.042,zt,6),i([m,s-.18,o+2.44],[m,s-.18-l*11,o+4.79],.097,He,5)}let h=s-.27-11*l;e(a-1.63,h,o+5.03,1.23,.19,.54,Le),e(a-2.63,h,o+3.47,.41,.19,1.62,Le),e(a-2.63,h+.19,o+3.47,.42,.038,1.62,ne),e(a-2.63,h-.27,o+1.8,.47,.31,.39,He),e(a-2.97,h+.73,o+3.51,.037,.041,1.71,zt);for(let p of[2.02,3.63,5.13])e(a-2.97,h+.45,o+p,.039,.29,.039,ri);e(a-1.67,h+.76,o+5.46,1.25,.041,.04,zt);for(let p of je)e(a-1.67+p*1.22,h+.45,o+5.46,.045,.31,.043,ri);i([a-1.63,s-.55-11*l,o+5.02],[a-.7,s-2.51,o+1.24],.139,zt),e(a-2.84,s+.37,o+2.57,.4,.034,.039,He),e(a-.19,s+.37,o+2.57,.81,.034,.039,He);for(let p of[-3.17,-2.48,-.96,.54])e(a+p,s+.186,o+2.57,.024,.184,.022,zt);zy(n,a+2.03,s,o+1.63);let u=a+1.19,f=o+3.14;e(u,s+1.46,o+1.34,.105,1.47,.11,He),e(u,s+2.91,o+2.24,.12,.128,1.4,Lr),i([u,s+1.64,o+1.34],[u,s+2.91,o+3.23],.081,zt),i([u-.18,s+2.76,f],[u+.18,s+2.76,f],.16,ri,10,!0);for(let p of je)e(u+.29*p,5.6,f,.03,3.97,.03,Fy),e(u+.31*p,1.27,f,.054,.51,.544,Xh);e(u,1.27,f,.586,.47,.498,Dy),e(u,1.27,f+.508,.16,.078,.015,Xh),e(u,1.74,f,.59,.059,.55,Xh),e(u,.62,f,.81,.14,.74,ne);let c=a+3.72;e(c,6.49,-7.7,.87,.2,3.48,Le),e(c,6.675,-7.7,.72,.04,3.21,jh),e(c,6.76,-7.1,.49,.18,1.59,zt,.55,1.25),e(c,7.06,-7.45,.44,.21,.7,Lr),e(c,7.31,-7.48,.46,.07,.74,ne),r||(e(c,7.86,-7.46,.022,.58,.031,qa),e(c+.26,8.25,-7.46,.23,.136,.026,Lr));let d=a-2.17;zs(n,d,s,-6.48,12,[[0,1.32,ne],[3.17,1.13,Os],[4.13,1.25,zt],[4.31,1.25,zt]]),Zh(n,d,s+4.31,-6.48,1.27,He)}function Hy(n,t){let{box:e,face:i}=n;e(Je,5.86,-6.92,t,.31,3.7,Le),e(Je,6.22,-3.42,t+.06,.071,.31,zt);for(let r of je){let o=(a,s,l)=>[r*(1+s),l,a/24];for(let a=0;a<24;a++)i(o(a,0,-.34),o(a+1,0,-.34),o(a+1,0,.21),o(a,0,.21),Vo),i(o(a,0,.21),o(a+1,0,.21),o(a+1,.31,.21),o(a,.31,.21),Vo),i(o(a,.31,.21),o(a+1,.31,.21),o(a+1,.31,-.42),o(a,.31,-.42),Vo),i(o(a,-1,-.32),o(a,0,-.32),o(a+1,0,-.32),o(a+1,-1,-.32),Vo);i(o(24,-1,-.42),o(24,.31,-.42),o(24,.31,.24),o(24,-1,.24),Vo),i(o(24,-1,.24),o(24,.31,.24),o(23.63,.31,.24),o(23.63,-1,.24),Vo),i(o(23.63,-1,.24),o(23.63,.31,.24),o(23.63,.31,-.42),o(23.63,-1,-.42),Vo)}}function Gy(n,t){let{box:e,face:i,rod:r}=n,o=t.outfallHeight,a=t.outfallWidth*.84,s=t.cityChannel-.53,l=s+a+.32,h=o+.2*t.outfallWidth,u=(f,c,d)=>{let p=f/24-1;return[Je+p*l,c,-5.23+1.43*p*p-6.13*d]};for(let f=0;f<48;f++){i(u(f,h,0),u(f+1,h,0),u(f+1,h,1),u(f,h,1),jh),i(u(f,o-.85,1),u(f+1,o-.85,1),u(f+1,o-.85,0),u(f,o-.85,0),He);for(let c of[0,1]){let d=h+(c?.37:0);i(u(f,o-.85,c),u(f+1,o-.85,c),u(f+1,d,c),u(f,d,c),Le),(c===1||Math.abs(f-23.5)*l/24<s-a)&&(r(u(f,d,c),u(f+1,d,c),c?.094:.061,zt,5),c||r(u(f,o-.73,c),u(f+1,o-.73,c),.058,ne,5))}}for(let f of je){let c=Je+f*s;if(e(c,o-.49,-4.25,a+.17,.29,1.87,Le),e(c,o-.21,-2.36,a+.15,.086,.081,zt),f<0||t.outfallCount>1){let p=[c-a,h,-2.32],m=[c+a,h,-2.32];i(p,m,[c+a,h+.007,-5.5],[c-a,h+.007,-5.5],jh)}else e(c,h,-4.22,a,.049,1.88,Iy);for(let p of je){let m=c+p*(a+.091);e(m,o-.16,-3.32,.105,.62,1.05,ne),e(m,o+.48,-3.32,.12,.067,1.14,zt),e(m,o-.01,-2.23,.083,.31,.045,Vs)}if(e(c+f*(a+.18),o-.12,-6.87,.13,.66,3.08,ne),e(c+f*(a+.18),o+.58,-6.87,.17,.058,3.14,zt),e(c,o+.05,-9.99,a+.23,.68,.32,He),e(c,o+.64,-9.99,a+.31,.089,.43,zt),e(c,h+.23,-9.64,.55,.153,.072,Sc),!n.preview)for(let p of je)e(c+p*.72,h+.23,-9.61,.028,.159,.074,Vs)}}function Wy(n,t,e,i){let{box:r,face:o,rod:a,preview:s}=n,l=t.outfallCount>0,h=i-.51,u=e+.72,f=(d,p,m)=>{let b=d*Math.PI/36;return[Je+u*Math.cos(b),.16+Math.max(.15,h-.46)*Math.sin(b)+p,m]},c=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=f(d,0,c),m=f(d+1,0,c);o(m,p,[p[0],h,c],[m[0],h,c],Le),o(f(d,0,c-1.1),f(d+1,0,c-1.1),m,p,He);for(let b of[0,.31])a(f(d,b,c+.03),f(d+1,b,c+.03),b?.064:.148,b?zt:ne,6);if(d%3===1){let b=f(d,.18,c+.08);r(...b,.065,.078,.036,so)}}if(r(Je,h-.08,c-.57,u,.096,.61,zt),r(Je,h-.28,c-.57,u,.12,.6,Le),!l){r(Je,h*.49,c-.84,u,h*.53,.31,Le);for(let d=-5;d<=5;d++){let p=Je+d*u/5.6;r(p,h*.48,c-.5,.137,h*.52,.11,ri,.046,.054),s||r(p+.047,h*.41,c-.374,.018,h*.46,.021,zt)}for(let d of je){let p=Je+d*u*.61;r(p,2.16,c-.48,.32,1.81,.059,He),r(p,2.57,c-.39,.047,1.22,.028,so),r(p,.91,c-.38,.38,.34,.084,zt),r(p,.91,c-.282,.31,.23,.025,Sc)}}}function qy(n,t,e,i){let{box:r,rod:o,face:a,preview:s}=n,l=Math.max(1.64,i-.79);for(let h of je){let u=Je+h*(e+.88);r(u,l*.5,-4.21,.77,l*.5+.29,1.39,Cy),r(u,-.02,-3.82,1.02,.54,1.09,Yh),r(u,.45,-3.65,1.16,.23,1.28,ne),r(u,l*.54,-2.8,.72,l*.48,.39,Le,.86,.49);for(let v of je){let M=u+v*.74;r(M,l*.49,-2.53,.122,l*.5,.18,ne,.21,.23,.124*v),r(M,l-.57,-2.42,.218,.051,.26,zt)}r(u,l-.69,-3.2,.86,.63,.78,He,1.66,1.08),r(u,l+.054,-3.22,1.72,.105,1.18,ne);let f=h>0?2:3,c=f*.9,d=u+h*(c+.77),p=l*(h>0?.31:.49),m=.51;r(d,m-.14,-4.14,c+.22,.18,1.62,Le),r(d,m+.033,-4.14,c+.29,.069,1.73,ne),r(d,-.32,-4.14,c*.46,.46,.67,He,c+.15,1.51,-h*.03),r(d,-.83,-4.14,c*.47,.057,.69,zt);for(let v of je){let M=d+v*(c-.19);o([M-v*c*.46,-.76,-3.45],[M,m,-2.58],.088,zt,6),o([M-v*.76,-.42,-3.45],[M,m,-2.58],.048,ri,6)}r(d,p+1.1,-4.06,c+.33,.12,1.59,Le),r(d,p+1.25,-4.06,c+.33,.039,1.59,zt),zs(n,d+h*.45,p+1.22,-4.1,12,[[0,.99,ne],[.16,.96,Os],[.91,.96,ne],[1,.97,ne]]),Zh(n,d+h*.45,p+2.2,-4.1,1.08,h<0?zt:He);for(let v=0;v<f;v++){let M=u+h*(1.65+v*1.73),S=z1(t.citySeed,100+h*7+v),w=p;if(r(M,(w+1.05+m)*.5,-4.32,.885,(w+1.05-m)*.5,1.07,He),r(M,(w+1+m)*.5,-3.24,.85,(w+1-m)*.5,.051,vc),r(M-h*.81,(w+1+m)*.5,-3.14,.07,(w+1-m)*.5,.11,ne),r(M,m+.39,-2.47,.84,.021,.032,zt),r(M-h*.84,m+.21,-2.47,.024,.21,.025,ri),r(M,w-.57,-3.03,.9,.071,.57,ne),r(M,w+.98,-3.64,.887,.091,1.03,zt),r(M,w+.84,-2.66,.26,.037,.048,so),r(M,w+.17,-2.53,.87,.036,.038,qa),r(M-.84*h,w-.19,-2.53,.04,.39,.04,ri),S()<.61){let _=S()<.47?Lr:He,A=[M-.82,w+.87,-3.19],P=[M+.82,w+.87,-3.19];a([M-.82,w+.54,-2.42],[M+.82,w+.54,-2.42],P,A,_),r(M,w+.49,-2.42,.82,.06,.047,_),s||r(M-.47,w+.46,-2.37,.13,.054,.03,ne)}else{o([M-.83,w+.73,-2.74],[M+.83,w+.73,-2.74],.019,Ly,4);for(let _=0;_<4;_++){let A=.13+S()*.16;r(M-.58+.37*_,w+.73-A,-2.73,.13,A,.022,_===1?Lr:ne)}}}let b=Je+h*Math.min(e+.81,t.cityChannel-.01),x=Je+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),g=(v,M)=>[x,M,v];r(b,.06,-.98,.29,.18,.29,Yh),o([b,-.41,-.98],[b,.77,-.98],.48,Le,12,!0),o([b,.71,-.98],g(-1.84,1.27),.28,zt,12,!0),o(g(-1.84,1.17),g(-1.84,l+.19),.247,zt,12,!0),o(g(-1.84,l+.16),g(-2.23,l+.53),.251,zt,12,!0),o(g(-2.23,l+.53),g(-4.61,l+.53),.251,zt,12,!0);let y=t.outfallCount?t.cityChannel-.53:e-.55;o(g(-4.6,l+.53),[Je+h*y,l+.53,-4.6],.264,zt,12,!0);for(let v=0;v<=5;v++){let M=1.16+(l-1.07)*v/5;o(g(-1.84,M-.067),g(-1.84,M+.068),.304,v===3?Lr:ne,10,!0),o(g(-1.84,M),[u,M,-2.74],.058,ri,5)}if(o([b,.52,-.98],[b,.64,-.98],.51,Vs,12,!0),!s){let v=u+h*.6;for(let M of je)r(v+M*1.11,l-1.37,-5.31,.047,1.56,.048,zt);r(v,l-1.29,-5.31,1.11,1.29,.024,Ny),r(v,l-2.63,-5.31,1.27,.083,.16,ne)}}}function V1(n,t){let e=.5*t.cityOpenSpan,i=t.outfallCount?t.outfallHeight:6.48;Uy(n,t),By(n,t),Wy(n,t,e,Math.max(1.59,i)),qy(n,t,e,i),t.outfallCount&&Gy(n,t),(!t.outfallCount||t.riverEnabled)&&Hy(n,e),Vy(n,e)}var Xa=2*Math.PI,ao=[-1,1],ar=-.72,wc=0,Hs=32,Gs=33,Jh=34,Ke=35,_c=36,hn=37,Ho=38,Xy=39,Kh=40,q1=41,H1=42,Yy=43,X1=44,Y1=45,j1=46,Qh=47,$h=48,jy=49,Zy=50,Ac=52,Ws=53,Jy=54,Ky=55,$y=64;function G1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function W1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function Qy(n,t){function e(s,l,h,u,f){let c=f===wc?4:5.125,d=f===wc?.84:f;n(s,l,h,c,d),n(s,h,u,c,d)}function i(s,l,h,u,f,c,d,p=u,m=c,b=0){let x=(g,y)=>[s+(y?b:0)+(g===0||g===3?-1:1)*(y?p:u),l+(y?f:-f),h+(g<2?1:-1)*(y?m:c)];for(let g=0;g<4;g++){let y=(g+1)%4;e(x(g,!1),x(y,!1),x(y,!0),x(g,!0),d)}e(x(0,!0),x(1,!0),x(2,!0),x(3,!0),d),e(x(0,!1),x(3,!1),x(2,!1),x(1,!1),d)}function r(s,l,h,u,f=t?5:8,c=!1){let d=W1([l[0]-s[0],l[1]-s[1],l[2]-s[2]]),p=W1(G1(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=G1(d,p);function b(x,g){let y=h*Math.cos(g*Xa/f),v=h*Math.sin(g*Xa/f);return[x[0]+p[0]*y+m[0]*v,x[1]+p[1]*y+m[1]*v,x[2]+p[2]*y+m[2]*v]}for(let x=0;x<f;x++){let g=b(s,x),y=b(s,x+1),v=b(l,x+1),M=b(l,x);e(g,y,v,M,u),c&&(n(s,y,g,5.125,u),n(l,M,v,5.125,u))}}function o(s,l,h,u,f,c){i(s,l,h,u+.048,f+.048,.061,Ke),i(s,l,h+.069,u,f,.014,c)}function a(s,l,h,u){n(s,l,h,5.125,u)}return{box:i,face:e,rod:r,light:o,cap:a,preview:t}}function tM({box:n,rod:t,light:e,preview:i},r){let o=ic(r),a=r.citySeed|0,s=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296);for(let l=0;l<Math.round(r.cityTowers);l++){let h=Math.floor(l/10),u=l%10,f=[1,2,0,3,4][Math.floor(u/2)]??0,c=u%2?1:-1,d=o?2.16:1,p=ar+((f+.5)*c+s()*.23-.115+.48*(h%2))*5.27*r.citySpread*d,m=(-12.8-h*6.3+s()*1.19)*d-r.citySetback,b=(1.46+s()*.82)*r.citySpread*d,x=(1.55+.85*s())*d,g=r.cityLift,y=-.4+g*(.84+.51*s()),v=(f===0&&h===0?.54:1)*r.cityHeight*(o?1.71:1),M=y+(8.7+h*3.2+s()*(11+h*3))*v,S=l%3===1?Y1:X1,w=[Kh,q1,H1,Yy][Math.floor(s()*4)]??Kh,_=m+x,A=M-(1.1+3.6*s())*v,P=(s()-.5)*b*.62;n(p,(y+A)/2,m,b,(A-y)/2,x,w);let R=w===H1?.27*c:0;if(n(p+P,(A+M)/2,m,b*.66,(M-A)/2,x*.88,w,b*(.66-Math.abs(R)),x*.88,R*b),n(p,A,m,b+.14,.11,x+.14,hn),n(p+P+R*b,M,m,(.71-Math.abs(R))*b,.146,x*.91,Ke),n(p-b*.76,(A+y)/2,_,.13,(A-y)/2,.14,Ke),l%3!==2&&e(p-b*.76,(A+y)/2,_+.13,.038,(A-y)*.43,S),l%4===0||h<2){let T=Math.max(1,Math.floor((A-y)/(o?8.2:4.8)));for(let E=1;E<T;E++){let C=y+(A-y)*E/T;n(p,C,m,b+.12,.079,x+.14,Ke),E%3===1&&n(p,C-.084,_+.11,b*.91,.027,.029,S)}if(n(p+.49*b,M+.34,m,.23*b,.34,.65*x,Ws),n(p+P,M+.77,m,.098,.77,.098,Ke),n(p+P,M+1.58,m,.09,.1,.09,$h),!i&&(n(p+.14*b,M+.65,m-.41,.054,.65,.054,hn),n(p-.5*b,A+.57,m+.54*x,.32,.52,.31,Gs),h<2&&l%3===1)){let E=p+P+R*b;t([E,M+.16,m],[E,M+3.06,m],.058,hn,5),n(E,M+2.13,m,.33,.46,.13,Ws),n(E,M+3.12,m,.085,.074,.09,$h)}}if(g>0){n(p,y-.49,m,b*.48,.92,x*.48,Gs,b+.28,x+.28),n(p,y+.41,m,b+.31,.13,x+.31,Ke),n(p,y+.54,m,b+.29,.061,x+.29,S),n(p,y-1.56,m,b*.42,.14,x*.41,Ke),n(p,y-1.7,m,b*.37,.034,x*.37,Ac);for(let T of ao){let E=p+T*b*.77;if(n(E,y-.43,m,b*.21,.72,x*.53,Ke,b*.35,x*.62),n(E,y-1.16,m,b*.19,.048,x*.47,Ac),!i&&h<3){n(E,y-1.81,m,.049,.63,.049,hn),n(E,y-2.43,m,.055,.073,.055,Qh);for(let C of ao)t([E,y-.97,m+C*x*.49],[p+T*b*1.03,y+.49,m+C*x],.076,hn,5),n(E,y-.51,m+C*x*.57,.21*b,.29,.081,Ws)}}}}}function eM({box:n,rod:t,light:e,preview:i},r,o){let a=ar+o*r.cityChannel,s=ar+o*3.23,l=6.12*r.cityWorks,h=-r.depth-.38,u=o===-1?X1:Y1;if(r.cityWorks>0){let f=a+o*2.47;n(f,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,wc),n(f,.04,2.44,2.49,.36,6,Hs),n(f,.41,2.44,2.57,.08,6.04,Jh),n(a-o*.113,.28,2.44,.039,.032,6,u),n(a+o*3.48,l*.5,2.29,2.35,l*.5,5.67,Hs),n(a+o*3.48,l,2.29,2.41,.16,5.77,Gs);let c=Math.max(1,Math.floor(l/1.93));for(let x=0;x<c;x++){let g=.67+l*(x+.9)/c;n(a+o*1.37,g,2.31,1.13,.095,5.48,Ke),n(a+o*.19,g+.021,2.31,.08,.08,5.5,hn);for(let y=0;y<6;y++){let v=-2.04+1.82*y;n(a+o*1.1,g-.83,v,.063,.45,.64,y%3===0?Ws:q1),n(a+o*.21,g+.36,v,.042,.36,.04,Ke),(2*x+y+o)%4!==0&&n(a+o*.34,g-.097,v,.093,.021,.71,u),(x+y)%3===0&&n(a+o*.091,g+.021,v,.021,.081,.47,Ho),i||t([a+o*.31,g-.11,v],[a+o*1.17,g-.72,v],.061,Ke,4)}n(a+o*.21,g+.69,2.24,.051,.042,5.44,hn)}let d=Math.max(.66,(r.cityChannel-2.64)*.53),p=ar+o*(2.63+d);n(p,3.22,-2.94,d,3.2,.29,Hs),n(s,3.31,-2.41,.48,3.09,.31,Gs),n(s,6.52,-2.48,.67,.21,.52,hn),e(s,3.59,-2.08,.091,2.13,u);for(let x of ao)n(s+x*.35,3.36,-2.07,.046,2.92,.094,Ke);for(let x=0;x<6;x++)n(s,1.14+.85*x,-2.07,.47,.043,.062,Ke),i||n(s+o*.39,1.14+.85*x,-1.97,.053,.068,.039,hn);let m=a+o*1.54,b=l*.51+5.56;n(m,6.45,-4.76,2.22,2.34,1.57,Gs),n(m,b,-4.65,1.93,2.6,1.32,Kh),n(m,b+2.61,-4.65,2.09,.11,1.48,hn),n(m,b+2.52,-3.13,2.1,.06,.04,u),n(m,b+2.97,-4.38,.95,.37,.64,Ws),n(m-o*.86,b+3.76,-4.75,.48,1.04,.46,_c),n(m-o*.86,b+4.73,-4.75,.49,.071,.47,$h);for(let x of ao)n(a+o*.61+.24*x,4.28,-1.86,.027,3.76,.047,hn);for(let x=0;x<25;x++)n(a+o*.61,.64+x*.307,-1.84,.26,.024,.04,Ho);if(o===-1){n(ar,3.12,-3.31,2.74,3.21,.32,Hs),n(ar,6.33,-3.25,2.78,.073,.17,Ho),n(ar,6.06,-2.96,2.74,.065,.043,Ky);for(let x=0;x<7;x++)n(ar-2.54+x*.845,3.29,-2.89,.048,2.67,.086,Ke)}}for(let f=0;f<Math.round(r.cityPipes);f++){let c=s+o*(.71+.36*f),d=6.8+(.77+.36*f)*r.cityWorks,p=f%2?.12:.19;t([c,.24,-1.82],[c,d,-1.82],p,_c,12,!0),t([c,d,-5.4],[c,d,-1.78],p,_c,12,!0);for(let m=0;m<=4;m++){let b=.52+(d-.52)*m/4;t([c,b-.057,-1.82],[c,b+.057,-1.82],p+.047,m===3?Ho:hn,10,!0)}f%2===0&&n(c,d+.06,-1.68,.06,.091,.08,Qh)}for(let f=o<0?0:1;f<Math.round(r.citySigns);f+=2){let c=Math.floor(f/2),d=-1.02+2.24*c,p=a+o*(.23+.2*(c%2)),m=4.85+Math.sin(f*2.73)*1.4+c*.51,b=.41+.14*(f%3),x=1.34+.45*(f%2);n(p+o*.49,m*.5,d-.29,.082,m*.52,.094,Ke);for(let g of ao)n(p,m+x*.71*g,d-.22,b+.19,.054,.043,hn);n(p,m,d,b+.097,x+.124,.14,Ke),n(p,m,d+.16,b,x,.026,f%3===0?Zy:jy),n(p+b*o,m,d+.211,.026,x,.027,u),n(p,m-x,d+.22,b,.031,.024,u);for(let g of ao)n(p+(b+.081)*g,m,d+.014,.031,x*.92,.16,hn);if(c===0)for(let g=0;g<3;g++){let y=s+o*(1.04+.37*g),v=M=>[p+M*(y-p),m+x+M*(7.5-m-x)-4*M*(1-M)*(1.2+g*.33),d-.28-M*1.86];for(let M=0;M<9;M++)t(v(M/9),v((M+1)/9),.022,Xy,4)}}}function nM({box:n,rod:t,preview:e},i,r=0){let o=i.outfallWidth*.5,a=i.outfallHeight;for(let s=r;s<Math.round(i.outfallCount);s++){let l=s%2?1:-1,h=ar+l*(i.cityChannel-.53),u=-.27+Math.floor(s/2)*2.18,f=d=>[h+l*d,a,u],c=e?12:24;t(f(0),f(3.41),o+.045,_c,c,!0),t(f(-.025),f(.087),o+.093,hn,c,!0),t(f(-.027),f(-.026),o,Jy,c,!0);for(let d of[.19,1.26,2.48,3.32])t(f(d),f(d+.089),o+.085,Ho,c,!0);if(!e)for(let d=0;d<10;d++){let p=d*Xa/10,m=Math.sin(p)*(o+.054),b=Math.cos(p)*(o+.054);n(h-.032*l,a+m,u+b,.028,.024,.023,Ke)}if(!ic(i)){if(n(h+l*2.01,a-o-.15,u,1.42,.098,o+.25,Gs),a<5.7)n(h+l*2.19,a*.5-.25,u,.36,a*.5+.25,.41,Hs);else{n(h+l*2.07,a+1.57,u,1.43,.168,o+.27,Ke),n(h+l*2.07,a+1.73,u,1.51,.067,o+.31,hn),n(h+l*2.07,a-o-.31,u,1.07,.096,o+.13,Ke);for(let p of ao){n(h+l*1.4,a+.58,u+p*(o+.19),.061,1.04+o,.064,hn),n(h+l*2.72,a+.58,u+p*(o+.19),.061,1.04+o,.064,hn);let m=u+p*(o+.24);n(h+l*2.06,a+2.32,m,1.45,.038,.031,hn);for(let b of[.67,1.38,2.07,2.69,3.43])n(h+l*b,a+2.06,m,.029,.28,.031,Ke);n(h+l*2.04,a-o-.37,u+p*o,.86,.06,.058,Ac),e||(t([h+l*1.39,a-o-.21,m],[h+l*2.73,a+1.56,m],.05,hn,5),t([h+l*2.73,a-o-.21,m],[h+l*1.39,a+1.56,m],.048,Ke,5),n(h+l*3.04,a+1.56,m,.32,.063,.039,Ho),n(h+l*1.08,a+1.56,m,.43,.059,.039,j1))}let d=h+l*2.08;n(d,a+2.04,u,.59,.26,o+.04,Ws),n(d,a+2.34,u,.61,.055,o+.09,Ke),n(d,a-o-.42,u,.84,.035,.48*o,Ac)}n(h+l*.58,a+o+.12,u,.122,.063,.082,Qh)}}}function iM({box:n,face:t,rod:e,preview:i},r){let o=r.barrelScale;for(let[s,{x:l,y:h,z:u}]of jf(r).entries()){let x=function(g,y,v){return[l+o*v*Math.sin(Xa*g/m),h+o*y,u+o*v*Math.cos(Xa*g/m)]};var a=x;let f=s%2?1:-1,c=-r.depth-.3,d=Math.max(.04,h-.13*o);if(n(l,(c+d)/2,u,.54*o,(d-c)/2,.49*o,wc),n(l,d-.23*o,u,.567*o,.24*o,.516*o,Hs),n(l,h-.098*o,u,.638*o,.058*o,.526*o,Ho),n(l,h-.025*o,u,.65*o,.025*o,.528*o,Jh),n(l,h-.077*o,u+.527*o,.09*o,.025*o,.015*o,j1),r.cityWorks>0){let g=ar+f*(r.cityChannel+.47),y=Math.abs(l-g)*.5;y>.65*o&&n((l+g)/2,h-.081*o,u,y,.078*o,.374*o,Jh)}let p=$y+4*s,m=i?16:32,b=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[g,[y,v,M]]of b.entries()){let S=b[g+1];if(!S)break;let[w,_]=S;for(let A=0;A<m;A++)t(x(A,y,v),x(A+1,y,v),x(A+1,w,_),x(A,w,_),M)}if(e([l,h+.675*o,u],[l,h+.699*o,u],.286*o,p+3,m,!0),!i)for(let g=0;g<6;g++){let y=2.37*g+s;e([l+.09*o*Math.sin(y),h+.7*o,u+.08*o*Math.cos(y)],[l+.239*o*Math.cos(y),h+(.72+.14*(g%3)/2)*o,u+.22*o*Math.sin(y)],.045*o,p+2,6,!0)}}}function Z1(n,t,e=!1){if(!n.cityBasin&&!n.citySluice&&!n.cityTowers&&!n.cityWorks&&!n.citySigns&&!n.cityPipes&&!n.outfallCount&&!n.barrelCount)return;let i=Qy(t,e);if(n.cityBasin>0?V1(i,n):tM(i,n),ic(n))U1(i,n);else for(let r of ao)eM(i,n,r);nM(i,n,n.cityBasin>0?2:0),iM(i,n)}function oi(n){function t(i,r,o,a,s){n(i,r,o,5.125,s),n(i,o,a,5.125,s)}function e(i,r,o,a,s,l,h,u=!1){if(a<=0||s<=0||l<=0)return;let f=i-a/2,c=i+a/2,d=r-s/2,p=r+s/2,m=o+l/2,b=o-l/2;if(t([f,d,m],[c,d,m],[c,p,m],[f,p,m],h),t([c,d,b],[f,d,b],[f,p,b],[c,p,b],h),t([f,d,b],[f,d,m],[f,p,m],[f,p,b],h),t([c,d,m],[c,d,b],[c,p,b],[c,p,m],h),t([f,p,m],[c,p,m],[c,p,b],[f,p,b],h),t([f,d,b],[c,d,b],[c,d,m],[f,d,m],h),u){let x=p-.014;n([f+.004,x,m-.004],[c-.004,x,m-.004],[c-.004,x,b+.004],4,.74),n([f+.004,x,m-.004],[c-.004,x,b+.004],[f+.004,x,b+.004],4,.74)}}return{face:t,block:e}}var Go=114,J1=115,Wo=116,si=117,tu=118,co=119;function eu(n,t,e,i,r,o,a,s=!1){let{block:l}=oi(n),h=wt+t*(i-.25),u=s?si:102,f=Math.max(a+.084,Math.min(-.32,r-1.53));if(r-f<.23)return;let c=o?5:s?8:10,d=o?4:6;for(let x of[-1,1]){let y=function(M,S){let w=Math.cos(M),_=Math.sin(M),A=h+t*.313*(1-w);return Array.from({length:d},(P,R)=>{let T=R*pt/d,E=[w*Math.cos(T),-t*_*Math.cos(T),Math.sin(T)],C=[A+.034*E[0],S+.034*E[1],g+.034*E[2]];return{n:E,v:C}})};var b=y;let g=e+x*.334,v=y(0,f);for(let M=0;M<=c+1;M++){let S=Math.PI*Math.min(M,c)/c,w=y(S,M>c?r:r+.36+Math.sin(S)*.313);for(let _=0;_<d;_++){let A=(_+1)%d,P=v[_],R=w[_],T=w[A],E=v[A];n(P.v,R.v,T.v,5.125,u,P.n,R.n,T.n),n(P.v,T.v,E.v,5.125,u,P.n,T.n,E.n)}v=w}l(h+t*.376,r+.027,g,.14,.055,.14,s?tu:103),l(h+t*.11,f,g,.3,.068,.071,u)}let p=Math.max(1,Math.round((r-f-.08)/.29)),m=(r-f-.08)/p;for(let x=0;x<p;x++)l(h,r-(x+.56)*m,e,.1,.048,.676,u)}function rM(n,t,e){for(let i=0;i<t.seats;i++){let r=i%2?1:-1,o=r>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),a=Ut+t.service+(t.length-t.service)*(Math.floor(i/2)+.5)/o,s=wt+r*(t.half+t.deck*.59),l=Is(n,[s,t.edge-.05,a],r>0?0:Math.PI,1),h=2.36+.12*Math.sin(i*17),u=Math.min(1.57,t.deck*.39);le(l,[0,0,0],[0,h+.09,0],.033,si),Qt(l,[0,0,0],[[0,.23,si],[.12,.18,si],[.19,0,si]],8);let f=e?12:24,c=(d,p,m)=>{let b=d*pt/f+i*.54;return[u*p*Math.cos(b),h-m,u*p*Math.sin(b)]};for(let d=0;d<f;d++){let p=Math.floor(d/(f/12))%2?co:Wo,m=M=>!e&&M%2?.047:0,b=c(d,.48,.112+m(d)*.33),x=c(d+1,.48,.112+m(d+1)*.33),g=c(d+1,1,.52+m(d+1)),y=c(d,1,.52+m(d));l([0,h,0],x,b,p),l(b,x,g,p),l(b,g,y,p);let v=c(d,.99,.655+m(d)*1.62);l(y,g,v,p),l(g,c(d+1,.99,.655+m(d+1)*1.62),v,p)}for(let d of[-1,1]){let p=d*.63;ut(l,[-.37,.36,p],.64,.05,.322,Wo),ut(l,[.54,.575,p],.36,.05,.322,co,-.65),ut(l,[.7,.764,p],.107,.044,.257,Wo,-.65),ut(l,[-.55,.418,p],.13,.014,.331,co);for(let m of[-.76,.31])ut(l,[m,.178,p],.033,.186,.281,si,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let b=p+m;le(l,[-1.02,.36,b],[.26,.36,b],.027,si),le(l,[.26,.36,b],[.847,.8,b],.027,si)}}}}function oM(n,t,e,i){let{block:r}=oi(n),o=no(n,5.125),a=Ut+t.service,s=t.end-a;if(s<.4)return;let l=Math.ceil(s/2.33);for(let h of[-1,1]){let u=wt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),f=t.edge-.05+e;for(let c=0;c<=l;c++){let d=a+.08+(s-.16)*c/l;le(o,[u,t.edge-.084,d],[u,f,d],.044,si),i||r(u,t.edge-.035,d,.17,.058,.17,si)}le(o,[u,f,a],[u,f,t.end],.049,co,8),e>.28&&le(o,[u,f-e*.45,a],[u,f-e*.45,t.end],.033,si),r(u,t.edge+.008,a+s*.5,.075,.133,s,co)}}function sM(n,t,e,i){let{block:r}=oi(n),o=no(n,5.125),a=t.stepRun/i,s=Math.min(.235,(t.edge+e-t.rise)/(i+1)),l=Math.min(2.68,t.half*.89),h=wt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<i;d++){let p=t.edge-(d+1)*s,m=t.end-(d+.5)*a;r(h,(p-e)*.5,m,l,p+e,a,Go,!0),r(h,p-.015,m-a*.5+.021,l+.003,.039,.061,co)}let u=h-l*.5+.118,f=[u,t.edge+.81,t.end+.106],c=[u,t.edge+.81-s*i,t.end-a*(i-.5)];for(let d of[f,c])le(o,[d[0],d[1]-.836,d[2]],d,.034,si);le(o,f,c,.042,si)}function aM(n,t,e){let{face:i}=oi(n),{radius:r,half:o,edge:a,end:s,coping:l}=t,h=Math.min(l,t.apron),u=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function f(p,m,b,x){return u.map(([g,y])=>[p+b*(g===1?l:g),a+y,m+x*(g===1?h:g)])}function c(p,m){for(let x=1;x<p.length;x++)i(p[x-1],m[x-1],m[x],p[x],J1);let b=([x,,g])=>[x,a-.014,g];n(b(p[5]),b(m[5]),b(m[6]),4,.74),n(b(p[5]),b(m[6]),b(p[6]),4,.74)}for(let p of[-1,1]){let m=wt+p*o,b=f(m,Ut+r,p,0),x=f(m,s-r,p,0);p>0?c(b,x):c(x,b)}if(c(f(wt+o-r,s,0,1),f(wt-o+r,s,0,1)),!r)return;let d=Math.max(3,Math.ceil(Math.sqrt(r)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let b=wt+p*o,x=m>0?s:Ut,g=a-.047,y=([S,,w])=>[S,e,w],v=[0,0,0],M=[];for(let S=0;S<=d;S++){let _=(p===m?S:d-S)*Math.PI/(2*d),A=p*Math.cos(_),P=m*Math.sin(_),R=[b+r*(A-p),g,x+r*(P-m)],T=f(R[0],R[2],A,P);S&&(n([b,g,x],v,R,5.125,Wo),n([b,g-.014,x],[v[0],g-.014,v[2]],[R[0],g-.014,R[2]],4,.74),i(v,y(v),y(R),R,Go),c(M,T)),M=T,v=R}}}function cM(n,t,e){let{block:i}=oi(e);if(n.riverEnabled||t.channel||t.indoor&&n.hallBack||n.region==="Power station")return;let r=t.half+t.deck;if(t.indoor||n.resortWeir<=t.edge){i(wt,(t.edge-8)/2,Ut-.58,r*2,t.edge+8,1.16,Go,!0);return}let o=Math.min(2.95,t.half),a=n.resortWeir;i(wt,(a-8)/2,Ut-1.26,o*2,a+8,2.44,Go,!0),i(wt,a-.002,Ut-.67,o*2+.13,.111,1.63,si),i(wt,a-.139,Ut+.068,o*2+.13,.12,.15,co),i(wt,a*.5-.205,Ut-.005,o*2-.25,a-.03,.084,tu);for(let s of[-1,1]){let l=r-o;for(let h=0;h<3;h++){let u=wt+s*(o+(h+.5)*l/3),f=a*(1-h*.288);i(u,(f-8)/2,Ut-1.12,l/3,f+8,2.23,Wo,!0),i(u,f+.057,Ut-1.12,l/3+.13,.143,2.35,J1),i(u,f-.106,Ut,l/3,.146,.047,co)}}}function K1(n,t,e=!1){let i=oc(n),{half:r,length:o,end:a,rise:s,edge:l,deck:h,apron:u}=i,{face:f,block:c}=oi(t),d=Ut+o*.5,p=-n.depth,m=p-.04,b=wt-r,x=wt+r,g=A=>[[b,p+s+A,a],[x,p+s+A,a],[x,p+A,Ut],[b,p+A,Ut]];f(...g(.036),Go);let[y,v,M,S]=g(0);t(y,v,M,4,.74),t(y,M,S,4,.74);let w=l-.053,_=r+h;cM(n,i,t);for(let A of[-1,1]){let P=wt+A*r,R=P+A*h*.5;c(R,(w+m)*.5,d,h,w-m,o,Go,!0),c(R,w-.029,d,h-.012,.07,o-.003,Wo),i.grate>0&&c(P+A*(i.coping+i.grate*.5+.025),w,d,i.grate,.03,o,tu)}c(wt,(w+m)*.5,a+u*.5,_*2,w-m,u,Go,!0),c(wt,w-.026,a+u*.5,_*2-.013,.067,u-.003,Wo),aM(t,i,p),n.resortSteps&&sM(t,i,n.depth,Math.round(n.resortSteps)),n.resortRail&&oM(t,i,n.resortRail,e),i.seats&&rM(t,i,e);for(let A of[-1,1])for(let P of Zf(n,i,A).places){let R=p+s*(P+.37)/o+.036;eu(t,A,Ut+P,r,l,e,R,!0)}return i}var sn=100,Ii=101,ai=102,Li=103,nu=104,lM=105,$1=106,lo=107,hM=108,Ya=109,Q1=110,uM=111,tp=112,fM=113;function dM(n,t,e,i){let{block:r,face:o}=oi(t),{hallHeight:a,hallDeck:s,hallWidth:l,hallLength:h}=n,u=h*n.hallPassages,f=Math.min(n.hallBeam,e*.36),c=Math.min(e-f*1.5,h-f),d=s+Math.min(a-s-.48,3.35+n.hallArch*1.62),p=Math.min(n.hallArch*c*.51,d-s-1.9),m=n.hallBack&&!n.riverEnabled,b=Math.min(2.85,l-.1);if(m){r(wt,-1.32,Ut-1.78,l*2,15.32,2.78,sn,!0),r(wt,2.6,Ut-.335,l*2-.04,7.12,.14,hM),r(wt,6.356,Ut-.93,b*2,.115,2.06,ai),r(wt,6.216,Ut+.001,b*2+.08,.179,.16,Li),r(wt,6.128,Ut+.025,b*2-.04,.036,.127,uM),r(wt,6.84,Ut-2.22,l*2,1.17,.26,Ya),r(wt,6.72,Ut-2.06,b*2-.21,.056,.07,Q1);let x=Math.min(a,7.26);r(wt,x+.19,Ut-1.31,l*2,.38,2.82,Ii),r(wt,x+.02,Ut+.04,l*2+.03,.064,.16,lo),n.hallCeiling===1&&r(wt,(a+x)/2,Ut-.64,l*2,a-x,1.31,sn);for(let g of[-1,1]){let y=wt+g*l,v=l-b;r(y-g*v*.5,6.49,Ut-.87,v,.31,1.85,sn),r(y-g*.12,2.9,Ut-.19,.24,6.74,.38,lo),r(y-g*.12,2.9,Ut+.02,.05,6.67,.056,ai),v>.48&&r(y-g*v*.5,(x+6.4)*.5,Ut-.96,v,x-6.4,1.82,sn)}}for(let x of[-1,1]){let g=wt+x*l,y=g+x*f*.5,v=y+x*c*.5,M=e-c-f*.5,S=Ut-u*.5,w=(a+s)*.5;r(g+x*e*.5,(s-9)/2,S,e,s+9,u,sn,!0),r(v,a-.11,S,c+.04,.24,u,Ya),r(g,(a-9)/2,S,f-.025,a+9,u,Ya),r(y+x*(c+M*.5),w,S,M,a-s,u,Ya),r(v,w,Ut-u,c+.18,a-s,.25,Li);for(let _=0;_<n.hallPassages;_++){let A=Ut-_*h+.018,P=A-.48,R=d-.002;if(r(v,(a+d)/2,(A+P)*.5,c+.02,a-d,.48,sn),p>.01){let E=i?6:14;for(let C=0;C<E;C++){let I=Math.PI*C/E,L=Math.PI*(C+1)/E,k=v-c*.5*Math.cos(I),D=v-c*.5*Math.cos(L),F=R-p*(1-Math.sin(I)),U=R-p*(1-Math.sin(L)),N=d+.008;o([k,F,A],[D,U,A],[D,N,A],[k,N,A],sn),o([k,F,P],[k,N,P],[D,N,P],[D,U,P],Ya),o([k,F,P],[D,U,P],[D,U,A],[k,F,A],lo)}}let T=A-.36*h;r(v,d+.1,T,c+.064,.25,.28,Li),r(v,d-.06,T,c*.56,.08,.152,Q1);for(let E of[-1,1])r(v+E*(c*.5-.038),s+.15,A-h*.5,.095,.29,h-.035,lo),i||r(v+E*(c*.5-.025),s+1.09,A-h*.5,.084,.046,h-.022,ai)}}}function ep(n,t,e=!1){if(n.resortEnabled&&K1(n,t,e),n.hallBypass||!n.hallBays)return;let{face:i,block:r}=oi(t),o=Math.round(n.hallBays),a=n.hallLength,s=n.hallHeight,l=n.hallDeck,h=n.hallWidth,u=n.hallBeam,f=Math.min((a-u)*.63*n.hallArch,s-l-.82),c=Math.round(n.hallAisles),d=2.5+c*a,p=Ut+o*a,m=(Ut+p)/2,b=h+d,x=o*a,g=a*.48,v=f*(1-Math.sqrt(1-Math.min(1,g/(a-u))**2))>.21,M=9;function S(A,P,R,T,E,C){r(A,(P-M)/2,R,T,P+M,E,C,!0)}if(S(wt,-n.depth+.014,m,b*2+.2,x+.2,sn),n.hallPassages&&dM(n,t,d,e),n.hallBack&&!n.hallPassages){if(!n.riverEnabled){S(wt,6.36,Ut-1.22,b*2,2.37,sn),r(wt,6.354,Ut-.23,Math.min(h*2,8),.083,.65,ai),r(wt,6.23,Ut-.004,Math.min(h*2,8),.17,.085,Li),r(wt,s-.1,Ut-1.5,b*2,.23,3,Ii),r(wt,(s+6.2)/2,Ut-2.71,b*2,s-6.17,.32,Li);for(let A of[-1,1])r(wt+A*(h+d/2),6.46,Ut-.93,d,.24,1.8,Ii),r(wt+A*(h+d/2),s-.28,Ut-2.34,d,.032,.1,nu)}}else n.hallBack||(r(wt,6.63,Ut-.2,2*h,.23,.57,ai),r(wt,(s+6.69)/2,Ut-.37,2*h,s-6.69,.15,Ii));r(wt,(s-M)/2,p+.75,b*2,s+M,.2,Ii);let w=n.hallCeiling*b,_=b-w;if(n.hallSlats&&_>.12){let A=Math.min(1.31,_*.39),P=s+A;if(r(wt,s+A*.5,Ut,_*2+.51,A,.79,sn),n.hallBack&&n.hallPassages&&!n.riverEnabled){let T=s-7.5;r(wt,s-T*.5,Ut-.22,h*2,T,.61,sn)}for(let T of[-1,1])r(wt+T*_,s+A*.5,m,.32,A,x+.45,sn);let R=Math.min(n.hallSlats,Math.ceil(_/.45));for(let T=1;T<R;T++){let E=wt+_*(2*T/R-1);r(E,P-.123,m,.112,.23,x,ai),r(E,P-.268,m,.155,.061,x,Li)}for(let T=0;T<=o;T++){let E=Ut+T*a;r(wt,P-.26,E,_*2+.36,.56,.22,Ii),r(wt,P-.54,E,_*2+.28,.052,.31,lo)}}for(let A of[-1,1]){let P=wt+A*(h+d/2);S(P,l,m,d,x,sn),r(wt+A*(h+.018),l-.046,m,.097,.105,x,lo),n.hallPassages&&(r(wt+A*(h+.14),l+.003,m,.083,.017,x-.06,Li),r(wt+A*(h+.32),l+.004,m,.18,.016,x-.08,n.hallSigns?$1:lo)),r(wt+A*b,(s-M)/2,m,.26,s+M,x+.71,sn),r(wt+A*(b-w/2),s+.17,m,w,.34,x+.48,Ii);for(let R=0;R<=c;R++){let T=wt+A*(h+.24+R*a);for(let E=0;E<=o;E++){let C=Ut+E*a;if(S(T,s+.03,C,u,u,sn),r(T,l+.13,C,u+.113,.27,u+.113,lo),r(T,s-.34,C,u+.21,.36,u+.18,Ii),E===o)continue;let I=C+a/2;if(r(T,s-.22,I,u,.44,a,Ii),f>0){let k=e?6:16,D=(a-u)/2,F=T-u/2,U=T+u/2,N=s-.431,B=N+.006;for(let z=0;z<k;z++){let et=Math.PI*z/k,Q=Math.PI*(z+1)/k,ot=I-D*Math.cos(et),ct=I-D*Math.cos(Q),yt=N-f*(1-Math.sin(et)),Mt=N-f*(1-Math.sin(Q));i([F,yt,ot],[F,Mt,ct],[F,B,ct],[F,B,ot],sn),i([U,yt,ot],[U,B,ot],[U,B,ct],[U,Mt,ct],sn),i([F,yt,ot],[U,yt,ot],[U,Mt,ct],[F,Mt,ct],sn)}}let L=T+A*(R===c?1.07:a*.5);if(Math.abs(L-wt)>b-w||R===0){let k=R===0?T-A*(u*.5+.065):L,D=s-(R===0?.68:.132);r(k,D,I,.36,.13,g+.12,Li);for(let F of[-1,1]){r(k+F*.077,D-.072,I,.069,.047,g,nu);let U=I+F*g*.37;R>0?r(k,s-.034,U,.21,.11,.074,ai):v||r(k+A*.102,s-.508,U,.17,.285,.071,ai)}}}}if(!n.resortEnabled)for(let R=0;R<n.hallRails;R++){if((R%2?1:-1)!==A)continue;let T=Ut+a*(.53+Math.floor(R/2));if(T>p-.56)break;eu(t,A,T,h,l,e,-n.depth+.014)}}for(let A=0;A<=o;A++){let P=Ut+A*a;if(w<b&&n.hallPassages)for(let R of[-1,1]){let T=Math.max(w,d+.1);r(wt+R*(b-T*.5),s-.15,P,T,.3,.27,Ii)}else r(wt,s-.15,P,b*2,.3,.27,Ii);if(A<n.hallSigns){let R=wt+(A%2?1:-1)*(h-1.12),T=s-1.24;r(R,T,P,1.29,.53,.137,Li),r(R,T,P,1.17,.434,.182,lM);for(let E of[-.48,.48])r(R+E,T+.61,P,.025,.83,.025,ai);if(n.hallPassages&&n.hallCeiling<1&&r(R,s-.16,P,2.92,.24,.19,Ii),!n.hallStairs&&A<o){let E=A%2?1:-1,C=wt+E*(h+1.09),I=P+a*.5,L=Math.min(2.47,a-u-.24);for(let k of[-1,1])r(C,l+.198,I+k*L*.34,.44,.39,.087,Li),r(C,l+.019,I+k*L*.34,.57,.055,.14,ai),r(C+E*.207,l+.58,I+k*L*.34,.067,.51,.054,ai);for(let k=0;k<3;k++)r(C+E*(k-1)*.165,l+.419,I,.153,.061,L,tp);r(C+E*.193,l+.75,I,.076,.24,L,tp)}}}for(let A=0;A<Math.min(o*2,n.hallStairs);A++){let P=A%2?1:-1,R=Math.floor(A/2),T=Ut+(R+.16)*a,E=Math.min(a,d-.24),C=wt+P*(h+.24+E*.5),I=Math.min(2.24,E*.68,E-u),L=Math.min(n.hallStep,s-l-2.32),k=Math.ceil(L/.179),D=a*.72/k;for(let U=0;U<k;U++){let N=l+L*(U+1)/k,B=T+(k-U-.5)*D;r(C,(l+N)/2,B,I,N-l,D,sn,!0),r(C,N-.016,B+D*.47,I,.033,.042,$1)}let F=l+L;r(C,l+L*.5,T-.37,I,L,.74,sn,!0),r(C,(s+l)*.5,T-.752,I+.14,s-l,.34,sn),r(C,F+.97,T-.541,I*.66,1.94,.092,Li);for(let U of[-1,1]){r(C+U*I*.149,F+.93,T-.489,I*.292,1.85,.017,fM);let N=C+U*(I*.5-.081),B=no(t,5.125),z=[N,F+.85,T+D*.47],et=[N,l+.85+L/k,T+(k-.53)*D];le(B,z,et,.037,ai),le(B,[N,z[1],T-.58],z,.037,ai);for(let Q of k===2?[0,1]:[0,Math.floor(k*.5),k-1]){let ot=T+(Q+.47)*D,ct=F-L*Q/k;le(B,[N,ct,ot],[N,ct+.85,ot],.029,ai)}}r(C,F+1.984,T-.52,I*.7,.098,.23,Li),r(C,F+1.987,T-.391,I*.62,.06,.047,nu)}}var Gt=-.72,gn=Math.PI*2,Zt=[-1,1],ci=120,Rc=121,Di=122,Si=123,kr=124,np=125,li=126,ja=127,Pt=140,ke=141,Kt=142,ye=143,un=144,Pn=145,bn=146,hi=147,Dn=148,iu=149,Za=150,Fi=151,qs=152,Cc=153,Fn=154,Zi=155,Nn=156,ip=157,ho=158,fn=159,ru=160,kt=161,En=162,rp=163,Ic=164,op=165,ou=166,sp=167,ap=168,cp=169,lp=170,Ct=[0,0,1],ie=[0,1,0],{sin:Tc,cos:Pc,hypot:Ec}=Math;function q(n,t,e=1){return[n[0]+t[0]*e,n[1]+t[1]*e,n[2]+t[2]*e]}function Be(n,t,e){return q(n,q(t,n,-1),e)}function cr(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function ki(n){let t=Ec(...n)||1;return[n[0]/t,n[1]/t,n[2]/t]}function ue(n,t,e,i){return r=>{let o=1-r,a=o*o*o,s=3*o*o*r,l=3*o*r*r,h=r*r*r;return[a*n[0]+s*t[0]+l*e[0]+h*i[0],a*n[1]+s*t[1]+l*e[1]+h*i[1],a*n[2]+s*t[2]+l*e[2]+h*i[2]]}}function hp(n,t){let{block:e,face:i}=oi(n);function r(c,d,p,m,b=8,x=1,g=!0,y=Ct){let v=t?Math.ceil(m*.58):m,M=t?Math.max(4,Math.ceil(b*.6)):b,S=P=>typeof d=="number"?d:d(P),w=[],_=[],A=y;for(let P=0;P<=v;P++){let R=P/v,T=c(R),E=Math.max(0,R-.001),C=Math.min(1,R+.001),I=q(c(C),c(E),-1),L=ki(I),k=cr(A,L),D=ki(Ec(...k)<.01?cr(Math.abs(L[2])>.94?ie:Ct,L):k);A=cr(L,D);let F=S(R),U=(S(C)-S(E))/Math.max(1e-6,Ec(...I)),N=[],B=[];for(let z=0;z<M;z++){let et=gn*z/M,Q=Pc(et),ot=Tc(et);N.push(q(q(T,D,Q*F),A,ot*F*x)),B.push(ki(q(q(q([0,0,0],D,Q),A,ot/x),L,-U)))}for(let z=0;z<M;z++){let et=(z+1)%M,Q=N[z],ot=N[et],ct=w[z],yt=w[et];!Q||!ot||(ct&&yt&&(n(ct,yt,ot,5.125,p,_[z],_[et],B[et]),n(ct,ot,Q,5.125,p,_[z],B[et],B[z])),g&&P===0&&n(T,ot,Q,5.125,p),g&&P===v&&n(T,Q,ot,5.125,p))}w=N,_=B}}function o(c,d,p,m,b=9){r(x=>Be(c,d,x),p,m,1,b)}function a(c,d,p,m,b=20){o(q(c,Ct,-p/2),q(c,Ct,p/2),d,m,b)}function s(c,d,p,m){r(b=>q(c,[Pc(gn*b)*d,Tc(gn*b)*d,0]),p,m,44,8,1,!1)}function l(c,d,p,m,b,x=0){let g=Pc(x),y=Tc(x),v=(T,E,C)=>q(c,[T*g-E*y,T*y+E*g,C]),M=m/2,S=.16*Math.min(d,p),w=t?0:Math.min(.08,S*.31,.32*m),_=(T,E=0)=>{let C=d/2-E,I=p/2-E;return[v(-C+S,-I,T),v(C-S,-I,T),v(C,-I+S,T),v(C,I-S,T),v(C-S,I,T),v(-C+S,I,T),v(-C,I-S,T),v(-C,-I+S,T)]},A=_(-M),P=_(M-w),R=w?_(M,w):P;for(let T of[0,1,2,3,4,5,6,7]){let E=[1,2,3,4,5,6,7,0][T];i(A[T],A[E],P[E],P[T],b),w&&i(P[T],P[E],R[E],R[T],b),T&&T<7&&(n(R[0],R[T],R[E],5.125,b),n(A[0],A[E],A[T],5.125,b))}}function h(c,d,p=1,m=hi){let b=Math.max(1,Math.ceil(Ec(...q(d,c,-1))/1.25));for(let x=0;x<=b;x++){let g=Be(c,d,x/b);e(g[0],g[1]+p/2,g[2],.055,p,.055,m)}o(q(c,ie,p),q(d,ie,p),.036,m,6),t||o(q(c,ie,p*.49),q(d,ie,p*.49),.023,m,5)}function u(c,d,p,m,b,x=p){let g=ki(cr(q(d,c,-1),Ct));function y(S,w,_,A){return q(q(S,g,_*w*.5),Ct,A*m*.5)}let v=[y(c,p,-1,-1),y(c,p,1,-1),y(c,p,1,1),y(c,p,-1,1)],M=[y(d,x,-1,-1),y(d,x,1,-1),y(d,x,1,1),y(d,x,-1,1)];for(let S of[0,1,2,3]){let w=[1,2,3,0][S];i(v[S],M[S],M[w],v[w],b)}i(v[0],v[1],v[2],v[3],b),i(M[3],M[2],M[1],M[0],b)}function f(c,d,p){o(q(c,ie,-4),c,d,p,16);let m=b=>q(c,[d*.94*Pc(b*gn/10),-.034,d*.94*Tc(b*gn/10)]);for(let b=0;b<10;b++)n(q(c,ie,-.034),m(b+1),m(b),4,.74)}return{tube:r,rod:o,disc:a,torus:s,beam:u,block:e,face:i,panel:l,railing:h,foot:f,preview:t}}var{sin:Ja,cos:Lc}=Math;function fp({disc:n,torus:t,panel:e,beam:i,preview:r},o,a){let s=o.machineIris,l=Math.round(o.machineArmor),h=gn/Math.max(l,8);n(q(a,Ct,-.13*s),1.11*s,.19*s,kt,56);for(let u of[1.13,.82,.57])t(q(a,Ct,.12*s),u*s,.046*s,u>.9?Kt:Pt);t(q(a,Ct,.24*s),.486*s,.019*s,Pn);for(let u=0;u<l;u++){let f=Math.PI/2+(u-(l-1)*.5)*h,c=u%3===0?.039:0,d=(b,x,g)=>q(a,[b*Lc(f)-x*Ja(f),b*Ja(f)+x*Lc(f),g+c],s),p=h*.84*s,m=u%4===1?Fn:u%2?En:kt;if(e(d(.995,0,.106),.47*s,p,.36*s,m,f-.105),e(d(1.069,-.012,.293),.263*s,.79*p,.058*s,Pt,f),e(d(1.09,-.01,.339),.184*s,.68*p,.061*s,m,f),e(d(.765,0,.173),.3*s,.6*p,.244*s,kt,f-.27),i(d(.94,.015,.342),d(.655,.083,.344),.064*s,.046*s,Kt,.047*s),n(d(.864,0,.367),.067*s,.047*s,Pt,10),n(d(.864,0,.395),.039*s,.023*s,u%3?Kt:Pn,8),u%2===0)e(d(1.26,-.004,.068),.21*s,.45*p,.31*s,kt,f),e(d(1.29,-.004,.237),.067*s,.32*p,.037*s,u%4?kt:bn,f),e(d(1.07,.009,.375),.084*s,.61*p,.017*s,un,f);else for(let b of[-1,0,1])e(d(1.093,b*h*.118,.375),.119*s,.019*s,.022*s,b?ye:Pn,f);if(!r)for(let b of Zt)n(d(.984,b*h*.31,.302),.018*s,.048*s,Kt,6)}}function up({rod:n,block:t},e,i){n(e,q(e,ie,i),.052,Pt,6),n(e,q(e,ie,i*.57),.096,kt,7),t(e[0],e[1]+i,e[2],.12,.22,.12,bn)}function su({block:n,beam:t,railing:e},i,r,o,a){n(i,r,o,a,.18,1.32,Fi),n(i,r-.13,o+.63,a,.16,.13,kt);for(let s of Zt){let l=i+s*(a/2-.53);t([l,r-.83,o-.55],[l-.37*s,r-.1,o+.37],.16,.27,Pt),n(l,r-.18,o+.68,1.05,.13,.14,un)}e([i-a/2,r+.08,o+.61],[i+a/2,r+.08,o+.61],.89,hi)}function dp(n,t){let{block:e,panel:i,beam:r,rod:o,disc:a,tube:s,preview:l}=n,h=t.machinePylons;for(let u of Zt){let f=h*(u===1?.87:1),c=Gt+u*(t.machineWidth+2.48),d=(b,x,g)=>[c+u*b,x,g];e(c,f*.5-1.8,-4.51,4.25,f+3.6,5.42,Zi,!0),e(c+u*2.1,f*.45-1.6,-6.9,2.74,f*.9+3.2,4.82,kt,!0),i(d(.3,f*.51,-1.87),3.58,f*.95,.53,Pt);let p=Math.max(1,Math.round(f/3.3)),m=f/p;for(let b=0;b<p;b++){let x=(b+.5)*m;i(d(.14,x,-1.34),3.48,m*.86,.62,b%2?kt:En),i(d(.64,x,-.99),1.94,m*.59,.22,Dn);for(let g=0;g<4;g++)e(c+u*(.03+g*.36),x,-.863,.16,m*.48,.12,Pt);if(i(d(-1.16,x,-1.02),.72,m*.74,.31,b%2?Fn:kt),i(d(-1.16,x+.21*m,-.84),.34,.13*m,.09,b%2?bn:Pn),!l)for(let g of Zt)a(d(1.49,x+g*m*.33,-.995),.076,.09,Pt,6)}for(let b of Zt){let x=d(b*2.39,-.56,-.89),g=d(b*1.41,f*.49,-1.11);r(x,g,.98,1.22,kt,.66),r(q(x,Ct,.68),q(g,Ct,.68),.58,.27,Fn,.41),r(q(x,Ct,.86),q(g,Ct,.86),.29,.17,Pt,.17);let y=c+u*(2.32+.32*b);o([y,-1,-.78],[y,f*.81,-.78],.121,Nn,8);for(let v=0;v<p;v++){let M=(v+.21)*m*.83;o([y,M,-.78],[y,M+.123,-.78],.169,kt,8)}}i(d(0,f-.3,-3.49),4.81,1.17,4.43,kt),i(d(0,f-.13,-1.09),3.76,.61,.44,ho),e(c,f+.23,-.86,4.88,.11,.49,Kt),f>5&&su(n,c,f*.43,-.23,4.74),f>10&&su(n,c,f-.73,-.46,4.94);for(let b=0;b<3;b++){up(n,d(1.51-b*1.15,f,-2.93),1.41+(b===0?2.19:.41*b));let x=d(1.01+b*.29,f*.83,-.72);s(ue(x,q(x,[0,-2.3,.17]),d(5.23,f*.37,.11*b),d(7.9,f*.76,-6)),.045+.016*b,ye,13,6)}e(c+u*6.54,f*.54-1.8,-9.62,4.23,f*1.08+3.6,5.61,kt);for(let b=0;b<4;b++){let x=-10.2-b*.46,g=4.8+1.05*b,y=f*(1.02+.26*Ja(.73+3*b+u));e(c+u*g,y*.5-1.6,x,1.76,y+3.2,4.7,Zi),e(c+u*g,y-.51,x+2.37,1.42,.29,.14,ho),b%2&&up(n,d(g,y,x),1.93)}if(t.machineIris>0){let b=t.machineIris;for(let x of Zt){let g=[Gt+u*.86*b,6.5+(.63+.28*x)*b,-3.4+.2*b],y=d(-1.87,f*(.56+x*.21),-2.28);o(g,y,.218,Pt),o(q(g,Ct,.36),q(y,Ct,.36),.081,Kt)}}}}function pM({disc:n,torus:t,rod:e,tube:i,block:r},o,a,s){let l=(h,u,f)=>q(o,[a*h,u,f],s);i(ue(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*s,Nn,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*s,Nn,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*s,kt,10);r(...l(0,0,.19),.55*s,.43*s,.51*s,Pt),n(l(0,0,.47),.25*s,.24*s,Kt,12),n(l(0,0,.64),.083*s,.37*s,kt,8),t(l(0,0,.83),.41*s,.053*s,Za);for(let h=0;h<5;h++){let u=gn*h/5;e(l(0,0,.83),l(.4*Ja(u),.4*Lc(u),.83),.032*s,Za,6)}}function pp(n,t){let{block:e,rod:i,beam:r,tube:o,panel:a,disc:s,railing:l}=n,h=Math.round(t.machineLab),u=Math.max(5.6,t.machineWidth+1.39),f=6.43+h*3.36;e(Gt,f/2-1.72,-6.86,2*u+3.8,f+3.44,1.55,Zi,!0);for(let c=0;c<h;c++){let d=6.41+3.36*c,p=Gt+(c%2?1.89:-1.89);e(Gt,d+2.86,-5.17,2*u+1,.48,1.88,kt),e(p,d+1.69,-5.69,6.8,1.99,.81,Pt);for(let m=0;m<9;m++){let b=p+(m-4)*.73;e(b,d+1.89,-5.21,.64,1.17,.15,m===2+c?ye:ho),e(b,d+1.12,-5.24,.64,.33,.14,Dn)}su(n,Gt,d+.12,-4.42,u*2+.4);for(let m of Zt){let b=Gt+m*(u-.17);e(b,d+2.47,1.44,.56,1.51,14.76,kt);for(let x of[-3,1.21,5.42])r([b,d+.89,x],[b-1.47*m,d+2.66,x],.23,.23,kt),e(b-m*1.27,d+2.16,x,1.59,.21,.38,ye),e(b-m*1.27,d+2.01,x,1.43,.087,.19,ip)}}for(let c of Zt){let d=Gt+c*u,p=(x,g,y)=>[d+x*c,g,y];e(d+c*1.08,f*.5-1.75,1.24,1.81,f+3.5,15.29,Zi,!0);for(let x=0;x<4;x++){let g=-3.86+x*3.88;e(d,f*.5,g,.68,f,1.1,kt),e(d-c*.2,1.12,g,.44,2.26,1.29,fn),c===1&&e(Gt,f-.08,g,u*2,.52,.46,Pt),pM(n,p(-.59,3.29-x*.17,g+.9),c,1.24-x*.063);for(let y=0;y<3;y++){let v=5.54+.42*y,M=p(-.42,v,g),S=p(-.42,v,g+3.88);i(M,S,y===2?.132:.183,y===1?fn:kt,9),i(M,q(M,Ct,.15),.221,Kt)}}e(d-.49*c,1.74,1.27,1.39,.18,14.45,Fi),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,Nn);let m=Gt+c*2.42,b=[m,5.27,-2.72];o(ue([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,kt,16,12);for(let x=0;x<3;x++){let g=m+c*(1.21+x*.56),y=6.63+x*.21;o(ue([g,3.47,-3.01],[g,7.62,-3.01],[g,y,-3.14],[g,y,-6.54]),.13,x===1?Nn:Pt,11,8)}a(q(b,ie,.18),1.02,.71,.2,Pt),e(Gt+c*2.64,5.59,-2.62,.43,.098,.11,bn),s(q(b,Ct,.13),.107,.08,Kt,8),e(Gt+c*1.66,3.16,-2.982,.14,6.17,.15,un),e(d-c*.33,6.78,1.72,.56,.49,13.04,Pt)}}function mp({rod:n,tube:t,block:e,preview:i},r){let o=Math.round(r.machineCables),a=Math.max(4.75,r.machineWidth+.93),s=Math.max(7.92,r.machinePylons*.91,6.23+Math.round(r.machineLab)*2.84);for(let l=0;l<o;l++){let h=-2.85+l*1.48,u=s+.61*Ja(l*4.77),f=.83+1.69*(.5+.5*Lc(l*13.79));for(let c of Zt){let d=Gt+c*a;n([d,-2,h],[d,u+.29,h],.157,kt,8),e(d,u,h,.73,.51,.46,Pt),e(d,u+.28,h,.43,.11,.28,bn),l&&n([d,u-.23,h],[d,u-1.1,h-1.48],.093,kt,7)}for(let c=0;c<(i?2:4);c++){let d=[Gt-a,u,h+.087*c],p=[Gt+a,u-.13,h+.087*c],m=f*(1+c*.16),b=ue(d,q(d,[.29*a,-m,.57]),q(p,[-.44*a,-m+.22*c,.57]),p);if(t(b,c===0?.094:.049,c===3?Nn:ye,20,6),c===0)for(let x of[.14,.89])n(b(x-.008),b(x+.008),.138,Kt,7)}}}function mM({block:n,beam:t,foot:e,railing:i,rod:r,torus:o,panel:a},s,l,h){let u=1.18*h;for(let f of Zt){let c=s+f*.77*u;e([c,.23,l],.24*h,Pt),n(c,.33,l,.21*h,.16,1.43*h,Nn),n(c,.5,l+.52*h,.26*h,.09,.17*h,kt),r([c-.17*h,.59,l+.52*h],[c+.17*h,.59,l+.52*h],.05,Kt,7),n(s+f*.59*u,.24,l+.71*h,.53*u,.19,.06,un);let d=[c,.19,l+.81*h];o(d,.16*h,.067*h,ye),r([c,.38,l+.68*h],q(d,ie,.14*h),.034,Pt)}n(s,.36,l,2*u,.24,1.41*h,Fi),n(s,.17,l,1.81*u,.15,1.32*h,Pt),n(s-u-1.23,.36,l,2.46,.24,1.41*h,Fi),t([s-.69*u,.01,l],[s-u-1.4,.24,l],.13,.47,kt),i([s-u-2.43,.46,l+.63*h],[s-u-.08,.46,l+.63*h],.89,kt),i([s-u-2.43,.46,l-.63*h],[s-.35*u,.46,l-.63*h],.89,fn),a([s-u-1.25,.86,l+.66*h],.74,.42,.07,Pt),n(s-u-1.25,.96,l+.71*h,.48,.06,.08,Pn)}function gp(n,t){let{block:e,beam:i,disc:r,rod:o,tube:a,panel:s,torus:l,preview:h}=n,{x:u,z:f,reach:c,elbow:d}=Ef(t);mM(n,u,f,Math.max(.63,c));let p=(S,w,_)=>[u+c*S,.48+c*w,f+c*_],m=(S,w,_,A)=>{r(S,w*c,_*c,Pt,14),r(q(S,Ct,(_/2+.012)*c),w*.79*c,.045*c,A,12),r(q(S,Ct,(_/2+.053)*c),w*.36*c,.059*c,Kt,6)};for(let S of Zt){let w=p(.36*S-.047,.23,.17*S),_=p(.36*S+.121,.807,.23*S),A=p(.186*S,1.37,.043*S),P=q(w,[.067,-.139,.05],c);e(...P,.47*c,.18*c,.54*c,ye),s(q(P,ie,.088*c),.47*c,.17*c,.54*c,kt),s(q(P,[.16,.046,.13],c),.22*c,.146*c,.36*c,un);for(let T of Zt)o(q(w,Ct,.114*c*T),q(_,Ct,.114*c*T),.049*c,Kt,7),o(q(w,Ct,.114*c*T),q(Be(w,_,.63),Ct,.114*c*T),.078*c,Pt,7);i(q(w,Ct,.161*c),q(_,Ct,.161*c),.133*c,.11*c,En,.24*c),i(A,_,.282*c,.269*c,Pt,.185*c),i(q(A,Ct,.141*c),q(Be(A,_,.68),Ct,.141*c),.264*c,.11*c,S>0?En:ke,.192*c),i(q(Be(A,_,.27),Ct,.21*c),q(Be(A,_,.43),Ct,.21*c),.241*c,.022*c,fn),m(w,.117,.38,ke),m(_,.162,.37,S>0?ke:En),m(A,.141,.33,kt);let R=ue(A,q(A,[-.42,.03,-.09],c),q(_,[-.29,-.1,-.12],c),_);a(R,.036*c,ye,8,6)}s(p(0,1.391,0),.571*c,.293*c,.44*c,kt),s(p(.023,1.42,.229),.431*c,.17*c,.043*c,un),o(p(0,1.48,0),p(.06,2.06,0),.156*c,Kt);for(let S of Zt){let w=p(.168*S,1.5,0),_=p(.27*S+.072,2.07,.044);o(w,_,.079*c,Pt),o(Be(w,_,.21),Be(w,_,.79),.093*c,Nn),a(ue(p(.19*S,1.57,-.075),p(.44*S,1.73,-.24),p(.52*S,1.87,-.24),_),.042*c,ye,8)}s(p(-.159,2.12,-.288),.87*c,.92*c,.38*c,kt),s(p(-.508,2.12,-.271),.27*c,.76*c,.41*c,fn),o(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*c,Pt,6),o(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*c,bn,6),a(ue(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*c,ye,13),s(p(.028,2.18,0),.81*c,.657*c,.57*c,kt,-.092),s(p(.072,2.22,.258),.702*c,.463*c,.19*c,En,-.092),s(p(.014,2.26,.369),.436*c,.174*c,.079*c,Dn,-.092),s(p(.232,2.094,.387),.272*c,.093*c,.048*c,fn,-.092);for(let S=0;S<3;S++)e(...p(-.213+S*.074,2.11,.39),.043*c,.09*c,.026*c,S===2?bn:ru);o(p(.116,2.38,0),p(.174,2.87,.086),.141*c,ye),o(p(.139,2.512,0),p(.175,2.64,.064),.187*c,Kt),s(p(.185,2.831,.078),.706*c,.491*c,.532*c,ke,-.09),s(p(.216,2.841,.319),.626*c,.341*c,.166*c,Pt,-.09),s(p(.2,3.073,.113),.763*c,.132*c,.592*c,En,-.09);for(let[S,w,_,A]of[[.21,2.86,.132,Pn],[-.004,2.862,.061,ru],[.42,2.837,.062,bn]])r(p(S,w,.403),_*c,.067*c,Cc,14),r(p(S,w,.443),_*.75*c,.027*c,A,14),h||l(p(S,w,.436),_*.85*c,_*.088*c,Kt);for(let S of Zt)o(p(.21+S*.32,2.61,.431),p(.21+S*.32,2.98,.427),.021*c,Pt,6);o(p(-.11,2.61,.431),p(.53,2.61,.431),.028*c,Kt,6);let b=p(-.468,2.31,-.026),x=p(-.84,1.746,.059),g=p(-.692,1.254,.084);i(b,x,.241*c,.22*c,Pt),i(x,g,.199*c,.26*c,ke,.16*c),o(q(x,Ct,.14*c),q(g,Ct,.14*c),.043*c,Kt),s(q(b,Ct,.087*c),.412*c,.37*c,.33*c,ke,-.36),m(b,.152,.57,En),m(x,.13,.32,kt),m(g,.124,.29,En),l(p(-.72,.911,.077),.236*c,.062*c,Nn);for(let S of Zt)i(g,p(-.69+S*.087,1.104,.087),.071*c,.155*c,Pt),i(p(-.69+S*.087,1.104,.087),p(-.7+S*.04,1.053,.087),.071*c,.155*c,kt);let y=p(.524,2.35,.152),v=p(1.353,1.78,.29),M=p(1.53,1.61,.29);i(y,d,.212*c,.274*c,Pt),o(q(y,Ct,.133*c),q(d,Ct,.133*c),.054*c,Nn),s(y,.403*c,.317*c,.376*c,Fn,-.12),m(y,.146,.42,ke),i(d,v,.241*c,.234*c,Ic,.154*c),i(q(d,Ct,.111*c),q(Be(d,v,.74),Ct,.111*c),.217*c,.135*c,op,.169*c),i(q(Be(d,v,.31),Ct,.194*c),q(Be(d,v,.57),Ct,.194*c),.152*c,.041*c,sp),a(ue(d,q(d,[.09,.31,0],c),q(v,[-.12,.31,0],c),v),.031*c,cp,8,6),m(d,.157,.432,En),r(v,.139*c,.26*c,Ic,12),r(q(v,Ct,.144*c),.075*c,.059*c,ap,9),o(v,M,.082*c,ou,8);for(let S of Zt){let w=q(M,[S*.176,-.171,0],c);i(M,w,.108*c,.143*c,Ic,.091*c),i(w,q(M,[S*.074,-.332,0],c),.082*c,.123*c,ou,.031*c)}}function au(n,t,e){let{block:i,foot:r,beam:o,panel:a,rod:s,tube:l,preview:h}=n,{y:u,z:f}=Rf(t),c=Gt+e*ma(t),d=(m,b,x)=>[c+m*e,u+b,f+x];r(d(.15,-.23,-.19),.439,kt);for(let m=0;m<3;m++){let b=-.31-m*.27;s(d(.15,b-.059,-.19),d(.15,b+.059,-.19),.464,m===1?ke:Pt,14)}for(let m of Zt)o(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,Kt);i(...d(.21,-.221,-.17),1.62,.197,.98,Pt),i(...d(.21,-.217,.34),1.46,.132,.034,un),a(d(.21,-.091,-.21),1.38,.123,.81,Fn),i(...d(.29,-.023,.013),.56,.048,.063,bn);for(let m of Zt){let b=d(.24+m*.54,.003,-.19);s(q(b,ie,-.17),q(b,ie,.087),.057,kt,7),i(...b,.26,.111,.16,Nn)}if(t.machineArms<.5)o(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,kt),o(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,kt);else{let m=d(t.machineWidth-ma(t),1.52-u,.12);l(ue(m,q(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,ye,13,7)}a(d(.034,.796,-.14),.288,.386,.387,kt),l(ue(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,ye,9,6),s(d(.061,.683,-.114),d(.026,.27,-.045),.119,Nn),s(d(.027,.31,-.052),d(0,.078,0),.076,Kt),s(d(0,.089,0),d(0,-.009,0),.078,rp,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let b=.033+.019*Math.sin(gn*.29*m);s(d(0,-b,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),lp+m/256,5)}}function bp(n,t){let{block:e,beam:i,rod:r,disc:o,torus:a,face:s,railing:l,panel:h,tube:u,preview:f}=n,c=t.machineHull,d=c+.07,p=Gt+t.machineWidth+4.11,m=t.machineZ+6.37,b=T=>[p+3.12*(1-T),0,m-15.86*(1-T)],x=(T,E,C)=>q(b(T),[.981*C,E,.193*C]),g=T=>3.07*Math.sqrt(Math.max(0,1-T**5))+.021,y=(T,E,C,I=0)=>{let L=Math.max(.014,g(E)-I)*(.78+.22*C);return x(E,c*C,T*L)},v=16,M=6,S=t.machineBreach;for(let T of[.16,.32,.48,.64,.8,.91])n.foot(x(T,Math.min(.16,.34*c),0),.76*g(T),Pt);for(let T=0;T<v;T++){let E=T/v,C=(T+1)/v;s(y(-1,E,1),y(-1,C,1),y(1,C,1),y(1,E,1),Fi);for(let I of Zt){let L=(z,et,Q=0)=>y(I,z,et,Q),k=L(E,1),D=L(C,1),F=L(E,0),U=L(C,0),N=(z,et,Q,ot,ct)=>{I<0?s(z,et,Q,ot,ct):s(ot,Q,et,z,ct)};N(q(F,ie,-3),q(U,ie,-3),U,F,fn),N(L(E,0,.54),L(C,0,.54),L(C,1,.54),L(E,1,.54),Pt),T>0&&T<v-1&&(r(L(E,.04,.15),L(E,1,.15),.107,fn,7),r(L(E,.17,.13),L(C,.17,.13),.076,Nn,6));let B=.729+.027*Math.sin(T);for(let z=0;z<M;z++){let et=z/M,Q=(z+1)/M,ot=Math.hypot(((E+C)*.5-B)*3.3,((et+Q)*.5-.57)*1.37),ct=I<0?S*(.71+.15*Math.sin(T*2.61+z*7.43))-ot:-1;if(ct>.071)continue;let yt=ct>0?-.43:0,Mt=z===0?fn:z===M-1?En:T%7===4&&z===1?Fn:kt;N(L(E,et),L(C,et,yt),L(C,Q),L(E,Q),Mt)}if(r(k,D,.103,Pt,7),I>0||E<.46||E>.79||S<.43?l(k,D,.81,kt):r(k,q(k,[-S*.66,.64,S*.31]),.042,fn,6),T===v-1){r(D,U,.094,fn,8);for(let z=1;z<11;z++){let et=z*.061;r(L(.979,et,-.032),L(z%2?.994:.987,et,-.065),.036,En,6)}}}}let w=y(-1,.947,.76,-.11);o(w,.416,.25,fn,16),o(q(w,Ct,.13),.31,.061,ye,16),a(q(w,Ct,.17),.35,.054,kt);let _=ue(q(w,Ct,.21),q(w,[.24,-1.17,.54]),x(1.02,.17,-1.33),x(1.06,-.78,-1.22));if(u(_,.068,Pt,19,7),!f)for(let T=0;T<18;T+=2)r(_(T/18),_((T+1)/18),.09,Nn,6);let A=x(.27,d,0),P=(T,E,C)=>q(A,[T,E,C]);e(...P(0,1.01,0),4.13,2.02,3.97,En),e(...P(0,2.11,0),4.37,.19,4.21,kt),h(P(-.17,2.98,.32),4.61,1.61,3.47,En);for(let T=0;T<6;T++)e(...P(-2+T*.72,3.08,2.082),.605,.81,.143,ho),e(...P(-2+T*.72,1.06,2.007),.603,.73,.12,Dn);e(...P(-.19,3.24,2.17),4.33,.06,.061,kt);for(let T of Zt){let E=x(.84,d,T*1.09);r(E,q(E,ie,.57),.084,kt,8),r(q(E,[0,.56,-.2]),q(E,[0,.56,.2]),.071,Kt,7)}for(let T=0;T<4;T++)e(...P(-2.481,3.08,-.86+T*.79),.18,.81,.63,ho);e(...P(-.12,3.86,.31),4.99,.21,3.81,kt),l(P(-2.29,4,2),P(2.13,4,2),.83);for(let T of Zt){let E=x(.56,d,1.79*T);r(E,q(E,ie,1.03),.284,fn,10),r(q(E,ie,.94),q(E,ie,1.16),.328,kt,10),e(...x(.76,d+.26,T*.81),.33,.52,.46,Pt);let C=P(1.21*T,4.17,0),I=P(.21,7.87,.53);r(C,I,.032,ye,6)}r(P(.21,3.81,.53),P(.21,8.41,.53),.093,kt),e(...P(.21,7.14,.53),2.43,.106,.16,fn),e(...P(.21,8.52,.53),.18,.25,.18,bn);let R=x(.68,d,0);r(R,q(R,ie,3.67),.117,Pt),r(q(R,ie,3.49),q(R,ie,3.76),.156,Pn);for(let T of Zt){let E=x(.41,d+3.91,T*1.67);u(ue(E,q(E,ie,-1.62),q(R,ie,1.49),q(R,ie,3.41)),.033,ye,10,6)}i(x(.59,d,1.47),x(.64,d+2.93,.84),.31,.41,Fn),i(x(.64,d+2.93,.84),x(.81,d+1.36,1.63),.264,.43,fn)}function gM(n,t,e,i){let{block:r,beam:o,rod:a,panel:s,railing:l,tube:h,disc:u}=n,f=(g,y,v=0)=>q(t,[g*e,y,v]);r(...f(0,-1.86),7.31,5.39,5.47,Zi);for(let g of Zt){let y=f(g*2.8,.73),v=f(g*1.41,i*.59);o(y,v,1.48,1.86,kt,.91),o(q(y,Ct,1.06),q(v,Ct,1.06),.33,.31,fn),a(f(g*2.91,.73,-1.81),v,.31,kt,7)}let c=i*.59;r(...f(0,c),5.73,.77,4.21,kt),r(...f(0,c-.28,2.17),5.61,.36,.19,un),l(f(-2.76,c+.36,2.01),f(2.76,c+.36,2.01),.93,kt),a(f(0,c+.24),f(0,c+1.43),1.69,Pt,12),s(f(-1.09,c+2.43),4.51,2.46,3.62,Fn),r(...f(-3.26,c+1.76),2.22,1.68,3.95,Zi),r(...f(1.31,c+1.59,1.63),1.68,2.23,2.05,En),r(...f(1.31,c+1.79,2.69),1.44,1.43,.12,ho);let d=f(.63,c+2.83,1.46),p=f(8.81,i+3.27,1.46),m=f(-1.01,i+.43);for(let g of Zt)o(f(-.93+g*1.81,c+2.81),m,.32,.37,kt);for(let g of[-.65,.65])a(q(m,[0,0,g]),q(p,[0,0,g]),.058,ye,6);a(m,f(-3.36,c+1.46),.084,ye,6);let b=(g,y)=>q(Be(d,p,g),[e*y*(.86-.34*g),0,0]);for(let g of Zt)o(b(0,g),b(1,g),.23,.49,fn,.17);for(let g=0;g<11;g++){let y=g%2?1:-1;o(b(g/11,y),b((g+1)/11,-y),.107,.18,kt)}u(d,.91,1.11,kt,12),u(p,.48,.74,Pt,10),r(...q(m,ie,.19),.26,.47,.27,bn);let x=q(p,ie,-i*.42);for(let g of Zt)a(q(p,[g*.22,0,0]),q(x,[g*.22,0,0]),.043,ye,6);s(x,.77,.86,.59,un),h(ue(q(x,ie,-.35),q(x,ie,-1.62),q(x,[.82,-1.38,0]),q(x,[.52,-.79,0])),.091,Pt,8,7)}function xp(n,t){let e=Math.round(t.machineCranes);for(let i=0;i<e;i++){let r=i%2?1:-1,o=Math.floor(i/2),a=Gt+r*(t.machineWidth+5.63+o*7.71),s=-14.42-o*4.42-i%2*6.37,l=11.93+1.91*Math.cos(7.21*i);gM(n,[a,0,s],-r,l),n.block(a,-1.66,s-1.21,12.63,4.75,6.71,Zi)}}var{sin:Pe,cos:qo,hypot:bM}=Math;function xM({tube:n,foot:t,disc:e,preview:i},r){let o=r.machineWidth,a=r.machineHeight,s=Math.round(r.machineRibs),l=r.machineRibStep,h=Math.round(r.machineJoints);for(let u=0;u<s;u++){let f=r.machineZ+u*l;for(let d of Zt){let p=x=>{let g=Pe(x*Math.PI),y=o*(1-x*x*x-.165*g+.18*g*g*g);return[Gt+d*y,a*x+.41*g,f-.69*g-.28*Pe(x*gn)]},m=p(0);t(q(m,ie,.29),.69,Di),n(p,x=>.26+.29*(1-x)**6+.13*x**4,Rc,30,12,1.12);for(let x=0;x<h;x++){let g=(x+.5)/h,y=p(g),v=Pe(Math.PI*g),M=.36+.33*(1-g)**7+.21*g**6,S=_=>p(g+(_-.5)*.87/h);n(S,_=>M*(.94+.15*Pe(_*Math.PI)-.17*_),ci,4,10,1.08);let w=q(y,Ct,M*.97);if(r.machineNerves>=.5&&(x+u)%3)for(let _ of Zt){let A=ue(q(S(.09),Ct,.69*M),q(w,[.79*_,.38,.29],M),q(w,[.44*_,.67,.72],M),q(S(1),[.17*_,.04,1.21],M));n(A,P=>M*(.041+.234*Pe(Math.PI*P)),_<0?li:Si,6,6,.71)}else e(w,M*.39,M*.42,Di,10),(!i||x%2===0)&&e(q(w,Ct,M*.231),M*.19,M*.075,x%4===0?kr:Si,8);if(r.machineSweep>0){let _=r.machineNerves>=.5?1+.21*Pe(g*gn+u*1.19):1,A=(.52+.77*v)*r.machineSweep*_,P=ue(y,q(y,[d*.74,.17,.31],A),q(y,[d*.97,.71,.38],A),q(y,[d*.83,1.17,.14],A));n(P,R=>.011+M*.57*(1-R)**1.35,Si,5,6,.72)}}for(let x of Zt)n(y=>q(p(y),[x*.26*d,.04*y,.37+.24*(1-y)**4+.15*y**7]),.066,x>0?li:Si,25,6);for(let x=0;x<Math.round(r.machineNerves);x++){let g=.22+.138*x,y=M=>q(p(M),[-d*(.439+.043*x-.17*(1-M)**14),-.11*M,.22+.073*x+.063*Pe(14*M+x)]);n(M=>y(g*M),.021+x*.003,ja,16,6);let v=y(g);if(e(v,.104,.11,Di,9),e(q(v,Ct,.061),.061,.043,kr,8),u+1<s){let M=q(v,Ct,l),S=ue(v,q(v,[-d*.28,-.41,.34*l]),q(M,[-d*.17,-.84,-.33*l]),M);n(S,.038,x%2?ja:li,13,6)}}if(r.machineNerves>=.5){for(let g=0;g<4;g++){let y=.625+g*.072,v=p(y),M=ue(v,q(v,[-.37*d,.74,.49]),[Gt+d*(.41+g*.16),a-.16,f-.61+g*.17],[Gt+d*(.37+.15*g),a-.91-.13*g,f+.41]);n(M,S=>.024+.152*(1-S)+.049*Pe(S*Math.PI),g%2?li:Si,12,8,.87),!i&&g===1&&n(S=>q(M(S),Ct,.12*(1-S)+.034),.024,ja,12,6)}let x=p(.05);n(ue(x,q(x,[d*.19,.47,.81]),q(x,[-d*.71,.97,.72]),q(x,[-d*.72,1.41,.19])),g=>.019+.174*(1-g),Si,9,8)}let b=q(m,[-.46*d,1.16,.42]);if(e(b,.144,.19,li,14),e(q(b,Ct,.097),.102,.023,kr,12),u+1<s)for(let x=0;x<4;x++){let g=.52+.13*x,y=p(g),v=q(y,[0,0,l]),M=ue(y,q(y,[-.52*d,-.53,.93]),q(v,[-.45*d,-.96,-1.1]),v);n(M,S=>.074+.13*(1-Pe(Math.PI*S)),x%2?ci:li,9)}}let c=[Gt,a-.23,f];if(r.machineNerves>=.5)for(let d of Zt){let p=ue(q(c,[d*.23,.05,.22]),q(c,[d*1.46,.25,.34]),q(c,[d*1.13,-.71,1.21]),q(c,[d*.22,-1.03,.87]));n(p,m=>.03+.19*(1-m)+.071*Pe(m*Math.PI),Si,11,8,.76),n(m=>q(p(m),Ct,.161-.12*m),.038,ja,11,6)}n(d=>q(c,[0,-.67*qo(d*Math.PI),.74*Pe(d*Math.PI)]),d=>.02+.65*Pe(d*Math.PI),Di,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=q(c,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?kr:li,12)}}s>1&&n(u=>[Gt,a+.07,r.machineZ+l*(s-1)*u],.35,ci,1,14,1,!0,ie)}function yM({tube:n,foot:t,disc:e,torus:i,rod:r,beam:o,preview:a},s,l){let h=l%2?1:-1,u=Math.floor(l/2),f=s.machineZ+3.08*u,c=s.machineScale*(1-.13*u),d=[Gt+s.machineWidth*h,0,f],p=(x,g,y)=>q(d,[h*x,g,y],c);t(q(d,ie,.37),.74*c,Di);let m=ue(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));n(m,x=>c*(.46-.2*Pe(Math.PI*x)+.19*x**4),Di,22,18,1,!1,[1,0,0]);for(let x=0;x<12;x++){let g=(x+.5)/12;n(y=>m(g+(y-.5)*.047),y=>c*(.52-.19*Pe(Math.PI*g)+.19*g**4+.031*Pe(y*Math.PI)),x%3===2?li:ci,2,12,1,!1,[1,0,0])}let b=p(-.61,3.29,.64);if(e(b,.49*c,.09*c,Rc),e(q(b,Ct,.051*c),.23*c,.047*c,kr),e(q(b,Ct,.085*c),.17*c,.048*c,Di),i(p(-.61,3.29,.81),.66*c,.069*c,Si),s.machineLab>=.5){let x=p(-.61,3.29,.79),g=(M,S,w)=>q(x,[qo(M)*S,Pe(M)*S,w],c);i(x,.731*c,.071*c,kt);for(let M=0;M<10;M++){let S=gn*M/10;e(g(S,.731,.062),.045*c,.057*c,M%5?Kt:un,6),M%5||o(g(S,.7,.052),g(S,.92,.045),.19*c,.14*c,Fn,.137*c)}let y=p(.71,2.96,-.24),v=p(.89,4.47,-.32);r(y,v,.127*c,kt),r(v,q(v,ie,.15),.143*c,bn),n(ue(p(-.61,3.35,-.48),p(.43,3.61,-.72),y,v),.071*c,ye,11,7);for(let M of Zt){let S=p(.06,1.4+M*.31,.18);r(q(S,ie,-.069),q(S,ie,.069),.47*c,kt,12),r(S,q(S,[1.78*h,0,0]),.084*c,Kt)}}for(let x=0;x<8;x++){let g=x/7,y=ue(p(.05+.51*g,.09,.19),p(1.5+g,.75,-.47*g),p(1.53+g,4.4+g,-.83),p(.32+.84*g,5.58+.25*Pe(gn*g)-2.11*g,-.86));if(n(y,M=>c*(.035+.139*Pe(M*Math.PI)),x%2?ci:Di,12,7),x%2||a&&x%4)continue;let v=ue(p(-.15,.09,.12),p(-1.5-.6*g,.81,-1.1*g),p(.15-.55*g,1.39,.74),p(-.52+.23*g,3.07,.28));n(v,(.061+.017*g)*c,x%2?li:Si,12,7)}for(let x of Zt){let g=ue(p(-.61,3.82,-.68),p(-.61+x*1.54,4.17,.77),p(-.61+x*.85,2.83,1.16),p(-.61+x*.32,1.92,1.31));n(g,y=>c*(.008+.211*(1-y)),ci,13,8)}}function MM(n,t){let{disc:e,torus:i,tube:r,foot:o,preview:a}=n,s=t.machineIris,{y:l,z:h}=Pf(t),u=[Gt,l,h],f=(d,p,m)=>q(u,[d*qo(p),d*Pe(p),m],s);e(u,.93*s,.17*s,Di,56);for(let[d,p,m,b]of[[.98,0,.073,ci],[.84,.09,.034,Si],[.47,.153,.025,kr],[.37,.22,.074,ci],[.262,.244,.025,li]])i(q(u,Ct,p*s),d*s,m*s,b);let c=36;for(let d=0;d<c;d++){let p=d*gn/c;r(x=>f(.39+.58*x,p-.29+.52*x**.78,.119+.084*Pe(x*Math.PI)),x=>s*(.022+.055*Pe(x*Math.PI)),d%4?ci:Si,7,8,.75);let b=ue(f(.83,p,.08),f(1.09,p+.08,.13),f(1.25,p+.22,-.02),f(1.29+.17*qo(4*p),p+.37,-.03));t.machineArmor<.5&&r(b,x=>s*(.004+.073*(1-x)),d%2?li:ci,6,7,.74),(!a||d%2===0)&&e(f(.72,p+.06,.241),.022*s,.043*s,d%3?Di:kr,7)}t.machineArmor>=.5&&fp(n,t,u),e(q(u,Ct,.189*s),.28*s,.12*s,kr,40),r(d=>q(u,Ct,s*(.246+.138*d)),d=>s*(.005+.197*Math.sqrt(1-d*d)),np,10,28,1,!0,ie);for(let d of Zt){let p=[Gt+d*(.72+s),.32,h+.61];o(p,.52,ci);for(let m=0;m<6;m++){let b=q(p,[d*(m-2.5)*.16,0,.11*Pe(m)]),x=ue(b,q(b,[d*2,.34*l,-.13*m]),q(b,[-d*1.26,.51*l,.27*m]),q(u,[d*(.83+.017*m)*s,-.14*s,-.11*m]));r(x,.086+m*.013,m%2?li:ci,17,7)}if(t.machineArmor>=.5){let m=q(u,[d*.84,-.37,.098],s),b=q(p,[d*.4,2.62,.96]);n.beam(p,b,.93,.81,kt,.69),n.beam(b,m,.74,.76,Fn,.57),n.rod(q(m,Ct,.47),q(b,Ct,.47),.123,Kt),Xs(n,m,.51,.97),Xs(n,b,.61,1.07)}}}function vM({block:n,tube:t,rod:e,panel:i},r){if(!vr(r)||r.riverEnabled)return;let o=r.machineBays+r.machineArms+r.machineHoist+r.machineCrew+r.machineLab+r.machinePylons+r.machineHull+r.machineRobot+r.machineWeld+r.machineCranes>0,a=Math.max(5.23,r.machineWidth+1.2);n(Gt,1.17,-4.71,2*a,10.31,2.66,o?Pt:Rc,!0),n(Gt,6.34,-3.42,2*a,.135,.32,o?Kt:Si);for(let s of Zt){if(o){n(Gt+s*(a+.17),2.83,-4.25,.87,7.15,2.86,Zi,!0);for(let l=0;l<3;l++){let h=Gt+s*(1.43+(a-1.44)*(l+.5)/3);i([h,5.66,-3.02],(a-1.51)*.311,.94,.28,l===1?Fn:kt),i([h,1.07,-3.02],(a-1.51)*.311,1.82,.25,kt)}}for(let l=0;l<11;l++){let h=Gt+s*((l+1)*a/11-.21);if(o)n(h,2.69,-3.26,a*.079,7.14,.25,l%4?Dn:ke),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,Kt,6);else{let u=ue([h,-.67,-3.3],[h-s*1.26,1.95,-2.93],[h+s*.91,4.12,-3.51],[h,6.24,-3.29]),f=r.machineNerves>=.5&&l<3?Di:l%3?ci:li;t(u,c=>a*(.035+.014*qo(gn*3*c)),f,18)}}}}function Xs({disc:n,preview:t},e,i,r){n(e,i,r,Pt);for(let o of Zt){let a=s=>q(e,Ct,o*(r*.5+s*i));if(n(a(.063),i*.916,i*.14,ke),n(a(.15),i*.56,.096*i,ye),n(a(.21),i*.394,.097*i,Kt,12),n(a(.27),i*.262,.081*i,Pt,6),!(t||o<0))for(let s=0;s<8;s++){let l=gn*s/8;n(q(a(.146),[qo(l),Pe(l),0],i*.726),i*.063,.079*i,Kt,6)}}}function SM(n,t,e){let{rod:i,block:r,beam:o,foot:a,tube:s,disc:l}=n,h=t.machineZ,u=Gt+e*t.machineWidth,f=[u,1.92,h],c=[Gt+e*ma(t),t.machineLift,h],d=q(c,f,-1),p=bM(...d)*.5,m=Math.sqrt(3.75**2-p*p),b=q(Be(f,c,.5),ki(cr(d,Ct)),e*m);a([u,.49,h],1.3,Pt);for(let[y,v,M,S]of[[.55,.17,1.34,un],[.71,.23,1.21,ye],[.93,.24,1.14,ke],[1.13,.17,.98,Kt]])i([u,y-v/2,h],[u,y+v/2,h],M,S,22);r(u,1.43,h,1.52,.61,1.28,ke);for(let y of Zt)r(u+y*.64,1.6,h,.21,.72,1.35,Pt);r(u,1.44,h+.651,.84,.16,.063,Dn);function x(y,v,M){let S=q(v,y,-1),w=ki(cr(S,Ct)),_=(A,P,R)=>q(q(Be(y,v,A),w,M*P),Ct,R);o(y,v,M,.79,Pt,M*.7);for(let A of Zt){let P=(E,C,I)=>_(E,C,A*I);o(P(.03,0,.46),P(.74,.03,.46),M*.93,.187,ke,M*.71),o(P(.19,.16,.56),P(.51,.15,.56),M*.31,.041,Dn),o(P(.22,-.17,.56),P(.62,-.11,.56),M*.12,.022,hi),o(P(.64,0,.56),P(.83,0,.54),M*.68,.079,un,M*.53);let R=_(.062,A*.6,0),T=_(.87,A*.53,0);o(_(.064,A*.31,0),R,.33,.54,ke),o(_(.87,A*.24,0),T,.26,.46,ke),i(R,Be(R,T,.56),.146,Pt),i(Be(R,T,.49),Be(R,T,.58),.163,hi),i(Be(R,T,.58),T,.087,Kt);for(let E=0;E<3;E++){let C=A*(.29-.11*E),I=ue(_(.026,.16,C),_(.06,1.81+E*.19,C),_(.74,.85+.21*E,C),_(.92,.25,C));s(I,E===0?.064:.042,E===2?Kt:ye,14,6)}}}x(f,b,1.21),x(b,c,.91),Xs(n,f,.82,1.55),Xs(n,b,.72,1.29),Xs(n,c,.49,1.09);let g=q(c,ie,-.58);r(g[0],g[1],h,.81,.39,.79,Pt),r(g[0],g[1],h+.41,.73,.23,.053,ke),r(g[0],g[1],h+.46,.43,.092,.043,Pn),i(q(c,ie,-.74),q(c,ie,-.81),.25,Pn);for(let y of Zt){let v=q(c,[y*.327,-.68,0]),M=q(c,[y*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),S=q(c,[y*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);o(v,M,.23,.48,ke,.19),o(M,S,.193,.44,Kt,.047),l(v,.143,.58,Pt,12),l(M,.12,.55,Pt,12),l(q(M,Ct,.28),.068,.034,hi,6)}}function _M(n,t){let{block:e,disc:i,rod:r,torus:o,beam:a,tube:s,preview:l}=n,h=Math.round(t.machineBays),u=4.3;for(let f of Zt){let c=Gt+f*(t.machineWidth+1.78),d=Gt+f*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*u,b=8.7+(f===1?1.71:0)+p%2*1.34,x=m-u*.5,g=c+f*2.09;e(d,-1.65,x,4.18,4.23,u,Pt,!0),e(d,.51,x,4.31,.21,u,Fi),e(g,(b+.36)/2,x,4.15,b-.36,u,Pt),e(g,3.1,m,4.07,4.71,.073,ke),e(g,b-.61,m,3.97,1.16,.12,Dn),e(c,b*.51,x,.34,b,u*.89,Dn),e(c,.51*b,m,.43,b,.41,ke),e(g,b+.1,x,4.42,.21,u,Kt),e(g,b+.73,x,2.73,1.13,2.61,Dn);for(let M of[1.81,5.31,7.74]){let S=c-.47*f;e(S,M,x,1.28,.17,u,Pt),e(S-.71*f,M-.12,x,.071,.19,u,un),e(S-.65*f,M+.91,x,.07,.064,u,hi),e(S-.65*f,M+.51,x,.046,.042,u,Kt);for(let w=0;w<4;w++){let _=m-w*u/4;e(S-.65*f,M+.47,_,.067,.9,.067,hi),e(c-.21*f,M+.94,_-.57,.04,1.1,.91,iu)}e(S-.76*f,M-.19,x,.051,.033,1.57,Pn)}e(c-f*1.3,2.72,m+.57,.18,.23,.41,Pn),e(c-f*.61,2.89,m+.38,1.74,.11,.176,Pt);for(let M=0;M<4;M++){let S=g+(M-1.5)*.95,w=b+1.6+1.41*Pe(M+p+f);r([S,b,x+.91],[S,w,x+.91],.189,Kt),r([S,w-.14,x+.91],[S,w,x+.91],.233,ke),e(S,2.97,m+.12,.74,4.07,.14,Dn)}let y=[g,6.31,m+.27];i(y,1.92,.62,hi,32),i(q(y,Ct,.35),1.63,.14,ye,32),o(q(y,Ct,.47),1.75,.14,Pt);let v=(M,S,w)=>q(y,[qo(M)*S,Pe(M)*S,w]);for(let M=0;M<12;M++){let S=M*gn/12;a(v(S,.29,.55),v(S+.42,1.55,.51),.25,.11,M%3?Pt:Kt,.51),i(v(S+.14,1.89,.32),.052,.091,Kt,6),M%2===0&&r(v(S,.27,.69),v(S,1.76,.69),.038,Pt,5)}i(q(y,Ct,.63),.41,.37,ke),i(q(y,Ct,.83),.23,.074,Kt),l||o(q(y,Ct,.69),1.17,.024,Kt);for(let M=0;M<3;M++){let S=g+(M-1)*.56;s(ue([S,4.51,m+.31],[S,.97,m+.31],[S,1.76,m+1.17],[S,-.04,m+1.17]),.207,M===0?ke:Kt,9),r([S,3.14,m+.371],[S,3.44,m+.371],.247,Pt)}}}}function wM({block:n,beam:t},e,i,r){n(e,i,r,2.34,1.02,.081,Za);let o=(a,s,l,h)=>{t([e+a,i+s,r+.048],[e+l,i+h,r+.048],.067,.023,hi)};o(-.47,.39,-.47,-.36),o(-.47,-.35,-.61,-.3),o(-.83,.12,-.59,.12),o(-.59,.12,-.68,-.091),o(-.68,-.091,-.88,-.26),o(-.19,.237,-.394,.034),o(-.45,.11,-.33,-.135),o(-.33,-.135,-.11,-.28),o(.2,.31,.89,.31),o(.23,.31,.21,-.12),o(.21,-.12,.091,-.36)}function AM(n,t){let{block:e,beam:i,tube:r,rod:o,foot:a}=n,s=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,u=Gt+l*.31;for(let c of Zt){let d=Gt+c*l;a([d,.41,h],.67,Pt),e(d,s/2,h,.62,s,.77,ke),e(d,s/2,h+.41,.33,s,.074,Dn),e(d,s+.49,h,.87,.84,.92,Pt);let p=2.25;for(let m=0;m<2;m++){let b=c<0?1:-1,x=h+.28*m;r(ue([d,s,x],[d,s-p-.25*m,x+.47],[d+b*l*.62,s-p,x+.51],[Gt,s,x]),.039,ye,17,5)}i([d,s*.69,h],[d-c*1.73,s,h],.24,.39,Pt),e(d,s+1.37,h,.13,.93,.13,Pt),e(d,s+1.91,h,.21,.27,.21,bn)}for(let c of[0,1.04])e(Gt,s+c,h,l*2+.83,.23,.81,ke),e(Gt,s+c,h+.41,l*2+.83,.093,.051,un);for(let c=0;c<16;c++){let d=Gt-l+c*l/8,p=s+c%2*1.04,m=s+(c+1)%2*1.04;i([d,p,h],[d+l/8,m,h],.117,.24,Pt)}if(t.machineHull||t.machineWeld>=.5){n.railing([Gt-l,s+1.15,h+.39],[Gt+l,s+1.15,h+.39],.91,kt);for(let c of Zt){let d=Gt+c*(l-.39);for(let p=0;p<Math.floor(s/.37);p++)e(d,.32+.37*p,h+.58,.52,.047,.08,Kt);e(d-.27,s*.5,h+.58,.055,s,.08,kt),e(d+.27,s*.5,h+.58,.055,s,.08,kt),e(d-.68*c,s-.15,h+.33,.85,.12,.52,Pt),e(d-.68*c,s-.24,h+.38,.71,.087,.18,Pn)}}wM(n,Gt,s+.51,h+.46),e(Gt,s-.32,h,1.47,.36,.69,Pt),e(Gt,s-.55,h,1.15,.14,.49,Pn),e(u,s+.23,h,1.53,1.22,1.31,ke),e(u,s+.27,h+.69,1.29,.63,.11,iu);let f=[u,Math.max(.14,s-2.71),h+.78];for(let c of Zt){let d=u+c*.22;o([d,s+.11,h+.78],[d,f[1],h+.78],.043,ye,6)}Xs(n,f,.35,.53),r(c=>q(f,[.21*Pe(4.6*c),-.24-.5*c+.088*Pe(6.9*c),0]),.067,Kt,11,7)}function TM({block:n,foot:t,rod:e,tube:i,disc:r,railing:o},a,s){let l=Gt+s*(a.machineWidth*.61+.27),h=a.machineZ+2.08,u=(c,d,p)=>[l-s*c,d+.33,h+p];for(let c of Zt)t(u(.63*c,-.094,.01),.28,Pt),n(l,.216,h+.49*c,2.1,.19,.096,un);if(n(l,.22,h,2.13,.22,.96,Fi),a.machineHull&&a.machineHoist){let c=Gt+s*(a.machineWidth+1.5),d=l+s*1.04;n((d+c)/2,.24,h,Math.abs(c-d),.18,.92,Fi),n(c,.24,h-1.02,.96,.18,2.98,kt),o([d,.33,h-.41],[c,.33,h-.41],.84,Fn),o([c+.41*s,.33,h+.41],[c+.41*s,.33,a.machineZ],.84,Fn),e([c,.19,h],[c,-3.3,h],.23,Pt)}n(l-s*.56,.78,h,.22,.93,.42,Pt),n(l-s*.55,1.26,h,.39,.25,.56,ke),n(l-s*.56,1.39,h,.32,.022,.42,ye);for(let c of Zt){n(l-s*(.56+.093*c),1.407,h,.066,.019,.26,c===1?bn:Pn);let d=u(c*.18,.117,c*.083),p=u(.076+c*.105,.491,c*.114);n(d[0]-.041*s,.412,d[2],.31,.15,.168,ye),e(d,p,.105,qs),e(p,u(c*.067,.86,c*.102),.119,qs),e(Be(d,p,.49),Be(d,p,.65),.11,hi),r(p,.079,.18,Pt,9);let m=u(.13,1.258,c*.206),b=u(.212,1.037,c*.292),x=u(.445,1.132,c*.134);e(m,b,.091,qs),e(b,x,.081,qs),e(Be(b,x,.59),Be(b,x,.8),.086,hi),e(Be(b,x,.83),x,.086,ye),e(u(-.189,.866,.09*c),u(-.112,1.382,.09*c),.087,Pt)}let f=c=>u(c*.132,.79+c*.591,0);i(f,c=>.147+.053*Pe(Math.PI*c),qs,5,10,1.25),e(f(.19),f(.32),.218,Pt),e(f(.94),f(1.1),.142,ye),i(c=>u(.189,1.365+.375*c,0),c=>.046+.151*Pe(Math.PI*c)**.66,hi,8,12),i(c=>u(.287,1.488+.156*c,0),c=>.091+.055*Pe(Math.PI*c),Cc,5,10),r(u(.141,1.557,0),.073,.419,Pt,9),i(ue(u(-.107,1.24,.13),u(-.224,1.28,.32),u(.117,1.01,.34),u(.195,1.53,.193)),.027,ye,11,6),n(l+.63*s,.606,h,.46,.56,.74,Pt),n(l+.63*s,.617,h+.38,.36,.32,.03,Dn),n(l+.63*s,.93,h,.34,.091,.53,un),e(u(-.81,.64,-.18),u(-.81,1.42,-.18),.028,Kt,6),e(u(-.81,1.43,-.18),u(-.81,1.54,-.18),.045,bn,7)}function yp(n,t,e=!1){if(!X0(n))return;let i=hp(t,e);vM(i,n),n.machineRibs>=.5&&xM(i,n);for(let r=0;r<Math.round(n.machinePods);r++)yM(i,n,r);n.machineIris&&MM(i,n),n.machinePylons&&dp(i,n),n.machineLab>=.5&&pp(i,n),n.machineCables>=.5&&mp(i,n),n.machineBays>=.5&&_M(i,n);for(let r=0;r<Math.round(n.machineArms);r++)SM(i,n,r?1:-1);n.machineRobot&&gp(i,n),n.machineWeld>=.5&&(au(i,n,-1),n.machineArms>=1.5&&au(i,n,1)),n.machineHoist&&AM(i,n),n.machineHull&&bp(i,n),n.machineCranes>=.5&&xp(i,n);for(let r=0;r<Math.round(n.machineCrew);r++)TM(i,n,r?1:-1)}var PM=2*Math.PI,Lt=n=>Math.exp(-n*n),Dr=(n,t)=>Math.sign(n)*Math.abs(n)**t;function De(n,t,e){let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)}var Xo=220;function cu(n){let t=n.maskScale,e=t*n.maskWidth,i=t*(.74+.26*n.maskCrane);return(r,o,a,s=Xo)=>({p:[n.maskX+e*r,n.maskY+i*o,n.maskZ+t*a],n:[0,0,0],finish:s})}function Fr(n,t,e,i,r="vertical"){let o=Array.from({length:t},(u,f)=>{let c=PM*f/t;return r==="face"?c-.62*Math.sin(c):c}),a=Array.from({length:e+1},(u,f)=>{let c=i(f/e);if(f>0&&f<e)return o.map(c);let d=c(0);return d.n[1]=f===0?-1:1,Array(t).fill(d)});function s(u,f){let c=a[u]?.[f];if(!c)throw new RangeError("Spillway vertex outside the sampled rings");return c}for(let u=1;u<e;u++)for(let f=0;f<t;f++){let c=s(u,f),d=s(u,(f+t-1)%t).p,p=s(u,(f+1)%t).p,m=s(u-1,f).p,b=s(u+1,f).p,x=p[0]-d[0],g=p[1]-d[1],y=p[2]-d[2],v=b[0]-m[0],M=b[1]-m[1],S=b[2]-m[2],w=g*S-y*M,_=y*v-x*S,A=x*M-g*v,P=Math.sqrt(w*w+_*_+A*A);c.n[0]=w/P,c.n[1]=_/P,c.n[2]=A/P}if(r==="shaft")for(let u of[0,e]){let f=s(u,0),c=u?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=s(c,p);d[0]+=f.p[0]-m[0],d[1]+=f.p[1]-m[1],d[2]+=f.p[2]-m[2]}f.n=ki(d)}function l(u,f){return(u.p[0]-f.p[0])**2+(u.p[1]-f.p[1])**2+(u.p[2]-f.p[2])**2}function h(u,f,c){let d=u.finish===f.finish&&u.finish===c.finish?u.finish:[u.finish,f.finish,c.finish];n(u.p,f.p,c.p,5.125,d,u.n,f.n,c.n)}for(let u=0;u<e;u++)for(let f=0;f<t;f++){let c=(f+1)%t,d=s(u,f),p=s(u,c),m=s(u+1,c),b=s(u+1,f);u===0?h(p,m,b):u===e-1?h(d,p,b):l(d,m)<l(p,b)?(h(d,p,m),h(d,m,b)):(h(d,p,b),h(p,m,b))}}var EM=225,lu=232,RM=233,{sin:ui,cos:_i,PI:Ka}=Math,CM=.442;function Mp(n,t,e,i,r,o,a,s){Fr(n,s?10:18,s?14:28,l=>{let h=e(l),u=ki(q(e(l+.002),e(l-.002),-1)),f=ki(cr(u,i)),c=cr(f,u),d=r(l)*ui(Ka*l)**.24,p=a===lu?.743+.119*_i(6.3*l):.21+.29*_i(5*l),m=.73*p+.176*ui(11*l),b=a===lu?.62*De(0,.24,l)*(1-De(.57,.88,l)):0;return x=>{let g=Dr(ui(x),.79),y=Dr(_i(x),.79),v=Lt((y-p)/.193)*Lt((l-.49)/.43)+b*Lt((y+m)/.183),[M,S,w]=q(q(h,f,o*d*g*(1-.23*v)),c,d*y);return t(M,S,w,a+.36*v+.089*(1-De(0,.21,l)))}},"shaft")}function vp(n,t,e,i,r){let o=n.maskCheeks-.45,a=1.946+.16*o,s=ue([i*1.16,1.19,.52],[i*(a+.32),1.44,.884],[i*(a+.29),1.049,-.91],[i*1.49,1.29,-1.82]);if(Mp(t,e,s,ie,u=>.147+.221*Lt((u-.109)/.197)+.106*Lt((u-.82)/.147)+.058*o,1.084,Xo,r),!n.maskJaw)return;let l=n.maskJaw;if(Fr(t,r?20:40,r?18:34,u=>{let f=1.365*u-2.19*l*(1-u),c=Lt((u-.19)/.215),d=1.731-.086*c+.213*Lt((u-.61)/.341),p=ui(Ka*u)**.32,m=(.302+.193*c+.038*_i(u*6)+.066*Lt((u-.82)/.112)+.059*o)*p,b=p*(1.215+.946*c+.064*u);return x=>{let g=Dr(ui(x),.79),y=Dr(_i(x),.69),v=Lt((u-.61)/.24)*Lt((y-.47*u+.17)/.46),M=Lt((u-.244)/.132)*Lt((y-.742)/.183),S=Lt((y+.45-.461*u)/.139)*Lt((u-.63)/.249),w=Lt((u-.782-.073*y)/.044),_=Lt((u-.227)/.041)*Lt((y-.606)/.081)*De(.21,.63,i*g),A=-.641+b*y+.191*c-.332*u;return e(i*(d-.363*c*y)+m*g*(1-.38*v-.227*M+.183*S-.114*w-.313*_),f+l*(.21*c*y+.111*c*i*g+.109*c*y*y),A,Xo+.323*v+.26*M+.201*w+.311*_+.231*(1-De(0,.21,u)))}}),!n.maskTusks)return;let h=Math.min(1,1.19*l)*n.maskTusks;for(let u=0;u<3;++u){let f=u===0,c=1.046-.346*u,d=1.367+u*.061,p=.264-l*(1.524-.036*u),m=.218+h*(f?1.096+.057*n.maskOdd*i:.813-.069*u);Fr(t,r?10:16,r?8:14,b=>{let x=ui(b*Ka)**(f?.503:.226),g=(f?.243*(1-.711*b):.132)*x,y=h*b*(f?.056+.342*b:.178),v=h*b*(1-.96*b)*(f?.52:.134);return M=>{let S=Dr(ui(M),.73),w=Dr(_i(M),.764),_=Lt((S+.083*w)/.26)*(f?.24:1);return e(i*(d-y)+g*S,p+m*b-.071*_*b*x,c+1.227*g*w*(1-.18*_)+v,RM+Math.min(.477,.431*(1-De(.136,.568,b))+.109*_))}})}}function Sp(n,t,e,i,r){let o=Math.round(n.maskRibs);for(let a=0;a<o;++a){let s=.085*n.maskOdd*i*_i(1.8*a),l=n.maskRibSpan*(1.91+1.01*a+s),h=ue([i*1.47,.41-.279*a,-1.36],[i*(2.61+l),.221-.142*a,.36+.61*a],[i*(2.34+.63*l),-2.73-.79*a+s,2.738+.76*a],[i*(1.24+.53*a),-3.06-.91*a,.86+.21*a]);Mp(t,e,h,[0,0,1],u=>(.172+.29*(1-u)**5+.085*Lt((u-.23)/.116)+.059*Lt((u-.391)/.058)-.032*Lt((u-.46)/.053)-.081*u**4)/(1+.086*a),1.32,lu,r)}}function IM(n,t,e,i){let r=(2*i+1)/e-1,o=Math.abs(r),a=n.maskOdd*ui(i*8.17+.52),s=n.maskOdd*_i(i*3.713-.32),l=Lt((o-CM)/.084),h=Lt(o/.228),u=De(.51,.76,o),f=Lt((o-.62)/.114),c=r*1.172,d=.182+.019*o*o,p=(.114*a-.131*s)/(1+.52*n.maskOdd**2),m=n.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*f-.082*u),b=Math.min(.32,(1.383+.142*h-.114*l)/e),x=1.402*ui(c),g=1.199-1.569*(1-_i(c))-.466*o**6;return y=>{let v=ui(Ka*y)**(.211+.26*l+.056*u),M=Lt((y-.63)/.156),S=b*v*(1.013+.113*M-(.616*l+.125*u)*(1-y)),w=(.181+.048*u-.076*h*(1-y)**2)*v,_=.5-.5*_i(Ka*y),A=_+(y-_)*(.31+.69*l),P=d-m+(m+.332)*A,R=b*(1-y)*(.481*a+.191*r+(.31*a+.096*s)*y),T=c+(1-y)*.157*a,E=n.maskBite*(1-y)*(.132+.081*a+.025*s+.112*h+.404*l*(y-.223));return C=>{let I=Dr(ui(C),.685),L=Dr(_i(C),.788),k=Lt((I+.113*s)/.279)*u,D=Lt((I+.618*s)/.296)*Math.max(0,a),F=Lt((I-.279+.046*s)/.151)*(1-l),U=Lt((I+.51*s+.122*ui(y*16))/.122)*Lt((y-.123)/.22),N=R+S*I*(1+.074*s*I-.112*D*Lt(y/.22)),B=w*L*(1-.113*F-.069*U)+E,z=.423*Math.abs(I)**6+.127*F*v+.39*U+.511*De(.417,.811,y);return t(x+N*_i(T)+B*ui(T),P+v*(.058*a*I+(.098*k+.115*D)*Lt(y/.168)),g-N*ui(T)+B*_i(T),EM+Math.min(.477,z))}}}function _p(n,t,e,i){let r=Math.round(n.maskFangs);for(let o=0;o<r;o++)Fr(t,i?12:24,i?10:16,IM(n,e,r,o))}var aR=new Array(16).fill(0);function wp(n,t,e){let i=n.maskRegalia;if(!i)return;let r=n.maskScale,o=r*(.74+.26*n.maskCrane);function a(f,c,d){return[n.maskX+f*r*n.maskWidth,n.maskY+o*(c+Math.max(0,c-2.67)*(n.maskCrane-1)*.68),n.maskZ+d*r]}function s(f,c,d,p,m=.18,b=0){let x=0,g=0,y=0,v=f.at(-1);if(!v)return;for(let A of f)x+=A[0],g+=A[1],y+=v[0]*A[1]-v[1]*A[0],v=A;x/=f.length,g/=f.length,y<0&&f.reverse();let M=f.map(([A,P])=>{let R=c-b*(A-x);return{back:a(A,P,R-d),bevel:a(A,P,R-Math.min(.11,d*.56)),face:a(A+(x-A)*m,P+(g-P)*m,R+b*(A-x)*m)}});function S(A,P,R){let T=P[0]-A[0],E=P[1]-A[1],C=P[2]-A[2],I=R[0]-A[0],L=R[1]-A[1],k=R[2]-A[2],D=E*k-C*L,F=C*I-T*k,U=T*L-E*I,N=Math.hypot(D,F,U),B=[D/N,F/N,U/N];t(A,P,R,5.125,p,B,B,B)}let w=M[0],_=M.at(-1);if(!(!_||!w))for(let A of M)S(_.back,A.back,A.bevel),S(_.back,A.bevel,_.bevel),S(_.bevel,A.bevel,A.face),S(_.bevel,A.face,_.face),_!==w&&A!==w&&(S(w.face,_.face,A.face),S(w.back,A.back,_.back)),_=A}function l(f,c,d,p,m,b=e?10:18){let x=[];for(let g=0;g<b;++g){let y=g*2*Math.PI/b;x.push([f+Math.sin(y)*p,c+Math.cos(y)*p])}s(x,d,.22,m,.15)}for(let f=-5;f<=5;f++){let p=function(b,x){return[b*Math.sin(c+x),1.99+b*Math.cos(c+x)]};var h=p;let c=(.18+.051*i)*f,d=2.65+.76*i-.057*Math.abs(f)-.18*Math.abs(f%2),m=.084+.025*i;s([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),s([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(f)%2?228:229,.26)}for(let f of[-1,1]){let c=function(m,b,x,g,y=.24,v=.17){s(m.map(([M,S])=>[M*f,S]),b,x,g,v,y*f)};var u=c;let d=-.13-2.34*n.maskJaw;c([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let b=1.67+.4*m;c([[b,d],[b+.365,d],[b+.4,1.55],[b,1.51]],1.11-.13*m,1.08,227),c([[b+.116,d+.33],[b+.254,d+.33],[b+.266,1.47],[b+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}c([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),c([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),c([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*f*n.maskOdd;c([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),c([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),c([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),c([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),c([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),c([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(f*2.53,1.87,1.33,.72,227),l(f*2.53,1.87,1.47,.53,228),l(f*2.53,1.87,1.58,.4,229,8),l(f*2.53,1.87,1.7,.26,230,4),c([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),c([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}s([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),s([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),s([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var LM=222,kM=226,Yo=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function DM(n){let t=n*(Yo.length-1),e=Math.min(Math.floor(t),Yo.length-2),i=t-e,r=Yo[Math.max(0,e-1)],o=Yo[e],a=Yo[e+1],s=Yo[Math.min(e+2,Yo.length-1)];if(!r||!o||!a||!s)throw new RangeError("Height outside the skull profile");let l=h=>{let u=a[h]-o[h],f=(a[h]-r[h])*.5,c=(s[h]-o[h])*.5;return o[h]+i*(f+i*(3*u-2*f-c+i*(f+c-2*u)))};return[l(0),l(1),l(2),l(3)]}function Ap(n,t,e=!1){if(!n.maskScale)return;let i=n.maskOdd,r=n.maskCheeks-.45,o=n.maskRegalia>0?1:0,a=Math.round(n.maskFangs),s=cu(n);function l(f){let c=fd(n,f);return{x:.996+.05*i*f,y:2.04+.178*i*f,rx:.743*c,ry:.668*c}}let h=l(-1),u=l(1);Fr(t,e?94:176,e?54:99,f=>{let[c,d,p,m]=DM(f),b=.5*(p+m),x=d+.24*r*Lt((c-1.24)/.42)*De(0,.9,c),g=i*.056*De(2.67,3.88,c),y=c+Math.max(0,c-2.67)*(n.maskCrane-1)*.68,v=De(0,.126,f)*(1-De(.814,1,f));return M=>{let S=Math.cos(M),w=Math.sin(M)*x,_=Math.abs(w),A=y+w*g,P=b+(p-b)*S;if(!f||f===1)return s(w,A,P);let R=w,T=0;if(_>1.09&&P<.08&&c<3.72){let X=De(1.09,1.62,_)*(1-De(-.49,.08,P)),j=Math.hypot((P+.919+.219*(c-2.22))/1.118,(c-2.087+.106*P)/.89),K=1-De(.436,1.136,j),dt=Lt((j-1.136)/.174)*De(1.49,2.07,c),ht=Math.hypot((P+2.093+.27*(c-1.45))/.167,(c-1.45)/.205),mt=1-De(.237,1.148,ht),St=Lt((ht-1.189)/.416),At=Lt((c-1.057)/.288)*Lt((P+2.242)/.267);R+=Math.sign(w)*X*(.103*dt-.36*K+.086*St-.196*mt+.189*At),A-=X*.165*At,T=X*Math.max(.23*K,.509*mt)}if(S<=0)return s(R,A,P,Xo+T);let E=w<0?h:u,C=(_-E.x)/E.rx,I=(c-E.y-.096*(_-E.x))/E.ry,L=C-.094*I+.106*I*I,k=(Math.abs(L)**2.42+Math.abs(I+.092*C*C)**2.5)**.406,D=(1-De(.58,1.01,k))*(1+.22*Lt(k/.56)),F=Lt((k-1.098)/.171),U=Lt((_-1.766)/.261)*Lt((c-1.902)/.733),N=Lt((c-E.y-E.ry-.21*(_-E.x))/.216)*Lt((_-.86)/.77),B=Lt((_-.62)/.089)*Lt((c-E.y-E.ry+.06)/.21),z=(c-1.14)/.55,et=_/Math.max(.15,.331-.157*z),Q=.545*Lt(_/.082)*(1-De(-.69,-.21,z)),ot=(et**2.45+Math.abs(z-Q)**2.71)**.395,ct=1-De(.59,1.015,ot),yt=Lt(_/.305)*Lt((c-1.57)/.604),Mt=Lt(_/.183)*Lt((c-1.7)/.226),Vt=Lt((c-1.22-.21*(_-1.35))/.295)*Lt((_-1.57)/.57),he=Lt((_-.878)/.088)*Lt((c-E.y+E.ry+.267)/.091),se=Lt((_-1.057+.23*(c-.93))/.3)*Lt((c-.82)/.33),O=Lt((_-.68-.09*Math.sin(5.1*c))/.19)*Lt((c-.65)/.406),G=Lt((_-.475)/.46)*Lt((c-3.49)/.641),Z=Lt((_-.184-.32*(c-2.62))/.105)*Lt((c-2.84)/.453),rt=Lt((_-1.84+.416*(c-2.77))/.206)*Lt((c-3.14)/.74),W=Lt((c-.27)/.329)*(1-De(1.14,1.36,_)),Y=.138*Z+.192*rt+.164*B+.214*se+.221*he,it=De(.095,.63,S)*v,nt=Math.min(.56,.224*_*_)*(1-De(2.52,3.58,c)),lt=a?Math.cos(Math.PI*(a%2+a*.853*Math.asin(Math.min(1,_/1.402)))):0,xt=Lt(_/.064)*Lt((c-1.065)/.246),gt=Math.max(D,ct-.612*xt),V=.864*U+.171*F+.276*N-1.286*D,J=.386*yt+.205*Mt+.414*xt+.113*Lt((ot-1.07)/.164)-1.116*ct,at=(.423+.25*r)*Vt+.135*O-.044*W*lt,st=P+it*(nt+V+.12*G+J+at-Y);A+=it*W*.028*lt,o&&(st=Math.min(st,1.34-.19*_));let ft=.344*Math.sign(w)*it*D*De(.719,1.674,_),H=it*Math.min(1,Math.max(gt,1.42*Y,.276*W*lt));return s(R-ft,A,st,Xo+Math.max(T,H))}},"face");for(let f of[-1,1]){if(vp(n,t,s,f,e),Sp(n,t,s,f,e),n.maskPop<=.015)continue;let c=f<0?h:u,d=.93*c.rx*Math.min(1,n.maskPop*1.68),p=(.968-.52*o)*d,m=(.9-.24*o)*d,b=c.x*f,x=.44+.568*n.maskPop,g=f*n.maskLook*.364,y=-.18-.059*i*f,v=f*o*.2*d;Fr(t,e?24:40,e?14:28,_=>{let A=Math.PI*(_-.5),P=Math.sin(A),R=Math.cos(A);return T=>{let E=Math.sin(T)*R,C=Math.cos(T)*R,I=Math.hypot(E-g,P-y),L=(C>0?2*(1-De(.094,.587,I)):0)-.38*(1-De(0,.42,C)),k=C<0?Math.max(m,x+.48):m;return s(b+d*E,c.y+p*P+v*E,x+k*C,LM+L)}},"face");let M=g-.105,S=y+.138,w=x+m*Math.sqrt(1-M*M-S*S);Fr(t,e?8:12,e?5:8,_=>A=>s(b+d*(M+.073*Math.sin(_*Math.PI)*Math.sin(A)),c.y+p*(S-.08*Math.cos(_*Math.PI))+v*M,w+m*.037*Math.sin(_*Math.PI)*Math.cos(A),kM))}wp(n,t,e),_p(n,t,s,e)}var kc=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],Tp=(n,t)=>[n[0]+t[0],n[1]+t[1],n[2]+t[2]],hu=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],$a=([n,t,e])=>{let i=1/(Math.hypot(n,t,e)||1);return[n*i,t*i,e*i]},Qa=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e,n[2]+(t[2]-n[2])*e];function uo(n,[t,e,i],r=0,o=1){let a=Math.cos(r),s=Math.sin(r),l=([u,f,c])=>[a*u+s*c,f,a*c-s*u],h=u=>{let[f,c,d]=l(u);return[t+o*f,e+o*c,i+o*d]};return(u,f,c,d,p,m,b)=>n(h(u),h(f),h(c),d,p&&l(p),m&&l(m),b&&l(b))}function Ni(n,t,e,i=1){let r=(s,l)=>s[Math.max(0,Math.min(s.length-1,l))],o=(s,l)=>{let h=kc(r(t[s],l+1),r(t[s],l-1)),u=kc(r(t,s+1)[l],r(t,s-1)[l]),[f,c,d]=$a(hu(h,u));return[f*i,c*i,d*i]},a=t[0].map((s,l)=>o(0,l));for(let s=1;s<t.length;s++){let l=t[s].map((d,p)=>o(s,p)),h=t[s-1],u=t[s],f=e[s-1],c=e[s];for(let d=1;d<h.length;d++)n(h[d-1],h[d],u[d],[f,f,c],a[d-1],a[d],l[d]),n(h[d-1],u[d],u[d-1],[f,c,c],a[d-1],l[d],l[d-1]);a=l}}function $e(n,t,e,i,r=8,o=[0,0,1]){let a=e.map(l=>typeof l=="number"?[l,l]:l),s=t.map((l,h)=>{let u=$a(kc(t[h+1]??l,t[h-1]??l)),f=$a(hu(o,u)),c=hu(u,f),[d,p]=a[h],m=(b,x)=>[f[0]*b+c[0]*x,f[1]*b+c[1]*x,f[2]*b+c[2]*x];return Array.from({length:r+1},(b,x)=>{let g=Math.cos(pt*x/r),y=Math.sin(pt*x/r);return{p:Tp(l,m(d*g,p*y)),n:$a(m((p||1)*g,(d||1)*y))}})});for(let l=1;l<t.length;l++){let h=s[l-1],u=s[l],f=a[l-1],c=a[l],d=kc(t[l],t[l-1]),p=Math.hypot(...d),m=(f[0]+f[1]-c[0]-c[1])/(2*p),b=({n:x})=>$a(Tp(x,Qa([0,0,0],d,m/p)));for(let x=1;x<=r;x++){let g=h[x-1],y=h[x],v=u[x-1],M=u[x];f[0]&&n(g.p,y.p,M.p,i,b(g),b(y),b(M)),c[0]&&n(g.p,M.p,v.p,i,b(g),b(M),b(v))}}}var FM=24,Pp=25,Ys=31,NM=.3;function Dc(n,t,e=!1){let i=Ys+(e?.3:0),r=t?8:12,o=(f,c=0,d=0)=>[c,f-NM,d],a=(f,c,d=r)=>$e(n,f.map(([p])=>o(p)),f.map(([,p])=>p),c,d);a([[0,0],[.001,.071],[.006,.075],[.032,.073],[.045,.055],[.051,.032],[.066,.03],[.067,.047],[.073,.047],[.074,0]],i),a([[.184,0],[.185,.043],[.192,.043],[.193,.031],[.209,.029],[.21,.05],[.217,.048],[.236,.026],[.243,0]],i),a([[.074,.038],[.09,.056],[.118,.064],[.15,.058],[.184,.038]],Pp,r+2),a([[.074,.009],[.084,.008],[.085,0]],i,6),a([[.083,0],[.087,.006],[.097,.009],[.108,.006],[.125,0]],FM,6);for(let f of[-1,1]){let c=[[.063,.022],[.079,.05],[.081,.175],[.066,.205],[.036,.213]];$e(n,c.map(([d,p])=>o(p,f*d)),c.map(()=>.0065),i,4)}let s=t?6:8,l=Array.from({length:s+1},(f,c)=>{let d=pt/2*(c/s);return o(.187+.113*Math.sin(d),.086*Math.cos(d))});if($e(n,l,l.map(()=>.0028),i,3),t)return;let h=Pp+.3;for(let f of[.6,2.54,3.74,5.68]){let c=[[.073,.048],[.098,.068],[.135,.069],[.186,.044]];$e(n,c.map(([d,p])=>o(d,p*Math.cos(f),p*Math.sin(f))),c.map(()=>.002),h,3)}let u=Array.from({length:13},(f,c)=>o(.118,.0695*Math.cos(pt*c/12),.0695*Math.sin(pt*c/12)));$e(n,u,u.map(()=>.002),h,3,[0,1,0])}var uu=17,Ep=21,fu=.79,fi=n=>{let t=Math.sin(n*127.1+3.7)*43758.5453;return t-Math.floor(t)-.5};function UM(n,t,e,i,r,o){let s=.34600000000000003,l=(u,f=.392)=>{let c=u%3?r:-i,[d,p]=u<2?e:t;return[c,f,d+p*c]},h=u=>[0,.98893,u<2?.14834:-.14834];for(let u=0;u<4;u++)rn(n,l(u,s),l((u+1)%4,s),l((u+1)%4),l(u),o);rn(n,l(3,s),l(2,s),l(1,s),l(0,s),o),n(l(0),l(1),l(2),o,h(0),h(1),h(2)),n(l(0),l(2),l(3),o,h(0),h(2),h(3))}function Rp(n,t,e,i,r,o){let a=uo((c,d,p,m,b,x,g)=>n(c,d,p,5.125,m,b,x,g),t,e),s=uo((c,d,p,m,b,x,g)=>n(c,d,p,4,m,b,x,g),t,e),l=[0,0];for(let c=0;l[0]<i;c++){let d=l[0]+.19+.09*fi(c),p=d>i-.1?[i,0]:[d,.022*fi(c+280)];UM(a,l,p,.925+.07*fi(c+80),.925+.07*fi(c+160),uu+.85*fi(c+200)),l=p}let h=Math.max(1,Math.round(i/2.15)),u=i/h,f=o?8:12;for(let c of[-1,1]){ut(a,[.62*c,.25,i/2],.05,.094,i/2,Ep-.2);let d=p=>m=>{let b=2*p+c,x=Math.max(0,m-.35);return[fu*c+.05*fi(b+19)*x,m,p*u+.05*fi(b+29)*x]};for(let p=0;p<=h;p++){let m=2*p+c,b=d(p),x=p%2===0;$e(s,[b(r),b(.32),b(.321)],[.104,.104,0],Yi,8);let g=x?1.95+.06*fi(m+9):1.24+.16*fi(m+9),y=[[r,.122],[-.1,.12],[.35,.114],[.8,.107],[g-.02,.1],[g,.082],[g+.012,0]];$e(a,y.map(([R])=>b(R)),y.map(([,R])=>R),Ep+.7*fi(m+49),f);let v=o?[.1,.128]:[.1,.127,.127],M=Array.from({length:3*v.length+1},(R,T)=>T);if($e(a,M.map(R=>b(1+.04*R/v.length)),M.map(R=>v[R%v.length]),Ha,f),x){let R=uo(a,b(1.84));$e(R,[[.06*c,-.005,0],[.31*c,0,0],[.35*c,.015,0],[.37*c,.055,0],[.371*c,.057,0]],[.025,.023,.02,.012,0],Ys-.3,6),$e(R,[[.08*c,-.24,0],[.12*c,-.12,0],[.2*c,-.01,0]],[.018,.018,.018],Ys-.3,6),Dc(uo(R,[.29*c,.024,0],pt/4+.6*c+.3*fi(m+69),1.85),o)}if(p===h)break;let S=o?6:10,w=.27+.12*fi(m+59),_=b(1.06),A=d(p+1)(1.06),P=Array.from({length:S+1},(R,T)=>{let E=T/S,[C,I,L]=Qa(_,A,E);return[C,I-4*w*E*(1-E),L]});$e(a,P,P.map(()=>.021),Ha,o?5:7,[0,1,0])}}for(let c=0;c<=h;c++){let d=c*u;for(let p of[-1,1]){let m=d+.135*p;ut(a,[0,.21,m],.99+.05*fi(c+p),.062,.024,uu+.3+.2*fi(c+5)),ut(a,[0,-.2,m+.04*p],Math.hypot(fu,.36),.05,.018,uu+.2,p*Math.atan2(.36,fu))}}}var Ui=22,jo=23,js=7,Fc=3.52,BM=.017,Zo=-.013,OM=.297,zM=n=>n<.56?.018+.637*(1-(1-n/.56)**2.1):.655-.225*((n-.56)/.44)**2,du=n=>.425+.26*(1-n)**2.5+.1*n**4,VM=n=>-.165+.07*(1-n)**5+.15*Math.max(0,(n-.45)/.55)**2.2;function di(n,t,e,i=0){let r=t*pt/4,o=.13+.68*(1-n)**3+.2*n**3,a=(1-o)*Math.sin(r)**.85+o*t**.9,s=(1-o)*(1-Math.cos(r)**.85)+o*t**1.1,l=VM(n),h=zM(n),u=(.05*(1-t)+.36*(1-t)**3.2)*(1-n)**2.6-.13*(1-s)*n**4,f=Math.hypot(h,du(n)-l),c=(du(n)-l)*Math.sin(r)+.12,d=-h*Math.cos(r),p=i/Math.max(.3*f,Math.hypot(c,d));return[e*Math.max(.012,a*h+c*p),l+s*(du(n)-l)+d*p,Fc*n-1.84+u]}function t0(n,t,e=Zo){let i=0,r=1;for(let o=0;o<18;o++){let a=(i+r)/2;di(n,a,1,e)[1]<t?i=a:r=a}return r}var Dp=[0,.69,-1.87],Cp=(n,t)=>di(n,t0(n,t),1,Zo)[0],Ip=n=>(n+1.84)/Fc;function Lp(n,t,e){let i=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),r=(o,a)=>$e(n,o.map(([s])=>t.map((l,h)=>l+(e[h]-l)*s/i)),o.map(([,s])=>s),a,8,[0,1,0]);r([[0,0],[.003,.018],[.13,.017],[.135,.024],[1.2,.023],[1.64,.017],[1.75,[.032,.015]],[1.88,[.062,.011]],[2.06,[.07,.009]]],Ui+.3),r([[2.06,[.07,.009]],[2.22,[.071,.008]],[2.33,[.06,.007]],[2.35,0]],Fh),r([[.62,.023],[.625,.028],[.88,.028],[.885,.023]],Ui-.45)}function kp(n,[t,e,i,r],o,a){let s=[0,0,a?1:-1];n(t,e,i,o,s),n(t,i,r,o,s)}function Fp(n,t,e,i){let r=e?12:26,o=Array.from({length:r+1},(g,y)=>y/r);for(let g of[-1,1]){let y=(R,T)=>o.map(E=>di(E,R,g,T*Math.min(1,.25+8*E)));for(let R=0;R<js;R++){let T=R===js-1?Fh:Nh,E=y(R/js,R?BM:0);Ni(n,[E,y((R+1)/js,.002)],[T-.4,T+.4],-g),R&&Ni(n,[y(R/js,.002),E],[T-.45,T-.45],-g);let C=(I,L)=>di(1,I/js,g,L);kp(n,[E.at(-1),C(R+1,.002),C(R+1,Zo),C(R,Zo)],Ui,!0)}let v=[0,.25,.5,.75,1];Ni(n,v.map(R=>o.map(T=>{let E=t0(T,.09);return di(T,E+(1-E)*R,g,Zo)})),v.map(R=>Ui-.35+.25*R),g);let M=[[-.034,-.032],[-.034,.012],[.032,.012],[.032,-.03],[-.034,-.032]].map(([R,T])=>o.map(E=>{let C=di(Math.min(E,.9945),1,g);return[g*Math.max(.002,g*C[0]+R),C[1]+T,C[2]]}));for(let R=1;R<M.length;R++)Ni(n,[M[R-1],M[R]],[Ui+.42,Ui+.42],g);for(let R of[0,r])kp(n,M.map(T=>T[R]),Ui+.42,R>0);let S=e?7:15;for(let R=0;R<S;R++){let T=.1+.83*R/(S-1),E=t0(T,.09),C=[0,.3,.65,1].map(I=>di(T,E+(.985-E)*I,g,Zo-.007));$e(n,C,C.map(()=>[.012,.018]),Ui+.05,5)}let[w,_,A]=di(Ip(.2),1,g);ut(n,[w,_+.018,A],.027,.012,.1,Ui);let P=Array.from({length:8},(R,T)=>{let E=Math.PI*(1.08+.84*(1-T/7))+(T===0?.5:T===7?-.5:0);return[w,_+.092+.04*Math.sin(E),A+.042*Math.cos(E)]});$e(n,P,P.map(()=>.008),qt,6,[1,0,0]),$e(n,[[w,_+.02,A],[w,_+.055,A]],[.013,.009],qt,6)}let a=[-1,-.5,0,.5,1],s=t0(1,.1,0),l=(g,y)=>y.map(v=>a.map(M=>{let[S,w,_]=di(1,Math.min(1,v),1);return[S*M,w+(v>1?.02+.035*(1-M*M):0),_+g]})),h=l(.004,[0,.2,s]),u=l(.004,[s,.58,.79,1,1.01]),f=l(-.024,[0,.2,s,.58,.79,1,1.01]);Ni(n,h,h.map(()=>Nh+.2)),Ni(n,u,u.map(()=>jo+.35)),Ni(n,f,f.map(()=>jo-.1),-1),Ni(n,[u.at(-1),f.at(-1)],[jo+.25,jo+.25]);let c=[.971,.97,.8,.62,.44,.27,.12,0].map(g=>{let[,y,v]=di(g,0,1);return[0,y-.028,v]});for(let g of[.05,.1,.17,.26,.38,.55,.75,1]){let[,y,v]=di(0,g,1);c.push([0,y-.028*(1-g)**6,v-.012])}let[,d,p]=c.at(-1);c.push([0,d+.07,p-.014],[0,d+.074,p-.014]);let m=c.map((g,y)=>y===0||y===c.length-1?0:y<8?[.043,.016]:[.036,.027]);$e(n,c,m,Ui+.2,8,[1,0,0]),Ni(n,o.map(g=>[-1,1].map(y=>di(g,t0(g,.095),y,Zo))),o.map(()=>Ui-.45),-1);for(let g=-2;g<=2;g++){let y=.155*g,v=Array.from({length:60},(w,_)=>.1+.0135*_).filter(w=>Cp(w,.115)>Math.abs(y)+.085),M=Fc*v[0]-1.84,S=Fc*v.at(-1)-1.84;ut(n,[y,.114,(M+S)/2],.069,.009,(S-M)/2,Ui+.12*Math.sin(g*5))}let b=(g,y,v,M=OM)=>{let S=(_,A)=>{let P=Cp(Ip(_),M-.012);return[[-P,A,_],[P,A,_]]},w=[S(g-y,M-.026),S(g-y,M),S(g+y,M),S(g+y,M-.026),S(g-y,M-.026)];for(let _=1;_<w.length;_++)Ni(n,[w[_-1],w[_]],[jo+v,jo+v],-1)};b(-.93,.115,.1),b(-.1,.125,.25);for(let[g,y]of[1.1,1.215,1.33,1.445].entries())b(y,.052,.1*Math.sin(g*3));b(.62,.025,-.1,.17);let x=[.004,.04,.08,.11];if(Ni(n,x.map(g=>[-1,1].map(y=>{let[v,M,S]=di(g,1,y);return[v,M+.008,S]})),x.map(()=>jo+.2),-1),Lp(n,[.15,.324,-.32],[.29,.66,1.98]),Lp(n,[-.26,.328,1.32],[-.17,.325,-1.03]),i>0){let[,g,y]=di(.075,1,1),v=e?4:7,M=Array.from({length:v+1},(S,w)=>{let _=Math.min(3.6,3.9*w/v);return[0,w?.4+.12*Math.sin(_):0,.12-.12*Math.cos(_)]});$e(uo(n,[0,g,y],0,i),M,M.map((S,w)=>w<v?.012:0),Ys+.3,e?5:7,[1,0,0]),Dc(uo(t,[0,g+.385*i,y+.236*i],.5,i),e,!0)}}var Nc=pt/4,ve=28,Zs=24,pu=[-1,1];function Np(n,t){let e=t?Zs:3*Zs;Qt(n,[0,0,0],[[-.46,1.331,ve],[-.46,1.387,ve],[.46,1.387,ve],[.46,1.331,ve],[-.46,1.331,ve]],e,Nc),Qt(n,[0,0,0],[[-1.04,0,Ht],[-1.04,.15,ve],[-.57,.15,Ht],[-.57,.391,ve],[-.53,.425,ve],[-.314,.425,Ht],[-.27,.22,ve],[.27,.22,Ht],[.314,.425,ve],[.53,.425,ve],[.57,.391,Ht],[.57,.15,ve],[1.05,.15,ve],[1.05,0,ve]],t?16:32,Nc);for(let i of pu){let r=i*.439;Qt(n,[0,0,r],[[-.052,1.306,Ht],[-.052,1.64,ve],[-.026,1.665,ve],[.037,1.665,Ht],[.069,1.637,ve],[.069,1.585,Ht],[.046,1.569,ve],[.046,1.388,Ht],[.077,1.371,ve],[.077,1.313,Ht],[.045,1.286,ve],[-.052,1.306,ve]],e,i*Nc),Qt(n,[0,0,r],[[-.052,.646,ve],[-.052,.711,Ht],[.058,.711,ve],[.077,.689,Ht],[.077,.646,ve],[-.052,.646,ve]],e,i*Nc);for(let o=0;o<Zs;o++){let a=o*pt/Zs;if(ut(n,Ve(a,1.483,i*.493),.105,.071,.013,ve,a),ut(n,Ve(a,1.483,i*.517),.046,.046,.013,Ht,a+pt/8),!(o%2)){ut(n,Ve(a,.858,r),.061,.489,.053,ve,a),ut(n,Ve(a,.837,r+.056*i),.019,.461,.009,Ht,a);for(let s of pu){let l=Ve(a+s*.181,1.323,r),h=Ve(a+s*.061,.865,r);le(n,h,l,.038,ve,5),ut(n,h,.043,.043,.049,ve,a)}if(ut(n,Ve(a,.39,r),.083,.088,.093,ve,a),ut(n,Ve(a,.383,i*.556),.037,.037,.02,qt,a+pt/8),!t)for(let s of[.678,1.34])ut(n,Ve(a,s,i*.517),.028,.028,.016,qt,a+pt/8)}}}for(let i=0;i<Zs;i++){let r=i*pt/Zs,o=(a,s,l)=>Ve(r+s,a,.401*l);rn(n,o(1.346,-.08,1),o(1.62,-.042,1),o(1.62,-.042,-1),o(1.346,-.08,-1),ve),rn(n,o(1.62,-.042,1),o(1.773,.034,1),o(1.773,.034,-1),o(1.62,-.042,-1),ve);for(let a of pu)ut(n,o(1.66,-.019,a),.041,.132,.018,ve,r+.71);ut(n,Ve(r+.034,1.754,0),.043,.015,.414,Ht,r+.54)}}var Up=26,Uc=27,Jo=28,mu=29,Bp=30,Bc=24,Js=pt/4;function HM(n,t,e,i){let r=(o,a,s)=>[o*Math.sin(t)+a*Math.cos(t),o*Math.cos(t)-a*Math.sin(t),e+s];for(let o of[-1,1]){let a=.059*o;rn(n,r(.3,-.078*o,a),r(.3,.078*o,a),r(1.419,.05*o,a),r(1.419,-.05*o,a),Uc),rn(n,r(.3,.078*o,a),r(.3,.078*o,-a),r(1.419,.05*o,-a),r(1.419,.05*o,a),Uc)}ut(n,r(.398,0,0),.087,.073,.072,Ht,t),ut(n,r(.86,0,0),.078,.066,.063,Jo,t),ut(n,r(.86,0,i*.064),.034,.034,.011,qt,t+pt/8),ut(n,r(1.331,0,0),.068,.056,.065,Ht,t),le(n,r(.866,.054,0),Ve(t+pt/12,1.39,e),.017,qt,5)}function GM(n,t,e){let i=t*.43,r=e?24:72;Qt(n,[0,0,i],[[-.052,1.35,qt],[-.08,1.375,Uc],[-.08,1.523,qt],[-.065,1.55,Jo],[.065,1.55,qt],[.08,1.523,Uc],[.08,1.375,qt],[.052,1.35,Ci],[-.052,1.35,Ci]],r,Js),Qt(n,[0,0,i],[[-.035,.823,qt],[-.035,.897,Ht],[.035,.897,qt],[.035,.823,Ht],[-.035,.823,Ht]],r,Js);for(let o=0;o<Bc;o++){let a=pt*o/Bc;o%2===0&&HM(n,a,i,t),ut(n,Ve(a,1.45,t*.517),.036,.091,.013,Ht,a),e||Qt(n,Ve(a,1.45,t*.529),[[0,.041,vi],[.018,.041,qt],[.026,.033,qt],[.026,0,qt]],6,t*Js)}}function WM(n){for(let t=0;t<Bc;t++){let e=pt*t/Bc;ut(n,Ve(e,1.52,0),.04,.136,.402,Up,e),ut(n,Ve(e+.018,1.702,0),.036,.082,.395,Up,e+.44),ut(n,Ve(e+.034,1.753,0),.044,.021,.408,Ht,e+.44);for(let i of[-1,1])ut(n,Ve(e+.013,1.649,i*.387),.054,.112,.018,Jo,e+.31)}}function qM(n,t,e,i){let r=.81*t;for(let o of[-1,1]){let a=o*.73;Qt(n,[a,0,r],[[e,.274,Yi],[-1.225,.247,Yi],[-1.225,0,Yi]],8),Qt(n,[a,0,r],[[i-.09,.277,on],[i+.055,.268,Ht],[i+.079,.272,on],[-1.236,.253,on],[-1.124,.256,Ht],[-1.115,.285,on],[-1.041,.283,on],[-1.013,.25,on],[-1.013,0,on]],8);let s=-.602*o;ut(n,[a/2,-.52,r],.109,.678,.109,Ci,s),ut(n,[a*.914,-.95,r],.127,.066,.124,Jo,s),ut(n,[a*.39,-.405,r],.115,.055,.116,Ht,s),ut(n,[a*.71,-.742,r],.106,.089,.131,Ht);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])Qt(n,[a*l,h,r+t*.111],[[0,.047,vi],[.037,.047,qt],[.037,0,qt]],6,t*Js)}ut(n,[0,-.742,r],.69,.078,.118,Ci),ut(n,[0,-.81,r],.698,.013,.125,Jo),ut(n,[0,-.205,r],.36,.064,.161,Jo),Qt(n,[0,0,r],[[-.14,0,vi],[-.14,.283,Ht],[.14,.283,qt],[.14,.218,ir],[.14,0,vi]],16,Js)}function XM(n){Qt(n,Va,[[-1.08,0,qt],[-1.08,.165,vi],[-.59,.165,qt],[-.57,.36,Ht],[-.38,.36,Ci],[-.31,.22,Ci],[.31,.22,Ci],[.38,.36,Ht],[.57,.36,qt],[.59,.165,vi],[1.01,.165,Ht],[1.019,.35,qt],[1.079,.36,qt],[1.09,.326,Jo],[1.09,.178,qt],[1.146,.143,mu],[1.182,.09,mu],[1.194,0,mu]],32,Js);for(let t=0;t<16;t++){let e=pt*t/16;ut(n,Ve(e,.38,1.052),.037,.051,.033,Ht,e);let i=t%4===0?.322:.266,r=Ve(e,.17,1.128),o=Ve(e,i,1.097);n(Ve(e-.154,.174,1.089),r,o,qt),n(r,Ve(e+.154,.174,1.089),o,Ht)}}function YM(n,t,e){let i=Math.ceil(t*(e?.8:2.4));for(let r=0;r<i;r++){let o=.011+.016*(r*.618%1),a=[r,o*1.6,0],s=[r,-o*1.6,0],l=[r+o,0,0],h=[[r,0,-o],[r-o,0,0],[r,0,o],l],u=l;for(let f of h)n(u,f,a,Bp),n(f,u,s,Bp),u=f}}function Op(n,t,e){let i=t.tideWheel,r=_a(t),o=Is(n,r,Sa(t),i),a=no(n,5.25);if(t.oreForge)Np(a,e);else{let s=(-t.depth-.28-r[1])/i;for(let l of[-1,1])GM(a,l,e),qM(o,l,s,-r[1]/i);WM(a),XM(a)}t.tideSpray>0&&YM(no(n,5.265625),t.tideSpray,e)}function jM(n,t,e){let i=e?24:48;Qt(n,Va,[[t,2.06,Yi],[1.43,1.87,Yi],[1.43,0,Yi]],16),Qt(n,Va,[[-.15,2.06,on],[.45,2.02,on],[.5,2.08,on],[.63,2.08,Ht],[.68,1.98,on],[1.36,1.88,on],[2.48,1.74,on],[2.6,1.51,Ht],[2.75,1.5,qt],[2.78,1.43,on],[5.56,1.24,on],[5.74,1.73,Ht],[5.96,1.74,qt],[6.02,1.74,on],[6.07,1.09,on],[9.66,.96,Ht],[9.94,1.44,ir],[10.06,1.93,Ht],[10.23,1.94,qt],[10.28,1.94,on],[10.31,1.28,ir],[10.68,1.26,qt],[10.74,1.26,Ht],[10.81,1.15,Cs],[12.47,1.15,Ht],[12.51,1.34,ir],[12.64,1.37,qt],[12.7,1.72,Ht],[12.78,1.73,Ht],[12.88,1.43,Ht],[13.29,1.23,Ht],[13.74,.9,Ht],[14.12,.42,qt],[14.19,.51,qt],[14.27,.51,ir],[14.31,.3,Cs],[14.8,.3,qt],[14.91,.44,Ht],[15.16,.14,qt],[16.27,0,qt]],i),ut(n,[0,1.709,1.88],.51,.73,.12,ir);for(let r of[-1,1])ut(n,[.218*r,1.72,2.006],.21,.643,.029,Ci),ut(n,[.45*r,1.72,2.013],.018,.67,.021,qt),ut(n,[.23*r,1.822,2.041],.19,.026,.009,Ht),le(n,[r*.608,.48,1.86],[r*.608,.986,2.506],.061,Ht);Qt(n,[0,2.094,2.034],[[0,.218,qt],[.039,.216,qt],[.047,.163,Cs],[.053,0,Cs]],16,pt/4),ut(n,[0,1.013,2.219],.723,.055,.418,Ci),ut(n,[0,1.01,2.642],.73,.058,.027,Ht);for(let r=0;r<12;r++){let o=pt*r/12,a=pt*(r+1)/12;ut(n,be(o,1.16,11.62),.062,.88,.073,ir,0,o),le(n,be(o,1.225,10.79),be(o,1.225,12.5),.032,qt);for(let s of[10.82,11.65])le(n,be(o,1.21,s),be(a,1.21,s+.82),.016,vi,4),le(n,be(a,1.21,s),be(o,1.21,s+.82),.016,vi,4);le(n,be(o,1.47,12.85),be(o,1.25,13.31),.035,qt),le(n,be(o,1.25,13.31),be(o,.92,13.76),.033,qt),le(n,be(o,.92,13.76),be(o,.42,14.16),.03,qt),le(n,be(o,.96,8.96),be(o,1.77,10.05),.069,Ht),le(n,be(o,1.84,10.29),be(o,1.84,10.97),.037,vi);for(let s of[10.6,10.95,11.66])le(n,be(o,s>11?1.21:1.84,s),be(a,s>11?1.21:1.84,s),.027,qt);if(r%2===0)for(let[s,l]of[[1.4,3.99],[1.07,7.97]])ut(n,be(o,s,l),.197,.51,.081,ir,0,o),ut(n,be(o,s+.081,l),.134,.43,.008,Cs,0,o),ut(n,be(o,s+.1,l),.143,.023,.017,qt,0,o),ut(n,be(o,s+.053,l-.5),.237,.05,.11,Ht,0,o),ut(n,be(o,s+.045,l+.501),.219,.04,.095,on,0,o)}for(let r=0;r<22;r++){let o=1.99+r*pt/24;if(le(n,be(o,1.683,6),be(o,1.683,6.73),.022,vi,4),r<21)for(let a of[6.41,6.725])le(n,be(o,1.683,a),be(o+pt/24,1.683,a),.023,qt,4)}for(let r=0;r<28;r++){let o=1.9-.153*r,a=6.05+.153*r;ut(n,be(o,1.37,a),.154,.081,.424,Ci,0,o),ut(n,be(o,1.792,a),.144,.054,.018,Ht,0,o),le(n,be(o,1.73,a),be(o,1.73,a+.76),.022,vi),le(n,be(o,1.73,a+.76),be(o-.153,1.73,a+.913),.037,qt)}Ga(n,[0,15.37,0],.15,qt)}function zp(n,t,e=!1,i=e){let r=-n.depth-.28;n.signalTower>0&&jM(Is(t,[n.towerX,0,n.towerZ],0,n.signalTower),r/n.signalTower,e),n.tideWheel>0&&Op(t,n,e);let o=a=>(s,l,h,u,f,c,d)=>t(s,l,h,a,u,f,c,d);if(n.skiff>0&&Fp(o(5.9375),o(5.90625),i,n.skiffLamp),n.jetty>0&&(Rp(t,[n.jettyX,0,n.jettyZ],n.jettyYaw*pt/360,n.jetty,r,i),n.skiff>0)){let[a,s]=dd(n),l=[(.79-a)/n.skiff,1.06/n.skiff,-s/n.skiff],h=Array.from({length:13},(u,f)=>{let c=f/12,[d,p,m]=Qa(l,Dp,c);return[d,p-1.7*c*(1-c),m]});$e(o(5.28125),h,h.map(()=>.018/n.skiff),Ha+.4,6,[0,1,0])}}var fo=240,Nr=241,Yn=242,Vp=243,gu=244,bu=245,Oc=246,{sin:Bi,cos:Ji,PI:e0}=Math,Ks=e0*2;function Hp(n,t,e){let i=n.palaceHeight;if(!i)return;let{block:r,face:o}=oi(t),a=n.palaceBulb,s=-.72,l=-3.84,h=n.palaceSpan/2,u=Math.round(n.palaceBays);function f(S,w,_,A){let P=Ks/_,R=(E,C)=>Array.from({length:_},(I,L)=>[S+C*Bi((L-.5)*P),E,w+C*Ji((L-.5)*P)]),T=[];for(let[E,C,I]of A){let L=R(E,C);if(I!==void 0)for(let k=0;k<_;k++){let D=(k+1)%_,F=T[k],U=T[D],N=L[D],B=L[k];if(!F||!U||!N||!B)throw new Error("A palace finish needs two complete rings");C===0?t(F,U,B,5.125,I):o(F,U,N,B,I)}T=L}}function c(S,w,_,A,P,R){let T=(C,I,L)=>[S+P*C*Ji(A)+L*Bi(A),w+R*I,_-P*C*Bi(A)+L*Ji(A)];function E(C,I,L,k){let D=T(-C,.71,L),F=T(C,.71,L);o(T(-C,I,L),T(C,I,L),F,D,k),t(D,F,T(0,.71+C*.56,L),5.125,k)}E(.5,0,.008,bu),E(.39,.07,.015,Yn),E(.314,.11,.021,gu),e||(o(T(-.04,.1,.025),T(.04,.1,.025),T(.04,.9,.025),T(-.04,.9,.025),bu),o(T(-.315,.59,.025),T(.315,.59,.025),T(.315,.63,.025),T(-.315,.63,.025),bu))}function d(S,w,_,A,P,R){for(let T=0;T<_;T++){let E=T*Ks/_,C=A*Ji(e0/_);c(S+Bi(E)*C,P,w+Ji(E)*C,E,1.36*A*Bi(e0/_),R)}}function p(S,w,_,A,P,R){let T=[[_-.18*A,.91*A],[_-.045*A,1.02*A,Nr],[_,1.025*A,Yn],[_+.05*A,.9*A,Vp]],E=e?7:14;for(let I=1;I<=E;I++){let L=I/E,k=.87*(1-L)**1.5+.039+a*.41*Bi(e0*L**.82)**2;T.push([_+.05*A+L*P,k*A,Vp])}let C=_+.05*A+P;T.push([C+A*.045,A*.081,Yn],[C+A*.13,A*.085,Oc],[C+A*.19,A*.032,Yn],[C+A*.58,0,Yn]),f(S,w,R,T)}function m(S,w,_,A,P,R,T,E=-3.5){let C=A-1.64*_,I=[[E,_],[C-.37*_,_,fo],[C-.19*_,1.14*_,Nr],[C-.12*_,1.14*_,Yn],[C,1.08*_,fo],[C+.08*_,.91*_,Nr],[A-.34*_,.91*_,fo],[A-.29*_,_,Yn],[A-.15*_,1.08*_,fo]];if(f(S,w,R,I),d(S,w,R,.91*_,C+.134*_,1.09*_),T){for(let L=0;L<R;L++){let k=D=>[S+1.07*_*Bi(D),.316,w+1.07*_*Ji(D)];t([S,.316,w],k((L-.5)*Ks/R),k((L+.5)*Ks/R),4,.74)}f(S,w,R,[[-.24,1.08*_],[.33,1.08*_,Nr],[.43,_,Yn]]),C>2.4&&(d(S,w,R,_,.96,Math.min(C-1.72,2.26)),f(S,w,R,[[.51,_*1.008],[.655,_*1.022,fo],[.71,_*1.022,Yn],[.813,_,Nr]]))}p(S,w,A,1.22*_,P,R)}function b(S,w,_,A,P,R,T){let E=e?12:24,C=(D,F,U)=>_?[S-_*U,F,w+_*D]:[S+D,F,w+U],I=P+R+.39,L=(D,F,U)=>{let N=e0*D/E,B=Bi(N);return C(-Ji(N)*(A*.5+F),P+(R+F)*B*(.72+.28*B**7),U)};for(let D=0;D<E;D++){o(L(D,0,-T),L(D+1,0,-T),L(D+1,0,T),L(D,0,T),Nr);for(let F of[-T,T]){let U=F>0?D:D+1,N=F>0?D+1:D,B=L(U,0,F),z=L(N,0,F),et=ot=>[ot[0],I,ot[2]];o(B,z,et(z),et(B),fo);let Q=F*1.034;o(L(U,-.013,Q),L(N,-.013,Q),L(N,.175,Q),L(U,.175,Q),D%3===1?Yn:Nr),o(L(U,.174,Q),L(N,.174,Q),L(N,.224,Q),L(U,.224,Q),Yn)}}let k=(D,F,U,N)=>r(S,D,w,_?U:A+.08,F,_?A+.08:U,N);k(I+.045,.1,2.22*T,Yn),k(I+.184,.18,2.16*T,Nr)}let x=7.1+2.6*i,g=Math.min(.79,.287*(x-6.52)),y=x-g*1.29,v=l+.19;function M(S,w,_,A){let P=(T,E)=>{let C=Ji(T)*(_+E*A),I=Bi(T)*(_+E*A),L=C*Ji(S);return[s+L*Ji(w)+I*Bi(w),y+I*Ji(w)-L*Bi(w),v+C*Bi(S)]},R=e?18:40;for(let T=0;T<R;T++){let E=Ks*T/R,C=Ks*(T+1)/R;o(P(E,-1),P(E,1),P(C,1),P(C,-1),Oc)}}r(s,x-.1*g,v,.084,.52*g,.081,Yn),M(0,0,g,.055),M(1.12,.54,g*.82,.043),M(-1.15,-.54,g*.66,.032),f(s,v,10,[[y-g,.025],[y-g*.24,.029,Yn],[y-g*.19,g*.176,Oc],[y,g*.257,gu],[y+g*.19,g*.176,gu],[y+g*.24,.029,Oc],[y+g,.025,Yn]]),b(s,l-1.08,0,h*2+.44,6.58,x-6.58,1.64);for(let S of[-1,1]){let w=s+S*(h+.86);m(w,l,1.18,x+1.46,3.4*i,12,!0);let _=s+S*(h+4.04);m(_,l-2.4,1.44,7.42+1.48*i,2.67*i,12,!1),r((w+_)/2,5.82,l-1.67,3.6,4.56,2.5,fo),p((w+_)/2,l-1.42,8.12,.86,1.51*i,10);for(let A=0;A<u;A++){let P=l+3*A,R=P+3,T=4.2+.6*i;if(A+1===u)m(w,R,.79,T+.56,1.83*i,10,!0);else{r(w,(T-3.5)/2,R,.67,T+3.5,.66,fo,!0);for(let E of[.28,2.59,T-.11])r(w,E,R,.86,.18,.85,Nr);p(w,R,T,.56,1.33*i,8)}b(w,P+1.5,S,3,2.56,T-3.21,.32)}}m(s,l-1.08,1.55,x+3.48,3.89*i,16,!1,x+.25);for(let S of[-1,1])m(s+S*1.78,l-2.03,.47,x+2.08,1.9*i,8,!1,x+.28)}function ZM(n,t,e){return n<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(n+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(n-1.63-.19*(1-t/6.32))<.69/2+.08}function qp(n,t,e,i){let r=[],o=i&&wr(i),a=i&&!i.riverEnabled&&i.region!=="Power station",s=0,l=0,h=0;for(let u of t){let f=Math.floor(n[u.start+6]),c=f===10?"hemp":f===11?"bamboo":"grass",d=c==="grass"?Co(e,u.x,u.z,c,i,1,void 0,o):Co(e,u.x,u.z,c,i,25,r,o);if(s&&n.copyWithin(h-s,h,d?u.end:u.start),h=u.end,!d){s+=u.end-u.start;continue}u.start-=s,u.end-=s,t[l++]=u;let p=d.x-u.x,m=d.z-u.z,b=d.y-.074,x=b-u.y;u.x+=p,u.z+=m;let g=a&&f===8&&ZM(u.x,d.y,u.z);c!=="grass"&&r.push(u);for(let y=u.start;y<u.end;y+=8){let v=n[y+1]-u.y,M=f===8?Math.max(0,1-v*2.4):1;if(f===8&&v<1e-5?(n[y]=u.x+(n[y]+p-u.x)*.32,n[y+1]=d.y-.01,n[y+2]=u.z+(n[y+2]+m-u.z)*.32):(n[y]=n[y]+p*M,n[y+1]=n[y+1]+x,n[y+2]=n[y+2]+m*M),f===10||f===11)n[y+3]=u.x,n[y+4]=b,n[y+5]=u.z;else{g&&(n[y+7]=n[y+7]+8388608);let S=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let w=3;w<=5;w++)n[y+w]=n[y+w]*S}}u.y=b}return s&&n.copyWithin(h-s,h),t.length=l,n.subarray(0,n.length-s)}var Ko=2*Math.PI,Gp=[0,1,0],xu=(n,t)=>Math.sign(n)*Math.abs(n)**t;function JM(n){let t=new ca(1,n).getAttribute("position"),e=[],i=new Uint16Array(t.count),r=new Map;for(let a=0;a<t.count;a++){let s=[t.getX(a),t.getY(a),t.getZ(a)],l=s.join(","),h=r.get(l);h===void 0&&(h=e.push(s)-1,r.set(l,h)),i[a]=h}let o=e.map(([a,s,l])=>{let h=5*a+3*s,u=4*l,f=9*s+8*l+5*a,c=20*a-12*s;return[.04*Math.sin(h-u),.05*Math.sin(f)+.025*Math.cos(c),.05*Math.cos(f)-.025*Math.sin(c),.04*Math.sin(h+u),.04*Math.cos(h+u)]});return{points:e,indices:i,waves:o,shapes:new Map}}function KM(n,t,e,i){let r=1/(Math.abs(n)+Math.abs(t)+Math.abs(e)),o=e>=0?n*r:(1-Math.abs(t)*r)*(n<0?-1:1),a=e>=0?t*r:(1-Math.abs(n)*r)*(t<0?-1:1);return Math.round((1+a)*31.5)<<18|Math.round((1+o)*31.5)<<12|i}var Wp=new Map;function Xp(n,t=!1,e,i=!1){let r=n.space==="Gorge",o=uc.indexOf(n.region),a=[],s=o===10&&n.flow===0,l=o>=6||o===1||o===3||o===4,h=Math.round(n.terrainSeed),u=736+o*16493+Math.imul(h,2654435761);function f(){return u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296}let c=n.cityBasin>0||n.citySluice>0,d=t||i,p=c&&!n.foliage?1:d?n.foliage?6:4:n.foliage?19:14,m=e??new Float32Array(p*1024*1024),b=0,x=!1,g=wr(n),y=g?.pool,v=c||vr(n),M=To(n)&&!v,S=M,w=V=>Jr(n.opening,n.bankStart,V),_=n.oreForge,A=t?[0,1,2,3]:i?[0,1,2,4]:[1,2,4,7],P=[],R=[],T=[0,0,0];function E(V){if(b+V<=m.length)return;let $=new Float32Array(Math.max(b+V,m.length*2));$.set(m),m=$}function C(V,$,J,at,st,ft){m[b++]=V[0],m[b++]=V[1],m[b++]=V[2],m[b++]=$,m[b++]=J,m[b++]=at,m[b++]=st,m[b++]=ft}function I(V,$,J,at,st,ft,H){let X=$[0]-V[0],j=$[1]-V[1],K=$[2]-V[2],dt=J[0]-V[0],ht=J[1]-V[1],mt=J[2]-V[2],St=j*mt-K*ht,At=K*dt-X*mt,Tt=X*ht-j*dt,_t=1/(Math.sqrt(St*St+At*At+Tt*Tt)||1);C(V,St*_t,At*_t,Tt*_t,at,st),C($,St*_t,At*_t,Tt*_t,at,ft),C(J,St*_t,At*_t,Tt*_t,at,H)}function L(V,$,J,at,st,ft,H,X){E(24);let j=typeof at=="number"?at:at[0];x&&j===0&&(j=.01);let K=x?-1:1,dt=K*(typeof st=="number"?st:st[0]),ht=K*(typeof st=="number"?st:st[1]),mt=K*(typeof st=="number"?st:st[2]);if(j>=10&&j<11&&(ft=T),!ft)return I(V,$,J,j,dt,ht,mt);H??=ft,X??=H,C(V,ft[0],ft[1],ft[2],j,dt),C($,H[0],H[1],H[2],typeof at=="number"?j:at[1],ht),C(J,X[0],X[1],X[2],typeof at=="number"?j:at[2],mt)}function k(V,$,J,at,st,ft,H=.55,X=0,j=(f()-.5)*.6,K,dt){if(s&&$>1.4&&J<0||S&&!x||X===4||X===5&&r||!K&&X===0&&Math.abs(V)>3.1&&J>-2&&J<10.5&&$>.8&&$<4&&at<2.1||X===0&&J>2&&Math.abs(V)<4.15&&$<.32&&$>=-.12)return;let ht=f()*9,mt=(.56+.72*f())*(K==="sill"||K==="abutment"?-1:1);if(v&&!x)return;let St=g&&!x;if(St&&Jf(g,V,J,at,st,ft,j,w)||_&&!x&&sc(_,V,J))return;if(o===4&&H===.28){let pe=Zd(V,$,J,at,st,ft,j,ht,mt,w,d);if(St&&!lh(g,pe.points,pe.points.length,w))return;for(let[qe,an,Qe,Zn]of pe.faces)L(qe,an,Qe,0,Zn);return}let At=Math.cbrt(at*st*ft),Tt=A[At<.19?0:At<.6?1:At<1.4?2:3],_t=Wp.get(Tt);_t||(_t=JM(Tt),Wp.set(Tt,_t));let{points:Ot,indices:Yt,shapes:Dt,waves:Nt}=_t,Bt=Dt.get(H);Bt||(Bt=Ot.map(([pe,qe,an])=>[xu(pe,H),xu(qe,H),xu(an,H)]),Dt.set(H,Bt));let Ft=Math.cos(j),fe=Math.sin(j),Ae=X===0&&!x&&!K&&Tt>=2,Ee=Math.round(mt*2048),Se=Math.cos(ht),Fe=Math.sin(ht),xn=Math.cos(2*ht),Hn=Math.sin(2*ht);for(let pe=0;pe<Ot.length;pe++){let[qe,an,Qe]=Ot[pe],Zn=Nt[pe],lr=Zn[0]+Zn[1]*Se+Zn[2]*Fe+Zn[3]*xn+Zn[4]*Hn,Oi=1+lr,Ge=at*Bt[pe][0]*Oi,yn=st*Bt[pe][1]*Oi,po=ft*Bt[pe][2]*Oi;P[pe]??=[0,0,0];let Re=P[pe];if(Re[0]=V+Ft*Ge+fe*yn,Re[1]=$+Ft*yn-fe*Ge,Re[2]=J+po+Ge*.09,dt!==void 0&&Re[1]<-.1){let Jn=Math.min(1,(-.1-Re[1])*1.95);Re[1]+=Jn*Math.min(0,dt-Re[1]),Re[0]+=.27*Jn*Ge,Re[2]+=.15*Jn*po}if(Ae){let Jn=po?Qe*Qe/po:0,Qs=(Ge?qe*qe/Ge:0)-.09*Jn,n0=yn?an*an/yn:0;R[pe]=KM(Ft*Qs+fe*n0,Ft*n0-fe*Qs,Jn,Ee)}if(K==="sill"){let Jn=Math.max(0,Math.min(1,(an+.14)/.55)),Qs=Jn*Jn*(3-2*Jn),n0=.017*Math.sin(8*V+6*Re[2])+.011*Math.sin(5*Re[0]-2.1*Re[2]),_u=Math.max(0,Math.min(1,Math.abs(Re[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*Re[0]+ht)+lr),wu=J+1.82*Bt[pe][2]+.03*Ge+.046*Math.sin(5*Re[0]+ht)+.67*_u,sm=-wu-3.91+.287*Math.sin(2.86*Re[0])+.172*Math.cos(4.8*Re[0]+ht)+.173*Math.min(1,Math.abs(Re[0]+.72)),Vc=Math.max(0,Math.min(1,sm/.97)),am=.283+.09*Math.sin(3*V+Re[2])+.164*Math.cos(1.97*Re[0]+ht)+.63*lr,cm=Vc*Vc*(3-2*Vc)*Math.max(.103,am),lm=Es+n0+.025*(an-1)+_u+cm;Re[1]+=(lm-Re[1])*Qs,Re[2]+=(wu-Re[2])*Qs}}if(St&&!lh(g,P,Ot.length,w))return;E(Yt.length*8);let Gn=x&&X===0?.01:X,jn=x?-mt:mt;for(let pe=0;pe<Yt.length;pe+=3){let qe=Yt[pe],an=Yt[pe+1],Qe=Yt[pe+2];I(P[qe],P[an],P[Qe],Gn,Ae?R[qe]:jn,Ae?R[an]:jn,Ae?R[Qe]:jn)}}L([-40,-n.depth,-40],[-40,-n.depth,54],[40,-n.depth,54],0,1,Gp),L([-40,-n.depth,-40],[40,-n.depth,54],[40,-n.depth,-40],0,1,Gp),M&&rd(n,L,d);let D=Yd(n),F=d?156:336,U=V=>Array.from({length:Xd},($,J)=>D(Ko*V/F,J));if(!c&&!M){let V=U(0);for(let $=1;$<=F;$++){let J=U($);for(let at=1;at<J.length;at++)L(V[at-1],V[at],J[at],0,.8),L(J[at],J[at-1],V[at-1],0,.8);V=J}}y&&!y.indoor&&!c&&n.region==="Power station"&&Dh(n,L);let N=n.cityBasin>0?0:b;for(let V=0;V<10;V++){let $=-6.4+V*1.17,J=n.riverEnabled?.96:0,at=n.region==="Power station"?2:0,st=!n.riverEnabled&&!at;k($,2.45-J,-5.7-at,1.35,3.26+f()*.38,2.25,.31,0,.04,st?"abutment":void 0,-n.depth-.18),k($,Es-.75-J-f()*.23,-4.86-at,1.05,.75,1.62,.44,0,.07,st?"sill":void 0)}for(let V=0;V<28;V++){let $=f()*12-6.8,J=-2.95-f()*.65;k($,f()*1.1-.3,J,.55+f(),.55+f()*1.25,.35+f()*.65)}for(let V of[-1,1]){for(let $=0;$<54;$++){let J=f()*25-12,at=V*(6.4+f()*4.5+Math.sin(J*.56)*1.1)-.6,st=(J<0?6.2:2.2)+f()*5+Math.max(0,-J*.37),ft=l?Math.max(.12,.45-.04*J):o===5?.6:1,H=n.rockHeight*(o>=6?1.4+2.1*f():o===4?2+f()*12:ft*st),X=n.rockWidth*(o===4?.56:1+f()*1.8),j=at*(l?1.2:1)+(n.riverEnabled&&J<-2?3.2*V:0);k(j,H/2-1,J,X,H/2+1,o===4?.72:1.2+f(),o===4?.28:.42,0,(f()-.5)*.28+n.rockTilt*V*.45)}for(let $=0;$<78;$++){let J=f()*15-4,at=V*(4.8+f()*2.4+Math.sin(J*.67)*.8)-.55,st=f()*1.6+.22,ft=f()*st*1.35;k(at,ft*.34-.13,J,st,ft,st*.86)}for(let $=0;$<95;$++){let J=f()*12-2,at=V*(3+f()*2+Math.sin(J*.7))-.6,st=f()**3*.56+.06;k(at,-.08,J,st,st*.72,st*.87,.69)}}for(let V=0;V<280;V++){let $=.1+f()**2*.58,J=f()*13-7,at=-n.depth+$*(.07+f()*.32);k(J,at,f()*15-3,$,$*.85,$,.78)}k(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),k(2.15,.32,-1.72,.96,1.07,1.12,.62),k(-3.8,.05,6.7,1.44,.76,1.32),k(3.35,.02,5.95,1.64,.91,1.42),k(-2.72,-.1,6.32,.65,.47,.65),k(n.region==="Cavern"?3.62:1.6,n.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let V=0;V<50;V++){let $=Ko*V/50,J=32+f()*24,at=8+f()*12+Math.sin($*6)*6;k(Math.cos($)*J,at*.23,Math.sin($)*J,9,at*.8,10,.83,4)}for(let V=0;V<25;V++){let $=f()*1.3+.2;k(f()*25-12,7+f()*6,f()*18-12,$,$*.83,$,.6,5)}for(let V of[-1,1])for(let $=0;$<60;$++){let J=f()*9.2-7.5,at=V*(4.83+f()*1.86)-.77,st=.35+f()*1.14,ft=f()*(l?2.4:6.95);k(at,ft,J,st,.48+f(),st*1.17,.5,0,V*(f()-.22))}let B=h&&n.riverEnabled?.95:0,z=n.region==="Power station"?1.24:0,et=!n.riverEnabled&&!z?"abutment":void 0;if(k(1.08,4.86-B-z,-3.34-z,.65,1.55,.54,.47,0,void 0,et),k(-1.64,5.99-B-z,-3.46-z,.42,.53,.49,.58,0,void 0,et),k(-3.84,.96,-3.03,.74,1.93,.81,.48),n.region==="Redwall canyon")for(let V of[-1,1])for(let $=0;$<12;$++){let J=-13+$*2.57,at=V*(7.12+1.26*Math.sin($*1.75+V)+Math.max(J,0)*.49),st=Math.max(2,Math.round(n.rockHeight*(7+Math.sin(3.5+V*$*1.09)*2-Math.max(J,0)*.36)));for(let ft=0;ft<st;ft++){let H=(2.26-1.12*ft/st)*n.rockWidth;k(at+V*(.18*ft+n.rockTilt),ft*1.28-.34,J,H,1.11,2.27,.42,0,.037*V,"foundation")}}!g&&!v&&(Od(n,L,t),hd(n,L,t),Kd(n,L,t));let Q=0,ot=0;if(o===3){let V=g||_,$=[];for(let J=0;J<95;J++){let at=J/94*Math.PI,st=8,ft=f()*2-2,H=-.78+Math.cos(at)*6.8,X=Math.sin(at)*st+1.35,j=.8+f()*1.8,K=.68+f()*1.35,dt=1+f(),ht=(f()-.5)*.6;V?k(H,X,ft,j,K,dt,.48,6,ht):($.push({x:H,y:X,rx:j,ry:K,tilt:ht}),f(),f())}Q=b,!V&&!v&&t1(n,$,L,t,i,m.subarray(N,b)),ot=b}for(let V=10.7;V<n.basin-10;V+=1.36)for(let $ of[-1,1]){let J=4.7+.75*Math.sin(V*.78);k($*J,-.27,V,1.45,.66+f()*.8,1.62,.58),k($*(J+2.2),.01,V,2.6,1.44+f()*1.3,2.55,.59)}for(let V=-5;V<=5;V++)k(V*1.25,-.35,n.basin-12.5+f(),1.7,1.16+f()*.82,1.5,.59);let ct=b;if(S=!1,n.altar){let V=u,$=-.52,J=3.14;k($,-.42,J,1.59,.67,1.25,.36,0,-.024);for(let at=0;at<17;at++){let st=Ko*(at+f()*.5)/17,ft=.23+f()*.37,H=$+Math.cos(st)*1.46,X=J+Math.sin(st)*1.21;k(H,-.23,X,ft,.31+f()*.23,ft*.86,.42),k(H+.24*Math.cos(st),-.17,X+.24*Math.sin(st),.19,.22,.26)}u=V,Td(n,L)}let yt=u;if(n.fire){k(_n.x,-.24,_n.z,1.12,.69,1,.38,0,0);for(let V=0;V<13;V++){let $=Ko*V/13;k(_n.x+Math.cos($)*.65,.49,_n.z+Math.sin($)*.65,.23,.17,.2,.68)}}if(u=yt,!y&&n.region==="Power station"){Dh(n,L);for(let V of[-1,1])k(-.72+V*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,V*.15),k(-.72+V*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,V*.11);u=yt}if(n.region==="Pyramids"&&k1(n,L,t),n.region==="Ancient ruins"){d1(n,L);for(let V=0;V<4923;V++)f()}g&&(b=ct);let Mt=b;v&&(b=n.cityBasin>0?0:N);let Et=Es+.08,Vt=-.72,he=-3.26;if(n.riverEnabled&&!n.cityBasin){x=!0;let V=d?66:126,$=d?36:72,J=M?$/2:$,at=H=>{let X=26*H/V,j=M?1+.4*Math.min(1,Math.max(0,(X-1)/4)):1,K=[];for(let dt=-J;dt<=J;dt++){let ht=Math.abs(dt)/$,mt=ht<.5?ht*10:5+(ht-.5)*32,St=Vt+Math.sign(dt)*mt*j,At=he-X,Tt=ba(St,At);K.push([St,Tt,At])}return K},st=at(M?.1*V/26:0),ft=([H,,X])=>[H,-n.depth-4,X-.56];for(let H=1;H<st.length&&!M;H++){let X=st[H-1],j=st[H];L(X,ft(X),j,0,.68),L(j,ft(X),ft(j),0,.68)}for(let H=1;H<=V;H++){let X=at(H);for(let j=1;j<X.length;j++){let K=st[j-1],dt=st[j],ht=X[j-1],mt=X[j];L(K,dt,ht,0,.84),L(ht,dt,mt,0,.84)}st=X}if(!M)for(let H of[-1,1]){for(let X=0;X<11;X++){let j=Vt+H*(3.83+.81*X),K=2.1+1.34*f();k(j,Et-K-f()*1.5,he,.72+f(),K,.69+f(),.42)}for(let X=0;X<(t?54:146);X++){let j=.09+f()**2*.72,K=Vt+H*(2.86+f()**2*2.36);k(K,Et-j*.39,he-f()*23,j,j*.85,j*1.22,.57)}for(let X=0;X<16;X++){let j=.65+f()*1.1,K=Vt+H*(4.4+f()*3.14);k(K,Et-j*.92,he-f()*24,j,j*1.43,j*1.24,.46)}}x=!1}let se=b;Z1(n,L,t);let O=b;ep(n,L,t),yp(n,L,t),Ap(n,L,t),zp(n,L,t,d),Hp(n,L,t);let G=b;T1(n,L,t);let Z=R1(n,L,t),rt=b/8;function W(){let{opening:V,bankStart:$}=n;for(let J=N;V!==1&&J<b&&(!v&&J===ct&&(J=Mt),J===se&&(J=rt*8),!(J>=b));J+=8){let at=m[J],st=m[J+2];if(Math.abs(at)>35)continue;let ft=Jr(V,$,st);m[J]=at*ft,Math.floor(m[J+6])===10&&(m[J+3]=m[J+3]*ft)}}let Y,it=()=>({vertices:m.subarray(0,b),solidCount:rt,roots:a,branches:Y,architecture:{start:se/8,end:G/8},buildings:[[ct/8,v?ct/8:Mt/8],[O/8,rt]]});if(M)return n.foliage&&sd(n,L,d),it();if(!n.foliage)return W(),it();let{blade:nt,stem:lt}=kd(L,t),xt=d?2:3,gt=(V,$,J,at,st,ft,H)=>{nt(V,$,J,at,st,ft,H,.3*at,xt),nt(V,$+2.1,.12+.32*at+J,.48*at,st,ft,H*.92,1.6*at,xt+1)};if(n.riverEnabled&&!n.cityBasin){x=!0;let V=d?nt:gt;for(let $ of[-1,1])for(let J=0;J<(t?58:142);J++){let at=Vt+$*(3.08+f()*1.4),st=he-f()*23,ft=8+f()*.98;for(let H=0;H<13;H++){let X=at+f()*.22,j=st+f()*.22,K=[X,ba(X,j)-.114,j],dt=b;V(K,f()*Ko,.12+f()*.24,.16+f()*.64,.008,ft,.81);for(let ht=dt;ht<b;ht+=8){let mt=m[ht+1]-K[1],St=1+Math.max(0,mt-.085);for(let At=3;At<=5;At++)m[ht+At]=m[ht+At]*St}}}x=!1}u=318271+o*8071+Math.imul(h,2654435761);for(let V=0;V<145;V++){let $=V%2===0?-1:1,J=f()*11.6-3.3,at=$*(3.76+f()*1.35+Math.sin(J*.65)*.53)-.57;if(n.fire&&Math.hypot(_n.x-at,_n.z-J)<1.65)continue;let st=f()*.62-.06,ft=.45+f(),H=va(f()*.95,at,J,n.plantLayout);for(let X=0;X<23;X++){let j=.38+f()*.87,K=f()*Ko,dt=b,ht=[at+f()*.4,st,J+f()*.4],mt=.095+f()*.23,St=.0045+f()*.0045,At=vs(n,ht[0],ht[2]);if(g&&Math.abs(At-wt)<g.width&&ht[2]>g.start&&ht[2]<g.end){if(X%8===0)for(let Tt=0;Tt<21;Tt++)f();continue}if(gt(ht,K,mt,j,St,8+H,ft),X%8===0){let _t=j+.24,Ot=X%16===0;Ot&&nt(ht,K,.27,_t,.0028,8+H,ft,0,3);for(let Yt=0;Yt<7;Yt++){let Dt=f()-.5,Nt=.12+f()*.15,Bt=.14+f()*.27,Ft=1-.3*(1-Yt/7)/_t,fe=.27*Ft*(.39+.61*Ft),Ae=[ht[0]+fe*Math.cos(K),st+_t*Ft,ht[2]+fe*Math.sin(K)];if(Ot)for(let Ee of[0,1])nt(Ae,K+Yt*2.4+Ee*2.8+Dt,Nt*.38,Bt*.46,.003,9+H,ft,.06,xt)}}a.push({x:At,y:st,z:ht[2],start:dt,end:b})}}if(W(),o===5)for(let V of[-1,1])for(let $=0;$<20;$++){let J=f()*7-4.2,at=vs(n,V*(3.71+f()*1.58)-.73,J),st=f()*4.65+6.13,ft=b;Fd(L,[at,0,J],st,w(J),40*V+$,d),a.push({start:ft,end:b,x:at,y:0,z:J});for(let H=0;H<312;H++)f()}for(let V=0;V<(t?11:38);V++){u=1288+o*1237+Math.imul(h,2654435761)+Math.imul(V+1,2246822507);let $=V%2===0?-1:1,J=n.plantLayout==="Cultivated",at=J?7.83-Math.floor(V/2)*.55+.062*f():V<4?6.32+V*.27:f()*9-2,st=J?$*(3.73+.08*f())-.52:V<4?($<0?-3.92:2.85)+.25*f():$*(3.27+f()*.92)-.51,ft=vs(n,st,at);if(n.fire&&Math.hypot(ft-_n.x,at-_n.z)<2)continue;let H=Math.max(.16,n.basin/256)*4.23;if(g&&Math.abs(ft-wt)<g.width-H&&at>g.start+H&&at<g.end-H)continue;let X=V<4?.43:.04+f()*.51,j=10+(V<4?V*.11+.02:va(f(),ft,at,n.plantLayout)),K=V<4?1.55+f()*.35:.92+f()*.89,dt=b;if(T=[ft,X,at],n.hempForm!=="Classic fans"){Bd(n.hempForm,T,j,K,f,L,nt,t),a.push({x:ft,y:X,z:at,start:dt,end:b});continue}let ht=t?16:28;lt(T,K,.013,j,ht,.19);let mt=f()*Ko;for(let St=0;St<ht;St++){let At=St/ht,Tt=mt+St*2.4,_t=[ft,X+K*(.19+At*.81),at],Ot=.13+(1-At)*.31,Yt=.05+f()*.14;nt(_t,Tt,Ot,Yt,.005,j,.6,.06);let Dt=[ft+Ot*Math.cos(Tt),_t[1]+Yt,at+Ot*Math.sin(Tt)],Nt=(.25+f()*.22)*(1.3-.48*At);for(let Bt=-3;Bt<=3;Bt++){let Ft=1-Math.abs(Bt)*.192;nt(Dt,Tt+Bt*.41,Nt*Ft,Nt*Ft*(At*.54-.47),.029*Ft,j,.54+f()*.53,.25+.2*Ft*Nt,t?4:8)}}a.push({x:ft,y:X,z:at,start:dt,end:b})}if(sh(n)){let V=m.subarray(0,se);Q<ot&&(V=new Float32Array(se-ot+Q),V.set(m.subarray(0,Q)),V.set(m.subarray(ot,se),Q)),Q0(V,n,t,L),Q<ot&&Q0(m.subarray(Q,ot),n,t,L,!0);let $=(rt-Z)*8;G<$&&Q0(m.subarray(G,$),n,t,L)}if(ch(n)){let V=Rd(m.subarray(0,rt*8),n,t);Y=Ld(V,t,L)}return it()}function Yp(n,t,e){let i=[],r=xh(bh());for(let{x:a,z:s,start:l,end:h}of t){let u=n[l+6],f=Math.floor(u);if(f<8||f>10)continue;let c=-1/0,d=0;for(let p=l;p<h;p+=24)c=Math.max(c,n[p+1]),d=Math.max(d,Math.hypot(n[p]-a,n[p+2]-s));i.push({x:a,z:s,top:c,wide:d,kind:f===10?"hemp":"grass",from:u-f})}let{values:o}=e;for(let{plant:a,start:s,first:l,instances:h}of e.draws)if(a){let{min:u,max:f}=r.get(s),c=.25*(f.x-u.x+f.z-u.z);for(let d=16*l;d<16*(l+h);d+=16){let p=Math.hypot(o[d],o[d+4],o[d+8]),m=o[d+13];i.push({x:o[d+3],z:o[d+11],top:o[d+7]+p*f.y,wide:p*c,kind:m<0?"foreground":"shrubs",from:Math.abs(m)})}}return i}function jp(n,t=!1,e,i=!1){let{vertices:r,solidCount:o,roots:a,architecture:s,buildings:l,branches:h}=Xp(n,t,e,i),u=n.space==="Gorge"&&!n.riverEnabled&&n.region!=="Power station",f=new cc(r,o,n.basin,n.depth,u);f.branches=h;let c=vd(n,f);f.solid=_d(f,r,o),f.built=Sd(f,r,l);let d=qp(r,a,f,n);f.plants=Yp(d,a,c);let p=d.length/8,m=[];for(let x=a.length-1;x>=0;x--){let g=a[x],y=d[g.start+6];if(Math.floor(y)!==10)break;let v=g.start/8,M=g.end/8;M===p&&(p=v),m.push({first:v,end:M,threshold:y-10})}let b=Ad(d,s.start);return{vertices:d,solidCount:o,withoutHemp:p,hemp:m.reverse(),architecture:{...s,bounds:b},terrain:f,field:c}}var ge=(n,t,e)=>n+(t-n)*e,Ur=(n,t=0,e=1)=>n<t?t:n>e?e:n;function $s(n){let t=n,e=()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296);return{rnd:e,rand:(i,r)=>i+(r-i)*e(),choose:i=>i[Math.floor(e()*i.length)],reseed:i=>{t=i}}}var $M=(({rnd:n})=>Float32Array.from({length:4096},()=>n()*2-1))($s(76));function Zp(n,t){let e=Math.floor(n),i=Math.floor(t),r=e+i*97,o=n-e,a=t-i;o=o*o*(3-2*o),a=a*a*(3-2*a);let s=l=>$M[l&4095];return ge(ge(s(r),s(r+1),o),ge(s(r+97),s(r+98),o),a)}var zc=(n,t=1)=>`rgb(${n.map(e=>Math.round(Ur(e*t,0,255))).join()})`,Jp=(n,t,e)=>[ge(n[0],t[0],e),ge(n[1],t[1],e),ge(n[2],t[2],e)],yu=(n,t)=>.5+.5*Zp(n,t),Kp=[148,132,118],QM=[178,84,56],t5=[38,16,11],e5=[84,104,46],n5={"Coast redwood":[[118,134,82],[70,92,56],[42,62,42],[24,38,30]],"Giant sequoia":[[134,150,96],[84,110,72],[48,72,54],[26,42,36]]},Qp=({girth:n,flare:t})=>n/2*(.92+.64*t);function tm({kind:n,height:t,girth:e,lean:i,flare:r}){let o=n==="Giant sequoia";return{axis:a=>{let s=a/t;return .07*i*t*s**1.5+.35*Math.sin(5*s)*s},radius:a=>{let s=Ur(1-a/t);return e/2*((o?.8*s**.52:.86*s**.8)+.06*s**.3+r*(.52*Math.exp(-a/2.2)+.12*Math.exp(-a/9)))}}}var i5={"Coast redwood":n=>1.12*Ur(n/.16)**.7*(1-n)**.62+.07,"Giant sequoia":n=>1.1*Ur(n/.2)**.6*(1-n**4)**.7+.05};function r5({kind:n,height:t,limbs:e,crown:i},r,{rnd:o},a){let s=t*e,l=r*(t/100)**.8,h=[];for(let u=Math.round(230*Math.sqrt(t/100)*(.55+.45*i));u>0;u--){let f=o()**.9,c=ge(s,t,f),d=2*Math.PI*o();h.push({z:c,right:Math.cos(d),near:Math.sin(d),length:Math.max(.5,l*i5[n](f)*(.4+.9*yu(c*.16,a))*ge(.55,1.25,o())),rise:ge(-.42,.1,o())+.8*f**3})}return h.sort((u,f)=>u.near-f.near)}function $p({c:n,x:t,y:e,scale:i},r,o,{rnd:a}){let{axis:s,radius:l}=tm(o),{z:h,length:u,right:f,near:c,rise:d}=r,p=.5+.5*c,m=f<0?-1:1,b=s(h)+.8*f*l(h),x=o.kind==="Giant sequoia",g=v=>[t+i*(b+f*u*v),e-i*(h+Math.sin(d)*u*v-.13*u*v*v+(x?.16:.09)*u*v**3)];n.lineCap="round",n.strokeStyle=zc(x?[104,58,40]:[74,48,36],ge(.55,1,p)),n.lineWidth=Math.max(.5,i*(.03+(x?.028:.018)*u)),n.beginPath();for(let v=0;v<1.01;v+=.2)n.lineTo(...g(v));n.stroke();let y=n5[o.kind];for(let v=Math.round((10+13*u)*(.35+.65*o.crown)*ge(1,1.5,p)*Ur(i/6,.5,2.2));v>0;v--){let M=x?ge(.4,1.04,a()**.7):ge(.12,1.04,a()**.8),[S,w]=g(M),_=.3+.2*u*(1-.6*M),A=a()**1.3*_*1.15,P=S+i*(.8*_*(2*a()-1)+.4*f*a()),R=w+i*(A-(x?.35*_:.1)),T=Ur(.62-.58*A/_-.22*f+.5*(a()-.5))*ge(.45,1,p),E=i*ge(.28,.72,a()),C=x?ge(-2.2,2.2,a()):ge(.2,1.25,a())*m;n.strokeStyle=zc(T>.55?y[0]:T>.3?y[1]:T>.14?y[2]:y[3],ge(.85,1.15,a())),n.lineWidth=Math.max(.55,i*ge(.07,.14,a())),n.beginPath(),n.moveTo(P,R),n.quadraticCurveTo(P+.6*Math.sin(C)*E,R+.1*E,P+Math.sin(C)*E,R+.8*Math.cos(C)*E),n.stroke()}}function*em({c:n,x:t,y:e,scale:i},r,{rnd:o},a,{fine:s=1,alone:l=!1}={}){let{axis:h,radius:u}=tm(r),{height:f,girth:c,color:d,moss:p,bark:m,hollow:b}=r,x=(M,S)=>t+i*(h(M)+u(M)*S),g=M=>e-i*M,y=()=>{n.beginPath();for(let M of[-1,1])for(let S=0;S<=140;S++){let w=f*(M<0?S:140-S)/140;n.lineTo(x(w,M),g(w))}n.closePath()};n.save(),y(),l||n.clip();let v=Jp(Kp,QM,d);n.fillStyle=zc(v,.66),n.fillRect(t-40*i,g(f),80*i,f*i+4);for(let M=Math.round(30*c*i*s);M>0;M--){let S=2*o()-1,w=f*o()**1.5,_=ge(1.5,9,o()),A=Ur(.95-.78*(S+.35)**2-(S>.3?.18:0)),P=.7*Ur(1.6*yu(w*.06,2*S+a)-.72),R=o()<.12+.25*m,T=!R&&o()<.8*p*Math.exp(-w/9);n.globalAlpha=R?.75:.8,n.strokeStyle=zc(R?t5:T?e5:Jp(v,Kp,P),ge(.32,1.12,A)*ge(.85,1.15,o())),n.lineWidth=i*c*ge(.012,.034,o())/s+.2,n.beginPath();for(let E=0;E<=5;E++){let C=w+_*E/5;n.lineTo(x(C,S+.03*Math.sin(1.3*C+M)),g(C))}n.stroke(),M%80===0&&(yield)}if(n.globalAlpha=1,b){let M=i*ge(1.5,7,b),S=i*c*ge(.1,.21,b),w=t+.1*i*c;n.fillStyle="#0b0a09",n.beginPath(),n.moveTo(w-S,e+4),n.bezierCurveTo(w-.9*S,e-.5*M,w-.35*S,e-.8*M,w+.1*S,e-M),n.bezierCurveTo(w+.35*S,e-.6*M,w+.8*S,e-.4*M,w+S,e+4),n.fill()}l&&(n.globalCompositeOperation="destination-in",y(),n.fill()),n.restore()}function*Mu(n,t,{seed:e=5,spread:i=8.4}={}){let r=$s(e*7919),o=r5(t,i,r,e),a=o.findIndex(s=>s.near>-.05);for(let s of o.slice(0,a))$p(n,s,t,r),yield;yield*em(n,t,r,e);for(let s of o.slice(a))$p(n,s,t,r),yield}var nm=(n,t,e)=>em(n,{...t,height:1.45*e,moss:.3*t.moss},$s(5*7919),5,{fine:3,alone:!0});function*im({c:n,x:t,y:e,scale:i}){let{rnd:r}=$s(4),o=6,a=4.2,s=c=>t+i*c,l=c=>e-i*c,h=(c,d)=>{n.fillStyle=d,n.beginPath();for(let[p,m]of c)n.lineTo(s(p),l(m));n.fill()},u=(c,d,p,m,b)=>{let x=()=>.75*(r()-.5),g=ge(.16,.36,r()),y=[c+x(),m+x()],v=[d+x(),m+x()],M=[c+x(),p],S=[d+x(),p];h([y,v,S,M],b?"#4a5550":"#69756d"),h([y,v,[v[0],v[1]-g],[y[0],y[1]-g]],b?"#6b7a56":"#8d9b70"),h([[ge(y[0],v[0],.72),y[1]-g],[v[0],v[1]-g],S,[ge(M[0],S[0],.72),p]],"#0d15124d")};for(let c of[-1,1])for(let d=o*1.02;d>0;){let p=Math.min(d,ge(1.3,2.9,r())),m=a*(.82+.34*(1.25-d/o)+.3*r());for(let b=.43*a;b<m;){let x=b+ge(1.1,2.4,r()),g=Math.min(m,x);u(c<0?-g:b,c<0?-b:g,Math.max(0,d-p-.5),d,c>0),b=x}d-=p,yield}let f=.98*o;h([[-.46*a,f],[.46*a,f],[.56*a,0],[-.56*a,0]],"#c9d6d6"),n.lineCap="round",n.lineWidth=Math.max(.35,.11*i);for(let c=0;c<170;c++){let d=.46*a*(2*r()-1),p=r(),m=o*(.98-p);n.strokeStyle=r()<.7?"#ffffff":"#93a9ab",n.beginPath(),n.moveTo(s(d*(1+.2*p)),l(m)),n.lineTo(s(d*(1.03+.2*p)),l(Math.max(0,m-ge(.5,1.8,r())))),n.stroke()}n.fillStyle="#ffffff8c";for(let c=0;c<40;c++)n.beginPath(),n.arc(s(.72*a*(r()+r()-1)),l(1.1*r()**2),i*ge(.12,.38,r()),0,7),n.fill()}function*vu({c:n,x:t,y:e,scale:i},r,o){let{rnd:a}=$s(12);n.lineCap="round",n.lineWidth=Math.max(.6,.1*i);for(let s=Math.round(.9*r*o);s>0;s--){let l=t+r*a(),h=5+5*a(),u=ge(.5,1.5,a())*i*(.5+.7*yu(l*.03,8));for(let f=0;f<h;f++){let c=ge(-1.25,1.25,f/h+.1*a()),d=u*ge(.7,1.1,a()),p=a();n.strokeStyle=p<.3?"#26352a":p<.7?"#3f5a38":"#6c8550",n.beginPath(),n.moveTo(l,e+1),n.quadraticCurveTo(l+.5*Math.sin(c)*d,e-.9*d,l+1.1*Math.sin(c)*d,e-.75*Math.cos(c)*d),n.stroke()}s%10===0&&(yield)}}function*rm({width:n,height:t,density:e,subject:i}){let r=new OffscreenCanvas(Math.round(n*e),Math.round(t*e)),o=r.getContext("2d",{willReadFrequently:!0});if(!o)throw Error("No canvas");o.scale(e,e);for(let a of o5(o,n,t,i))yield o.getImageData(0,0,1,1);return o.getImageData(0,0,1,1),r}function*o5(n,t,e,i){if(i.of==="foot"){let{look:o,ferns:a}=i,s=.93*e,l=Math.min(.47*t/Qp(o),.1*e);yield*nm({c:n,x:.5*t,y:s,scale:l},o,s/l),Su(n,t,s,[[0,"#c3cbc6e0"],[.7,"#a9b5af30"],[1,"#a9b5af00"]]),n.globalCompositeOperation="source-over",n.fillStyle="#26352a",n.fillRect(0,s-2,t,e);for(let h of[.02,.35,.68,1])yield*vu({c:n,x:-9*h,y:s+h*(e-s),scale:(.35+.3*h)*l},t+18,.16*a);return}let r={c:n,x:0,y:e,scale:i.scale};i.of==="falls"?yield*im({...r,x:t/2}):i.of==="ferns"?yield*vu(r,t,i.amount):i.of==="tree"?(yield*Mu({...r,x:i.at},i.look,{spread:Math.min(8.4,Math.max(4,i.room/1.9))}),Su(n,t,.42*e,[[0,"#e4e9e6c0"],[1,"#d3dad600"]])):(yield*Mu({...r,x:i.at},i.look,{seed:i.seed}),n.globalAlpha=i.fog,Su(n,t,e,[[0,"#cdd5d1"]]))}function Su(n,t,e,i){let r=n.createLinearGradient(0,0,0,e);for(let o of i)r.addColorStop(...o);n.globalCompositeOperation="source-atop",n.fillStyle=r,n.fillRect(0,0,t,e)}var om;self.onmessage=({data:n})=>{if("leave"in n)return self.close();if("scans"in n)return Md(n.scans);if("deer"in n){let h=Tf(n.deer);self.postMessage({key:n.key,skin:h},{transfer:[h.vertices,h.indices.buffer,...h.hairs?[h.hairs]:[]]});return}if("drawing"in n){let h=rm(n.drawing),u=h.next();for(;!u.done;)u=h.next();let f=u.value.transferToImageBitmap();self.postMessage(f,{transfer:[f]});return}let{vertices:t,solidCount:e,withoutHemp:i,hemp:r,architecture:o,terrain:a,field:s}=jp(n.settings,n.miniature,om,n.compact);om=n.compact?void 0:new Float32Array(t.buffer);let l=n.compact?t:t.slice();self.postMessage({id:n.id,vertices:l,solidCount:e,withoutHemp:i,hemp:r,architecture:o,heights:a.heights,face:a.face,solid:a.solid,built:a.built,plants:a.plants,branches:a.branches,field:s},{transfer:[l.buffer,o.bounds.buffer,a.heights.buffer,s.values.buffer,...[a.face,a.solid,a.built].flatMap(h=>h?[h.buffer]:[])]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
