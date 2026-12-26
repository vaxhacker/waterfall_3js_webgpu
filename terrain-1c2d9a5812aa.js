"use strict";(()=>{var Y2=Object.create;var zf=Object.defineProperty;var Z2=Object.getOwnPropertyDescriptor;var J2=Object.getOwnPropertyNames;var K2=Object.getPrototypeOf,$2=Object.prototype.hasOwnProperty;var Q2=(n,t)=>()=>{try{return t||n((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var tg=(n,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of J2(t))!$2.call(n,r)&&r!==e&&zf(n,r,{get:()=>t[r],enumerable:!(i=Z2(t,r))||i.enumerable});return n};var eg=(n,t,e)=>(e=n!=null?Y2(K2(n)):{},tg(t||!n||!n.__esModule?zf(e,"default",{value:n,enumerable:!0}):e,n));var Vp=Q2(()=>{"use strict"});var rd=1;var od=3;var eh=0,nh=1,ih=2,rh=3,oh=4,sh=5,ah=6,ch=7,sd=0,ad=1,cd=2;var Mh=1,vh=2,Sh=3,_h=4,wh=5,Ah=6,Th=7;var Ph=300;var ld=302;var lh=1e3,Ea=1001,hh=1002;var hd=1006;var ud=1008;var fd=1009;var dd=1015;var pd=1023;var Ra=2300,Z0=2301,X0=2302,uh=2303,fh=2400,dh=2401,ph=2402;var Eh="",Ri="srgb",mh="srgb-linear",gh="linear",j0="srgb";var md=35044;var Ca=2e3,J0=2001;function ng(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function ig(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function bh(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var Vf={},K0=null;function gd(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function fn(...n){n=gd(n);let t="THREE."+n.shift();if(K0)K0("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function Ye(...n){n=gd(n);let t="THREE."+n.shift();if(K0)K0("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function Y0(...n){let t=n.join(" ");t in Vf||(Vf[t]=!0,fn(...n))}var rg={[eh]:eh,[ih]:ah,[oh]:oh,[rh]:sh,[nh]:nh,[ah]:ih,[ch]:ch,[sh]:rh},Lo=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let o=r.indexOf(e);o!==-1&&r.splice(o,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let o=0,c=r.length;o<c;o++)r[o].call(this,t);t.target=null}}},Vn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var av=Math.PI/180,og=180/Math.PI;function bc(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Vn[n&255]+Vn[n>>8&255]+Vn[n>>16&255]+Vn[n>>24&255]+"-"+Vn[t&255]+Vn[t>>8&255]+"-"+Vn[t>>16&15|64]+Vn[t>>24&255]+"-"+Vn[e&63|128]+Vn[e>>8&255]+"-"+Vn[e>>16&255]+Vn[e>>24&255]+Vn[i&255]+Vn[i>>8&255]+Vn[i>>16&255]+Vn[i>>24&255]).toLowerCase()}function ge(n,t,e){return Math.max(t,Math.min(e,n))}function sg(n,t){return(n%t+t)%t}function Fl(n,t,e){return(1-e)*n+e*t}function Ch(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function ag(n,t){if(t.constructor===Float32Array)return n;let e=Ch(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function cg(n,t){if(t.constructor===Float32Array)return n;let e=Ch(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}var dn=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=ge(this.x,t.x,e.x),this.y=ge(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=ge(this.x,t,e),this.y=ge(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ge(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ge(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),o=this.x-t.x,c=this.y-t.y;return this.x=o*i-c*r+t.x,this.y=o*r+c*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Sr=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,o,c,a){let l=i[r+0],h=i[r+1],u=i[r+2],d=i[r+3],s=o[c+0],f=o[c+1],p=o[c+2],m=o[c+3];if(d!==m||l!==s||h!==f||u!==p){let b=l*s+h*f+u*p+d*m;b<0&&(s=-s,f=-f,p=-p,m=-m,b=-b);let y=1-a;if(b<.9995){let g=Math.acos(b),x=Math.sin(g);y=Math.sin(y*g)/x,a=Math.sin(a*g)/x,l=l*y+s*a,h=h*y+f*a,u=u*y+p*a,d=d*y+m*a}else{l=l*y+s*a,h=h*y+f*a,u=u*y+p*a,d=d*y+m*a;let g=1/Math.sqrt(l*l+h*h+u*u+d*d);l*=g,h*=g,u*=g,d*=g}}t[e]=l,t[e+1]=h,t[e+2]=u,t[e+3]=d}static multiplyQuaternionsFlat(t,e,i,r,o,c){let a=i[r],l=i[r+1],h=i[r+2],u=i[r+3],d=o[c],s=o[c+1],f=o[c+2],p=o[c+3];return t[e]=a*p+u*d+l*f-h*s,t[e+1]=l*p+u*s+h*d-a*f,t[e+2]=h*p+u*f+a*s-l*d,t[e+3]=u*p-a*d-l*s-h*f,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,o=t._z,c=t._order,a=Math.cos,l=Math.sin,h=a(i/2),u=a(r/2),d=a(o/2),s=l(i/2),f=l(r/2),p=l(o/2);switch(c){case"XYZ":this._x=s*u*d+h*f*p,this._y=h*f*d-s*u*p,this._z=h*u*p+s*f*d,this._w=h*u*d-s*f*p;break;case"YXZ":this._x=s*u*d+h*f*p,this._y=h*f*d-s*u*p,this._z=h*u*p-s*f*d,this._w=h*u*d+s*f*p;break;case"ZXY":this._x=s*u*d-h*f*p,this._y=h*f*d+s*u*p,this._z=h*u*p+s*f*d,this._w=h*u*d-s*f*p;break;case"ZYX":this._x=s*u*d-h*f*p,this._y=h*f*d+s*u*p,this._z=h*u*p-s*f*d,this._w=h*u*d+s*f*p;break;case"YZX":this._x=s*u*d+h*f*p,this._y=h*f*d+s*u*p,this._z=h*u*p-s*f*d,this._w=h*u*d-s*f*p;break;case"XZY":this._x=s*u*d-h*f*p,this._y=h*f*d-s*u*p,this._z=h*u*p+s*f*d,this._w=h*u*d+s*f*p;break;default:fn("Quaternion: .setFromEuler() encountered an unknown order: "+c)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],o=e[8],c=e[1],a=e[5],l=e[9],h=e[2],u=e[6],d=e[10],s=i+a+d;if(s>0){let f=.5/Math.sqrt(s+1);this._w=.25/f,this._x=(u-l)*f,this._y=(o-h)*f,this._z=(c-r)*f}else if(i>a&&i>d){let f=2*Math.sqrt(1+i-a-d);this._w=(u-l)/f,this._x=.25*f,this._y=(r+c)/f,this._z=(o+h)/f}else if(a>d){let f=2*Math.sqrt(1+a-i-d);this._w=(o-h)/f,this._x=(r+c)/f,this._y=.25*f,this._z=(l+u)/f}else{let f=2*Math.sqrt(1+d-i-a);this._w=(c-r)/f,this._x=(o+h)/f,this._y=(l+u)/f,this._z=.25*f}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(ge(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,o=t._z,c=t._w,a=e._x,l=e._y,h=e._z,u=e._w;return this._x=i*u+c*a+r*h-o*l,this._y=r*u+c*l+o*a-i*h,this._z=o*u+c*h+i*l-r*a,this._w=c*u-i*a-r*l-o*h,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,o=t._z,c=t._w,a=this.dot(t);a<0&&(i=-i,r=-r,o=-o,c=-c,a=-a);let l=1-e;if(a<.9995){let h=Math.acos(a),u=Math.sin(h);l=Math.sin(l*h)/u,e=Math.sin(e*h)/u,this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+c*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+o*e,this._w=this._w*l+c*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),o=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),o*Math.sin(e),o*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},J=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(Gf.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(Gf.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[3]*i+o[6]*r,this.y=o[1]*e+o[4]*i+o[7]*r,this.z=o[2]*e+o[5]*i+o[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=t.elements,c=1/(o[3]*e+o[7]*i+o[11]*r+o[15]);return this.x=(o[0]*e+o[4]*i+o[8]*r+o[12])*c,this.y=(o[1]*e+o[5]*i+o[9]*r+o[13])*c,this.z=(o[2]*e+o[6]*i+o[10]*r+o[14])*c,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,o=t.x,c=t.y,a=t.z,l=t.w,h=2*(c*r-a*i),u=2*(a*e-o*r),d=2*(o*i-c*e);return this.x=e+l*h+c*d-a*u,this.y=i+l*u+a*h-o*d,this.z=r+l*d+o*u-c*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*r,this.y=o[1]*e+o[5]*i+o[9]*r,this.z=o[2]*e+o[6]*i+o[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=ge(this.x,t.x,e.x),this.y=ge(this.y,t.y,e.y),this.z=ge(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=ge(this.x,t,e),this.y=ge(this.y,t,e),this.z=ge(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ge(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,o=t.z,c=e.x,a=e.y,l=e.z;return this.x=r*l-o*a,this.y=o*c-i*l,this.z=i*a-r*c,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Nl.copy(this).projectOnVector(t),this.sub(Nl)}reflect(t){return this.sub(Nl.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(ge(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Nl=new J,Gf=new Sr,ce=class{static{this.prototype.isMatrix3=!0}constructor(t,e,i,r,o,c,a,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,c,a,l,h)}set(t,e,i,r,o,c,a,l,h){let u=this.elements;return u[0]=t,u[1]=r,u[2]=a,u[3]=e,u[4]=o,u[5]=l,u[6]=i,u[7]=c,u[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,c=i[0],a=i[3],l=i[6],h=i[1],u=i[4],d=i[7],s=i[2],f=i[5],p=i[8],m=r[0],b=r[3],y=r[6],g=r[1],x=r[4],M=r[7],v=r[2],S=r[5],_=r[8];return o[0]=c*m+a*g+l*v,o[3]=c*b+a*x+l*S,o[6]=c*y+a*M+l*_,o[1]=h*m+u*g+d*v,o[4]=h*b+u*x+d*S,o[7]=h*y+u*M+d*_,o[2]=s*m+f*g+p*v,o[5]=s*b+f*x+p*S,o[8]=s*y+f*M+p*_,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],c=t[4],a=t[5],l=t[6],h=t[7],u=t[8];return e*c*u-e*a*h-i*o*u+i*a*l+r*o*h-r*c*l}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],c=t[4],a=t[5],l=t[6],h=t[7],u=t[8],d=u*c-a*h,s=a*l-u*o,f=h*o-c*l,p=e*d+i*s+r*f;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=d*m,t[1]=(r*h-u*i)*m,t[2]=(a*i-r*c)*m,t[3]=s*m,t[4]=(u*e-r*l)*m,t[5]=(r*o-a*e)*m,t[6]=f*m,t[7]=(i*l-h*e)*m,t[8]=(c*e-i*o)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,o,c,a){let l=Math.cos(o),h=Math.sin(o);return this.set(i*l,i*h,-i*(l*c+h*a)+c+t,-r*h,r*l,-r*(-h*c+l*a)+a+e,0,0,1),this}scale(t,e){return Y0("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Bl.makeScale(t,e)),this}rotate(t){return Y0("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Bl.makeRotation(-t)),this}translate(t,e){return Y0("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Bl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Bl=new ce,Hf=new ce().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Wf=new ce().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function lg(){let n={enabled:!0,workingColorSpace:mh,spaces:{},convert:function(r,o,c){return this.enabled===!1||o===c||!o||!c||(this.spaces[o].transfer===j0&&(r.r=Mr(r.r),r.g=Mr(r.g),r.b=Mr(r.b)),this.spaces[o].primaries!==this.spaces[c].primaries&&(r.applyMatrix3(this.spaces[o].toXYZ),r.applyMatrix3(this.spaces[c].fromXYZ)),this.spaces[c].transfer===j0&&(r.r=Ts(r.r),r.g=Ts(r.g),r.b=Ts(r.b))),r},workingToColorSpace:function(r,o){return this.convert(r,this.workingColorSpace,o)},colorSpaceToWorking:function(r,o){return this.convert(r,o,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===Eh?gh:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,o=this.workingColorSpace){return r.fromArray(this.spaces[o].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,o,c){return r.copy(this.spaces[c].fromXYZ).multiply(this.spaces[o].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[mh]:{primaries:t,whitePoint:i,transfer:gh,toXYZ:Hf,fromXYZ:Wf,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ri},outputColorSpaceConfig:{drawingBufferColorSpace:Ri}},[Ri]:{primaries:t,whitePoint:i,transfer:j0,toXYZ:Hf,fromXYZ:Wf,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ri}}}),n}var Ci=lg();function Mr(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function Ts(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var ms,$0=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{ms===void 0&&(ms=bh("canvas")),ms.width=t.width,ms.height=t.height;let r=ms.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=ms}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=bh("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),o=r.data;for(let c=0;c<o.length;c++)o[c]=Mr(o[c]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(Mr(e[i]/255)*255):e[i]=Mr(e[i]);return{data:e,width:t.width,height:t.height}}else return fn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},hg=0,Q0=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:hg++}),this.uuid=bc(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let o;if(Array.isArray(r)){o=[];for(let c=0,a=r.length;c<a;c++)r[c].isDataTexture?o.push(Ul(r[c].image)):o.push(Ul(r[c]))}else o=Ul(r);i.url=o}return e||(t.images[this.uuid]=i),i}};function Ul(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?$0.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(fn("Texture: Unable to serialize Texture."),{})}var ug=0,Ol=new J,Ps=class n extends Lo{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=Ea,r=Ea,o=hd,c=ud,a=pd,l=fd,h=n.DEFAULT_ANISOTROPY,u=Eh){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:ug++}),this.uuid=bc(),this.name="",this.source=new Q0(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=o,this.minFilter=c,this.anisotropy=h,this.format=a,this.internalFormat=null,this.type=l,this.offset=new dn(0,0),this.repeat=new dn(1,1),this.center=new dn(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ce,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Ol).x}get height(){return this.source.getSize(Ol).y}get depth(){return this.source.getSize(Ol).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){fn(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){fn(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Ph)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case lh:t.x=t.x-Math.floor(t.x);break;case Ea:t.x=t.x<0?0:1;break;case hh:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case lh:t.y=t.y-Math.floor(t.y);break;case Ea:t.y=t.y<0?0:1;break;case hh:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};Ps.DEFAULT_IMAGE=null;Ps.DEFAULT_MAPPING=Ph;Ps.DEFAULT_ANISOTROPY=1;var Es=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=this.w,c=t.elements;return this.x=c[0]*e+c[4]*i+c[8]*r+c[12]*o,this.y=c[1]*e+c[5]*i+c[9]*r+c[13]*o,this.z=c[2]*e+c[6]*i+c[10]*r+c[14]*o,this.w=c[3]*e+c[7]*i+c[11]*r+c[15]*o,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,o,l=t.elements,h=l[0],u=l[4],d=l[8],s=l[1],f=l[5],p=l[9],m=l[2],b=l[6],y=l[10];if(Math.abs(u-s)<.01&&Math.abs(d-m)<.01&&Math.abs(p-b)<.01){if(Math.abs(u+s)<.1&&Math.abs(d+m)<.1&&Math.abs(p+b)<.1&&Math.abs(h+f+y-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let x=(h+1)/2,M=(f+1)/2,v=(y+1)/2,S=(u+s)/4,_=(d+m)/4,w=(p+b)/4;return x>M&&x>v?x<.01?(i=0,r=.707106781,o=.707106781):(i=Math.sqrt(x),r=S/i,o=_/i):M>v?M<.01?(i=.707106781,r=0,o=.707106781):(r=Math.sqrt(M),i=S/r,o=w/r):v<.01?(i=.707106781,r=.707106781,o=0):(o=Math.sqrt(v),i=_/o,r=w/o),this.set(i,r,o,e),this}let g=Math.sqrt((b-p)*(b-p)+(d-m)*(d-m)+(s-u)*(s-u));return Math.abs(g)<.001&&(g=1),this.x=(b-p)/g,this.y=(d-m)/g,this.z=(s-u)/g,this.w=Math.acos((h+f+y-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=ge(this.x,t.x,e.x),this.y=ge(this.y,t.y,e.y),this.z=ge(this.z,t.z,e.z),this.w=ge(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=ge(this.x,t,e),this.y=ge(this.y,t,e),this.z=ge(this.z,t,e),this.w=ge(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ge(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var ti=class n{static{this.prototype.isMatrix4=!0}constructor(t,e,i,r,o,c,a,l,h,u,d,s,f,p,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,c,a,l,h,u,d,s,f,p,m,b)}set(t,e,i,r,o,c,a,l,h,u,d,s,f,p,m,b){let y=this.elements;return y[0]=t,y[4]=e,y[8]=i,y[12]=r,y[1]=o,y[5]=c,y[9]=a,y[13]=l,y[2]=h,y[6]=u,y[10]=d,y[14]=s,y[3]=f,y[7]=p,y[11]=m,y[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/gs.setFromMatrixColumn(t,0).length(),o=1/gs.setFromMatrixColumn(t,1).length(),c=1/gs.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*o,e[5]=i[5]*o,e[6]=i[6]*o,e[7]=0,e[8]=i[8]*c,e[9]=i[9]*c,e[10]=i[10]*c,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,o=t.z,c=Math.cos(i),a=Math.sin(i),l=Math.cos(r),h=Math.sin(r),u=Math.cos(o),d=Math.sin(o);if(t.order==="XYZ"){let s=c*u,f=c*d,p=a*u,m=a*d;e[0]=l*u,e[4]=-l*d,e[8]=h,e[1]=f+p*h,e[5]=s-m*h,e[9]=-a*l,e[2]=m-s*h,e[6]=p+f*h,e[10]=c*l}else if(t.order==="YXZ"){let s=l*u,f=l*d,p=h*u,m=h*d;e[0]=s+m*a,e[4]=p*a-f,e[8]=c*h,e[1]=c*d,e[5]=c*u,e[9]=-a,e[2]=f*a-p,e[6]=m+s*a,e[10]=c*l}else if(t.order==="ZXY"){let s=l*u,f=l*d,p=h*u,m=h*d;e[0]=s-m*a,e[4]=-c*d,e[8]=p+f*a,e[1]=f+p*a,e[5]=c*u,e[9]=m-s*a,e[2]=-c*h,e[6]=a,e[10]=c*l}else if(t.order==="ZYX"){let s=c*u,f=c*d,p=a*u,m=a*d;e[0]=l*u,e[4]=p*h-f,e[8]=s*h+m,e[1]=l*d,e[5]=m*h+s,e[9]=f*h-p,e[2]=-h,e[6]=a*l,e[10]=c*l}else if(t.order==="YZX"){let s=c*l,f=c*h,p=a*l,m=a*h;e[0]=l*u,e[4]=m-s*d,e[8]=p*d+f,e[1]=d,e[5]=c*u,e[9]=-a*u,e[2]=-h*u,e[6]=f*d+p,e[10]=s-m*d}else if(t.order==="XZY"){let s=c*l,f=c*h,p=a*l,m=a*h;e[0]=l*u,e[4]=-d,e[8]=h*u,e[1]=s*d+m,e[5]=c*u,e[9]=f*d-p,e[2]=p*d-f,e[6]=a*u,e[10]=m*d+s}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(fg,t,dg)}lookAt(t,e,i){let r=this.elements;return xi.subVectors(t,e),xi.lengthSq()===0&&(xi.z=1),xi.normalize(),Jr.crossVectors(i,xi),Jr.lengthSq()===0&&(Math.abs(i.z)===1?xi.x+=1e-4:xi.z+=1e-4,xi.normalize(),Jr.crossVectors(i,xi)),Jr.normalize(),U0.crossVectors(xi,Jr),r[0]=Jr.x,r[4]=U0.x,r[8]=xi.x,r[1]=Jr.y,r[5]=U0.y,r[9]=xi.y,r[2]=Jr.z,r[6]=U0.z,r[10]=xi.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,c=i[0],a=i[4],l=i[8],h=i[12],u=i[1],d=i[5],s=i[9],f=i[13],p=i[2],m=i[6],b=i[10],y=i[14],g=i[3],x=i[7],M=i[11],v=i[15],S=r[0],_=r[4],w=r[8],A=r[12],P=r[1],E=r[5],T=r[9],C=r[13],R=r[2],L=r[6],I=r[10],k=r[14],D=r[3],N=r[7],B=r[11],F=r[15];return o[0]=c*S+a*P+l*R+h*D,o[4]=c*_+a*E+l*L+h*N,o[8]=c*w+a*T+l*I+h*B,o[12]=c*A+a*C+l*k+h*F,o[1]=u*S+d*P+s*R+f*D,o[5]=u*_+d*E+s*L+f*N,o[9]=u*w+d*T+s*I+f*B,o[13]=u*A+d*C+s*k+f*F,o[2]=p*S+m*P+b*R+y*D,o[6]=p*_+m*E+b*L+y*N,o[10]=p*w+m*T+b*I+y*B,o[14]=p*A+m*C+b*k+y*F,o[3]=g*S+x*P+M*R+v*D,o[7]=g*_+x*E+M*L+v*N,o[11]=g*w+x*T+M*I+v*B,o[15]=g*A+x*C+M*k+v*F,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[12],c=t[1],a=t[5],l=t[9],h=t[13],u=t[2],d=t[6],s=t[10],f=t[14],p=t[3],m=t[7],b=t[11],y=t[15],g=l*f-h*s,x=a*f-h*d,M=a*s-l*d,v=c*f-h*u,S=c*s-l*u,_=c*d-a*u;return e*(m*g-b*x+y*M)-i*(p*g-b*v+y*S)+r*(p*x-m*v+y*_)-o*(p*M-m*S+b*_)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[1],c=t[5],a=t[9],l=t[2],h=t[6],u=t[10];return e*(c*u-a*h)-i*(o*u-a*l)+r*(o*h-c*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],c=t[4],a=t[5],l=t[6],h=t[7],u=t[8],d=t[9],s=t[10],f=t[11],p=t[12],m=t[13],b=t[14],y=t[15],g=e*a-i*c,x=e*l-r*c,M=e*h-o*c,v=i*l-r*a,S=i*h-o*a,_=r*h-o*l,w=u*m-d*p,A=u*b-s*p,P=u*y-f*p,E=d*b-s*m,T=d*y-f*m,C=s*y-f*b,R=g*C-x*T+M*E+v*P-S*A+_*w;if(R===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let L=1/R;return t[0]=(a*C-l*T+h*E)*L,t[1]=(r*T-i*C-o*E)*L,t[2]=(m*_-b*S+y*v)*L,t[3]=(s*S-d*_-f*v)*L,t[4]=(l*P-c*C-h*A)*L,t[5]=(e*C-r*P+o*A)*L,t[6]=(b*M-p*_-y*x)*L,t[7]=(u*_-s*M+f*x)*L,t[8]=(c*T-a*P+h*w)*L,t[9]=(i*P-e*T-o*w)*L,t[10]=(p*S-m*M+y*g)*L,t[11]=(d*M-u*S-f*g)*L,t[12]=(a*A-c*E-l*w)*L,t[13]=(e*E-i*A+r*w)*L,t[14]=(m*x-p*v-b*g)*L,t[15]=(u*v-d*x+s*g)*L,this}scale(t){let e=this.elements,i=t.x,r=t.y,o=t.z;return e[0]*=i,e[4]*=r,e[8]*=o,e[1]*=i,e[5]*=r,e[9]*=o,e[2]*=i,e[6]*=r,e[10]*=o,e[3]*=i,e[7]*=r,e[11]*=o,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),o=1-i,c=t.x,a=t.y,l=t.z,h=o*c,u=o*a;return this.set(h*c+i,h*a-r*l,h*l+r*a,0,h*a+r*l,u*a+i,u*l-r*c,0,h*l-r*a,u*l+r*c,o*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,o,c){return this.set(1,i,o,0,t,1,c,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,o=e._x,c=e._y,a=e._z,l=e._w,h=o+o,u=c+c,d=a+a,s=o*h,f=o*u,p=o*d,m=c*u,b=c*d,y=a*d,g=l*h,x=l*u,M=l*d,v=i.x,S=i.y,_=i.z;return r[0]=(1-(m+y))*v,r[1]=(f+M)*v,r[2]=(p-x)*v,r[3]=0,r[4]=(f-M)*S,r[5]=(1-(s+y))*S,r[6]=(b+g)*S,r[7]=0,r[8]=(p+x)*_,r[9]=(b-g)*_,r[10]=(1-(s+m))*_,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let o=this.determinantAffine();if(o===0)return i.set(1,1,1),e.identity(),this;let c=gs.set(r[0],r[1],r[2]).length(),a=gs.set(r[4],r[5],r[6]).length(),l=gs.set(r[8],r[9],r[10]).length();o<0&&(c=-c),Wi.copy(this);let h=1/c,u=1/a,d=1/l;return Wi.elements[0]*=h,Wi.elements[1]*=h,Wi.elements[2]*=h,Wi.elements[4]*=u,Wi.elements[5]*=u,Wi.elements[6]*=u,Wi.elements[8]*=d,Wi.elements[9]*=d,Wi.elements[10]*=d,e.setFromRotationMatrix(Wi),i.x=c,i.y=a,i.z=l,this}makePerspective(t,e,i,r,o,c,a=Ca,l=!1){let h=this.elements,u=2*o/(e-t),d=2*o/(i-r),s=(e+t)/(e-t),f=(i+r)/(i-r),p,m;if(l)p=o/(c-o),m=c*o/(c-o);else if(a===Ca)p=-(c+o)/(c-o),m=-2*c*o/(c-o);else if(a===J0)p=-c/(c-o),m=-c*o/(c-o);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return h[0]=u,h[4]=0,h[8]=s,h[12]=0,h[1]=0,h[5]=d,h[9]=f,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,i,r,o,c,a=Ca,l=!1){let h=this.elements,u=2/(e-t),d=2/(i-r),s=-(e+t)/(e-t),f=-(i+r)/(i-r),p,m;if(l)p=1/(c-o),m=c/(c-o);else if(a===Ca)p=-2/(c-o),m=-(c+o)/(c-o);else if(a===J0)p=-1/(c-o),m=-o/(c-o);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return h[0]=u,h[4]=0,h[8]=0,h[12]=s,h[1]=0,h[5]=d,h[9]=0,h[13]=f,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},gs=new J,Wi=new ti,fg=new J(0,0,0),dg=new J(1,1,1),Jr=new J,U0=new J,xi=new J,qf=new ti,Xf=new Sr,Io=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,o=r[0],c=r[4],a=r[8],l=r[1],h=r[5],u=r[9],d=r[2],s=r[6],f=r[10];switch(e){case"XYZ":this._y=Math.asin(ge(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,f),this._z=Math.atan2(-c,o)):(this._x=Math.atan2(s,h),this._z=0);break;case"YXZ":this._x=Math.asin(-ge(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,f),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-d,o),this._z=0);break;case"ZXY":this._x=Math.asin(ge(s,-1,1)),Math.abs(s)<.9999999?(this._y=Math.atan2(-d,f),this._z=Math.atan2(-c,h)):(this._y=0,this._z=Math.atan2(l,o));break;case"ZYX":this._y=Math.asin(-ge(d,-1,1)),Math.abs(d)<.9999999?(this._x=Math.atan2(s,f),this._z=Math.atan2(l,o)):(this._x=0,this._z=Math.atan2(-c,h));break;case"YZX":this._z=Math.asin(ge(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,h),this._y=Math.atan2(-d,o)):(this._x=0,this._y=Math.atan2(a,f));break;case"XZY":this._z=Math.asin(-ge(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(s,h),this._y=Math.atan2(a,o)):(this._x=Math.atan2(-u,f),this._y=0);break;default:fn("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return qf.makeRotationFromQuaternion(t),this.setFromRotationMatrix(qf,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Xf.setFromEuler(this),this.setFromQuaternion(Xf,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Io.DEFAULT_ORDER="XYZ";var tc=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},pg=0,jf=new J,bs=new Sr,gr=new ti,O0=new J,wa=new J,mg=new J,gg=new Sr,Yf=new J(1,0,0),Zf=new J(0,1,0),Jf=new J(0,0,1),Kf={type:"added"},bg={type:"removed"},ys={type:"childadded",child:null},zl={type:"childremoved",child:null},ko=class n extends Lo{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:pg++}),this.uuid=bc(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new J,e=new Io,i=new Sr,r=new J(1,1,1);function o(){i.setFromEuler(e,!1)}function c(){e.setFromQuaternion(i,void 0,!1)}e._onChange(o),i._onChange(c),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new ti},normalMatrix:{value:new ce}}),this.matrix=new ti,this.matrixWorld=new ti,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new tc,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return bs.setFromAxisAngle(t,e),this.quaternion.multiply(bs),this}rotateOnWorldAxis(t,e){return bs.setFromAxisAngle(t,e),this.quaternion.premultiply(bs),this}rotateX(t){return this.rotateOnAxis(Yf,t)}rotateY(t){return this.rotateOnAxis(Zf,t)}rotateZ(t){return this.rotateOnAxis(Jf,t)}translateOnAxis(t,e){return jf.copy(t).applyQuaternion(this.quaternion),this.position.add(jf.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Yf,t)}translateY(t){return this.translateOnAxis(Zf,t)}translateZ(t){return this.translateOnAxis(Jf,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(gr.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?O0.copy(t):O0.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),wa.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?gr.lookAt(wa,O0,this.up):gr.lookAt(O0,wa,this.up),this.quaternion.setFromRotationMatrix(gr),r&&(gr.extractRotation(r.matrixWorld),bs.setFromRotationMatrix(gr),this.quaternion.premultiply(bs.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Ye("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Kf),ys.child=t,this.dispatchEvent(ys),ys.child=null):Ye("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(bg),zl.child=t,this.dispatchEvent(zl),zl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),gr.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),gr.multiply(t.parent.matrixWorld)),t.applyMatrix4(gr),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Kf),ys.child=t,this.dispatchEvent(ys),ys.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let c=this.children[i].getObjectByProperty(t,e);if(c!==void 0)return c}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let o=0,c=r.length;o<c;o++)r[o].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(wa,t,mg),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(wa,gg,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,o=this.matrix.elements;o[12]+=e-o[0]*e-o[4]*i-o[8]*r,o[13]+=i-o[1]*e-o[5]*i-o[9]*r,o[14]+=r-o[2]*e-o[6]*i-o[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let o=this.children;for(let c=0,a=o.length;c<a;c++)o[c].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(a=>({...a})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function o(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=o(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let h=0,u=l.length;h<u;h++){let d=l[h];o(t.shapes,d)}else o(t.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(o(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,h=this.material.length;l<h;l++)a.push(o(t.materials,this.material[l]));r.material=a}else r.material=o(t.materials,this.material);if(this.children.length>0){r.children=[];for(let a=0;a<this.children.length;a++)r.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];r.animations.push(o(t.animations,l))}}if(e){let a=c(t.geometries),l=c(t.materials),h=c(t.textures),u=c(t.images),d=c(t.shapes),s=c(t.skeletons),f=c(t.animations),p=c(t.nodes);a.length>0&&(i.geometries=a),l.length>0&&(i.materials=l),h.length>0&&(i.textures=h),u.length>0&&(i.images=u),d.length>0&&(i.shapes=d),s.length>0&&(i.skeletons=s),f.length>0&&(i.animations=f),p.length>0&&(i.nodes=p)}return i.object=r,i;function c(a){let l=[];for(let h in a){let u=a[h];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};ko.DEFAULT_UP=new J(0,1,0);ko.DEFAULT_MATRIX_AUTO_UPDATE=!0;ko.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var bd={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Kr={h:0,s:0,l:0},z0={h:0,s:0,l:0};function Vl(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var vn=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ri){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Ci.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=Ci.workingColorSpace){return this.r=t,this.g=e,this.b=i,Ci.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=Ci.workingColorSpace){if(t=sg(t,1),e=ge(e,0,1),i=ge(i,0,1),e===0)this.r=this.g=this.b=i;else{let o=i<=.5?i*(1+e):i+e-i*e,c=2*i-o;this.r=Vl(c,o,t+1/3),this.g=Vl(c,o,t),this.b=Vl(c,o,t-1/3)}return Ci.colorSpaceToWorking(this,r),this}setStyle(t,e=Ri){function i(o){o!==void 0&&parseFloat(o)<1&&fn("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let o,c=r[1],a=r[2];switch(c){case"rgb":case"rgba":if(o=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setRGB(Math.min(255,parseInt(o[1],10))/255,Math.min(255,parseInt(o[2],10))/255,Math.min(255,parseInt(o[3],10))/255,e);if(o=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setRGB(Math.min(100,parseFloat(o[1]))/100,Math.min(100,parseFloat(o[2]))/100,Math.min(100,parseFloat(o[3]))/100,e);break;case"hsl":case"hsla":if(o=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setHSL(parseFloat(o[1])/360,parseFloat(o[2])/100,parseFloat(o[3])/100,e);break;default:fn("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let o=r[1],c=o.length;if(c===3)return this.setRGB(parseInt(o.charAt(0),16)/15,parseInt(o.charAt(1),16)/15,parseInt(o.charAt(2),16)/15,e);if(c===6)return this.setHex(parseInt(o,16),e);fn("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ri){let i=bd[t.toLowerCase()];return i!==void 0?this.setHex(i,e):fn("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=Mr(t.r),this.g=Mr(t.g),this.b=Mr(t.b),this}copyLinearToSRGB(t){return this.r=Ts(t.r),this.g=Ts(t.g),this.b=Ts(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ri){return Ci.workingToColorSpace(Gn.copy(this),t),Math.round(ge(Gn.r*255,0,255))*65536+Math.round(ge(Gn.g*255,0,255))*256+Math.round(ge(Gn.b*255,0,255))}getHexString(t=Ri){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Ci.workingColorSpace){Ci.workingToColorSpace(Gn.copy(this),e);let i=Gn.r,r=Gn.g,o=Gn.b,c=Math.max(i,r,o),a=Math.min(i,r,o),l,h,u=(a+c)/2;if(a===c)l=0,h=0;else{let d=c-a;switch(h=u<=.5?d/(c+a):d/(2-c-a),c){case i:l=(r-o)/d+(r<o?6:0);break;case r:l=(o-i)/d+2;break;case o:l=(i-r)/d+4;break}l/=6}return t.h=l,t.s=h,t.l=u,t}getRGB(t,e=Ci.workingColorSpace){return Ci.workingToColorSpace(Gn.copy(this),e),t.r=Gn.r,t.g=Gn.g,t.b=Gn.b,t}getStyle(t=Ri){Ci.workingToColorSpace(Gn.copy(this),t);let e=Gn.r,i=Gn.g,r=Gn.b;return t!==Ri?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(Kr),this.setHSL(Kr.h+t,Kr.s+e,Kr.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(Kr),t.getHSL(z0);let i=Fl(Kr.h,z0.h,e),r=Fl(Kr.s,z0.s,e),o=Fl(Kr.l,z0.l,e);return this.setHSL(i,r,o),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,o=t.elements;return this.r=o[0]*e+o[3]*i+o[6]*r,this.g=o[1]*e+o[4]*i+o[7]*r,this.b=o[2]*e+o[5]*i+o[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Gn=new vn;vn.NAMES=bd;var qi=new J,br=new J,Gl=new J,yr=new J,xs=new J,Ms=new J,$f=new J,Hl=new J,Wl=new J,ql=new J,Xl=new Es,jl=new Es,Yl=new Es,La=class n{constructor(t=new J,e=new J,i=new J){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,r){r.subVectors(i,e),qi.subVectors(t,e),r.cross(qi);let o=r.lengthSq();return o>0?r.multiplyScalar(1/Math.sqrt(o)):r.set(0,0,0)}static getBarycoord(t,e,i,r,o){qi.subVectors(r,e),br.subVectors(i,e),Gl.subVectors(t,e);let c=qi.dot(qi),a=qi.dot(br),l=qi.dot(Gl),h=br.dot(br),u=br.dot(Gl),d=c*h-a*a;if(d===0)return o.set(0,0,0),null;let s=1/d,f=(h*l-a*u)*s,p=(c*u-a*l)*s;return o.set(1-f-p,p,f)}static containsPoint(t,e,i,r){return this.getBarycoord(t,e,i,r,yr)===null?!1:yr.x>=0&&yr.y>=0&&yr.x+yr.y<=1}static getInterpolation(t,e,i,r,o,c,a,l){return this.getBarycoord(t,e,i,r,yr)===null?(l.x=0,l.y=0,"z"in l&&(l.z=0),"w"in l&&(l.w=0),null):(l.setScalar(0),l.addScaledVector(o,yr.x),l.addScaledVector(c,yr.y),l.addScaledVector(a,yr.z),l)}static getInterpolatedAttribute(t,e,i,r,o,c){return Xl.setScalar(0),jl.setScalar(0),Yl.setScalar(0),Xl.fromBufferAttribute(t,e),jl.fromBufferAttribute(t,i),Yl.fromBufferAttribute(t,r),c.setScalar(0),c.addScaledVector(Xl,o.x),c.addScaledVector(jl,o.y),c.addScaledVector(Yl,o.z),c}static isFrontFacing(t,e,i,r){return qi.subVectors(i,e),br.subVectors(t,e),qi.cross(br).dot(r)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,r){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[r]),this}setFromAttributeAndIndices(t,e,i,r){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,r),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return qi.subVectors(this.c,this.b),br.subVectors(this.a,this.b),qi.cross(br).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,r,o){return n.getInterpolation(t,this.a,this.b,this.c,e,i,r,o)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,r=this.b,o=this.c,c,a;xs.subVectors(r,i),Ms.subVectors(o,i),Hl.subVectors(t,i);let l=xs.dot(Hl),h=Ms.dot(Hl);if(l<=0&&h<=0)return e.copy(i);Wl.subVectors(t,r);let u=xs.dot(Wl),d=Ms.dot(Wl);if(u>=0&&d<=u)return e.copy(r);let s=l*d-u*h;if(s<=0&&l>=0&&u<=0&&l-u>0)return c=l/(l-u),e.copy(i).addScaledVector(xs,c);ql.subVectors(t,o);let f=xs.dot(ql),p=Ms.dot(ql);if(p>=0&&f<=p)return e.copy(o);let m=f*h-l*p;if(m<=0&&h>=0&&p<=0)return a=h/(h-p),e.copy(i).addScaledVector(Ms,a);let b=u*p-f*d;if(b<=0&&d-u>=0&&f-p>=0)return $f.subVectors(o,r),a=(d-u)/(d-u+(f-p)),e.copy(r).addScaledVector($f,a);let y=1/(b+m+s);return c=m*y,a=s*y,e.copy(i).addScaledVector(xs,c).addScaledVector(Ms,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},er=class{constructor(t=new J(1/0,1/0,1/0),e=new J(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Xi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Xi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Xi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let o=i.getAttribute("position");if(e===!0&&o!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let c=0,a=o.count;c<a;c++)t.isMesh===!0?t.getVertexPosition(c,Xi):Xi.fromBufferAttribute(o,c),Xi.applyMatrix4(t.matrixWorld),this.expandByPoint(Xi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),V0.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),V0.copy(i.boundingBox)),V0.applyMatrix4(t.matrixWorld),this.union(V0)}let r=t.children;for(let o=0,c=r.length;o<c;o++)this.expandByObject(r[o],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Xi),Xi.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Aa),G0.subVectors(this.max,Aa),vs.subVectors(t.a,Aa),Ss.subVectors(t.b,Aa),_s.subVectors(t.c,Aa),$r.subVectors(Ss,vs),Qr.subVectors(_s,Ss),Eo.subVectors(vs,_s);let e=[0,-$r.z,$r.y,0,-Qr.z,Qr.y,0,-Eo.z,Eo.y,$r.z,0,-$r.x,Qr.z,0,-Qr.x,Eo.z,0,-Eo.x,-$r.y,$r.x,0,-Qr.y,Qr.x,0,-Eo.y,Eo.x,0];return!Zl(e,vs,Ss,_s,G0)||(e=[1,0,0,0,1,0,0,0,1],!Zl(e,vs,Ss,_s,G0))?!1:(H0.crossVectors($r,Qr),e=[H0.x,H0.y,H0.z],Zl(e,vs,Ss,_s,G0))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Xi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Xi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(xr[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),xr[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),xr[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),xr[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),xr[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),xr[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),xr[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),xr[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(xr),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},xr=[new J,new J,new J,new J,new J,new J,new J,new J],Xi=new J,V0=new er,vs=new J,Ss=new J,_s=new J,$r=new J,Qr=new J,Eo=new J,Aa=new J,G0=new J,H0=new J,Co=new J;function Zl(n,t,e,i,r){for(let o=0,c=n.length-3;o<=c;o+=3){Co.fromArray(n,o);let a=r.x*Math.abs(Co.x)+r.y*Math.abs(Co.y)+r.z*Math.abs(Co.z),l=t.dot(Co),h=e.dot(Co),u=i.dot(Co);if(Math.max(-Math.max(l,h,u),Math.min(l,h,u))>a)return!1}return!0}var an=new J,W0=new dn,yg=0,vr=class extends Lo{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:yg++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=md,this.updateRanges=[],this.gpuType=dd,this.version=0,this._normalizationScale=t!==void 0?Ch(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,o=this.itemSize;r<o;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)W0.fromBufferAttribute(this,e),W0.applyMatrix3(t),this.setXY(e,W0.x,W0.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.applyMatrix3(t),this.setXYZ(e,an.x,an.y,an.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.applyMatrix4(t),this.setXYZ(e,an.x,an.y,an.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.applyNormalMatrix(t),this.setXYZ(e,an.x,an.y,an.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)an.fromBufferAttribute(this,e),an.transformDirection(t),this.setXYZ(e,an.x,an.y,an.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,o){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r),o=this._normalize(o)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=o,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):ag(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):cg(t,this.array)}};var ec=class extends vr{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var nc=class extends vr{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var Ro=class extends vr{constructor(t,e,i){super(new Float32Array(t),e,i)}},xg=new er,Ta=new J,Jl=new J,ic=class{constructor(t=new J,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):xg.setFromPoints(t).getCenter(i);let r=0;for(let o=0,c=t.length;o<c;o++)r=Math.max(r,i.distanceToSquared(t[o]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ta.subVectors(t,this.center);let e=Ta.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(Ta,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Jl.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ta.copy(t.center).add(Jl)),this.expandByPoint(Ta.copy(t.center).sub(Jl))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Mg=0,Ei=new ti,Kl=new ko,ws=new J,Mi=new er,Pa=new er,Mn=new J,rc=class n extends Lo{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Mg++}),this.uuid=bc(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(ng(t)?nc:ec)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let o=new ce().getNormalMatrix(t);i.applyNormalMatrix(o),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Ei.makeRotationFromQuaternion(t),this.applyMatrix4(Ei),this}rotateX(t){return Ei.makeRotationX(t),this.applyMatrix4(Ei),this}rotateY(t){return Ei.makeRotationY(t),this.applyMatrix4(Ei),this}rotateZ(t){return Ei.makeRotationZ(t),this.applyMatrix4(Ei),this}translate(t,e,i){return Ei.makeTranslation(t,e,i),this.applyMatrix4(Ei),this}scale(t,e,i){return Ei.makeScale(t,e,i),this.applyMatrix4(Ei),this}lookAt(t){return Kl.lookAt(t),Kl.updateMatrix(),this.applyMatrix4(Kl.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(ws).negate(),this.translate(ws.x,ws.y,ws.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,o=t.length;r<o;r++){let c=t[r];i.push(c.x,c.y,c.z||0)}this.setAttribute("position",new Ro(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let o=t[r];e.setXYZ(r,o.x,o.y,o.z||0)}t.length>e.count&&fn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new er);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ye("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new J(-1/0,-1/0,-1/0),new J(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let o=e[i];Mi.setFromBufferAttribute(o),this.morphTargetsRelative?(Mn.addVectors(this.boundingBox.min,Mi.min),this.boundingBox.expandByPoint(Mn),Mn.addVectors(this.boundingBox.max,Mi.max),this.boundingBox.expandByPoint(Mn)):(this.boundingBox.expandByPoint(Mi.min),this.boundingBox.expandByPoint(Mi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Ye('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new ic);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Ye("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new J,1/0);return}if(t){let i=this.boundingSphere.center;if(Mi.setFromBufferAttribute(t),e)for(let o=0,c=e.length;o<c;o++){let a=e[o];Pa.setFromBufferAttribute(a),this.morphTargetsRelative?(Mn.addVectors(Mi.min,Pa.min),Mi.expandByPoint(Mn),Mn.addVectors(Mi.max,Pa.max),Mi.expandByPoint(Mn)):(Mi.expandByPoint(Pa.min),Mi.expandByPoint(Pa.max))}Mi.getCenter(i);let r=0;for(let o=0,c=t.count;o<c;o++)Mn.fromBufferAttribute(t,o),r=Math.max(r,i.distanceToSquared(Mn));if(e)for(let o=0,c=e.length;o<c;o++){let a=e[o],l=this.morphTargetsRelative;for(let h=0,u=a.count;h<u;h++)Mn.fromBufferAttribute(a,h),l&&(ws.fromBufferAttribute(t,h),Mn.add(ws)),r=Math.max(r,i.distanceToSquared(Mn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Ye('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Ye("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,o=e.uv,c=this.getAttribute("tangent");(c===void 0||c.count!==i.count)&&(c=new vr(new Float32Array(4*i.count),4),this.setAttribute("tangent",c));let a=[],l=[],h=new Uint8Array(i.count);for(let A=0;A<i.count;A++)a[A]=new J,l[A]=new J;let u=new J,d=new J,s=new J,f=new dn,p=new dn,m=new dn,b=new J,y=new J;function g(A,P,E){h[A]=h[P]=h[E]=1,u.fromBufferAttribute(i,A),d.fromBufferAttribute(i,P),s.fromBufferAttribute(i,E),f.fromBufferAttribute(o,A),p.fromBufferAttribute(o,P),m.fromBufferAttribute(o,E),d.sub(u),s.sub(u),p.sub(f),m.sub(f);let T=1/(p.x*m.y-m.x*p.y);isFinite(T)&&(b.copy(d).multiplyScalar(m.y).addScaledVector(s,-p.y).multiplyScalar(T),y.copy(s).multiplyScalar(p.x).addScaledVector(d,-m.x).multiplyScalar(T),a[A].add(b),a[P].add(b),a[E].add(b),l[A].add(y),l[P].add(y),l[E].add(y))}let x=this.groups;x.length===0&&(x=[{start:0,count:t.count}]);for(let A=0,P=x.length;A<P;++A){let E=x[A],T=E.start,C=E.count;for(let R=T,L=T+C;R<L;R+=3)g(t.getX(R+0),t.getX(R+1),t.getX(R+2))}let M=new J,v=new J,S=new J,_=new J;function w(A){S.fromBufferAttribute(r,A),_.copy(S);let P=a[A];M.copy(P),M.sub(S.multiplyScalar(S.dot(P))).normalize(),v.crossVectors(_,P);let T=v.dot(l[A])<0?-1:1;c.setXYZW(A,M.x,M.y,M.z,T)}for(let A=0,P=i.count;A<P;++A)h[A]&&w(A);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new vr(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let s=0,f=i.count;s<f;s++)i.setXYZ(s,0,0,0);let r=new J,o=new J,c=new J,a=new J,l=new J,h=new J,u=new J,d=new J;if(t)for(let s=0,f=t.count;s<f;s+=3){let p=t.getX(s+0),m=t.getX(s+1),b=t.getX(s+2);r.fromBufferAttribute(e,p),o.fromBufferAttribute(e,m),c.fromBufferAttribute(e,b),u.subVectors(c,o),d.subVectors(r,o),u.cross(d),a.fromBufferAttribute(i,p),l.fromBufferAttribute(i,m),h.fromBufferAttribute(i,b),a.add(u),l.add(u),h.add(u),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(m,l.x,l.y,l.z),i.setXYZ(b,h.x,h.y,h.z)}else for(let s=0,f=e.count;s<f;s+=3)r.fromBufferAttribute(e,s+0),o.fromBufferAttribute(e,s+1),c.fromBufferAttribute(e,s+2),u.subVectors(c,o),d.subVectors(r,o),u.cross(d),i.setXYZ(s+0,u.x,u.y,u.z),i.setXYZ(s+1,u.x,u.y,u.z),i.setXYZ(s+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)Mn.fromBufferAttribute(t,e),Mn.normalize(),t.setXYZ(e,Mn.x,Mn.y,Mn.z)}toNonIndexed(){function t(a,l){let h=a.array,u=a.itemSize,d=a.normalized,s=new h.constructor(l.length*u),f=0,p=0;for(let m=0,b=l.length;m<b;m++){a.isInterleavedBufferAttribute?f=l[m]*a.data.stride+a.offset:f=l[m]*u;for(let y=0;y<u;y++)s[p++]=h[f++]}return new vr(s,u,d)}if(this.index===null)return fn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let a in r){let l=r[a],h=t(l,i);e.setAttribute(a,h)}let o=this.morphAttributes;for(let a in o){let l=[],h=o[a];for(let u=0,d=h.length;u<d;u++){let s=h[u],f=t(s,i);l.push(f)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let c=this.groups;for(let a=0,l=c.length;a<l;a++){let h=c[a];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let h=i[l];t.data.attributes[l]=h.toJSON(t.data)}let r={},o=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],u=[];for(let d=0,s=h.length;d<s;d++){let f=h[d];u.push(f.toJSON(t.data))}u.length>0&&(r[l]=u,o=!0)}o&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let c=this.groups;c.length>0&&(t.data.groups=JSON.parse(JSON.stringify(c)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let h in r){let u=r[h];this.setAttribute(h,u.clone(e))}let o=t.morphAttributes;for(let h in o){let u=[],d=o[h];for(let s=0,f=d.length;s<f;s++)u.push(d[s].clone(e));this.morphAttributes[h]=u}this.morphTargetsRelative=t.morphTargetsRelative;let c=t.groups;for(let h=0,u=c.length;h<u;h++){let d=c[h];this.addGroup(d.start,d.count,d.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var oc=class n extends rc{constructor(t=[],e=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:r};let o=[],c=[];a(r),h(i),u(),this.setAttribute("position",new Ro(o,3)),this.setAttribute("normal",new Ro(o.slice(),3)),this.setAttribute("uv",new Ro(c,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function a(g){let x=new J,M=new J,v=new J;for(let S=0;S<e.length;S+=3)f(e[S+0],x),f(e[S+1],M),f(e[S+2],v),l(x,M,v,g)}function l(g,x,M,v){let S=v+1,_=[];for(let w=0;w<=S;w++){_[w]=[];let A=g.clone().lerp(M,w/S),P=x.clone().lerp(M,w/S),E=S-w;for(let T=0;T<=E;T++)T===0&&w===S?_[w][T]=A:_[w][T]=A.clone().lerp(P,T/E)}for(let w=0;w<S;w++)for(let A=0;A<2*(S-w)-1;A++){let P=Math.floor(A/2);A%2===0?(s(_[w][P+1]),s(_[w+1][P]),s(_[w][P])):(s(_[w][P+1]),s(_[w+1][P+1]),s(_[w+1][P]))}}function h(g){let x=new J;for(let M=0;M<o.length;M+=3)x.x=o[M+0],x.y=o[M+1],x.z=o[M+2],x.normalize().multiplyScalar(g),o[M+0]=x.x,o[M+1]=x.y,o[M+2]=x.z}function u(){let g=new J;for(let x=0;x<o.length;x+=3){g.x=o[x+0],g.y=o[x+1],g.z=o[x+2];let M=b(g)/2/Math.PI+.5,v=y(g)/Math.PI+.5;c.push(M,1-v)}p(),d()}function d(){for(let g=0;g<c.length;g+=6){let x=c[g+0],M=c[g+2],v=c[g+4],S=Math.max(x,M,v),_=Math.min(x,M,v);S>.9&&_<.1&&(x<.2&&(c[g+0]+=1),M<.2&&(c[g+2]+=1),v<.2&&(c[g+4]+=1))}}function s(g){o.push(g.x,g.y,g.z)}function f(g,x){let M=g*3;x.x=t[M+0],x.y=t[M+1],x.z=t[M+2]}function p(){let g=new J,x=new J,M=new J,v=new J,S=new dn,_=new dn,w=new dn;for(let A=0,P=0;A<o.length;A+=9,P+=6){g.set(o[A+0],o[A+1],o[A+2]),x.set(o[A+3],o[A+4],o[A+5]),M.set(o[A+6],o[A+7],o[A+8]),S.set(c[P+0],c[P+1]),_.set(c[P+2],c[P+3]),w.set(c[P+4],c[P+5]),v.copy(g).add(x).add(M).divideScalar(3);let E=b(v);m(S,P+0,g,E),m(_,P+2,x,E),m(w,P+4,M,E)}}function m(g,x,M,v){v<0&&g.x===1&&(c[x]=g.x-1),M.x===0&&M.z===0&&(c[x]=v/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function y(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.detail)}};var sc=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){fn("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),o=0;e.push(0);for(let c=1;c<=t;c++)i=this.getPoint(c/t),o+=i.distanceTo(r),e.push(o),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,o=i.length,c;e?c=e:c=t*i[o-1];let a=0,l=o-1,h;for(;a<=l;)if(r=Math.floor(a+(l-a)/2),h=i[r]-c,h<0)a=r+1;else if(h>0)l=r-1;else{l=r;break}if(r=l,i[r]===c)return r/(o-1);let u=i[r],s=i[r+1]-u,f=(c-u)/s;return(r+f)/(o-1)}getTangent(t,e){let r=t-1e-4,o=t+1e-4;r<0&&(r=0),o>1&&(o=1);let c=this.getPoint(r),a=this.getPoint(o),l=e||(c.isVector2?new dn:new J);return l.copy(a).sub(c).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new J,r=[],o=[],c=[],a=new J,l=new ti;for(let f=0;f<=t;f++){let p=f/t;r[f]=this.getTangentAt(p,new J)}o[0]=new J,c[0]=new J;let h=Number.MAX_VALUE,u=Math.abs(r[0].x),d=Math.abs(r[0].y),s=Math.abs(r[0].z);u<=h&&(h=u,i.set(1,0,0)),d<=h&&(h=d,i.set(0,1,0)),s<=h&&i.set(0,0,1),a.crossVectors(r[0],i).normalize(),o[0].crossVectors(r[0],a),c[0].crossVectors(r[0],o[0]);for(let f=1;f<=t;f++){if(o[f]=o[f-1].clone(),c[f]=c[f-1].clone(),a.crossVectors(r[f-1],r[f]),a.length()>Number.EPSILON){a.normalize();let p=Math.acos(ge(r[f-1].dot(r[f]),-1,1));o[f].applyMatrix4(l.makeRotationAxis(a,p))}c[f].crossVectors(r[f],o[f])}if(e===!0){let f=Math.acos(ge(o[0].dot(o[t]),-1,1));f/=t,r[0].dot(a.crossVectors(o[0],o[t]))>0&&(f=-f);for(let p=1;p<=t;p++)o[p].applyMatrix4(l.makeRotationAxis(r[p],f*p)),c[p].crossVectors(r[p],o[p])}return{tangents:r,normals:o,binormals:c}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function Rh(){let n=0,t=0,e=0,i=0;function r(o,c,a,l){n=o,t=a,e=-3*o+3*c-2*a-l,i=2*o-2*c+a+l}return{initCatmullRom:function(o,c,a,l,h){r(c,a,h*(a-o),h*(l-c))},initNonuniformCatmullRom:function(o,c,a,l,h,u,d){let s=(c-o)/h-(a-o)/(h+u)+(a-c)/u,f=(a-c)/u-(l-c)/(u+d)+(l-a)/d;s*=u,f*=u,r(c,a,s,f)},calc:function(o){let c=o*o,a=c*o;return n+t*o+e*c+i*a}}}var Qf=new J,td=new J,$l=new Rh,Ql=new Rh,th=new Rh,Ia=class extends sc{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new J){let i=e,r=this.points,o=r.length,c=(o-(this.closed?0:1))*t,a=Math.floor(c),l=c-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/o)+1)*o:l===0&&a===o-1&&(a=o-2,l=1);let h,u;this.closed||a>0?h=r[(a-1)%o]:(td.subVectors(r[0],r[1]).add(r[0]),h=td);let d=r[a%o],s=r[(a+1)%o];if(this.closed||a+2<o?u=r[(a+2)%o]:(Qf.subVectors(r[o-1],r[o-2]).add(r[o-1]),u=Qf),this.curveType==="centripetal"||this.curveType==="chordal"){let f=this.curveType==="chordal"?.5:.25,p=Math.pow(h.distanceToSquared(d),f),m=Math.pow(d.distanceToSquared(s),f),b=Math.pow(s.distanceToSquared(u),f);m<1e-4&&(m=1),p<1e-4&&(p=m),b<1e-4&&(b=m),$l.initNonuniformCatmullRom(h.x,d.x,s.x,u.x,p,m,b),Ql.initNonuniformCatmullRom(h.y,d.y,s.y,u.y,p,m,b),th.initNonuniformCatmullRom(h.z,d.z,s.z,u.z,p,m,b)}else this.curveType==="catmullrom"&&($l.initCatmullRom(h.x,d.x,s.x,u.x,this.tension),Ql.initCatmullRom(h.y,d.y,s.y,u.y,this.tension),th.initCatmullRom(h.z,d.z,s.z,u.z,this.tension));return i.set($l.calc(l),Ql.calc(l),th.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new J().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var ka=class n extends oc{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,o,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};function yd(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(ed(r))r.isRenderTargetTexture?(fn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(ed(r[0])){let o=[];for(let c=0,a=r.length;c<a;c++)o[c]=r[c].clone();t[e][i]=o}else t[e][i]=r.slice();else t[e][i]=r}}return t}function Zn(n){let t={};for(let e=0;e<n.length;e++){let i=yd(n[e]);for(let r in i)t[r]=i[r]}return t}function ed(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function As(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function q0(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var to=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],o=e[i-1];n:{t:{let c;e:{i:if(!(t<r)){for(let a=i+2;;){if(r===void 0){if(t<o)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(o=r,r=e[++i],t<r)break t}c=e.length;break e}if(!(t>=o)){let a=e[1];t<a&&(i=2,o=a);for(let l=i-2;;){if(o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=o,o=e[--i-1],t>=o)break t}c=i,i=0;break e}break n}for(;i<c;){let a=i+c>>>1;t<e[a]?c=a:i=a+1}if(r=e[i],o=e[i-1],o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,o,r)}return this.interpolate_(i,o,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,o=t*r;for(let c=0;c!==r;++c)e[c]=i[o+c];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},ac=class extends to{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:fh,endingEnd:fh}}intervalChanged_(t,e,i){let r=this.parameterPositions,o=t-2,c=t+1,a=r[o],l=r[c];if(a===void 0)switch(this.getSettings_().endingStart){case dh:o=t,a=2*e-i;break;case ph:o=r.length-2,a=e+r[o]-r[o+1];break;default:o=t,a=i}if(l===void 0)switch(this.getSettings_().endingEnd){case dh:c=t,l=2*i-e;break;case ph:c=1,l=i+r[1]-r[0];break;default:c=t-1,l=e}let h=(i-e)*.5,u=this.valueSize;this._weightPrev=h/(e-a),this._weightNext=h/(l-i),this._offsetPrev=o*u,this._offsetNext=c*u}interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,u=this._offsetPrev,d=this._offsetNext,s=this._weightPrev,f=this._weightNext,p=(i-e)/(r-e),m=p*p,b=m*p,y=-s*b+2*s*m-s*p,g=(1+s)*b+(-1.5-2*s)*m+(-.5+s)*p+1,x=(-1-f)*b+(1.5+f)*m+.5*p,M=f*b-f*m;for(let v=0;v!==a;++v)o[v]=y*c[u+v]+g*c[h+v]+x*c[l+v]+M*c[d+v];return o}},cc=class extends to{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,u=(i-e)/(r-e),d=1-u;for(let s=0;s!==a;++s)o[s]=c[h+s]*d+c[l+s]*u;return o}},lc=class extends to{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},hc=class extends to{interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,u=this.inTangents,d=this.outTangents;if(!u||!d){let p=(i-e)/(r-e),m=1-p;for(let b=0;b!==a;++b)o[b]=c[h+b]*m+c[l+b]*p;return o}let s=a*2,f=t-1;for(let p=0;p!==a;++p){let m=c[h+p],b=c[l+p],y=f*s+p*2,g=d[y],x=d[y+1],M=t*s+p*2,v=u[M],S=u[M+1],_=Sg(i,e,g,v,r);o[p]=xd(_,m,x,S,b)}return o}};function xd(n,t,e,i,r){let o=1-n;return o*o*o*t+3*o*o*n*e+3*o*n*n*i+n*n*n*r}function vg(n,t,e,i,r){let o=1-n;return 3*o*o*(e-t)+6*o*n*(i-e)+3*n*n*(r-i)}function Sg(n,t,e,i,r){let o=(n-t)/(r-t);for(let c=0;c<8;c++){let a=xd(o,t,e,i,r)-n;if(Math.abs(a)<1e-10)break;let l=vg(o,t,e,i,r);if(Math.abs(l)<1e-10)break;o=Math.max(0,Math.min(1,o-a/l))}return o}var vi=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=As(e,this.TimeBufferType),this.values=As(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:As(t.times,Array),values:As(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),q0(t.settings)&&(i.settings={inTangents:As(t.settings.inTangents,Array),outTangents:As(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new lc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new cc(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new ac(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new hc(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Ra:e=this.InterpolantFactoryMethodDiscrete;break;case Z0:e=this.InterpolantFactoryMethodLinear;break;case X0:e=this.InterpolantFactoryMethodSmooth;break;case uh:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return fn("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ra;case this.InterpolantFactoryMethodLinear:return Z0;case this.InterpolantFactoryMethodSmooth:return X0;case this.InterpolantFactoryMethodBezier:return uh}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t;q0(this.settings)&&(nd(this.settings.inTangents,t),nd(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;q0(this.settings)&&(id(this.settings.inTangents,t),id(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,o=0,c=r-1;for(;o!==r&&i[o]<t;)++o;for(;c!==-1&&i[c]>e;)--c;if(++c,o!==0||c!==r){o>=c&&(c=Math.max(c,1),o=c-1);let a=this.getValueSize();this.times=i.slice(o,c),this.values=this.values.slice(o*a,c*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Ye("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,o=i.length;o===0&&(Ye("KeyframeTrack: Track is empty.",this),t=!1);let c=null;for(let a=0;a!==o;a++){let l=i[a];if(typeof l=="number"&&isNaN(l)){Ye("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(c!==null&&c>l){Ye("KeyframeTrack: Out of order keys.",this,a,l,c),t=!1;break}c=l}if(r!==void 0&&ig(r))for(let a=0,l=r.length;a!==l;++a){let h=r[a];if(isNaN(h)){Ye("KeyframeTrack: Value is not a valid number.",this,a,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===X0,o=t.length-1,c=1;for(let a=1;a<o;++a){let l=!1,h=t[a],u=t[a+1];if(h!==u&&(a!==1||h!==t[0]))if(r)l=!0;else{let d=a*i,s=d-i,f=d+i;for(let p=0;p!==i;++p){let m=e[d+p];if(m!==e[s+p]||m!==e[f+p]){l=!0;break}}}if(l){if(a!==c){t[c]=t[a];let d=a*i,s=c*i;for(let f=0;f!==i;++f)e[s+f]=e[d+f]}++c}}if(o>0){t[c]=t[o];for(let a=o*i,l=c*i,h=0;h!==i;++h)e[l+h]=e[a+h];++c}return c!==t.length?(this.times=t.slice(0,c),this.values=e.slice(0,c*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,q0(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function nd(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]+=t}function id(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}vi.prototype.ValueTypeName="";vi.prototype.TimeBufferType=Float32Array;vi.prototype.ValueBufferType=Float32Array;vi.prototype.DefaultInterpolation=Z0;var eo=class extends vi{constructor(t,e,i){super(t,e,i)}};eo.prototype.ValueTypeName="bool";eo.prototype.ValueBufferType=Array;eo.prototype.DefaultInterpolation=Ra;eo.prototype.InterpolantFactoryMethodLinear=void 0;eo.prototype.InterpolantFactoryMethodSmooth=void 0;var uc=class extends vi{constructor(t,e,i,r){super(t,e,i,r)}};uc.prototype.ValueTypeName="color";var fc=class extends vi{constructor(t,e,i,r){super(t,e,i,r)}};fc.prototype.ValueTypeName="number";var dc=class extends to{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=(i-e)/(r-e),h=t*a;for(let u=h+a;h!==u;h+=4)Sr.slerpFlat(o,0,c,h-a,c,h,l);return o}},Da=class extends vi{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new dc(this.times,this.values,this.getValueSize(),t)}};Da.prototype.ValueTypeName="quaternion";Da.prototype.InterpolantFactoryMethodSmooth=void 0;var no=class extends vi{constructor(t,e,i){super(t,e,i)}};no.prototype.ValueTypeName="string";no.prototype.ValueBufferType=Array;no.prototype.DefaultInterpolation=Ra;no.prototype.InterpolantFactoryMethodLinear=void 0;no.prototype.InterpolantFactoryMethodSmooth=void 0;var pc=class extends vi{constructor(t,e,i,r){super(t,e,i,r)}};pc.prototype.ValueTypeName="vector";var mc=class{constructor(t,e,i){let r=this,o=!1,c=0,a=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(u){a++,o===!1&&r.onStart!==void 0&&r.onStart(u,c,a),o=!0},this.itemEnd=function(u){c++,r.onProgress!==void 0&&r.onProgress(u,c,a),c===a&&(o=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(u){r.onError!==void 0&&r.onError(u)},this.resolveURL=function(u){return u=u.normalize("NFC"),l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,d){return h.push(u,d),this},this.removeHandler=function(u){let d=h.indexOf(u);return d!==-1&&h.splice(d,2),this},this.getHandler=function(u){for(let d=0,s=h.length;d<s;d+=2){let f=h[d],p=h[d+1];if(f.global&&(f.lastIndex=0),f.test(u))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Md=new mc,gc=class{constructor(t){this.manager=t!==void 0?t:Md,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,o){i.load(t,r,e,o)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};gc.DEFAULT_MATERIAL_NAME="__DEFAULT";var Lh="\\[\\]\\.:\\/",_g=new RegExp("["+Lh+"]","g"),Ih="[^"+Lh+"]",wg="[^"+Lh.replace("\\.","")+"]",Ag=/((?:WC+[\/:])*)/.source.replace("WC",Ih),Tg=/(WCOD+)?/.source.replace("WCOD",wg),Pg=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Ih),Eg=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Ih),Cg=new RegExp("^"+Ag+Tg+Pg+Eg+"$"),Rg=["material","materials","bones","map"],yh=class{constructor(t,e,i){let r=i||Ve.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,o=i.length;r!==o;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Ve=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(_g,"")}static parseTrackName(t){let e=Cg.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let o=i.nodeName.substring(r+1);Rg.indexOf(o)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=o)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(o){for(let c=0;c<o.length;c++){let a=o[c];if(a.name===e||a.uuid===e)return a;let l=i(a.children);if(l)return l}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,o=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){fn("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let h=e.objectIndex;switch(i){case"materials":if(!t.material){Ye("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Ye("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Ye("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===h){h=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Ye("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Ye("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){Ye("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(h!==void 0){if(t[h]===void 0){Ye("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let c=t[r];if(c===void 0){let h=e.nodeName;Ye("PropertyBinding: Trying to update property for track: "+h+"."+r+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(o!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){Ye("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Ye("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[o]!==void 0&&(o=t.morphTargetDictionary[o])}l=this.BindingType.ArrayElement,this.resolvedProperty=c,this.propertyIndex=o}else c.fromArray!==void 0&&c.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=c):Array.isArray(c)?(l=this.BindingType.EntireArray,this.resolvedProperty=c):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ve.Composite=yh;Ve.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ve.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ve.prototype.GetterByBindingType=[Ve.prototype._getValue_direct,Ve.prototype._getValue_array,Ve.prototype._getValue_arrayElement,Ve.prototype._getValue_toArray];Ve.prototype.SetterByBindingTypeAndVersioning=[[Ve.prototype._setValue_direct,Ve.prototype._setValue_direct_setNeedsUpdate,Ve.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ve.prototype._setValue_array,Ve.prototype._setValue_array_setNeedsUpdate,Ve.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ve.prototype._setValue_arrayElement,Ve.prototype._setValue_arrayElement_setNeedsUpdate,Ve.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ve.prototype._setValue_fromArray,Ve.prototype._setValue_fromArray_setNeedsUpdate,Ve.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var cv=new Float32Array(1);var xh=class{static{this.prototype.isMatrix2=!0}constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let o=this.elements;return o[0]=t,o[2]=e,o[1]=i,o[3]=r,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?fn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var Ig=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,kg=`#ifdef USE_ALPHAHASH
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
#endif`,Dg=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Fg=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Ng=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Bg=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Ug=`#ifdef USE_AOMAP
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
#endif`,Og=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,zg=`#ifdef USE_BATCHING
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
#endif`,Vg=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Gg=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Hg=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Wg=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,qg=`#ifdef USE_IRIDESCENCE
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
#endif`,Xg=`#ifdef USE_BUMPMAP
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
#endif`,jg=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Yg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Zg=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Jg=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Kg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,$g=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Qg=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,tb=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,eb=`#define PI 3.141592653589793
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
} // validated`,nb=`vec3 transformedNormal = objectNormal;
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
#endif`,ib=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,rb=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,ob=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,sb=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,ab="gl_FragColor = linearToOutputTexel( gl_FragColor );",cb=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,lb=`#ifdef USE_ENVMAP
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
#endif`,hb=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,ub=`#ifdef USE_ENVMAP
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
#endif`,fb=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,db=`#ifdef USE_ENVMAP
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
#endif`,pb=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,mb=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,gb=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,bb=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,yb=`#ifdef USE_GRADIENTMAP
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
}`,xb=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Mb=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,vb=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Sb=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,_b=`#ifdef USE_ENVMAP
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
#endif`,wb=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Ab=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Tb=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Pb=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Eb=`PhysicalMaterial material;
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
#endif`,Cb=`uniform sampler2D dfgLUT;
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
}`,Rb=`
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
#endif`,Lb=`#if defined( RE_IndirectDiffuse )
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
#endif`,Ib=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,kb=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Db=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Fb=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Nb=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Bb=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,Ub=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Ob=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,zb=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Vb=`#if defined( USE_POINTS_UV )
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
#endif`,Gb=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Hb=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Wb=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,qb=`#if defined( USE_MORPHCOLORS )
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
#endif`,Xb=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,jb=`#ifdef USE_MORPHTARGETS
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
#endif`,Yb=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Zb=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Jb=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Kb=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,$b=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Qb=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,t3=`#ifdef USE_NORMALMAP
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
#endif`,e3=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,n3=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,i3=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,r3=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,o3=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,s3=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,a3=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,c3=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,l3=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,h3=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,u3=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,f3=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,d3=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,p3=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,m3=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,g3=`float getShadowMask() {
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
}`,b3=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,y3=`#ifdef USE_SKINNING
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
#endif`,x3=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,M3=`#ifdef USE_SKINNING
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
#endif`,v3=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,S3=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,_3=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,w3=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,A3=`#ifdef USE_TRANSMISSION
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
#endif`,T3=`#ifdef USE_TRANSMISSION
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
#endif`,P3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,E3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,C3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,R3=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,L3=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,I3=`uniform sampler2D t2D;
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
}`,k3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,D3=`uniform float backgroundBlurriness;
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
}`,F3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,N3=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,B3=`#include <common>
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
}`,U3=`#if DEPTH_PACKING == 3200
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
}`,O3=`#define DISTANCE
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
}`,z3=`#define DISTANCE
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
}`,V3=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,G3=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,H3=`uniform float scale;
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
}`,W3=`uniform vec3 diffuse;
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
}`,q3=`#include <common>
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
}`,X3=`uniform vec3 diffuse;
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
}`,j3=`#define LAMBERT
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
}`,Y3=`#define LAMBERT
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
}`,Z3=`#define MATCAP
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
}`,J3=`#define MATCAP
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
}`,K3=`#define NORMAL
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
}`,$3=`#define NORMAL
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
}`,Q3=`#define PHONG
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
}`,ty=`#define PHONG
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
}`,ey=`#define STANDARD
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
}`,ny=`#define STANDARD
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
}`,iy=`#define TOON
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
}`,ry=`#define TOON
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
}`,oy=`uniform float size;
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
}`,sy=`uniform vec3 diffuse;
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
}`,ay=`#include <common>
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
}`,cy=`uniform vec3 color;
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
}`,ly=`uniform float rotation;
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
}`,hy=`uniform vec3 diffuse;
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
}`,be={alphahash_fragment:Ig,alphahash_pars_fragment:kg,alphamap_fragment:Dg,alphamap_pars_fragment:Fg,alphatest_fragment:Ng,alphatest_pars_fragment:Bg,aomap_fragment:Ug,aomap_pars_fragment:Og,batching_pars_vertex:zg,batching_vertex:Vg,begin_vertex:Gg,beginnormal_vertex:Hg,bsdfs:Wg,iridescence_fragment:qg,bumpmap_pars_fragment:Xg,clipping_planes_fragment:jg,clipping_planes_pars_fragment:Yg,clipping_planes_pars_vertex:Zg,clipping_planes_vertex:Jg,color_fragment:Kg,color_pars_fragment:$g,color_pars_vertex:Qg,color_vertex:tb,common:eb,defaultnormal_vertex:nb,displacementmap_pars_vertex:ib,displacementmap_vertex:rb,emissivemap_fragment:ob,emissivemap_pars_fragment:sb,colorspace_fragment:ab,colorspace_pars_fragment:cb,envmap_fragment:lb,envmap_common_pars_fragment:hb,envmap_pars_fragment:ub,envmap_pars_vertex:fb,envmap_physical_pars_fragment:_b,envmap_vertex:db,fog_vertex:pb,fog_pars_vertex:mb,fog_fragment:gb,fog_pars_fragment:bb,gradientmap_pars_fragment:yb,lightmap_pars_fragment:xb,lights_lambert_fragment:Mb,lights_lambert_pars_fragment:vb,lights_pars_begin:Sb,lights_toon_fragment:wb,lights_toon_pars_fragment:Ab,lights_phong_fragment:Tb,lights_phong_pars_fragment:Pb,lights_physical_fragment:Eb,lights_physical_pars_fragment:Cb,lights_fragment_begin:Rb,lights_fragment_maps:Lb,lights_fragment_end:Ib,lightprobes_pars_fragment:kb,logdepthbuf_fragment:Db,logdepthbuf_pars_fragment:Fb,logdepthbuf_pars_vertex:Nb,logdepthbuf_vertex:Bb,map_fragment:Ub,map_pars_fragment:Ob,map_particle_fragment:zb,map_particle_pars_fragment:Vb,metalnessmap_fragment:Gb,metalnessmap_pars_fragment:Hb,morphinstance_vertex:Wb,morphcolor_vertex:qb,morphnormal_vertex:Xb,morphtarget_pars_vertex:jb,morphtarget_vertex:Yb,normal_fragment_begin:Zb,normal_fragment_maps:Jb,normal_pars_fragment:Kb,normal_pars_vertex:$b,normal_vertex:Qb,normalmap_pars_fragment:t3,clearcoat_normal_fragment_begin:e3,clearcoat_normal_fragment_maps:n3,clearcoat_pars_fragment:i3,iridescence_pars_fragment:r3,opaque_fragment:o3,packing:s3,premultiplied_alpha_fragment:a3,project_vertex:c3,dithering_fragment:l3,dithering_pars_fragment:h3,roughnessmap_fragment:u3,roughnessmap_pars_fragment:f3,shadowmap_pars_fragment:d3,shadowmap_pars_vertex:p3,shadowmap_vertex:m3,shadowmask_pars_fragment:g3,skinbase_vertex:b3,skinning_pars_vertex:y3,skinning_vertex:x3,skinnormal_vertex:M3,specularmap_fragment:v3,specularmap_pars_fragment:S3,tonemapping_fragment:_3,tonemapping_pars_fragment:w3,transmission_fragment:A3,transmission_pars_fragment:T3,uv_pars_fragment:P3,uv_pars_vertex:E3,uv_vertex:C3,worldpos_vertex:R3,background_vert:L3,background_frag:I3,backgroundCube_vert:k3,backgroundCube_frag:D3,cube_vert:F3,cube_frag:N3,depth_vert:B3,depth_frag:U3,distance_vert:O3,distance_frag:z3,equirect_vert:V3,equirect_frag:G3,linedashed_vert:H3,linedashed_frag:W3,meshbasic_vert:q3,meshbasic_frag:X3,meshlambert_vert:j3,meshlambert_frag:Y3,meshmatcap_vert:Z3,meshmatcap_frag:J3,meshnormal_vert:K3,meshnormal_frag:$3,meshphong_vert:Q3,meshphong_frag:ty,meshphysical_vert:ey,meshphysical_frag:ny,meshtoon_vert:iy,meshtoon_frag:ry,points_vert:oy,points_frag:sy,shadow_vert:ay,shadow_frag:cy,sprite_vert:ly,sprite_frag:hy},Dt={common:{diffuse:{value:new vn(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ce},alphaMap:{value:null},alphaMapTransform:{value:new ce},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ce}},envmap:{envMap:{value:null},envMapRotation:{value:new ce},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ce}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ce}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ce},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ce},normalScale:{value:new dn(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ce},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ce}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ce}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ce}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new vn(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new vn(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ce},alphaTest:{value:0},uvTransform:{value:new ce}},sprite:{diffuse:{value:new vn(16777215)},opacity:{value:1},center:{value:new dn(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ce},alphaMap:{value:null},alphaMapTransform:{value:new ce},alphaTest:{value:0}}},vd={basic:{uniforms:Zn([Dt.common,Dt.specularmap,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.fog]),vertexShader:be.meshbasic_vert,fragmentShader:be.meshbasic_frag},lambert:{uniforms:Zn([Dt.common,Dt.specularmap,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.fog,Dt.lights,{emissive:{value:new vn(0)},envMapIntensity:{value:1}}]),vertexShader:be.meshlambert_vert,fragmentShader:be.meshlambert_frag},phong:{uniforms:Zn([Dt.common,Dt.specularmap,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.fog,Dt.lights,{emissive:{value:new vn(0)},specular:{value:new vn(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:be.meshphong_vert,fragmentShader:be.meshphong_frag},standard:{uniforms:Zn([Dt.common,Dt.envmap,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.roughnessmap,Dt.metalnessmap,Dt.fog,Dt.lights,{emissive:{value:new vn(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:be.meshphysical_vert,fragmentShader:be.meshphysical_frag},toon:{uniforms:Zn([Dt.common,Dt.aomap,Dt.lightmap,Dt.emissivemap,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.gradientmap,Dt.fog,Dt.lights,{emissive:{value:new vn(0)}}]),vertexShader:be.meshtoon_vert,fragmentShader:be.meshtoon_frag},matcap:{uniforms:Zn([Dt.common,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,Dt.fog,{matcap:{value:null}}]),vertexShader:be.meshmatcap_vert,fragmentShader:be.meshmatcap_frag},points:{uniforms:Zn([Dt.points,Dt.fog]),vertexShader:be.points_vert,fragmentShader:be.points_frag},dashed:{uniforms:Zn([Dt.common,Dt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:be.linedashed_vert,fragmentShader:be.linedashed_frag},depth:{uniforms:Zn([Dt.common,Dt.displacementmap]),vertexShader:be.depth_vert,fragmentShader:be.depth_frag},normal:{uniforms:Zn([Dt.common,Dt.bumpmap,Dt.normalmap,Dt.displacementmap,{opacity:{value:1}}]),vertexShader:be.meshnormal_vert,fragmentShader:be.meshnormal_frag},sprite:{uniforms:Zn([Dt.sprite,Dt.fog]),vertexShader:be.sprite_vert,fragmentShader:be.sprite_frag},background:{uniforms:{uvTransform:{value:new ce},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:be.background_vert,fragmentShader:be.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ce}},vertexShader:be.backgroundCube_vert,fragmentShader:be.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:be.cube_vert,fragmentShader:be.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:be.equirect_vert,fragmentShader:be.equirect_frag},distance:{uniforms:Zn([Dt.common,Dt.displacementmap,{referencePosition:{value:new J},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:be.distance_vert,fragmentShader:be.distance_frag},shadow:{uniforms:Zn([Dt.lights,Dt.fog,{color:{value:new vn(0)},opacity:{value:1}}]),vertexShader:be.shadow_vert,fragmentShader:be.shadow_frag}};vd.physical={uniforms:Zn([vd.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ce},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ce},clearcoatNormalScale:{value:new dn(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ce},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new ce},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ce},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ce},sheen:{value:0},sheenColor:{value:new vn(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ce},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ce},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ce},transmissionSamplerSize:{value:new dn},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ce},attenuationDistance:{value:0},attenuationColor:{value:new vn(0)},specularColor:{value:new vn(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ce},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ce},anisotropyVector:{value:new dn},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ce}}]),vertexShader:be.meshphysical_vert,fragmentShader:be.meshphysical_frag};var uy=new ce;uy.set(-1,0,0,0,1,0,0,0,1);var kA={[Mh]:"LINEAR_TONE_MAPPING",[vh]:"REINHARD_TONE_MAPPING",[Sh]:"CINEON_TONE_MAPPING",[_h]:"ACES_FILMIC_TONE_MAPPING",[Ah]:"AGX_TONE_MAPPING",[Th]:"NEUTRAL_TONE_MAPPING",[wh]:"CUSTOM_TONE_MAPPING"};var DA=new Float32Array(16),FA=new Float32Array(9),NA=new Float32Array(4);var BA={[Mh]:"Linear",[vh]:"Reinhard",[Sh]:"Cineon",[_h]:"ACESFilmic",[Ah]:"AgX",[Th]:"Neutral",[wh]:"Custom"};var UA={[rd]:"SHADOWMAP_TYPE_PCF",[od]:"SHADOWMAP_TYPE_VSM"};var OA={[ld]:"ENVMAP_MODE_REFRACTION"};var zA={[sd]:"ENVMAP_BLENDING_MULTIPLY",[ad]:"ENVMAP_BLENDING_MIX",[cd]:"ENVMAP_BLENDING_ADD"};var fy=new ce;fy.set(-1,0,0,0,1,0,0,0,1);var VA=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var yc=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],_r=Object.fromEntries(yc.map((n,t)=>[n,t])),Hn={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},kh=Hn.fore[2][1];function io({leg:n,deep:t,long:e,wide:i,neck:r,skull:o,bone:c,muscle:a,mane:l=Hn.mane,tail:h=1}){let u=_=>_<kh?_*n:kh*n+(_-kh)*t,d=([_,w,A])=>[_*i,u(w),A*e],s=_=>_.map(d),[f,p,m,...b]=Hn.spine,[,y,g]=Hn.spine[3],[,x,M]=d(Hn.spine[3]),v=b.map(([,_,w])=>{let A=r.long*(_-y),P=r.long*(w-g),E=Math.sin(r.up),T=Math.cos(r.up);return[0,x+A*T+P*E,M+P*T-A*E]}),S=o/Hn.skull;return{spine:[...s([f,p,m]),...v],tail:[d(Hn.tail[0]),d(Hn.tail[1].map((_,w)=>Hn.tail[0][w]+h*(_-Hn.tail[0][w])))],switch:h,fore:s(Hn.fore),hind:s(Hn.hind),skull:o,ring:Hn.ring.map(_=>_*S*(1+.3*(r.girth[2]/S-1))),trunk:Hn.trunk.map(([_,w,A,P,E])=>[_*e,u(w),A*i,P*t,E*t]),neck:Hn.neck.map((_,w)=>_.map(A=>A*r.girth[w])),bone:c,muscle:a,mane:l,upper:[i,t,e],lower:[c,n,c]}}var dy={"White-tailed deer":{male:io({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:Hn,fawn:io({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:io({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:io({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:io({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:io({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:io({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:io({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},Sd=new Map;function ei(n){let t=`${n.kind} ${n.role}`,e=Sd.get(t);return e||(e=py(n,dy[n.kind][n.role]),Sd.set(t,e)),e}function py(n,t){let e={},[i,r,o,c,a,l,h]=t.spine;Object.assign(e,{pelvis:i,loin:r,chest:o,neck1:c,neck2:a,neck3:l,head:h,tail1:t.tail[0],tail2:t.tail[1]});for(let[p,m]of[["L",1],["R",-1]]){let b=(y,g)=>y.forEach((x,M)=>{let[v,S,_]=g[M];e[x+p]=[m*v,S,_]});b(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),b(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[u,d,s]=t.ring,f=t.skull;return{animal:n,build:t,at:e,skull:f,ring:{middle:[0,-.09*f,-.06*f],axis:[0,.78,.626],wide:u,nape:d,throat:s}}}var oo={fur:0,horn:1,antler:2,gland:3},ro=(n,t=0,e=1)=>Math.min(e,Math.max(t,n)),my=(n,t,e,i,r)=>t+.5*r*(e-n+r*(2*n-5*t+4*e-i+r*(3*(t-e)+i-n))),xc=31,Cs=class{data;limbs=[];owner;reach;constructor(t,e=3){let i=[],r=[],o=t.flatMap(c=>c.pair?[c,gy(c)]:[c]);for(let c of[...o.filter(a=>!a.carve),...o.filter(a=>a.carve)]){let a=c.stations,l=a.length-1,h=r.length,u=typeof c.joint=="string"?[c.joint]:c.joint,d=p=>{let m=Math.min(l-1,Math.floor(p)),b=p-m,y=g=>a[ro(m+g,0,l)];return y(0).map((g,x)=>{let M=my(y(-1)[x],y(0)[x],y(1)[x],y(2)[x],b);return x<3?M:Math.max(5e-4,M)})},s=l*(l>1?e*(c.swept?2:1):1),f=p=>{let m=d(Math.max(0,p-1)*l/s),b=d(Math.min(s,p+1)*l/s),y=[0,1,2].map(x=>b[x]-m[x]),g=Math.hypot(...y)||1e-6;return y.map(x=>x/g)};for(let p=0;p<s;p++){let m=d(p*l/s),b=d((p+1)*l/s),y=[b[0]-m[0],b[1]-m[1],b[2]-m[2]],g=Math.hypot(...y)||1e-6,x=y.map(P=>P/g),M=c.side??[1,0,0],v=M[0]*x[0]+M[1]*x[1]+M[2]*x[2],S=M.map((P,E)=>P-v*x[E]),_=Math.hypot(...S),w=S.map(P=>P/_),A=[x[1]*w[2]-x[2]*w[1],x[2]*w[0]-x[0]*w[2],x[0]*w[1]-x[1]*w[0]];i.push(m[0],m[1],m[2],y[0],y[1],y[2],...w,...A,...x,m[3],m[4],m[5],b[3],b[4],b[5],p*l/s,(p+1)*l/s,1/(g*g),c.swept?1+(p===0?1:0)+(p===s-1?2:0):0,...f(p),...f(p+1)),r.push(this.limbs.length)}this.limbs.push({tube:c,first:h,last:r.length,blend:c.blend??.02,soft:c.soft??.015,joints:a.map((p,m)=>_r[u[Math.min(m,u.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let c=0;c<r.length;c++){let a=c*xc,l=this.data;this.reach[c]=.5/Math.sqrt(l[a+23])+Math.max(l[a+15],l[a+16],l[a+17],l[a+18],l[a+19],l[a+20])}}near(t,e,i,r){let{data:o,reach:c,limbs:a}=this,l=[];for(let h of a)for(let u=h.first;u<h.last;u++){let d=u*xc,s=t-o[d]-.5*o[d+3],f=e-o[d+1]-.5*o[d+4],p=i-o[d+2]-.5*o[d+5],m=r+h.blend+c[u];s*s+f*f+p*p<m*m&&l.push(u)}return l}along=0;elsewhere=!1;piece(t,e,i,r,o=!1){let c=this.data,a=t*xc,l=e-c[a],h=i-c[a+1],u=r-c[a+2],d=(l*c[a+3]+h*c[a+4]+u*c[a+5])*c[a+23],s=!1;this.elsewhere=!1;let f=c[a+24];if(f){let L=l*c[a+25]+h*c[a+26]+u*c[a+27],I=(c[a+3]-l)*c[a+28]+(c[a+4]-h)*c[a+29]+(c[a+5]-u)*c[a+30];if(s=L>=0&&I>=0,s?d=L/(L+I||1):this.elsewhere=L<0?!(f-1&1):!(f-1&2),o&&this.elsewhere)return 9}d=ro(d);let p=l-d*c[a+3],m=h-d*c[a+4],b=u-d*c[a+5],y=p*c[a+6]+m*c[a+7]+b*c[a+8],g=p*c[a+9]+m*c[a+10]+b*c[a+11],x=s?0:p*c[a+12]+m*c[a+13]+b*c[a+14],M=c[a+15]+d*(c[a+18]-c[a+15]),v=g>0?16:17,S=c[a+v]+d*(c[a+v+3]-c[a+v]),_=Math.min(M,.5*(c[a+16]+c[a+17]+d*(c[a+19]+c[a+20]-c[a+16]-c[a+17])));this.along=c[a+21]+d*(c[a+22]-c[a+21]);let w=y/M,A=g/S,P=x/_,E=Math.sqrt(w*w+A*A+P*P);if(E<1e-4)return-Math.min(M,S);let T=w/M,C=A/S,R=P/_;return E*(E-1)/Math.sqrt(T*T+C*C+R*R)}tube={d:9,u:0,piece:0,next:0};nearest(t,e,i,r,o){let{owner:c,tube:a}=this,l=c[t[e]],h=!1;for(a.d=9,a.u=0,a.piece=t[e];e<t.length&&c[t[e]]===l;e++){let u=this.piece(t[e],i,r,o,h),d=!this.elsewhere;(d===h?u>=a.d:h)||(h=d,a.d=u,a.u=this.along,a.piece=t[e])}return a.next=e,a}distance(t,e,i,r){let o=9;for(let c=0;c<r.length;){let a=this.limbs[this.owner[r[c]]],{d:l,next:h}=this.nearest(r,c,t,e,i);c=h;let u=a.blend,d=a.tube.carve?o+l:o-l,s=Math.max(0,u-Math.abs(d))/u,f=s*s*u*.25;o=a.tube.carve?Math.max(o,-l)+f:Math.min(o,l)-f}return o}owners(t,e,i,r){let{data:o}=this,c=[];for(let b=0;b<r.length;){let y=this.limbs[this.owner[r[b]]],{d:g,u:x,piece:M,next:v}=this.nearest(r,b,t,e,i);b=v,!y.tube.carve&&!y.tube.relief&&c.push({d:g,u:x,limb:y,piece:M})}let a=Math.min(...c.map(({d:b})=>b)),l=new Float32Array(yc.length),h=[0,0,0],u=0,d=0,s=0,f=c[0];for(let b of c){let{limb:y,d:g,u:x,piece:M}=b,{tube:v}=y;g===a&&(f=b);let S=Math.exp((a-g)/.06);if(S>.004)for(let E=0;E<3;E++)h[E]+=S*(v.flow?.[E]??(v.lay??1)*o[M*xc+12+E]);let _=Math.exp((a-g)/y.soft);if(_<.004)continue;let w=Math.min(y.joints.length-2,Math.floor(x)),A=x-w,P=A*A*(3-2*A);l[y.joints[w]]+=_*(1-P),l[y.joints[w+1]]+=_*P,u+=_*(v.fur??.012),d+=_*(v.breath??0),s+=_}let p=[...l.keys()].sort((b,y)=>l[y]-l[b]).slice(0,4),m=p.reduce((b,y)=>b+l[y],0);return{joints:p,weights:p.map(b=>l[b]/m),lay:h,fur:u/s,breath:d/s,skin:oo[f.limb.tube.skin??"fur"]}}},Dh=n=>n.replace(/[LR]$/,t=>t==="L"?"R":"L"),gy=n=>({...n,joint:typeof n.joint=="string"?Dh(n.joint):n.joint.map(Dh),stations:n.stations.map(([t,...e])=>[-t,...e]),...n.side?{side:[n.side[0],-n.side[1],-n.side[2]]}:{},...n.flow?{flow:[-n.flow[0],n.flow[1],n.flow[2]]}:{}}),Fh=yc.map(n=>_r[Dh(n)]),wr=40;var by=.16,Fa=class{room=4096;view=new DataView(new ArrayBuffer(this.room*wr));indices=[];count=0;add(t){if(this.count===this.room){let l=new Uint8Array(this.view.buffer);this.room*=2;let h=new Uint8Array(this.room*wr);h.set(l),this.view=new DataView(h.buffer)}let{view:e}=this,i=this.count*wr,r=(l,h)=>e.setInt16(l,Math.round(32767*ro(h,-1)),!0),o=(l,h)=>e.setInt8(l,Math.round(127*ro(h,-1))),c=(l,h)=>e.setUint8(l,Math.round(255*ro(h)));for(let[l,h]of t.p.entries())e.setFloat32(i+4*l,h,!0);for(let[l,h]of t.n.entries())r(i+12+2*l,h);r(i+18,t.breath??0);for(let[l,h]of(t.lay??[0,-1,0]).entries())o(i+20+l,h);o(i+23,(t.fur??0)/by);let a=255;for(let l=0;l<4;l++){e.setUint8(i+24+l,t.joints[l]??0);let h=l===0?0:Math.round(255*(t.weights[l]??0));a-=h,l&&e.setUint8(i+28+l,h)}return e.setUint8(i+28,a),e.setUint8(i+32,t.skin),c(i+33,t.shade??1),c(i+34,t.thin??0),c(i+35,t.spare??0),e.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*wr),indices:new Uint32Array(this.indices)}}};function Nh(n,t,e,i){let[r,o,c]=t.cell,a=t.min[0]<=0,l=a?-.5*r:t.min[0],[,h,u]=t.min,d=Math.ceil((t.max[0]-l)/r)+1,s=Math.ceil((t.max[1]-h)/o)+1,f=Math.ceil((t.max[2]-u)/c)+1,p=.4*Math.min(r,c),m=new Float32Array(d*s*f).fill(1),b=(E,T,C)=>E+d*(T+s*C),y=6,g=Math.ceil((d-1)/y),x=Math.ceil((s-1)/y),M=Math.ceil((f-1)/y),v=[],S=.5*y*Math.hypot(r,o,c);for(let E=0;E<M;E++)for(let T=0;T<x;T++)for(let C=0;C<g;C++){let R=l+(C+.5)*y*r,L=h+(T+.5)*y*o,I=u+(E+.5)*y*c,k=n.near(R,L,I,S+.03),D=k.length?n.distance(R,L,I,k):9,N=Math.abs(D)>2.2*S+.01;if(v.push(N?void 0:k),!(N&&D>0))for(let B=E*y;B<=Math.min(f-1,(E+1)*y);B++)for(let F=T*y;F<=Math.min(s-1,(T+1)*y);F++)for(let O=C*y;O<=Math.min(d-1,(C+1)*y);O++){let G=b(O,F,B);N?m[G]=-1:m[G]===1&&(m[G]=n.distance(l+O*r,h+F*o,u+B*c,k)-p)}}let _=(E,T,C,R,L)=>{let k=(B,F,O)=>n.distance(B-.01*L[0],F-.01*L[1],O-.01*L[2],R),D=[k(E+.03,T,C)-k(E-.03,T,C),k(E,T+.03,C)-k(E,T-.03,C),k(E,T,C+.03)-k(E,T,C-.03)],N=Math.hypot(...D)||1;return[D[0]/N,D[1]/N,D[2]/N]},w=new Map,A=(E,T,C)=>{let R=b(E,T,C),L=w.get(R);if(L)return L;let I=v[Math.floor(E/y)+g*(Math.floor(T/y)+x*Math.floor(C/y))]??[],k=0,D=0,N=0,B=0;for(let H=0;H<12;H++){let X=H>>2,tt=H&1,$=H>>1&1,st=X===0?[0,tt,$]:X===1?[tt,0,$]:[tt,$,0],vt=m[b(E+st[0],T+st[1],C+st[2])],bt=m[b(E+st[0]+ +(X===0),T+st[1]+ +(X===1),C+st[2]+ +(X===2))];if(vt<0==bt<0)continue;let xt=vt/(vt-bt);k+=st[0]+(X===0?xt:0),D+=st[1]+(X===1?xt:0),N+=st[2]+(X===2?xt:0),B++}k=l+(E+k/B)*r,D=h+(T+D/B)*o,N=u+(C+N/B)*c;let F=a&&E===0;F&&(k=0);let O=[0,1,0];for(let H=0;H<2;H++){let tt=n.distance(k,D,N,I),$=F?0:n.distance(k+8e-4,D,N,I)-n.distance(k-8e-4,D,N,I),st=n.distance(k,D+8e-4,N,I)-n.distance(k,D-8e-4,N,I),vt=n.distance(k,D,N+8e-4,I)-n.distance(k,D,N-8e-4,I),bt=Math.hypot($,st,vt)||1;if(O=[$/bt,st/bt,vt/bt],H)break;let xt=ro(tt*2*8e-4/bt,-.7*o,.7*o);F||(k-=xt*O[0]),D-=xt*O[1],N-=xt*O[2]}let G=n.owners(k,D,N,I),K=H=>ro(n.distance(k+H*O[0],D+H*O[1],N+H*O[2],I)/H),Q=ro(.35*K(.012)+.35*K(.03)+.3*K(.06)),it=G.lay[0]*O[0]+G.lay[1]*O[1]+G.lay[2]*O[2],ft=G.lay.map((H,X)=>H-it*O[X]),_t=Math.hypot(...ft)||1,St=ft.map(H=>H/_t),Nt=[k,D,N],{skin:Wt,fur:nt,breath:gt}=G,U={shade:Q,skin:Wt,fur:nt,breath:gt,...i?.(Nt,_(k,D,N,I,O),nt)},V=e.add({...U,p:Nt,n:O,lay:St,joints:G.joints,weights:G.weights}),W=F?V:e.add({...U,p:[-k,D,N],n:[-O[0],O[1],O[2]],lay:[-St[0],St[1],St[2]],joints:G.joints.map(H=>Fh[H]),weights:G.weights}),et={left:V,right:W,p:Nt};return w.set(R,et),et},P=E=>t.keep?.(...E)??1;for(let E=0;E<f-1;E++)for(let T=0;T<s-1;T++)for(let C=0;C<d-1;C++){let R=m[b(C,T,E)]<0;for(let L=0;L<3;L++){let I=m[b(C+ +(L===0),T+ +(L===1),E+ +(L===2))]<0;if(R===I)continue;let[k,D]=L===0?[[0,1,0],[0,0,1]]:L===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(C<k[0]+D[0]||T<k[1]+D[1]||E<k[2]+D[2])continue;let N=[[0,0],[1,0],[1,1],[0,1]].map(([it,ft])=>A(C-it*k[0]-ft*D[0],T-it*k[1]-ft*D[1],E-it*k[2]-ft*D[2]));if(N.every(({p:it})=>P(it)<=0))continue;R||N.reverse();let[B,F,O,G]=N,K=(it,ft)=>(it[0]-ft[0])**2+(it[1]-ft[1])**2+(it[2]-ft[2])**2,Q=K(B.p,O.p)<K(F.p,G.p)?[B,F,O,B,O,G]:[F,O,G,F,G,B];e.face(...Q.map(it=>it.left)),e.face(...Q.reverse().map(it=>it.right))}}}function _d(n,t,e){let i=t[0].length,r=(l,h)=>[l[0]-h[0],l[1]-h[1],l[2]-h[2]],o=l=>{let h=Math.hypot(...l);return h>1e-12?[l[0]/h,l[1]/h,l[2]/h]:void 0},c=[0,-1,0],a=t.map((l,h)=>{let u=l.map((d,s)=>{let f=r(l[(s+1)%i],l[(s+i-1)%i]),p=r(t[Math.min(t.length-1,h+1)][s],t[Math.max(0,h-1)][s]);return o([f[1]*p[2]-f[2]*p[1],f[2]*p[0]-f[0]*p[2],f[0]*p[1]-f[1]*p[0]])});return c=o(u.reduce((d,s)=>s?[d[0]+s[0],d[1]+s[1],d[2]+s[2]]:d,[0,0,0]))??c,l.map((d,s)=>n.add({...e(h,s),p:d,n:u[s]??c}))});for(let l=0;l+1<t.length;l++)for(let h=0;h<i;h++){let u=(h+1)%i,[d,s,f,p]=[a[l][h],a[l][u],a[l+1][u],a[l+1][h]];n.face(d,s,f,d,f,p)}}var yy={"White-tailed deer":{beam:[[0,0,0],[1.6,4,-2.6],[6,8.6,-6],[12.5,12.6,-7],[18.3,16,-3],[21.4,18.6,4],[20.8,20.6,11.5],[17,22,18],[12,23.2,22.5]],radius:[[0,1.95],[.06,1.75],[.3,1.6],[.6,1.3],[.85,.85],[1,.16]],plane:[0,1,.2],tines:[{at:.38,to:[-1.5,21,-1.5],bow:[.8,0,-1.6],from:.18,thick:.62},{at:.075,to:[-.6,10,2.6],bow:[.5,0,.9],from:.3,thick:.5},{at:.58,to:[-2.6,18,.5],bow:[1,0,-1.3],from:.42,thick:.62},{at:.77,to:[-3,10.5,1.5],bow:[.8,0,-.6],from:.68,thick:.62}],pitch:.4,foot:[.025,.058,.046]},"Red deer":{beam:[[0,0,0],[3,6.5,-5],[9,17,-13],[17,30,-19],[25,44,-21],[31,58,-18.5],[34,70,-14],[34.5,81,-10]],radius:[[0,3.3],[.05,2.8],[.35,2.25],[.7,1.95],[.84,2.1],[.93,1.2],[1,.2]],plane:[0,0,1],tines:[{at:.03,to:[5,9,29],bow:[2.5,-5.5,0],from:.18,thick:.56},{at:.46,to:[6,9,24],bow:[2,-4,0],from:.3,thick:.5},{at:.83,to:[-9,17,-7],bow:[1,0,-3],from:.42,thick:.62},{at:.13,to:[6.5,9.5,23],bow:[2.5,-4.5,0],from:.55,thick:.46},{at:.85,to:[6,15,10],bow:[2,-1.5,1],from:.66,thick:.6},{at:.88,to:[8,13,-8],bow:[2,-2,-1],from:.78,thick:.56},{at:.9,to:[-8,13,6],bow:[-1,-1.5,1],from:.9,thick:.52}],pitch:.33,foot:[.026,.056,.048]},"Fallow deer":{beam:[[0,0,0],[2.2,4.5,-4.6],[6.8,11.5,-10.8],[12.6,20,-15.2],[17.6,28.5,-16.4],[20.8,37,-14.6],[22.4,45,-10.8],[22.6,52,-6]],radius:[[0,2.1],[.06,1.75],[.35,1.45],[.55,1.05],[.9,.7],[1,.3]],palm:[[0,0],[.42,0],[.58,2.8],[.75,5],[.87,5.3],[.94,4.6],[.98,3],[1,.8]],plane:[.25,0,1],tines:[{at:.035,to:[2,6,15],bow:[1,-3,0],from:.18,thick:.55},{at:.4,to:[3,6.5,12.5],bow:[1,-2.5,0],from:.32,thick:.52},{at:.55,to:[.4,-3.2,-8],bow:[0,1.2,0],from:.5,thick:.62,flat:1.7},{at:.66,to:[.5,-.4,-7.5],bow:[0,-.7,0],from:.58,thick:.66,flat:2.1},{at:.75,to:[.3,1.8,-7.4],bow:[0,-.8,0],from:.66,thick:.7,flat:2.2},{at:.83,to:[.2,3.8,-7],bow:[0,-.7,0],from:.74,thick:.74,flat:2.2},{at:.9,to:[0,5.8,-5.5],bow:[0,-.5,-.3],from:.8,thick:.9,flat:2.1},{at:.95,to:[-.2,7,-1.5],bow:[0,0,.4],from:.86,thick:.9,flat:2},{at:.93,to:[-.4,5.5,4.2],bow:[0,0,.5],from:.92,thick:.9,flat:1.9}],pitch:.34,foot:[.0235,.058,.055]}},{PI:wd,abs:xy,cos:Bh,exp:Na,max:Tr,min:Mc,sin:Ar}=Math,Ba=(n,t,e)=>n+(t-n)*e,nr=(n,t,e)=>{let i=Mc(1,Tr(0,(e-n)/(t-n)));return i*i*(3-2*i)},Ua=([n,t,e])=>new J(n,t,e),vc=n=>new Ia(n,!1,"centripetal");function Ad(n,t){let e=n.findIndex(([l])=>l>=t),i=e<0?n.length-1:Tr(1,e),[r,o]=n[i-1],[c,a]=n[i];return Ba(o,a,Mc(1,Tr(0,(t-r)/(c-r))))}function Oa(n,t,e){let i=Ar(n*127.1+t*311.7+e*74.7)*43758.5453;return i-Math.floor(i)}var Td=(n,t,e,i)=>1+i*(2*Oa(n,t,e)-1),My=n=>nr(.08,.4,n);function vy({beam:n},t,e,i){let r=Ba(.2,1,nr(.02,.95,t)),o=1.5*r*(Oa(e,i,20)-.5),c=vc(n.map(Ua)).getLength(),a=1-My(t);return vc(n.map((l,h)=>{let u=h/(n.length-1),d=o*u**2,s=new J(.3,.92,.24*u).multiplyScalar(.8*c*u);return Ua(l).lerp(s,a).multiplyScalar(r*Td(e,i,0,.05)).add(new J(d,0,-d))}))}var Sy=({from:n},t,e,i,r)=>nr(n-.04,n+.3,e)*Td(i,r,t+1,.16);function _y(n,t,e,i){let{radius:r,palm:o,plane:c,tines:a}=n,l=Ba(.42,1,nr(0,1,t)),h=nr(.42,.95,t),u=vy(n,t,e,i),d=u.getLength(),s=x=>l*Ad(r,x),f=x=>o?h*Ad(o,x):0,p=s(.06),m=a.map((x,M)=>Sy(x,M,t,e,i)),b=x=>m[x]>=.06&&(x<=2||Oa(e,i,x+40)>=.12),y=x=>a.reduce((M,{at:v,flat:S},_)=>M+(b(_)&&!S?.2*m[_]*Na(-(((x-v)*d/(1.6*p))**2)):0),1+.05*Ar(.8*x*d+40*Oa(e,i,30))*nr(0,.1,x)),g=[{part:"stalk",start:-4,pale:0,plane:new J(0,0,1),curve:vc([new J(-.6,-3.4,1.4),new J(-.3,-1.6,.6),new J(0,.15,0)]),size:x=>[Ba(1.02,.86,x)*p,Ba(1.02,.86,x)*p]},{part:"beam",start:0,pale:0,plane:Ua(c),curve:u,size:x=>[s(x)*y(x)+f(x),s(x)*y(x)]}];return a.forEach(({at:x,to:M,bow:v,thick:S,flat:_=0},w)=>{if(!b(w))return;let A=m[w],P=Ua(M).multiplyScalar(A),E=Ua(v).multiplyScalar(A),T=s(x),C=u.getPointAt(x).addScaledVector(P.clone().normalize(),(_?.55:.72)*f(x)),R=(k,D)=>C.clone().addScaledVector(P,k).addScaledVector(E,D),L=Tr(.35,S*T*(.6+.4*A)),I=P.length();g.push({part:"tine",start:x*d,pale:nr(.6,1,x),flat:_>0,curve:vc([C,R(.36,1),R(.72,.75),R(1,0)]),plane:_?u.getTangentAt(x):xy(M[2])>M[1]?new J(1,0,0):new J(0,0,1),size:k=>{let D=_?1:1+.75*Na(-Tr(0,k*I-.6*T)/(.55*T)),N=L*D*(.08+.92*(1-k)**.62);return[N+h*_*A*(1-nr(0,.85,k)),N]}})}),g}function wy(n,{pitch:t,foot:e},i){let{at:{head:r},skull:o}=ei(n),c=o/.3,a=Bh(t),l=Ar(t),h=({x:d,y:s,z:f})=>[i*d,s*a+f*l,f*a-s*l];return{turn:h,place:d=>{let[s,f,p]=h(d);return[i*e[0]*c+s/100,r[1]+e[1]*c+f/100,r[2]+e[2]*c+p/100]}}}function Pd(n,t,e,i,r){if(t<=0)return;let o=yy[n.kind],c=[24,14,7,5][i],a=[.55,1.1,2.4,5][i];for(let l of[1,-1]){let{turn:h,place:u}=wy(n,o,l);for(let{part:d,curve:s,size:f,plane:p,start:m,pale:b,flat:y}of _y(o,t,e,l)){let g=s.getLength(),x=Tr(3,Math.round(g/a)),M=d==="stalk",v=d==="beam",S=Array.from({length:x+1},(I,k)=>k/x);v&&i<2&&S.splice(1,1,...[.15,.35,.6,.85,1.15].map(I=>I/g));let _=S.map(I=>{let k=s.getPointAt(I),D=s.getTangentAt(I),N=I*g,[B,F]=f(I),O=p.clone().addScaledVector(D,-p.dot(D)).normalize(),G=D.clone().cross(O),K=Tr(0,I-.1/g),Q=Mc(1,I+.1/g),[it,ft]=f(K),[_t,St]=f(Q),Nt=(Q-K)*g,Wt=v?.24*Na(-(((N-.6)/.45)**2)):0;return Array.from({length:c+1},(nt,gt)=>{let U=2*wd*gt/c,V=Bh(U),W=Ar(U),et=Wt*(.55+.9*Oa(e,3*l,gt%c)),H=M?0:.05*(1-nr(.45,.85,I))*(Ar(5*U+2.4*Ar(.23*N+9*e))+.5*Ar(3*U-1.7*Ar(.31*N+4*e))),X=1+et+H*(B>2*F?.3:1),tt=(V*V*(_t-it)+W*W*(St-ft))/Nt-2*F*et*(N-.6)/.45**2;return r.add({p:u(k.clone().addScaledVector(O,B*X*V).addScaledVector(G,F*X*W)),n:h(O.clone().multiplyScalar(V/B).addScaledVector(G,W/F).normalize().addScaledVector(D,-Tr(-1.5,Mc(1.5,tt))).normalize()),lay:h(D),joints:[_r.head],weights:[1],fur:0,skin:oo.antler,shade:1-(v?.4*Na(-2*N):M||y?0:.45*Na(-N/1.6)),thin:gt/c,spare:Tr(b,nr(v?.6:.35,1,I)),own:(m+N)/100})})}),w=(I,k,D)=>r.face(...l>0?[I,k,D]:[I,D,k]);for(let I=0;I+1<_.length;I++)for(let k=0;k<c;k++){let[D,N,B,F]=[_[I][k],_[I][k+1],_[I+1][k],_[I+1][k+1]];w(D,N,B),w(N,F,B)}let[A,...P]=_.at(-1);for(let I=0;I+2<c;I++)w(A,P[I],P[I+1]);if(!v)continue;let E=s.getTangentAt(0).negate(),[T]=f(0),C=p.clone().addScaledVector(E,-p.dot(E)).normalize(),R=C.clone().cross(E),L=Array.from({length:c},(I,k)=>{let D=2*wd*k/c;return r.add({p:u(C.clone().multiplyScalar(1.1*T*Bh(D)).addScaledVector(R,1.1*T*Ar(D))),n:h(E),lay:h(C),joints:[_r.head],weights:[1],fur:0,skin:oo.antler,shade:.5,thin:k/c,spare:0,own:0})});for(let I=1;I+1<c;I++)w(L[0],L[I+1],L[I])}}}var kn=(n,t,e)=>[n[0]+e*(t[0]-n[0]),n[1]+e*(t[1]-n[1]),n[2]+e*(t[2]-n[2])],ir=[0,-1,-.12],Ay=[0,-.12,-1];function Uh(n){let{build:{trunk:t}}=ei(n);return e=>{let i=t.findIndex(([s])=>s>e),r=i<0?t.length-2:Math.max(0,i-1),o=t[r],c=t[r+1],a=Math.min(1,Math.max(0,(e-o[0])/(c[0]-o[0]))),[,l,h,u,d]=o.map((s,f)=>s+a*(c[f]-s));return{middle:l,half:h,above:u,below:d}}}function Sc(n){let{at:t,ring:e,skull:i,build:{trunk:r,neck:o,bone:c,muscle:a,mane:l,switch:h,upper:u,lower:d}}=ei(n),[s,f,p]=u,m=(k,D,N,B)=>{let F=t[k],O=/^(cannon|pastern|hoof|shank|fetlock|claw)/.test(k)?d:u;return[F[0]+O[0]*D,F[1]+O[1]*N,F[2]+O[2]*B]},b=([k,D,N],B,F=B,O=F)=>[k,D,N,a*B,a*F,a*O],y=([k,D,N],B,F=B,O=F)=>[k,D,N,c*B,c*F,c*O],g=([k,D,N],[B,F,O])=>[k,D,N,B,F,O],[x,M,v]=e.middle,S=[t.head[0]+x,t.head[1]+M,t.head[2]+v],_=[0,S[1]+i/6*e.axis[1],S[2]+i/6*e.axis[2]],w=.7,A=Uh(n),P=(k,D,N)=>{let{middle:B,half:F,above:O,below:G}=A(k),K=D*Math.PI/2;return[(F-N)*Math.cos(K),B+((D>0?O:G)-N)*Math.sin(K),k]},E=[{joint:["pelvis","pelvis","pelvis","loin","loin","chest","chest","chest","chest"],lay:-1,soft:.05,breath:.5,fur:.014,stations:r.map(([k,D,N,B,F])=>[0,D,k,N,B,F])},{joint:["chest","neck1","neck2","neck3","head","head"],lay:-1,blend:.08,soft:.05,fur:l,swept:!0,stations:[g(kn(t.chest,t.neck1,.55),[1.02*o[0][0],1.05*o[0][1],o[0][2]]),g(t.neck1,o[0]),g(t.neck2,o[1]),g(kn(t.neck2,S,.55),o[2]),g(S,[e.wide,e.nape,e.throat]),g(_,[w*e.wide,w*e.nape,w*e.throat])]},{joint:["tail1","tail1","tail2","tail2","tail2"],blend:.035,fur:.07*h,stations:[b(m("tail1",0,.005,.03),.032,.024,.022),b(kn(t.tail1,t.tail2,.5),.034,.015,.017),b(t.tail2,.042,.013,.016),b(m("tail2",0,-.085*h,-.012),.042,.012,.014),b(m("tail2",0,-.165*h,-.016),.013,.007,.007)]},{joint:["pelvis","loin","loin","chest","chest"],relief:!0,blend:.04,stations:[-.32,-.18,0,.16,.29].map(k=>{let[,D]=P(p*k,1,.012*c);return y([0,D,p*k],.012)})}],T=Array.from({length:9},(k,D)=>{let N=(.205-.036*D)*p;return{pair:!0,joint:"chest",relief:!0,blend:.012,stations:[.62,.3,-.05,-.38+.03*D].map((B,F)=>y(P(N-(.0066*F+.00165*D)*F*p,B,.0105*c),.0052,.0068))}}),C=[{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.45,-.9],stations:[b(m("bladeL",.006,-.005,.012),.022,.03,.03),b(kn(m("bladeL",.034,0,.028),t.armL,.5),.028,.034,.03),b(m("armL",.002,.018,.008),.026,.03,.03)]},{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.5,-.87],stations:[b(m("bladeL",.01,-.015,-.045),.02,.04,.035),b(kn(m("bladeL",.036,0,-.05),t.armL,.45),.03,.045,.045),b(m("armL",.004,.03,-.03),.028,.03,.035)]},{pair:!0,joint:["bladeL","bladeL","armL"],relief:!0,blend:.014,stations:[y(m("bladeL",.032,-.02,0),.006),y(kn(m("bladeL",.072,0,.006),t.armL,.5),.0075),y(m("armL",.03,.032,-.006),.008)]},{pair:!0,joint:["armL","armL","forearmL"],blend:.045,soft:.03,flow:[0,-.75,-.6],stations:[b(m("armL",0,.012,0),.032,.034,.04),b(kn(t.armL,t.forearmL,.5),.038,.034,.044),b(m("forearmL",.004,.01,.008),.032,.032,.034)]},{pair:!0,joint:["bladeL","armL","forearmL"],blend:.045,soft:.035,flow:[0,-.7,-.7],stations:[b(m("bladeL",.036,-.105,-.035),.026,.05,.045),b(m("forearmL",.008,.12,.015),.036,.055,.052),b(m("forearmL",.004,.025,-.022),.026,.032,.026)]},{pair:!0,joint:"forearmL",blend:.012,soft:.02,flow:ir,stations:[y(m("forearmL",-.002,.032,-.034),.0125,.013,.012),y(m("forearmL",-.004,.004,-.03),.012,.012,.011)]},{pair:!0,joint:["chest","chest","chest"],blend:.06,flow:ir,stations:[b([.03*s,t.armL[1]+.02*f,t.armL[2]+.018*p],.03,.034,.034),b([.038*s,t.armL[1]-.065*f,t.armL[2]-.02*p],.034,.036,.034),b([.04*s,t.forearmL[1]-.008*f,t.forearmL[2]+.02*p],.028,.03,.03)]}],R=[{pair:!0,joint:"pelvis",relief:!0,blend:.035,stations:[y(m("thighL",.018,.062,.135),.014),y(m("thighL",.004,.078,.085),.012)]},{pair:!0,joint:["pelvis","pelvis","thighL","pelvis"],blend:.06,soft:.05,flow:Ay,stations:[b(m("thighL",-.012,.055,.12),.04,.042,.04),b(m("thighL",-.008,.035,.045),.052,.055,.06),b(m("thighL",-.01,.015,-.04),.05,.052,.06),b(m("thighL",-.03,-.015,-.128),.03,.034,.036)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.75,-.66],stations:[b(m("thighL",.01,.03,.105),.032,.03,.05),b(m("thighL",.022,-.07,.078),.04,.04,.07),b(m("thighL",.028,-.16,.075),.038,.032,.06),b(m("gaskinL",.002,.008,.012),.026,.022,.03)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.8,-.6],stations:[b(m("thighL",-.028,0,-.128),.032,.05,.032),b(m("thighL",-.004,-.085,-.095),.046,.085,.04),b(m("thighL",.008,-.17,-.055),.042,.085,.034),b(m("thighL",.008,-.25,-.055),.026,.045,.02)]},{pair:!0,joint:["loin","pelvis","gaskinL"],blend:.05,soft:.05,flow:[0,-.7,-.7],stations:[b(m("gaskinL",-.012,.075,.125),.012,.03,.03),b(m("gaskinL",-.008,.05,.065),.012,.024,.03),b(m("gaskinL",-.004,.015,.02),.014,.016,.024)]}],L=(k,D,N,B)=>[{pair:!0,joint:[k,k,k,D],blend:.012,flow:ir,fur:.007,stations:[y(kn(t[k],t[D],B),.0125,.0135,.0125),y(kn(t[k],t[D],.45),.0105,.0112,.0095),y(kn(t[k],t[D],.86),.0118,.0112,.0105),y(t[D],.0155,.0145,.0145)]},{pair:!0,joint:[k,k,D],blend:.005,flow:ir,fur:.009,stations:[y(m(k,0,-.035,-.0165),.0085,.006,.0075),y(kn(m(k,0,0,-.0185),m(D,0,0,-.018),.5),.0068,.0055,.0062),y(m(D,0,.006,-.015),.0115,.008,.0085)]},...[-1,1].map(F=>({pair:!0,joint:[D,D,N],blend:.007,flow:ir,fur:.008,stations:[y(m(D,.0055*F,-.004,.001),.0092,.0125,.0125),y(kn(m(D,.0078*F,0,.002),m(N,.0092*F,0,-.002),.55),.0088,.0112,.0112),y(m(N,.0098*F,.003,-.004),.0098,.0128,.0145)]}))],I=[{pair:!0,joint:["forearmL","forearmL","forearmL","cannonL"],blend:.03,soft:.02,flow:ir,fur:.009,stations:[y(m("forearmL",.002,0,.004),.032,.036,.036),y(kn(t.forearmL,t.cannonL,.28),.0265,.031,.031),y(kn(t.forearmL,t.cannonL,.62),.018,.0205,.0195),y(kn(t.forearmL,t.cannonL,.9),.0165,.0175,.0165)]},{pair:!0,joint:"cannonL",blend:.012,soft:.012,flow:ir,fur:.007,stations:[y(m("cannonL",0,.018,.003),.0182,.0165,.0155),y(m("cannonL",0,-.016,.001),.0162,.0145,.0145)]},{pair:!0,joint:"forearmL",blend:.012,soft:.012,flow:ir,stations:[y(m("cannonL",-.002,.018,-.014),.008,.008,.0095),y(m("cannonL",-.002,0,-.0145),.0075,.007,.0085)]},...L("cannonL","pasternL","hoofL",.06),{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.035,soft:.025,flow:[0,-.9,-.4],fur:.01,stations:[y(m("gaskinL",-.002,-.004,-.008),.034,.034,.05),y(kn(t.gaskinL,t.shankL,.32),.0315,.031,.04),y(kn(t.gaskinL,t.shankL,.66),.0205,.0205,.0215),y(m("shankL",0,.012,.008),.0165,.0165,.015)]},{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.03,soft:.02,flow:[0,-.9,-.4],fur:.012,stations:[b(m("gaskinL",0,-.03,-.125),.028,.06,.04),y(m("gaskinL",-.005,-.095,-.135),.0145,.05,.028),y(m("shankL",-.001,.082,-.012),.0095,.042,.014),y(m("shankL",0,.046,-.03),.0095,.03,.011)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:ir,fur:.01,stations:[y(m("shankL",0,.046,-.032),.0098,.0085,.0085),y(m("shankL",0,.006,-.022),.0125,.017,.0125),y(m("shankL",0,-.032,-.0145),.0118,.015,.0105)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:ir,fur:.008,stations:[y(m("shankL",0,.012,.004),.0178,.0165,.016),y(m("shankL",0,-.026,.001),.0145,.014,.013)]},...L("shankL","fetlockL","clawL",.1)];return[...E,...R,...C,...I,...T].map(k=>({...k,blend:a*(k.blend??.02),soft:a*(k.soft??.015)}))}function _c(n){let{at:t,ring:{middle:[e,i,r],axis:o}}=ei(n);return(c,a,l)=>(c-t.head[0]-e)*o[0]+(a-t.head[1]-i)*o[1]+(l-t.head[2]-r)*o[2]}var Ed=32;function Cd({vertices:n,indices:t},e){let i=new DataView(n),r=new DataView(new ArrayBuffer(e*Ed)),o=new Float64Array(t.length/3),c=(d,s)=>i.getFloat32(d*wr+4*s,!0),a=(d,s)=>i.getInt8(d*wr+s),l=0;for(let d=0;d<o.length;d++){let[s,f,p]=[t[3*d],t[3*d+1],t[3*d+2]];if(i.getUint8(s*wr+32)===oo.fur){let m=[0,1,2].map(y=>c(f,y)-c(s,y)),b=[0,1,2].map(y=>c(p,y)-c(s,y));l+=Math.hypot(m[1]*b[2]-m[2]*b[1],m[2]*b[0]-m[0]*b[2],m[0]*b[1]-m[1]*b[0])}o[d]=l}let h=7,u=()=>(h=Math.imul(h^h>>>15,739982445)+1831565813|0,((h^h>>>13)>>>0)/2**32);for(let d=0,s=0;d<e;d++){let f=l*(d+u())/e;for(;s<o.length-1&&o[s]<f;)s++;let p=[t[3*s],t[3*s+1],t[3*s+2]],m=Math.sqrt(u()),b=u(),y=[1-m,m*(1-b),m*b],g=p[y.indexOf(Math.max(...y))],x=d*Ed,M=g*wr;for(let v=0;v<3;v++)r.setFloat32(x+4*v,p.reduce((S,_,w)=>S+y[w]*c(_,v),0),!0),r.setInt8(x+12+v,Math.round(i.getInt16(M+12+2*v,!0)/258)),r.setInt8(x+16+v,a(g,20+v));r.setInt8(x+15,Math.round(254*u()-127)),r.setInt8(x+19,Math.min(127,Math.round(a(g,23)*(.7+.5*u()+.35*u()**6))));for(let v=0;v<8;v++)r.setUint8(x+20+v,i.getUint8(M+24+v));for(let v=0;v<3;v++)r.setUint8(x+28+v,i.getUint8(M+33+v));r.setUint8(x+31,Math.round(255*Math.min(1,Math.max(0,i.getFloat32(M+36,!0)/.64))))}return r.buffer}var{max:Rs,min:Gh}=Math;function ni(n,t){let e=n.findIndex(([s])=>s>=t),i=e<0?n.length-1:Rs(1,e),r=s=>{let[f,p]=[n[s-1],n[s]];return f&&p?(p[1]-f[1])/(p[0]-f[0]):void 0},o=s=>{let f=r(s)??r(s+1),p=r(s+1)??f;return f*p<=0?0:2*f*p/(f+p)},[c,a]=n[i-1],[l,h]=n[i],u=l-c,d=Gh(1,Rs(0,(t-c)/u));return a+d*(u*o(i-1)+d*(3*(h-a)-u*(2*o(i-1)+o(i))+d*(u*(o(i-1)+o(i))-2*(h-a))))}var Rd={net:[[[0,9.5,276],[0,8.5,286],[0,1,293],[0,-11,295.5],[0,-22,292.5],[0,-32,284.5],[0,-39,273],[0,-46.5,266],[0,-51.5,255],[0,-52.5,241]],[[0,10.5,270],[8.5,9.5,281],[12,1.5,290.5],[13,-11,292.5],[12.5,-22,290],[11,-32,283],[9.5,-39.5,272],[9,-47.5,264],[7.5,-52.5,252.5],[0,-54,234]],[[0,11.5,257],[14.5,10.5,266],[23.5,4,275],[27,-8,278],[25.5,-20,276.5],[21.5,-32,271],[18.5,-40,262],[16.5,-47.5,254],[12,-52.5,243],[0,-54.5,224]],[[0,16,239],[13.5,14,245],[22.5,6.5,250],[26,-5.5,252],[27.5,-18.5,252],[25,-31.5,249],[22.5,-41,244],[19.5,-49.5,237],[13,-55,229],[0,-56.5,209]],[[0,24.5,217],[13.5,23,220],[22.5,14.5,223],[27.5,-.5,225],[29,-15.5,225],[28,-29.5,223],[25.5,-41,219],[20.5,-51.5,213.5],[13.5,-57,206],[0,-58.5,193]],[[0,33.5,192],[14,32,194],[24.5,22,196],[30,6,197],[33.5,-11.5,197],[33,-27.5,196],[29,-41,194],[22.5,-53,190],[14.5,-58.5,185],[0,-59.5,175]],[[0,42.5,167],[16,41,169],[27.5,30.5,170.5],[34.5,13,171.5],[38.5,-6.5,171.5],[38,-25.5,171],[33.5,-41.5,169],[25.5,-54.5,166],[16,-60.5,162],[0,-60.5,155]],[[0,51,144],[19,50,145],[33,40.5,146],[40,22.5,147],[45,-.5,147],[44,-23,146.5],[38,-42.5,145],[28.5,-57.5,142.5],[17.5,-63.5,139],[0,-62,134]],[[0,58.5,120],[23.5,58.5,120.5],[42,50,121],[48,28.5,121.5],[50.5,4.5,122],[47.5,-21,122],[41.5,-43.5,121],[31,-60.5,119.5],[18.5,-66,117],[0,-62.5,114]],[[0,62.5,97],[25.5,62.5,97],[46.5,53.5,97.5],[52.5,30,98],[54,5.5,98.5],[50,-20.5,98.5],[44,-44.5,98],[32.5,-62.5,97],[19.5,-68.5,95],[0,-62.5,93]],[[0,63,73],[24,62.5,73],[43.5,52.5,73],[48.5,31.5,73],[51,8,73.5],[50,-19,74],[45.5,-44.5,74],[34.5,-63.5,74],[21,-69.5,73],[0,-61.5,72]],[[0,60.5,47],[22.5,59,47],[40,49.5,47],[46,32.5,47],[48.5,8.5,47.5],[49.5,-18.5,48],[46,-43,49],[36,-61.5,51],[23,-68,58],[0,-65,60]],[[0,56,20],[21.5,53.5,20],[39,44.5,19],[46.5,29.5,18],[48.5,7,18],[48.5,-19,24],[45,-42,32],[36,-59,41],[22.5,-68,49],[0,-70,53]],[[0,40,-28],[21,37,-28],[38,26,-24],[48,8,-14],[51,-12,-2],[51,-32,12],[47,-50,26],[37,-65,38],[22,-74,47],[0,-77,51]],[[0,12,-66.5],[18.5,9.5,-63.5],[34.5,2.5,-55],[47,-7.5,-42],[53,-20.5,-26.5],[53,-36.5,-6],[47,-54.5,16.5],[34.5,-69,34.5],[18.5,-79,46.5],[0,-82,50.5]]],relief:[[44,14,139,9,4.5,6,-3.2],[41,8.5,146,9,4,6,-2],[48,5,128,9,5,16,1.9],[38,-7,163,9,5,18,1.9],[31,-13,192,8,4,14,.9],[37,-20,158,14,12,20,-1.3],[47,-26,78,12,22,24,2.2],[50,34,70,10,12,11,-2.6],[48,40,92,10,5,12,1.4],[22,11,205,9,5,26,-1.2],[22,-18,256,9,8,12,1.3],[33,-2,188,8,3,16,.5],[37,3,166,8,3,12,.4],[0,-20,288,1.7,9,8,-1.3],[0,57,104,9,14,20,-1.2]],mouth:4.7,eye:{at:[36.5,24,107],axis:[.87,.13,.47],tilt:.24,radius:17.5,width:16.6,upper:10.8,lower:8.4,iris:.15},nose:{at:[15,-7.5,288],axis:[.56,.02,.83],length:8.2,height:3.9,back:275,pad:[[-36,9],[-30,14],[-24,13.5],[-16,11.5],[-10,12.5],[-4,17],[1,18],[6,17],[14,14]]},ear:{at:[38,46,12],axis:[.7,.68,-.2],face:[.35,.05,.93],length:160,width:42,base:19},tear:[[45,16,129],[40,6,152]],jaw:[0,14,52],coat:{cheek:[7758161,6839377],forehead:[7753785,5852223],bridge:[5919051,5458757],crown:[5652272,4602674],throat:[13156531,12893619],chin:[13486271,13288893],eyeRing:[12299931,11840157],earBack:[7494729,6576463],earRim:[3024416,2762274],earInside:[12827567,12696498],noseRing:[4931898,4603705],band:1,lipSpot:1}},Oh=[44,36,0],zh={cheek:[6639935,5786946],forehead:[6307627,4997175],bridge:[5194555,4603705],crown:[5059620,3879466],throat:[8745824,7892321],chin:[11116434,10722192],eyeRing:[8548445,7826527],earBack:[8020816,6971479],band:.12,lipSpot:.35},Vh={cheek:[8546639,7168341],forehead:[6242862,4997432],bridge:[7166022,5919049],crown:[4534049,3682346],eyeRing:[12035727,11247762],earBack:[8086349,6905427],earRim:[4864558,4471346],band:.3,lipSpot:.25},Ty={"White-tailed deer":{male:{along:[[0,0],[107,117],[215,235],[295,320]],above:[[0,1.12],[107,1.1],[165,1.1],[225,1.15],[290,1.14]],below:[[0,1.12],[75,1.18],[165,1.15],[225,1.14],[290,1.14]],wide:[[0,1.1],[60,1.17],[107,1.17],[165,1.16],[225,1.17],[290,1.17]],eye:1.04,iris:.15,ear:{length:165,width:44,base:20,axis:[.93,.2,-.3],at:Oh},coat:{}},female:void 0,fawn:{along:[[0,0],[107,73],[215,131],[295,180]],above:[[0,.66],[50,.84],[107,.8],[165,.62],[225,.56],[290,.56]],below:[[0,.62],[75,.64],[165,.56],[225,.52],[290,.54]],wide:[[0,.64],[50,.76],[107,.77],[165,.63],[225,.55],[290,.55]],eye:.8,iris:.05,ear:{length:112,width:32,base:13},coat:{cheek:[8282960,7233104],forehead:[8146227,6048316]}}},"Red deer":{male:{along:[[0,0],[107,153],[215,326],[295,446]],above:[[0,1.48],[50,1.5],[107,1.46],[165,1.42],[225,1.52],[290,1.62]],below:[[0,1.5],[75,1.54],[165,1.44],[225,1.42],[290,1.55]],wide:[[0,1.48],[60,1.52],[107,1.5],[165,1.4],[225,1.46],[290,1.66]],eye:1.18,iris:.75,ear:{length:205,width:52,base:26,axis:[.93,.24,-.3],at:Oh},coat:zh},female:{along:[[0,0],[107,133],[215,283],[295,386]],above:[[0,1.25],[50,1.22],[107,1.18],[165,1.2],[225,1.28],[290,1.36]],below:[[0,1.27],[75,1.24],[165,1.2],[225,1.22],[290,1.32]],wide:[[0,1.26],[60,1.22],[107,1.21],[165,1.17],[225,1.22],[290,1.36]],eye:1.12,iris:.55,ear:{length:208,width:50,base:25,axis:[.66,.72,-.22]},coat:zh},fawn:{along:[[0,0],[107,94],[215,174],[295,236]],above:[[0,.84],[50,1.02],[107,.96],[165,.8],[225,.77],[290,.8]],below:[[0,.8],[75,.82],[165,.74],[225,.71],[290,.76]],wide:[[0,.81],[50,.93],[107,.92],[165,.79],[225,.74],[290,.8]],eye:.93,iris:.2,ear:{length:142,width:38,base:17},coat:{...zh,cheek:[7690820,6510668],forehead:[7029805,5457467]}}},"Fallow deer":{male:{along:[[0,0],[107,109],[215,211],[295,291]],above:[[0,1],[50,1.07],[107,1.07],[165,.99],[225,.93],[290,.92]],below:[[0,1],[75,1.06],[165,.98],[225,.9],[290,.92]],wide:[[0,1],[60,1.09],[107,1.09],[165,.98],[225,.9],[290,.92]],eye:1,iris:.35,ear:{length:132,width:39,base:18,axis:[.94,.16,-.3],at:Oh},coat:Vh},female:{along:[[0,0],[107,98],[215,189],[295,261]],above:[[0,.88],[50,.95],[107,.94],[165,.85],[225,.8],[290,.8]],below:[[0,.88],[75,.9],[165,.84],[225,.78],[290,.8]],wide:[[0,.88],[60,.92],[107,.92],[165,.84],[225,.78],[290,.8]],eye:.95,iris:.3,ear:{length:126,width:37,base:17},coat:Vh},fawn:{along:[[0,0],[107,70],[215,124],[295,170]],above:[[0,.62],[50,.84],[107,.8],[165,.6],[225,.52],[290,.51]],below:[[0,.58],[75,.61],[165,.54],[225,.48],[290,.5]],wide:[[0,.6],[50,.75],[107,.77],[165,.6],[225,.51],[290,.51]],eye:.77,iris:.15,ear:{length:84,width:29,base:12},coat:{...Vh,cheek:[8940624,7431255]}}}};function Py({along:n,above:t,below:e,wide:i,eye:r,iris:o,ear:c,coat:a},l){let h=985*l/n.at(-1)[1],u=d=>d.map(([s,f])=>[s,f*h]);return{along:u(n),above:u(t),below:u(e),wide:u(i),eye:r*h,iris:o,coat:a,ear:{...c,length:c.length*h,width:c.width*h,base:c.base*h}}}function Ey(n,{along:t,above:e,below:i,wide:r,eye:o,iris:c,ear:a,coat:l}){let h=t.map(([P,E])=>[E,P]),u=t.at(-1)[1]/t.at(-1)[0],d=(P,E)=>E<0?E*u:ni(P,E),s=([P,E,T])=>[P*ni(r,T),E*ni(E>0?e:i,T),d(t,T)],{at:f,axis:p,radius:m,width:b,upper:y,lower:g,tilt:x}=n.eye,M=n.nose,v=M.at[2],S=ni(r,v),_=s(f),w=o,A=m*(w-ni(r,f[2]));return{net:n.net.map(P=>P.map(s)),relief:n.relief.map(([P,E,T,C,R,L,I])=>{let k=ni(r,T);return[...s([P,E,T]),C*k,R*k,L*u,I*Math.sqrt(u)]}),mouth:n.mouth,jaw:s(n.jaw),tear:[s(n.tear[0]),s(n.tear[1])],eye:{at:[_[0]-.8*A,_[1],_[2]-.3*A],axis:p,tilt:x,radius:m*w,width:b*w,upper:y*w,lower:g*w,iris:c},nose:{at:s(M.at),axis:M.axis,length:M.length*S,height:M.height*S,back:d(t,M.back),pad:M.pad.map(([P,E])=>[P*ni(P>0?e:i,v),E*S])},ear:{at:s(a.at??n.ear.at),axis:a.axis??n.ear.axis,face:n.ear.face,length:a.length,width:a.width,base:a.base},coat:{...n.coat,...l},from:{plain:n,home:({x:P,y:E,z:T})=>{let C=T<0?T/u:ni(h,T);return new J(P/ni(r,C),E/ni(E>0?e:i,C),C)}}}}function Cy(n,{ring:t,skull:e,at:i},r){let c=new J(...t.middle).multiplyScalar(1e3),a=new J(...t.axis).normalize(),l=new J(0,a.z,-a.y),h=e/.3,u=n[0].length-1,d=(g,x,M)=>{let v=1e3*(1-g/(700*h)),S=Math.cos(x);return c.clone().addScaledVector(a,g).addScaledVector(l,(v*(S>0?t.nape:t.throat)+M)*S).add(new J((v*t.wide+M)*Math.sin(x),0,0))},s=g=>{let x=g.clone().sub(c).addScaledVector(a,-f(g)).normalize();for(let M=0;M<6;M++){let[v,S,_]=[g.x,g.y,g.z].map((w,A)=>w/1e3+i.head[A]);g.addScaledVector(x,-1e3*r.distance(v,S,_,r.near(v,S,_,.05))-.8)}return g},f=g=>g.clone().sub(c).dot(a),p=n.slice(0,-1).map((g,x)=>g.map(M=>{let v=new J(...M),S=f(v);if(x<n.length-6||S>60*h)return v;let _=v.clone().sub(c).addScaledVector(a,-S),w=_.dot(l),A=d(Rs(0,S),Math.atan2(_.x/t.wide,w/(w>0?t.nape:t.throat)),2),P=_.length()<A.clone().sub(c).addScaledVector(a,-Rs(0,S)).length(),E=Gh(1,Rs(0,P?(60*h-S)/(36*h):(34*h-S)/(26*h)));return v.lerp(A,P?E:E*E*(3-2*E))})),m=p.at(-1),b=m.map((g,x)=>s(d(-6*h,x*Math.PI/u,0))),y=m.map((g,x)=>d(Gh(14*h,.5*Rs(0,f(g))),x*Math.PI/u,1));return[...p,y,b].map(g=>g.map(({x,y:M,z:v},S)=>[S%u?x:0,M,v]))}var Ld=new Map;function Id(n){let t=`${n.kind} ${n.role}`,e=Ld.get(t);if(e)return e;let i=Ty[n.kind][n.role],r=ei(n),o=i?Ey(Rd,Py(i,r.skull)):Rd,{middle:[c,a,l],axis:h}=r.ring,u={...o,net:Cy(o.net,r,new Cs(Sc(n))),neck:{at:[1e3*c,1e3*a,1e3*l],axis:h}};return Ld.set(t,u),u}var en={skull:0,ear:1,upperLid:2,lowerLid:3,jaw:4,nostril:5,eye:6},Xe={fur:0,leather:1,rim:2,ear:3,eye:4,dark:5,mouth:6};function Ry({ear:{at:n,axis:t,face:e,length:i,width:r,base:o}}){let c=_n(n),a=_n(t).normalize(),l=_n(e).addScaledVector(a,-_n(e).dot(a)).normalize(),h=l.clone().cross(a),u=[[0,Er],[.05,Er],[.14,2.5],[.28,1.7],[.5,1.24],[.8,1.05],[1,.9]],d=[[0,o],[.06,o*1.08],[.17,r*.7],[.32,r*.93],[.52,r],[.68,r*.9],[.82,r*.67],[.92,r*.4],[.975,r*.19],[1,.6]],s=i/160;function f(p,m,b){let y=ni(u,Ze(0,p)),x=ni(d,Ze(0,p))*(1+.09*Rt(.1,.4,p)*m*m*(m>0?-1:1))/(y>Er/2?1:Dn(y)),M=m*y,v=l.clone().multiplyScalar(ji(M)).addScaledVector(h,-Dn(M));return c.clone().addScaledVector(a,p*i).addScaledVector(l,-.5*x*(1-ji(y))+x-9*s*p*p).addScaledVector(h,s*(5*Dn(Er*p)-6*p*p)).addScaledVector(v,b*s-x)}return{shell:f,root:c,out:a,front:l,across:h}}var{PI:Er,abs:Fn,atan2:Hh,cos:ji,exp:ii,hypot:Wh,max:Ze,min:Pr,sin:Dn,sqrt:qh}=Math,Si=(n,t=0,e=1)=>Pr(e,Ze(t,n)),Ce=(n,t,e)=>n+(t-n)*e,Rt=(n,t,e)=>{let i=Si((e-n)/(t-n));return i*i*(3-2*i)},_n=([n,t,e])=>new J(n,t,e);function Ly({net:n,relief:t,mouth:e}){let i=n.length,r=n[0].length,o=r-1,c=r/2,a=n.map(m=>m.map(_n)),l=a.map(m=>m.map(b=>b.clone())),h=r+4,u=new Float64Array(3*h*(i+4));function d(m,b){if(m<0||b<0||b>o){let[x,M,v]=d(Fn(m),b<0?-b:b>o?2*o-b:b);return[m<0!=(b<0||b>o)?-x:x,M,v]}if(m<i)return l[m][b].toArray();let y=d(i-1,b),g=d(2*i-2-m,b);return[2*y[0]-g[0],2*y[1]-g[1],2*y[2]-g[2]]}let s=()=>{for(let m=-2;m<i+2;m++)for(let b=-2;b<r+2;b++)u.set(d(m,b),3*((m+2)*h+b+2))},f=m=>[(1-m)**3/6,(3*m**3-6*m*m+4)/6,(3*(m+m*m-m**3)+1)/6,m**3/6];function p(m,b){let y=Si(Math.floor(m),-1,i-1),g=Si(Math.floor(b),-1,o),x=f(m-y),M=f(b-g),v=0,S=0,_=0;for(let w=0;w<4;w++)for(let A=0;A<4;A++){let P=x[w]*M[A],E=3*((y+w+1)*h+g+A+1);v+=P*u[E],S+=P*u[E+1],_+=P*u[E+2]}return new J(v,S,_)}s();for(let m=0;m<4;m++)l=l.map((b,y)=>b.map((g,x)=>g.clone().add(a[y][x]).sub(p(y,x)))),s();return(m,b)=>{let y=p(m,b),g=.02,x=0;for(let[M,v,S,_,w,A,P]of t){let E=((Fn(y.x)-M)/_)**2+((y.y-v)/w)**2+((y.z-S)/A)**2;E<9&&(x+=P*ii(-E))}if(x-=(1-Rt(e-.4,e+.5,m))*2.6*ii(-(((b-c)/.17)**2)),Fn(x)>.001){let M=p(m+g,b).sub(p(m-g,b));y.addScaledVector(p(m,b+g).sub(p(m,b-g)).cross(M).normalize(),x)}return(b===0||b===o||m===0)&&(y.x=0),y}}var Ls=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],Sn=(n,t,e)=>[Ce(n[0],t[0],e),Ce(n[1],t[1],e),Ce(n[2],t[2],e)];function kd(n,t){let e=Object.fromEntries(Object.entries(n.coat).map(([p,m])=>[p,Ls(typeof m=="number"?0:m[t])])),{band:i,lipSpot:r}=n.coat,{plain:o,home:c}=n.from??{plain:n,home:p=>p},{eye:a,nose:l,ear:h}=o,u=_n(a.at).addScaledVector(_n(a.axis).normalize(),a.radius*.9),d=l.at[2],s=_n(h.at),f={from:_n(o.tear[0]),to:_n(o.tear[1])};return(p,m)=>{let b=c(p),y=Fn(b.x),g=d-b.z,x=Rt(.2,.85,m.y),M=Sn(e.cheek,e.bridge,Ze(x,1-Rt(42,122,g-.8*Ze(0,b.y+8))));M=Sn(M,e.forehead,x*Rt(120,170,g)),M=Sn(M,e.crown,Rt(.5,.95,m.y)*Rt(195,235,g)*(1-Rt(14,40,y)));let v=Rt(.35,.8,-m.y);M=Sn(M,e.throat,v*Rt(70,130,g)*(1-Rt(205,245,g)));let S=Rt(25.5,30,-b.y)*(1-Rt(45,80,g));M=Sn(M,e.chin,S);let _=Rt(3,12,y-.4*Ze(0,b.y)),w=g-16-.3*Ze(0,b.y+6);M=Sn(M,e.noseRing,(1-Rt(6,12,w))*(1-S)),M=Sn(M,e.chin,i*_*(.32+.34*Rt(-14,2,b.y))*Rt(4,13,w)*(1-Rt(14,30,w)));let A=ii(-(((b.y+23-.13*(g-50))/8)**2)-((g-53)/27)**2),P=ii(-(((b.y+5-.31*(g-130))/9)**2)-((g-140)/46)**2);M=Sn(M,e.chin,(.24*A+.16*P)*Rt(10,22,y));let E=ii(-(((g-41)/9)**2)-((b.y+34)/5)**2)*Rt(8,16,y);M=Sn(M,[.13,.1,.085],r*Si(1.25*E));let T=new J(y,b.y,b.z).sub(u),C=T.y+.23*T.z,R=Wh(T.z*.73,C*1.05,T.x*.5),L=ii(-(((C-13)/5)**2)-((T.z+1)/22)**2),I=.19+.61*Rt(0,14,-C)+.44*Rt(8,19,C);M=Sn(M,e.eyeRing,I*ii(-(((R-19)/6.8)**2))),M=Sn(M,e.noseRing,.84*Ze(Rt(16,10,R),.72*L));let k=Si((b.z-f.from.z)/(f.to.z-f.from.z)),D=f.from.clone().lerp(f.to,k);M=Sn(M,e.noseRing,.85*(1-.55*k)*ii(-D.sub(T.add(u)).lengthSq()/19));let N=new J(y,b.y,b.z).distanceTo(s);return Sn(M,e.earInside,.6*ii(-((N/15)**2))*Rt(0,8,b.z-s.z))}}function Dd(n,t=2,e=t<2?0:11e4){let i=[.34,.62,1][t],r=U=>Ze(2,Math.round(U*i)),o=Ly(n),c=n.net.length-1,a=n.net[0].length-1,l=(a+1)/2,h=[],u=[],d=new J(0,0,-1);function s({p:U,flow:V=d,part:W=en.skull,stuff:et=Xe.fur,share:H=0,sky:X=1,cover:tt=1,uv:$=[0,0],dye:st}){return h.push({p:U,flow:V,part:W,stuff:et,share:H,sky:X,cover:tt,uv:$,dye:st}),h.length-1}let f=(U,V,W,et)=>u.push(U,V,W,V,et,W),p={u:[7.05,10.1],v:[1.8,4.2]},m={u:[10.4,13.8],v:[.4,3.5]},b={u:[.4,2.45],v:[1.35,3.8]};function y(U){let V=[0],W=0;for(let[et,H]of U){let X=r(H);for(let tt=1;tt<=X;tt++)V.push(tt===X?et:Ce(W,et,tt/X));W=et}return V}let g=y([[b.u[0],5],[b.u[1],18],[n.mouth,14],[p.u[0],18],[p.u[1],22],[m.u[0],3],[m.u[1],20],[c,9]]),x=y([[m.v[0],4],[b.v[0],7],[p.v[0],4],[m.v[1],12],[b.v[1],4],[p.v[1],4],[l,8],[a,26]]),M=n.nose.length/8.2,[v,S]=[0,n.mouth].map(U=>o(U,l).z),_=n.jaw[2],w=U=>{let{z:V}=o(Pr(U,n.mouth),l);return Si((V-S)/(v-S)*(v-_)/(V-_))},A=(U,V)=>Ce(w(U),1,Rt(l,l+2.2,V))*(1-Rt(8.6,11.4,U));function P(U,V,W){let et=Fn(U.x),H=Rt(-1.4,1.4,(ni(n.nose.pad,U.y)-et)/M)*Rt(-1.6,1.6,(U.z-n.nose.back)/M-.012*(et/M)**2+8*Rt(-6,-20,U.y/M)),X=Ce(1,.4,Rt(n.mouth-3,n.mouth,V)),tt=(1-Rt(n.mouth-.3,n.mouth+.15,V))*(1-Rt(.07*X,.26*X,Fn(W-l)));return Ze(H,tt)}function E(U,V){let W=o(U,V),et=.03,H=o(Pr(c,U+et),V).sub(o(Ze(0,U-et),V));if(H.normalize(),n.neck){let{at:$,axis:st}=n.neck,vt=_n(st).normalize().negate(),bt=-W.clone().sub(_n($)).dot(vt);H.lerp(vt,1-Rt(12,45,bt)).normalize()}let X=P(W,U,V),tt=V>l||V===l&&U>n.mouth;return{p:W,flow:H,part:tt?en.jaw:en.skull,stuff:X>.5?Xe.leather:Xe.fur,share:tt?A(U,V):0,sky:1-.45*ii(-(((V-l)/.12)**2))*(1-Rt(n.mouth-.2,n.mouth+.4,U))-.3*Rt(6.6,9,V),cover:1-X,uv:[300-W.z+.3*W.y,12*M*V],dye:void 0}}let T=(U,V,W)=>V>U.u[0]&&V<U.u[1]&&W>U.v[0]&&W<U.v[1],C=[p,m,b],R=g.map(U=>x.map(V=>C.some(W=>T(W,U,V))?-1:s(E(U,V)))),L=x.indexOf(l),I=g.indexOf(n.mouth),k=g.slice(0,I).map(U=>s({...E(U,l),part:en.jaw,share:A(U,l)})),D=(U,V,W)=>W&&V===L&&U<I?k[U]:R[U][V];for(let U=0;U+1<g.length;U++)for(let V=0;V+1<x.length;V++){let W=(g[U]+g[U+1])/2,et=(x[V]+x[V+1])/2;if(C.some(X=>T(X,W,et)))continue;let H=V>=L;f(D(U,V,H),D(U,V+1,H),D(U+1,V,H),D(U+1,V+1,H))}function N(U){let[V,W]=U.u.map($=>g.indexOf($)),[et,H]=U.v.map($=>x.indexOf($)),X=[],tt=($,st)=>X.push({id:R[$][st],u:g[$],v:x[st]});for(let $=et;$<H;$++)tt(V,$);for(let $=V;$<W;$++)tt($,H);for(let $=H;$>et;$--)tt(W,$);for(let $=W;$>V;$--)tt($,et);return X}function B(U,V,W){let et=U;for(let H=1;H<=V;H++){let X=U.map((tt,$)=>s(W(H/V,$)));X.forEach((tt,$)=>{let st=($+1)%X.length;f(et[$],et[st],tt,X[st])}),et=X}return et}function F(U,V,W){let et=1/0,H=[0,0],X=new J;for(let tt=1,[$,st]=[Ce(U.u[0],U.u[1],.5),Ce(U.v[0],U.v[1],.5)];tt>.004;tt*=.35){for(let vt=-4;vt<=4;vt++)for(let bt=-4;bt<=4;bt++){let xt=$+vt/8*tt*(U.u[1]-U.u[0]),zt=st+bt/8*tt*(U.v[1]-U.v[0]),Lt=X.copy(o(xt,zt)).sub(V).cross(W).lengthSq();Lt<et&&(et=Lt,H=[xt,zt])}[$,st]=H}return H}function O(U,V,W,et,H,X,tt){let $=(Ht,Ct)=>{let Ut=o(Ht,Ct).sub(V);return[Ut.dot(et),Ut.dot(H),Ut.dot(W)]},st=U.dot(et),vt=U.dot(H),bt=.04,[xt,zt,Lt]=$(X,tt);for(let Ht=0;Ht<4&&Wh(st-xt,vt-zt)>.02;Ht++){let[Ct,Ut]=$(X+bt,tt),[rt,at]=$(X,tt+bt),ut=(Ct-xt)/bt,z=(rt-xt)/bt,q=(Ut-zt)/bt,j=(at-zt)/bt,Z=ut*j-z*q;if(Fn(Z)<.001)break;X+=Si((j*(st-xt)-z*(vt-zt))/Z,-.4,.4),tt+=Si((ut*(vt-zt)-q*(st-xt))/Z,-.4,.4),[xt,zt,Lt]=$(X,tt)}return{u:X,v:tt,height:Lt}}function G(){let{at:U,axis:V,tilt:W,radius:et,width:H,upper:X,lower:tt}=n.eye,$=_n(U),st=_n(V).normalize(),vt=new J(0,0,1).addScaledVector(st,-st.z).normalize(),bt=vt.clone().multiplyScalar(ji(W)).addScaledVector(st.clone().cross(vt),Dn(W)*(st.clone().cross(vt).y>0?-1:1)),xt=st.clone().cross(bt);xt.y<0&&xt.negate();let zt=N(p),Lt=zt.map(({u:At,v:Mt})=>{let Ot=o(At,Mt).sub($),It=Ot.dot(xt),Vt=Hh(It/(It>0?X:tt),Ot.dot(bt)/H),$t=Ze(0,ji(Vt))**8,Xt=It>0?.88*X*Fn(Dn(Vt))**1.1:-tt*Fn(Dn(Vt))**1.32;return{a:Vt,x:H*ji(Vt)*(1+.16*$t),y:Xt-1.8*$t}}),Ht=(At,Mt,Ot)=>{let{x:It,y:Vt}=Lt[At],$t=Wh(It,Vt),Xt=($t+Mt)/et;return $.clone().addScaledVector(st,Ot*ji(Xt)).addScaledVector(bt,Ot*Dn(Xt)*It/$t).addScaledVector(xt,Ot*Dn(Xt)*Vt/$t)},Ct=At=>At.clone().sub($).addScaledVector(st,-At.clone().sub($).dot(st)),Ut=[[5,2,1],[3.5,2.1,.85],[2.2,1.9,.5],[1.15,1.5,.15],[.4,.95,0],[-.1,.3,0],[-.1,-.4,0]],rt=r(14),at=rt+Ut.length,ut=et+Ut[0][1],z=zt.map(({u:At,v:Mt})=>Ct(o(At,Mt))),q=zt.map((At,Mt)=>Ct(Ht(Mt,Ut[0][0],ut))),j=q.map(At=>At.clone().multiplyScalar(1.5)),Z=(At,Mt)=>Mt<.45?z[At].clone().lerp(j[At],.5*Rt(0,.45,Mt)+.5*Mt/.45):j[At].clone().lerp(q[At],(Mt-.45)/.55),ot=zt.map(({u:At,v:Mt})=>({u:At,v:Mt,height:0})),dt=h.length;B(zt.map(({id:At})=>At),at,(At,Mt)=>{let Ot=Math.round(At*at),It=Lt[Mt].y>0,Vt=Fn(Dn(Lt[Mt].a)),$t=It?en.upperLid:en.lowerLid,Xt=(.9*X+.55*tt)/et/(Er/2)*Vt*(It?.86:.2),fe=Ot-rt-1,[pe,Oe,ze]=Ut[Ze(0,fe)],De=Pr(1,Ot/(rt+1)),$e=fe<0?Z(Mt,De):Ct(Ht(Mt,pe,et+Oe));ze>0&&(ot[Mt]=O($e,$,st,bt,xt,ot[Mt].u,ot[Mt].v));let In=ot[Mt],je=qh(Ze(0,(et+Oe)**2-$e.lengthSq())),zn=1.6,yn=(je-In.height)/zn,Gi=In.height+zn*(yn>30?yn:Math.log1p(ii(yn))),Ao=fe<0?Ce(In.height,Gi,Rt(0,.4,De)):Ce(je,Gi,ze),pr=fe<0?(It?1.2:.4)*Vt*ii(-(((De-.88)/.08)**2)):0,xn=E(In.u,In.v),Yn=fe<0?0:Rt(1.5,3,fe);return xn.p.copy($).add($e).addScaledVector(st,Ao-pr),xn.flow.addScaledVector($e.clone().normalize(),.9*Rt(.2,.9,De)).normalize(),{...xn,part:$t,share:Xt*(fe<0?.6*Rt(.6,1,De):Ce(.6,1,Rt(0,3,fe))),stuff:Yn>.5?Xe.rim:Xe.fur,cover:1-Yn,sky:1-.22*Rt(.3,1,De)-.25*pr}});let lt=r(44),ct=r(18),pt=[s({p:$.clone().addScaledVector(st,et+1.9),part:en.eye,stuff:Xe.eye,cover:0,flow:st})];for(let At=1;At<=ct;At++){let Mt=At/ct*1.45,Ot=et+1.9*(1-Rt(0,.72,Mt)),It=Array.from({length:lt},($t,Xt)=>{let fe=2*Er*Xt/lt,pe=$.clone().addScaledVector(st,Ot*ji(Mt)).addScaledVector(bt,Ot*Dn(Mt)*ji(fe)).addScaledVector(xt,Ot*Dn(Mt)*Dn(fe));return s({p:pe,part:en.eye,stuff:Xe.eye,cover:0,flow:st})}),Vt=bt.clone().cross(xt).dot(st)>0;It.forEach(($t,Xt)=>{let fe=(Xt+1)%lt,[pe,Oe]=Vt?[Xt,fe]:[fe,Xt];pt.length===1?u.push(pt[0],It[pe],It[Oe]):f(pt[pe],It[pe],pt[Oe],It[Oe])}),pt=It}let Tt=dt+(rt+3)*zt.length;return zt.map((At,Mt)=>Tt+Mt)}function K(){let{shell:U,root:V,out:W,front:et,across:H}=Ry(n),X=N(m),tt=X.map(({u:z,v:q})=>{let j=o(z,q).sub(V);return Hh(j.dot(H),-j.dot(et))/Er}),$=tt.indexOf(Pr(...tt)),st=z=>[...z.slice($),...z.slice(0,$)],vt=st(X),bt=st(tt),[xt,zt]=F(m,V,W),Lt=B(vt.map(({id:z})=>z),r(14),(z,q)=>{let{u:j,v:Z}=vt[q],ot=E(Ce(j,xt,.62*z),Ce(Z,zt,.62*z)),dt=z**2.4,lt=ot.flow.clone().lerp(W,dt).normalize();return ot.p.lerp(U(-.16*(1-z),bt[q],0),dt),{...ot,flow:lt,part:en.ear,share:.3*dt,sky:1-.3*dt,stuff:Xe.fur,cover:1}}),Ht=[...bt,1],Ct=r(46),Ut=z=>Ce(.3,1,Rt(0,.16,z));function rt(z){let q=[];for(let j=0;j<=Ct;j++){let Z=z&&j===0?-.1:1-(1-j/Ct)**1.25;q.push(Ht.map((ot,dt)=>{if(!z&&j===0)return Lt[dt%Lt.length];let lt=dt===0?-1:ot,ct=Ze(Rt(.75,1,Fn(lt))*Rt(.12,.3,Z),Rt(.9,1,Z)),pt=z?Ce(Ce(3.4,1.8,Rt(0,.4,Z)),.7,ct):0,Tt=U(Z,lt,pt),At=U(Pr(1,Z+.01),lt,pt).sub(U(Z-.01,lt,pt)).normalize(),Mt=z?At.addScaledVector(H,-.9*lt).addScaledVector(et,.5).normalize():At.addScaledVector(H,.25*lt).normalize();return s({p:Tt,flow:Mt,part:en.ear,share:Ut(Z),stuff:Xe.ear,uv:[Z,lt],cover:z?.999:1,sky:z?Ce(.105,.95,Rt(-.08,.53,Z)*(.6+.4*Fn(lt))):1})}))}for(let j=0;j<Ct;j++)for(let Z=0;Z<Ht.length-1;Z++){let[ot,dt,lt,ct]=[q[j][Z],q[j][Z+1],q[j+1][Z],q[j+1][Z+1]];z?f(dt,ot,ct,lt):f(ot,dt,lt,ct)}if(z){let j=s({p:U(-.2,0,0).lerp(U(-.2,1,0),.5),part:en.ear,stuff:Xe.dark,cover:0,sky:0});for(let Z=0;Z<Ht.length-1;Z++)u.push(j,q[0][Z],q[0][Z+1])}return q}let at=rt(!1),ut=rt(!0);for(let z=0;z<Ct;z++){let q=Ht.length-1;f(at[z][q],ut[z][q],at[z+1][q],ut[z+1][q]),f(ut[z][0],at[z][0],ut[z+1][0],at[z+1][0])}for(let z=0;z<Ht.length-1;z++)f(at[Ct][z],at[Ct][z+1],ut[Ct][z],ut[Ct][z+1])}function Q(){let{at:U,axis:V,length:W,height:et}=n.nose,H=_n(V).normalize(),[X,tt]=F(b,_n(U),H),$=o(X,tt),st=new J(.86,.35,-.5).addScaledVector(H,-H.dot(new J(.86,.35,-.5))).normalize(),vt=H.clone().cross(st);vt.y<0&&vt.negate();let bt=N(b),xt=bt.map(({u:at,v:ut})=>{let z=o(at,ut).sub($),q=Hh(z.dot(vt)/et,z.dot(st)/W),j=W*ji(q),Z=et*Dn(q)*(1-.45*ji(q));return{x:j,y:Z+.045*Ze(0,j+3)**2-1.2}}),zt=(at,ut)=>{let{x:z,y:q}=xt[at];return $.clone().addScaledVector(st,z*ut).addScaledVector(vt,q*ut)},Lt=r(12),Ht=[[1,-.3],[.95,.5],[.87,2],[.76,5],[.6,9.5],[.32,14],[0,16]],Ct=Lt+Ht.length,Ut=bt.map(({u:at,v:ut})=>{let z=o(at,ut).sub($);return z.addScaledVector(H,-z.dot(H))}),rt=bt.map(({u:at,v:ut})=>({u:at,v:ut,height:0}));B(bt.map(({id:at})=>at),Ct,(at,ut)=>{let z=Math.round(at*Ct),{x:q,y:j}=xt[ut],Z=st.clone().multiplyScalar(q).addScaledVector(vt,1.6*j).normalize(),ot=Rt(-4,5,q);if(z>Lt){let Mt=z-Lt-1,[Ot,It]=Ht[Mt];return{p:zt(ut,Ot).addScaledVector(H,.8*ot-It).addScaledVector(new J(-.35,.1,0),It),flow:Z,part:en.nostril,share:1-.1*Mt,stuff:Xe.leather,cover:0,sky:[.85,.6,.34,.14,.05,.02,.02][Mt]}}let dt=z/(Lt+1),lt=Ut[ut].clone().lerp(zt(ut,1).sub($),dt),ct=O(lt,$,H,st,vt,rt[ut].u,rt[ut].v),pt=E(ct.u,ct.v);rt[ut]=ct;let Tt=(.7+1.3*ot)*ii(-(((dt-.8)/.24)**2));pt.p.copy($).add(lt).addScaledVector(H,Ce(ct.height,.8*ot+.3,Rt(.45,1,dt))+Tt);let At=pt.cover*(1-Rt(.7,.92,dt));return{...pt,cover:At,stuff:At<.5?Xe.leather:Xe.fur,flow:At>.5?pt.flow:Z,part:en.nostril,share:Rt(.2,1,dt)}})}function it(){let U=M,V=r(7),W=[.4,.24,.22],et=[.1,.075,.075],H=[.74,.69,.57],X=g.slice(0,I+1).map(Ct=>({u:Ct,p:o(Ct,l)})),tt=Ct=>{let Ut=Ct?en.jaw:en.skull,rt=[...X,{u:n.mouth,p:X.at(-1).p.clone().add(new J(-6*U,0,-26*U))}].map(({u:at,p:ut})=>Array.from({length:V+1},(z,q)=>{let j=q/V,Z=Rt(n.mouth-2.5,n.mouth,at),ot=Ct?0:.5*Dn(ut.z/U*1.3)*Rt(.3,.7,j);return s({p:new J(ut.x*(1-j),ut.y+(Ct?-5:7)*U*Dn(j*Er/2)+ot*U,ut.z-9*U*j),part:Ut,stuff:Xe.mouth,share:Ct?A(at,l):0,cover:0,sky:.75*(1-.85*Z)*(1-.5*j),dye:Sn(et,W,Rt(.12,.45,j))})}));for(let at=0;at+1<rt.length;at++)for(let ut=0;ut<V;ut++){let[z,q,j,Z]=[rt[at][ut],rt[at+1][ut],rt[at][ut+1],rt[at+1][ut+1]];Ct?f(z,q,j,Z):f(q,z,Z,j)}return rt.at(-1)},[$,st]=[tt(!1),tt(!0)];for(let Ct=0;Ct<V;Ct++)f($[Ct],$[Ct+1],st[Ct],st[Ct+1]);let vt=X[0].p,bt=X.at(-1).p,xt=vt.z-bt.z-8*U,zt=r(8),Lt=r(14),Ht=Array.from({length:Lt+1},(Ct,Ut)=>{let rt=Ut/Lt,at=9.5*U*qh(Ze(0,1-(1-Pr(1,rt/.35))**2))+.05,ut=vt.z-11*U-xt*rt,z=o(n.mouth*Pr(1,.45+.6*rt),l).y-2*U;return Array.from({length:zt+1},(q,j)=>{let Z=Er*j/zt;return s({p:new J(Ze(0,at*Dn(Z)),z+.36*at*ji(Z)-.5*U*ii(-((at*Dn(Z)/(1.5*U))**2)),ut),part:en.jaw,share:1,stuff:Xe.mouth,cover:0,sky:.75*(1-.8*rt),dye:[.47,.3,.29]})})});for(let Ct=0;Ct<Lt;Ct++)for(let Ut=0;Ut<zt;Ut++)f(Ht[Ct][Ut],Ht[Ct][Ut+1],Ht[Ct+1][Ut],Ht[Ct+1][Ut+1]);for(let Ct=0;Ct<4;Ct++){let Ut=.25+.42*Ct,rt=o(Ut,l),at=o(Ut+.2,l).sub(o(Ze(0,Ut-.2),l)).normalize(),ut=(2.5-.35*Ct)*U,z=new J(-at.z,0,at.x).normalize().multiplyScalar(rt.x>0?1:-1);z.z>0&&z.negate();let q=rt.clone().addScaledVector(z,4.5*U),j=[[-.6,-5],[.6,-5],[1,1.5],[.8,3.4-.3*Ct],[-.8,3.4-.3*Ct],[-1,1.5]],[Z,ot]=[0,1.6].map(ct=>j.map(([pt,Tt])=>s({p:q.clone().addScaledVector(at,pt*ut).addScaledVector(z,ct*U*(1-.12*(Tt+5))).add(new J(0,Tt*U,0)),part:en.jaw,share:1,stuff:Xe.mouth,cover:0,sky:.8,dye:Sn(et,H,Rt(-4,-1,Tt))}))),dt=new J().crossVectors(h[Z[1]].p.clone().sub(h[Z[0]].p),h[Z[2]].p.clone().sub(h[Z[0]].p)).dot(z)<0,lt=(ct,pt,Tt)=>dt?u.push(ct,pt,Tt):u.push(ct,Tt,pt);for(let ct=1;ct<5;ct++)lt(Z[0],Z[ct],Z[ct+1]),lt(ot[0],ot[ct+1],ot[ct]);for(let ct=0;ct<6;ct++){let pt=(ct+1)%6;lt(Z[ct],ot[ct],Z[pt]),lt(Z[pt],ot[ct],ot[pt])}}}let ft=[[.09,.075,.07],[.09,.075,.07]],_t=[[.3,.27,.24],[.3,.27,.24]],St=Fd(907),Nt=[];function Wt(U){let{at:V,axis:W}=n.eye,et=_n(V),H=_n(W).normalize();U.forEach((X,tt)=>{let{p:$,part:st,share:vt}=h[X],bt=h[U[(tt+1)%U.length]].p,xt=st===en.upperLid,zt=$.clone().sub(et),Lt=zt.addScaledVector(H,-zt.dot(H)).normalize(),Ht=bt.clone().sub($).normalize(),Ct=Si(Fn(Lt.y)*1.25-.18)*(Lt.z>0?1-.45*Lt.z:1);for(let Ut=0;Ut<(xt?2:1);Ut++){let rt=.5*(St()-.5)-.25*Lt.z;Nt.push({p:$.clone().lerp(bt,St()).addScaledVector(H,.15*Ut),n:Lt.clone().addScaledVector(H,.2).normalize(),flow:H.clone().addScaledVector(Lt,xt?.25:.7).addScaledVector(Ht,rt).normalize(),curl:.3*(St()-.5),lift:xt?.75:.2,joint:st,share:vt,sky:.9,chance:0,length:Ze(1.5,(xt?11:4.5)*Ct*(.8+.35*St())),width:xt?.24:.16,dyes:ft})}})}function nt(){let U=[{u:[1.8,4.2],v:[3.5,4.7],rows:4,each:5,length:30,fall:.35},{u:[1.2,3.8],v:[5.5,7.6],rows:3,each:5,length:24,fall:.9},{u:[7,8],v:[1.6,2],rows:1,each:3,length:23,fall:-.6},{u:[7.2,9.2],v:[4.5,5.1],rows:2,each:3,length:30,fall:.6}];for(let{u:[V,W],v:[et,H],rows:X,each:tt,length:$,fall:st}of U)for(let vt=0;vt<X;vt++)for(let bt=0;bt<tt;bt++){let xt=Ce(V,W,(bt+.25+.5*St())/tt),zt=Ce(et,H,(vt+.25+.5*St())/X),Lt=.03,Ht=E(xt,zt),Ct=o(xt,zt+Lt).sub(o(xt,zt-Lt)).cross(o(xt+Lt,zt).sub(o(xt-Lt,zt))).normalize();Nt.push({p:Ht.p,n:Ct,flow:Ht.flow.clone().addScaledVector(Ct,1.3).add(new J(0,-st,.2)).normalize(),curl:.5*(St()-.5),lift:-.15,joint:Ht.part,share:Ht.share,sky:1,chance:.02+.98*St(),length:$*(.6+.6*St()),width:.135,dyes:St()<.5?ft:_t})}}let gt=G();return K(),Q(),t&&(it(),Wt(gt),nt()),Iy(n,h,u,e,Nt)}function Fd(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Iy(n,t,e,i,r){let o=t.length,c=new Map,a=new Int32Array(o),l=[];t.forEach(({p:x,part:M,stuff:v},S)=>{let _=Math.round(x.x*64)*73856093^Math.round(x.y*64)*19349663^Math.round(x.z*64)*83492791,w=(v===Xe.mouth?3:0)+(M===en.jaw?1:v===Xe.eye?2:0),A=_*6+w,P=c.get(A);P===void 0&&(P=l.length,c.set(A,P),l.push(new J)),a[S]=P});let h=new J,u=new J;for(let x=0;x<e.length;x+=3){let[M,v,S]=[e[x],e[x+1],e[x+2]];h.copy(t[v].p).sub(t[M].p).cross(u.copy(t[S].p).sub(t[M].p));for(let _ of[M,v,S])l[a[_]].add(h)}let d=t.map(({p:x},M)=>{let v=l[a[M]].clone();return Fn(x.x)<1e-4&&(v.x=0),v.lengthSq()>1e-12?v.normalize():v.set(0,0,1)}),s=new ArrayBuffer(2*o*48),f=new DataView(s),p=[kd(n,0),kd(n,1)],m=t.map((x,M)=>p.map((v,S)=>ky(n,x,d[M],v,S))),b=x=>Math.round(Si(x,-1,1)*32767),y=x=>Math.round(Si(x)*255);for(let x of[1,-1])t.forEach(({p:M,flow:v,part:S,stuff:_,share:w,sky:A,cover:P,uv:E},T)=>{let C=(x>0?T:o+T)*48,R=d[T];for(let L of[x*M.x,M.y,M.z])f.setFloat32(C,L/1e3,!0),C+=4;for(let L of[x*R.x,R.y,R.z,A,x*v.x,v.y,v.z,P])f.setInt16(C,b(L),!0),C+=2;for(let L of[S,_,y(w),x>0?0:1])f.setUint8(C++,L);for(let L of E)f.setFloat32(C,L,!0),C+=4;for(let L of m[T]){for(let I of L)f.setUint8(C++,y(I));f.setUint8(C++,255)}});let g=new Uint32Array(2*e.length);g.set(e);for(let x=0;x<e.length;x+=3)g[e.length+x]=e[x]+o,g[e.length+x+1]=e[x+2]+o,g[e.length+x+2]=e[x+1]+o;return{vertices:s,indices:g,hairs:Ny(n,t,d,m,e,i,r)}}function ky(n,t,e,i,r){if(t.dye)return t.dye;if(t.stuff===Xe.leather||t.stuff===Xe.rim)return[.11,.095,.09];if(t.stuff!==Xe.ear)return i(t.p,e);let{earBack:o,earRim:c,earInside:a}=n.coat,[l,h]=t.uv,u=Ze(Rt(.8,1,Fn(h))*Rt(.2,.4,l),Rt(.86,1,l));if(t.cover<1)return Sn(Ls(a[r]),Ls(c[r]),.75*Rt(.35,1,u));let d=Sn(Ls(o[r]),Ls(c[r]),.85*u);return Sn(i(t.p,e),d,Rt(0,.12,l))}function Dy(n,{p:t,stuff:e,cover:i,uv:r,part:o},c){if(e===Xe.ear){let[d,s]=r;if(i<1){let f=Ze(Rt(.45,.9,Fn(s)),1-Rt(.12,.4,d));return{length:Ce(26,9,Ze(Rt(.6,1,Fn(s)),Rt(.7,1,d))),width:.2,lift:.55,dense:Ce(.14,.6,f)}}return{length:Ce(8,5,Rt(0,.3,d)),width:.24,lift:.22,dense:1}}let{plain:a,home:l}=n.from??{plain:n,home:d=>d},h=a.nose.at[2]-l(t).z,u=Ce(2.2,6.5,Rt(12,110,h));return u=Ce(u,9.5,Rt(.4,.95,c.y)*Rt(170,240,h)),u=Ce(u,15,Rt(.1,.8,-c.y)*Rt(130,230,h)),u=Ce(u,13,Rt(255,300,h)),(o===en.upperLid||o===en.lowerLid)&&(u=Pr(u,3.4)),{length:u,width:Ce(.2,.3,Rt(2,9,u)),lift:.24,dense:Rt(.35,.9,i)}}function Fy(n){let t=new ArrayBuffer(n*32),e=new DataView(t),i=c=>Math.round(Si(c,-1,1)*127),r=c=>Math.round(Si(c)*255);function o(c,{p:a,n:l,flow:h,curl:u,lift:d,joint:s,share:f,sky:p,chance:m,length:b,width:y,dyes:[g,x]},M){let v=c*32;for(let S of[M*a.x,a.y,a.z])e.setFloat32(v,S/1e3,!0),v+=4;for(let S of[M*l.x,l.y,l.z,u,M*h.x,h.y,h.z,d])e.setInt8(v++,i(S));for(let S of[s,r(f),r(p),r(m)])e.setUint8(v++,S);for(let S of[...g,qh(b/100),...x,y])e.setUint8(v++,r(S))}return{buffer:t,put:o}}function Ny(n,t,e,i,r,o,c){let a=2*c.length,{buffer:l,put:h}=Fy(a+o);if(c.forEach((x,M)=>{h(2*M,x,1),h(2*M+1,x,-1)}),!o)return l;let u=t.map((x,M)=>x.cover>.3&&(x.stuff===Xe.fur||x.stuff===Xe.ear)?Dy(n,x,e[M]):void 0),d=new Float64Array(r.length/3),s=new J,f=new J,p=0;for(let x=0;x<d.length;x++){let M=[r[3*x],r[3*x+1],r[3*x+2]],v=s.copy(t[M[1]].p).sub(t[M[0]].p).cross(f.copy(t[M[2]].p).sub(t[M[0]].p)).length()/2,S=0;for(let _ of M){let w=u[_];w&&(S+=w.dense/(w.length*w.width)/3)}p+=v*S,d[x]=p}let m=Fd(4117),b=Math.round(o*.618),y=(x,M)=>M?y(M,x%M):x;for(;y(b,o)>1;)b++;let g=0;for(let x=0;x<o;x++){let M=(x+m())/o*p;for(;g<d.length-1&&d[g]<M;)g++;let v=m(),S=m();v+S>1&&(v=1-v,S=1-S);let _=[[r[3*g],1-v-S],[r[3*g+1],v],[r[3*g+2],S]],w=new J,A=new J,P=new J,E=[0,0,0,0,0,0],T=0,C=0,R=0,L=0,I=0,k=0;for(let[O,G]of _){let K=t[O],Q=u[O];w.addScaledVector(K.p,G),A.addScaledVector(e[O],G),P.addScaledVector(K.flow,G),L+=G*K.share,I+=G*K.sky,i[O].flat().forEach((it,ft)=>{E[ft]+=G*it}),Q&&(T+=G*Q.length,C+=G*Q.width,R+=G*Q.lift,k+=G)}let D=m()<.5?1:-1,N=.8+.4*m();T*=N/k,C/=k,R/=k,A.normalize(),P.addScaledVector(A,-P.dot(A)).normalize().addScaledVector(s.copy(A).cross(P),.42*(m()-.5)).normalize();let B=.91+.18*m(),F=E.map(O=>O*B);h(a+x*b%o,{p:w,n:A,flow:P,curl:m()-.5,lift:R*(.7+.6*m()),joint:t[_[0][0]].part,share:L,sky:I,chance:0,length:T,width:C,dyes:[F.slice(0,3),F.slice(3)]},D)}return l}var Nd=[[0,0,.93],[.08,.05,.98],[.3,.24,.97],[.62,.58,.98],[.93,.95,1],[1,1,.98]],By=[18,12,8,6];function Bd(n,t,e){let{at:i,build:{bone:r}}=ei(n),o=By[t],c=Array.from({length:o},(h,u)=>2*Math.PI*u/o),a=t>1?Nd.filter((h,u)=>u!==1&&u!==3):Nd,l=(h,u,d=!1)=>{for(let s of[1,-1]){let f=s>0?u:u.map(m=>m.map(([b,y,g])=>[-b,y,g]).reverse()),p=[s>0?_r[h]:Fh[_r[h]]];_d(e,f,m=>({joints:p,weights:[1],skin:oo.horn,lay:[0,-1,0],shade:d?.3:.55+.45*Math.min(1,m/2)}))}};for(let[h,u,d]of[["hoofL","pasternL",1],["clawL","fetlockL",.94]]){let[s,f,p]=i[h],[m,b,y]=i[u],g=r*d;for(let x of[-1,1]){let M=(A,P,E)=>c.map(T=>{let C=Math.cos(T),R=-Math.sin(T),L=Math.max(0,C),I=.013+.029*P,k=.0225-.003*P,D=R*x>0?.0112:.0082,N=1-(.12+.4*P)*L*L;return[s+g*(.0108*x+D*E*R*N-.0034*x*P*L**2),A,p+g*(-.001+(C>0?I:-k)*Math.abs(C)**.86)]}),v=f-.001*g;l(h,a.map(([A,P,E])=>M(v*(1-A),P,E)));let S=M(0,1,.98),_=[s+.0108*g*x,.0025*g,p+.004*g];if(l(h,[S,S.map(A=>[0,1,2].map(P=>A[P]+.55*(_[P]-A[P]))),S.map(()=>_)],!0),t>2)continue;l(u,[[0,.0062],[.35,.0066],[.7,.0046],[.92,.0022],[1,3e-4]].map(([A,P])=>c.filter((E,T)=>t<1||T%2===0).map(E=>[m+g*(x*(.0105+.004*A)+P*-Math.sin(E)*.85),b+g*(.004-.021*A+.35*P*Math.cos(E)),y+g*(-.0195-.009*A+P*Math.cos(E))])))}}}var ee=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},{max:Is,min:Ud,abs:Xh,hypot:Od}=Math;function zd(n){let{at:t,build:{upper:[e,i,r],trunk:o,switch:c,mane:a}}=ei(n),l=Uh(n),h=_c(n),u=t.thighL,d=[u[0]-.03*e,u[1]-.01*i,u[2]-.13*r],s=t.forearmL,f=t.shankL,p=t.cannonL,m=n.kind==="Red deer",b=n.kind==="Fallow deer",y=o[0][0],[,g,x]=t.tail1,M=t.tail2[1]-.165*c*i;return([v,S,_],[w,A,P])=>{let E=Xh(v),T=v<0?-w:w,{middle:C,half:R,above:L,below:I}=l(Is(y,_)),k=(S-C)/(S>C?L:I),D=E/R,N=Math.atan2(k,D)/(Math.PI/2),B=C+L-S+.45*E,F=ee(1.5,1.15,Od(k,D))*ee(y-.06,y+.02,_),O=ee(x+.015*e,x-.015*e,_)*ee(g+.02,g-.02,S)*ee(.075*e,.05*e,E)*ee(d[1]-.27*i,d[1]-.2*i,S),G=ee(.02*r,-.2*r,_),K=F*ee(.1,-.35,A)*ee(-.4+.14*G,-.62+.14*G,N)*ee(t.armL[2]+.03*r,s[2],_),Q=ee(.15,.75,-T)*ee(.02*e,.05*e,E),it=Q*ee(0,-.12*r,_)*ee(f[1]+.02*i,f[1]+.15*i,S)*ee(u[1]-.05,u[1]-.16*i,S),ft=Q*ee(.05*r,.12*r,_)*ee(p[1]-.02,p[1]+.12*i,S)*ee(s[1]+.1*i,s[1]-.02,S),_t=Od(E/(m?.115*e:.095*e),(S-d[1]+(m?.02:.055)*i)/((m?.15:.13)*i)),St=ee(1.15,.85,_t)*ee(.15,.6,-P),Nt=ee(.85,.98,-P)*ee(u[1]-.3*i,u[1]-.2*i,S)*ee(d[1]+.03,d[1]-.03,S)*ee(.09*e,.05*e,E),Wt=O*Is(ee(-.1,.5,P),ee(.018*e,.028*e,E),b?0:ee(M+.07*i,M+.03*i,S)),nt=b?.9*F*ee(.075,.04,Xh(N+.3+.05*Math.sin(41*_)))*ee(s[2]+.01,s[2]-.06,_)*ee(u[2]+.02*r,u[2]+.1*r,_):0,gt=m||b?Is(nt,.8*K,.55*it,.4*ft,St*(1-O),b?Wt:0):Is(K,it,.8*ft,Nt,Wt),U=F*ee(.86,.98,N),V=F*ee(.3,.98,N),W=ee(t.neck1[1],t.neck2[1],S)*ee(-.2,-.8,P)*ee(0,.1,-h(v,S,_)),et=ee(.5,0,Xh(_t-1.12)/.3)*ee(.1,.5,-P)*(1-O)*ee(.25,.6,E/(.1*e)),H=m&&a>.03?.5*ee(t.neck1[2]-.16*r,t.neck1[2]+.06*r,_)*ee(s[1],s[1]+.15*i,S)*ee(0,-.12,h(v,S,_)):0,X=b?Is(.85*U,.16*V,.9*et,O*(1-Wt)):Is(.62*U,.42*V,.42*W,m?.55*et:0,H,.25*O*(1-Wt)),tt=ee(t.neck1[2]-.1*r,t.neck1[2],_)*ee(.2,-.5,A)*ee(0,-.1,h(v,S,_)),$=ee(.1,.7,-P)*ee(1.9,1,_t);return{longer:1+.9*tt+.8*$*(1-O)+.5*K,white:Ud(1,gt),dark:Ud(1,X)*(1-.8*gt),down:B}}}var wc=[{trunk:.009,leg:[.0045,.011],head:2,hairs:6e4},{trunk:.016,leg:[.007,.02],head:1,hairs:18e3},{trunk:.03,leg:[.0105,.036],head:0,hairs:0},{trunk:.05,leg:[.015,.06],head:0,hairs:0}],w7=wc.length;function Uy(n,t){let{at:e,skull:i,build:{upper:[r,o,c],bone:a}}=ei(n),l=new Cs(Sc(n)),{trunk:h,leg:u}=wc[t],[d,s]=u.map(S=>S*Math.min(1,a)),f=_c(n),p=.3*h,m=e.forearmL[1]-.07*o,b=-.72*c,y=new Fa,g=zd(n),x=(S,_,w)=>{let{white:A,dark:P,down:E,longer:T}=g(S,_);return{thin:P,spare:A,own:E,fur:w*T}};Nh(l,{min:[0,m-.08,b],max:[.34*r,e.head[1]+.3*i,e.head[2]+.7*i],cell:[h,h,h],keep:(S,_,w)=>Math.min(_-m+p,.04*i-f(S,_,w))},y,x);let M=Math.max(e.pasternL[1],e.fetlockL[1])+.03*a,v=.3*d;for(let[S,_,w]of[[M-v,m+p,s],[-1,M+v,d]])Nh(l,{min:[.02*r,Math.max(-.01,S-2*w),b],max:[.2*r,_+.05,.5*c],cell:[d,w,d],keep:(A,P)=>Math.min(P-S,_-P)},y,x);return Bd(n,t,y),y.done()}function Vd({part:n,animal:t,level:e,age:i=0,seed:r=0}){if(n==="body"){let c=Uy(t,e),{hairs:a}=wc[e];return a?{...c,hairs:Cd(c,a)}:c}if(n==="head")return Dd(Id(t),wc[e].head);let o=new Fa;return Pd(t,i,r,e,o),o.done()}function Wn(n,t=n.resortEnabled){return!n.hallBypass&&n.hallBays>0?n.hallCut>=2?"gallery":"landscape":t&&n.resortReplace?"pool":"landscape"}function jt(n){let t={},e={},i={};for(let r of Object.keys(n)){let[o,c,a,l,h,u,d]=n[r];t[r]=o,e[r]=[c,a,l,h,u],i[r]=d}return{controls:e,defaults:t,advice:i}}var L7=jt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function Ac(n){return n.machineIris>0||n.machineHoist>0||n.machinePylons>0||n.machineRobot>0||n.machineHull>0||Math.max(n.machineRibs,n.machinePods,n.machineArms,n.machineBays,n.machineCrew,n.machineLab,n.machineCables,n.machineWeld,n.machineCranes)>=.5}function Cr(n){return n.machineCut>0&&Ac(n)}function za(n){let t=Math.min(5.35,n.machineWidth-1.1);return n.machineWidth-1.2-(t-1.2)*(n.machineReach-.1)/.9}function Gd(n){let t=n.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function Hd(n){let t=n.machineRobot/3.2,e=-.72-Math.max(.56*n.machineWidth,1.28*t+.6),i=n.machineZ+n.machineRobotZ;return{x:e,z:i,reach:t,elbow:[e+.69*t,.48+1.94*t,i+.26*t]}}function Wd(n){return{y:Math.max(.34,n.machineLift-1.72),z:n.machineZ+.19}}var Tc=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},so=(n,t,e)=>n+(t-n)*e;function ks(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)&16777215)/16777216}function nn(n,t,e){let i=Math.floor(n),r=Math.floor(t),o=Tc(0,1,n-i),c=Tc(0,1,t-r);return so(so(ks(i,r,e),ks(i+1,r,e),o),so(ks(i,r+1,e),ks(i+1,r+1,e),o),c)}var qd=(n,t,e)=>t?n.wander*(2*nn(.83*e+3.7*t,1.5+t,n.seed)-1):0,Oy=(n,t)=>1-(1-Math.min(1,Math.max(0,t/n.nose)))**n.curve;function zy({across:n,y:t,size:e},i,r,o){let c=(i-n)/e,a=(r-t)/e,l=c*c+(a>0?4:.6)*a*a+.5*(nn(2.1*i/e+50,2.3*r/e,o)-.5);return l<1?.95*e*Math.min(1,1-l)**.6:0}function ao(n,t,e){let i=t-n.x,{steps:r}=n,o=Math.min(n.top-n.foot,Math.max(0,n.top-e))/n.top,c=n.run*o+4*n.bulge*o*Math.max(0,1-o),a=r[0].middle,l=r[0].half;for(let p=0;p<r.length;p++){let m=r[p],b=m.y+qd(n,p,i)-e;if(b<=0)break;let y=Oy(m,b);c+=m.depth*(p?1+(.4+2*n.wander)*(nn(1.17*i,9.5+p,n.seed)-.5):1)*y;let g=(b-m.nose)/Math.max(.05,m.y-m.nose-(r[p+1]?.y??n.foot));a=so(a,m.middle,y),l=so(l,m.half*so(1,m.flare,Math.min(1,Math.max(0,g))),y),g>0&&g<1&&(c-=m.cut*Math.sin(Math.PI*g**.6))}let h=Math.max(0,Math.abs(i-a)-l);c+=n.notch*(1-Math.exp(-h*h/.2));let u=(e+.5*n.bed*nn(.6*i,21.5,n.seed))/n.bed,d=Math.floor(u),s=so(ks(d,5,n.seed),ks(d+1,5,n.seed),Tc(.72,1,u-d))-.5;c+=n.beds*s*(.3+1.4*nn(.9*i,.7*d,n.seed)),c+=n.lumps*(nn(.71*i+40,.93*e,n.seed)+.4*nn(2.3*i,2.9*e+20,n.seed)-.7);let f=Math.min(1,Math.abs(i)/n.half);return c+=n.bow*(1-f*f),n.boss&&(c+=zy(n.boss,i,e,n.seed)),n.z-r[0].depth+so(c,r[0].depth-n.back,Tc(n.half,n.half+n.fade,Math.abs(i)))}function Va(n,t){return n.steps.map((e,i)=>{let r=e.y+qd(n,i,t-n.x),o=r-e.nose;return{y:r,back:ao(n,t,r),nose:o,brink:ao(n,t,o)}})}var jh=n=>Math.min(1,Math.max(0,n)),_i=n=>{let t=jh(n);return t*t*(3-2*t)},Xd=(n,t,e)=>n+e*(t-n);function jd(n,t){let e=jh(t/n.riverLength),i=_i((e-.71)/.29);return-.72+n.meander*Math.min(1,n.riverLength/12)*(Math.sin(5*e)*_i(e/.3)-.41*i)}function Do(n,t){let e=_i((t/n.riverLength-.71)/.29),i=_i(t/Math.min(4.5,n.riverLength*.51)),r=Xd(3.9*n.lip,n.riverWidth*(1+.052*Math.sin(t*1.45)+.033*Math.sin(t*2.7)),i);return{x:jd(n,t),half:r*(.5-.21*e),y:6.48+(n.riverGrade*t+.11)*_i(t/1.35)}}function Fo(n){return n.fallStrength>0&&(n.waterfallShape==="Horseshoe"||n.waterfallShape==="Victoria")}function Yh(n,t,e,i=Math.min(5,n.riverLength)){let r=n.fallStrength*.01*(1-_i(t/i));return n.waterfallShape==="Victoria"?3.1*e*r:n.waterfallShape!=="Horseshoe"?0:3.7*r*(Math.sin(2.73*e)-1.75*e+17.6*e**5*(1-.7*_i(t/3)))}function Vy(n,t,e,i){let r=n.fallStrength*.01*(1-_i(t/Math.min(5,n.riverLength)));if(n.waterfallShape==="Victoria")return e/(i+3.1*r);if(n.waterfallShape!=="Horseshoe"||!r)return e/i;let o=3.7*r,c=17.6*(1-.7*_i(t/3)),a=Math.max(-.5,Math.min(.5,e/(i+.98*o)));for(let l=0;l<5;l++){let h=c*a**4,u=i*a+o*(Math.sin(2.73*a)+a*(h-1.75))-e;if(Math.abs(u)<1e-10)break;let d=i+o*(2.73*Math.cos(2.73*a)-1.75+5*h);a=Math.max(-.5,Math.min(.5,a-u/d))}return a}function Gy(n,t){return(n.waterfallShape==="Victoria"?.23*Math.sin(12*t)+.17*Math.sin(27*t):3.7*(1-Math.cos(2.73*t)))*n.fallStrength*.01}function Hy(n,t,e,i){if(n+e+i<-1e-8)return-1;let r=Math.max(0,n);for(let o=0;o<6;o++){let c=jh(r/1.45),a=r/t,l=n-r+e*(1-_i(c))+i*(1-_i(a));if(Math.abs(l)<1e-10)break;let h=1+6*e*c*(1-c)/1.45+6*i*a*(1-a)/t;r=Math.max(0,Math.min(t,r+l/h))}return r}function Ga(n,t){let e=-3.26-t,i=Math.abs(n+.72),r=Math.min(1,Math.max(0,(i-2.7)/2.2)+Math.max(0,(e-20)/3)),o=.64*Math.sin(n*.8+t*.74)+.52*Math.cos(t*.64-n*.23),c=Math.sin(n*4.35+t*2.17)*Math.cos(t*3.71-n)*.24;return 6.48+r*(.55+o+c)-Math.max(0,i-10,1.7*(e-22))**1.45}var Ds=(n,t)=>Do(n,t).half+(Fo(n)?Yh(n,t,.5):0),Zh=(n,t)=>Fo(n)?Gy(n,Math.min(.5,Math.max(-.5,Vy(n,0,t- -.72,3.9*n.lip)))):0;function Jh(n,t,e){let i=n.riverEnabled?Math.min(5,n.riverLength):5;if(!Fo(n)||-3.26-e>=i)return e;let r=Zh(n,t),o=Math.max(0,-3.26-e);for(let c=0;c<4;c++){let a=Math.abs(t-jd(n,o))-Ds(n,o);if(o=Hy(-3.26-e,i,0,r*(1-_i((a-1.2)/3.8))),o<0)return e}return-3.26-o}function Yd(n,t,e){let i=Math.max(0,-3.26-e),{x:r,y:o}=Do(n,i),c=Ds(n,i),a=Math.abs(t-r)-c,l=n.riverLength,h=-.72+(a>0?Math.sign(t-r)*(3+a):3*(t-r)/c),u=i+Math.min(1,.07*l)*(.55+.33*Math.sin(2.2*t)+.19*Math.sin(4.1*t)),d=.8+Math.sin(e*2.13+t)*.06+.065*Math.sin(t*1.74-e*.7),s=1.06+.29*Math.sin(1.74*t)+.44*Math.cos(e+.91*t);return o+Xd(d,Math.max(d,s),_i((u-l+1.19)/1.03))+Ga(h,e)-6.48}function pn({dials:n,choices:t,texts:e,...i}){let r=Object.entries(t??{}),o=Object.entries(e??{}),c=Object.fromEntries(r.map(([a,[l]])=>[a,l]));return{...i,controls:n?.controls??{},starts:c,defaults:{...Object.fromEntries(o.map(([a,[l]])=>[a,l])),...n?.defaults,...c},readers:Object.fromEntries(o.map(([a,[,,l]])=>[a,l])),advice:{...n?.advice,...Object.fromEntries([...r.map(([a,[,,,l]])=>[a,l]),...o.map(([a,[,l]])=>[a,l])])},choices:Object.fromEntries(r.map(([a,[,l,h]])=>[a,[l,h]]))}}var Wy=jt({cliffBelly:[62,"Cliff face",-100,100,1,"%","Turn the face from an undercut bowl into a bulging slope. Zero stands it upright."],cliffShore:[-62,"Shoreline",-100,100,1,"%","Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove."],cliffCap:[.8,"Cap overhang",0,1.5,.01,"m","Let the hard gray beds at the top reach out over the softer stone below them."],cliffLedges:[50,"Ledges",0,100,1,"%","Wear the soft beds back so that the hard ones stand out as ledges. Zero leaves the face smooth."],cliffSeeps:[60,"Mineral stripes",0,100,1,"%","Stain the cliff with iron, manganese and algae where water seeps out between the beds."],cliffCaves:[50,"Shore caves",0,100,1,"%","Let the waves cut caves and a notch into the foot of the cliff."],cliffTrees:[60,"Trees on the edge",0,100,1,"%","Grow birch, maple and spruce along the top. Some lean out over the lake."],cliffShallows:[4,"Shallow water",0,14,.1,"m","Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue."]}),Zd=["cliffBelly","cliffShore","cliffCap","cliffLedges","cliffCaves","cliffShallows"],G7=pn({lock:"Landscape",dials:Wy,ground:Zd,words:"sandstone lake shore headland"}),Uo=n=>n.region==="Lake cliff";var Bo=(n,t,e)=>Math.min(e,Math.max(t,n)),Ge=(n,t,e)=>n+(t-n)*e,Se=(n,t,e)=>{let i=Bo((e-n)/(t-n),0,1);return i*i*(3-2*i)},Rr=-.72,No=-3.26,Kh=6.48,Jn=5.62,$h=1.12,Lr=.15,qy=n=>Math.round(n.terrainSeed)%997+11;function Xy(n){let t=Math.max(0,n.cliffBelly/100),e=Math.max(0,-n.cliffBelly/100),i=n.cliffLedges/50;return{x:Rr,top:6.44,z:No+.06,foot:-n.depth-.4,half:400,fade:1,back:0,run:.55+5.4*t-.2*e,bulge:-1.15*t-1.75*e,notch:0,beds:.03+(.085-.04*t)*i,bed:Lr,lumps:.1+.05*t,wander:.06,bow:0,seed:qy(n),steps:[{y:6.44,nose:.14,depth:2.4,curve:5,middle:0,half:400,cut:.2+.5*Math.min(1,n.cliffCap),flare:1},{y:$h,nose:.12,depth:.16+.12*i,curve:3,middle:0,half:400,cut:.95*t,flare:1}]}}function Qh(n){let t=Xy(n),e={...t,beds:0},{seed:i}=t,r=Oo(n)?tu(n):void 0,o=!r&&Fo(n),c=1.95*n.lip+(o?Yh(n,0,.5):0),a=r?r.half-.6:c+.5,l=r&&{...r,half:400,bow:0},h=(U,V)=>ao(l,Rr+U,V)-No+Ge(-.07,.04,Se(r.half-.7,r.half-.05,Math.abs(U)))+r.bow*(1-Math.min(1,Math.abs(U)/r.half)**2),u=(U,V,W=0)=>nn(U,W+100*V,i),d=(U,V)=>nn(U,100*V,i),s=n.cliffShore/100,f=Math.max(0,n.cliffBelly/100),p=n.cliffCaves/100,m=.25,b=110,y=b/m,g=.61*i,x=r?Math.max(0,r.half-2.6):o?Math.max(0,c-1.4):0,M=U=>{let V=Math.sign(U),W=Math.abs(U),et=Math.max(0,W-x),H=s<0?(V<0?1.75:.16)*-s*Se(3.6,9.2,et):.98*V*s*Se(2.6,8.2,et),X=Se(V<0?15:22,V<0?30:40,W),tt=.42*Math.sin(.113*W+.7*V+g)*Se(9,26,W)+.2*Math.sin(.31*W+2*g)*Se(6,14,W);return H*(1-(s<0&&V<0?.66:.86)*X)+tt-1.25*V*Se(82,102,W)},v=U=>U.map(V=>({...V,z:V.z+Zh(n,V.x)*(1-Se(c+.8,c+8,Math.abs(V.x-Rr)))})),S=U=>{let V=[{x:Rr,z:0,nx:0,nz:1}],W=Rr,et=0;for(let H=1;H<=y;H++){let X=M(U*(H-.5)*m);W+=U*Math.cos(X)*m,et+=U*Math.sin(X)*m;let tt=M(U*H*m);V.push({x:W,z:et,nx:-Math.sin(tt),nz:Math.cos(tt)})}return o?v(V):V},_=S(-1),w=S(1),A=(U,V)=>V.some(({x:W,z:et})=>et>-1||et<-n.riverLength-2?!1:U*(W-Do(n,-et).x)<Ds(n,-et)+3.4);for(;n.riverEnabled&&x<14&&(A(-1,_)||A(1,w));)x++,_=S(-1),w=S(1);function P(U){let V=U<0?_:w,W=Math.min(y-1e-6,Math.abs(U)/m),et=Math.floor(W),H=W-et,X=V[et],tt=V[et+1],$=Ge(X.nx,tt.nx,H),st=Ge(X.nz,tt.nz,H),vt=Math.hypot($,st);return{x:Ge(X.x,tt.x,H),z:Ge(X.z,tt.z,H)+No,nx:$/vt,nz:st/vt}}let E=Array.from({length:34},(U,V)=>{let W=V%2?1:-1,et=d(V,33)<.4,H=(.4+.9*d(V,2)**2)*(et?1.8:1),X=(.45+.75*d(V,3))*(et?.45:1),tt=W*(4.1+2.9*Math.floor(V/2)+2.2*d(V,1));return[0,1,2].map($=>({at:tt+$*($%2?1:-1)*H*(.45+.5*d(3*V+$,34)),wide:H*($?.45+.6*d(3*V+$,35):1),high:X*($?.35+.75*d(3*V+$,36):1),deep:(.9+1.2*d(V,4))*($?.5+.5*d(3*V+$,37):1),lean:1.5*(d(3*V+$,42)-.5)}))}).flat(),T=U=>Math.floor(U*.43+.8*d(Math.floor(U/5),4));function C(U,V){let W=.55+.95*d(V,5),et=$=>$/W+2.7*u($*.21,6)+5*d(V,3),H=et(U),X=Math.abs(H-Math.round(H))*W,tt=X<.08?Math.abs(et(U+.02)-et(U-.02))*W/.04:1;return{crack:X/Math.min(1,Math.max(.01,tt)),id:Math.floor(H)+131*V}}let R=U=>.42*d(C(U,90).id,15)**2+.16*u(U*2.3,16),L=U=>1-Se(c+.1,c+.55,Math.abs(U)),I=U=>Se(a,a+2.8,Math.abs(U)),k=U=>1.95*n.lip+(c-1.95*n.lip)*(1-Se(0,5,U));function D(U,V){let W=o?Jh(n,U,V):V,et=Math.max(0,No-W),H=Math.abs(U-Rr),X=.5*Math.sin(.21*U+.13*W+g)+.32*Math.sin(.47*U-.3*W+1.3)+.09*Math.sin(1.9*U+1.1*W),tt=7.5+.034*Bo(U,-10,26)+.34*X+.05*Math.min(et,14);if(!n.riverEnabled){let Ht=k(et)+.12+.2*Math.sin(et);return Ge(tt,6.44+.3*Se(1.9,3.4,et),(1-Se(Ht,Ht+.45,H))*(1-Se(4,7,et)))}let $=Se(.12,.6,et),{x:st,y:vt}=Do(n,et),bt=Math.abs(U-st)-Ds(n,et),xt=Ge(Yd(n,U,W)-.05,tt,Math.max(Se(3.8,9,bt),Se(18,21.5,et))),zt=Ge(.12+.2*Math.sin(et),.9,$),Lt=(1-Se(zt,zt+Ge(.45,.8,$),bt))*(1-Se(n.riverLength,n.riverLength+2,et));return Ge(Ge(tt,xt,$),Ge(6.44,Math.min(Kh-1.05,vt-n.riverDepth-.3),$),Lt)}function N(U,V){let W=Math.max(0,No-(o?Jh(n,U,V):V));return n.riverEnabled?Math.abs(U-Do(n,W).x)-Ds(n,W):Math.abs(U-Rr)-k(W)}let B=n.riverEnabled?Math.min(Kh-1.05,Do(n,0).y-n.riverDepth-.3):1/0,F=NaN,O=[];function G(U,V,W){let{x:et,z:H,nx:X,nz:tt}=P(U);U!==F&&(O=[]),F=U;let $=W;for(let st=.16,vt=0;-st>$-.1;st+=.08,vt++){let bt=st+.4,xt=O[vt]??D(et-X*bt,H-tt*bt),zt=xt-.12-V;O[vt]=xt,$=Math.max($,.1-st-2.5*Math.max(0,zt))}return $}let K=(U,V)=>Se(.36,.5,nn(.13*V,6000.5+3.7*U,i));function Q(U,V){let W=V/Lr+.5*nn(.6*U,21.5,i),et=Math.floor(W),H=Se(.72,1,W-et),X=st=>{let vt=d(st,61);return 1.5*(d(st,60)-.5)+(vt>.8?2*Se(.4,.75,nn(.16*U,6200.5+2.9*st,i)):0)},tt=st=>Ge(X(st),Ge(X(st-1),Ge(X(st-2),X(st-3),K(st-2,U)),K(st-1,U)),K(st,U)),$=H>0?Ge(tt(et),tt(et+1),H):tt(et);return t.beds*$*Ge(1,.35,Se(Jn-1.3,Jn-.5,V))*(.2+1.5*nn(.9*U,.7*et+6400,i))}let it=ft();function ft(){let U=[],W=[];for(let H=Math.ceil(Jn/Lr);H<8.4/Lr;H++){let X=T(H),tt=W.at(-1);tt?.course===X?tt.high=H:W.push({course:X,low:H,high:H})}let et=(H,X)=>.34*d(C(X,H).id,7)+.13*d(H,9);for(let H=1;H<W.length-1;H++){let{course:X,low:tt,high:$}=W[H],st=W[H-1].course,vt=W[H+1].course;if($-tt>2)continue;let bt=C(-45,X).id;for(let xt=-45;xt<45;xt+=.05){let zt=C(xt,X).id;if(zt===bt)continue;bt=zt;let Lt=[et(X,xt-.1),et(X,xt+.1),et(st,xt),et(vt,xt)],Ht=1-Se(.08,.18,Math.max(...Lt)-Math.min(...Lt));Ht>0&&U.push({at:xt,low:tt,high:$,depth:1-.85*Ht})}}return U}function _t(U,V){for(let W of it)if(V>=W.low&&V<=W.high&&Math.abs(U-W.at)<.3)return W.depth;return 1}function St(U,V){let W=L(U),et=I(U),H=ao(et<1?t:e,Rr+U,V)-No;if(et>0&&(H=et<1?Ge(H,ao(e,Rr+U,V)-No+Q(U,V),et):H+Q(U,V)),V>Jn-.25&&W<1){let X=V/Lr+.5*nn(.6*U,21.5,i),tt=Math.floor(X),$=Se(.72,1,X-tt),st=xt=>{let zt=T(xt),{crack:Lt,id:Ht}=C(U,zt);return .34*(d(Ht,7)-.55)-.13*(Lt<.08?(1-Se(0,.08,Lt))*_t(U,xt):0)+.13*(d(zt,9)-.5)+.07*(d(xt,10)-.5)*(.3+1.4*u(U*1.4+7*xt,10))},bt=n.cliffCap*(.5+.8*u(U*.33,8))+Ge(st(tt),st(tt+1),$)-.25*Se(6.9,7.7,V)**2;H=Ge(H,r?Math.max(bt,h(U,V)+.2+.5*bt):bt,Se(Jn-.16,Jn+.02,V)*(1-W))}if(et>0&&V<2.1&&f>0){let X=V/.31+.8*nn(.35*U,41.5,i),tt=Math.floor(X),$=Se(.66,1,X-tt),st=Ge(d(tt,17),d(tt+1,17),$)*(.35+u(U*.8+5*tt,18));H+=et*.42*(n.cliffLedges/50)*f*Se(2.1,1.1,V)*(st-.3)}if(et>0&&V<Jn){let X=Bo((Jn-V)/Jn,0,1),tt=u(U*.13,11)-.45;H+=et*X*(3*f*tt+.8*(u(U*.42,12)-.5)+.3*(u(U*1.6,13,.3*V)-.5)),H+=et*X**1.4*2*f*Math.max(0,-s)*Math.exp(-(((U+4.6)/3.2)**2))}if(r){let X=Se(a,a+6.5,Math.abs(U));X<1&&(H=Ge(h(U,V),H,Ge(X,1,Se(Jn-.16,Jn+.02,V)*(1-W))))}else if(et<1&&V<6.2){let X=1.42*n.reach*Math.sqrt(1-Math.max(0,V)/Kh)-.42,tt=Math.max(0,H-X+.12);H-=(1-et)*(tt*tt)/(tt+.24)}return H<0&&V<6.2&&V>B-.9?G(U,V,H):H}function Nt(U,V){let W=St(U,V),et=I(U);if(et<=0||V>=1.7)return W;let H=(.1+.6*p*u(U*.38,14))*Math.exp(-(((Math.max(V,-.1)-.05)/.27)**2)),X=0;if(p>0){let tt=.62*(u(U*1.9,38,.8*V)-.5)+.34*(u(U*4.3,39,2.6*V)-.5)+.16*(u(U*9.7,40,6.5*V)-.5);for(let $ of E){let st=(U-$.at+.3*tt+$.lean*Math.max(0,V))/($.wide*(.55+.75*p));if(Math.abs(st)>=1.4)continue;let vt=$.high*(.5+.8*p),bt=V>0?V/vt:0,xt=st*st+bt*bt+.9*tt;xt<1&&(X=Math.max(X,$.deep*p*Se(0,Math.max(.3,.27/vt),1-xt)*(.8+.4*u(U*2.7,41,2*V))))}}return W-=et*(H+X),W}let Wt=(U,V)=>Lr*(V-.5*nn(.6*U,21.5,i)),nt=U=>r?Se(r.half-.6,r.half+2.5,Math.abs(U)):1,gt=p>0?E.flatMap(U=>[-1,1].map(V=>{let W=U.wide*(.55+.75*p);return{at:U.at+V*W,wide:.45*W+.2}})):[];return{seed:i,front:t,spot:P,notch:L,top:D,bankEdge:N,broken:R,mouths:gt,face:St,out:Nt,veers:nt,bedLine:Wt,chance:d,noise:u,reach:b-1}}function Jd({face:n,veers:t}){let c=Math.round(160)+1,a=new Float32Array(c*15),l=(h,u)=>{let d=Bo((u+60)/.75,0,c-1.001),s=Math.floor(d),f=d-s,p=h*c+s;return Ge(a[p],a[p+1],f)};for(let h=1;h<15;h++){let u=Jn-(h-.5)*.4;for(let d=0;d<c;d++){let s=d*.75-60,f=(n(s+.6,u)-n(s-.6,u))/1.2,p=(n(s,u-.45)-n(s,u+.3))/.75,m=s+.4*Bo(f*Math.max(0,p)/(1+f*f),-.9,.9);a[h*c+d]=Bo(l(h-1,m)+m-s,-2.9,2.9)}}return(h,u)=>{let d=Bo((Jn-u)/.4,0,13.999),s=Math.floor(d);return t(h)*Ge(l(s,h),l(s+1,h),d-s)}}var Yy=jt({stainTannin:[0,"Tannin",0,1,.01,"\xD7","Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it."],stainSilt:[0,"Silt",0,1,.01,"\xD7","Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water."],stainClay:[.5,"Clay color",0,1,.01,"","Go from gray through yellow to red clay. Needs Silt."],stainStreaks:[.5,"Clear streaks",0,1,.01,"\xD7","Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt."]}),Z7=pn({lock:"Falls & river",dials:Yy});var $d=jt({slideRun:[0,"Rock slope",0,8,.05,"m","Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall."],slideSteps:[3,"Steps",1,7,1,"","Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope."],slideLedge:[.55,"Ledge depth",0,1,.01,"\xD7","Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more."],slideRound:[.5,"Rounded edges",0,1,.01,"\xD7","Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear."],slideBulge:[0,"Bulge",-1.5,2,.01,"m","Swell the middle of the rock outward, or hollow it into a bowl."],slideCut:[0,"Undercut",0,1,.01,"m","Hollow the rock below each edge. The water falls free in front of it."],slideGather:[.3,"Gather or spread",-1,1,.01,"\xD7","Draw the water into a narrow chute on its way down, or let it spread into a fan."],slideBeds:[.15,"Thin beds",0,1,.01,"\xD7","Roughen smooth stone with thin layers. The water turns white where it trips over them."]}),Zy=Object.keys($d.defaults),oT=pn({lock:"Falls & river",dials:$d,ground:Zy});function Jy(n){return n.space!=="Gorge"||n.pattern!=="None"?"This world has no gorge, so the falls have no rock to run down.":n.region==="Power station"?"The power station takes the place of the falls here.":n.riverEnabled?"Upstream river is on, and its falls don\u2019t run down rock yet.":n.hardFloor?"Hard floor is on, and falls onto it don\u2019t run down rock yet.":["Horseshoe","Victoria","Multnomah","Latourell"].includes(n.waterfallShape)?`${n.waterfallShape} falls take a path of their own that doesn\u2019t run down rock yet.`:""}var Oo=n=>n.slideRun>0&&!Jy(n);var Qd=(n,t,e,i,r,o)=>{let c=Math.abs(n+.72);return t<1.4&&t+r>.4&&c>2.4&&c-i<3.9&&e+o>-2.4&&e-o<2.6};var Wa=6.43,Kd=(n,t,e)=>n+(t-n)*e;function tu(n){let t=Math.round(n.terrainSeed)+11,e=Math.round(n.slideSteps),i=(_,w)=>nn(5.5*_+.5,3.5*w+.5,t),r=(_,w,A)=>{let P=Array.from({length:e},(T,C)=>(w+i(C,_))**A),E=P.reduce((T,C)=>T+C,0);return P.map(T=>T/E)},o=r(1,.3,2.2),c=r(2,.4,1.4),a=e>1?n.slideRun*n.slideLedge:0,l=1.95*n.lip,h=n.slideGather,u=1-c[0],d=Wa,s=0,f=.6*Math.min(1,Math.max(0,l-1)),p=o.map((_,w)=>{let A=_*Wa,P=d,E=e>1?w/(e-1):0;d-=A,w&&(s+=(.35+.3*Math.max(0,h))*Math.min(1,1.2/l)*(2*i(w,3)-1)),w===e-1&&(s=.19);let T=h>0?Kd(1,1-.78*h,E**1.3):Kd(1,1-1.5*h,E),C=(h<0&&e===1?l:l*T*(w?.68+.62*i(w,4):1))+.06;return{y:P,middle:s,half:C,nose:Math.min(.72*A,.07+n.slideRound*(w?.5:.32)),depth:w?a*c[w]/u:2.55+f,curve:w?4:5,cut:n.slideCut*(w?.75:1),flare:e>1?1:h<0?1-h*(.5+1.8/Math.max(.3,n.lip)):1-.7*h}}),m=Math.max(...p.map(_=>Math.abs(_.middle)+_.half*Math.max(1,_.flare))),b={x:-.72,top:Wa,z:f-3.24,foot:-n.depth,half:Math.max(2.6,m+.9),fade:1.7,back:1.7,run:n.slideRun-a,bulge:n.slideBulge,notch:.16+.5*Math.max(0,h),beds:.02+.22*n.slideBeds,bed:.17+.16*i(0,5),lumps:.1+.08*n.slideBeds,wander:e>1?Math.min(.42,.45*Math.min(...p.map((_,w)=>o[w]*Wa-_.nose))):0,bow:.22,seed:t,steps:p},y=e>2?Ky(b):b,g=p.map((_,w)=>({v:_,i:w,height:o[w]*Wa})).filter(({v:_,height:w},A)=>A&&w>1&&_.half>.8).sort((_,w)=>w.height-_.height)[0];if(!g)return y;let{v:x,i:M}=g,v=Math.min(.38,.14+.1*x.half),S=x.middle+(i(0,6)>.5?1:-1)*(.2+.4*i(1,6))*x.half;return{...y,boss:{across:S,y:Va(y,y.x+S)[M].nose-.3*v,size:v}}}function Ky(n){let t=.7*Math.max(...n.steps.map(i=>i.half));return Array.from({length:8},(i,r)=>{let o={...n,seed:n.seed+r},c=Va(o,n.x-t),l=Va(o,n.x+t).map((h,u)=>h.y-c[u].y);return{front:o,least:Math.min(...l.slice(1).map((h,u)=>Math.abs(h-l[u])))}}).reduce((i,r)=>r.least>i.least?r:i).front}var $y=jt({boilAway:[0,"Boils away",0,1,.01,"\xD7","Let the falling water boil in mid-air. It froths, tears into threads and turns to a bank of fog. At 1 none of it lands."],boilLevel:[.5,"Boiled off by",.2,.95,.01,"","Set how far down the last of the water turns to fog, from 0 at the lip to 1 at the pool. Needs Boils away."],boilBank:[1,"Fog bank size",.3,2,.01,"\xD7","Set how far the fog billows out around the falls. Needs Boils away."]}),hT=pn({lock:"Falls & river",dials:$y,words:"alien evaporate vaporize flash steam sublimate mid-air"});var eu=jt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),Qy={...eu.defaults,worksEnabled:!1,worksDivider:!0},dT=["worksEnabled","worksDivider",...Object.keys(eu.controls)],Pc=2.2;var qa=1.4,Ns=24;function Xa(n){return n.worksEnabled&&n.fallDirection>0}function Fs(n,t,e){return{name:n,description:t,patch:{...eu.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var pT=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...Qy,worksEnabled:!0}},Fs("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),Fs("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),Fs("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),Fs("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),Fs("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),Fs("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var tx=.08,mT=1+tx,gT=1.5*Math.sqrt(3);var MT=jt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var tp=new WeakMap;function nu(n,t){if(n.worksEnabled){let e=tp.get(n);e&&tp.set(t,e)}}var rx={time:1e9,gate:Pc,head:Pc,level:qa,supply:Ns,sluice:Ns,spill:Ns,arrival:Ns,outlet:500,bypass:1e6,overflow:1e6,storage:Pc*650,basin:qa*950,initial:1e9,supplied:1e12,drained:1e12},NT=Object.keys(rx);var ox=jt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),Bs={...ox.defaults,floodEnabled:!1},GT={"Still pool":Bs,"Spring thaw":{...Bs,floodEnabled:!0},"Flash flood":{...Bs,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...Bs,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...Bs,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...Bs,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};function iu(n){return Xa(n)&&!n.hardFloor?qa:n.floodEnabled&&!n.hardFloor?n.floodBase+(1.4-n.floodBase)*(n.floodPulse/100):0}var sx=36;var HT=2*sx;function ep(n){let t=new Map,e=new J;for(let{start:i,base:r,count:o}of n.meshes){let c=new er;for(let a=r;a<r+o;a++)c.expandByPoint(e.fromArray(n.vertices,a*8));t.set(i,c)}return t}var JT=jt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[2,"Gallery landscape",0,2,1,"","2 replaces the landscape, 1 clears just the room and 0 shares the banks. The gallery also sets the surroundings for a pool inside it."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function Ec(n){return!n.hallBypass&&n.hallBays>0&&n.hallCut>0}var eP=jt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),ax={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},ru=Object.keys(ax);function np(n){return ru[n]==="cornice"?2:1}var Us=6+2/256,Os=6+3/256;function ip(n,t,e,i){let r=ru.indexOf(t),o=r<<21,c=np(r);function a(h,u,d,s){let f=Math.round(1023*(.5+c*(u/e-.5))),p=Math.round(1023*(.5+c*(d/i-.5)));return[h,o|+s<<20|p<<10|f]}function l(h,u,d){let s=[h[1],u[1],d[1]];h[2]&&u[2]&&d[2]?n(h[0],u[0],d[0],Os,s,h[2],u[2],d[2]):n(h[0],u[0],d[0],Os,s)}return{draw:l,vertex:a}}var cx={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function zo(n,t,e){let{image:i,bounds:r,size:o,outline:c}=cx[t],{vertex:a,draw:l}=ip(n,t,...i),[h,u,d,s]=r,[f,p,m]=o,b=(h+d)/2,y=(u+s)/2,g=a(e(0,0,m),b,y,!0);if(t==="ship"){let v=c.map(([E,T],C)=>{let R=f*(E-b)/(d-h),L=p*(y-T)/(s-u),I=1/Math.max(Math.abs(R)/.74,Math.abs(L)/.56),k=Math.sin(4.78*C);return[e(R,L,.003),e(R*1.015,L*1.015,.004),e(R*1.027,L*1.027,.016+k*.002),e(R*1.043,L*1.043,.024),e(R*1.102,L*1.102,.021+k*.002),e(R*I*.9,L*I*.9,.003),e(R*I,L*I,-.003)]}),S=e(0,0,0)[2]-e(0,1,0)[2],_=1/Math.hypot(1,S),w=[0,S*_,_],A=[.39,.48,.81,.92,.94,.96,.96],P=v.at(-1);for(let E of v){for(let T=1;T<E.length;T++){let C=P?.[T-1],R=E[T-1],L=E[T],I=P?.[T],k=A[T-1],D=A[T];if(!C||!R||!L||!I||!k||!D)continue;let N=T>=4?w:void 0;n(C,R,L,Us,[k,k,D],N),n(C,L,I,Us,[k,D,D],N)}P=E}}let x=c.map(([v,S],_)=>{let w=f*(v-b)/(d-h),A=p*(y-S)/(s-u),P=Math.sin(7.51*_+.42),E=.971+.012*P;return[a(e(w*E,A*E,m),b+E*(v-b),y+E*(S-y),!0),a(e(w,A,m-Math.min(m*.63,.016-P*.006)),v,S,!1),a(e(1.013*w,1.013*A,-.007),v,S,!1)]}),M=x.at(-1);for(let v of x)M&&(l(g,v[0],M[0]),l(M[0],v[0],v[1]),l(M[0],v[1],M[1]),l(M[1],v[1],v[2]),l(M[1],v[2],M[2])),M=v}function rp(n,t,e){let{vertex:i,draw:r}=ip(n,"column",397,624),o=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],c=e?8:14,a=[];for(let[l,[h,u,d,s]]of o.entries()){let f=1.734*(.5-(h-37)/551),p=l===0||l===o.length-1,m=i(t(0,f,0),(u+d)/2,h,!1),b=[];for(let y=0;y<=c;y++){let g=(y/c-.5)*Math.PI,x=Math.sin(g),M=u+(d-u)*(x+1)*.5,v=t(s*x,f,s*Math.cos(g)),S=i(v,M,h,!p&&y>0&&y<c),_=v[0]-m[0][0],w=v[2]-m[0][2],A=1/Math.hypot(_,w);S[2]=[_*A,0,w*A];let P=b[y-1],E=a[y],T=a[y-1];P&&E&&T&&(r(T,P,S),r(T,S,E)),P&&p&&(l===0?r(m,[P[0],P[1]],[S[0],S[1]]):r(m,[S[0],S[1]],[P[0],P[1]])),b.push(S)}a=b}}var sp=jt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],stormClouds:[80,"Storm clouds",0,100,1,"%","Let cloud banks soften the sunlight as precipitation builds. Lower this for a sunshower or set it to zero to keep the original sky and light."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),lx=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],fP=["weatherCycle",...lx,"stormClouds","snowCover"],hx={weatherCycle:!1,...sp.defaults},dP={...sp.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};var op=new WeakMap;function ou(n,t){let e=op.get(n);e&&op.set(t,e)}function rr(n,t,e,i,r,o,c,a,l,h,u,d={}){return{...hx,weatherCycle:!0,weather:n,rain:t,wind:e,slant:i,mist:r,haze:o,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:c,stormHold:a,stormClear:l,stormBreak:h,stormPhase:u,...d}}var pP={"Passing shower":rr("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),Sunshower:rr("Rain",51,-.5,.7,42,.68,10,12,14,24,18,{flakes:.9,stormClouds:12,gust:.31,mistDrift:.56}),"Squall line":rr("Sideways rain",96,-3.4,-11.8,105,1.55,14,24,31,51,14,{flakes:1.25,stormClouds:100,fallSpeed:1.3,gust:1.18,gustPeriod:5.5,mistDrift:1.8}),"Lake effect":rr("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":rr("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":rr("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:rr("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":rr("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":rr("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":rr("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var ux=["Carpet","Cushion","Feather","Peat","Curtain","Star","Wild mix"],fx=["Stain","Map","Rosettes","Beards","Red cups","Sunburst","Wild mix"],ap=["Natural","Tideline","Spray zone","Ledges","Walls"],dx=jt({mossDepth:[1,"Moss depth",0,3,.01,"\xD7","Let the moss swell further out from the stone. Zero leaves a thin film."],mossShoots:[1,"Shoot size",.5,2.5,.01,"\xD7","Grow finer or coarser shoots, stars and fronds."],mossHang:[.35,"Hanging length",0,1.5,.01,"m","Let moss and beard lichen hang below ledges and roots. Zero grows none."],mossHabitat:[.7,"Natural spots only",0,1,.01,"","Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls."],mossStalks:[.25,"Spore stalks",0,1,.01,"","Raise thin stalks with a capsule at the tip above the moss."],mossBlush:[.5,"Red tips",0,1,.01,"","Turn the heads of peat moss and young spore stalks from green to wine red."],mossGlow:[1,"Backlight",0,3,.01,"\xD7","Let a low sun shine through the tips of the moss."],mossDrops:[.3,"Water drops",0,1,.01,"","Bead water on the tips and let drops fall from hanging moss."],mossDry:[0,"Dryness",0,1,.01,"","Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays."],mossSpread:[100,"Spread",0,100,1,"%","Set how far moss and lichen have come, from the first dots through islands to full cover."],mossSpeed:[0,"Growth speed",-10,10,.1,"%/s","Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it."],lichenCurl:[1,"Lichen relief",0,3,.01,"\xD7","Raise the crusts and curled edges of lichen from the stone."]}),cp=pn({lock:"Plants",dials:dx,choices:{mossKind:["Carpet","Kind of moss",ux,"Choose the moss that grows here."],lichenKind:["Stain","Kind of lichen",fx,"Choose the lichen that grows here. Raise Lichen cover to see it."]},words:"moss lichen peat feather cushion old man beard crust green damp stone growth"}),px=pn({lock:"Plants",choices:{mossPlacement:["Natural","Moss and lichen placement",ap,"Natural uses the whole scene. Tideline follows the pool, Spray zone hugs the falls, Ledges keeps to shelves and Walls to steep faces."]},words:"moss lichen tideline spray zone ledges walls"}),yP=cp.defaults,xP={...cp.starts,...px.starts};var TP=jt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss cover",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss fuzz",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen cover",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Prefer damp spots",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Growth on buildings",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Li=n=>[50,`Macro ${n}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],mx=jt({macro1:Li(1),macro2:Li(2),macro3:Li(3),macro4:Li(4),macro5:Li(5),macro6:Li(6),macro7:Li(7),macro8:Li(8),macro9:Li(9),macro10:Li(10),macro11:Li(11),macro12:Li(12)});var gx=Object.keys(mx.controls);function Cc(n,t,e=31){return n.macroMap.some(({targets:i},r)=>{let o=n.routes[gx[r]];return o&&(o&e)!==0&&i.some(({key:c})=>t(c))})}var lp=128,su=48;function Lc(n){return n.branchCover>0||!!n.routes.branchCover||Cc(n,t=>t==="branchCover")}var Rc=n=>Math.max(0,Math.min(1,n));function Ic(n,t,e){let i=Rc(1-t/3.1)*Rc(1.8-Math.abs(n)/7.5),r=Rc(1-((n+.72)**2+(e+2.64)**2)/61)*Rc((8-t)/2);return Math.max(i,r)}var yx=new J(0,1,0),au=-1,hp=-2,Vo=10,kc=12,ja=12,cu=1.35,up=2.2,lu=[[-1,-1],[1,-1],[1,1],[-1,1]],Ya=class{constructor(t,e,i){this.vertices=t;this.side=e;this.scale=i;this.width=2*Vo*i,this.near=e?-cu:up,this.depth=new Float32Array(this.width*kc*i).fill(-ja),this.faces=new Int32Array(this.depth.length).fill(au)}vertices;side;scale;width;depth;near;faces;add(t,e){let i=this.vertices,r=this.side?2:0,o=(i[t+r]+Vo)*this.scale,c=(i[t+r+8]+Vo)*this.scale,a=(i[t+r+16]+Vo)*this.scale,l=Math.max(0,Math.ceil(Math.min(o,c,a))),h=Math.min(this.width-1,Math.max(o,c,a));if(l>h)return;let u=i[t+1]*this.scale,d=i[t+9]*this.scale,s=i[t+17]*this.scale,f=Math.max(1,Math.ceil(Math.min(u,d,s))),p=Math.min(kc*this.scale-1,Math.max(u,d,s));if(f>p)return;let m=this.side?-this.side:1,b=i[t+2-r]*m,y=i[t+10-r]*m,g=i[t+18-r]*m,x=(c-o)*(s-u)-(a-o)*(d-u);if(!(Math.abs(x)<1e-7))for(let M=f;M<=p;M++)for(let v=l;v<=h;v++){let S=((v-o)*(s-u)-(a-o)*(M-u))/x,_=((c-o)*(M-u)-(v-o)*(d-u))/x;if(S<0||_<0||S+_>1)continue;let w=b+S*(y-b)+_*(g-b),A=M*this.width+v;w>this.near||w<=this.depth[A]||(this.depth[A]=w,this.faces[A]=e?hp:t)}}point(t,e){let i=t%this.width/this.scale-Vo,r=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],r,i):e.set(i,r,this.depth[t])}sample(t,e){let i=Math.floor((t+Vo)*this.scale),r=Math.floor(e*this.scale);if(i<0||r<1||i+1>=this.width||r+1>=kc*this.scale)return;let o=this.vertices,c=this.side?2:0,a=-ja,l=au;for(let f=0;f<4;f++){let p=this.faces[(r+(f>>1))*this.width+i+(f&1)];if(p===hp)return;if(p===au||p===l)continue;let m=o[p+c],b=o[p+1],y=o[p+c+8]-m,g=o[p+9]-b,x=o[p+c+16]-m,M=o[p+17]-b,v=y*M-x*g,S=((t-m)*M-x*(e-b))/v,_=(y*(e-b)-(t-m)*g)/v;if(S<-1e-6||_<-1e-6||S+_>1.000001)continue;let w=o[p+2-c],A=w+S*(o[p+10-c]-w)+_*(o[p+18-c]-w),P=this.side?-this.side*A:A;P>a&&P<=this.near&&(a=P,l=p)}if(l<0)return;let h=this.side?new J(-this.side*a,e,t):new J(t,e,a),u=new J().fromArray(o,l),d=new J().fromArray(o,l+8).sub(u).cross(new J().fromArray(o,l+16).sub(u)).normalize(),s=this.side?-this.side*d.x:d.z;if(!(Math.abs(s)<.26))return s<0&&d.negate(),{p:h,n:d,face:l,lift:0,prop:o[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}around({p:t,n:e,prop:i},r){let o=[];for(let[c,a]of lu){let l=this.sample(this.horizontal(t)+c*r,t.y+a*r);if(!l||l.prop!==i||Math.abs(l.p.clone().sub(t).dot(e))>.45*r)return;o.push(l.p.addScaledVector(l.n,.004))}return o}step(t,e,i){let r=this.horizontal(t.p),o=i*this.horizontal(e),c=i*e.y,a=this.sample(r+o,t.p.y+c);if(!a||a.prop!==t.prop||a.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(a.p);if(l<.45*i**2||l>2.25*i**2)return;let h=this.sample(r+.5*o,t.p.y+.5*c);if(!h||h.prop!==t.prop)return;let u=h.p.sub(t.p.clone().lerp(a.p,.5));if(!(u.lengthSq()>.026**2))return a.lift=1.1*Math.max(0,u.dot(h.n)),a}};function xx(n,t,e,i,r){let o=e?-1:1,c=.118+.053*r(),a=(i?10:16)*c,l=.7*(r()-.5),h=.26+.23*r(),u=[];for(let y=0;y<(i?30:64);y++){let g=y===0?2*c:r()*a,x=l*g+(.24+h*g)*(r()*2-1),M=n.sample(n.horizontal(t.p)+x,t.p.y+o*g);if(!M||M.prop!==t.prop)continue;let{p:v}=M,S=.35+1.4*Ic(v.x,v.y,v.z);u.push({p:v,weight:S,nearest:-1,d2:(c*5.6)**2})}let d=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],s=[],f=new J,p=i?16:32,m=0;for(let y=0;y<(i?11:19)&&d.length<p;y++){let g=d.length;for(let x of u){if(!x.d2)continue;for(let v=m;v<g;v++){let S=x.p.distanceToSquared(d[v].p);S<x.d2&&(x.nearest=v,x.d2=S)}if(x.d2<=(1.29*c)**2){x.d2=0;continue}let M=x.nearest;M<0||d[M].children.length===2||(s[M]??=new J,s[M].addScaledVector(f.subVectors(x.p,d[M].p),x.weight/Math.sqrt(x.d2)))}for(let x=0;x<g&&d.length<p;x++){let M=s[x];if(!M||M.lengthSq()<1e-10)continue;let v=d[x],S=v.children.length>0;M.normalize(),!S&&v.parent>=0&&M.addScaledVector(f.subVectors(v.p,d[v.parent].p).normalize(),.44),M.y+=e?-.29:.16,M.projectOnPlane(v.n).normalize();let _=n.step(v,M,c);if(M.set(0,0,0),!_||d.some(T=>_.p.distanceToSquared(T.p)<(.71*c)**2))continue;let{x:w,y:A,z:P}=_.p,E=S?1+Math.floor(61*r()**(.81+.47*Ic(w,A,P))):0;v.lift=Math.max(v.lift,_.lift),v.children.push(d.length),d.push({..._,parent:x,depth:v.depth+1,children:[],gate:E,mass:1})}if(d.length===g)break;m=g}if(d.length<(i?4:6))return;let b=new Uint8Array(d.length);for(let y=d.length-1;y>0;y--){let g=d[y];d[g.parent].mass+=g.mass,b[g.parent]=Math.max(b[g.parent],1+b[y])}for(let y=1;y<d.length;y++){let g=d[y],x=d[g.parent];if(g.gate=Math.max(Math.min(g.gate,62-b[y]),x.gate?x.gate+1:0),!e||i||g.mass<3||y%2&&g.depth>2&&g.children.length===1)continue;let M=f.subVectors(g.p,x.p).normalize(),v=new J().crossVectors(g.n,M).multiplyScalar(y&2?1:-1);v.addScaledVector(M,.84+.57*Math.cos(y*13.41)).normalize();let S=n.step(g,v,Math.min(.2,c*(1.19+.32*Math.sin(y*5.13))));S&&!d.some(_=>_.p.distanceToSquared(S.p)<(.42*c)**2)&&(g.hold=S)}return d}var fp=({x:n,y:t,z:e})=>Math.round(8*n)+1e3*Math.round(8*t)+1e6*Math.round(8*e);function Mx(n,{joints:t,root:e,phase:i},r,o){let c=t[0],a=[],l=new J,h=new J,u=e?1:-1,d=6.28*i,s=(o?4:e?5:7)+Math.floor(i*(o?3:10));l.subVectors(c.p,t[c.children[0]].p).setY(0).multiplyScalar(.6);let f=c;for(let p=0;p<s;p++){l.setY(0).multiplyScalar(.7).addScaledVector(yx,u*.17);let m=l.clone().cross(f.n).normalize().multiplyScalar(.1*Math.sin(.95*p+d));l.add(m).projectOnPlane(f.n).normalize();let b;for(let g of[0,.5,-.5,1,-1])if(b=n.step(f,h.copy(l).applyAxisAngle(f.n,g),.15),b)break;if(!b||b.p.y<.12)break;let{p:y}=b;if(t.some(g=>g!==c&&g.p.distanceToSquared(y)<.08**2)||(a.push(b),l.subVectors(y,f.p),f=b,(r.get(fp(y))??t)!==t))break}return a}var vx=[10,14,17,21,32,100,101,155,220],Sx=(n,t,e)=>{if(t<0||n===Os||n===Us)return;if(n===0)return"support";let i=Math.round(t);if(n===5.125)return i>=92&&i<=95||i>=164&&i<=170?void 0:vx.includes(i)?"support":"mask";if(!(n!==4&&Math.floor(n)!==6)&&!(n>=6+17/256&&n<=6+19/256))return n===6.4375||e&&(i===4||i>=6)?"mask":"support"};function _x(n){if(n.length<=su)return n;let t=su/2,e=Array.from({length:4},()=>[]),i=r=>e[2*Number(r.prop)+Number(r.root)];for(let r of n.slice(t)){let{p:o,n:c}=r.joints[0],a=.05*(o.z+1)**2+.04*(o.y-3.72)**2+.09*(Math.abs(o.x+.72)-3.6)**2,l=.6+.4*Math.max(0,c.z),h=(.36+.014*r.joints.length)*l/(1+a);i(r).push({plant:r,score:h})}for(let r of e)r.sort((o,c)=>o.score-c.score);return n.map((r,o)=>o<t?r:i(r).pop().plant)}function dp(n,t,e,i=Sx){let r=e?9:16,o=new Ya(n,0,r),c=new Ya(n,1,r),a=new Ya(n,-1,r),l=[o,c,a],h=t.region==="Power station";for(let S=0;S<n.length;S+=24){let _=i(n[S+6],n[S+7],h);if(!_)continue;let w=n[S+1],A=n[S+9],P=n[S+17];if(Math.max(w,A,P)<=0||Math.min(w,A,P)>=kc)continue;let E=Math.min(n[S],n[S+8],n[S+16]),T=Math.max(n[S],n[S+8],n[S+16]);if(T<-ja||E>ja)continue;let C=Math.min(n[S+2],n[S+10],n[S+18]);if(Math.max(n[S+2],n[S+10],n[S+18])<-ja||C>Vo)continue;let L=_==="mask";C<=up&&o.add(S,L),T>=cu&&c.add(S,L),E<=-cu&&a.add(S,L)}let u=[],d=[],s=[],f=[],p=new J;for(let[S,_]of l.entries())for(let w=0;w<_.faces.length;w+=7){let A=_.faces[w];if(A<0)continue;let P=n[A+6]?d:u,E=w*3+S;P.push(E),_.point(w,p),P===d?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&f.push(E):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&s.push(E)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),b=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),y=[],g=[],x=e?32:lp,M=[0,0];for(let S=0;S<x*8&&y.length<x;S++){let _=d.length&&(S%2||!u.length),w=_?f:s,A=w.length&&S%5?w:_?d:u;if(!A.length)break;let P=A[Math.floor(b()*A.length)],E=l[P%3];E.point(Math.floor(P/3),p);let T=E.sample(E.horizontal(p),p.y);if(!T||y.some(({joints:k})=>k[0].p.distanceToSquared(T.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&b()<.8||!T.prop&&b()>.24+1.1*Ic(p.x,p.y,p.z))continue;let C=M[+T.prop],R=C%2===1,L=xx(E,T,R,e,b);if(!L)continue;M[+T.prop]=C+1;let I=(.002+.61803398875*Math.floor(C/2))%1;y.push({joints:L,stem:[],prop:T.prop,root:R,priority:I,phase:b()}),g.push(E)}let v=new Map(y.flatMap(({joints:S})=>S.map(({p:_})=>[fp(_),S])));for(let[S,_]of y.entries()){let w=g[S];if(_.stem=Mx(w,_,v,e),!e)for(let A of _.joints){let P=w.around(A,_.root?.12:.2);P&&(A.lee=P)}}return _x(y)}var Go=-.72,pp=10.5,Za=12.3,mp=n=>7.6*n.stackHeight-.69,Dc=n=>n?8.35:7.55,hu=n=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,Dc(n)-.33,-3.49,.64]],Fc=n=>[{pitch:2.4,bottom:n?8.6:7.92,top:11,z:-7.6,bays:5},{pitch:1.5,bottom:11.22,top:12.6,z:-9.9,bays:5},{pitch:.9,bottom:6.74,top:9.1,z:-7.74,bays:3}],gp=n=>[Dc(n),...Fc(n).flatMap(({pitch:t,bottom:e,top:i,z:r})=>[t,e+.28,i-.26,r]),...hu(n).flat()],ZP=gp(!0),JP=gp(!1);var $P={arrayStride:52,stepMode:"instance",attributes:[...[0,1,2,3].map(n=>({shaderLocation:n,offset:12*n,format:"float32x3"})),{shaderLocation:4,offset:48,format:"uint32"}]};var uu=["wood","leaf","fill","bloom","shade"],bp=1<<21,Bc=1<<22,yp=({priority:n,prop:t,hang:e})=>{let i=Math.round(n*524287);return 1<<31|(i&255)<<23|i>>8<<10|Number(e)<<9|Number(t)<<8};function fu({x:n,y:t,z:e}){let i=Math.abs(n)+Math.abs(t)+Math.abs(e)||1,r=n/i,o=t/i;return e>=0?[r,o]:[(1-Math.abs(o))*(n<0?-1:1),(1-Math.abs(r))*(t<0?-1:1)]}var Nc=class{lists=Object.fromEntries(uu.map(t=>[t,{room:0,count:0,words:new Float32Array(0),ends:[0]}]));bounds=[];low=[1/0,1/0,1/0];high=[-1/0,-1/0,-1/0];add(t,e,i){let r=this.lists[t];if(r.count===r.room){r.room=Math.max(256,2*r.room);let o=new Float32Array(r.room*13);o.set(r.words),r.words=o}for(let[o,c]of[i.x,i.y,i.z].entries())this.low[o]=Math.min(this.low[o],c-e),this.high[o]=Math.max(this.high[o],c+e);return{words:r.words,at:13*r.count++}}piece(t,e,i,r,o,c,a,l,h,u){let{words:d,at:s}=this.add(t,u,e);d.set([e.x,e.y,e.z,i,r.x,r.y,r.z,o],s);let f=4*(s+8);new Int16Array(d.buffer,f,4).set(c.flatMap(fu).map(p=>Math.round(32767*p))),new Uint8Array(d.buffer,f+8,8).set([...a,...l].map(p=>Math.round(255*Math.min(1,Math.max(0,p))))),new Uint32Array(d.buffer,f+16,1)[0]=h}wood(t,e,i,r,o,c,a,l,h,u){let[d,s]=fu(a),[f,p]=fu(l);this.piece("wood",t,i,e,r,[o,c],h,[.5+.5*d,.5+.5*s,.5+.5*f,.5+.5*p],u,.2)}leaf(t,e,i,r,o,c,a,l,h,u){this.piece(u?"fill":"leaf",t,e,i,r,[o,c.normalize()],a,l,h,2*(e+i.length()))}bloom(t,e,i,r,o,c,a){this.piece("bloom",t,e,i,r,[o,i],[0,0,c[0],0],c,a,2*(e+i.length()))}shade(t,e){let{words:i,at:r}=this.add("shade",0,t[0]);for(let[o,{x:c,y:a,z:l}]of t.entries())i.set([c,a,l],r+3*o);new Uint32Array(i.buffer,4*(r+12),1)[0]=e}close(){let{low:t,high:e}=this;for(let i of Object.values(this.lists))i.ends.push(i.count);this.bounds.push(...t.map((i,r)=>(i+e[r])/2),Math.hypot(...t.map((i,r)=>e[r]-i))/2),t.fill(1/0),e.fill(-1/0)}finish(t){let{bounds:e}=this,i=e.length/4-t.length,r=new Map;for(let[s,{prop:f,hang:p}]of t.entries()){let m=`${e.slice(4*(i+s),4*(i+s)+3).map(b=>Math.floor(b/4))} ${f} ${p}`;r.set(m,[...r.get(m)??[],s])}let o=[...Array(i).keys()],c=[],a=e.slice(0,4*i);for(let s of r.values()){s.sort((g,x)=>t[g].priority-t[x].priority);let{prop:f,hang:p}=t[s[0]];c.push({first:o.length,prop:f,hang:p,priorities:s.map(g=>t[g].priority)}),o.push(...s.map(g=>i+g));let m=(g,x)=>Math.max(...s.map(M=>x*e[4*(i+M)+g]+e[4*(i+M)+3])),b=[0,1,2].map(g=>-m(g,-1)),y=[0,1,2].map(g=>m(g,1));a.push(...b.map((g,x)=>(g+y[x])/2),Math.hypot(...b.map((g,x)=>y[x]-g))/2)}let l=uu.reduce((s,f)=>s+this.lists[f].count,0),h=new Uint32Array(l*13),u={},d=0;for(let s of uu){let{words:f,ends:p}=this.lists[s],m=new Uint32Array(f.buffer);u[s]=Uint32Array.of(d,...o.map(b=>(h.set(m.subarray(p[b]*13,p[b+1]*13),d*13),d+=p[b+1]-p[b],d)))}return{data:h.buffer,spans:u,clumps:c,bounds:Float32Array.from(a)}}};function Uc(n){return n.vineDensity>0||n.vineDrop>0||!!n.routes.vineDensity||!!n.routes.vineDrop||Cc(n,t=>t==="vineDensity"||t==="vineDrop")}function Oc(n,t,e,i,r=!1){let o=[],c=307+Math.round(t.terrainSeed)*1664525,a=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296),l=[],h=[],u=24,d=[e?90:340,e?128:435],s=[0,0],f=new J,p=new J,m=new J,b=t.region==="Power station";for(let x=0;x<n.length;x+=u){let M=n[x+6];if(M!==0&&M!==4&&Math.floor(M)!==6)continue;let v=M!==0,S=n[x+7];if(S<0||M===6.4375||M===Os||M===Us||v&&b&&(Math.round(S)===4||Math.round(S)>=6)||n[x+5]<-.66||Math.abs(n[x+4])>.91||(f.fromArray(n,x),Math.abs(f.x)>18||f.z<-12||f.z>16||f.y>18))continue;p.fromArray(n,x+8),m.fromArray(n,x+16);let w=Math.min(f.y,p.y,m.y),A=Math.max(f.y,p.y,m.y);if(A<.47||A-w<(r?.05:.32))continue;let P=p.sub(f).cross(m.sub(f)).length()*.5;if(P<(r?.004:.036)||P>130)continue;let E=Math.min(46,Math.floor(P*(v?2.1:.91)+a())),T=v?1:0,C=v?l:h,R=d[T];for(let L=0;L<E;L++){let I=s[T]+1;s[T]=I;let k=I<=R?I-1:Math.floor(I*a());k<R&&(C[k]=x)}}let y=new J(0,1,0);for(let x of[l,h]){let M=x===l;for(let v of x){let Q=function(nt){let gt=k?T.clone().addScaledVector(y,-nt*Math.min(D,T.y-.02)):T.clone().lerp(C,N+B*nt);return k?gt.addScaledVector(w,.082*Math.sin(D*nt*3.4+K)*nt):gt.lerp(P,Math.min(.25,.13/Math.max(.2,D))*(.5+.48*Math.sin(K+D*nt*5))),gt.addScaledVector(_,.021+.006*Math.cos(K+13*nt)+(k?.14*nt:0))};var g=Q;let S=[0,8,16].map(nt=>new J().fromArray(n,v+nt)).sort((nt,gt)=>nt.y-gt.y),_=new J().fromArray(n,v+3).normalize(),w=_.clone().cross(y).normalize(),A=S[0],P=S[1],E=S[2],T=A.clone().lerp(P,a()*.52),C=E.clone().lerp(P,a()*.44),R=T.z<-1.5||Math.max(...S.map(nt=>Math.abs(nt.x)))<2.6;if(b&&M&&R&&T.y<6.2&&Math.min(T.x,C.x)<Go+3.4&&Math.max(T.x,C.x)>Go-3.4)continue;let L=a(),I=.002+.996*a(),k=a()<.37||r;if(C.y<.32||C.y<=T.y+(r?0:.13))continue;T.y<.02&&T.lerp(C,(.02-T.y)/(C.y-T.y));let D=r?.3+1.1*a():Math.min(T.distanceTo(C),.66+3.56*a());if(D<.16)continue;k&&T.copy(C);let N=k?0:a()*(1-D/T.distanceTo(C)),B=D/Math.max(.051,T.distanceTo(C)),F=Math.min(23,Math.ceil(D*6)+1),O=.006+.012*a(),G=(.58+.82*a())*(M?1.04:1),K=6.28*a(),it=[Q(0)];for(;it.length<=F;){let nt=Q(it.length/F);if(nt.y<0)break;it.push(nt)}if(it.length<2)continue;let ft={priority:I,prop:M,hang:k},_t=yp(ft),St=it.map((nt,gt)=>it[gt+1]?.clone().sub(it[gt-1]??nt).normalize()??nt.clone().sub(it[gt-1]).normalize()),Nt=new La(A,P,E),Wt=w.clone().cross(_);for(let nt=1;nt<it.length;nt++){let gt=nt/F,U=it[nt],V=St[nt],W=_t|Math.round(255*.949*gt),et=X=>.6*O*(1-.7*X);if(i.wood(it[nt-1],U,et(gt-1/F),et(gt),St[nt-1],V,_,_,[.75*(1-gt),0,L,0],W),!k&&!e){let X=U.clone().addScaledVector(_,-U.clone().sub(A).dot(_)),tt=lu.map(([$,st])=>X.clone().addScaledVector(w,.12*$).addScaledVector(Wt,.12*st));tt.every($=>Nt.containsPoint($))&&i.shade(tt.map($=>$.addScaledVector(_,.004)),W)}let H=gt**4;for(let X=0;X<(e?1:2);X++){let tt=(nt+X)%2===0?1:-1,[$,st,vt,bt]=[a(),a(),a(),a()],xt=G*(.12+.14*vt)*(1-.5*gt),zt=w.clone().multiplyScalar(tt).addScaledVector(_,.35+.5*$).addScaledVector(y,.7*st-.35).normalize().multiplyScalar(xt*(.3+.4*bt)),Lt=w.clone().multiplyScalar(tt*(.25+.6*st)).addScaledVector(y,.9*H-.95+.4*(bt-.5)).addScaledVector(_,.08+.25*$).normalize(),Ht=_.clone().addScaledVector(y,.3+.5*bt).addScaledVector(w,tt*(.5*$-.1));i.leaf(U,xt,zt,.86+.3*bt,Lt,Ht,[H,st,13*$%1,0],[vt,$,bt,st],W,!1)}if(!e&&nt%3===1&&L<.8){let[X,tt,$]=[(nt*.618+L)%1,(nt*.382+I)%1,(nt*.755+K)%1],st=_.clone().addScaledVector(w,1.2*(X-.5)).addScaledVector(y,.3-.4*tt).normalize().multiplyScalar(.12+.05*$),vt=_.clone().addScaledVector(w,1.2*(tt-.5)).addScaledVector(y,.8*$-.45).normalize();i.bloom(U,.044+.016*tt,st,Math.min(1,.25+1.3*(1-gt)*(.4+X)),vt,[X,tt,$,0],W|Bc)}}i.close(),o.push(ft)}}return o}var zc="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",Ja=n=>zc[n>>6]+zc[n&63],Vs=(n,t)=>zc.indexOf(n[t]??"A")<<6|zc.indexOf(n[t+1]??"A");var xp=16;function Mp(n,t=.256){return Math.min(n.spread,Math.floor(t*1e3))|n.count<<9|n.kind<<12|n.scale<<16|n.glow<<20}function wx(n){if(n.length>xp)throw Error("Too many patches");let t=i=>Ja(Math.round(i*100)+2048),e="";for(let i=0;i<n.length;i++){let r=n[i];if(r===void 0)continue;let o=r&&Mp(r);e+=Ja(i+1)+(r&&o?t(r.x)+t(r.z)+Ja(o>>12)+Ja(o&4095):"AAAAAAAA")}return e?"1"+e:""}function vp(n){if(typeof n!="string"||n.length>161||/[^a-zA-Z0-9_-]/.test(n))throw Error("Invalid patches");let t=[];for(let e=1;e<n.length;e+=10){let i=Vs(n,e)-1;if(i<0||i>=xp)throw Error("Invalid patch");let r=(Vs(n,e+2)-2048)/100,o=(Vs(n,e+4)-2048)/100,c=Vs(n,e+6)<<12|Vs(n,e+8),a=c&511,l=c>>9&7,h=c>>12&15,u=c>>16&15,d=c>>20;if(c&&(!l||l>5||h>9||u<1||a>256))throw Error("Invalid patch values");t[i]=c?{x:r,z:o,count:l,spread:a,kind:h,scale:u,glow:d}:null}if(wx(t)!==n)throw Error("Invalid patches");return t}var f9=pn({lock:"Plants",texts:{mushroomPatches:["","Move and shape individual mushroom patches in SHROOMZ.",vp]},words:"mushroom patch roots plant position"});var wn=new J(-2.52,.68,4.32);var b9=jt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function Sp(n){return Array.from({length:Math.round(n.barrelCount)},(t,e)=>({x:n.barrelX+(e%2?1:-1)*n.barrelSpread,y:n.barrelDeck,z:n.barrelZ+Math.floor(e/2)*Math.max(n.barrelSpacing,1.06*n.barrelScale)}))}function Vc(n){return!n.cityBasin&&n.citySluice>0}var Ax=[0,0,0,0];function Gc(n,t){if(!n.cityBasin)return Ax;let e=Math.abs(n.cityMotion),i=6,r=i*2+e*n.cityStop,c=(t*n.cityMotion%r+r)%r,a=Math.min(1,c/i),l=Math.max(0,(c-i-e*n.cityStop)/i),h=a-l,u=h*h*(3-2*h);return[Math.max(2.4+n.cityBasin,Math.floor((n.outfallCount-1)/2)*2.18+1.15),u,0,0]}var Pt=-.72,Gt=-3.26,Tx=jt({resortReplace:[1,"Replace landscape",0,1,1,"","Replace the landscape with the pool and terrace. At zero, fit the pool into the existing banks. An active gallery controls the surroundings."],resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. A gallery or a pool fitted to a station, channel or river keeps its existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),Px={resortEnabled:!1,...Tx.defaults},S9=Object.keys(Px);function Ka(n){let t=!n.hallBypass&&n.hallBays>0,e=Wn(n,!0)==="landscape",i=e&&n.cityBasin>0,r=e?n.stoneGateway:0,o=e&&(n.citySluice>0||i),c=i?Gc(n,0)[0]:1/0,a=e&&!t&&!o&&n.region==="Power station",l=Math.min(n.resortWidth/2,t?n.hallWidth-Math.max(0,n.hallBeam*.5-.28):1/0,o?n.cityChannel-1.05:1/0,i?n.cityOpenSpan*.5-.39:1/0,a?3.56:1/0,r?Math.max(1.5,r*2.82):1/0),h=Math.max(a?1.68:0,i?2.84:0,r?1.87+r*1.57:0),u=Math.min(n.resortLength,n.basin-9.3,c-1.35-Gt,t?n.hallBays*n.hallLength:1/0),d=Gt+u,s=t?Math.max(n.hallDeck+.085,n.resortEdge):n.resortEdge,f=Math.min(n.resortDeck,t?n.hallWidth-l+.85:1/0,o?n.cityChannel-l-.2:1/0),p=Math.min(f,c-.7-d,t?n.hallBays*n.hallLength+.64-u:1/0),m=Math.min(n.resortRadius,u*.17,l*.57),b=Math.min(n.resortCoping,f-.04),y=Math.min(n.resortGrate,Math.max(0,f-b-.08)),g=t||f<2.8||n.resortRail>0?0:Math.min(Math.round(n.resortShades),Math.max(0,2*Math.floor((u-h)/3.55))),x=Math.min(n.depth-.35,n.depth*n.resortRise/100),M=Math.min(.355*n.resortSteps,u*.39);return{half:l,length:u,end:d,edge:s,deck:f,apron:p,radius:m,coping:b,grate:y,seats:g,rise:x,indoor:t,channel:o,service:h,stepRun:M}}function _p(n,t,e){let i=Math.max(t.radius,t.service)+.46,r=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,o=[],c=n.hallBeam*.5+.5,a=t.indoor&&t.half+.45>n.hallWidth+.18-n.hallBeam*.5;function l(s){return s<i||s>r||a&&Math.abs(s-Math.round(s/n.hallLength)*n.hallLength)<c-1e-6?!1:o.every(f=>Math.abs(s-f)>=1.04-1e-6)}if(t.indoor)for(let s=e>0?1:0;s<n.hallRails;s+=2){let f=(Math.floor(s/2)+.5)*n.hallLength;l(f)&&o.push(f)}let h=o.length,u=h?o[h-1]+.52:i-.46,d=Math.min(e<0?Math.ceil(n.resortLadders/2):Math.floor(n.resortLadders/2),Math.max(0,Math.floor((r+.46-u)/1.04)));for(let s=0;s<d;s++){let f=u+(r+.46-u)*(s+.5)/d,p=a?Math.round(f/n.hallLength)*n.hallLength:f,m=Math.sign(f-p)||1,b=[f,p+m*c,p-m*c].find(l);b!==void 0&&o.push(b)}return{places:o,count:o.length-h}}var _9=new Array(32).fill(0);function An(n){function t(i,r,o,c,a){n(i,r,o,5.125,a),n(i,o,c,5.125,a)}function e(i,r,o,c,a,l,h,u=!1){if(c<=0||a<=0||l<=0)return;let d=i-c/2,s=i+c/2,f=r-a/2,p=r+a/2,m=o+l/2,b=o-l/2;if(t([d,f,m],[s,f,m],[s,p,m],[d,p,m],h),t([s,f,b],[d,f,b],[d,p,b],[s,p,b],h),t([d,f,b],[d,f,m],[d,p,m],[d,p,b],h),t([s,f,m],[s,f,b],[s,p,b],[s,p,m],h),t([d,p,m],[s,p,m],[s,p,b],[d,p,b],h),t([d,f,b],[s,f,b],[s,f,m],[d,f,m],h),u){let y=p-.014;n([d+.004,y,m-.004],[s-.004,y,m-.004],[s-.004,y,b+.004],4,.74),n([d+.004,y,m-.004],[s-.004,y,b+.004],[d+.004,y,b+.004],4,.74)}}return{face:t,block:e}}function Ir(n){let t=n.resortEnabled?Ka(n):void 0;if(Ec(n)){let i=n.hallWidth+2.5+n.hallLength*n.hallAisles+.14,r=Gt-Math.max(3.2,n.hallPassages*n.hallLength+.14),o=Gt+n.hallLength*n.hallBays+.85;return{pool:t,width:i,start:r,end:o}}if(!t)return null;let e=n.riverEnabled||n.region==="Power station"||t.channel?.05:t.indoor||n.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:Gt-e,end:t.end+t.apron}}function wp(n,t,e,i,r,o,c,a){let l=1.24*(o+i*.09);if(e-l<n.start||e+l>n.end)return!1;let h=1.12*(i+Math.abs(c)*r),u=Math.max(a(e-l),a(e+l));return(t-h)*u>Pt-n.width&&(t+h)*u<Pt+n.width}function du(n,t,e,i){let r=1/0,o=-1/0,c=1/0,a=-1/0;for(let g=0;g<e;g++){let x=t[g];if(!x)return!1;let M=x[0]*i(x[2])-Pt;r=Math.min(r,M),o=Math.max(o,M),c=Math.min(c,x[2]),a=Math.max(a,x[2])}if(r>=n.width||o<=-n.width||c>=n.end||a<=n.start)return!0;let l=Math.max(o,-r)-n.width,h=n.start-c,u=a-n.end,d=Math.max(l,h,u),s=d===l,f=s?o-r:a-c;if(d<Math.min(1.65,Math.max(.18,f*.44)))return!1;let p=s?o>-r?1:-1:d===h?-1:1,m=s?Pt+p*n.width:p<0?n.start:n.end,b=Math.min(d,2),y=b/(b+f-d);for(let g=0;g<e;g++){let x=t[g];if(!x)return!1;let M=s?i(x[2]):1,v=s?0:2,S=(x[v]*M-m)*p;S>=b||(x[v]=(m+p*(b+(S-b)*y))/M)}return!0}function Ap(n,t){let e=n.resortEnabled?Ka(n):void 0,i=2.5+n.hallAisles*n.hallLength,r=!e||e.indoor,o=r&&n.hallDeck<=0,c=e&&!o?e.half:n.hallWidth+i,a=e&&!o?e.end:Gt+n.hallBays*n.hallLength,l=Math.max(.02,r?n.hallDeck-.04:e.edge-.09),h=r?101:116,{block:u}=An(t),d=Math.max(64,n.basin+2,a+1),s=(b,y,g,x)=>u(b,(l-9)/2,y,g,l+9,x,h,!0),f=.005,p=Gt-f,m=a+f;s(Pt,(p-d)/2,d*2,d+p),s(Pt,(m+d)/2,d*2,d-m);for(let b of[-1,1])s(Pt+b*(d+c+f)/2,(m+p)/2,d-c-f,m-p+.04)}var $a=new WeakMap;function Hc(n){for(;;){let t=$a.get(n)??Object.getPrototypeOf(n);if(!t||t.lip===void 0)return n;n=t}}var or=.25,Cx=n=>or+.07*n,Cp=n=>n>.03&&n<.47,{sin:Yi,cos:kr,PI:Qa}=Math,Tp=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],Pp=n=>Fo(n)?n.waterfallShape+n.fallStrength:"";function Wc(n){if(!Uo(n))return n;let t=Hc(n);if(Tp.every(i=>n[i]===t[i])&&Pp(n)===Pp(t))return n;let e={};for(let i in n)e[i]=n[i];for(let i of[...Tp,"waterfallShape","fallStrength"])e[i]=t[i];return $a.set(e,t),e}var Ho=n=>1+n/128;function Rp(n,t,e,i){let r=e[0]-n[0],o=e[1]-n[1],c=e[2]-n[2],a=i[0]-t[0],l=i[1]-t[1],h=i[2]-t[2],u=o*h-c*l,d=c*a-r*h,s=r*l-o*a,f=Math.sqrt(u*u+d*d+s*s)||1;return[u/f,d/f,s/f]}function Rx(n,t){let e=t?.2:.1,i=r=>{let o=[],c=0,a=e;for(;c<n.reach;){o.push(r*c),c>9&&(a=Math.min(t?4:2,a*(t?1.09:1.045)));let l=!t&&c<22&&n.mouths.some(h=>Math.abs(r*c-h.at)<h.wide);c+=l?Math.min(a,.034+.0016*c):a}return[...o,r*n.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function Lx(n,t,e,i){let r=[-e-.3,-1.3,-.62,-.28,-.08,.02];for(let c of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(c);if(!i){for(let c=-4;c<3;c++)r.push($h+.03*c);for(let c=.06;c<1.4;c+=.04)r.push(c)}let o=Math.ceil(9.4/Lr);for(let c=1;c<o;c++){let a=n.bedLine(t,c);r.push(a+.72*Lr),i||r.push(a+.01)}return r.sort((c,a)=>c-a)}function Lp(n,t,e=!1){let i=Wc(n),r=Qh(i),o=Jd(r),c=Rx(r,e),a=0,l=0,h=c.map(g=>{let{x,z:M,nx:v,nz:S}=r.spot(g),w=r.top(x+.4*v,M+.4*S)-r.broken(g)*(1-r.notch(g)),A=Lx(r,g,i.depth,e).map(P=>{let E=Math.min(P,w),T=r.out(g,E);return E<Jn&&(l=Math.min(l,T)),[x+v*T,E,M+S*T]});return a=A.length-1,A}),u=Math.max(.7,.3-l),d=u-.7,s=7+d,f=[.08,.3,.7,1.4,2.5,4.2,...d?[4.2+d]:[],s],p=h.map((g,x)=>{let{nx:M,nz:v}=r.spot(c[x]),S=g[a],_=-.8*M,w=-.8*v-.35,A=Math.hypot(_,w);for(let E of f){let T=S[0]+_/A*E,C=S[2]+w/A*E;g.push([T,r.top(T,C)-(E===s?.15:0),C])}let P=g.at(-1);return g.push([P[0],-i.depth-.3,P[2]]),g}),m=p.map((g,x)=>{let M=p[Math.max(0,x-1)],v=p[Math.min(p.length-1,x+1)];return g.slice(1).map((S,_)=>_>=a&&_<a+f.length?Ip(r,S[0],S[2]):Rp(M[_],v[_],v[_+1],M[_+1]))}),b=(g,x)=>g[0]===x[0]&&g[1]===x[1]&&g[2]===x[2],y=[];for(let g=1;g<c.length;g++){let x=p[g-1],M=p[g],v=Ho(c[g-1]),S=Ho(c[g]),_=(P,E)=>P.map((T,C)=>C>a?or:Cx(o(E,T[1]))),w=g>1?y:_(x,c[0]),A=_(M,c[g]);y=A;for(let P=1;P<x.length;P++){let E=x[P-1],T=M[P-1],C=M[P],R=x[P],L=m[g-1][P-1],I=m[g][P-1];b(T,C)||t(E,T,C,[w[P-1],A[P-1],A[P]],[v,S,S],L,I,I),b(E,R)||t(E,C,R,[w[P-1],A[P],w[P]],[v,S,v],L,I,L)}}for(let g of[0,c.length-1]){let x=p[g],M=x[a+f.length],v=Ho(c[g]),S=[M[0],-i.depth-.3,M[2]];for(let _=1;_<x.length;_++){let w=x[_-1],A=x[_];g?t(S,A,w,or,v):t(S,w,A,or,v)}}Ix(i,r,t,e,u),kx(i,r,t),Fx(i,r,t,e),Nx(i,r,t,e)}function Ip(n,t,e){let r=n.top(t-.12,e)-n.top(t+.12,e),o=n.top(t,e-.12)-n.top(t,e+.12),c=Math.hypot(r,2*.12,o);return[r/c,2*.12/c,o/c]}function Ix(n,t,e,i,r){let c=[];for(let g=-t.reach;g<=t.reach;g+=1)c.push(t.spot(g));let a=[...c,{x:c.at(-1).x,z:-118},{x:c[0].x,z:-118}],l=(g,x)=>{let M=!1,v=1/0;for(let S=0,_=a.length-1;S<a.length;_=S++){let w=a[_],A=a[S];if(w.z>x!=A.z>x&&g<w.x+(x-w.z)/(A.z-w.z)*(A.x-w.x)&&(M=!M),S&&S<c.length){let P=A.x-w.x,E=A.z-w.z,T=Math.min(1,Math.max(0,((g-w.x)*P+(x-w.z)*E)/(P*P+E*E)));v=Math.min(v,(g-w.x-T*P)**2+(x-w.z-T*E)**2)}}return M?Math.sqrt(v):-1},h=(g,x,M,v)=>{let S=[g],_=Math.sign(x-g),w=i?2:1;for(;(x-S.at(-1))*_>0;){let A=S.at(-1),P=Math.max(0,Math.abs(A-g)-M);S.push(A+_*Math.min(4,w*(.8+v*P)))}return S},u=h(-.72,112,13,.07),d=h(-.72,-112,13,.07),s=[...d.slice(1).reverse(),...u],f=h(16,-118,40,.09).reverse(),p=f.map(g=>s.map(x=>{let M=l(x,g);if(M<r)return;let v=.07*(1-Math.min(1,Math.max(0,(M-r-3.5)/1.6)))+.35*Math.max(0,2.6-M);return{point:[x,t.top(x,g)-v,g],normal:Ip(t,x,g)}})),m=(g,x)=>{let M=p[x]?.[g],v=p[x]?.[g+1],S=p[x+1]?.[g+1],_=p[x+1]?.[g];return M&&v&&S&&_&&[M,v,S,_]},b=([g,,x])=>[g,-n.depth-.3,x],y=g=>Ho(Math.max(-109,Math.min(109,g[0]+.72)));for(let g=0;g<f.length-1;g++)for(let x=0;x<s.length-1;x++){let M=m(x,g);if(!M)continue;let[v,S,_,w]=M,A=M.map(({point:P})=>y(P));e(v.point,w.point,_.point,or,[A[0],A[3],A[2]],v.normal,w.normal,_.normal),e(v.point,_.point,S.point,or,[A[0],A[2],A[1]],v.normal,_.normal,S.normal);for(let[P,E,T]of[[v,S,m(x,g-1)],[S,_,m(x+1,g)],[_,w,m(x,g+1)],[w,v,m(x-1,g)]])T||(e(P.point,E.point,b(E.point),or,[y(P.point),y(E.point),y(E.point)]),e(P.point,b(E.point),b(P.point),or,[y(P.point),y(E.point),y(P.point)]))}}function kx(n,t,e){let i=[-n.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,n.basin/256),o=.75*n.basin+4,c,a=0,l=d=>i.map((s,f)=>{let p=i[f-1]??s,m=i[f+1]??s,b=Math.ceil((m-p)/.1),y=t.out(d,s);if(f)for(let g=0;g<=b;g++)y=Math.min(y,t.out(d,p+(m-p)*g/b));return y-.09}),h=l(-o-r),u=l(-o);for(let d=-o;d<=o;d+=r){let{x:s,z:f,nx:p,nz:m}=t.spot(d),b=h;h=u,u=l(d+r);let y=1/0,g=i.map((M,v)=>{let S=Math.min(b[v],h[v],u[v]);return M>-.2&&(y=Math.min(y,S)),[s+p*(M>-.2?y:S),M,f+m*(M>-.2?y:S)]}),x=g.at(-1);for(let M of[0,.6,2,5,10,20]){let v=x[0]-.4*p*M,S=x[2]-M;g.push([v,t.top(v,S)-.08,S])}if(c)for(let M=1;M<g.length;M++){let v=Ho(a),S=Ho(d);e(c[M-1],g[M-1],g[M],0,[v,S,S]),e(c[M-1],g[M],c[M],0,[v,S,v])}c=g,a=d}}function Dx(n,t){let e=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:o,nx:c,nz:a}=n.spot(i),l=n.face(i,0);e.push({x:r+c*l,z:o+a*l,nx:c,nz:a})}return(i,r)=>{let o=1/0,c=1;for(let a of e){let l=i-a.x,h=r-a.z,u=l*l+h*h;u>=o||(o=u,c=l*a.nx+h*a.nz<0?-1:1)}return c*Math.sqrt(o)}}function mu(n,t,e,i){let r=1+.32*Yi(.41*e+.17*i+1.1)+.2*Yi(.93*e-.52*i),o=Math.max(.2,n.cliffShallows),c=Math.max(0,t)/o*r,a=.12*Yi(.9*e+.5*i)+.09*kr(1.3*i-.7*e),l=Math.min(1,Math.max(0,(i-n.basin+19)/6))**2,h=1.15*Math.exp(-(((e+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-n.depth,-2.6*l-.42-a*Math.min(1,c+.4)-2.35*(1-Math.exp(-.62*c))-.1*Math.max(0,t-o)-h)}function Fx(n,t,e,i){let r=Dx(t,.5*n.basin+6),o=Math.ceil(n.basin/(i?1.2:.6)),c=(f,p)=>{let m=n.basin*(f/o-.5),b=-12+n.basin*p/o;return[m,mu(n,r(m,b),m,b),b]},a=Array.from({length:o+1},(f,p)=>c(p,0));for(let f=1;f<=o;f++){let p=a.map((m,b)=>c(b,f));for(let m=1;m<=o;m++){let b=a[m-1],y=a[m],g=p[m],x=p[m-1];Math.max(b[1],y[1],g[1],x[1])<=-n.depth+.001||(e(b,x,g,0,1),e(b,g,y,0,1))}a=p}let l=Math.min(30,3.4*n.cliffShallows)+2,h=.5*n.basin,u=i?40:70,d=f=>{let{x:p,z:m,nx:b,nz:y}=t.spot(f),g=t.face(f,0)-.6;return Array.from({length:11},(x,M)=>{let v=l*(M/10)**1.4,S=p+b*(g+v),_=m+y*(g+v);return[S,mu(n,v-.6,S,_),_]})},s=f=>Math.abs(f[0])<h-1.5&&f[2]>-10.5&&f[2]<n.basin-13.5;for(let f of[-1,1]){let p=d(f*8);for(let m=9;m<=u;m+=1){let b=d(f*m),y=f<0?b:p,g=f<0?p:b;for(let x=1;x<b.length;x++){let M=y[x-1],v=g[x-1],S=g[x],_=y[x];[M,v,S,_].every(s)||(e(M,_,S,or,1),e(M,S,v,or,1))}p=b}}}function Nx(n,t,e,i){let r=i?3:5;for(let o=0;o<74;o++){let c=I=>t.chance(o,20+I),a=Math.floor(o/7),h=(a%2?1:-1)*(3.4+3.1*Math.floor(a/2)+2.4*t.chance(a,19))+(c(1)-.5)*3.2,{x:u,z:d,nx:s,nz:f}=t.spot(h),p=t.face(h,0),m=p+.1+2.3*c(2)**1.7,b=u+s*m,y=d+f*m;if(Math.abs(b+.72)<2.3&&y<4)continue;let g=.12+.46*c(3)**2.6,x=g*(.8+.7*c(4)),M=g*(.35+.45*c(5)),v=g*(.7+.5*c(6)),S=mu(n,m-p,b,y)+M*.55,_=c(7)*Qa,w=(c(8)-.5)*.7,A=(c(9)-.5)*.7,P=kr(_),E=Yi(_),T=(I,k,D)=>{let N=(Math.abs(I)**9+Math.abs(k)**9+Math.abs(D)**9)**-.1111111111111111,B=1+.22*(t.noise(3*(I+2*D)+9*o,30)-.5)+.12*(t.chance(Math.floor(k*2.4+9)+20*o,31)-.5)*(1-Math.abs(k)),F=I*N*x*B,O=k*N*M,G=D*N*v*B,K=F-O*A,Q=G-O*w;return[b+K*P+Q*E,S+O+F*A+G*w,y-K*E+Q*P]},C=[(I,k)=>T(I,k,1),(I,k)=>T(-I,k,-1),(I,k)=>T(1,k,-I),(I,k)=>T(-1,k,I),(I,k)=>T(I,1,-k),(I,k)=>T(I,-1,k)],R=I=>Ho(h+2*(c(10)-.5)+I[0]-b+.7*(I[2]-y)),L=I=>2*I/r-1;for(let I of C)for(let k=0;k<r;k++)for(let D=0;D<r;D++){let N=I(L(k),L(D)),B=I(L(k+1),L(D)),F=I(L(k+1),L(D+1)),O=I(L(k),L(D+1)),G=Rp(N,B,F,O);e(N,B,F,0,[R(N),R(B),R(F)],G),e(N,F,O,0,[R(N),R(F),R(O)],G)}}}var Bx=1,Ep=2,Ux={maple:0,birch:1,spruce:2,bush:3,dead:4},pu=(n,t,e=2)=>Math.round(Math.max(.1,n)*32)/32+(Ux[t]+5*e)/1024,Ox=n=>(t,e)=>{let{x:i,z:r,nx:o,nz:c}=n.spot(t),a=n.out(t,n.top(i,r)-.1);return{x:i+o*(a-.45*e),z:r+c*a-(.45*c+.9)*e,nx:o,nz:c}};function kp(n,t,e=!1){if(n.cliffTrees<=0)return;let i=Wc(n),r=Qh(i),o=i.cliffTrees/100,c=e?.3:1,a=1,l=c,h=2,u=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296),d=g=>{a=Math.imul(g+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,u()};function s(g,x,M,v,S){let _=u()*2*Qa,w=(u()-.5)*1.5,A=M*(.5+.5*u()),P=kr(_)*M,E=w*M*.6,T=Yi(_)*M,C=Math.hypot(...x)||1,[R,L,I]=g;t([R-P,L-E,I-T],[R+P,L+E,I+T],[R-T*.8,L+A,I+P*.8],Bx,pu(v,S,h),[x[0]/C,x[1]/C,x[2]/C])}function f(g,x,M,v,S){let _=M<.02?3:5,w=x[0]-g[0],A=x[1]-g[1],P=x[2]-g[2],E=Math.hypot(w,A,P)||1,T=Math.abs(A/E)>.9,C=T?0:-P,R=T?P:0,L=T?-A:w,I=Math.hypot(C,R,L)||1;C/=I,R/=I,L/=I;let k=(A*L-P*R)/E,D=(P*C-w*L)/E,N=(w*R-A*C)/E,B=(F,O,G)=>{let K=2*Qa*G/_,Q=kr(K),it=Yi(K),ft=[Q*C+it*k,Q*R+it*D,Q*L+it*N];return[[F[0]+O*ft[0],F[1]+O*ft[1],F[2]+O*ft[2]],ft]};for(let F=0;F<_;F++){let[O,G]=B(g,M,F),[K,Q]=B(g,M,F+1),[it,ft]=B(x,v,F+1),[_t,St]=B(x,v,F);t(O,K,it,Ep,pu(1,S),G,Q,ft),t(O,it,_t,Ep,pu(1,S),G,ft,St)}}function p(g,x,M,v=r.top(g,x)-.05){h=Math.floor(6*u());for(let S=0;S<46*l;S++){let _=u()*2*Qa,w=u(),A=Math.sqrt(1-w*w),P=M*(.55+.45*u()),E=[kr(_)*A,w,Yi(_)*A];s([g+E[0]*P*1.3,v+E[1]*P,x+E[2]*P*1.3],E,M*.17/Math.sqrt(l),.5+.55*w,"bush")}}function m(g,x,M,v,S,_){let w=r.top(g,x)-.05,A=M*(v==="birch"?.013:.017),P=L=>{let I=M*L*(1.4-.4*L);return[g+S*I,w+M*L*(1-.22*Math.hypot(S,_)),x+_*I]},E=e?2:4;for(let L=0;L<E;L++)f(P(L/E),P((L+1)/E),A*(1-L/E)+.004,A*(1-(L+1)/E)+.004,v);if(v==="spruce"){let L=210*l;for(let I=0;I<L;I++){let k=.1+.9*(I/L),D=Math.abs(k*11%1-.5),N=I*2.4+u(),B=M*.17*(1-k)**.8*(.62+.75*D)+.015,F=P(k),O=B*(.45+.55*u());s([F[0]+kr(N)*O,F[1]-O*.5,F[2]+Yi(N)*O],[kr(N),.45,Yi(N)],(.015+.046*(1-k))*M/Math.sqrt(l),.42+.6*(O/(B+.01))*(.5+.5*k),v)}return}let T=v==="birch",C=T?9:8,R=P(.62);for(let L=0;L<C;L++){let I=(T?.4:.34)+.6*((L+u()*.8)/C),k=L*2.4+u()*.9,D=P(I),N=M*(T?.2:.26)*Math.sqrt(1.12-I)*(.7+.6*u()),B=N*(.55+.5*u()),F=[D[0]+kr(k)*N,D[1]+B,D[2]+Yi(k)*N];if(e||f(D,F,A*.42*(1.1-I)+.003,.0025,v),v==="dead")continue;let O=M*(T?.115:.155)*(.8+.5*u()),G=(T?44:64)*l;for(let K=0;K<G;K++){let Q=2*u()-1,it=u()*2*Qa,ft=Math.sqrt(1-Q*Q),_t=O*(.5+.5*Math.cbrt(u())),St=[kr(it)*ft,Q,Yi(it)*ft],Nt=[F[0]+St[0]*_t*1.15,F[1]+Q*_t*.8,F[2]+St[2]*_t*1.15],Wt=[St[0]+3.6*(Nt[0]-R[0])/M,Q+.35+2*(Nt[1]-R[1])/M,St[2]+3.6*(Nt[2]-R[2])/M];s(Nt,Wt,M*(T?.03:.037)/Math.sqrt(l),.5+.34*(Q+1)*(_t/O),v)}}}let b=Ox(r),y=(g,x,M)=>i.riverEnabled?r.bankEdge(g,x)<(x<-3.6?.9:0)+M&&x>-i.riverLength-4:r.bankEdge(g,x)<M&&x>-8;for(let g=0;g<760;g++){d(g);let x=g%2?1:-1,M=g%5<2,v=x*(1.5+58*u()**1.5),S=u(),_=u(),w=u(),A=u(),P=r.noise(.19*v,50+(M?1:0)),E=Math.min(1,Math.max(0,2.2*P-.6));if(S>o*(M?.35+.8*E:.75+.45*E))continue;let T=b(v,M?.12+.6*A:.7+12*A**1.3);if(y(T.x,T.z,.5))continue;let C=_<.36||_>.93?"maple":_<.7?"birch":_<.86?"spruce":"dead",R=(.25+.75*E)*(.3+.7*w),L=(C==="spruce"?1.1:C==="birch"?1.25:.95)+(C==="spruce"?3.3:2.4)*R*(M?.72:1),I=M?.32*u()**2:.05*(u()-.5);l=c*Math.max(.3,Math.min(1,1.15-Math.abs(v)/45))*(M||A<.25?1:.6);let k=M&&g%45===5?.75:I;if(h=Math.min(5,Math.floor(6*(.55*u()+.5*r.noise(.31*v+9,52)))),m(T.x,T.z,L,C,T.nx*k+.06*(u()-.5),T.nz*k+.06*(u()-.5)),!M||A>.7||e)continue;let D=r.top(T.x,T.z),N=L*.009;for(let B=0;B<4;B++){let F=v+(B-1.5)*.16*(.6+u()),{x:O,z:G,nx:K,nz:Q}=r.spot(F),it=r.top(O,G)-.02,ft=r.out(F,it-.1)+.03,_t=.12+.4*u()**2,St=.12*(u()-.5),Nt=[O+K*ft,it-.04,G+Q*ft],Wt=[Nt[0]+Q*St,it-_t,Nt[2]-K*St];f([T.x,D+.03,T.z],Nt,N,N*.7,C),f(Nt,Wt,N*.7,.004,C)}}for(let g=0;g<300;g++){d(3e4+g);let x=g%2?1:-1,M=x*(1.5+62*u()**1.3),v=u(),S=u(),_=u(),w=u();if(v>1.4*o)continue;let A=b(M,.9+4.2*w);if(y(A.x,A.z,.7))continue;let P=S<.5?"maple":S<.75?"birch":"spruce";l=(Math.abs(M)<9?1:Math.abs(M)<18?.6:.3)*c,h=Math.min(5,Math.floor(6*(.55*u()+.5*r.noise(.31*M+9,52)))),m(A.x,A.z,1.5+1.1*_+1.1*w+(P==="spruce"?.5:0),P,.05*(u()-.5),.05*(u()-.5))}l=c;for(let g=0;g<620;g++){d(1e4+g);let x=g%2?1:-1,M=x*(1+42*u()**1.4),v=u(),S=u(),_=u();if(v>.35+.65*o)continue;let w=b(M,-.02+1.5*S**1.6);y(w.x,w.z,.25)||p(w.x,w.z,.12+.24*_)}for(let g=0;g<26;g++){d(2e4+g);let x=(g%2?1:-1)*(4.5+26*u()),M=1.2+2.2*u()**2,{x:v,z:S,nx:_,nz:w}=r.spot(x),A=r.out(x,M);r.out(x,M-.2)-A>.16&&u()<o&&p(v+_*A,S+w*A,.14+.2*u(),M-.03)}}var zx={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},Vx={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},Dp={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},Np=.054,Fp=[0,1,2,3,4,5,6,7].map(n=>[Math.cos(n*.25*Math.PI),Math.sin(n*.25*Math.PI)]);function sr(n,t,e){return 1+(n-1)*Math.min(1,Math.max(0,(e-t)/6))}function Wo(n,t,e){return t*sr(n.opening,n.bankStart,e)}function co(n,t,e,i,r,o=1,c,a=r&&Ir(r),l=Vx[i]){let h=Math.max(n.spacing,zx[i]),u=i==="fungus"&&r?Gx(r):Np,d=i==="fern"||i==="fungus"||i==="grass",s=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,f,p=-1/0;for(let m=0;m<o;m++){let b=Fp[m*3%8],y=m===0?0:Math.max(.16,h)*(.84+Math.floor((m-1)/8)*1.69),g=t+b[0]*y,x=e+b[1]*y,M=n.at(g,x);if(M<u||M>l||i==="fungus"&&n.solid?.[n.cell(g,x)])continue;let v=n.samplePosition(g,x);if(a&&v.z>a.start-h&&v.z<a.end+h&&Math.abs(v.x-Pt)<a.width+h){let R=a.pool;if(i!=="palm"||!R||R.indoor||R.deck<2.8||r?.resortRail||v.z<Gt+R.service+.5||v.z>R.end-.5||Math.abs(v.x-Pt)<R.half+R.deck*.7)continue;let L=v.x>Pt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(L){let I=(R.length-R.service)/L;if(Math.abs((v.z-Gt-R.service)/I%1-.5)*I<1.56)continue}}if(r?.fire&&Math.hypot(v.x-wn.x,v.z-wn.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||c?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<s**2))continue;let S=0,_=0,w=0,A=0;for(let[R,L]of Fp){let I=n.at(g+R*h,x+L*h),k=(I-M)/h;I<-.05||Math.abs(k)>Dp[i]+.51||(S++,w+=k*R,A+=k*L,_+=Math.abs(k))}if(S<(d?5:6))continue;w*=2/S,A*=2/S;let P=Math.hypot(w,A);if(P>Dp[i])continue;let E=Math.exp(-M*(r?.plantLayout==="Waterside"?2.3:1.23)),T=d||r?.plantLayout==="Waterside"?E:.68-.74*Math.abs(.4-E),C=.22*S+.48*T-.4*P-.073*_-.86*y;if(C>p&&(p=C,f={x:v.x,y:M,z:v.z,dx:w,dz:A},m===0&&S===8&&P<.43))break}return f}function Bp(n,t,e,i,r,o,c,a){let l=co(t,e,i,r,o,25,c,a);if(!l||t===n)return l;let h=n.at(l.x,l.z);return h>=Np&&Math.abs(h-l.y)<.2?{...l,y:h}:co(n,l.x,l.z,r,o,25,c,a)}function Up(n,t,e,i){let r=(a,l)=>n.add(t.subarray(a,l),(l-a)/8),o=n.copy();for(let{start:a,end:l}of i.light)r(a,l);i.addFull(o),n.twin=o;let c=0;for(let{start:a,end:l}of i.light)r(c,a),c=l;return r(c,8*e),o}function t0(n,t,e,i){if(i==="Cultivated")return n*.9;let r=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,n+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*n-1))))}var Gx=n=>.054+iu(n)+(n.orreryEnabled&&!n.hardFloor?n.orreryTide:0);function Op(n){if(!Math.round(n.terrainSeed))return"";if(n.region==="Open highlands"){if(n.bed==="Slate"&&n.riverEnabled&&n.waterfallShape==="Split fan")return"stack";if(n.bed==="Marble")return"granite";if(n.bed==="Copper"||n.bed==="Jade")return"terraces";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}if(n.region==="Redwall canyon"){if(n.bed==="Marble")return"salt";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}return n.bed==="Glacial ice"&&(n.region==="Open highlands"||n.region==="Frozen moon")?"ice":""}function zp(n,t,e){let i=Op(n);if(!i)return;let{sin:r,cos:o,PI:c}=Math,a=-.72,l=Math.round(n.terrainSeed)*c*(3-Math.sqrt(5)),h=e?16:40;function u(d,s,f,p,m,b=0){let y=l+3.7*d+1.9*s,g=m.at(-1)?.[0];if(!g)return;let x=Math.min(i==="mesa"?.21:.084,g*.13),M=[[-n.depth-.2,1],...m],v=[];for(let[S,_]of M){let w=b*Math.max(0,S)/g,A=[];for(let E=0;E<h;E++){let T=2*c*E/h,C=r(3*T+y+.17*S)+.67*o(7*T-y),R=.086*C+.029*o(13*T+S*3.4),L=i==="mesa"?.071*r(4*T+2.2*S+y):0,I=_*(1+R+L);A.push([d+w+f*I*o(T),S+x*(r(T+y)+.28*C+.6*o(2*T+.47*S)),s+p*I*r(T)])}let P=.86+.11*o(S*2.1+y);for(let[E,T]of A.entries()){let C=(E+1)%h,R=A[C],L=v[E],I=v[C];R&&(L&&I&&(t(L,T,R,0,P),t(L,R,I,0,P)),S===g&&t([d+w,g,s],R,T,0,1.09))}v=A}}if(i==="stack"){u(a+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let d of[-1,1]){if(i==="ice"||i==="salt"||i==="terraces"){for(let s=0;s<6;s++){let f=l+2.36*s+d,p=.25+s*1.29+.36*o(f),m=a+d*(3.94+.53*r(f)),b=1.99+.29*o(f),y=(i==="ice"?.47:i==="salt"?.12:.27)*(1+.46*r(f));u(m,p,b,b*.69,[[-.15,.84],[y*.57,1.05],[y,1],[y+.24,.69],[y+.28,.54]])}if(i!=="ice")continue}for(let s=0;s<5;s++){let f=l+s*2.31+d,p=a+d*(5.37+s*1.83+.43*r(f)),m=-5.18+1.34*o(f),b=(6.92+1.76*r(f)+.89*o(2*f))*n.rockHeight,y=(2.73+.31*o(f))*n.rockWidth;if(i==="granite")u(p,m,y,y*1.08,[[.1,1.12],[b*.35,1.03],[b*.65,.92],[b*.81,.87],[b*.94,.62],[b,.27]],d*(.36+n.rockTilt));else if(i==="ice")u(p,m,y*.86,y,[[.8,1.15],[b*.67,1],[b*.91,.86],[b,.53]],.79*r(f));else{let g=[[.06,1.11]],x=5+Math.round(1.4*r(f));for(let M=1;M<=x;M++){let v=M===x?1:(M+.21*r(3.83*M+f))/x,S=1.1-v*.31+.067*r(2.9*M+f),_=.051+.027*r(f*2.4+M);g.push([b*(v-.2/x),S-_],[b*v,S])}u(p,m,y,y,g,d*(.5+n.rockTilt))}}}}var yu=eg(Vp(),1);var J9=jt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function Gp(n,t){return(n.maskEyes-.62*Math.max(0,n.maskEyes-1))*(1+.106*n.maskOdd*t)}var Q9=jt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."]});var{defaults:nE,controls:iE,advice:rE}=jt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Hang a storm lantern over the skiff\u2019s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var Hx=Math.PI/180,e0=n=>n.tideYaw*Hx,n0=n=>[n.tideX,(1.79-n.tideDraft)*n.tideWheel,n.tideZ];function Hp(n){return n.jetty?[1.1+.72*n.skiff,.34+1.78*n.skiff]:[0,0]}var Wp={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},gu={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},qp=.47,Xp=n=>[-.72-4.31*n,3.21*n],qc=(n,t,e)=>e>-3.26&&Math.abs(t+.72)<8*n,Zi={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},aE=2*Math.PI/Zi.cams,jp=Zi.roller+Zi.half;var cE=Math.PI/30;var lE=-Math.acos((-Zi.y-jp)/Zi.radius),Wx=Math.hypot(Zi.x,Zi.y+Zi.radius),Yp=Math.sqrt(Wx**2-jp**2);var hE=new Float32Array(28);var pE=jt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...Wp,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var mE=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...gu}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...gu,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var yE=jt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});var qx=jt({frontHeight:[0,"Ice front",0,800,1,"m","Raise a wall of ice behind the falls that runs from horizon to horizon, with a sea at its foot. Zero is off."],frontDistance:[900,"Front distance",80,4e3,10,"m","Set how far away the wall of ice stands. Needs Ice front."],frontFalls:[48,"Falls off the ice",0,160,1,"","Set how many falls pour off the wall, from one horizon to the other. They fall with Gravity."],frontFlow:[1,"Meltwater",0,3,.01,"\xD7","Give the far falls more or less water. Little water leaves thin threads, much water makes wide curtains."],frontJagged:[.6,"Broken ice",0,1,.01,"\xD7","Break the wall into pillars, cracks and teeth, or leave it smooth and worn."],frontMist:[.5,"Mist at the foot",0,1,.01,"\xD7","Let the spray of the far falls gather in banks along the foot of the wall."]}),_E=pn({lock:"Landscape",dials:qx,words:"glacier ice sheet shelf wall melt horizon planet"}),Xx=n=>n.frontHeight>0,bu=n=>Xx(n)&&n.space==="Gorge";function Zx(n){let t=new DataView(n.buffer,n.byteOffset,n.byteLength),e=[],i=0,r=0,o=0;for(;i<n.byteLength;){let l=t.getUint32(i,!0),h=t.getUint32(i+4,!0);e.push({base:r,count:l,start:o,length:h}),r+=l,o+=h,i+=8+l*16+h*2,i+=i%4}let c=new Float32Array(r*8),a=new Uint32Array(o);i=0;for(let{base:l,count:h,start:u,length:d}of e){i+=8;for(let s=0;s<h;s++)for(let f=0;f<8;f++)c[(l+s)*8+f]=t.getInt16(i,!0)/(f<3?8192:f<6?32767:16384),i+=2;for(let s=0;s<d;s++,i+=2)a[u+s]=l+t.getUint16(i,!0);i+=i%4}return Jx(c,e[2]),{meshes:e,vertices:c,indices:a}}function Jx(n,{base:t,count:e}){let i=(r,o,c)=>{let a=Math.min(1,Math.max(0,(-.62-r)/.36));return a*a*(3-2*a)*(.3*(o-.05)+.085*Math.sin(5.2*o+2.1*c+.6)+.075*Math.sin(3.1*c-1.7*o+2)+.04*Math.sin(11*o-6*c)+.03*Math.sin(13*c+4*o))};for(let r=t*8;r<(t+e)*8;r+=8){let[o,c,a,l,h,u]=n.subarray(r,r+6);if(o>=-.62)continue;let d=i(o,c,a),s=.001,f=[i(o+s,c,a),i(o,c+s,a),i(o,c,a+s)].map(y=>(y-d)/s),p=l/(1+f[0]),m=[l-p*f[0],h-p*f[1],u-p*f[2]],b=Math.hypot(...m);n[r]=o+d;for(let y=0;y<3;y++)n[r+3+y]=m[y]/b}}var xu=yu.default instanceof Uint8Array?Zx(yu.default):void 0;function Jp(n){xu=n}function Mu(){if(!xu)throw Error("Landscape scans have not loaded.");return xu}var i0=n=>[n,n,n],Zp=new WeakMap;function vu(n){let t=Zp.get(n);return t||(t=ep(n),Zp.set(n,t)),t}function Kp(n,t){if(Wn(n)!=="landscape")return{draws:[],values:new Float32Array};let e=Mu(),{meshes:i,vertices:r,indices:o}=e,c=Ir(n),a=n.cityBasin>0||n.citySluice>0||Cr(n),l=c&&!a&&vu(e),h=i.map(()=>[]);if(Uo(n)&&!a)return{draws:[],values:new Float32Array};let u=n.region==="Cavern",d=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(n.region),s=Math.round(n.terrainSeed),f=68072+Math.imul(s,2246822507),p=()=>(f=1664525*f+1013904223>>>0,f/4294967296),m=new ti,b=new J,y=new Float32Array(Math.max(...i.map(A=>A.count))*3),g=!0,x=Oo(n);function M(A,P,E,T,C=0,R=0,L=!0,I=0){if(a&&A<5)return;if(c&&!n.foliage&&A>=5){p(),p();return}if(n.oreForge&&A<5&&qc(n.oreForge,P[0],P[2]))return;g&&A<5&&P[2]>-3.8&&n.region!=="Cavern"&&(E=[E[0]*n.rockWidth,E[1]*n.rockHeight,E[2]*n.rockWidth],R+=Math.sign(P[0])*n.rockTilt*.5);let k=x&&L&&A>0&&A<5&&typeof P[1]=="number"&&Qd(P[0],P[1],P[2],...E);k&&(C*=.2,R*=.2);let D=i[A];if(m.makeRotationFromEuler(new Io(C,T,R,"YXZ")).scale(b.fromArray(E)).setPosition(P[0],typeof P[1]=="number"?P[1]:0,P[2]),k||typeof P[1]!="number"){let G=m.elements,K=1/0,Q=-1/0;for(let it=0;it<D.count;it++){let ft=(D.base+it)*8,_t=G[1]*r[ft]+G[5]*r[ft+1]+G[9]*r[ft+2];K=Math.min(K,_t),Q=Math.max(Q,_t)}G[13]=typeof P[1]=="number"?Math.min(P[1],-K-.34*(Q-K)):-n.depth-Q+Math.min(n.depth*.74,(Q-K)*(1-P[1].embed))}let N=.74+p()*.45,B=p()*6.28;if(A<5&&c&&l){let G=l.get(D.start).clone().applyMatrix4(m);if(G.max.x>Pt-c.width&&G.min.x<Pt+c.width&&G.max.z>c.start&&G.min.z<c.end)return}let F=m.elements,O=A===0?3:A<5?5:A<7?7:A<9?8:9;if(h[A].push(F[0],F[4],F[8],F[12],F[1],F[5],F[9],F[13],F[2],F[6],F[10],F[14],O,I,N,B),!(O>5||!L)){for(let G=0;G<D.count;G++)b.fromArray(r,(D.base+G)*8).applyMatrix4(m).toArray(y,G*3);t.addIndexed(y,o,D.base,D.start,D.length)}}let v=(A,P)=>Wo(n,A,P);{for(let A of[-1,1]){for(let P=0;P<4;P++){let E=P===0&&n.region==="Power station"?-6.6:-4.65+P*3.64,T=d?1.4:3.3+p()*1.85;M(0,[v(A*(5.95+p()*.56)-.64,E),T*.57-.65,E],[2.25,T*.76,1.68],-A*1.56+p()*.3,0,A*.14)}for(let P=0;P<22;P++){let E=P*.56-3.6,T=v(A*(4.02+p()*.94+Math.sin(E)*.4)-.56,E);if(n.fire&&Math.hypot(wn.x-T,wn.z-E)<2.6)continue;let C=.52+p()**2*1.16;M(1+P%4,[T,C*.24-.13,E],[C,C*.74,C],p()*6.28,p()*.45)}}if(n.region!=="Mud flats"||n.flow>0){let A=n.region==="Power station"?-6.62:-4.62;for(let P=0;P<4;P++)M(0,[-4.9+P*2.84,2.55,A],[1.43,2.74,1.27],.04*P)}if((n.region!=="Mud flats"||n.flow>0)&&M(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),s)for(let A of[-1,1]){let P=2.6+p()*4.6,E=2.8+p()*1.1;for(let T=0;T<4;T++){let C=P+(p()-.5)*3.6,R=v(-.6+A*(E+p()-.5),C),L=(T===0?1.25:.3+p()*.55)*(.6+p()*.6);M(T+1,[R,-L*p()*.8,C],[L,L*.72,L*1.16],p()*6.28)}}else{M(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),M(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),M(1,[u?3.64:1.88,u?-.65:-.16,3.33],[.68,.55,.61],1.9),M(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),M(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let A of[-1,1])M(2,[A<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],A*2.43)}for(let A=0;A<45;A++){let P=p()*7-4,E=1+p()*10,T=.12+p()*.31;M(2,[P,{embed:.27+p()*.29},E],i0(T),A*3.8)}}g=!1;let S=n.shelter==="Deep cave"||n.shelter==="Landscape"&&u;if(n.fire||S||n.shelter==="Rock shelter"){let{x:A,y:P,z:E}=wn;M(3,[A-.75,P-1.14,E-.04],[2.22,.99,1.96],1.67),(S||n.shelter==="Rock shelter")&&(M(0,[A-1.15,P+1.06,E-2.4],[1.62,1.64,.88],.42),M(0,[A-2.6,P+1.08,E-.1],[2.11,1.8,.86],1.55),S&&M(2,[A-2.61,P-.26,E+.45],[1.28,.57,.91],1.8))}{for(let A of[-1,1])for(let P=0;P<4;P++){let E=7.85+P*.43,T=A*(2.98+P*.23)-.6,C=v(T,E);M(2,[C,-.24,E],i0(.94),P*2.21);let R=co(t,C,E,"fern",n,17,void 0,c);R&&M(5,[R.x,R.y-.11,R.z],i0(1.47+P*.25),P*1.61,.26,A*.28,!1,-.14-.23*P)}for(let A=0;A<235;A++){let P=A%2===0?-1:1,E=p()*13-3.86,T=n.plantLayout==="Waterside"?2.44:2.91,C=n.plantLayout==="Waterside"?1.6:2.11,R=v(-.61+P*(T+p()*C),E),L=A%5===0,I=co(t,R,E,L?"shrub":"fern",n,5,void 0,c);if(!I)continue;let k=L?7+A%2:A%4===0?9:5+Math.floor(p()*2),D=(L?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*I.y)),N=t0(p()*.97,I.x,I.z,n.plantLayout);M(k,[I.x,I.y-.094*D,I.z],i0(D),A*2.4,-.16*I.dz,.12*P+.18*I.dx,!1,N)}for(let A of[-1,1])for(let P=0;P<15;P++){let E=p()*9-5.3,T=v(A*(4.62+p()*1.32)-.75,E),C=co(t,T,E,"shrub",n,9,void 0,c);C&&M(7+P%2,[C.x,C.y-.17,C.z],i0(.9+p()*1.04),p()*6.28,.06,A*.3,!1,p()*.85)}}let _=[],w=[];for(let[A,P]of h.entries())P.length&&(_.push({...i[A],first:w.length/16,instances:P.length/16,plant:A>=5}),w.push(...P));return{draws:_,values:new Float32Array(w)}}var uC=64*512;var Su=(n,t,e,i,r)=>Math.max(n,t,e)<i||Math.min(n,t,e)>r;function Xc(n,t,{parts:e}){let i=new Uint32Array(n.heights.length),r=.9*n.spacing,o=(h,u,d)=>Math.max(Math.sqrt(h*h+d*d)/r,Math.abs(u)/(.9*.4)),c=!1,a=(h,u,d)=>{let s=n.cell(h,d),f=Math.floor((u- -1.2)/.4);s<0||f<0||f>31||(i[s]|=1<<f,c=!0)},l=(h,u,d,s,f,p,m,b,y)=>{if(Su(h,s,m,-14.5,14.5)||Su(d,p,y,-14.5,14.5)||Su(u,f,b,-1.2,-1.2+32*.4))return;let g=Math.max(h,s,m)-Math.min(h,s,m),x=Math.max(d,p,y)-Math.min(d,p,y);if(g*g+x*x<r*r&&Math.max(u,f,b)-Math.min(u,f,b)<.9*.4)return a(h,u,d),a(s,f,p),a(m,b,y);let M=o(s-h,f-u,p-d),v=o(m-s,b-f,y-p),S=o(h-m,u-b,d-y);if(M>v||S>v)return l(s,f,p,m,b,y,h,u,d);if(v>24){let A=(s+m)/2,P=(f+b)/2,E=(p+y)/2;l(h,u,d,s,f,p,A,P,E),l(h,u,d,A,P,E,m,b,y);return}let _=Math.ceil(M)||1,w=Math.ceil(S)||1;for(let A=0;A<=_;A++)for(let P=0;P<=w*(1-A/_);P++){let E=A/_,T=P/w;a(h+E*(s-h)+T*(m-h),u+E*(f-u)+T*(b-u),d+E*(p-d)+T*(y-d))}};for(let[h,u]of e)for(let d=8*h;d<8*u;d+=24){let s=t[d+6];s===0||s===4||l(t[d],t[d+1],t[d+2],t[d+8],t[d+9],t[d+10],t[d+16],t[d+17],t[d+18])}return c?i:void 0}var qo=class{constructor(t,e){this.parts=t;this.known=e}parts;known;get city(){return this.parts.city}get close(){return this.parts.close}get space(){return typeof this.known=="function"&&(this.known={cells:this.known()}),this.known.cells}};var t1=jt({iceColumn:[0,"Ice column",0,1,.01,"\xD7","Build a hollow column of joined icicles around the falls. The water keeps running inside. It grows with Frozen fraction and Cold exposure."],iceCone:[0,"Frozen spray",0,1,.01,"\xD7","Pile up the spray that freezes under the falls. At full height the cone reaches most of the way to the lip. It grows with Frozen fraction and Cold exposure."],iceConeWidth:[1,"Cone width",.5,2,.01,"\xD7","Spread the cone of frozen spray, or keep it steep and narrow. Needs Frozen spray."],iceSeeps:[0,"Rock icicles",0,1,.01,"\xD7","Hang rows of thick icicles where water seeps out of the rock beside the falls."]}),bC=pn({lock:"Liquid",dials:t1});var $p=new WeakMap,yC=["freeze","airTemp","iceHours","iceGrowth","iceGlaze","iceRidge","icicles","frost","wind",...Object.keys(t1.defaults)];var Qp=new WeakMap;function _u(n,t){let e=Qp.get(n),i=$p.get(n);e&&Qp.set(t,e),i&&$p.set(t,i)}var n1=new WeakSet;function i1(n){if(Object.isFrozen(n))return wu(n);let t=Object.create(n);return n1.add(t),ou(n,t),nu(n,t),_u(n,t),t}var e1;function Kx(n){let t={},e=n;for(;!e1&&n1.has(e);)e=Object.getPrototypeOf(e);for(let i of e1??Object.keys(e)){let r=n[i];(r!==void 0||i in n)&&(t[i]=r)}return t}function wu(n){let t=Kx(n);return ou(n,t),nu(n,t),_u(n,t),$a.set(t,Hc(n)),t}var r0=24,me=256,Au=160,Gs=.05,jc=-5,Tu=-7,lo=80,Ji=.125,Hs=-6,Xo=-4;var Yc=class n{branches;vines;face;footing;behind;bare;rocks;trunks;heights=new Float32Array(me*me);solid;buildings;twin;plants;dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,i=r0,r=2.4,o=!1){this.dx=i/me,this.origin=r0/2/this.dx,this.heights.fill(-r),o&&(this.face=new Float32Array(Au*Au).fill(-1),this.footing=new Float32Array(lo*lo).fill(-1)),this.add(t,e)}copy(){let t=new n(new Float32Array,0,this.dx*me,0);return t.heights.set(this.heights),t.footing=this.footing?.slice(),t.branches=this.branches,t.vines=this.vines,t.solid=this.solid,t.buildings=this.buildings,t.plants=this.plants,t.trunks=this.trunks,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let i=0;i<e*8;i+=24){let r=t[i+6];r!==0&&r!==4||this.triangle(t,i,i+8,i+16)}}addIndexed(t,e,i,r,o){this.ridges=void 0,this.bed=void 0;for(let c=r;c<r+o;c+=3)this.triangle(t,(e[c]-i)*3,(e[c+1]-i)*3,(e[c+2]-i)*3)}triangle(t,e,i,r){let o=t[e],c=t[e+1],a=t[e+2],l=t[i],h=t[i+1],u=t[i+2],d=t[r],s=t[r+1],f=t[r+2];this.face&&Math.min(o,l,d)<3&&Math.max(o,l,d)>jc&&Math.min(a,u,f)<1&&Math.max(a,u,f)>-3.2&&Math.max(c,h,s)<4&&Math.max(c,h,s)>0&&this.raster(this.face,Au,(o-jc)/Gs,c,(a-c-Tu)/Gs,(l-jc)/Gs,h,(u-h-Tu)/Gs,(d-jc)/Gs,s,(f-s-Tu)/Gs),this.footing&&Math.max(c,h,s)>0&&Math.min(o,l,d)<Hs+lo*Ji&&Math.max(o,l,d)>Hs&&Math.min(a,u,f)<Xo+lo*Ji&&Math.max(a,u,f)>Xo&&this.raster(this.footing,lo,(o-Hs)/Ji,c,(a-Xo)/Ji,(l-Hs)/Ji,h,(u-Xo)/Ji,(d-Hs)/Ji,s,(f-Xo)/Ji),this.raster(this.heights,me,o/this.dx+me/2,c,a/this.dx+this.origin,l/this.dx+me/2,h,u/this.dx+this.origin,d/this.dx+me/2,s,f/this.dx+this.origin,this.twin?.heights)}raster(t,e,i,r,o,c,a,l,h,u,d,s){let f=Math.max(0,Math.ceil(Math.min(i,c,h))),p=Math.min(e-1,Math.max(i,c,h));if(f>p)return;let m=Math.max(0,Math.ceil(Math.min(o,l,d))),b=Math.min(e-1,Math.max(o,l,d));if(m>b)return;let y=(c-i)*(d-o)-(l-o)*(h-i);if(!(Math.abs(y)<1e-8))for(let g=m;g<=b;g++)for(let x=f;x<=p;x++){let M=((x-i)*(d-o)-(g-o)*(h-i))/y,v=((c-i)*(g-o)-(l-o)*(x-i))/y;if(M<0||v<0||M+v>1)continue;let S=g*e+x,_=r+M*(a-r)+v*(u-r);t[S]=Math.max(t[S],_),s&&(s[S]=Math.max(s[S],_))}}cell(t,e){let i=Math.round(t/this.dx)+me/2,r=Math.round(e/this.dx+this.origin);return i<0||r<0||i>=me||r>=me?-1:i+r*me}at(t,e){let i=this.cell(t,e);return i<0?-2.4:this.heights[i]}footprint(t,e,i,r,o=!1){if(o&&!this.solid)return-1/0;let c=Math.max(0,Math.round((t-i)/this.dx)+me/2),a=Math.min(me-1,Math.round((t+i)/this.dx)+me/2),l=Math.max(0,Math.round((e-r)/this.dx+this.origin)),h=Math.min(me-1,Math.round((e+r)/this.dx+this.origin)),{heights:u,solid:d}=this,s=-1/0;for(let f=l;f<=h;f++)for(let p=f*me+c,m=f*me+a;p<=m;p++){if(d?.[p])return 1/0;!o&&u[p]>s&&(s=u[p])}return s}onBank(t,e){if(!this.footing)return!1;let i=Math.floor((t-Hs)/Ji),r=Math.floor((e-Xo)/Ji),o=Math.floor((e+.07-Xo)/Ji)+1;if(i<0||i+1>=lo||r<0||o>=lo)return!0;for(let c=r;c<=o;c++){let a=i+c*lo;if(this.footing[a]>0||this.footing[a+1]>0)return!0}return!1}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let r=this.heights;for(let o=0;o<r.length;o++){let c=o%me<me-1?o+1:o,a=o<r.length-me?me:0;e[o]=Math.min(0,Math.max(r[o]??0,r[c]??0,r[o+a]??0,r[c+a]??0))}}let i=this.dx*(t?1.8:2.4);for(let r=0;r<me;r++){let o=me*r;for(let c=o+1;c<o+me;c++)e[c]=Math.max(e[c],e[c-1]-i);for(let c=o+me-2;c>=o;c--)e[c]=Math.max(e[c],e[c+1]-i)}for(let r=me;r<e.length;r++)e[r]=Math.max(e[r],e[r-me]-i);for(let r=e.length-me-1;r>=0;r--)e[r]=Math.max(e[r],e[r+me]-i);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,i,r){let o=e/this.dx+me/2-r,c=i/this.dx+this.origin-r,a=Math.max(0,Math.min(me-1,o)),l=Math.max(0,Math.min(me-1,c)),h=Math.min(me-2,Math.floor(a)),u=Math.min(me-2,Math.floor(l)),d=a-h,s=l-u,f=h+u*me,p=t[f]*(1-d)+t[f+1]*d,m=t[f+me]*(1-d)+t[f+me+1]*d;return p*(1-s)+m*s-(Math.abs(o-a)+Math.abs(c-l))*2.4*this.dx}normal(t,e){return new J(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var $x=.1,Qx=2.4,tM=.5;function r1(n,t,e){let{heights:i,spacing:r}=n,o=new Uint8Array(i.length),c=new Int16Array(i.length),a=r*Math.sqrt(i.length),l=!1,h=(u,d)=>{let s=u<0?0:d-i[u];s>$x&&s<Qx&&(o[u]=1,l=!0)};for(let u=0;u<8*e;u+=24){let d=t[u+6];if(d===0||d===4)continue;let s=t[u],f=t[u+1],p=t[u+2],m=t[u+8]-s,b=t[u+9]-f,y=t[u+10]-p,g=t[u+16]-s,x=t[u+17]-f,M=t[u+18]-p,v=Math.max(-r0/2,p+Math.min(0,y,M)),S=Math.min(a-r0/2,p+Math.max(0,y,M));if(v>S)continue;let _=y*g-m*M,w=Math.max(Math.abs(m),Math.abs(b),Math.abs(y)),A=Math.max(Math.abs(g),Math.abs(x),Math.abs(M));if(d>1&&Math.abs(_)<r*Math.max(w,A)){let C=Math.ceil(w/(.6*r)),R=Math.ceil(A/(.6*r));for(let L=0;L<=C;L++)for(let I=0;I<=R*(1-L/C);I++){let k=L/C,D=I/R;h(n.cell(s+k*m+D*g,p+k*y+D*M),f+k*b+D*x)}}if(Math.abs(_)<1e-9)continue;let P=Math.sign(t[u+4]+t[u+12]+t[u+20]),E=n.samplePosition(Math.max(-a/2,s+Math.min(0,m,g)),v),T=Math.min(a/2,s+Math.max(0,m,g));for(let C=E.z;C<=S;C+=r)for(let R=E.x;R<=T;R+=r){let L=R+.0137*r-s,I=C+.0071*r-p,k=(I*g-L*M)/_,D=(L*y-I*m)/_;if(k<0||D<0||k+D>1)continue;let N=n.cell(R,C),B=f+k*b+D*x;h(N,B),N>=0&&B>i[N]+tM&&(c[N]+=P)}}if(l){for(let[u,d]of c.entries())d>0&&(o[u]=1);return o}}var qs=384,o1=6,Ws=.025;var kC=20*qs,DC=10*qs,FC=12*qs;function s1(n,t){let e=Math.floor(t/qs),i=new Float32Array(e*o1);for(let r=0;r<e;r++){let o=r*qs*8,c=1/0,a=1/0,l=1/0,h=-1/0,u=-1/0,d=-1/0;for(let f=o;f<o+qs*8;f+=8){if(n[f+6]!==0&&!Cp(n[f+6])||n[f+7]<0){c=1/0;break}let p=n[f],m=n[f+1],b=n[f+2];c=Math.min(c,p),a=Math.min(a,m),l=Math.min(l,b),h=Math.max(h,p),u=Math.max(u,m),d=Math.max(d,b)}if(c>h)continue;let s=r*o1;i[s]=c-Ws,i[s+1]=a-Ws,i[s+2]=l-Ws,i[s+3]=h+Ws,i[s+4]=u+Ws,i[s+5]=d+Ws}return i}var eM=["Forest river","Tiled canal","Industrial canal","Underground river","Aqueduct","Liminal corridor"],nM=["Rock ledge","Concrete spillway","Steel floodgate","Round tunnel","Roman arch","Drain pipes","Infinity edge","Open air"];var OC=pn({lock:"Falls & river",words:"waterway headworks source entrance match river canal",choices:{waterwaySource:["Match","Upstream style",["Match",...eM],"Match the destination or choose the banks of the upstream river. Direct feed hides the river."],waterwayEntry:["Match","Waterfall entrance",["Match",...nM],"Match the destination or choose the structure at the lip of the waterfall."]}}),a1={Gorge:["Forest river","Rock ledge"],Riveria:["Tiled canal","Infinity edge"],"Liminal Spaces":["Liminal corridor","Concrete spillway"],Lake:["Forest river","Open air"],"Industrial basin":["Industrial canal","Steel floodgate"],"Flooded ruins":["Aqueduct","Roman arch"],Cavern:["Underground river","Round tunnel"]};function iM(n){return n.hallBays&&!n.hallBypass?"Liminal Spaces":n.resortEnabled?n.resortRail>0&&!n.resortShades?"Industrial basin":"Riveria":n.region==="Lake cliff"?"Lake":n.region==="Ancient ruins"?"Flooded ruins":n.region==="Cavern"?"Cavern":"Gorge"}function Pu(n){let t=iM(n),e={source:n.riverEnabled?n.waterwaySource:"Hidden",entry:n.waterwayEntry,destination:t};return Wn(n)==="landscape"&&(t==="Liminal Spaces"||n.resortEnabled)&&(e.fit=t==="Liminal Spaces"&&n.hallCut===1?"room":"banks"),e}function Eu(n){let[t,e]=n.fit?a1.Gorge:a1[n.destination];return{source:n.source==="Match"?t:n.source,entry:n.entry==="Match"?e:n.entry,destination:n.destination}}function c1(n,t){return An((e,i,r,o,c)=>n(e,i,r,t,c))}var o0=1,rM=2,oM=3,sM=100,Dr=101,Xs=102,Cu=103,Ru=104,Zc=106,Lu=114,s0=115;function a0(n){return n.riverEnabled&&Eu(Pu(n)).source==="Forest river"&&Wn(n)==="landscape"}function Iu(n,t){let{source:e,entry:i}=Eu(Pu(n)),r=Wn(n)!=="landscape",o=e!=="Hidden";if(!o&&n.waterwayEntry==="Match"||a0(n)&&i==="Rock ledge")return;let{block:c,face:a}=c1(t,5.1875),l=[-1,1];if(o&&!a0(n)){let{block:f,face:p}=c1(t,5.15625),m=e==="Liminal corridor",b=e==="Industrial canal",y=e==="Forest river",g=e==="Underground river",x=e==="Aqueduct",M=m?sM:b||x?Dr:g||y?o0:Lu;for(let v=0;v<60;v++){let S=-(v+.5)/60,_=1/60;f(0,-1.42,S,2.15,.48,_,M),(m||g)&&f(0,g?2.9+.18*Math.sin(v):2.6,S,3.4,.42,_,M);for(let w of l){let A=Math.sin(v*8.31+w*3.9),P=m||g?2.9:y?.42+A*.23:b?.72:.39;if(f(w*1.32,(P-1.65)/2,S,.66,P+1.65,_,M),m)f(w*.98,.49,S,.05,.14,_,Zc),v%10<6&&f(w*.87,2.35,S,.07,.08,_,Ru);else if(g)f(w*1.06,1.4+A,S,.23+A*.18,1.92,_,o0);else if(y){if(f(w*2,-.11,S,1.6,.8+.3*A,_,o0),v%5===w+1){let E=w*(1.95+.35*A);f(E,.76,S,.1,1.24,.008,oM);for(let T=0;T<7;T++){let C=.74+(.37+A*.12)*T,R=(L,I)=>{let k=L*Math.PI/8+T+A,D=(.72-T*.073)*I*(L%2?1:.65);return[E+D*Math.cos(k),C+.86*(1-I)-D*.17,S+D*Math.sin(k)/15]};for(let L=0;L<16;L++)p(R(L,1),R(L,.04),R(L+1,.04),R(L+1,1),rM)}}}else f(w*1.32,P+.055,S,.74,.11,_,b?Xs:x?Dr:s0),x&&!(v%6)&&(f(w*1.35,.79,S,.39,.71,.026,Dr),f(w*1.35,1.16,S,.47,.11,.034,s0)),b&&(f(w*1.23,1.48,S,.07,.064,_,Zc),v%4||f(w*1.23,1.15,S,.07,.72,.006,Xs))}if(r&&!x&&v%12===8)for(let w of l)f(w*1.28,-4.9,S,.49,9.8,.055,M);if(x){let w=Math.PI*((v%12+.5)/12),A=Math.sin(w)**.5*5;f(0,-4.25-A/2,S,3.15,8.5-A,_,Dr)}}f(0,-.4,-1,3.3,1.8,.012,M)}let h=i==="Infinity edge",u=i==="Rock ledge",d=i==="Steel floodgate",s=u?o0:d?Cu:h?Lu:Dr;if(i!=="Open air"){if(r&&(c(0,-3.91,-.71,3.4,7.26,1.33,s),n.resortEnabled))for(let f of l)for(let p=0;p<3;p++){let m=5.9-p*1.55,b=f*(2.26+p*1.12);c(b,m/2-6.6,-1.23,1.12,m+.4,2.18,Lu),c(b,m-6.33,-1.23,1.15,.14,2.24,s0)}if(c(0,-.23,-.23,2.86,.31,.56,s),h)c(0,-.089,-.04,3.1,.067,.25,s0),c(0,-.158,.066,3,.046,.06,Ru);else if(u)for(let f=0;f<15;f++){let p=.76+.54*Math.sin(f*23);c((f-7)/5,-.13-p/2,-.11,.23,p,.42,o0)}else if(d||i==="Concrete spillway"){for(let f of l)c(f*1.28,.12,-.48,.56,d?3.86:1.69,1.1,s),c(f*1.28,.12,.08,.18,d?3.76:1.63,.052,d?Zc:Xs);if(d){c(0,1.96,-.38,3.31,.28,1.04,Xs),c(0,1.19,-.22,2.12,1.28,.23,Cu);for(let f=-4;f<=4;f++)c(f/5,1.22,-.07,.045,1.23,.17,Xs);c(0,.58,-.04,2.2,.13,.15,Zc)}else for(let f=0;f<5;f++)c(0,-.46-f*.34,.02+f*.07,3,.16,.3,Dr)}else{let f=i==="Drain pipes",p=i==="Roman arch",m=f?3:1,b=f?.66:p?1.42:1.86,y=p?.9:.03;if(p)for(let g of l)c(g*1.15,0,-.34,.3,1.9,.8,Dr),c(g*1.15,y,-.34,.48,.19,.94,s0);for(let g=0;g<m;g++){let x=(g*2+1)/m-1,M=f?20:32,v=(S,_,w)=>{let A=S*Math.PI*(p?1:2)/M;return[x+_/m*Math.cos(A),y+_*b*Math.sin(A),w]};for(let S=0;S<M;S++){let _=p&&S%2?1.15:1.19,w=f?.21:.09,A=p?Dr:Xs;a(v(S,1,w),v(S,_,w),v(S+1,_,w),v(S+1,1,w),A);for(let P of[1,_]){let E=P===1?S+1:S,T=S+S+1-E;a(v(E,P,w),v(E,P,-1.4),v(T,P,-1.4),v(T,P,w),p?Dr:Cu)}p||a(v(S,1,-.25),v(S+1,1,-.25),v(S+1,1,-.31),v(S,1,-.31),Ru)}}}}}var aM={region:"Open highlands",shelter:"Open bank",sideJets:0,slideRun:0,frontHeight:0,mangroves:0,mossCover:0,lichen:0,vineDrop:0,foliage:!1,palms:0,redwoods:0,poppies:0,fungi:0,tendrils:0,spores:0,rocks:"",deer:"",xmasTrees:"",fire:!1,altar:!1,cityBasin:0,citySluice:0,cityTowers:0,cityWorks:0,citySigns:0,cityPipes:0,outfallCount:0,barrelCount:0,oreForge:0,maskScale:0,palaceHeight:0,signalTower:0,tideWheel:0,jetty:0,skiff:0,rainTemple:0,twinShrines:0,roundLookout:0,stoneGateway:0,courtWalls:0,courtRing:0,causeway:0,chacMool:0,relicGate:0,relicBays:0,relicIbis:0,relicSteps:0,relicGauge:0,relicDial:0,machineIris:0,machineHoist:0,machinePylons:0,machineRobot:0,machineHull:0,machineRibs:0,machinePods:0,machineArms:0,machineBays:0,machineCrew:0,machineLab:0,machineCables:0,machineWeld:0,machineCranes:0},l1=new WeakSet;function Jc(n){if(Wn(n)==="landscape"||l1.has(n))return n;let t=Object.assign(i1(n),aM);return l1.add(t),t}var cM=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function h1(n,t){let r=(l,h,u,d,s,f,p=1)=>{let m=Math.min(.12,u*.32),b=Math.min(m*.32,(f-s)*.2);function y(v,S,_=1){let w=(u-S)*_,A=(d-S)*_,P=m*_;return[[l-w+P,v,h+A],[l+w-P,v,h+A],[l+w,v,h+A-P],[l+w,v,h-A+P],[l+w-P,v,h-A],[l-w+P,v,h-A],[l-w,v,h-A+P],[l-w,v,h+A-P]]}let g=y(s,0),x=y(f-b,0,p),M=y(f,b,p);for(let[v,S]of cM)t(g[v],g[S],x[S],4,.67),t(g[v],x[S],x[v],4,.67),t(x[v],x[S],M[S],4,.88),t(x[v],M[S],M[v],4,.88),t([l,f,h],M[v],M[S],4,.92),t([l,s,h],g[S],g[v],4,.56)};if(r(-.52,3.14,1.34,.94,-n.depth-.2,.28),r(-.52,3.14,1.21,.81,.28,.41),r(-.52,3.14,1.03,.6,.41,1.33),r(-.52,3.14,1.11,.66,1.33,1.4),r(-.52,3.14,1.22,.74,1.4,1.56),n.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;r(h,2.56,.13,.14,.26,1.96),r(h,2.56,.16,.17,1.96,2.05)}return}function o(l,h,u,d,s){let f=(m,b,y)=>[-.52+Math.cos(b)*m,l+Math.sin(b)*m,y];function p(m,b,y,g,x){t(m,b,y,4,x),t(m,y,g,4,x)}for(let m=0;m<s;m++){let b=m*d/s,y=(m+1)*d/s,g=2.744,x=2.394,M=w=>f(u,w,g-.033),v=w=>f(h,w,g-.033),S=w=>f(h+.035,w,g),_=w=>f(u-.04,w,g);p(S(b),_(b),_(y),S(y),m%2?.75:.87),p(v(b),S(b),S(y),v(y),.89),p(_(b),M(b),M(y),_(y),.97),p(f(u,b,x),f(u,y,x),M(y),M(b),.83),p(f(h,y,x),f(h,b,x),v(b),v(y),.52),p(f(u,b,x),f(h,b,x),f(h,y,x),f(u,y,x),.63)}}let c=n.altarForm==="Twin spires",a=n.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;r(h,2.56,.245,.242,.255,.53),r(h,2.56,.21,.201,.53,.65),r(h,2.56,.17,.184,.65,1.66),r(h,2.56,.227,.218,1.66,1.79);let u=-.52+l*.766;r(u,3.717,.081,.106,.405,1.33),r(u,3.726,.116,.122,.41,.498),r(u,3.726,.116,.122,1.238,1.33),!a&&(c?(r(h,2.56,.17,.171,1.79,2.495,.72),r(h,2.56,.141,.144,2.495,2.59),r(h,2.56,.129,.131,2.59,2.982,.054),r(-.52+l*.68,2.59,.17,.16,1.56,1.889),r(-.52+l*.68,2.59,.181,.171,1.889,1.965),r(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(r(h,2.56,.154,.15,1.79,2.536),r(h,2.56,.239,.212,2.536,2.65)))}a?(o(1.79,.93,1.251,Math.PI,21),r(-.52,2.56,.135,.23,2.717,3.112,1.25)):c||(o(2.102,.362,.553,2*Math.PI,28),r(-.52,2.56,1.358,.229,2.65,2.783),r(-.52,2.56,1.201,.218,2.783,2.885),r(-.52,2.56,.51,.205,2.885,2.997,.64))}var c0=new J(0,1,0),jo=(n,t,e,i=0)=>Math.round(8*t)|Math.min(63,e)<<8|n<<14|i;function u1(n,t,e){let i=[];return n.map((r,o)=>{let{joints:c,prop:a,root:l,priority:h,phase:u}=r,d=Math.floor(u*4294967296),s=()=>(d=Math.imul(d,1664525)+1013904223>>>0,d/4294967296);new ku(e,o,s,t,i).grow(r),e.close();let{p,n:m}=c[0],b=c.flatMap(({depth:x,gate:M,mass:v,parent:S},_)=>_&&c[S].children[1]===_?[x-1|M<<5|v<<11]:[]),y=Math.max(...c.map(x=>x.depth));return{x:p.x,y:p.y,z:p.z,nx:m.x,ny:m.y,nz:m.z,prop:a,root:l,priority:h,phase:u,depth:y,forks:Uint16Array.from(b)}})}var ku=class{constructor(t,e,i,r,o){this.parts=t;this.id=e;this.rand=i;this.preview=r;this.flowers=o}parts;id;rand;preview;flowers;faces=[];grow({joints:t,stem:e,root:i,phase:r}){let{preview:o}=this,c=t[0],a=e.length>0,l=t.map((g,x)=>(i?.0088:.0036)*Math.sqrt(g.mass)*(.8+.36*r)*(!x&&!a?.34:g.children.length?1:.3)),h=(g,x)=>g.p.clone().addScaledVector(g.n,(i?.4:.7)*x+g.lift),u=t.map((g,x)=>x||a?h(g,l[x]):g.p.clone().addScaledVector(g.n,-1.13*l[0])),d=t.map(()=>0);for(let g=t.length-1;g>0;g--)d[t[g].parent]=Math.max(d[t[g].parent],1+d[g]);let s=e.map((g,x)=>({at:g,p:h(g,l[0]*(i?.7:1.1)),r:x+1===e.length?.3*l[0]:l[0]*(i?.75:1.1)})),f=s.at(-1);f&&f.p.addScaledVector(f.at.n,-1.6*f.r);let p=s[0]?.p??u[0].clone().addScaledVector(c.n,-.05),m=t.map((g,x)=>u[g.children[0]??x].clone().sub(g.parent<0?p:u[g.parent]).normalize()),b=d.map(g=>Math.exp(-.42*g)),y=t.map(({gate:g})=>g?g+1:0);if(!i)for(let[g,x]of t.entries())g&&this.bloom(u[g],m[g],x,d[g],1-.62*b[g],jo(this.id,x.depth,y[g],Bc));for(let[g,x]of s.entries()){let M=s[g-1]??{at:c,p:u[0],r:l[0]},v=s[g+1]?.p??x.p,S=s[g-2]?.p??(g?u[0]:u[c.children[0]]),_=x.p.clone().sub(S).normalize(),w=v.clone().sub(M.p).normalize(),A=jo(this.id,g/10,0);this.wood(M.p,x.p,M.r,x.r,g?_:m[0].clone().negate(),w,M.at.n,x.at.n,1,A,i?2:1,i);let P=i?.4*(1-g/e.length):0;this.leaves(x.p,w.clone().negate(),x.at.n,g,i?.8:1.05,P,jo(this.id,1+g/10,0,i?bp:0),i?1:.6)}for(let g=1;g<t.length;g++){let x=t[g],M=x.parent,v=t[M],S=v.children[1]===g,_=u[M],w=u[g],A=w.clone().sub(_).normalize(),P=jo(this.id,x.depth-1,x.gate),E=S?Math.min(l[M],l[g]*1.13):l[M];this.wood(_,w,E,l[g],S?A.addScaledVector(m[M],.7).normalize():m[M],m[g],v.n,x.n,Math.min(1,(i?.5:0)+d[g]/9),P,i?x.mass>5?2:1:x.mass>6?1:0,i);let T=jo(this.id,x.depth,y[g]);if(x.hold&&this.holdfast(x,w,x.hold,l[g],T),!i){let C=b[g],R=1-.62*C;this.leaves(w,m[g],x.n,g,R,C,T,1),o||this.leaves(_.clone().lerp(w,.5).addScaledVector(x.n,.004),m[g],x.n,g+1,.82*R,C,jo(this.id,x.depth-.5,y[g]),.8,!0)}x.lee&&this.parts.shade(x.lee,T)}a&&c.lee&&this.parts.shade(c.lee,jo(this.id,0,0))}wood(t,e,i,r,o,c,a,l,h,u,d,s){for(let f=0;f<=(this.preview?0:d);f++){let p=f?.62-.14*f:1;this.parts.wood(t,e,i*p,r*p,o,c,a,l,[h,f/3,this.id*.618%1,+s],u)}}leaves(t,e,i,r,o,c,a,l,h=!1){let{rand:u}=this,d=e.clone().cross(i).normalize();for(let s of[1,-1]){let[f,p,m,b,y,g]=[u(),u(),u(),u(),u(),u()];if(y>l)continue;let x=(.12+.085*f)*o,M=x*(.45+.5*p),v=d.clone().multiplyScalar(s*(r%2?.55:.95)).addScaledVector(i,.32+.4*m).addScaledVector(c0,.3-.35*b+.4*c).addScaledVector(e,r%2?.45:.05).normalize().multiplyScalar(M),S=d.clone().multiplyScalar(s*(.3+.55*b)).addScaledVector(c0,1.15*c-.9+.35*(p-.5)).addScaledVector(i,.06+.24*g+.3*c).normalize();if(this.covers(t.clone().add(v),S,x))continue;let _=i.clone().addScaledVector(c0,.35+.5*f).addScaledVector(d,s*(.5*m-.1)+.5*(g-.5));this.parts.leaf(t,x,v,.86+.3*m,S,_,[c,b,y/l,0],[p,g,f,m],a,h)}}covers(t,e,i){let r=new J;return this.faces.some(({p:o,face:c,size:a})=>[0,.35,.7,1].some(l=>{let h=r.copy(t).addScaledVector(e,l*i).sub(o).dot(c);return h>-.02&&h<.2&&r.addScaledVector(c,-h).length()<a+.03}))}bloom(t,e,{n:i},r,o,c){let{rand:a,preview:l}=this,[h,u,d,s,f]=[a(),a(),a(),a(),a()];if(r?l||s>(r<7?.5:.22):s>.9)return;let p=Math.min(1,r?.55+.16*r+.4*(h-.4):.08+.5*h),m=e.clone().cross(i).normalize().multiplyScalar(u<.5?1:-1),b=(.16+.06*d)*Math.max(.6,o),y=i.clone().addScaledVector(m,.15+.45*u).addScaledVector(c0,.4-.55*h).normalize().multiplyScalar(b),g=i.clone().addScaledVector(m,1.1*(f-.4)).addScaledVector(c0,.95*d-.5).normalize(),x=t.clone().add(y),M=.05+.017*f;this.flowers.some(v=>v.distanceToSquared(x)<(2*M)**2)||(this.flowers.push(x),p>.4&&this.faces.push({p:x,face:g,size:M}),this.parts.bloom(t,M,y,p,g,[h,u,f,Math.max(0,p-.9)*10*d],c))}holdfast(t,e,i,r,o){let c=i.p.clone().addScaledVector(i.n,i.lift-.002),a=c.clone().sub(e).normalize(),l=a.clone().addScaledVector(t.n,.5).normalize(),h=a.clone().addScaledVector(i.n,-.4).normalize();this.parts.wood(e,c,Math.min(.011,r*.4),.002,l,h,t.n,i.n,[.8,0,this.rand(),1],o)}};var lM=[],hM=[],Du=1/Math.hypot(.45,.85);function uM(n,t){let e=t?hM:lM;return e[n]??=Array.from({length:n},(i,r)=>{let o=r+1===n,c=(r+1)/n,a=Math.round(24*c)<<18,l=t?1-.94*Math.max(0,(c-.35)/.65)**1.6:o?0:Math.sin(Math.PI*c)**.74*(n>4&&r%2?.78:1),h=o?0:Math.min(1,.092*(1-c)+1.07*Math.sin(Math.PI*c));return{breadth:l,envelope:h,left:a,right:a+((o&&!t?1:2)<<16)}}),e[n]}function f1(n,t){let e=[0,0,0];function i(o,c,a,l,h,u,d,s=.2,f=3,p=!1){let m=Math.cos(c),b=Math.sin(c),y=u<10,g=u>=10&&u<11&&f===3,x=p?m*.38-b*.23:m*.56-b*.29,M=(C,R)=>{let L=a*C*(y?.39+.61*C:1),I=R*h+(p?.033*a*(m-b)*C*C:0);return[o[0]+L*m-b*I,o[1]+l*C+s*C*(1-C)+I*x*C,o[2]+L*b+m*I]},v=[m*.45*Du,.85*Du,b*.45*Du],S=p?((Math.round(c*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/a))):Math.round(d*32768),_=p?.092:g?.84:y?.8:.12,w=uM(f,y),A=M(0,-_),P=M(0,_),E=p?S+(Math.round(h*_*500)<<5):S,T=E+(2<<16);for(let C=0;C<f;C++){let R=(C+1)/f,{breadth:L,envelope:I,left:k,right:D}=w[C],N=p?I:L,B=M(R,N);if(y){let G=M(C/f,0),K=M(R,0),Q=1/Math.hypot(K[0]-G[0],K[1]-G[1],K[2]-G[2]);for(let it of[0,1,2])v[it]=(K[it]-G[it])*Q}e[0]=E,e[1]=T;let F=p?S+(Math.round(h*N*500)<<5):S;if(e[2]=F+D,n(A,P,B,u,e,v),!N)break;let O=M(R,-N);e[1]=F+D,e[2]=F+k,n(A,B,O,u,e,v),A=O,P=B,E=F+k,T=F+D}}function r(o,c,a,l,h,u){let d=t?3:4,s=(3<<16)+Math.round(.87*32768),f=(24<<18)+s,p=[s,f,s],m=[f,f,s],b=g=>{let x=a*(1-.68*g);return Array.from({length:d},(M,v)=>{let S=2*Math.PI*v/d;return[o[0]+x*Math.cos(S),o[1]+c*g,o[2]+x*Math.sin(S)]})},y=b(0);for(let g=u>0?0:1;g<=h;g++){let x=b(u+g/h*(1-u));for(let M=0;M<d;M++){let v=(M+1)%d;n(y[M],x[M],y[v],l,p,o),n(x[M],x[v],y[v],l,m,o)}y=x}}return{blade:i,stem:r}}var{sin:js,cos:l0,min:Fu,max:fM,round:Fr,PI:ho}=Math,d1=.14;function p1(n,t,e,i,r,o){let c=(T,C=0,R=0)=>{let L=js(T*127.1+C*311.7+R*74.7+r*53.3)*43758.5453;return L-Math.floor(L)},a=(T,C,R)=>T|(Fr(C*(32/ho))&63)<<2|Fr((R/ho+.5)*31)<<8,l=(T,C,R,L)=>[T[0]+L*l0(C)*l0(R),T[1]+L*js(R),T[2]+L*js(C)*l0(R)],h=(T,C,R)=>[T[0]-R*js(C),T[1],T[2]+R*l0(C)];function u(T,C,R,L,I,k){let D=a(2,R,L),N=Q=>D|Fr(Q*2e3)<<14,B=8192,[F,O,G,K]=[h(T,R,-I),h(T,R,I),h(C,R,-k),h(C,R,k)];n(F,O,G,11.01,[N(I),N(I)|B,N(k)],t),n(O,K,G,11.01,[N(I)|B,N(k)|B,N(k)],t)}function d(T,C,R,L,I,k){let D=a(3,C,R)|Fr(I*500)<<15|Fr(k*31)<<19,N=l(T,C,R+.12,L*.34),B=l(T,C,R,L),F=h(N,C,-I),O=h(N,C,I);n(T,F,B,11.01,[D,D|8192,D|24576],t),n(T,B,O,11.01,[D,D|24576,D|16384],t)}function s(T,C,R,L,I,k){for(let D=0;D<I;D++){let N=(D-(I-1)/2)*.7+.5*(c(L,D,1)-.5),B=.32*(.72+.5*c(L,D,2)),F=fM(-1.5,R-.25-.7*c(L,D,3));d(T,C+N,F,B,B*.076,.6*k+.4*c(L,D,4))}}let f=Fr(e/.3),p=Array.from({length:f},(T,C)=>.35+js(ho*((C+.5)/f)**.8)),m=e/p.reduce((T,C)=>T+C),b=2*ho*c(1),y=.07*c(2),g=.7+.5*c(3),x=Fu(d1,i*(.0072*e+.01)),M=[];for(let T=0,C=t,R=0;T<=f;T++){let L=ho/2-y-g*R**3;M.push({p:C,t:R,r:x*(1-R**1.8*.95),pitch:L});let I=(p[T]??0)*m;C=l(C,b,L,I),R+=I/e}let v=o?4:6,S=Fr(15*c(4))<<14,_=T=>Array.from({length:v+1},(C,R)=>{let L=2*ho*R/v,{p:I,r:k}=M[T],D=1|(Fr(64*R/v)&63)<<2|T<<8|S|(o?0:Fr(k*(63/d1))<<18);return[[I[0]+k*l0(L),I[1],I[2]+k*js(L)],D]}),w=M.findIndex(({r:T})=>T<.014),A=o?2:1;for(let T=0;T<w;T+=A){let C=_(T),R=_(Fu(w,T+A));for(let L=0;L<v;L++){let[I,k,D,N]=[C[L],R[L],R[L+1],C[L+1]];n(I[0],k[0],N[0],11.01,[I[1],k[1],N[1]],t),n(k[0],D[0],N[0],11.01,[k[1],D[1],N[1]],t)}}for(let T=w;T<f;T++){let C=M[T],R=M[T+1];u(C.p,R.p,b,C.pitch,C.r,R.r)}let P=2*ho*c(5),E=.24+.18*c(6);for(let T=1;T<=f;T++){let{p:C,t:R}=M[T];if(R<E)continue;let L=Fu(1,(R-E)/(1-E));for(let I=0;I<(o||T%3===0?1:2);I++){let k=2*T+I+10,D=(.3+.95*(1-L)**.8)*(I?.62:1)*(.75+.5*c(k,1)),N=P+ho*(T%2)+(I?.45:-.45)+.8*(c(k,2)-.5),B=C,F=I?2:3;for(let O=0;O<F;O++){let G=.62-.45*O,K=l(B,N,G,D/F);u(B,K,N,G,.004-.001*O,.003-.001*O);let Q=(O+T)%2?1:-1;s(K,N+.7*Q,G,4*k+O,o?3:2,O/3),B=K,N+=.3*(c(k,O,7)-.5)}s(B,N,-.4,4*k+3,3,1)}}}var dM={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var h0=Math.PI*2,Nu=2.399963,m1=n=>Array.from({length:n},(t,e)=>{let i=h0*e/n;return{theta:i,c:Math.cos(i),s:Math.sin(i)}}),pM={3:m1(3),6:m1(6)},cn=(n,t,e,i)=>[n[0]+Math.cos(t)*e,n[1]+i,n[2]+Math.sin(t)*e];function g1(n,t,e,i,r,o,c,a){let l=[0,0,0],h=(v,S)=>1<<23|S<<21|64+Math.round((v[0]-n[0])*288)<<14|35+Math.round((v[1]-n[1])*240)<<7|64+Math.round((v[2]-n[2])*288);function u(v,S,_,w=0,A=w,P=A){l[0]=h(v,w),l[1]=h(S,A),l[2]=h(_,P),a(v,S,_,t,l)}let d=e*(.995+.063*Math.cos(3*r)),s=v=>cn(n,r+.49*Math.sin(v*8.1+r),i*v*v*.31,v*d),f=c?o?6:4:o?12:6,p=c?5:o?15:8,m=[],b=[];for(let v=0;v<=p;v++){let S=v/p,_=s(S),w=i*Math.sin(Math.PI*S)**.51*(.91-.36*S+.055*Math.sin(18*S+r)+.033*Math.sin(32*S-r)),A=[],P=[];for(let E=0;E<f;E++){let T=r+h0*(E+.36*v+.136*Math.sin(v*4.72+E*1.92))/f,C=.093*Math.cos(1.98*T+8*S)+.062*Math.sin(T*3.34+v*1.13),R=(v+2*E)%3===0,L=(.24*Math.sin(7.1*T+v)+(R?.15:-.04))*d/p,I=v===0||v===p?_:cn(_,T,w*((R?1.07:.9)+C),L);A.push(I),P.push(v===p?1:+(v>0&&(c&&R||C>.13)))}if(v)for(let E=0;E<f;E++){let T=(E+1)%f;if(!c&&v>1&&v<p&&(v+2*E)%3===0){let C=r+h0*(E+.36*v+.21*Math.sin(1.97*E+v))/f,R=cn(A[E],C,i*(.117+.058*Math.cos(5*C)),d*.015);u(m[E],m[T],R,b[E],b[T],1),u(m[T],A[E],R,b[T],P[E],1),u(A[E],m[E],R,P[E],b[E],1);let L=(.012+.097*i)*(1.08-.2*S);x(R,C,L,v%2?-1:1),o&&E<3&&v%2===0&&x(R,C,L*.78,-1)}else v>1&&u(m[E],m[T],A[E],b[E],b[T],P[E]);v<p&&u(m[T],A[T],A[E],b[T],P[T],P[E])}m=A,b=P}function y(v,S,_){let w=(T,C)=>2*Math.round((T-C)*.5)+C,A=w(64+(v[0]-n[0])*288,_),P=w(35+(v[1]-n[1])*240,S>>1),E=w(64+(v[2]-n[2])*288,S&1);return 7<<21|A<<14|P<<7|E}function g(v,S,_){let w=(.143+.031*Math.sin(2.6*S))*(1-_*.48),A=.13+.32*Math.cos(2.45*S)+.73*_,P=.12*Math.sin(S*6.1),E=S+.3*Math.sin(4*S),T=F=>cn(v,S+(E-S)*F,w*F,w*(A+.48*(1-F))*F),C=T(1),R=T(c?.5:1/3),L=cn(R,S-1.57,.158*w,-w*P),I=cn(R,S+1.57,.158*w,w*P),k=y(v,0,0),D=y(L,1,0),N=y(I,1,1),B=y(C,3,0);if(a(v,L,I,t,[k,D,N]),c)a(L,C,I,t,[D,B,N]);else{let F=T(.6666666666666666),O=cn(F,E-1.57,.131*w,-.34*w*P),G=cn(F,E+1.57,.131*w,.34*w*P),K=y(O,2,0),Q=y(G,2,1);a(L,O,I,t,[D,K,N]),a(I,O,G,t,[N,K,Q]),a(O,C,G,t,[K,B,Q])}}function x(v,S,_,w){let A=S+w*(.64+.52*Math.sin(2.3*S)),P=_*(.84+.31*Math.sin(S*6.13+w)),E=.6*Math.cos(2.9*S),T=cn(v,A,P*.56,P*.6),C=cn(T,A+w*.91,P*.57,P*(.46+E)),R=A+Math.PI/2,L=cn(v,R,.0023,0),I=cn(T,R+w*.54,.00141,37e-5);u(v,L,I,2),u(v,I,T,2),u(T,I,C,2)}let M=c?3:o?22:7;for(let v=0;v<M;v++){let S=r+Nu*v+.19*Math.sin(7.1*v+r),_=(v+.3)*.912/M;g(s(_),S,_)}}function b1(n,t,e,i,r,o,c,a){let l=dM[n],h=l.height+(i-1.42)*l.scatter,u=r()*h0,d=n==="Low screen of green",s=8;function f(g,x,M,v){let S=g[0]===t,_=v===void 0?.74:.36,w=[],A=[];for(let P=0;P<g.length;P++){let E=P/(g.length-1),T=g[Math.max(0,P-1)],C=g[Math.min(P+1,g.length-1)],R=C[0]-T[0],L=C[1]-T[1],I=C[2]-T[2],k=v===void 0?0:L/Math.hypot(R,I),D=S&&P===1,N=x*(S&&P===2?1.08:1-_*E),B=S&&P<2?16:21,F=Math.round(24*E)<<18|3<<16|B,O=[],G=pM[M].map(({theta:K,c:Q,s:it},ft)=>{if(v!==void 0){if(P)O.push(A[ft]|F);else{let Nt=v+Math.atan2(Q,-it*k),Wt=16+Math.round(15*it/Math.sqrt(1+it*it*k*k));O.push(F|(Math.round(64*Nt/h0)&63)<<10|Wt<<5)}return cn(g[P],v+Math.PI/2,N*Q,N*it)}let _t=D?.48:-(Q*R+it*I)/Math.max(1e-4,L),St=16+Math.round(15*_t/Math.sqrt(1+_t*_t));if(O.push(F|Math.round(64*ft/M)<<10|St<<5),D){let Nt=Math.cos(3*K+u)+.37*Math.sin(K+u);return cn(g[P],K,x*(1.86+.62*Nt),-.008*Nt)}return cn(g[P],K,N,0)});if(P)for(let K=0;K<M;K++){let Q=(K+1)%M;o(w[K],G[K],w[Q],e,[A[K],O[K],A[Q]]),o(G[K],G[Q],w[Q],e,[O[K],O[Q],A[Q]])}w=G,A=O}}function p(g,x,M,v){let S=l.length*(1.21-.32*M)*(v?.91:M>.83?.83:1)*(1+.08*Math.sin(x*2.46)),_=S*(.57+.08*Math.cos(x*4.1)),w=(.16+.16*M+.18*Math.sin(x*3.21))*_,A=cn(g,x,_,w),P=n==="Sativa"||n==="Tall stand",E=a&&M>=.6?1:a||v?2:P&&M<.67?4:3,T=(d?-.23:-.44)+.48*M+.16*Math.sin(9.5*x),C=.29*Math.sin(2*x),R=.402+1.51*l.width/l.length;f([g,A],.0049,3,x);for(let L=-E;L<=E;L++){let I=Math.abs(L)/E,k=(1-.63*I**1.49)*(1+.034*Math.sin(13*x+L*3.9)),D=S*k,N=L*(R+.051*I+.018*Math.sin(L+x)),B=a||v||I===1?4:L===0?8:6,F=T*Math.cos(N)+C*Math.sin(N)-.11*I,O=l.width*k**.79*(v||M>=.83?.82:1),G=x+N,K=.6+.16*Math.sin(2*G);c(A,G,D,D*F,O,e,1,K*D,B,!0)}}let m=[t];for(let g=0;g<s;g++){let x=g/(s-1),M=l.start+(1-l.start)*x,v=cn(t,u+x*1.5,M*M*.057,M*h);m.push(v)}let b=[t[0],t[1]+.075,t[2]],y=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];f([t,b,y,...m.slice(1)],.016,a?3:6);for(let g=0;g<s;g++)p(m[g+1],u+Nu*g,g/s,!1);p(m[s],u+.94,.76,!0),p(m[s-1],u-1.42,.69,!0),g1(m[s],e,l.flower,l.radius,u,!0,a,o);for(let g=0;g<l.branches;g++){let x=g/l.branches,M=u+1.26+Nu*g,v=m[1+Math.floor(x*5)],S=l.reach*(1+.18*Math.sin(M*2.72))*(d?1:1-.4*x),_=l.crown+(1-l.crown)*x+(r()-.5)*.09,w=t[1]+h*_-v[1],A=[v,cn(v,M,S*.49,w*.21),cn(v,M+.07,S*.85,w*.59),cn(v,M+.12,S,w)];f(A,.008,3),!a&&(g%2===0||l.branches<6)&&p(A[1],M-.57,.44,!0),!a&&l.branches===4&&p(A[2],M+2.13,.64,!0),a||p(A[2],M+.49,.66,!0),p(A[3],M-.28,.86,!0);let P=d?.96:.7+.18*x;g1(A[3],e,l.flower*P,l.radius*P,M,!1,a,o)}}function y1(n,t,e){let i=n.waterfallShape==="Multnomah";if(!i&&n.waterfallShape!=="Latourell")return;let r=-.72,{cos:o,sin:c,PI:a}=Math;function l(s,f,p,m,b,y=0){t(s,f,p,y,b),t(s,p,m,y,b)}function h(s,f,p,m,b){let y=e?3:9,g=(x,M)=>{let v=x/y,S=M%6*a/3+.18*o(b),_=m*(1+.07*c(b+x*5)+.05*c(S*2+b));return[s+_*o(S)+.036*c(b+v*5)+.06*(s-r)*v,-.7+v*(p+.7)+.034*c(S+b),f+_*c(S)+.052*c(v*7+b)]};for(let x=0;x<6;x++){for(let M=0;M<y;M++)l(g(M,x),g(M+1,x),g(M+1,x+1),g(M,x+1),.84+.16*o(b+M*.8));t(g(y,x+1),g(y,x),[s+.06*(s-r),p,f],0,1.12)}}for(let s=-18;s<=18;s++){let f=s*.26,p=Math.min(1,Math.max(0,Math.abs(f)-.69)),m=c(s*52.8),b=6.1+.18*m+p*(1.16+.98*o(s*.93)),y=-3+.23*c(f*3.7);if(h(r+f,i&&p<.1?Math.min(y,-3.34):y,b,.21,s*11.4),!i){let g=.44+.23*m+p*(2.53+1.59*o(f*2.17));h(r+f,-2.58+.13*m,g,.22,s*3.47)}}if(!i)return;for(let s=-10;s<=10;s++){let f=s*.32,p=Math.min(1,Math.max(0,(Math.abs(f)-.94)/.82)),m=1.48+p*(1+.48*o(s*2));for(let b=0;b<3;b++)h(r+f,-2.67+b*.48+p*.24,m,.36,s*7+b);p>.45&&h(r+f,-.78,m+.13,.45,s)}function u(s,f,p,m,b,y,g=0){let x=[r+s,p,b],M=[r+f,p+g,b],v=[r+f,m+g,b],S=[r+s,m,b],_=([w,A])=>[w,A,b-y];l(x,M,v,S,1.46,6),l(_(S),_(v),_(M),_(x),1.33,6);for(let[w,A]of[[x,S],[S,v],[v,M],[M,x]])l(w,A,_(A),_(w),1.33,6)}let d=s=>2.24-.26*s*s;for(let s=-20;s<20;s++){let f=s/10;u(f,f+.1,d(f),d(f)+.14,-.46,.38,d(f+.1)-d(f))}u(-2.92,2.92,2.38,2.48,-.44,.42);for(let s of[-.44,-.81]){u(-2.92,2.92,2.67,2.71,s,.05);for(let f=-13;f<=13;f++){let p=f*.216;u(p-.019,p+.019,2.48,2.68,s,.05),f%2===0&&Math.abs(f)<10&&u(p-.036,p+.036,d(p)+.09,2.39,s-.03,.06)}}}var d0=(n,t,e,i,r,o,c=!1)=>({group:n,glass:t,chrome:e,paper:i,bar:r,ink:o,stripes:c}),u0=d0.bind(null,"Early desktops"),rn=d0.bind(null,"Windows"),uo=d0.bind(null,"Macintosh"),Ys=(n,t,e,i,r)=>d0("Workstations",n,t,e,i,r),wi="#000",Re="#fff",Kc="#000080",f0=192/255*100,Zs=[220,240,0,0,100,100,0,0],x1=[210,215,0,0,100,100,0,0],M1="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",mM="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",v1="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",S1={"Amiga Workbench":u0([210,33,100,0,100,100,0,0],"workbench",33,Re,"#0055aa",!0),"Atari ST":u0([150,140,0,0,100,100,0,0],"gem",100,Re,wi,!0),"GEOS 64":u0([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",wi,!0),"PC/GEOS":u0([185,187,7,0,100,100,0,0],"motif",78,"#00676b",Re,!0),"Windows 1.0":rn([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",Re),"Windows 2.0":rn([227,240,0,0,100,100,0,0],"win2",100,wi,Re),"Windows 3.0":rn(Zs,"win3",76,"#000080",Re),"Windows 3.1":rn(Zs,"win3",f0,Kc,Re),"Windows 3.11":rn(Zs,"win3",f0,Kc,Re),"Windows 3.11 Rainy Day":rn([204,215,24,0,100,100,0,0],"win3",75,"#40566d",Re),"Windows 3.11 Hot Dog":rn([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":rn([180,189,31,0,100,100,0,0],"win3",76,"#005b61",Re),"Windows NT 3.51":rn([182,186,11,0,100,100,0,0],"win3",76,"#004f58",Re),"Windows 95":rn(Zs,"classic",f0,Kc,Re),"Windows NT 4.0":rn(Zs,"classic",f0,Kc,Re),"Windows 98":rn(Zs,"classic",f0,"linear-gradient(90deg,#000080,#1084d0)",Re),"Windows 2000":rn([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",Re),"Windows Me":rn([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",Re),"Windows XP":rn([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",Re),"Windows XP Olive":rn([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",Re),"Windows Vista":rn([194,209,36,42,91,81,16,8],"aero",90,v1+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":rn([210,207,45,45,95,84,14,7],"aero",92,v1+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":rn([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",wi),"Windows 10":rn([213,207,0,0,25,100,0,0],"fluent",97,Re,wi),"Windows 11":rn([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",Re),"Mac System 1":uo(x1,"system",100,Re,wi,!0),"Mac System 6":uo(x1,"system",100,Re,wi,!0),"Mac System 7":uo([226,226,3,0,100,100,0,0],"system",92,"#ddd",wi,!0),"Mac OS 8":uo([235,240,0,0,100,100,0,0],"platinum",87,M1,wi,!0),"Mac OS 9 Platinum":uo([234,238,0,0,100,100,0,0],"platinum",87,M1,wi,!0),"Mac OS X Aqua":uo([215,213,12,12,95,98,5,10],"aqua",96,mM,"#121516",!0),"Mac OS X Brushed":uo([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":uo([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",Re),"DOS ASCII":u0([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:Ys([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",Re),"Solaris OpenWindows":Ys([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",wi),"Sun NeWS":Ys([211,210,0,0,100,100,0,0],"news",96,Re,wi),"OSF/Motif":Ys([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",Re),NeXTSTEP:Ys([210,210,0,0,100,100,0,0],"nextstep",67,wi,Re),"SGI IRIX":Ys([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":d0("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",Re)},gM=Object.keys(S1);var _1=Object.fromEntries(gM.map(n=>[n,S1[n].glass]));var Bu=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],rR=jt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var w1=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],aR=jt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var fR=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...w1];var dR=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Bu],pR=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...Bu,"Retro","Medieval","Film"],$c=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon","Lake cliff"];var bM=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],mR=["Stick",...bM];var yM={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],..._1},gR=Object.keys(yM);var A1=27,xM=(n,t)=>n.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function T1(n){let t=$c.indexOf(n.region),e=Ir(n),i=bu(n),r=Math.round(n.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(c,a){let l=xM(n,a),h=Math.sin(c)*l,u=Math.cos(c)*l+(n.basin-24)*.5;if(e&&Math.abs(h-Pt)<e.width+1.2&&u>e.start-1.2&&u<e.end+1.2)return[h,-n.depth-.02,u];let d=Math.sin(.43*h+.19*u+r)+Math.cos(.52*u-.17*h)+Math.sin(.25*h+Math.cos(.78*u)),s=.24*Math.sin(2.56*h+.92*u)*Math.cos(u*2.45),f=.62*Math.sin(.16*h+Math.cos(.11*u)+r)+.36*Math.cos(.26*u+.2*h-r),p=Math.max(0,a-5)*(n.cityTowers>0?Math.max(0,1-n.cityLift/9):1),m=Math.min(1.2,(a-2.35)*.88)+d*.31+s,b=Math.abs(Math.sin(h*.54+u*.18+.69*d)),y=p*(.54+f*.35+.073*b),g=Math.sin(4.3*y+.49*d)*.14,x=p*(.29+f*.19)+.38*Math.sin(.59*h+.26*u+f),M=p*(.58+.21*f)+.43*d,v=2.6*Math.floor(M/2.6)+.24*(M%2.6),S=t===13?v+b*.22:t===11?x:y+g+(b-.5)*.83,_=a===0?-n.depth-.02:m+S*Math.min(1,p*.33);if(i&&a>4){let w=Math.max(0,-Math.cos(c)),A=Math.min(1,Math.max(0,(a-8-4*w)/5)),P=Math.min(_,1+.4*d+p*.55*w);return[h,P+(-1.6-P)*A*A*(3-2*A),u]}return[h,_,u]}}var Uu=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],P1=.035;function E1(n,t,e,i,r,o,c,a,l,h,u){let{floor:d,hypot:s,max:f,min:p,sin:m,cos:b}=Math,y=[],g=[],x=(B,F,O)=>{let G=m(B*127.1+F*311.7+O*74.7+a*53.3)*43758.5453;return G-d(G)},M=t-r,v=t+1.02*r*b(c),S=h(e),_=i*S,w=Math.tan(c)*S,A=1/s(1,w),P=w*A,E=.4+.12*x(0,0,1),T=Math.PI*x(0,0,2),C=_*(x(0,0,3)-.5),R=o*(x(0,0,4)-.5),L=.15+.6*x(0,0,5);function I(B,F,O){let G=1.04-.07*(O-M)/(v-M),K=e+F*G,it=[(n*S+B*G*A+w*(O-t))/h(K),O-B*G*P,K];return y.push(it),it}function k(B,F){let O=E*(B+F/2+.52*(x(B,F,6)-.5)),G=E*(F*.866+.52*(x(B,F,7)-.5));return[O*b(T)-G*m(T),O*m(T)+G*b(T)]}let D=new Map,N=Math.ceil(1.6*(_+o)/E);for(let B=-N;B<=N;B++)for(let F=-N;F<=N;F++){let[O,G]=k(B,F),K=f(Math.abs(O)/_,Math.abs(G)/o);if(K>1)continue;let Q=v-L*s(O-C,G-R)-.7*x(B,F,8)**2;K>.6&&x(B,F,9)<.3&&(Q-=v*(.05+.4*x(B,F,10)**2));let it=x(B,F,11)<.2?1.2:.25;D.set(`${B},${F}`,{u:O,w:G,top:Q,tu:it*(x(B,F,12)-.5),tw:it*(x(B,F,13)-.5),tone:l*(.86+.28*x(B,F,14))})}for(let[B,F]of D){let[O=0,G=0]=B.split(",").map(Number),{u:K,w:Q,top:it,tone:ft}=F,_t=Uu.map(([H,X])=>D.get(`${O+H},${G+X}`)),St=Uu.map(([H,X],tt)=>{let[$,st]=Uu[(tt+1)%6],vt=k(O+H,G+X),bt=k(O+$,G+st);return[(K+vt[0]+bt[0])/3,(Q+vt[1]+bt[1])/3]}),Nt=(H,X)=>{let[tt,$]=St[X];return H?H.top+H.tu*(tt-H.u)+H.tw*($-H.w):M},Wt=_t.map((H,X)=>[X,(X+5)%6].some(tt=>Nt(F,tt)>Nt(H,tt)-P1)),nt=(H,X,tt)=>{let[$,st]=St[H];return I($+(K-$)*tt,st+(Q-st)*tt,X)},gt=u?0:P1,U=St.map((H,X)=>nt(X,Nt(F,X),Wt[X]&&Wt[(X+1)%6]?2.4*gt/E:0)),V=I(K,Q,it),W=[],et=1+1.6*x(O,G,15);for(let H=it-et*(.4+x(O,G,16)),X=17;!u&&H>0;X++)W.unshift(H),H-=et*(.6+.8*x(O,G,X));for(let H=0;H<6;H++){let X=(H+5)%6,tt=ft*(Wt[H]?1.1:.7);if(g.push([V,U[H],U[X],[ft*1.05,tt,tt]]),!Wt[H])continue;let $=_t[H],st=Lt=>p(Nt($,Lt),Nt(F,Lt)-gt)-.15,vt=f(st(H),st(X)),bt=(Lt,Ht)=>{let Ct=(Ut,rt,at)=>{let ut=Nt(_t[Ht],Lt)>Ut,z=$&&Ut<Nt($,Lt)+.1?.6:1;return{p:nt(Lt,Ut,ut?0:rt),tone:ft*(ut?.5:1.08)*z*at}};return[Ct(st(Lt),0,1),...W.filter(Ut=>Ut>vt+.08).flatMap(Ut=>[Ct(Ut-.07,0,1),Ct(Ut,.07,.45),Ct(Ut+.03,0,1)]),Ct(Nt(F,Lt)-gt,0,1),...u?[]:[{p:U[Lt],tone:ft*1.2}]]},xt=bt(X,X),zt=bt(H,(H+1)%6);for(let Lt=1;Lt<xt.length;Lt++){let Ht=xt[Lt-1],Ct=xt[Lt],Ut=zt[Lt],rt=zt[Lt-1];g.push([Ht.p,Ct.p,Ut.p,[Ht.tone,Ct.tone,Ut.tone]],[Ht.p,Ut.p,rt.p,[Ht.tone,Ut.tone,rt.tone]])}}}return{points:y,faces:g}}var{sin:ri,cos:Ai,PI:C1}=Math;function R1(n,t,e){let i=n.region==="Cavern",r=n.shelter==="Deep cave"||i&&n.shelter==="Landscape",o=r||n.shelter==="Rock shelter";if(!i&&!o)return;function c(s,f,p,m){let b=Array.from({length:s+1},(y,g)=>p(g/s,0));for(let y=1;y<=f;y++){let g=b.map((x,M)=>p(M/s,y/f));for(let x=0;x<s;x++)t(b[x],g[x],b[x+1],6,m),t(b[x+1],g[x],g[x+1],6,m);b=g}}if(i){let s=e?54:104,f=e?42:82,p=(m,b,y)=>{let g=C1*m,x=-4.4+b*14.1+ri(g*5.4)*.51+Ai(g*13+b*8)*.11,M=.42*Ai(9*g+.21*x)+.19*ri(g*24+x*.77)+.09*Ai(41*g-1.8*x),v=.43*ri(x*1.47+4*g)+.18*Ai(x*2.62-11*g)+.09*ri(x*4.3+29*g),S=M+v,_=6.74+.45*ri(b*7)+S*.61+y*2.5,w=9.25*n.caveHeight+1.24+.49*Ai(8*b)+S+.23*ri(13*b+6*g)+y*2.5;return[-.52+Ai(g)*_+.21*ri(x),-1.55+ri(g)*w,x]};c(s,f,(m,b)=>p(m,b,0),.77),c(s,f,(m,b)=>p(1-m,b,1),.86),c(s,5,(m,b)=>p(1-m,0,b),.7),c(s,5,(m,b)=>p(m,1,b),.79)}if(!o)return;let{x:a,y:l,z:h}=wn,u=(s,f)=>{let p=2*f-1,m=C1*(s-.5),b=Math.sqrt(Math.max(0,1-p*p)),g=(r?2.36:2.03)*b*(1+.036*Ai(18*f)+.033*ri(34*f)),x=a-2.94+.14*Ai(9*f),M=.09*ri(21*f+4*m)+.065*Ai(47*f-9*m)+.034*ri(67*f+3*m),v=1.59+g+M,S=3.77+.35*(n.caveHeight-1)+.18*Ai(7*f)+M,_=ri(m)*(.65+.08*Ai(f*33))-.63*Math.min(0,ri(m))**2*(1-b),w=1-Ai(m);return[x+Ai(m)*v,l+S+_+w*(ri(m)>0?2.65:-1.75),h-.45+p*(r?2.26:1.96)]},d=e?22:44;c(d,e?30:64,(s,f)=>u(1-s,f),.74);for(let s of[0,1]){let f=[a-2.94,l+3.28,h-.45+(2*s-1)*(r?2.26:1.96)];for(let p=0;p<d;p++)t(f,u((p+s)/d,s),u((p+1-s)/d,s),6,.73)}}function ar(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}var p0=.132,m0=.06,fo=Math.cos(.31),po=Math.sin(.31),L1=5;function g0(n){let t=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;n[0]/=t,n[1]/=t,n[2]/=t}function Ou(n){let t=new Float32Array(1600),e=new Float32Array(1600);for(let r=0;r<1600;r++){let o=r/50-8,c=o/1.9+.3*Math.sin(1.7*o+n%7),a=Math.floor(c),l=c-a;t[r]=(.45+.75*ar(a,21,n))*(l<.9?(l/.9)**1.5:(1-l)*10)-.3,e[r]=.45+(a&1)*.85+.35*ar(a,22,n)}let i=r=>Math.max(0,Math.min(1599,Math.floor((r+8)*50)));return{out:r=>t[i(r)],pale:r=>e[i(r)]}}function I1(n,t,e,i,r,o,c,a,l,h,u,d,s=m=>m,f=()=>0,p=e[1]){let m=(rt,at,ut)=>{let z=(rt*fo-ut*po)*r,q=(rt*po+ut*fo)*r;return[z,at*r+p0*z+m0*q,q]},b=(rt,at,ut)=>{let z=(rt*fo-ut*po)*r,q=(rt*po+ut*fo)*r;return t(z,at*r+p0*z+m0*q,q)},y=([rt,at,ut])=>[(rt*fo+ut*po)/r,(at-p0*rt-m0*ut)/r,(ut*fo-rt*po)/r],g=[1/0,1/0,1/0],x=[-1/0,-1/0,-1/0];for(let rt=0;rt<8;rt++){let at=y([rt&1?i[0]:e[0],rt&2?i[1]:e[1],rt&4?i[2]:e[2]]);for(let ut=0;ut<3;ut++)g[ut]=Math.min(g[ut],at[ut]),x[ut]=Math.max(x[ut],at[ut])}let[M,v,S]=g.map(rt=>2*Math.floor(rt/2)),_=Math.ceil((x[0]-M)/o)+1,w=Math.ceil((x[1]-v)/o)+1,A=Math.ceil((x[2]-S)/o)+1,P=rt=>2*Math.max(1,Math.round(rt/r/2)),E=[],T=-P(8);for(let rt=T,at=0;rt<v+w*o;at++){let ut=at%2&&ar(at,11,c)>.3?.19+.11*ar(at,13,c):0,z=P(at%2?.3:.3+.8*ar(at,12,c)),q={seam:ut,tone:(at%2?.84:.9)+.16*ar(at,16,c)};for(let j=0;j<z;j++)E.push(q);rt+=z}let C=[a,.45*a,a],R=[M,v,S].map((rt,at)=>Math.floor(rt*r/C[at])-1),[L,I,k]=[_,w,A].map((rt,at)=>Math.ceil(rt*o*r/C[at])+4),D=new Float32Array(L*I*k*7),N=.2,B=(rt,at,ut)=>b(rt/r,at/r,ut/r),F=(rt,at,ut)=>{let z=[B(rt+N,at,ut)-B(rt-N,at,ut),B(rt,at+N,ut)-B(rt,at-N,ut),B(rt,at,ut+N)-B(rt,at,ut-N)];return g0(z),z};for(let rt=0,at=0;rt<k;rt++)for(let ut=0;ut<I;ut++)for(let z=0;z<L;z++,at+=7){let q=Mt=>ar(z+R[0]+Mt,ut+R[1],rt+R[2]+c),j=(z+R[0]+.15+.7*q(0))*C[0],Z=(ut+R[1]+.15+.7*q(311))*C[1],ot=(rt+R[2]+.15+.7*q(733))*C[2],dt=B(j,Z,ot);if(dt>-.19*a||dt<-1.2*a){D[at]=1/0;continue}let lt=F(j,Z,ot),ct=dt*lt[0],pt=dt*lt[1],Tt=dt*lt[2],At=F(j-ct,Z-pt,ot-Tt);At[0]+=.8*(q(1511)-.5),At[1]+=.8*(q(1789)-.5),At[2]+=.8*(q(1999)-.5),g0(At),D.set([j,Z,ot,At[0]*ct+At[1]*pt+At[2]*Tt+.38*q(1201)**3+.04,...At],at)}let O=.42,G=new Int32Array(_*w*A);function K(rt,at,ut,z){let q=M+(rt+.5)*o,j=v+(at+.5)*o,Z=S+(ut+.5)*o,ot=b(q,j,Z);if(ot<-O||ot>h)return ot;let dt=q*r,lt=j*r,ct=Z*r,pt=Math.floor(dt/C[0])-R[0],Tt=Math.floor(lt/C[1])-R[1],At=Math.floor(ct/C[2])-R[2],Mt=1/0,Ot=-1;for(let fe=At-1;fe<=At+1;fe++)for(let pe=Tt-1;pe<=Tt+1;pe++)for(let Oe=pt-1;Oe<=pt+1;Oe++){let ze=7*(Oe+L*(pe+I*fe)),De=dt-D[ze],$e=lt-D[ze+1],In=ct-D[ze+2],je=De*De+L1*$e*$e+In*In;je<Mt&&(Mt=je,Ot=ze)}if(Ot<0)return ot;let It=dt*fo-ct*po,Vt=f(It,lt+p0*It+m0*(dt*po+ct*fo)),$t=D[Ot+3]+D[Ot+4]*(dt-D[Ot])+D[Ot+5]*(lt-D[Ot+1])+D[Ot+6]*(ct-D[Ot+2])+E[Math.floor(j)-T].seam*(1-Vt),Xt=(l+(O-l)*Math.max(0,D[Ot+6])**4)*(1-.5*Vt);return $t<ot-h||$t>ot+Xt?$t<ot?ot-h:ot+Xt:(G[z]=Ot+1,$t)}let Q=new Float32Array(_*w*A),it=Math.max(2,Math.round(.6/r/o)),ft=.5+.87*it*o*r,_t=Math.ceil(_/it),St=Math.ceil(w/it),Nt=Math.ceil(A/it),Wt=new Float32Array(_t*St*Nt),nt=rt=>Math.abs(Wt[rt]+.25)>ft;for(let rt=0,at=0;rt<Nt;rt++)for(let ut=0;ut<St;ut++)for(let z=0;z<_t;z++,at++)Wt[at]=b(M+(z+.5)*it*o,v+(ut+.5)*it*o,S+(rt+.5)*it*o);let gt=[];for(let rt=0,at=0;rt<Nt;rt++)for(let ut=0;ut<St;ut++)for(let z=0;z<_t;z++,at++){let q=Wt[at],j=(pt,Tt)=>pt&&Wt[Tt]<0!=q<0&&nt(Tt),Z=nt(at)&&!j(z>0,at-1)&&!j(z<_t-1,at+1)&&!j(ut>0,at-_t)&&!j(ut<St-1,at+_t)&&!j(rt>0,at-_t*St)&&!j(rt<Nt-1,at+_t*St),ot=z*it,dt=ut*it,lt=rt*it,ct=Math.min(_,ot+it);Z||gt.push([ot,dt,lt]);for(let pt=lt;pt<Math.min(A,lt+it);pt++)for(let Tt=dt;Tt<Math.min(w,dt+it);Tt++){let At=_*(Tt+w*pt);if(Z)Q.fill(q,At+ot,At+ct);else for(let Mt=ot;Mt<ct;Mt++)Q[At+Mt]=K(Mt,Tt,pt,At+Mt)}}let U=new Int32Array(Q.length),V=[1,_,_*w],W=o*r,et=[0,1,_,_+1,_*w,_*w+1,_*w+_,_*w+_+1],H=[],X=[],tt=new Float64Array(48),$=(rt,at,ut,z)=>{let q=E[Math.floor(v+(ut+.5)*o)-T]!==E[Math.floor(v+(ut+1.5)*o)-T],j=(M+(at+.5)*o)*r,Z=(v+(ut+.5)*o)*r,ot=(S+(z+.5)*o)*r,dt=0,lt=0,ct=0,pt=0,Tt=0;for(let Ot=0;Ot<8;Ot++)for(let It=0;It<3;It++){let Vt=Ot|1<<It;if(Vt===Ot)continue;let $t=Q[rt+et[Ot]],Xt=Q[rt+et[Vt]];if($t<0==Xt<0)continue;let fe=[(Ot&1)*W,(Ot>>1&1)*W,(Ot>>2)*W],pe=Xt<0,Oe=G[rt+et[pe?Vt:Ot]]-1,ze=G[rt+et[pe?Ot:Vt]]-1,De=pe?Xt:$t,$e=pe?$t:Xt,In=pe?-W:W,je=De/(De-$e);if(Oe>=0&&ze>=0){let zn=1,yn=[0,0,0];if(Oe!==ze){let xn=0;for(let Yn=0;Yn<3;Yn++){let F0=Yn===1?L1:1,va=D[Oe+Yn],Sa=D[ze+Yn];yn[Yn]=F0*(Sa-va),xn+=F0*(Sa-va)*((Yn?Yn===1?Z:ot:j)+fe[Yn]+(Yn===It&&pe?W:0)-(va+Sa)/2)}zn=Math.max(0,Math.min(1,-xn/(yn[It]*In||1))),g0(yn)}else q&&It===1&&(zn=.5,yn[1]=1);let Gi=-De/(D[Oe+4+It]*In),Ao=1+$e/(D[ze+4+It]*-In),pr=Oe;if(Gi>=0&&Gi<=zn?je=Gi:Ao>zn&&Ao<=1?(je=Ao,pr=ze):(je=zn,pr=-1),pr>=0)for(let xn=0;xn<3;xn++)yn[xn]=D[pr+4+xn];fe[It]+=(pe?1-je:je)*W;for(let xn=0;xn<3;xn++)tt[4*Tt+xn]=yn[xn];tt[4*Tt+++3]=yn[0]*fe[0]+yn[1]*fe[1]+yn[2]*fe[2]}else fe[It]+=(pe?1-je:je)*W;lt+=fe[0],ct+=fe[1],pt+=fe[2],dt++}lt/=dt,ct/=dt,pt/=dt;for(let Ot=0;Ot<6;Ot++)for(let It=0;It<4*Tt;It+=4){let Vt=tt[It+3]-tt[It]*lt-tt[It+1]*ct-tt[It+2]*pt;lt+=Vt*tt[It],ct+=Vt*tt[It+1],pt+=Vt*tt[It+2]}let At=(Ot,It)=>(It+Math.max(0,Math.min(W,Ot)))/r;U[rt]=X.length/3+1,H.push(at&&ut&&z?rt:-1);let Mt=m(At(lt,j),At(ct,Z),At(pt,ot));X.push(Mt[0],Mt[1],Mt[2])},st=rt=>{let at=Q[rt]<0;for(let ut=1;ut<8;ut++)if(Q[rt+et[ut]]<0!==at)return!0;return!1};for(let[rt,at,ut]of gt)for(let z=Math.max(0,ut-1);z<Math.min(A-1,ut+it);z++)for(let q=Math.max(0,at-1);q<Math.min(w-1,at+it);q++)for(let j=Math.max(0,rt-1);j<Math.min(_-1,rt+it);j++){let Z=j+_*(q+w*z);U[Z]||(st(Z)?$(Z,j,q,z):U[Z]=-1)}let vt=new Float64Array(X.length),bt=[],xt=[];for(let rt of H){if(rt<0)continue;let at=Q[rt]<0;for(let ut=0;ut<3;ut++){if(at===Q[rt+V[ut]]<0)continue;let z=V[(ut+1)%3],q=V[(ut+2)%3],j=U[rt]-1,Z=U[rt-(at?z:q)]-1,ot=U[rt-z-q]-1,dt=U[rt-(at?q:z)]-1;if(Z<0||ot<0||dt<0)continue;let lt=3*j,ct=3*Z,pt=3*ot,Tt=3*dt,At=X[pt]-X[lt],Mt=X[pt+1]-X[lt+1],Ot=X[pt+2]-X[lt+2],It=X[Tt]-X[ct],Vt=X[Tt+1]-X[ct+1],$t=X[Tt+2]-X[ct+2],Xt=[Mt*$t-Ot*Vt,Ot*It-At*$t,At*Vt-Mt*It];for(let fe of[lt,ct,pt,Tt])for(let pe=0;pe<3;pe++)vt[fe+pe]+=Xt[pe];g0(Xt),bt.push(j,Z,ot,dt),xt.push(Xt[0],Xt[1],Xt[2])}}let zt=Int32Array.from({length:X.length/3},(rt,at)=>at),Lt=new Int32Array(zt.length),Ht=rt=>{for(;zt[rt]!==rt;)rt=zt[rt]=zt[zt[rt]];return rt};for(let rt=0;rt<bt.length;rt++)zt[Ht(bt[rt])]=Ht(bt[rt-rt%4]);for(let rt=0;rt<bt.length;rt+=4)Lt[Ht(bt[rt])]++;let{pale:Ct}=Ou(c),Ut=[];for(let rt=0;rt<X.length;rt+=3){let at=[X[rt],X[rt+1],X[rt+2]],ut=at[1]<e[1],z=s(ut?[at[0],p,at[2]]:at);if(!z){Ut.push(void 0);continue}let q=[vt[rt],vt[rt+1],vt[rt+2]];g0(q);let j=lt=>Math.max(0,Math.min(1,t(at[0]+lt*q[0],at[1]+lt*q[1],at[2]+lt*q[2])/(.85*lt))),Z=(at[1]-p0*at[0]-m0*at[2])/r,ot=E[Math.min(E.length-1,Math.floor(Z-.5*q[1])-T)],dt=Ct(Z*r-.1*q[1])*(1+u*q[1])*ot.tone*(.2+.32*j(.4)+.58*j(1.2));Ut.push({at:z,n:q,shade:d+(1-d)*Math.max(.12,Math.min(2.6,dt)),low:ut})}for(let rt=0;rt<bt.length;rt+=4){let at=Ut[bt[rt]],ut=Ut[bt[rt+1]],z=Ut[bt[rt+2]],q=Ut[bt[rt+3]];if(!at||!ut||!z||!q||at.low&&ut.low&&z.low&&q.low||Lt[Ht(bt[rt])]<100)continue;let j=rt/4*3,Z=[xt[j],xt[j+1],xt[j+2]],ot=ct=>ct[0]*Z[0]+ct[1]*Z[1]+ct[2]*Z[2]>.95?ct:Z,dt=ot(at.n),lt=ot(z.n);n(at.at,ut.at,z.at,6,[at.shade,ut.shade,z.shade],dt,ot(ut.n),lt),n(at.at,z.at,q.at,6,[at.shade,z.shade,q.shade],dt,lt,ot(q.n))}}function k1(n,t,e,i,r,o){for(let C of[-1,1])t.push({x:-.78+7*C,y:1,rx:2,ry:2,tilt:0});let c=.3,a=-12,l=-1.5,h=76,u=50,d=C=>Float32Array.from({length:h*u},(R,L)=>C(a+L%h*c,l+Math.floor(L/h)*c)),s=C=>(R,L)=>{let I=Math.max(0,Math.min(h-1.01,(R-a)/c)),k=Math.max(0,Math.min(u-1.01,(L-l)/c)),D=Math.floor(I),N=Math.floor(k),B=I-D,F=k-N,O=D+h*N;return(C[O]*(1-B)+C[O+1]*B)*(1-F)+(C[O+h]*(1-B)+C[O+h+1]*B)*F},f=s(d((C,R)=>{let L=1/0;for(let I of t){let k=C-I.x,D=R-I.y,N=(k-I.tilt*D)/I.rx,B=(D+I.tilt*k)/I.ry,F=(Math.sqrt(Math.sqrt(N*N*N*N+B*B*B*B))-1)*Math.min(I.rx,I.ry);L=Math.min(L,F)}return L})),p=d((C,R)=>{let L=(C+.78)/6.8,I=Math.max(0,R-1.35)/8,k=Math.hypot(L,I),D=(k<1?-.25:.25)/(Math.hypot(L/6.8,I/8)||1),N=Math.abs(k-1)*7.3-1.4;for(let B=0;B<14;B++)N=Math.min(N,f(C+B*D*L/6.8,R+B*D*I/8));return N}),m=C=>{let R=[];return C.forEach((L,I)=>{let k=I%h,D=Math.floor(I/h),N=k+1<h?C[I+1]:L,B=D+1<u?C[I+h]:L;L<0!=N<0&&R.push(k+L/(L-N),D),L<0!=B<0&&R.push(k,D+L/(L-B))}),C.map((L,I)=>{let k=1/0;for(let D=0;D<R.length;D+=2)k=Math.min(k,(R[D]-I%h)**2+(R[D+1]-Math.floor(I/h))**2);return Math.sign(L)*c*Math.sqrt(k)})},b=.8,y=m(m(p).map(C=>C-b)),g=s(m(y.map(C=>C+2*b)).map(C=>C-b)),x=C=>sr(n.opening,n.bankStart,C),M=Math.round(n.terrainSeed)*7919+5,v=Ou(M),S=new Float32Array(28).fill(3),_=x(2);for(let C=0;C<o.length;C+=24){if(Math.abs(o[C+2]-2)>.8||Math.abs(o[C])>12)continue;let R=Math.round(o[C])+13;for(let L=R-1;L<=R+1;L++)S[L]=Math.max(S[L],Math.min(4.6,o[C+1]+1))}let w=(C,R)=>{if(R>9)return-1;let L=Math.max(0,Math.min(26.9,C/_+13)),I=Math.floor(L);return S[I]+(S[I+1]-S[I])*(L-I)+.132*(C-(C<0?-6.5:6.5))-R},A=(C,R)=>Math.max(0,Math.min(1,4*w(C,R))),P=(C,R,L)=>{let I=C/x(L),k=(I+.78)/6.8,D=Math.max(0,R-1.35)/8,N=Math.sqrt(k*k+D*D),B=R-.132*C-.06*L,F=Math.floor(B/.8),O=ar(F,31,M),G=Math.max(0,Math.ceil((L+.5+1.2*O)/1.2))*(.55+.35*ar(F,32,M)),K=g(I,Math.max(1.3,R))+.05+(N<1?G*Math.min(1,5-5*N,Math.max(0,R-2)/2.5):0),Q=N<1?1:Math.max(0,Math.min(1,-K/2)),it=w(C,R),ft=Math.max(0,Math.min(1,4*it)),_t=v.out(B)*(1-ft)+.5*ft,St=L-1-(.45+_t+.15*Math.max(0,it))*Q,Nt=-2.35-L,Wt=Math.max(St,Nt),nt=Math.max(0,K+.5),gt=Math.max(0,Wt+.5);return Math.sqrt(nt*nt+gt*gt)-.5+Math.min(0,Math.max(K,Wt)+.5)},E=(C,R)=>Math.min(R,1.15+3*Math.max(0,C[1]-3)),T=Math.max(1,x(2.6));I1((C,R,L,I,k,...D)=>{e(C,R,L,I,[E(C,k[0]),E(R,k[1]),E(L,k[2])],...D)},P,[-11*T,-.5,-3],[9.4*T,12.6,2.8],r?.3:.22,i?2:1,M,1.5,.1,0,.75,.25,([C,R,L])=>[C/x(L),R,L],A,-n.depth-.6)}var D1=101325,MM=jt({gasPressure:[D1,"Air pressure",.01,D1,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),kR={"Sea level":MM.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var vM=2501e3,SM=333500;var DR=vM/SM;var F1=49,wM=168,AM=4,TM=4*AM,PM=TM+84;var EM=PM+8*F1*wM;var CM=4*F1,zR=EM+4*CM,RM=9.81;var VR={slow:1,x:0,z:0,half:1,speed:Math.sqrt(2*6.4*RM)};var Js=6.4;var QR=jt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var qn=1,le=2,Qt=3,zu=4,Vu=5,b0=6,N1=7,B1=8,Ii=9,Gu=10,y0=11,Hu=12,Ki=13,LM=14,IM=15,kM=16,DM=17,U1={core:-.5,pane:-.42,wall:.03,ring:.09},z1=Fc(!1)[2].top+.22;function O1(n,t){return{x:Go+n*10.62,post:Go+n*9.17,z:-9.23-t*.91,high:10.75+.08*t,low:z1+1.16}}function Wu(n,t){let e=-n.depth-.4,i=Js-(n.riverEnabled?.15:.01),r=Go,[o,c,a]=Fc(n.riverEnabled);function l(S,_,w,A,P,E=6){t(S,_,w,E,P),t(S,w,A,E,P)}function h(S,_,w,A,P,E,T,C=A,R=T){let L=[S-_,P,C],I=[S+_,P,C],k=[S+_,P,w],D=[S-_,P,w],N=[S-_,E,A],B=[S+_,E,A],F=[S+_,E,w],O=[S-_,E,w],G=P===e?4:6;l(L,I,B,N,T,G),l(I,k,F,B,T,G),l(k,D,O,F,T,G),l(D,L,N,O,T,G),l(N,B,F,O,R,G),P!==e&&l(L,D,k,I,T)}function u(S,_,w,A,P){for(let E of[.18,.44])h(S,_,w-.02,w+.02,A+E,A+E+.04,Qt);for(let E=0;E<=P;E++)h(S-_+2*_*E/P,.023,w-.025,w+.025,A,A+.48,Qt)}function d(S,_,w,A,P=12,E="y"){function T(C,[R,L]){let I=2*C*Math.PI/P,k=L*Math.cos(I),D=L*Math.sin(I);return E==="y"?[S+k,_+R,w+D]:[S+R,_-k,w+D]}for(let[C,R]of A.entries()){let L=A[C+1];if(!L)break;let I=R[2],k=T(0,R),D=T(0,L);for(let N=1;N<=P;N++){let B=T(N,L),F=T(N,R);R[1]===0?t(k,D,B,6,I):L[1]===0?t(k,D,F,6,I):l(k,D,B,F,I),k=F,D=B}}}function s(S,_,w,A,P,E,T,C=12){let R=(L,I,k)=>[S+E*Math.cos(2*L*Math.PI/C),I,k+E*Math.sin(2*L*Math.PI/C)];for(let L=0;L<C;L++)l(R(L,_,A),R(L,w,P),R(L+1,w,P),R(L+1,_,A),T)}function f(S){let{x:_,post:w}=O1(S,0),A=z1;h(_,.42,-11.6,-8.67,A,A+.07,le),h(_,.27,-11.42,-8.85,A+.07,A+.42,Qt),h(_,.31,-11.46,-8.81,A+.42,A+.46,Qt);for(let E=0;E<17;E++){let T=-11.32+E*.149;for(let C of[-1,1])h(_+C*.335,.065,T-.02,T+.02,A+.1,A+.4,Qt)}for(let E of[-1,1])h(_+E*.2,.025,-11.34,-11.26,A+.46,A+.7,Qt);d(_,A+.78,-11.3,[[-.36,0,Qt],[-.36,.13,Qt],[.36,.13,Qt],[.36,0,Qt]],10,"x");let P=[];for(let E=0;E<7;E++)P.push([E*.075,.115,le],[E*.075+.045,.058,le]);for(let E=0;E<3;E++){let{z:T,high:C,low:R}=O1(S,E);h(w,.29,T-.087,T+.087,C-.13,C+.05,Qt),d(_,A+.46,T,[[0,.1,Qt],[.05,.1,Qt],[.05,0,Qt]],8),d(_,A+.52,T,[...P,[.53,.05,le]],8),d(_,A+1.05,T,[[0,.05,Ii],[.09,.05,Ii],[.12,.075,Ii],[.16,.075,Ii],[.16,0,Ii]],8);for(let L=0;L<4;L++){let I=.05+L*.032,k=C+(R-C)*I-4*(.33+.09*E)*I*(1-I);d(w+(_-w)*I,k-.012,T,[[0,0,le],[0,.062,le],[.024,.062,le],[.024,0,le]],7)}}}h(r,4.08,-11,n.riverEnabled?-3.38:-3.26,e,i,le);for(let S of[-1,1]){let _=r+S*4.17;h(_,.59,-9,-2.86,e,7.62,le,-1.7),h(_,.7,-8.8,-2.74,7.62,7.86,le),h(_,.5,-5.2,-2.94,7.86,8.26,le),h(_,.36,-5,-3.1,8.26,8.62,le),h(_,.44,-5.1,-3.02,8.62,8.72,y0);let w=r+S*6.26;h(w,1.67,-12,-3.94,e,6.92,le,-2.9),h(w,1.75,-9.8,-3.2,6.92,7.16,le),u(w,1.63,-3.32,7.16,6);for(let A of[-1,0,1])h(w+A*1.5,.19,-4.1,-3.3,e,6.92,le,-1.7);for(let A of[-1,1]){let P=w+A*.75,E=T=>-3.72+.82*(6.92-T)/(6.92-e);s(P,e,6.9,E(e),E(6.9),.36,DM,16);for(let T=.6;T<6.9;T+=1.05)d(P,T,E(T),[[-.07,.35,Qt],[-.07,.43,Qt],[.07,.43,Qt],[.07,.35,Qt]],16)}for(let[A,P,E,T]of hu(n.riverEnabled)){let C=r+S*A;h(C,.038,E-.76,E+.034,P+.14*T,P+.19*T,Qt),d(C,P,E,[[-.08*T,0,N1],[-.06*T,.087*T,N1],[.04*T,.1*T,le],[.04*T,.193*T,Qt],[.077*T,.193*T,Qt],[.16*T,.053*T,Qt],[.16*T,0,Qt]])}}let p=Dc(n.riverEnabled);for(let S=-1;S<=1;S++){let _=r+S*2.4;h(_,1.18,-4.57,-4.15,p-.52,p,b0);for(let w of[-.52,-.063])h(_,1.19,-4.23,-3.87,p+w,p+w+.063,Qt);for(let w=0;w<6;w++){let A=_-1.14+.38*(w+w%2),P=A+(w%2?-.38:.38),E=p-.46,T=p-.06;l([A-.04,E,-3.92],[A+.04,E,-3.92],[P+.04,T,-3.92],[P-.04,T,-3.92],Ii);for(let C of[-1,1]){let R=A+C*.04,L=P+C*.04,I=C===-1?-4.15:-3.92,k=C===-1?-3.92:-4.15;l([R,E,I],[R,E,k],[L,T,k],[L,T,I],Qt)}(w%2===0||w===5)&&h(A,.072,-3.96,-3.88,E-.025,E+.051,Qt),w%2===0&&h(P,.072,-3.96,-3.88,T-.051,T+.025,Qt)}h(_,.518,-4.6,-3.9,p+.25,p+.343,Qt);for(let w of[-.394,.394])h(_+w,.079,-4.396,-4.1,p+.343,p+.703,Qt,-3.999),h(_+w,.088,-4.41,-4.091,p+.703,p+.735,Ii);d(_,p+.583,-4.25,[[-.534,0,Ii],[-.534,.072,Qt],[-.301,.072,Qt],[-.301,.223,Ii],[-.254,.223,Qt],[-.254,.145,IM],[.254,.145,Qt],[.254,.223,Ii],[.301,.223,Qt],[.301,.072,Qt],[.534,.072,Ii],[.534,0,Ii]],12,"x")}for(let S of[-1,1])h(r+S*1.2,.11,-8.8,-3.89,i,p,le);h(r,4.59,-9,-3.55,p,p+.25,le),u(r,3.62,-3.62,p+.25,13);function m(S,_,w,A){let P=(T,C,R)=>[S+A*T+w*R,C,_-w*T+A*R];function E(T,C,R,L,I,k,D){l(P(T-C,I,L),P(T+C,I,L),P(T+C,k,L),P(T-C,k,L),D),l(P(T+C,I,L),P(T+C,I,R),P(T+C,k,R),P(T+C,k,L),D),l(P(T-C,I,R),P(T-C,I,L),P(T-C,k,L),P(T-C,k,R),D),l(P(T-C,k,L),P(T+C,k,L),P(T+C,k,R),P(T-C,k,R),D),l(P(T-C,I,R),P(T+C,I,R),P(T+C,I,L),P(T-C,I,L),D)}return{at:P,slab:E}}function b(S,_,w,A,P,E,T=.16){let{pitch:C,bottom:R,top:L}=P,{core:I,pane:k,wall:D,ring:N}=U1,{at:B,slab:F}=m(S,_,w,A),O=C*.37,G=R+.28,K=L-.26,Q=Math.min(.84*O,(K-G)*.3),it=P===o?14:8,ft=(St,Nt=0)=>K-Q*(1-Math.sqrt(1-St*St))+Nt,_t=P===o?.36:.17;for(let St=0;St<=E;St++){if(P===c&&A>0&&St>0&&St<E-1)continue;let Nt=(St-E/2)*C,Wt=St===0||St===E,nt=Wt?T:C*.09,gt=Wt?Nt+Math.sign(Nt)*(T-.16):Nt,U=P===o?L+.56:L-.1;if(F(gt,nt,I,_t,R+.092,U,qn),F(gt,nt+.05,I,_t+.05,U,U+.1,le),St===E)break;let V=Nt+C*.5,W=($,st,vt)=>B(V+$,st,vt),et=K-Q,H=W(0,G,k);t(H,W(O,G,k),W(O,et,k),6,zu),t(H,W(-O,et,k),W(-O,G,k),6,zu);let X=($,st,vt,bt,xt,zt,Lt)=>l(W($,vt,xt),W(st,vt,zt),W(st,bt,zt),W($,bt,xt),Lt);X(-O,O,R,G,D,D,qn),X(-C*.5,-O,R,L,D,D,qn),X(O,C*.5,R,L,D,D,qn),X(-O,-O,G,et,D,k,qn),X(O,O,G,et,k,D,qn);let tt=C*.075;for(let $=0;$<it;$++){let st=-Math.cos(Math.PI*$/it),vt=-Math.cos(Math.PI*($+1)/it),bt=O*st,xt=O*vt,zt=(Lt,Ht,Ct,Ut)=>l(W(bt,ft(st,Lt),Ct),W(xt,ft(vt,Lt),Ct),W(xt,ft(vt,Ht),Ct),W(bt,ft(st,Ht),Ct),Ut);t(H,W(xt,ft(vt),k),W(bt,ft(st),k),6,zu),zt(0,tt,N,le),l(W(bt,ft(st),k),W(xt,ft(vt),k),W(xt,ft(vt),N),W(bt,ft(st),N),le),l(W(bt,ft(st,tt),N),W(xt,ft(vt,tt),N),W(xt,ft(vt,tt),D),W(bt,ft(st,tt),D),le),l(W(bt,ft(st,tt),D),W(xt,ft(vt,tt),D),W(xt,L,D),W(bt,L,D),qn)}F(V,C*.045,k,.15,K-.05,Math.min(L,K+.24),le),F(V,O+.06,k,.16,G-.12,G,le)}}function y(S,_,w=0){let{bays:A,pitch:P,z:E,bottom:T,top:C}=_,R=A*P*.5,{core:L}=U1,I=w?.32:0,k=(N,B,F,O)=>h(S+w*I,R+N+I,-18.6-N,E+N,B,F,O),D=w?.25:.2;h(S+w*(I-D),R+I-D,-18.6-L,E+L,T,C,qn),k(.2,T,T+.126,le),k(.24,C,C+.135,le),k(.24,C+.135,C+.22,y0),b(S,E,0,1,_,A),_===o?b(S,-18.6,0,-1,_,3,.4):b(S,-18.6,0,-1,_,A),w&&b(S+w*(R+.64),-13.16,w,0,_,11,.4)}function g(S,_,w,A){let P=A+.644,E=A+.162;h(S,w+.09,_-.878,_+.878,A,E,y0);for(let T of[-1,1]){let C=S-w*T,R=S+w*T,L=_+T*.8;l([C,E,L],[R,E,L],[R,P,_],[C,P,_],LM),t([R,E,L],[R,E,_-T*.8],[R,P,_],6,Qt)}h(S,w+.05,_-.065,_+.065,P-.039,P+.035,y0)}function x(S,_,w,A){let P=_-(A?1.45:1.9),E=A?_+1.6:-7.2,T=A?11.38:7.16;A?h(S,1.6,P,E,e,11.2,qn):(h(S,1.72,P-.05,E+.2,e,T+.3,le,-5.6),h(S,1.32,P+.28,E-.28,T,11.2,qn),C(S,E,0,1,T+.3),C(S+w*1.6,_,w,0,a.top+.22)),h(S,1.68,P-.08,E+.08,11.2,11.38,le);for(let R of[-1,1])for(let L of[P+.26,E-.26])h(S+R*1.34,.26,L-.26,L+.26,T,11.72,qn),h(S+R*1.34,.31,L-.31,L+.31,11.72,11.82,le);h(S,1.3,P+.5,E-.45,11.38,11.9,qn),h(S,1.37,P+.43,E-.38,11.9,12.02,le),h(S,1.18,_-1.18,Math.max(_+1.18,E-.9),12.02,Za,le);function C(R,L,I,k,D){let{at:N,slab:B}=m(R,L,I,k),F=1.08;l(N(-F,D,-.27),N(F,D,-.27),N(F,11.2,-.27),N(-F,11.2,-.27),Hu);let O=F/2;for(let G=1;G<4;G++)B(G*O-F,.11,-.28,-.05,D,11.2,qn);B(0,F,-.28,-.02,D-.02,D+.16,le)}}function M(S){h(S,.44,-8.05-.5,-8.05+.7,e,a.bottom,le,-5.9),h(S,.4,-8.05-.45,-8.05+.6,a.bottom,10.3,qn),h(S,.46,-8.05-.51,-8.05+.66,10.3,10.42,le),h(S,.29,-8.05-.34,-8.05+.45,10.42,10.8,qn),h(S,.35,-8.05-.4,-8.05+.51,10.8,10.9,y0),h(S,.09,-8.05+.59,-8.05+.615,a.bottom+.5,10.05,Hu)}if(!n.riverEnabled){h(r,6,-18.6,-6.07,e,o.bottom,Qt);for(let S=-1;S<=1;S++)h(r+2.76*S,1.353,-18.676,-18.562,-.25,o.bottom-.22,kM);for(let S of[-1.5,-.5,.5,1.5])h(r+2.76*S,.161,-19.065,-18.538,-.25,o.bottom-.22,le);h(r,4.337,-19.119,-18.55,o.bottom-.22,o.bottom,le)}if(!n.riverEnabled)for(let S of[-1,1])h(r+S*5.32,.71,-7.5,-6.03,6.9,o.bottom+.03,le);y(r,o),y(r,c);let v=c.top+.22;for(let S=0;S<3;S++)g(r,-11.4-S*2.9,3.4,v);for(let S=0;S<3;S++){let _=2.3-S*.58,w=v+.36*S-.36;h(r,_,-10.5,-9.62+.03*S,S?w:c.bottom,w+.36,qn),h(r,_+.06,-10.56,-9.56+.03*S,w+.36,w+.45,le)}for(let S=-2;S<=2;S++)h(r+S*.42,.1,-9.6,-9.48,c.bottom+.3,v+.9,Hu);for(let S of[-1,1]){let _=r+S*pp;h(r+S*10.72,1.75,-18.6,-7.7,e,a.bottom,le,-6.35);for(let w of[-.45,.45])h(_+S*w,.2,-8.1,-7.2,e,a.bottom,le,-5.3);y(_,a,S),M(r+S*12.1);for(let w=0;w<3;w++)g(_+S*.2,-13.1-w*2.1,1.35,a.top+.22);f(S);for(let w of[!1,!0]){let A=r+S*(w?5.61:7.54),P=w?-17.32:-10.24;x(A,P,S,w);let E=mp(n),T=Za+E;d(A,Za,P,[[0,1.14,le],[.16,1.14,Ki],[.22,1.05,Ki],[.4,1.05,Vu],[.4,.8,Vu]],32);let C=Za+.4,R=E-1.5,L=(D,N)=>{let B=D*Math.PI/32,F=.98-.4*N-.055*(1-Math.cos(16*B))*.5;return[A+F*Math.cos(B),C+R*N,P+F*Math.sin(B)]};for(let D=0;D<64;D++)l(L(D,0),L(D,1),L(D+1,1),L(D+1,0),Vu);d(A,T,P,[[-1.16,.5,Ki],[-1.12,.63,Ki],[-1.02,.63,Ki],[-.92,.77,Ki],[-.8,.77,Ki],[-.8,.62,Ki],[-.34,.6,Ki],[-.26,.7,Ki],[-.05,.7,Ki],[0,.66,b0],[0,.5,b0],[-1,.5,b0],[-1,0,b0]],32);let I=Math.round(R/.31),k=D=>P+.98+.085-.4*D;for(let D of[-1,1])s(A+D*.16,C,C+R,k(0),k(1),.021,Gu);for(let D=0;D<I;D++){let N=(D+.5)/I,B=C+R*N,F=k(N);if(h(A,.16,F-.015,F+.015,B-.014,B+.014,Gu),D%4===0||D===I-1)for(let O of[-1,1])h(A+O*.16,.023,F-.16,F,B-.031,B+.031,Gu)}for(let D of[.16,.34])d(A,T-.8+D,P,[[0,.72,Qt],[0,.76,Qt],[.04,.76,Qt],[.04,.72,Qt]],24);for(let D=0;D<12;D++){let N=D*Math.PI/6+.2,B=A+.74*Math.cos(N),F=P+.74*Math.sin(N);h(B,.02,F-.02,F+.02,T-.8,T-.42,Qt)}for(let D of[-1,1]){let N=A+.33*S*D;h(N,.035,P+.64*D-.035,P+.64*D+.035,T-.8,T-.38,Qt),d(N,T-.38,P+.64*D,[[0,.101,Qt],[.037,.101,B1],[.169,.086,B1],[.19,.064,Qt],[.19,.093,Qt],[.222,0,Qt]],8)}}}}var Yo=6,FM=6.125,V1=6.1875,G1=6.25,NM=6.375,{sin:Nr,cos:Ks,max:x0,min:Qc,hypot:H1,PI:q1}=Math,W1=2*q1,M0=1.16,tl=.77,oi=M0+8*tl,BM=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],UM=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function X1(n,t){let e=90731,i=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),r=(d,s)=>{let f=2.48*(sr(n.opening,x0(.6,n.bankStart),s)-1),p=d<0&&n.fire?1.23*Qc(1,x0(0,(s-1.6)/1.43)):0;return d*Qc(2.85,x0(p,f))};function o(d,s=Yo,f=.016){let p=.84+.24*i(),m=[0,1,2].map(g=>d.reduce((x,M)=>x+M[g]/8,0)),b=(...g)=>{let x=g[0];for(let M=2;M<g.length;M++){let v=g[M-1],S=g[M],_=v.map((P,E)=>P-x[E]),w=S.map((P,E)=>P-x[E]);(_[1]*w[2]-_[2]*w[1])*(x[0]-m[0])+(_[2]*w[0]-_[0]*w[2])*(x[1]-m[1])+(_[0]*w[1]-_[1]*w[0])*(x[2]-m[2])>0?t(x,v,S,s,p):t(x,S,v,s,p)}},y=d.map((g,x)=>{let M=f*(.6+2*i()**3);return[1,2,4].map(v=>{let S=[...g];for(let _ of[1,2,4]){if(_===v)continue;let w=d[x^_],A=M/H1(w[0]-g[0],w[1]-g[1],w[2]-g[2]);for(let P of[0,1,2])S[P]+=A*(w[P]-g[P])}return S})});for(let g=0;g<3;g++){let x=(g+1)%3,M=(g+2)%3,v=1<<g,S=1<<x,_=1<<M;for(let w of[0,v])b(y[w][g],y[w|S][g],y[w|S|_][g],y[w|_][g]);if(f)for(let w of[0,S,_,S|_])b(y[w][x],y[w|v][x],y[w|v][M],y[w][M])}if(f)for(let[g,x,M]of y)b(g,x,M)}function c(d,s,f,p,m,b,y,g){o(Array.from({length:8},(x,M)=>[d+(M&1?f:-f),M&2?b:m,s+(M&4?p:-p)]),y,g)}function a(d,s,f,p,m){let b=[d-f,m,s+p],y=[d+f,m,s-p];t(b,[d+f,m,s+p],y,4,.9),t(b,y,[d-f,m,s-p],4,.9)}function l(d,s,f){let m=x0(...f.map(([y])=>y)),b=(y,g)=>{let[x,M]=f[y],[v,S]=f[x0(0,y-1)],[_,w]=f[Qc(f.length-1,y+1)],A=W1*g/24,P=H1(_-v,w-S),E=[d+x*Nr(A),M,s+x*Ks(A)],T=[(w-S)/P*Nr(A),(v-_)/P,(w-S)/P*Ks(A)];return{p:E,n:T,shade:1-1.5*(m-x)}};for(let y=1;y<f.length;y++)for(let g=0;g<24;g++){let x=b(y-1,g),M=b(y-1,g+1),v=b(y,g),S=b(y,g+1);t(x.p,M.p,v.p,Yo,[x.shade,M.shade,v.shade],x.n,M.n,v.n),t(v.p,M.p,S.p,Yo,[v.shade,M.shade,S.shade],v.n,M.n,S.n)}}function h(d,s,...f){let p=W1/40,m=(y,[g,,x])=>{let M=p*y,v=(.507-.12*(g-M0)/(oi-M0))*(y%2?.957:1);return[d+v*Nr(M),g+(x?.(M)??0),s+v*Ks(M)]},b=f.at(-1);for(let y=0;y<40;y++){let g=p*y,x=g+p,M=[Nr(g),0,Ks(g)],v=[Nr(x),0,Ks(x)],[S,_]=y%2?[2,0]:[4,2];for(let w=1;w<f.length;w++){let A=f[w-1],P=f[w],E=m(y+1,A),T=m(y,P);t(m(y,A),E,T,V1,[S+A[1],_+A[1],S+P[1]],M,v,M),t(T,E,m(y+1,P),V1,[S+P[1],_+A[1],_+P[1]],M,v,v)}}for(let y=0;b[2]&&y<20;y++){let g=m(10+y,b),x=m(11+y,b),M=m(9-y,b),v=m(10-y,b);y>0&&t(g,x,v,Yo,b[1]),y<19&&t(v,x,M,Yo,b[1])}}for(let d of[-1,1]){for(let f=0;f<5;f++){let p=5.2-f*2.3,m=d*3.84-.68+r(d,p),b=f===0?d>0?2:4:f===1?6:8;c(m,p,.99,.99,-n.depth-.1,.7,FM),c(m,p,1.02,1.02,.7,.804),a(m,p,.966,.966,.79),c(m,p,.65,.65,.804,.95),l(m,p,BM);for(let y=0;y<b;y++){let g=M0+y*tl,x=.84+.2*i();h(m,p,[g,.4],[g+.03,x],[g+tl,x])}if(f<2){let y=M0+b*tl,g=x=>.3+(f?-d:d)*.2*Nr(x)+.04*Nr(3*x+p)+.02*Nr(8*x);h(m,p,[y,.4],[y+.03,.95],[y,1,g]);continue}l(m,p,UM),c(m,p,.655,.655,oi+.31,oi+.385,G1),c(m,p,.69,.69,oi+.385,oi+.47)}let s=d*3.84-.68;for(let f of[-1,1])c(s,-1.7+f*1.4545,.54,1.4545,oi+.47,oi+.8);c(s,-1.7,.53,2.9,oi+.8,oi+.93,NM);for(let f=0;f<24;f++)for(let p of[-1,1])c(s+p*.57,1.1-f*.243,.045,.06,oi+.82,oi+.93,Yo,0);for(let f=0;f<5;f++)f!==(d>0?2:1)&&c(s,.66-f*1.18,.64,.59,oi+.93,oi+1.1);d>0&&zo(t,"cornice",(f,p,m)=>[s+f,oi+.66+p,1.209+m]);for(let f=0;f<5;f++)for(let p=0;p<7;p++){let m=5.48-p*1.24,b=d*(2.36+f*.39)-.64+r(d,m),y=Qc(.77,f*.18+.108+i()*.036);c(b,m,.222,.62,-n.depth-.08,y+.014,Yo,f<2?.011:0),a(b,m,.208,.6,y)}}function u(d,s,f,p,m){o(Array.from({length:8},(b,y)=>{let g=(d+(y&1))*q1/23,x=y&2?f:s;return[-.68+(3.42+x)*Ks(g),8.275+(.81+x)*Nr(g),y&4?p:-4.56]}),m)}for(let d=0;d<23;d++){if(d===11){u(d,-.06,.94,-3.2,G1);continue}u(d,0,.7,-3.39),u(d,.68,.82,-3.31)}}var ht=2*Math.PI,Z1=[0,0,0],Br=.82,ki=10,xe=11,he=12,Zo=13,cr=14,Di=15,v0=16,S0=18,qu=19,Xu=20;function el(n,[t,e,i],r,o){let c=Math.cos(r)*o,a=Math.sin(r)*o,l=([h,u,d])=>[t+c*h+a*d,e+o*u,i-a*h+c*d];return(h,u,d,s)=>n(l(h),l(u),l(d),s===Br?4:5.125,s)}function mo(n,t){return(e,i,r,o)=>n(e,i,r,t,o)}function on(n,t,e,i,r,o){n(t,e,i,o),n(t,i,r,o)}var He=(n,t,e)=>[Math.sin(n)*t,Math.cos(n)*t,e];function ue(n,[t,e,i],r,o,c=0){let a=Math.cos(c),l=Math.sin(c);function h(u,[d,s]){let f=u*ht/o,p=s*Math.cos(f);return[t+s*Math.sin(f),e+d*a-p*l,i+d*l+p*a]}for(let[u,d]of r.entries()){let s=r[u+1];if(!s)break;let f=h(0,d),p=h(0,s);for(let m=1;m<=o;m++){let b=h(m,s),y=h(m,d);d[1]&&n(f,y,b,d[2]),s[1]&&n(f,b,p,d[2]),f=y,p=b}}}function ju(n,t,e,i,r=12){let o=Array.from({length:r/2+1},(c,a)=>[-e*Math.cos(ht*a/r),a===0||a===r/2?0:e*Math.sin(ht*a/r),i]);ue(n,t,o,r)}function mt(n,[t,e,i],r,o,c,a,l=0,h=0){let u=Math.cos(l),d=Math.sin(l),s=Math.cos(h),f=Math.sin(h);function p(m,b){let y=m===0||m===3?-r:r,g=m<2?c:-c,x=u*y+d*b;return[t+s*x+f*g,e+u*b-d*y,i-f*x+s*g]}for(let m=0;m<4;m++){let b=(m+1)%4;on(n,p(m,-o),p(b,-o),p(b,o),p(m,o),a)}on(n,p(0,o),p(1,o),p(2,o),p(3,o),a),on(n,p(3,-o),p(2,-o),p(1,-o),p(0,-o),a)}function j1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Y1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function Fe(n,t,e,i,r,o=6){let c=Y1([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),a=Y1(j1(c,Math.abs(c[2])>.95?[1,0,0]:[0,0,1])),l=j1(a,c);function h(u,d){let s=i*Math.cos(ht*d/o),f=i*Math.sin(ht*d/o);return[u[0]+s*a[0]+f*l[0],u[1]+s*a[1]+f*l[1],u[2]+s*a[2]+f*l[2]]}for(let u=0;u<o;u++)on(n,h(t,u),h(e,u),h(e,u+1),h(t,u+1),r)}var Xn=0,Ne=6+9/256,wt=6+10/256,ae=6+11/256,Qs=6+13/256,$1=6+14/256,OM=6+15/256,si=6+17/256,Ur=6+18/256,zM=6+19/256,$s=6+20/256,J1=6+21/256,Q1=6+22/256,K1=6+23/256,Or=6+25/256,Tn=[-1,1];function Yu({face:n},t,e,i,r,o,c,a){let l=(u,d,s)=>[Math.sin(u)*d,t+Math.cos(u)*d,e+s],h=Math.PI/c;for(let u=0;u<c;u++){let d=u*2===c-1,s=u*h-ht/4,f=s+h,p=r*(d?.94:1),m=o*(d?1.052:1),b=i+(d?.138:.034*Math.sin(3*u)),y=.84+.11*Math.cos(u*3.62),g=[l(s,p,b),l(f,p,b),l(f,m,b),l(s,m,b)],x=[l(s,p,-i),l(f,p,-i),l(f,m,-i),l(s,m,-i)];n(...g,Or,y),n(x[3],x[2],x[1],x[0],Ne,y);for(let[A,P]of[[0,1],[1,2],[2,3],[3,0]])n(x[A],x[P],g[P],g[A],Ne,y*.76);let M=s+h*.076,v=f-h*.076,S=p+.067,_=m-.067,w=b+.054;n(l(M,S,w),l(v,S,w),l(v,_,w),l(M,_,w),d?ae:a,y),n(l(M,S,b),l(v,S,b),l(v,S,w),l(M,S,w),wt),n(l(M,_,w),l(v,_,w),l(v,_,b),l(M,_,b),wt),n(l(M,S,b),l(M,S,w),l(M,_,w),l(M,_,b),wt),n(l(v,S,w),l(v,S,b),l(v,_,b),l(v,_,w),wt)}}function tm({face:n},t,e,i,r){for(let o=0;o<r;o++){let c=e-.172*(o+.5),a=.52+o%2*ht/4,l=(h,u)=>{let d=h*ht/8,s=(.081+u)*Math.sin(d);return[t+Math.cos(a)*s,c+(.129+u)*Math.cos(d),i+Math.sin(a)*s]};for(let h=0;h<8;h++)n(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),wt)}return e-.172*r}function em(n,t,e,i,r,o,c){for(let a=0;a<18;a++){let l=a*2.39996,h=Math.sqrt((a+.5)/18),u=t+r*Math.sin(l)*h,d=i+o*Math.cos(l)*h,s=.085+.035*Math.sin(a*8.31),f=c&&a%3===0?$1:a%4===0?wt:$s;mt(n,[u,e+.062*(1-h),d],s,s*.78,s,f,l,l*3.1)}}function ta({block:n,plaque:t,face:e},i,r,o,c,a){n(i,o,c+.096,.062,r-.09,r+a+.07,$s);let l=o+.079;e([i-c,r,l],[i+c,r,l],[i+c,r+a,l],[i-c,r+a,l],Q1);for(let h of Tn){n(i+h*c,o+.087,.044,.079,r,r+a,wt);let u=r+(h>0?a:0);n(i,o+.088,c+.074,.123,u-.054,u+.061,wt),t(i,u,o+.207,.076,.071,.029,ae,ht/8)}for(let h=-1;h<=1;h++){let u=i+c*h*.48;for(let d of Tn){let s=u+d*.024,f=o+.138;e([u,r,f],[s,r,l],[s,r+a,l],[u,r+a,f],wt)}}for(let h of[.17,.76])n(i,o+.124,c,.033,r+h*a,r+h*a+.048,wt)}function VM({block:n,plaque:t},e,i,r){n(0,i-.52,r,.601,e-.273,e,Ne),n(0,i+.093,r,.081,e-.207,e-.057,wt);let o=Math.ceil(r);for(let c=-o;c<=o;c++){let a=(r-.091)*c/o;n(a,i,.035,.042,e,e+.818,wt),n(a,i,.059,.057,e-.247,e+.145,wt),t(a,e-.126,i+.159,.054,.05,.047,ae,ht/8)}for(let c of[.341,.804])n(0,i,r,.045,e+c-.041,e+c+.039,wt)}function GM(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:c}=n;for(let u of Tn){let d=7.632*u;for(let s of[2.122,5.363]){i(d,s,.621,.744,e,.73,Xn),i(d,s,.493,.522,.71,4.69,Xn),i(d,s,.698,.791,-.306,.608,Ne),i(d,s,.729,.834,.603,.794,Or),i(d,s,.644,.781,.793,4.169,Ne,.87,.521,.569),i(d,s,.644,.668,4.162,4.322,wt),i(d,s,.633,.689,4.31,4.72,Ne,1,.717,.981);for(let f of Tn){i(d+f*.394,s+.623,.052,.073,.793,4.164,wt,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])o(d+f*.394,p,s+.699,.049,.055,.036,ae)}ta(n,d,2.046,s+.71,.216,1.694)}i(d,3.51,.701,3.039,4.716,5.051,Ne),i(d,3.539,.771,3.073,4.834,4.944,wt),i(d,3.501,.632,2.719,5.049,9.27,Ne),i(d,3.57,.741,2.981,8.176,8.467,Or),i(d,3.534,.768,3.083,8.179,8.292,wt),ta(n,d,5.801,6.23,.332,1.991);for(let s=0;s<=3;s++)i(d+(s-1.5)*.442,6.512,.031,.035,5.04,5.82,wt);i(d,6.514,.724,.046,5.766,5.841,wt),i(u*7.828,2.667,.418,3.736,e,9.33,Xn),i(u*7.828,2.667,.447,3.767,-.148,9.38,Ne,.67)}let a=-6.327,l=6.014;i(-6.984,l,1.07,.14,6.98,7.262,Qs),i(-7.273,l,.102,.115,5.992,7.004,wt,1,.102,.115,.863);for(let u of[a-.366,a+.254])i(u,l,.052,.182,6.912,7.308,wt),o(u,7.136,l+.176,.043,.061,.047,ae);ue(r,[a,6.907,l],[[-.167,0,wt],[-.167,.227,ae],[.165,.226,wt],[.165,.198,ae],[.182,.179,wt],[.182,0,wt]],12,ht/4);let h=3.961;t?Fe(r,[a,6.908,l],[a,h,l],.057,wt):tm(n,a,6.866,l,17);for(let u of Tn)Fe(r,[a,h+.051,l],[a+u*.382,h-.736,l],.031,wt);c(a,l,[[h-1.091,0,wt],[h-1.091,.239,wt],[h-.942,.338,ae],[h-.856,.359,wt],[h-.741,.415,ae],[h-.68,.419,wt],[h-.687,0,wt]],t?10:18),em(r,a,h-.635,l,.282,.297,!0)}function HM({face:n,plaque:t},e,i){let{die:r,z:o}=Zi;function c(u,d,s,f){return[[r-d+f,u,o+s],[r+d-f,u,o+s],[r+d,u,o+s-f],[r+d,u,o-s+f],[r+d-f,u,o-s],[r-d+f,u,o-s],[r-d,u,o-s+f],[r-d,u,o+s-f]]}let a=c(i,.191,.204,.036),l=c(e+.302,.237,.193,.061),h=a;for(let u of[c(i+.048,.203,.211,.036),c(i+.136,.286,.249,.061),c(e+.229,.286,.249,.061),l]){for(let[d,s]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])n(h[d],h[s],u[s],u[d],Ur,d%2?1.34:.86);h=u}for(let[u,d,s]of[[1,2,3],[3,4,5],[5,6,7]])n(a[s],a[d],a[u],a[0],Ur),n(l[0],l[u],l[d],l[s],Ur);for(let u of Tn){let d=o+u*.247;for(let s of[e+.19,e-.241])t(r,s,d,.224,.024,u*.029,Ur,0,.11);t(r,e,d,.142,.141,u*.036,Ur,ht/8),t(r,e,d+u*.034,.087,.088,u*.024,Ur,ht/8);for(let s of Tn)t(r+s*.187,e,d,.027,.029,u*.022,Ur,ht/8)}}function nm(n,t){let{bed:e,block:i,draw:r,plaque:o}=n;GM(n,t);let c=4.72;Yu(n,c,-1.04,.45,2.751,3.633,17,wt),Yu(n,c,0,.594,2.69,3.617,19,Or);for(let a of Tn){let l=a*3.396;i(l,-.452,.673,1.013,e,c-.047,Xn),i(l,-.452,.78,1.158,-.255,.678,Ne),i(l,-.452,.711,1.041,.678,c,Ne),i(l,-.456,.787,1.129,.678,.912,Or),i(l,-.416,.794,1.104,4.321,c,Or),i(l,-.414,.803,1.113,4.322,4.391,ae);for(let s of Tn)i(l+s*.526,.621,.067,.046,.912,4.327,wt);ta(n,l,1.939,.613,.251,1.401),i(l+a*.078,-.591,.832,.809,c,9.76,Ne),i(a*5.978,-.902,1.929,1.631,e,10.89,Xn),i(a*5.978,-.902,1.982,1.659,-.291,10.92,Ne,.76);for(let s=0;s<3;s++){let f=a*(4.478+1.211*s);for(let p of[1.18,4.651,8.21])ta(n,f,p,.78,.303,1.862);i(f+.57*a,.668,.16,.31,.179,10.83,Or)}for(let s of[.694,3.61,7.177])i(a*5.994,.739,2.021,.372,s,s+.372,Ne),i(a*5.994,1.081,2.057,.071,s+.21,s+.285,ae);let h=a*2.476;i(h,.903,.149,.73,7.787,8.211,wt),i(h,1.477,.176,.179,7.721,8.349,Qs),o(h,7.963,1.656,.112,.111,.043,ae,ht/8);let u=tm(n,h,7.854,1.463,t?10:17),d=4.201;t&&Fe(r,[h,u,1.463],[h,4.942,1.463],.042,wt),i(h,1.463,.136,.128,d,t?4.98:u,wt);for(let s of[d+.109,d+.529])i(h,1.463,.151,.146,s,s+.074,ae)}for(let a=-8;a<=8;a++){let l=a*.262,h=7.148-.203*l*l;i(l,-.71,.048,.062,h,8.605,wt),i(l,-.71,.012,.019,h-.16,h,ae,1,.048,.062)}i(0,-.649,2.801,.091,7.644,7.842,wt),i(0,-1.389,2.816,.093,6.524,8.409,Qs),i(0,-1.286,2.817,.071,6.532,6.748,wt);for(let a=-4;a<=4;a++){let l=a*.468;i(l,-1.248,.039,.051,6.715,8.241,wt),o(l,6.638,-1.22,.044,.043,.027,ae,ht/8)}o(0,6.827,-1.194,.191,.191,.056,wt,ht/8),o(0,6.827,-1.143,.127,.127,.033,ae,ht/8),i(0,-.863,3.92,.762,8.209,11.673,Ne),VM(n,8.523,.993,7.89)}function im(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:c}=n;i(0,.491,1.956,2.16,e,.629,Xn),i(0,-.082,1.57,1.36,.618,1.43,Xn),i(0,-.666,1.551,.779,1.415,3.784,Xn),i(0,0,.91,.708,3.813,9.825,Xn),i(0,.491,2.032,2.202,-.216,.461,Ne,.83),i(0,.491,2.065,2.229,.46,.569,wt);for(let a=-4;a<=4;a++)i(a*.447,.491,.222,2.186,.569,.649,Or,.78+Math.sin(a*3.2)*.15),o(a*.447,.512,2.697,.06,.055,.04,ae);i(0,-.072,1.62,1.419,.648,1.332,Ne),i(0,-.052,1.73,1.519,1.332,1.512,wt),i(0,-.648,1.607,.861,1.509,3.829,$s);for(let a of Tn){i(a*1.285,.581,.311,.69,1.492,2.419,Ne),i(a*1.389,.511,.199,.511,2.419,3.853,Ne),i(a*1.662,.19,.254,1.04,.643,3.723,Ne,.83,.132,.971,-.177*a,-.138),i(a*1.372,1.327,.272,.094,1.579,2.361,wt),o(a*1.365,2.011,1.417,.139,.144,.075,ae,ht/8),Fe(r,[a*1.782,.981,.728],[a*.815,1.873,.742],.121,wt,8),i(a*1.748,1.024,.138,.196,.636,3.87,wt);for(let l of[.853,1.463,2.468,3.489])i(a*1.748,1.024,.178,.217,l,l+.137,ae),o(a*1.748,l+.061,1.237,.061,.062,.041,wt,ht/8);ta(n,a*1.273,.854,1.354,.197,.354)}Yu(n,2.419,1.109,.334,.976,1.522,13,Or);for(let a=0;a<16;a++){let l=(h,u)=>{let d=(h-8)*.128;return[d,1.49+u*(.969+Math.sqrt(1.073-d*d)),.292+.53*d*d]};n.face(l(a,0),l(a+1,0),l(a+1,1),l(a,1),OM,1,.01)}i(0,.819,1.024,.549,1.507,1.611,$1);for(let a=0;a<4;a++)em(r,(a-1.5)*.456,1.633,1.086,.253,.281,!0);for(let a=-4;a<=4;a++){let l=a*.216;i(l,1.387,.023,.032,1.49,1.863,wt),i(l,1.387,.029,.036,1.862,1.989,ae,1,.003,.006)}i(0,1.415,1.114,.038,1.711,1.776,wt),i(0,0,1.873,1.541,3.79,4.109,wt),i(0,0,1.774,1.454,4.109,5.951,Ne,.89,.977,.765),i(0,0,.977,.765,5.95,9.847,Ne);for(let a of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-a)/1.842)),h=1.021+.881*l,u=.811+.75*l;i(0,0,h,u,a,a+.114,wt);for(let d=-2;d<=2;d++)o(h*d*.418,a+.056,u-.002,.053,.049,.026,ae)}for(let a of Tn)i(a*1.58,1.491,.086,.123,4.106,5.951,wt,1,.086,.114,-a*.712,-.681),i(a*1.099,1.484,.048,.084,4.106,5.951,ae,1,.048,.093,-a*.484,-.682),ta(n,a*.347,6.88,.786,.232,1.361);ue(r,[0,4.137,1.619],[[-.29,0,wt],[-.29,.428,wt],[-.046,.448,ae],[.032,.388,wt],[.032,.284,ae],[.025,0,$s]],t?10:20,ht/4),o(0,4.137,1.641,.161,.161,.049,ae,ht/8),o(0,4.137,1.682,.091,.091,.029,Q1,ht/8),i(0,1.605,.218,.328,1.295,1.432,wt);for(let a of Tn)i(a*.158,1.672,.068,.274,1.359,1.553,ae),i(a*.527,2.121,.104,.124,.64,1.133,wt),Fe(r,[a*.39,1.018,2.122],[a*.62,1.018,2.122],.068,wt),o(a*.527,1.024,2.235,.059,.06,.046,ae,ht/8);i(0,2.121,.243,.216,.81,1.106,Xn),c(0,2.121,[[.648,.314,wt],[.772,.361,wt],[.866,.422,ae],[.921,.421,wt],[1.118,.493,ae],[1.177,.495,wt],[1.177,.413,$s],[1.134,.403,K1],[1.134,0,K1]],t?12:24);for(let a=0;a<4;a++){let l=-1.692+a*.312;i(l,2.114,.139,.313,.643,.813,wt,.78,.106,.302),a<3&&i(l+.146,2.113,.139,.313,.812,.985,wt,.819,.106,.302)}for(let a=0;a<6;a++){let l=.533-a*.156,h=2.861+a*.299;i(-.631,h,1.005,.143,e,l-.017,Xn),i(-.631,h,1.053,.151,l-.196,l,Ne),i(-.631,h+.149,1.054,.023,l-.061,l+.003,wt)}for(let a of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,u=.535-l*.156;i(a,h,.032,.035,u-.143,u+.641,wt),i(a,h,.049,.051,u+.492,u+.55,ae)}Fe(r,[a,1.193,2.836],[a,.361,4.383],.042,wt)}}function WM({block:n,plaque:t,bed:e},i){let r=i+2.417;n(2.844,0,.504,.694,e,r+.391,Xn),n(2.844,0,.543,.728,-.178,r+.427,Ne),n(2.844,0,.637,.779,.337,.447,wt);for(let o of[1.238,r-.932,r+.179]){n(2.844,0,.59,.776,o,o+.147,wt);for(let c of Tn)t(2.844+.406*c,o+.072,.767,.058,.054,.027,ae,ht/8)}n(1.057,0,1.267,.486,r-.11,r,wt),n(1.053,0,1.27,.503,r-.17,r-.104,Qs);for(let o of Tn){n(1.052,o*.431,1.271,.061,r,r+.231,Qs),n(1.052,o*.431,1.271,.073,r+.211,r+.263,ae);for(let c of[-.134,.509,1.142,1.766,2.191])n(c,o*.435,.039,.086,r-.173,r+.271,wt),t(c,r+.112,o*.519,.028,.028,o*.021,ae);n(2.361,o*.411,.112,.062,r-1.269,r-.133,wt,1,.113,.062,-1.111)}n(2.294,0,.102,.368,r-.014,r+.356,$s)}function qM({bed:n,block:t,draw:e,plaque:i},r){for(let o of Tn){let c=o*.866;t(0,c,.347,.169,n,.435,Xn),t(0,c,.196,.129,.417,r-.169,Xn),t(0,c,.38,.193,-.133,.381,Ne),t(0,c,.392,.196,.377,.458,wt),t(0,c,.351,.189,.458,r-.16,Ne,.91,.214,.15),t(0,c,.334,.187,r-.29,r-.143,wt);for(let a of Tn)i(a*.253,r-.217,c+.182,.048,.041,.028,ae);ue(e,[0,r,c],[[-.16,.15,wt],[-.16,.236,ae],[-.136,.262,wt],[.136,.262,ae],[.16,.236,wt],[.16,.15,wt]],16,ht/4)}}function rm(n,t){let{bed:e,block:i,draw:r,plaque:o}=n,{x:c,y:a,z:l,die:h,radius:u,roller:d,half:s,depth:f,cams:p}=Zi,m=1.79-t,b=m+a,y=b-f,g=y-.389;WM(n,m),qM(n,m),ue(r,[0,m,0],[[1.041,.15,si],[1.309,.15,si],[1.352,.212,si],[1.709,.212,si],[1.756,.169,si],[1.788,.173,si],[1.806,.123,si],[1.806,0,si]],16,ht/4);for(let M=0;M<p;M++){let v=M*ht/p,S=_=>[_*Math.sin(v),m-_*Math.cos(v),l];mt(r,S(.302),.057,.164,.152,si,-v),ue(r,S(u),[[-.194,0,si],[-.194,d,si],[.183,d,si],[.201,d*.8,si],[.201,0,si]],12,ht/4)}i(-1.236,l,1.625,.504,e,g-.018,Xn),i(h,l,.229,.131,g-.031,y-.013,Xn),i(-1.236,l,1.657,.521,-.317,g-.073,Ne),i(-1.236,l,1.674,.538,g-.073,g,wt);for(let M=0;M<9;M++){let v=-2.778+M*.387;i(v,l+.512,.038,.043,g-.261,g+.017,wt),o(v,g-.071,l+.548,.029,.029,.024,ae)}for(let M of Tn){let v=l+M*.24;i(c,v,.18,.068,g,b+.054,Qs),i(c,v,.208,.083,b-.168,b+.111,wt),i(c,v,.226,.094,g,g+.132,ae);for(let S of Tn)i(c+.429*S,v,.07,.067,g,b-.116,wt,1,.061,.068,-.315*S)}ue(r,[c,b,l],[[-.35,0,ae],[-.35,.099,ae],[.36,.098,ae],[.361,.147,wt],[.411,.143,ae],[.431,.111,ae],[.431,0,ae]],16,ht/4);let x=c+Yp;mt(r,[(x+h)/2,b,l],(x-h)/2,s,.119,zM);for(let M of[c-.28,c+.278,h+.43,h+.546])mt(r,[M,b,l],.039,.129,.128,Ur),o(M,b,l+.124,.03,.031,.021,Ur,ht/8);HM(n,b,y),i(h,l,.425,.389,g,y-.286,wt,1,.32,.24),i(h,l,.32,.24,y-.286,y-.187,wt,1,.268,.221),i(h,l,.27,.222,y-.187,y-.144,wt,1,.423,.301),i(h,l,.423,.301,y-.144,y-.074,wt),i(h,l,.467,.161,y-.074,y-.016,J1),i(h,l,.467,.161,y-.016,y,J1,1,.443,.143)}var Je=[-1,1],Jo=0,Be=6+4/256,yt=6+5/256,XM=6+6/256,om=6+7/256,se=6+8/256,ne=6+12/256,Jt=6+16/256,zr=6+20/256,ie=6+24/256;function lr(n,t,e,i,r,o=0){let c=Math.cos(o),a=Math.sin(o),l=([x,M,v])=>[e+r*(c*x+a*v),r*M,i+r*(c*v-a*x)],h=(-t.depth-.12)/r,u=(x,M,v,S)=>n(l(x),l(M),l(v),S,1);function d(x,M,v,S,_,w=1,A=w){let P=l(x),E=l(M),T=l(v),C=l(S);n(P,E,T,_,w===A?w:[w,w,A]),n(P,T,C,_,w===A?w:[w,A,A])}function s(x,M,v,S,_,w,A=Be,P=1,E=v,T=S,C=0,R=0,L=P){let I=[x-v,_,M+S],k=[x+v,_,M+S],D=[x+v,_,M-S],N=[x-v,_,M-S],B=[x+C-E,w,M+R+T],F=[x+C+E,w,M+R+T],O=[x+C+E,w,M+R-T],G=[x+C-E,w,M+R-T];d(I,k,F,B,A,P),d(k,D,O,F,A,P),d(D,N,G,O,A,P),d(N,I,B,G,A,P),d(B,F,O,G,A,L),_!==h&&d(N,D,k,I,A,P*.67)}function f(x,M,v,S,_=1){ue((w,A,P,E)=>n(l(w),l(A),l(P),E,_),[x,0,M],v,S)}function p(x,M,v,S,_,w,A,P=0,E=.25){let T=Math.cos(P),C=Math.sin(P);function R(I,k,D){let N=(I===0||I===3?-S:S)*k*Math.sign(w),B=(I<2?-_:_)*k;return[x+T*N-C*B,M+C*N+T*B,v+D]}let L=I=>R(I,1-E,w);for(let I=0;I<4;I++){let k=(I+1)%4;d(R(I,1,0),R(k,1,0),L(k),L(I),A)}d(L(0),L(1),L(2),L(3),A)}function m(x,M,v,S,_,w,A){let P=Math.ceil((w-_)/.21),E=(v-S)/P,T=(w-_)/P;s(x,(v+S)/2,M+.21,(v-S)/2,h,_-.22,Jo);for(let C=0;C<P;C++){let R=v-C*E,L=_+C*T;s(x,R-.5*E,M,E*.51,_-.25,L+T,ie,.56+.08*Math.sin(C*3.79),M,E*.51,0,0,1.19),s(x,R,M,.037,L+T-.036,L+T+.004,ie,1.15)}for(let C of Je){let R=x+C*(M+.12);s(R,v-.17,.18,.31,_-.29,w+.18,Be,.94,.18,.31,0,S-v),s(R,v+.03,.16,.12,_+.06,w+.24,A,.94,.16,.12,0,S-v),s(R,v+.127,.057,.047,_+.117,w+.28,yt,.92,.057,.047,0,S-v),s(R,S,.229,.251,w-.12,w+.29,yt),s(R,S,.264,.273,w+.29,w+.367,A),s(R,v,.36,.432,_-.39,_+.53,Be,.94,.29,.37),s(R,v,.31,.39,_+.34,_+.46,A),s(R,v,.33,.407,_+.481,_+.573,ie),p(R,_+.104,v+.395,.196,.196,.091,A,ht/8),p(R,_+.104,v+.483,.102,.102,.051,yt,ht/8)}}function b(x,M,v,S,_,w,A,P){s(0,0,M+.06,v+.06,h,w-.18,Jo),s(0,0,M+.18,v+.18,w-.26,w,ie,.77);let E=(M-S)/x,T=(v-_)/x,C=(A-w)/x;for(let R=0;R<x;R++){let L=w+R*C,I=M-R*E,k=v-R*T,D=I-E*.46,N=k-T*.46;s(0,0,I,k,L,L+C*.78,Be,.85,D,N),s(0,0,D+.06,N+.06,L+C*.78,L+C*.91,R%2?P:ie),s(0,0,D+.086,N+.086,L+C*.91,L+C*.963,yt,.72,D+.144,N+.144),s(0,0,D+.144,N+.144,L+C*.963,L+C,ie,1.04);for(let B of Je){let F=Math.min(.287,C*.287);s(B*(I-F),k-F+.043,F,F,L,L+C*.778,yt,.84,F,F,B*(D-I),N-k)}}}function y(x,M){let v=t.terraceRelief*1.91;if(!v)return;let S=v/3,_=M/4.5;for(let w of Je)for(let A=0;A<3;A++){let P=x+A*S,E=4-A,T=w*(.428-.105*A),C=_*(E+.489);s(0,T,C,.168,P,P+.193*S,A===1?se:yt);for(let R=-E;R<=E;R++){let L=_*(R===0?.512:.244);s(R*_,T,L,.132,P+.193*S,P+S,yt,.921,L*.94,.127,0,-w*.106)}w===1&&(p(0,P+S*.597,T+.121,_*.473,S*.401,.079,A===1?ne:se),p(0,P+S*.597,T+.196,_*.217,S*.227,.049,ie))}s(0,0,_*2.46,.362,x+v,x+v+.23*S,yt),s(0,0,_*1.48,.317,x+v+.23*S,x+v+.43*S,se)}function g(x,M,v,S,_,w,A,P=!1){let E=v/w;for(let T=-w+1;T<w;T+=2){let C=x+T*E,R=P&&T===0?.25/256:0;s(C,M-.035,.939*E,.107,S,S+_,A,.74);for(let L of Je){let I=S+_*(L>0?.651:.055);p(C+L*.412*E,I+_*.14,M+.062,.521*E,_*.146,.071,yt+R,0,.119),p(C+L*.672*E,S+_*.496,M+.063,.214*E,_*.17,.069,yt+R,0,.119)}p(C,S+_*.493,M+.071,Math.min(.295*E,.186*_),.178*_,.062,ne+R,ht/8)}}return{bed:h,draw:u,block:s,face:d,turn:f,stairs:m,platform:b,comb:y,frieze:g,plaque:p,world:l}}function jM({block:n,stairs:t,platform:e,comb:i,frieze:r,plaque:o},c){e(c,5.18,4.28,2.62,1.65,.81,7.09,se),t(0,1.12,5.32,1.76,.6,7.1,se),n(0,-1.05,2.32,.43,7.09,9.19,Be,.35);for(let a of Je){n(a*2.04,.16,.3,1.22,7.09,9.19,Be),n(a*.64,1.1,.18,.28,7.09,9.19,ie),n(a*1.77,1.1,.24,.29,7.09,9.19,ie),n(a*2.04,1.36,.29,.1,7.18,9.1,se);for(let l of[a*.64,a*1.77]){n(l,1.104,.257,.332,7.09,7.35,yt),n(l,1.104,.26,.333,8.916,9.102,Jt),n(l,1.104,.289,.374,9.102,9.19,yt),o(l,8.135,1.39,.156,.695,.072,se,0,.121);for(let h of[7.802,8.147,8.492])o(l,h,1.459,.093,.102,.018,yt,ht/8)}n(a*.853,-.562,.283,.223,7.09,8.704,se,.61)}n(0,-.503,.59,.141,8.532,8.791,yt,.61),n(0,0,2.422,1.516,9.154,9.27,ne),n(0,0,2.52,1.6,9.19,9.4,ie),n(0,0,2.47,1.54,9.4,10.12,se,.9,2.1,1.24),r(0,1.5,2.29,9.45,.39,9,ie),n(0,0,2.23,1.34,10.12,10.24,ie),i(10.24,2.14)}function YM({block:n,stairs:t,platform:e,frieze:i,plaque:r,draw:o},c){e(c,9.7,4.92,5.35,2.18,4.76,10.62,se);for(let a of Je){let l=a*2.68,h=a>0?se:ne;t(l,1.67,6.07,2.35,6.43,10.62,h),n(l,0,2.18,1.84,10.62,10.98,ie),n(l,0,2.07,1.73,10.98,11.08,h),n(l,-.68,1.9,.75,11.08,12.96,zr,.65);for(let u of Je){n(l+u*1.38,.08,.58,1.56,11.08,12.96,ie),n(l+u*1.38,1.65,.47,.055,11.13,12.96,h);let d=l+u*1.38;n(d,1.719,.349,.038,11.416,12.619,yt,.87),r(d,12.016,1.756,.293,.491,.065,h),ue(o,[d,12.016,1.797],[[0,.249,yt],[.084,.238,Jt],[.114,.196,yt],[.114,.127,ne],[.093,.078,h],[.093,0,h]],10,ht/4);for(let f of[11.123,12.816])n(d,1.68,.549,.134,f,f+.096,Jt);let s=l+u*1.824;n(s,5.899,.393,.419,6.425,7.183,Be,.86,.266,.286),n(s,5.899,.297,.312,7.183,7.312,h),r(s,6.814,6.21,.213,.232,.13,h,ht/8)}n(l,0,2.16,1.83,12.96,13.16,Jt),n(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),i(l,1.82,2.07,13.22,.44,7,ie),n(l,0,2.04,1.7,14.02,14.17,ie),n(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let u=-2;u<=2;u++){let d=l+u*.719,s=14.859+(u===0?.317:Math.abs(u)===2?.167:0);n(d,.553,.183,.393,14.458,s,h,1.13,.244,.411),n(d,.553,.253,.438,s,s+.115,ie),r(d,(14.458+s)*.5,.948,.134,.173,.083,Jt,ht/8)}}}function ZM({bed:n,block:t,comb:e,frieze:i,turn:r,draw:o,plaque:c}){for(let a of Je){let l=a*4.28;t(l,0,1.26,1.27,n,1.12,Jo),t(l,0,1.43,1.42,.84,1.31,ie),t(l,0,1.21,1.14,1.31,5.49,Be),t(l,1.112,1.19,.113,1.348,1.562,ne),t(l,1.124,1.213,.144,1.562,1.712,yt),t(l,1.138,.758,.086,1.715,5.431,se,.78);for(let u of Je){let d=l+u*.972;r(d,1.133,[[1.711,.224,yt],[1.927,.231,Jt],[2.032,.171,yt],[4.989,.171,ne],[5.056,.193,yt],[5.208,.231,yt]],8),t(d,1.167,.234,.229,5.183,5.486,yt)}for(let u=0;u<3;u++){let d=2.362+u*1.183;c(l,d,1.224,.537,.537,.087,yt,ht/8,.078),c(l,d,1.302,.389,.389,.082,ne,ht/8,.094),ue(o,[l,d,1.384],[[-.031,.34,yt],[.051,.321,Jt],[.076,.289,yt],[.076,.189,se],[.114,.151,ne],[.118,0,ne]],12,ht/4)}t(l,0,1.34,1.29,5.49,5.78,ie),t(l,0,1.31,1.25,5.78,5.91,ne);for(let u=0;u<7;u++){let d=5.91+u*.354,s=2.79-.298*u,f=5.49-.045*u;t(a*(s+f)*.5,0,(f-s)*.5,1.13,d,d+.354,Be,.83+.04*u),t(a*(s+.21),0,.21,1.27,d,d+.354,ie),t(a*(s+.491),1.19,.077,.099,d,d+.354,ne),t(a*(s+.179),1.25,.117,.052,d+.057,d+.297,Jt,.89),t(a*(f-.201),1.152,.217,.077,d,d+.354,yt)}let h=a*3.829;c(h,7.255,1.117,.931,.888,.086,se,0,.074);for(let u of Je){let d=h+u*.601;t(d,1.231,.182,.089,6.838,7.672,yt);for(let s of Je){let f=7.255+s*.592;t(h+u*.211,1.231,.207,.089,f-.168,f+.168,yt),c(d,f,1.196,.132,.121,.074,Jt,ht/8)}}c(h,7.255,1.194,.273,.273,.129,ne,ht/8),c(h,7.255,1.323,.152,.152,.078,yt,ht/8)}t(0,0,5.27,1.29,8.388,8.62,ie),t(0,0,5.16,1.17,8.62,9.13,se),i(0,1.17,5.1,8.67,.4,17,ie),t(0,0,5.31,1.32,9.13,9.31,ie),e(9.31,3.76)}function JM({bed:n,block:t,plaque:e},i,r){let o=Math.ceil(i/.74),c=Math.min(.215,i*.1),a=(i-4*c)/o;for(let l=0;l<o+4;l++){let h=l<o?a:c,u=l<o?(l+.5)*a:o*a+(l-o+.5)*c,d=l<o?.68+(r-.68)*Math.max(0,1-l/Math.min(7,o)):.68-(l-o+1)*.18;t(0,u,.95,h*.5,n,d-.055,Jo),t(0,u,1.01,h*.5,d-.18,d-.035,Be,.61);for(let s=-1;s<=1;s++){let f=Math.cos(l*31+s*7.79);t(s*.68,u,.335,h*.487,d-.04,d+.015*f,ie,.94+.063*f)}if(!(l>=o))for(let s of Je){if(t(s*.97,u,.12,h*.496,d-.09,d+.14,ie),l%4)continue;let f=s*.952;t(f,u,.237,.246,d,d+.579,Be,.93,.19,.207),t(f,u,.244,.254,d+.467,d+.54,ne),t(f,u,.269,.274,d+.579,d+.663,ie),t(f,u,.221,.232,d+.663,d+.758,yt,1,.124,.138),e(f,d+.287,u+.212,.101,.104,.058,se,ht/8)}}}function KM({block:n,stairs:t,platform:e,turn:i,draw:r,face:o},c,a){e(c,4.51,3.89,2.68,2.6,.84,4.93,ne),t(0,1.28,5.56,2.66,.64,4.93,Jt);let l=a?24:48;i(0,0,[[4.93,2.58,ie],[5.19,2.46,se],[5.29,2.45,yt],[5.29,0,yt]],l);let h=5.29,u=6.934;function d(f){let p=(f+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:u}function s(f,p,m){let b=ht*f/l,y=m?2.45-(p-h)*.135:1.763;return[y*Math.sin(b),p,y*Math.cos(b)]}for(let f=0;f<l;f++){let p=d(f);p>h&&(o(s(f,h,!0),s(f+1,h,!0),s(f+1,p,!0),s(f,p,!0),Be),o(s(f+1,h,!1),s(f,h,!1),s(f,p,!1),s(f+1,p,!1),Be,.62)),p<u&&(p!==h&&o(s(f,p,!0),s(f+1,p,!0),s(f+1,p,!1),s(f,p,!1),yt),d(f-1)===u&&o(s(f,p,!0),s(f,p,!1),s(f,u,!1),s(f,u,!0),Jt),d(f+1)===u&&o(s(f+1,p,!1),s(f+1,p,!0),s(f+1,u,!0),s(f+1,u,!1),Jt))}n(0,2.535,.804,.172,4.93,5.104,yt),n(0,2.362,.721,.148,5.104,5.294,yt),n(0,2.132,.957,.238,6.932,7.21,Jt),i(0,0,[[5.28,.767,Be],[6.94,.767,Be]],l,.51);for(let f=0;f<7;f++){let p=.343*f;mt(r,[1.197*Math.sin(p),h+.181*f,1.197*Math.cos(p)],.273,.102,.493,yt,0,p)}i(0,0,[[u,0,yt],[u,2.228,Be],[7.2,2.19,ie],[7.21,2.39,ie],[7.4,2.39,ne],[7.54,2.26,ie],[7.59,0,ie]],l);for(let f=0;f<12;f++){let p=(f+.5)*ht/12,m=Math.sin(p),b=Math.cos(p);if(i(1.78*m,1.78*b,[[7.52,.37,ie],[7.78,.37,se],[7.95,.33,Be],[9.21,.29,Jt],[9.34,.36,ie],[9.49,.38,ie]],8),mt(r,[1.837*m,9.309,1.837*b],.404,.143,.331,yt,0,p),mt(r,[1.842*m,7.765,1.842*b],.391,.189,.356,se,0,p),f<=1||f>=10)continue;let y=2.333*m,g=2.333*b;n(y,g,.162,.162,5.297,7.217,se,.92,.114,.114,-.14*m,-.14*b),mt(r,[y,5.448,g],.2,.105,.238,Jt,0,p)}i(0,0,[[7.56,.75,Be],[9.44,.75,Be]],l,.57),i(0,0,[[9.45,0,ie],[9.45,2.29,ie],[9.58,2.38,se],[9.84,2.38,Jt],[9.96,2.29,yt],[10.118,2.247,yt],[10.118,1.791,Be],[10.624,1.73,ne],[10.708,1.814,yt],[10.82,1.782,ie],[10.82,0,ie]],l);for(let f=0;f<24;f++){let p=f*ht/24,m=2.373*Math.sin(p),b=2.373*Math.cos(p);if(mt(r,[m,9.725,b],.181,.147,.064,yt,ht/8,p),mt(r,[m*1.023,9.725,b*1.023],.107,.091,.039,ne,ht/8,p),f%6===0)continue;let y=.152+.092*(1+Math.cos(p*3));mt(r,[1.536*Math.sin(p),10.812+y,1.536*Math.cos(p)],.209,y,.202,Be,0,p)}}function $M({draw:n,block:t},e,i){let o=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,yt,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,se,.87);let c=[[-.171,.386,zr],[-.192,.424,yt],[-.201,.47,Jt],[-.185,.497,yt],[-.185,.848,Jt],[-.207,.874,yt],[-.194,.914,yt],[-.13,.958,se],[.13,.958,yt],[.194,.914,yt],[.207,.874,Jt],[.185,.848,yt],[.185,.497,Jt],[.201,.47,yt],[.192,.424,zr],[.171,.386,yt],[-.171,.386,yt]],a=i?24:48,l=(u,d,s,f)=>{let p=([m,b,y])=>[y*e,3.24+b*e,o-m*e];n(p(u),p(d),p(s),f)};ue(l,[0,0,0],c,a,ht/4);for(let u of Je){let d=(s,f,p,m)=>{let b=([y,g,x])=>[y*u,g,x*u];l(b(s),b(f),b(p),m)};for(let s of Je){let f=function(m,b,y){let g=ht*m/a,x=.673+.111*s*Math.sin(3*g)+b*(y?.034:.061),M=y?.235+.028*s*Math.cos(3*g):.181;return[x*Math.sin(g),x*Math.cos(g),M]};var h=f;let p=s>0?ne:se;for(let m=0;m<a;m++){let b=f(m,-1,!0),y=f(m,1,!0),g=f(m+1,1,!0),x=f(m+1,-1,!0);d(b,x,g,p),d(b,g,y,p);for(let M of Je){let v=f(m,M,!1),S=f(m+1,M,!1);M>0?(d(v,y,g,yt),d(v,g,S,yt)):(d(v,S,x,yt),d(v,x,b,yt))}}}for(let s=0;s<6;s++){let f=(s+.5)*ht/6;ue(d,[.673*Math.sin(f),.673*Math.cos(f),0],[[.181,.069,se],[.224,.068,Jt],[.242,.054,yt],[.242,.031,ne],[.239,0,ne]],i?6:10,ht/4)}}}function QM(n){let t=(e,i,r,o)=>{let c=([a,l,h])=>[a,.947+.746*l+.666*h,.963-.666*l+.746*h];n(c(e),c(i),c(r),o)};for(let e=-5;e<=5;e++){let i=1.202*e;mt(t,[i,0,-.026],.583,.557,.054,yt),mt(t,[i,0,.034],.247,.247,.031,se,ht/8),mt(t,[i,0,.067],.157,.157,.028,ne,ht/8),mt(t,[i,0,.102],.087,.087,.024,Jt,ht/8);for(let r of Je)mt(t,[i+r*.271,-r*.428,.046],.259,.049,.047,ie),mt(t,[i+r*.477,-r*.087,.044],.052,.299,.048,ie),mt(t,[i+r*.407,r*.242,.047],.122,.058,.043,ie)}}function t5(n,t,e,i){let{block:r,bed:o,draw:c,plaque:a,frieze:l}=n;r(0,-.28,6.77,1.78,o,.259,Jo),r(0,-.26,6.81,1.85,-.176,.332,Be,.71),r(0,-.26,6.84,1.88,.332,.426,yt),r(0,-.304,6.72,1.733,.426,1.47,Be,.73,6.72,1.267,0,-.466),QM(c),r(0,-.71,6.797,1.284,1.47,1.56,se),r(0,-.71,6.837,1.307,1.56,1.68,yt),r(0,-.954,6.698,.913,1.68,4.962,Be,.78),r(0,-.885,6.747,1.023,1.68,1.84,yt,.69,6.7,.984),r(0,-.906,6.712,.935,1.84,1.91,ne);for(let d of Je){let s=d*6.354;r(s,-.7,.381,1.014,1.624,4.89,Be);for(let p of[1.91,4.499])r(s,-.703,.416,1.046,p,p+.128,se),r(s,-.703,.448,1.088,p+.128,p+.203,ie);let f=d*.68;r(f,.012,.049,.053,1.91,4.664,se);for(let p of[2.043,4.403])a(f,p,.054,.116,.116,.096,ne,ht/8)}for(let d of[1.918,4.635])r(0,.006,.68,.056,d,d+.063,se);r(0,-.946,6.77,1.04,4.73,4.828,yt),r(0,-.946,6.823,1.097,4.828,4.91,ne),r(0,-.955,6.788,1.022,4.91,5.26,se,.71),l(0,.078,6.694,4.936,.291,19,yt),r(0,-.955,6.826,1.09,5.26,5.331,Jt),r(0,-.955,6.89,1.134,5.331,5.45,ie),$M(n,i,t);let h=-e*4.51,u=e>0?6.88:6.4;r(h,-.994,1.993,1.107,5.45,5.562,se);for(let d=-2;d<=2;d++){let s=h+d*.837;if(!(e>0&&d===0))for(let f of[-1.58,-.36])r(s,f,.182,.229,5.562,5.73,ie),r(s,f,.141,.18,5.73,u-.139,yt,.77),r(s,f,.179,.221,u-.139,u,Jt)}if(e>0&&r(h,-1.697,1.817,.212,5.561,u,Be,.55),r(h,-.972,2.022,1.102,u,u+.159,yt),r(h,-.972,1.973,1.048,u+.159,u+.477,se,.9,1.817,.94),r(h,-.972,1.864,.987,u+.477,u+.561,yt),l(h,.08,1.903,u+.203,.223,9,Jt,e===1),e>0)for(let d=-3;d<=3;d++){let s=.112*(4-Math.abs(d));r(h+d*.49,-1.155,.189,.274,u+.561,u+.56+s,yt)}}function e5({block:n,bed:t,turn:e,world:i,draw:r,plaque:o},c,a,l){n(0,0,1.77,.79,t,.08,Jo),n(0,0,1.53,.59,.08,.615,Jo),n(0,0,1.83,.85,-.22,.112,Be,.68,1.79,.81),n(0,0,1.78,.81,.112,.17,ie,.82,1.68,.71),n(0,0,1.67,.7,.17,.408,se,.42);for(let m of Je){for(let b=-5;b<=5;b++){let y=b*.297;n(y,m*.712,.133,.019,.182,.392,yt,.86),mt(r,[y,.287,m*.741],.073,.073,.014,ne,ht/8),mt(r,[y,.287,m*.756],.039,.039,.014,Jt,ht/8)}for(let b=-2;b<=2;b++)n(m*1.68,b*.268,.019,.118,.182,.392,yt,.86),mt(r,[m*1.704,.287,b*.268],.06,.06,.014,ne,ht/8,ht/4)}n(0,0,1.69,.71,.398,.442,ne),n(0,0,1.7,.72,.442,.491,ie,.86,1.75,.772),n(0,0,1.75,.772,.491,.543,yt,.94),n(0,0,1.62,.643,.543,.62,yt,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function u(m,b,y=1,g=a?10:20,x){let M=[];for(let[v,S]of b.entries()){let[_,w,A,P]=S,E=b[v-1]??S,T=b[v+1]??S,C=Math.atan2(T[1]-E[1],T[0]-E[0]),R=[];for(let L=0;L<g;L++){let I=L*ht/g,k=A*h(Math.cos(I)),D=_-k*Math.sin(C);R.push(i([D,w+.6+k*Math.cos(C),m+P*h(Math.sin(I))+(x?.(D)??0)]))}if(v){let L=E[4]??yt,I=R.map((k,D)=>{let N=A?R:M,B=N[(D+g-1)%g],F=N[(D+1)%g],O=M[D];if(!B||!F||!O)throw new Error("Missing contour point");let G=F[0]-B[0],K=F[1]-B[1],Q=F[2]-B[2],it=k[0]-O[0],ft=k[1]-O[1],_t=k[2]-O[2],St=K*_t-Q*ft,Nt=Q*it-G*_t,Wt=G*ft-K*it,nt=Math.max(1e-9,Math.hypot(St,Nt,Wt));return[St/nt,Nt/nt,Wt/nt]});for(let k=0;k<g;k++){let D=(k+1)%g,N=M[k],B=M[D],F=R[D],O=R[k];if(!N||!B||!F||!O)throw new Error("Incomplete carving");E[2]&&c(N,B,F,L,y,I[k],I[D],I[D]),A&&c(N,F,O,L,y,I[k],I[D],I[k])}}M=R}}function d(m,b,y,g,x,M,v=yt,S=1){u(y,[[m,b-x,0,0,v],[m,b-x*.65,g*.81,M*.81,v],[m,b,g,M,v],[m,b+x*.65,g*.81,M*.81,v],[m,b+x,0,0]],S,a?8:12)}u(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,se],[.132,.225,.26,.441,Jt],[.098,.23,.278,.464,ne],[-.022,.235,.281,.462,Jt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,ne],[-.848,.97,.212,.313,Jt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let s=(m,b,y,g)=>{let x=([M,v,S])=>[-.525-.661*v+.75*S,1.514+.75*v+.661*S,-M];r(x(m),x(b),x(y),g)};for(let m of Je){mt(s,[m*.169,.024,-.036],.137,.093,.063,ne,-m*.17),mt(s,[m*.259,.042,-.034],.062,.124,.069,Jt,-m*.17),mt(s,[m*.198,.022,.036],.069,.058,.015,se,-m*.17);for(let b=0;b<3;b++)mt(s,[m*(.115+.041*b),-.086,.009],.018,.069-b*.011,.027,yt,m*(.11+b*.17))}ue(s,[0,0,0],[[-.09,.118,se],[.041,.117,Jt],[.057,.103,ne],[.057,.077,yt],[.077,.046,yt],[.077,0,yt]],16,ht/4);for(let m of Je){let b=m*.228;u(b,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,se],[.643,.848,.2,.212,Jt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,Jt],[1.079,.338,.15,.166,ne],[1.102,.248,.143,.16,Jt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),d(1.245,.059,b,.287,.058,.185,se,.7),d(1.211,.144,b,.225,.106,.166),d(1.285,.174,b,.076,.087,.175,ne);for(let y=0;y<5;y++){let g=b+m*(.063*y-.132),x=1-y*.084;d(1.419-y*.01,.139,g,.105*x,.063*x,.041*x)}o(1.089,.892,m*.354,.08,.066,.051*m,Jt,.197),u(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,Jt],[-.899,.557,.176,.152,ne],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,Jt],[-.42,.447,.155,.139,ne],[-.332,.516,.154,.135,Jt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),d(-.124,.636,m*.416,.148,.117,.096);for(let y=0;y<4;y++){let g=.574+.05*y,x=.108+.014*y;u(m*(.414+.017*y),[[-.201,g-.044,0,0],[-.137,g-.018,.039,.05],[-.063,g,.033,.05],[.013,g+.004,.033,.045],[x-.039,g+.008,.03,.041],[x-.011,g+.009,.025,.033],[x,g+.008,0,0]],1,a?8:12,M=>-m*1.69*(M-.016)**2)}u(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),ue(r,[-.378,1.076,m*.521],[[-.026,.074,se],[.026,.07,Jt],[.036,.048,ne],[.036,0,ne]],10,m*ht/4),ue(r,[.04,.853,m*.453],[[-.016,.099,se],[.026,.103,Jt],[.038,.078,ne],[.05,.049,yt],[.05,0,yt]],12,m*ht/4)}if(e(.021,0,[[1.069,0,yt],[1.069,.214,yt],[1.117,.248,se],[1.154,.278,yt],[1.246,.393,Jt],[1.267,.414,se],[1.31,.443,ne],[1.337,.458,yt],[1.386,.467,Jt],[1.404,.451,yt],[1.404,.392,yt],[1.37,.37,yt],[1.267,.196,yt],[1.267,0,yt]],a?24:48,.91),l>0){let m=1.267+.128*l/100,b=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,b+.001,om],[m,0,om]],a?24:48)}let f=-.906;u(0,[[f,.985,0,0],[f,1.028,.166,.243],[f,1.106,.235,.269],[f,1.232,.269,.274],[f,1.304,.284,.279],[f,1.397,.281,.281],[f,1.508,.283,.287],[f,1.593,.253,.25],[f,1.653,0,0]],1,a?16:32);for(let m of Je){let x=function(M,v,S,_,w,A,P,E=1){let T=[];for(let C of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let R=1-Math.abs(C)**2;T.push([y+v*C,M+.013*C*m+A*R,S*R**.58,w*R**.49,P])}u(_,T,E,a?8:12,g)};var p=x;d(f+m*.276,1.274,.037,.085,.153,.095);let b=f+m*.307;o(b,1.823,.078,.084,.155,.046,se,0,.09),ue(r,[b,1.83,.113],[[-.047,.118,yt],[.041,.118,Jt],[.063,.109,ne],[.077,.085,ne],[.077,.063,yt],[.068,.054,zr],[.048,.046,zr],[.048,.023,Jt],[.061,.018,Jt],[.061,0,Jt]],a?12:24,ht/4);let y=f+m*.122,g=M=>-1.04*(M-f)**2;x(1.264,.118,.069,.236,.066,.002,yt),x(1.334,.111,.043,.275,.025,.001,zr,.65),x(1.334,.094,.029,.283,.022,.001,XM,.68),x(1.334,.036,.027,.303,.006,0,zr,.97),x(1.349,.128,.039,.274,.053,.037,yt),x(1.327,.115,.022,.272,.036,-.025,yt),d(f+m*.053,1.233,.296,.045,.038,.046),d(f+m*.047,1.215,.327,.024,.012,.019,zr,.66)}u(.282,[[f,1.195,0,0],[f,1.226,.061,.094],[f,1.265,.044,.093],[f,1.392,.035,.047],[f,1.431,0,0]]),d(f,1.133,.277,.113,.019,.024,zr,.76),u(.277,[[f-.119,1.127,0,0],[f-.087,1.118,.015,.024],[f-.043,1.111,.023,.039],[f,1.111,.024,.042],[f+.043,1.111,.023,.039],[f+.087,1.118,.015,.024],[f+.119,1.127,0,0]],.96),u(.277,[[f-.128,1.126,0,0],[f-.088,1.144,.017,.028],[f-.04,1.156,.021,.046],[f,1.151,.018,.043],[f+.04,1.156,.021,.046],[f+.088,1.144,.017,.028],[f+.128,1.126,0,0]]),u(0,[[f,1.423,0,0],[f,1.423,.308,.31,Jt],[f,1.456,.322,.326,se],[f,1.597,.321,.327,ne],[f,1.629,.328,.329],[f,1.722,.257,.278],[f,1.743,.178,.203],[f,1.747,0,0]],1,a?16:32);for(let m=-2;m<=2;m++){let b=f+m*.116,y=.321-.013*m*m,g=m===0?.092:.062;ue(r,[b,2.127,y],[[-.029,g,Jt],[.029,g,yt],[.041,g*.82,ne],[.041,g*.52,ne],[.035,0,ne]],6,ht/4)}for(let m of Je)for(let b=-2;b<=2;b++)d(f+m*(.316-.009*b*b),1.52,.108*b,.027,.062,.039,yt)}function sm(n,t,e){let i=Math.round(n.terraceLevels);if(n.oreForge){let c=n.oreForge;if(nm(lr(t,n,-.72,-.92,c),e),im(lr(t,n,...Xp(c),c,qp),e),n.tideWheel){let[a,,l]=n0(n);rm(lr(t,n,a,l,n.tideWheel,e0(n)),n.tideDraft)}}let r=-.72-7.65*n.terraceSpread*Math.max(.8,n.rainTemple),o=.398;if(n.rainTemple){let c=lr(t,n,r,-4.32,n.rainTemple,o);jM(c,i),zo(t,"lintel",(a,l,h)=>c.world([a,9.154-h,.981+l]))}if(n.twinShrines){let c=n.riverEnabled?23.5:2.2;YM(lr(t,n,-.72,-c-7.75*n.twinShrines,n.twinShrines),i)}if(n.stoneGateway){let c=lr(t,n,-.72,-1.39,n.stoneGateway);ZM(c),rp(t,(a,l,h)=>c.world([3.266+a,3.36+l,1.113+h]),e)}if(n.causeway){let c=4.42*n.rainTemple,a=c?r+Math.sin(o)*c:-6.28,l=c?-4.32+Math.cos(o)*c:.42;JM(lr(t,n,a,l,1,.57),n.causeway,Math.max(.84,2.24*n.rainTemple))}if(n.roundLookout){let c=-.72+7.05*n.terraceSpread*Math.max(.8,n.roundLookout);KM(lr(t,n,c,-3.51,n.roundLookout,-.59),i,e)}if(n.courtWalls)for(let c of Je){let a=-.72+c*4.75*n.terraceSpread,l=lr(t,n,a,5.03,n.courtWalls,-c*ht/4);t5(l,e,c,n.courtRing),c===1&&zo(t,"brow",(h,u,d)=>l.world([-4.51+h,7.194+u,.086+d]))}n.chacMool&&e5(lr(t,n,-.72,3.31,n.chacMool,n.chacYaw*ht/360),t,e,n.chacWater)}var cm=[[0,1],[1,2],[2,3],[3,0]],Ju=0,Ko=4,ai=5,n5=6,bo=12,$i=25,Te=26,yo=27,we=126,$o=127,il=-.72,hr=[-1,1];function Nn(n,[t,e,i],r=0,o=1){let c=Math.cos(r)*o,a=Math.sin(r)*o,l=([h,u,d])=>[t+c*h+a*d,e+o*u,i+c*d-a*h];return(h,u,d,s)=>n(l(h),l(u),l(d),s)}function Pn(n,t,e,i,r,o){mt(n,[0,(r+i)/2,0],t,(r-i)/2,e,o);let c=r-.004;on(n,[-t,c,e],[t,c,e],[t,c,-e],[-t,c,-e],Ju)}function go(n,t,e,i,r,o,c){ue(n,t,[[-r,e-i,o],[-r,e,o],[r,e,o],[r,e-i,o],[-r,e-i,o]],c,Math.PI/2)}function nl(n,t,e,i,r,o,c,a){let l=(s,f,p)=>[Math.sin(s)*f,Math.cos(s)*f,o+p],h=s=>[l(t,i,s),l(e,i,s),l(e,r,s),l(t,r,s)],u=h(c),d=h(-c);on(n,u[0],u[1],u[2],u[3],a),on(n,d[3],d[2],d[1],d[0],a);for(let[s,f]of cm)on(n,u[f],u[s],d[s],d[f],a)}function Zu(n,t,e,i,r){let o=Nn(n,t,0,e);if(ue(o,[0,0,0],[[-.31,.93,Te],[.04,1,we],[.17,.91,Te],[.17,.75,we],[.21,.68,i],[.39,.47,i],[.45,0,i]],r?8:16,Math.PI/2),!r)for(let a=0;a<4;a++){let l=a*ht/4;mt(o,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,we,l)}}function Ku(n,t,e,i){let r=Nn(n,t,0,e);if(ue(r,[0,0,0],[[0,.34,$i],[.12,.33,we],[.18,.23,$o],[.52,.185,Te],[.54,.26,we],[.71,.11,Te],[.91,0,Te]],i?6:10),!i){for(let o=0;o<6;o++){let c=o*ht/6;mt(r,[.206*Math.sin(c),.35,.206*Math.cos(c)],.018,.187,.022,Te,0,c)}ue(r,[0,.27,0],[[0,.223,we],[.032,.22,we]],10)}}function i5(n,t,e,i){let r=e*4.37;for(let a of hr){let l=Nn(n,[a*4.42,0,0]);Pn(l,1.29,1.25,t,.36,$i),Pn(l,1.19,1.17,.36,.66,ai),Pn(l,.96,.89,.66,.66+r,Ko);let h=Nn(l,[0,.66+r,0]);for(let s of hr)mt(l,[s*.805,.66+r/2,.937],.09,r/2,.117,bo),mt(l,[s*.805,.66+r/2,1.06],.022,r/2,.014,we),mt(h,[0,-.12,s*.957],1.09,.137,.097,Te);mt(h,[0,0,0],1.17,.084,1.19,ai),mt(h,[0,.128,0],1.04,.047,1.13,we);let u=Nn(h,[a*.765,.17,0]),d=a<0?2.85:1.73;mt(u,[0,.18,0],.71,.18,.82,$i);for(let s of hr)mt(u,[s*.405,.33+d/2,0],.165,d/2,.66,Ko),mt(u,[s*.405,.33+d/2,.68],.084,d/2,.056,bo),i||mt(u,[s*.405,.33+d/2,.743],.018,d/2,.012,we);if(mt(u,[0,d+.44,0],.74,.125,.89,ai),mt(u,[0,d+.65,0],.58,.092,.68,Te),Ku(u,[0,d+.72,0],.98,i),!i)for(let s=0;s<9;s++){let f=s%4===1?yo:we;mt(h,[(s-4)*.215,-.12,1.062],.051,.051,.023,f,Math.PI/4)}}let o=Nn(n,[0,.826+r,0]),c=Math.PI/35;for(let a=-17;a<=17;a++){let l=a*c,h=l-c*.5,u=l+c*.5,d=.83+(a%4===0?.068:.007*Math.sin(3*a)),s=a%4===0;nl(o,h,u,3.49,s?4.52:4.28+.049*Math.sin(7*a),0,d,s?ai:Ko),nl(o,h,u,3.54,3.82,d,.05,bo),i||(nl(o,h,u,3.79,3.86,d+.065,.034,we),nl(o,h+.006,u-.006,3.62,3.69,d+.057,.023,s?yo:Te),s&&mt(o,[4.085*Math.sin(l),4.085*Math.cos(l),d+.03],.123,.123,.054,we,l+Math.PI/4))}if(go(o,[0,4.18,.978],.65,.21,.164,Te,i?14:32),Zu(o,[0,4.18,1.134],.537,$o,i),!i)for(let a=0;a<16;a++){let l=a*ht/16;mt(o,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,a%2?.102:.19,.047,we,l)}}function r5(n,t,e,i){for(let r of hr){let o=Nn(n,[il+r*5.83,0,.29]),c=2.24,a=r>0||e>2;for(let l=0;l<=e;l++){let h=Nn(o,[0,0,l*c]),u=l===e&&a,d=u?1.14+.28*r:3.97+.44*r;if(Pn(h,.72,.67,t,.26,$i),Pn(h,.57,.57,.26,.54,ai),Pn(h,.374,.38,.54,d,Ko),u){mt(h,[.04,d,.026],.335,.108,.351,ai,-.19);continue}if(mt(h,[0,d-.21,0],.452,.086,.45,Te),mt(h,[0,d-.034,0],.527,.11,.534,ai),l===e||l===e-1&&a){Ku(h,[0,d+.07,0],.84,i);continue}if(mt(h,[0,d+.238,c/2],.483,.171,c/2,Ko),mt(h,[0,d+.476,c/2],.555,.071,c/2,$i),mt(h,[-.49*r,d+.224,c/2],.051,.075,c/2,bo),!i){for(let s of hr)mt(h,[-.38*r,d/2+.21,.261*s],.048,(d-.71)/2,.059,ai);for(let s=0;s<6;s++)mt(h,[-.546*r,d+.224,(s+.5)*c/6],.016,.051,.051,s%3?we:$o)}}}}function o5(n,t,e,i,r){let o=Nn(n,[il+e*4.28,0,1.31],-.67*e);Pn(o,.88,.93,t,.45,$i),Pn(o,.73,.8,.45,1.21,Ko),Pn(o,.84,.89,1.21,1.36,Te),Pn(o,.78,.83,1.36,1.57,ai);let c=Nn(o,[0,1.57,0],0,i),a=(u,[d,s,f],p,m=0)=>{let b=Nn(c,u),y=([g,x,M])=>[g*d,x*s,M*f+x*m];ju((g,x,M,v)=>b(y(g),y(x),y(M),v),[0,0,0],1,p,r?6:10)};a([0,.25,-.12],[.46,.286,.66],$i),a([0,.923,-.135],[.525,.744,.811],ai,.35),a([0,1.77,.335],[.215,.858,.254],n5,.132),a([0,2.504,.515],[.316,.289,.39],bo,.054),ue(c,[0,2.693,.538],[[0,.258,Te],[.079,.284,we],[.124,.176,Te],[.39,0,Te]],8);for(let u of hr)if(a([u*.27,2.551,.672],[.061,.1,.103],we),a([u*.301,2.552,.696],[.042,.064,.061],yo),a([u*.445,.848,-.237],[.181,.506,.769],bo,.467),!r)for(let d=0;d<7;d++){let s=u*(.61-.009*(d-3)**2),f=.762+.077*d;Fe(c,[s,f+.183,.256-.033*d],[s*.897,f-.39,-.587-.051*d],.041,d%3===0?we:Te)}ue(c,[0,2.12,.381],[[-.134,.236,we],[-.11,.246,Te],[.048,.227,we],[.073,.224,we]],10);let l=r?4:9,h=(u,d)=>{let s=u/l,f=.128*(1-s),p=d*ht/8;return[f*Math.sin(p),2.484-.723*s*s+f*Math.cos(p),.798+1.12*s-.283*s*s]};for(let u=0;u<l;u++)for(let d=0;d<8;d++){let s=u===0||u===l-1?we:Te;c(h(u,d),h(u+1,d),h(u,d+1),s),u<l-1&&c(h(u,d+1),h(u+1,d),h(u+1,d+1),s)}}function s5(n,t,e,i){let r=Nn(n,[-4.935,0,2.454]);Pn(r,.98,.56,t,1.523,Ko),Pn(r,1.025,.56,1.523,1.662,ai);for(let l of hr)mt(r,[l*.887,1.664,0],.038,.006,.56,we),mt(r,[l*.755,1.664,0],.018,.006,.56,Te);let o=Nn(n,[1.13,0,3.014]),c=(l,h,u)=>[-h*Math.cos(l*.059),u,h*Math.sin(l*.059)],a=(l,h,u,d,s,f)=>{let p=y=>[c(l,h,y),c(l+1,h,y),c(l+1,h+s,y),c(l,h+s,y)],m=p(u),b=p(d);on(o,m[3],m[2],m[1],m[0],f);for(let[y,g]of cm)on(o,m[y],m[g],b[g],b[y],f);if(d===t){let y=p(u-.004);on(o,y[3],y[2],y[1],y[0],Ju)}};for(let l=0;l<e;l++){let h=1.662-.152*l,u=l<3?2.05:1.75+.074*Math.cos(6*l);if(a(l,5.04,h,t,u,l%4?ai:$i),!i&&l%4===0){let d=(l+.5)*.059,s=5.04+.5*u;mt(o,c(l+.5,s,h+.003),.107,.006,.107,we,0,Math.PI/4+d),mt(o,c(l+.5,s,h+.012),.071,.005,.071,bo,0,Math.PI/4+d)}if(!i||l%4===0)for(let d of[5.14,4.864+u])a(l,d,h+.009,h-.025,.076,l%4?Te:yo)}}function am(n,t,e,i){let r=Nn(n,[il+1.92*e,0,4.86],-.29*e);Pn(r,.425,.41,t,-.37,$i),Pn(r,.268,.211,-.37,1.645,ai),Pn(r,.31,.256,1.645,1.753,Te),mt(r,[0,.691,.213],.198,.903,.031,Te);for(let o of hr)mt(r,[.19*o,.691,.249],.013,.91,.016,we);for(let o=0;o<=14;o++){let c=o%5===0,a=c?.158:.082;mt(r,[a-.158,o/10,.248],a,c?.021:.012,.014,c?yo:$o),!i&&o>0&&o%5===0&&mt(r,[0,o/10,.282],.044,.044,.022,we,Math.PI/4)}Ku(r,[0,1.752,0],.768,i)}function a5(n,t,e,i){let r=Nn(n,[3.026,0,3.923],-.481);Pn(r,1.05,.7,t,.28,$i),Pn(r,.886,.614,.28,.503,ai),Pn(r,.566,.402,.503,.805,Te);let o=Nn(r,[0,.804+1.37*e,0],0,e),c=[0,0,0],a=(h,u,d)=>[Math.sin(h)*u,Math.cos(h)*u,d],l=i?28:64;go(o,c,1.51,.224,.118,Te,l),go(o,[0,0,.125],1.524,.048,.033,we,l),go(o,[0,0,.131],1.31,.039,.022,yo,l),go(o,c,.972,.063,.062,we,l),go(o,c,.377,.076,.073,Te,l/2),i||go(o,[0,0,.077],.914,.026,.019,Te,l);for(let h=0;h<48;h++){let u=h%6===0,d=h*ht/48;if((u||!i)&&mt(o,a(d,1.395,.138),u?.041:.017,u?.092:.043,.028,u?$o:we,d),!u)continue;let s=a(d,h%12===0?1.346:.968,.02),f=a(d,.28,.137),p=a(d-.371,.315,.019),m=a(d+.371,.315,.019);if(o(p,f,s,we),o(f,m,s,Te),o(m,p,s,$i),h%12===0&&Zu(o,a(d,.956,.107),.127,$o,i),!i){let b=d+ht/16,y=a(b,1.122,.031);go(o,y,.168,.034,.045,Te,12),mt(o,a(b,1.122,.116),.115,.115,.029,we,b+Math.PI/4),mt(o,a(b,1.122,.154),.07,.07,.019,bo,b+Math.PI/4),mt(o,a(b,1.122,.182),.034,.034,.016,$o,b+Math.PI/4)}}Zu(o,[0,0,.193],.374,yo,i);for(let h of hr)Fe(o,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,Te),i||ju(o,[h*1.492,0,0],.134,we,8)}function lm(n,t,e){if(!(n.relicGate||n.relicBays||n.relicIbis||n.relicSteps||n.relicGauge||n.relicDial))return 0;let i=(a,l,h,u)=>{u===Ju?t(a,l,h,4,.72):t(a,l,h,6+u%100/256,u===Te||u===yo?.38:1)},r=-n.depth-.23;if(n.relicGate&&i5(Nn(i,[il,0,-1.034]),r,n.relicGate,e),n.relicBays&&r5(i,r,n.relicBays,e),n.relicIbis)for(let a of hr)o5(i,r,a,n.relicIbis,e);let o=0,c=(a,l,h,u)=>{o+=3,i(a,l,h,u)};return n.relicSteps&&s5(c,r,n.relicSteps,e),n.relicGauge&&am(c,r,1,e),n.relicGauge>1&&am(c,r,-1,e),n.relicDial&&a5(c,r,n.relicDial,e),o}var $u=6,ea=6.125,hm=6.25,c5=6.375,l5=6.4375,{sin:h5,cos:u5,max:rl,min:um,hypot:f5,floor:sl,round:fm,imul:ol,PI:d5}=Math;function ur(n,t,e){let i=ol(n,374761393)^ol(t,668265263)^ol(e,1274126177);return i=ol(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function Qu(n,t,e){let i=sl(n),r=sl(t),o=n-i,c=t-r,a=o*o*(3-2*o),l=c*c*(3-2*c);return(1-l)*((1-a)*ur(i,r,e)+a*ur(i+1,r,e))+l*((1-a)*ur(i,r+1,e)+a*ur(i+1,r+1,e))}function dm(n,t,e){let i=(l,h,u,d,s,f,p=[1,1,1,1])=>{t(l,h,u,s,[p[0],p[1],p[2]],f),t(l,u,d,s,[p[0],p[2],p[3]],f)};function r(l,h,u,d){let s=d*n.monumentHeight,f=.78*d,p=s/n.tiers,m=f/n.tiers,b=um(1,rl(.35,(28-n.tiers)/11)),y=n.tiers-rl(1,fm(n.tiers*.069)),g=e||n.tiers<12?10:18,x=n.tiers<12?.07:0,M=b>.4?64:0,v=[[-n.depth-.2,f,0],[0,f,0]];for(let w=1;w<=y;w++){let A=p*w,P=f-m*(w-b);x&&v.push([A-x,P,128*w]),v.push([A,P-x,128*w+(x&&M)],[A,f-m*w,128*w+M])}let S=f-m*y,_=p*y;for(let w=0;w<4;w++){let A=.54+w*d5/2,P=h5(A),E=u5(A),T=(O,G,K)=>[h+P*K+E*O,G,u+E*K-P*O];t([h,.05,u],T(-f,.05,f),T(f,.05,f),4,.8),t(T(-S,_,S),T(S,_,S),[h,s,u],hm,1);let C=(O,G,K,Q)=>{if(Q<=0||O===v.length-1)return 0;let it=G%g===0,ft=fm(Q/p);if(it)return .1+.9*ur(ft,l+(w+G/g)%4,5)**3;let _t=l+w;return .07*ur(ft,G,_t)+.12*Qu(K*1.7,Q*1.3,_t)+1.3*rl(0,Qu(K*.5,Q*.36,_t+40)-.6)},R=[];if(v.forEach(([O,G,K],Q)=>{let it=Array.from({length:g+1},(ft,_t)=>{let St=rl(.7*G,G-.45),Nt=_t===0?-G:_t===g?G:St*(2*(_t-1)/(g-2)-1),Wt=C(Q,_t,Nt,O);return{p:T(Nt,O,G),d:Q?sl(512*um(Wt,R[_t].d+O-v[Q-1][0]))/512:0}});for(let ft=0;Q&&ft<g;ft++){let _t=[R[ft],R[ft+1],it[ft+1],it[ft]],[St,Nt,Wt,nt]=_t.map(({p:H,d:X})=>[H[0],H[1]-.5*X,H[2]]),gt=[Wt[0]-St[0],Wt[1]-St[1],Wt[2]-St[2]],U=[nt[0]-Nt[0],nt[1]-Nt[1],nt[2]-Nt[2]],V=!M&&O===v[Q-1][0]?[P*s,f,E*s]:[gt[1]*U[2]-gt[2]*U[1],gt[2]*U[0]-gt[0]*U[2],gt[0]*U[1]-gt[1]*U[0]],W=f5(...V)||1,et=_t.map(({d:H},X)=>1+H+2*(K+2*ft+(X>1?1:0)));i(_t[0].p,_t[1].p,_t[2].p,_t[3].p,l5,[V[0]/W,V[1]/W,V[2]/W],et)}R=it}),d<19||n.tiers<25)continue;let L=[.88,.88,.88,.88],I=26,k=.2,D=_+.03,N=S-.06,B=(O,G,K=0)=>{let Q=f*(1-G/s)+m*b+.04;return T(O*Q,G,Q-K)},F=O=>s*.74+.17*sl(12*Qu(O*.21,w,l)+2*ur(O,w,l));for(let O=0;O<I;O++){let G=2*O/I-1,K=2*(O+1)/I-1,Q=F(O);i(B(G,Q),B(K,Q),B(K,D),B(G,D),ea,void 0,L),i(B(G,D),B(K,D),T(K*N,D,N),T(G*N,D,N),ea,void 0,L),i(B(G,Q,k),B(K,Q,k),B(K,Q),B(G,Q),ea,[0,-1,0],L);let it=O?F(O-1):Q,ft=it>Q?-1:1;it!==Q&&i(B(G,Q),B(G,it),B(G,it,k),B(G,Q,k),ea,[ft*E,0,-ft*P],L)}}}r(10,-8.8*n.monumentSpacing,-17.8,14.1),r(20,9.4*n.monumentSpacing,-14,11.25),r(30,1.1*n.monumentSpacing,-32,19.1);function o(l,h,u,...d){let s=([y,g,x])=>[[l-g,y,h+x],[l+g,y,h+x],[l+g,y,h-x],[l-g,y,h-x]];for(let y=1;y<d.length;y++){let g=s(d[y-1]),x=s(d[y]);for(let M=0;M<4;M++)i(g[M],g[(M+1)%4],x[(M+1)%4],x[M],u)}let[f,p,m,b]=s(d.at(-1));i(f,p,m,b,u)}function c(l,h,u,d,s){i([l-u,s,h+d],[l+u,s,h+d],[l+u,s,h-d],[l-u,s,h-d],4,void 0,[.9,.9,.9,.9])}let a=-n.depth-.1;for(let l of[-1,1]){let h=-.72+l*6.04,u=-4.15;o(h,u,ea,[a,1.06,1.12],[4.63,.933,.986]),c(h,u,.92,.97,4.62),l===1&&zo(t,"ship",(d,s,f)=>{let p=4.04+s,m=1-.12*((p+n.depth+.1)/(4.73+n.depth));return[h+d,p,u+1.12*m+f]}),o(h,u,$u,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),o(h,u,$u,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),o(h,u,c5,[5.21,.28,.28],[8.02,.185,.185]),o(h,u,hm,[8.02,.185,.185],[8.64,.002,.002]);for(let d=0;d<5;d++){let s=h+l*(1.68+d*1.43),f=4.18-d*.58+.22*ur(d,l,7);o(s,-4.4,ea,[a,.72,1.21],[f,.72,1.17]),c(s,-4.4,.69,1.16,f-.01);let p=f+.14+.05*ur(d,0,l),m=1.23+.05*ur(0,d,9);o(s,-4.4,$u,[f,.68,1.15],[f,.76,m],[p,.75,m-.02])}}}var Kn=[-1,1],al=0,ts=32,En=33,es=34,Zt=35,mn=36,Me=37,Qo=38,p5=39,ef=41,ia=44,_0=45,cl=46,gm=47,m5=48,g5=49,b5=50,na=53,Vr=54,pm=55,y5=95,tf=96,mm=97;function ns({box:n,preview:t},e,i,r,o,c){let a=Math.ceil(2*o/1.45);for(let l=0;l<=a;l++){let h=o*(l*2/a-1);n(e+(c?0:h),i+.5,r+(c?h:0),.026,.51,.026,Zt)}for(let l of[.51,1.02])t&&l<1||n(e,i+l,r,c?.025:o,.026,c?o:.025,l>1?Me:Zt)}function nf({box:n,rod:t,preview:e},i,r,o,c){let a=(l,h,u=0)=>[i+c*l,r+h,o+u];for(let l of Kn){let h=a(.049*l,.094,.14*l);n(...h,.152,.09,.074,Vr);let u=a(-.053,.57,l*.097);t(h,u,.071,Zt,6),t(u,a(.042,.915,l*.09),.094,Zt,6);let d=a(.02,1.117,l*.229);t(a(.039,1.361,l*.186),d,.079,tf,6),e||t(a(.029,1.273,l*.202),a(.026,1.224,l*.211),.084,mm,6),t(d,a(-.223,1.126,.093*l),.068,Zt,6,!0)}n(...a(.025,1.157),.139,.274,.174,tf,.112,.21),n(...a(.018,1.196),.14,.034,.202,mm),n(...a(.19,1.17),.061,.196,.128,Zt),t(a(0,1.386),a(-.043,1.627),.117,Vr,8,!0),t(a(-.034,1.609),a(-.043,1.728),.148,tf,8,!0),t(a(-.061,1.589),a(-.061,1.621),.157,Me,8),e||n(...a(-.163,1.547),.023,.038,.096,ia)}function x5(n,t){let{box:e,rod:i,light:r,preview:o}=n,c=6.48+t.citySluice,a=c+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,al),e(-.72,3.1,-3.341,2.72,3.2,.105,En),e(-.72,6.295,-3.63,2.72,.119,.39,Zt),e(-.72,6.417,-3.284,2.75,.024,.103,Me),e(-.72,6.156,-3.291,2.47,.042,.036,pm),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,Zt),e(-.72,(a+6.09)/2,-5.73,2.86,(a-6.09)/2,.26,Vr),e(-.72,a-.14,-4.56,2.82,.13,1.19,Zt),e(-.72,6.57,-5.392,1.89,.061,.048,pm);for(let u=-7;u<=7;u++)e(-.72+.259*u,(a+6.21)*.5,-5.239,.028,(a-6.21)*.5,.048,Zt)}for(let u=-3;u<=3;u++)e(-.72+u*.68,3.06,-3.239,.049,3.11,.051,Zt),o||e(-.72+u*.68,1.21,-3.163,.079,.058,.036,mn);for(let u of[.46,2.37,4.28])e(-.72,u,-3.196,2.33,.043,.031,Zt);e(-.72,c+.372,-3.98,2.53,.37,.135,En),e(-.72,c+.078,-3.818,2.53,.08,.069,Zt),e(-.72,c+.647,-3.805,2.53,.069,.053,Me);for(let u=-3;u<=3;u++)e(-.72+u*.71,c+.355,-3.782,.028,.28,.064,Zt);for(let u of Kn){let d=w=>-.72+u*w,s=u<0?ia:_0,f=d(2.56),p=d(t.cityChannel),m=(h-2.37)*.5,b=d(2.37+m);e(b,3,-3.44,m,3.34,.51,ts),e(b,(a+5.84)/2,-4.53,m,(a-5.84)/2,1.27,En),e(1.18*u,.106,.49,.124,.312,.51,y5),e(f,(a-.27)/2,-2.9,.429,(a+.27)/2,.419,ts,.342,.286),e(f,a-.048,-2.85,.455,.138,.451,Zt),e(f,3.24,-2.44,.284,2.93,.123,Zt),e(f,3.13,-2.28,.194,2.49,.057,Vr),r(f,3.15,-2.215,.053,2.39,s);for(let w of Kn)e(f+.235*w,3.21,-2.298,.033,2.83,.051,Me);for(let w=0;w<7;w++){let A=.54+w*.843;e(f,A,-2.199,.291,.046,.064,mn),o||(e(f+u*.233,A,-2.121,.042,.042,.018,Me),e(f-u*.229,A,-2.12,.041,.043,.017,Me))}e(f,6.869,-2.451,.312,.602,.127,En),r(f,6.79,-2.27,.099,.241,gm);let y=d(1.57);i([y,c+.211,-3.643],[y,a+.13,-3.643],.081,Me,8),i([y,c+.436,-3.643],[y,a-.131,-3.643],.141,mn,10,!0),e(y,c+.28,-3.637,.123,.092,.148,Zt),r(d(.804),c+.053,-3.721,.594,.036,s),e(d(1.986),c+.075,-3.712,.411,.081,.054,Qo);let g=(t.cityChannel-2.65)*.5+.68;e(d(2.37+g),6.096,-2.477,g,.113,.659,es),ns(n,d(2.62+g),6.206,-1.892,g-.233,!1);let x=p+u*.37,M=c+2.2+u*.48,v=w=>[x,w,-4.41];i(v(a-.36),v(a+.216),.422,Zt,12,!0),i(v(a+.148),v(a+.204),.439,Me,12),i(v(a-.23),v(M-.06),.337,mn,o?9:15),i(v(M-.45),v(M-.248),.367,s,12),i(v(M-.245),v(M),.397,Zt,12,!0),i(v(M),v(M+.013),.304,Vr,12,!0),e(x+u*.59,a+.495,-4.51,.328,.497,.486,na);let S=Math.ceil((a-6.21)/.31),_=d(3.203);for(let w of Kn)e(_+w*.231,(a+6.788)*.5,-2.666,.024,(a-5.622)*.5,.035,Me);for(let w=0;w<S;w++)e(_,6.307+w*(a-6.255)/S,-2.65,.243,.021,.031,Me)}e(-.72,a-.131,-3.314,h,.131,.779,Zt),e(-.72,a-.151,-2.523,2.23,.12,.057,En),e(-.72,a-.261,-2.453,2.13,.032,.067,Me),ns(n,-.72,a,-2.609,2.886,!1),t.cityWorks>.82&&nf(n,-.72+1.79,a,-3.015,1)}function M5({rod:n,box:t,preview:e},i,r){let o=Math.round(i.cityPipes);if(!o)return;let c=7.51+i.citySluice;for(let l=0;l<o;l++){let h=-.72+r*(3.227+l*.404),u=l%2?.117:.168,d=5.55-.283*l,s=(m,b=-2.044)=>[h,m,b];n(s(-.29),s(d-.34),u,mn,e?6:10);let f=m=>s(d-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)n(f(m/p),f((m+1)/p),u,mn,e?6:10);n(f(1),s(d,-3.04),u,mn,e?6:10);for(let m of[.45,1.86,3.36,d-.57])n(s(m-.06),s(m+.06),u+.034,Me,8,!0);if(l===0){let m=[h,2.51,-1.51];n(s(2.51),m,.079,Me,8,!0);let b=g=>[h+.312*Math.cos(g),2.51+.312*Math.sin(g),-1.507],y=e?8:16;for(let g=0;g<y;g++){let x=g*2*Math.PI/y,M=b(x);n(M,b((g+1)*2*Math.PI/y),.035,mn,5),g%(y/4)===0&&n(m,M,.024,Me,4)}}e||(n(s(d,-2.85),s(d,-2.742),u+.054,Qo,10,!0),n(s(.58),s(.78),u+.011,Zt,8))}for(let l of[.45,1.86,3.36]){let h=-.72+r*(3.228+(o-1)*.202);t(h,l,-1.813,o*.207,.054,.051,Zt);for(let u of Kn)t(h+u*(o*.206),l,-2.386,.042,.047,.566,Zt)}let a=-.72+r*(i.cityChannel+1.05);t(a,c+.041,-3.285,.96,.088,.521,es),t(a,c+.537,-3.061,.54,.41,.387,na),t(a,c+.984,-3.061,.567,.059,.397,Me)}function v5(n,t,e,i,r){let{box:o,rod:c,preview:a}=n,l=-.72+e*t.cityChannel,h=T=>l+e*T,u=t.outfallHeight,d=.5*t.outfallWidth,s=u-d-.113,f=u-d>r+.28,p=e===-1?ia:_0,m=h(2.49),b=T=>[m,T,i];o(h(.824),s,i,1.001,.098,d+.182,Zt),o(h(.791),s+.095,i,.925,.034,d+.162,En),o(h(-.188),s,i,.041,.072,d+.169,Qo),o(h(-.183),u+d+.11,i,.091,.072,.131,gm),c([h(-.435),u,i],[h(-.368),u,i],d+.061,p,a?10:18,!0);let y=h(.258),g=u+d+.29;c([y,u+d,i],[y,g,i],.046,Me,6),c([y,g,i-.092],[y,g,i+.084],.167,Zt,12,!0),c([y,g,i+.085],[y,g,i+.091],.131,cl,12,!0),a||c([y,g,i+.102],[y+.055,g+.087,i+.102],.017,Vr,5,!0);for(let T of Kn){let C=i+T*(d+.13);s>.67&&c([h(-.07),s-.037,C],[h(1.16),Math.max(.32,s-.88),C],.058,Me,5),o(h(.59),s-.078,C,.752,.081,.051,mn)}if(!f){if(u+d+.091>r){let T=(u+d+.29-r)/2;o(m,r+T,i,.782,T,d+.178,En),o(m,r+T*2,i,.842,.065,d+.216,Zt)}return}let x=Math.max(r+.16,u-d-1.31),M=u-r>2.4,v=u+d+(M?2.27:1.57),S=x-.167;if(S>r){let T=Math.max(1,Math.ceil((S-r)/2.42));for(let C of Kn){let R=i+.779*C;for(let L of[.264,1.73,3.27])o(h(L),(S+r)/2,R,.112,(S-r)/2,.102,Zt),o(h(L),r+.119,R,.204,.142,.2,Me);for(let L=0;L<T;L++){let I=r+(S-r)*L/T,k=r+(S-r)*(L+1)/T;o(h(1.774),I,R,1.638,.104,.125,Zt);for(let D of[0,1.49])c([h(.26+D),I,R],[h(1.744+D),k,R],.072,Me,4),a||c([h(.26+D),k,R],[h(1.744+D),I,R],.06,mn,4)}}c([h(1.11),r-.08,i],[h(1.11),s,i],.227,mn,10),c([h(1.11),s-.21,i],[h(1.11),s+.08,i],.276,Me,10,!0)}if(o(h(1.896),x-.116,i,1.918,.117,1.024,Zt),o(h(1.897),x-.132,i+1.022,1.851,.063,.029,Me),o(h(.633),x-.134,i+1.071,.373,.054,.028,p),o(h(1.31),s-.158,i,.894,.075,d+.15,Zt),s-x>.14)for(let T of Kn)o(h(.637),(x+s)/2,i+T*(d+.129),.084,(s-x)/2,.074,Zt);let _=a?12:20,w=M&&t.outfallCount<=2?1.254:.881,A=v-(M?.728:.461),P=(T,C,R)=>[m+Math.sin(R*2*Math.PI/_)*w*C,T,i+Math.cos(R*2*Math.PI/_)*w*C],E=[[x,.79,Zt],[x+.224,1,En],[A,1,mn],[A+.158,.947,En],[v-.091,.64,Me],[v,.43,Zt]];for(let[T,[C,R,L]]of E.entries()){let I=E[T+1];if(!I)break;let[k,D]=I;for(let N=0;N<_;N++)n.face(P(C,R,N),P(C,R,N+1),P(k,D,N+1),P(k,D,N),L),!a&&T===1&&c(P(C,1,N),P(k,1,N),.039,Zt,5)}c(b(v-.049),b(v+.024),.53*w,Zt,_,!0);for(let T of[x+.11,u+d+.202,A])c(b(T-.069),b(T+.069),w+.042,Me,_,!0);if(c(b(A-.255),b(A-.124),w+.022,p,_),c(b(v),b(v+.35),.217,Zt,_,!0),c(b(v+.34),b(v+.471),.178,m5,_,!0),M&&t.outfallCount<=2){o(h(1.934),x-.154,i,2.014,.121,w+.483,es),ns(n,h(1.92),x,i+w+.41,1.827,!1);let T=A-.5;for(let C=0;C<_;C++){let R=P(T,1.16,C),L=P(T,1.16,C+1),I=P(T+.576,1.16,C),k=P(T+.576,1.16,C+1);c(R,L,.056,Zt,5),c(I,k,.029,Me,5),C%2===0&&(c(R,I,.026,Zt,4),c(P(T,.976,C),R,.042,Me,5))}e===1&&nf(n,h(.69),x,i+1.11,e)}}function S5(n,t,e){let{box:i,rod:r,preview:o}=n,c=-.72+e*t.cityChannel,a=y=>c+e*y,l=e<0?ia:_0,h=.465,u=h+6.09*t.cityWorks,d=-t.depth-.28,s=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),f=-3.8,p=9.76,m=(f+p)/2,b=(p-f)/2;if(i(a(2.56),(d+.312)/2,m,2.53,(.312-d)/2,b,al),i(a(2.555),-.013,m,2.578,.369,b+.016,ts),i(a(2.55),.389,m,2.625,.076,b+.048,es),t.cityWorks>0){i(a(3.243),(u+h)/2,m,1.981,(u-h)/2,b,ts),i(a(3.243),u-.074,m,2.119,.087,b+.065,En);let y=Math.max(1,Math.floor((u-h)/2.64)),g=(u-h)/y;for(let x=-1;x<=4;x++){let M=-.27+2.18*x,v=x>=0&&x<s,S=M+.989;i(a(1.182),(h+u)/2,S,.146,(u-h)/2,.093,En),x<4&&(i(a(-.081),.274,M,.044,.031,.84,l),i(a(-.114),.058,S,.099,.39,.135,Vr),i(a(-.116),.441,S,.107,.06,.148,Qo));for(let _=0;_<y;_++){let w=h+g*_,A=w+g,P=v&&Math.abs(A-t.outfallHeight)<.5*t.outfallWidth+.268,E=v&&t.outfallHeight+.5*t.outfallWidth>w&&t.outfallHeight-.5*t.outfallWidth<A,T=M-.994,C=M+.994;if(E)i(a(1.189),(A+w)/2,M,.121,g*.451,.898,Zt),i(a(1.065),(A+w)/2,M,.047,g*.411,.831,na);else if(g>2.23&&(x===3||x===1&&_===0))i(a(1.198),w+1.061,M,.081,1.062,.57,Zt),i(a(1.093),w+1.03,M,.043,1.029,.451,En),i(a(1.048),w+1.576,M,.014,.279,.366,Vr),i(a(1.027),w+1.572,M,.011,.223,.307,ef),i(a(1.012),w+1.054,M+.318,.046,.027,.101,Me),i(a(1.066),w+2.177,M,.18,.082,.428,Zt),i(a(1.042),w+2.117,M,.136,.037,.314,cl);else if(g>1.26){let R=(x+_+(e<0?0:1))%3,L=A-.875;if(i(a(1.231),L,M,.069,.491,.836,Zt),i(a(1.163),L,M,.027,.437,.743,R===1?na:ef),!o){for(let I of Kn)i(a(1.089),L,M+.456*I,.054,.46,.032,Me);i(a(1.167),L-.484,M,.233,.052,.874,En)}}if(P||(i(a(.744),A-.095,M,.593,.087,1.09,es),i(a(.152),A-.109,M,.087,.116,1.091,Zt),(x+2*_)%3!==1?i(a(.194),A-.192,M,.099,.041,.708,l):i(a(.051),A-.103,M,.031,.077,.516,Qo),g>1.08&&r([a(.274),A-.184,S],[a(1.196),A-.863,S],.078,Zt,4),(!v||t.outfallHeight+.5*t.outfallWidth<=A||t.outfallHeight-.5*t.outfallWidth>A+1.1)&&ns(n,a(.181),A,M,1.088,!0)),!o)for(let R of[T,C])i(a(1.063),(A+w)/2,R,.053,g*.499,.025,Me)}}if(u>2.92){let M=Math.ceil((u-h)/.302),v=a(.684);for(let S of Kn)i(v+.237*S,(u+h)/2+.446,6.184,.026,(u-h)/2+.45,.036,Me);for(let S=1;S<=M;S++)i(v,h+(u-h)*S/M,6.184,.251,.025,.033,Zt);i(v,u-.094,6.184,.367,.093,.197,Qo),s<2&&(i(a(2.35),u+.36,2.851,1.041,.356,.937,na),i(a(2.35),u+.781,2.851,1.083,.071,.985,En),e<0&&s===1&&t.outfallHeight<u-1.1&&nf(n,a(.673),u,1.475,e))}}else s>0&&i(a(2.41),.321,-.27+1.09*(s-1),1.43,.149,1.09*s,ts);for(let y=0;y<s;y++)v5(n,t,e,-.27+y*2.18,u);if(t.cityWorks&&s>=2){let y=u+.74,g=Math.min(2,Math.max(1,Math.round(t.cityPipes)));i(a(4.38),u+.09,m,.746,.079,b,es),ns(n,a(5.02),u+.162,m,b,!0);for(let x=0;x<g;x++){let M=3.977+.61*x,v=_=>[a(M),y,_],S=x===0?.236:.169;r(v(-3.124),v(8.695),S,mn,10,!0),r(v(8.627),[a(M),u-.14,8.627],S,mn,8,!0);for(let _=0;_<6;_++){let w=-2.15+_*1.984;i(a(M),y-.337,w,.17,.29,.152,Zt),r(v(w-.069),v(w+.069),S+.065,_%2?Me:Qo,10,!0)}}for(let x=0;x<s;x++){let M=-.27+x*2.18,v=Math.min(y,t.outfallHeight);r([a(2.49),v,M],[a(3.98),v,M],.159,mn,8,!0),v<y&&r([a(3.98),v,M],[a(3.98),y,M],.157,mn,8,!0),v<t.outfallHeight&&r([a(2.49),v,M],[a(2.49),t.outfallHeight,M],.162,mn,8,!0)}}}function _5(n,t){let{box:e,rod:i,preview:r}=n,o=-t.depth-.32,c=t.basin-10,a=-16;e(-.72,(o+.11)*.5,-11.22,9,(.11-o)*.5,5.16,al),e(-.72,.108,-11.23,9.01,.058,5.21,En),e(-.72,-.048,-73.9,96,.111,58.07,En);for(let l of Kn){let h=m=>-.72+l*(t.cityChannel+m),u=l<0?ia:_0,d=c-a;e(h(15.08),(o+.11)*.5,a+d*.5,15,(.11-o)*.5,d*.5,al),e(h(45.08),.092,a+d*.5,45.026,.071,d*.5,En);let s=(9.76+c)*.5,f=(c-9.76)*.5;e(h(1.96),.12,s,1.989,.265,f,ts),e(h(1.96),.425,s,2.058,.04,f,es);for(let m=11.16;m<c-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,u),e(h(.69),.741,m,.107,.276,.106,Zt),e(h(.69),1.041,m,.089,.072,.091,cl);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let b=-3.68+6.39*m,y=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),g=h(9.29);e(g,y*.5,b,2.37,y*.5,2.87,En),e(g,y+.06,b,2.469,.093,2.931,Zt),e(h(6.921),y-.763,b,.101,.458,2.49,ef),e(h(6.824),y-.185,b,.016,.041,2.619,u);for(let x of Kn){let M=S=>[g,S,b+1.344*x],v=y+.98+(m===0?2.18*x+2.49:.13*x);i(M(y),M(v),.551,mn,r?6:10,!0),i(M(v-.24),M(v-.11),.638,Me,r?6:10,!0),i(M(v),M(v+.012),.45,Vr,r?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,ts);for(let m=-1;m<=1;m++){let b=p+m*2.47,y=2.24+.19*m;e(b,(y+.39)/2,-10.31,.875,(y-.39)/2,2.31,Zt),e(b,1.31,-7.972,.796,.628,.052,na),e(b,y,-10.31,.914,.074,2.46,Me);for(let g of Kn){let x=b+.51*g;i([x,y,-9.31],[x,y+.732,-9.31],.097,mn,6,!0),e(x,y+.77,-9.31,.101,.045,.102,m?Zt:cl)}}ns(n,p,.405,-6.91,3.856,!1),ns(n,h(4.945),.405,-10.67,3.764,!0)}}function w5({box:n,rod:t,preview:e},i,r){let o=-.72+r*i.cityChannel,c=r<0?ia:_0;for(let a=r<0?0:1;a<Math.round(i.citySigns);a+=2){let l=Math.floor(a/2),h=.82+2.18*l,u=o-r*(.504+.089*(l%2)),d=5.17+Math.sin(a*2.73)*.95+.58*l,s=.378+.083*(a%3),f=1.196+.183*(a%2),p=o+r*.362;n(p,d*.5+f*.51,h-.189,.069,d*.5+f*.51,.086,Zt);for(let m of Kn)n((u+p)*.5,d+m*f*.69,h-.119,.51,.05,.091,Me),n(u+m*s,d,h,.033,f,.087,m===r?c:Me);if(n(u,d,h,s+.063,f+.094,.094,Zt),n(u,d,h+.124,s,f,.023,a%3===0?b5:g5),n(u+r*s,d,h+.158,.024,f,.038,c),n(u,d-f,h+.141,s,.023,.026,c),l===0){let m=o+r*.544,b=7.51+i.citySluice;for(let y=0;y<(e?1:3);y++){let g=x=>[p+(m-p+.146*y)*x,(d+f)*(1-x)+b*x-4*x*(1-x)*(.772+y*.238),h-.176-x*3.7];for(let x=0;x<9;x++)t(g(x/9),g((x+1)/9),.018,p5,4)}}}}function bm(n,t){_5(n,t),x5(n,t);for(let e of Kn)S5(n,t,e),M5(n,t,e),w5(n,t,e)}var Qe=-.72,Ke=[-1,1],ra=2*Math.PI,of=0,A5=32,T5=34,ci=35,w0=37,P5=39,E5=46,xm=48,hl=53,re=56,qt=57,Le=58,Gr=59,We=60,oa=61,sf=62,xo=63,C5=92,rf=93,R5=94,is=95,aa=96,ym=97,L5=98,ll=99;function sa(n,t,e,i,r,o){let c=(a,[l,h])=>[t+h*Math.sin(a*ra/r),e+l,i+h*Math.cos(a*ra/r)];for(let[a,l]of o.entries()){let h=o[a+1];if(!h)break;for(let u=0;u<r;u++)n.face(c(u,l),c(u+1,l),c(u+1,h),c(u,h),l[2])}}function I5(n,t){let{box:e,face:i,rod:r,preview:o}=n,c=Gc(t,0)[0],a=-3.9,l=t.cityChannel+.63,h=2.35,u=-t.depth,d=o?6:12,s=(g,x,M)=>{let v=Math.floor(g/(d+1))%4,S=(v+g%(d+1)/d)*Math.PI*.5,_=Qe+(v<2?1:-1)*(l-h),w=v===0||v===3?c-h:a+h;return[_+(h+M)*Math.sin(S),x,w+(h+M)*Math.cos(S)]},f=[[u,0,ym],[.18,0,qt],[.24,-.046,re],[.32,-.052,re],[.32,.45,qt],[.22,.53,Le],[-.07,.52,qt],[-.12,.53,re],[-.26,.46,Le],[u+.14,.04,qt],[u-.22,-.88,Le]];for(let g=0;g<(d+1)*4;g++){for(let[v,[S,_,w]]of f.entries()){let A=f[v+1];if(!A)break;let[P,E]=A;i(s(g,S,_),s(g,P,E),s(g+1,P,E),s(g+1,S,_),w)}i(s(g,.15,.02),s(g+1,.15,.02),s(g+1,.15,.41),s(g,.15,.41),of);let x=[Qe,u,0],M=[Qe,u-.22,0];n.cap(x,s(g,u,0),s(g+1,u,0),ym),n.cap(M,s(g+1,u-.22,-.88),s(g,u-.22,-.88),Le),g%(d+1)%(d/3)===0&&(r(s(g,-.07,.54),s(g,u+.12,.08),.1,re,6),r(s(g,.32,.23),s(g,.43,.23),.083,aa,6,!0))}let m=(l-h)/3.5;for(let g=-3;g<=3;g++){let x=Qe+g*m,M=g===2?We:ci;if(e(x,-.47,c+.467,m*.43,.179,.039,M),e(x,-.47,c+.514,m*.34,.064,.031,g===0?aa:hl),!o)for(let v of Ke)r([x+v*m*.433,-.14,c+.537],[x+v*m*.405,u+.11,c+.066],.046,qt,5),e(x+v*m*.382,-.45,c+.54,.031,.039,.032,w0)}let b=Qe+l-.13,y=c-2.7;e(b,.14,y,.18,.36,.92,Le),e(b-.06,.52,y,.27,.039,.98,qt);for(let g=-5;g<=5;g++)e(b-.197,.12,y+g*.157,.03,.23,.018,w0);for(let g of Ke){let x=Qe+g*(l+.4),M=g===1?6:4,v=Math.min(3.36,c-.89);for(let S=0;S<M;S++){let _=-1.55+v*S/M;e(x,.27+S*.105,_,.53,.078,.5*v/M,re),e(x+g*.45,.54+S*.105,_,.026,.27,.026,We),S&&r([x+g*.45,.698+S*.105,_-v/M],[x+g*.45,.803+S*.105,_],.035,qt,5)}e(x,.23,-1.55+.5*v,.5,.23,.47*v,Le);for(let S=0;S<3;S++){let _=-.94+S*(c-1.74)/2;e(x,.37,_,.15,.056,.23,qt),e(x,.54,_,.075,.14,.085,Le),e(x,.68,_,.14,.036,.14,qt)}}}function Mm(n,t){let e=Math.imul(t+13,2654435761)^Math.imul(n+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function af(n,t,e,i,r,o){sa(n,t,e,i,n.preview?10:18,[[0,r,re],[.08*r,r,xo],[.23*r,.92*r,qt],[.29*r,1.06*r,o],[.55*r,.91*r,o],[.78*r,.63*r,o],[.92*r,.24*r,qt],[.98*r,.17*r,qt],[1.4*r,.02*r,qt]]),n.box(t,e+1.42*r,i,.047,.069,.047,xm)}function k5(n,t){let{box:e,rod:i,preview:r}=n;for(let o=0;o<Math.round(t.cityTowers);o++){let c=Mm(t.citySeed,o),a=Math.floor(o/8),l=Math.floor(o%8/2),h=o%2?1:-1,u=a===0,d=8.2*t.citySpread,s=u?.5*t.cityOpenSpan+5.1:(a%2?1.4:4.5)-(a>1?4:0),f=Qe+h*(s+(l+.34*c())*d)*(1+.18*a),p=-11.5-t.citySetback-a*11.1-c()*5.4,m=(1.42+1.35*c())*Math.sqrt(t.citySpread),b=-.83+t.cityLift*(.46+.88*c())-.87*a,y=(6+c()*13+a*1.21)*t.cityHeight,g=m*(.67+.21*c()),x=u&&!r?20:a<2?12:7,M=o%3===1?qt:We;if(sa(n,f,b,p,x,[[-1.38*m,.07*m,qt],[-1.13*m,.23*m,Le],[-.87*m,.34*m,aa],[-.82*m,.41*m,Le],[-.42*m,m,re],[-.18*m,1.29*m,qt],[-.14*m,1.36*m,Le],[0,1.36*m,re],[.06*m,1.33*m,re],[.06*m,.03,re]]),u||!r&&a<3){for(let S=0;S<8;S++){let _=Math.sin(ra*S/8)*m,w=Math.cos(ra*S/8)*m;i([f+_*.24,b-1.13*m,p+w*.24],[f+_*1.28,b-.17*m,p+w*1.28],.08,re,5)}let v=f+h*.83*m;e(v,b+y*.18,p,m*.29,y*.18,m*.32,ll),e(v,b+y*.36,p,m*.34,.12,m*.35,re),e(v,b+y*.36+.39,p,m*.19,.32,m*.18,We,.04,.05)}if(o%4===3||o%5===2){e(f,b+y*.35,p,g,y*.35,g*.71,ll),e(f,b+y*.7,p,g+.17,.18,g*.74,re),e(f,b+y*.845,p,g*.75,y*.155,g*.64,oa),e(f,b+y,p,g*.76,.13,g*.7,M),e(f,b+y+.67,p,.045,.67,.044,w0);for(let v of Ke)e(f+v*g*.85,b+y*.38,p+g*.71,.11,y*.38,.14,re)}else{if(sa(n,f,b,p,x,[[0,g,oa],[.54*y,g*.88,re],[.54*y+.22,g,Le],[.54*y+.44,g*.94,oa],[y-.7,g*.66,re],[y-.53,g*.82,xo],[y-.19,g*.82,qt],[y,g*.84,re],[y,.03,re]]),u||!r&&a<3)for(let v=0;v<7;v++){let S=Math.sin(ra*v/7)*g,_=Math.cos(ra*v/7)*g;i([f+S,b,p+_],[f+S*.69,b+y-.43,p+_*.69],.092,re,5)}o%3!==0?af(n,f,b+y,p,.68*g,M):(e(f,b+y+.54*g,p,.42*g,.54*g,.42*g,We,.14,.14),e(f,b+y+1.09*g+1,p,.043,1,.043,qt))}if((u||a===1)&&o%3!==1)for(let v of Ke){let S=f+v*.81*m,_=p+.54*m,w=y*(.25+.34*c()),A=m*(.16+.18*c());sa(n,S,b,_,r?6:9,[[0,A,ll],[w*.77,A,re],[w*.78+.09,A*1.15,oa],[w,A*.96,We],[w+A*.43,A*.84,qt],[w+1.1*A,.034,qt]]),r||(e(S,b+w+A+.61,_,.035,.64,.039,ci),e(S,b+w+A+1.31,_,.051,.069,.05,xm))}if(!r&&u){let v=f-h*1.12*m;e(v,b-1.1,p,.096,1.11,.088,ci),e(v,b-2.26,p,.072,.108,.076,E5)}}}function D5(n,t,e,i,r,o){let{box:c,rod:a,face:l}=n;for(let h of Ke){let u=t+h*.39,d=t+h*r,s=(f,p,m=0)=>[u+(d-u)*f,e+m+.57*Math.sin(Math.PI*f)+.22*(1-f),i+o*p];for(let f=0;f<9;f++){let p=f/9,m=(f+1)/9,b=h>0?p:m,y=h>0?m:p;l(s(b,1),s(y,1),s(y,-1),s(b,-1),qt),l(s(b,-1,-.12),s(y,-1,-.12),s(y,1,-.12),s(b,1,-.12),Le);for(let g of Ke)l(s(p,g,-.13),s(m,g,-.13),s(m,g),s(p,g),re),n.preview||a(s(p,g,-.14),s(m,g,-.14),.026,qt,4);f%3===0&&a(s(p,1),s(p,-1),.047,We,5)}for(let f of Ke){let p=t+h*(r-.49),m=i+f*(o-.45);c(p,e-1.14,m,.075,1.29,.078,We),a([p,e-.62,m],[p-h*.81,e+.24,m],.057,qt,5),a([p,e+.08,m],[u,e+.14,m],.07,ci,5),c(p,e-.76,m,.105,.18,.11,xo)}}}function F5(n,t,e,i){let{box:r,rod:o}=n;for(let c of Ke)o([t+.16*c,e+.05,i+.08*c],[t+.089*c,e+.79,i],.079,Le,5),o([t+.18*c,e+1.25,i],[t+.24*c,e+.88,i+.11],.063,Gr,5);r(t,e+1,i,.16,.31,.118,Gr,.205,.127),r(t,e+1.12,i,.205,.044,.133,re),r(t,e+1.47,i,.123,.147,.11,qt),r(t,e+1.62,i,.17,.054,.149,Gr,.117,.128)}function N5(n,t){let{box:e,rod:i,preview:r}=n,o=-4.12,c=Qe-t-2.91,a=6.77;e(c,a-.28,o,3.15,.26,2.5,Le),e(c,a-.09,o,3.23,.09,2.62,re),e(c+2.03,a-.81,o,.89,.36,1.67,We,1.09,2.03);for(let p of Ke){let m=o+1.42*p;i([c+2.03,4.76,m],[c-1.81,a-.49,m],.13,qt,7),e(c+.25,a-.56,m,2.56,.097,.14,ci)}e(c,a+1.13,o-1.46,3,1.14,.81,Le,2.84,.76,.16);for(let p=0;p<3;p++){let m=c+(p-1)*1.9;if(e(m,a+1.03,o-.58,.84,1.04,.1,qt),e(m,a+.95,o-.43,.74,.95,.07,p===2?xo:hl),e(m,a+2.19,o-.41,.74,.081,.11,xo),p!==2&&e(m,a+.26,o-.33,.27,.046,.038,re),!r)for(let b of Ke)e(m+.74*b,a+1,o-.31,.045,1,.057,ci)}D5(n,c,a+2.46,o,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=o+2.48+.21*p;if(e(c-1.63,a-.066-l*p,m,.663,.074,.126,re),p%3===0)for(let b of Ke)e(c-1.63+b*.61,a+.27-l*p,m,.029,.31,.031,We)}for(let p of Ke){let m=c-1.63+p*.61;i([m,a+.58,o+2.48],[m,a+.58-l*11,o+4.79],.042,qt,6),i([m,a-.18,o+2.44],[m,a-.18-l*11,o+4.79],.097,We,5)}let h=a-.27-11*l;e(c-1.63,h,o+5.03,1.23,.19,.54,Le),e(c-2.63,h,o+3.47,.41,.19,1.62,Le),e(c-2.63,h+.19,o+3.47,.42,.038,1.62,re),e(c-2.63,h-.27,o+1.8,.47,.31,.39,We),e(c-2.97,h+.73,o+3.51,.037,.041,1.71,qt);for(let p of[2.02,3.63,5.13])e(c-2.97,h+.45,o+p,.039,.29,.039,ci);e(c-1.67,h+.76,o+5.46,1.25,.041,.04,qt);for(let p of Ke)e(c-1.67+p*1.22,h+.45,o+5.46,.045,.31,.043,ci);i([c-1.63,a-.55-11*l,o+5.02],[c-.7,a-2.51,o+1.24],.139,qt),e(c-2.84,a+.37,o+2.57,.4,.034,.039,We),e(c-.19,a+.37,o+2.57,.81,.034,.039,We);for(let p of[-3.17,-2.48,-.96,.54])e(c+p,a+.186,o+2.57,.024,.184,.022,qt);F5(n,c+2.03,a,o+1.63);let u=c+1.19,d=o+3.14;e(u,a+1.46,o+1.34,.105,1.47,.11,We),e(u,a+2.91,o+2.24,.12,.128,1.4,Gr),i([u,a+1.64,o+1.34],[u,a+2.91,o+3.23],.081,qt),i([u-.18,a+2.76,d],[u+.18,a+2.76,d],.16,ci,10,!0);for(let p of Ke)e(u+.29*p,5.6,d,.03,3.97,.03,R5),e(u+.31*p,1.27,d,.054,.51,.544,rf);e(u,1.27,d,.586,.47,.498,C5),e(u,1.27,d+.508,.16,.078,.015,rf),e(u,1.74,d,.59,.059,.55,rf),e(u,.62,d,.81,.14,.74,re);let s=c+3.72;e(s,6.49,-7.7,.87,.2,3.48,Le),e(s,6.675,-7.7,.72,.04,3.21,sf),e(s,6.76,-7.1,.49,.18,1.59,qt,.55,1.25),e(s,7.06,-7.45,.44,.21,.7,Gr),e(s,7.31,-7.48,.46,.07,.74,re),r||(e(s,7.86,-7.46,.022,.58,.031,w0),e(s+.26,8.25,-7.46,.23,.136,.026,Gr));let f=c-2.17;sa(n,f,a,-6.48,12,[[0,1.32,re],[3.17,1.13,oa],[4.13,1.25,qt],[4.31,1.25,qt]]),af(n,f,a+4.31,-6.48,1.27,We)}function B5(n,t){let{box:e,face:i}=n;e(Qe,5.86,-6.92,t,.31,3.7,Le),e(Qe,6.22,-3.42,t+.06,.071,.31,qt);for(let r of Ke){let o=(c,a,l)=>[r*(1+a),l,c/24];for(let c=0;c<24;c++)i(o(c,0,-.34),o(c+1,0,-.34),o(c+1,0,.21),o(c,0,.21),is),i(o(c,0,.21),o(c+1,0,.21),o(c+1,.31,.21),o(c,.31,.21),is),i(o(c,.31,.21),o(c+1,.31,.21),o(c+1,.31,-.42),o(c,.31,-.42),is),i(o(c,-1,-.32),o(c,0,-.32),o(c+1,0,-.32),o(c+1,-1,-.32),is);i(o(24,-1,-.42),o(24,.31,-.42),o(24,.31,.24),o(24,-1,.24),is),i(o(24,-1,.24),o(24,.31,.24),o(23.63,.31,.24),o(23.63,-1,.24),is),i(o(23.63,-1,.24),o(23.63,.31,.24),o(23.63,.31,-.42),o(23.63,-1,-.42),is)}}function U5(n,t){let{box:e,face:i,rod:r}=n,o=t.outfallHeight,c=t.outfallWidth*.84,a=t.cityChannel-.53,l=a+c+.32,h=o+.2*t.outfallWidth,u=(d,s,f)=>{let p=d/24-1;return[Qe+p*l,s,-5.23+1.43*p*p-6.13*f]};for(let d=0;d<48;d++){i(u(d,h,0),u(d+1,h,0),u(d+1,h,1),u(d,h,1),sf),i(u(d,o-.85,1),u(d+1,o-.85,1),u(d+1,o-.85,0),u(d,o-.85,0),We);for(let s of[0,1]){let f=h+(s?.37:0);i(u(d,o-.85,s),u(d+1,o-.85,s),u(d+1,f,s),u(d,f,s),Le),(s===1||Math.abs(d-23.5)*l/24<a-c)&&(r(u(d,f,s),u(d+1,f,s),s?.094:.061,qt,5),s||r(u(d,o-.73,s),u(d+1,o-.73,s),.058,re,5))}}for(let d of Ke){let s=Qe+d*a;if(e(s,o-.49,-4.25,c+.17,.29,1.87,Le),e(s,o-.21,-2.36,c+.15,.086,.081,qt),d<0||t.outfallCount>1){let p=[s-c,h,-2.32],m=[s+c,h,-2.32];i(p,m,[s+c,h+.007,-5.5],[s-c,h+.007,-5.5],sf)}else e(s,h,-4.22,c,.049,1.88,T5);for(let p of Ke){let m=s+p*(c+.091);e(m,o-.16,-3.32,.105,.62,1.05,re),e(m,o+.48,-3.32,.12,.067,1.14,qt),e(m,o-.01,-2.23,.083,.31,.045,aa)}if(e(s+d*(c+.18),o-.12,-6.87,.13,.66,3.08,re),e(s+d*(c+.18),o+.58,-6.87,.17,.058,3.14,qt),e(s,o+.05,-9.99,c+.23,.68,.32,We),e(s,o+.64,-9.99,c+.31,.089,.43,qt),e(s,h+.23,-9.64,.55,.153,.072,hl),!n.preview)for(let p of Ke)e(s+p*.72,h+.23,-9.61,.028,.159,.074,aa)}}function O5(n,t,e,i){let{box:r,face:o,rod:c,preview:a}=n,l=t.outfallCount>0,h=i-.51,u=e+.72,d=(f,p,m)=>{let b=f*Math.PI/36;return[Qe+u*Math.cos(b),.16+Math.max(.15,h-.46)*Math.sin(b)+p,m]},s=l?-5.47:-3.85;for(let f=0;f<36;f++){let p=d(f,0,s),m=d(f+1,0,s);o(m,p,[p[0],h,s],[m[0],h,s],Le),o(d(f,0,s-1.1),d(f+1,0,s-1.1),m,p,We);for(let b of[0,.31])c(d(f,b,s+.03),d(f+1,b,s+.03),b?.064:.148,b?qt:re,6);if(f%3===1){let b=d(f,.18,s+.08);r(...b,.065,.078,.036,xo)}}if(r(Qe,h-.08,s-.57,u,.096,.61,qt),r(Qe,h-.28,s-.57,u,.12,.6,Le),!l){r(Qe,h*.49,s-.84,u,h*.53,.31,Le);for(let f=-5;f<=5;f++){let p=Qe+f*u/5.6;r(p,h*.48,s-.5,.137,h*.52,.11,ci,.046,.054),a||r(p+.047,h*.41,s-.374,.018,h*.46,.021,qt)}for(let f of Ke){let p=Qe+f*u*.61;r(p,2.16,s-.48,.32,1.81,.059,We),r(p,2.57,s-.39,.047,1.22,.028,xo),r(p,.91,s-.38,.38,.34,.084,qt),r(p,.91,s-.282,.31,.23,.025,hl)}}}function z5(n,t,e,i){let{box:r,rod:o,face:c,preview:a}=n,l=Math.max(1.64,i-.79);for(let h of Ke){let u=Qe+h*(e+.88);r(u,l*.5,-4.21,.77,l*.5+.29,1.39,A5),r(u,-.02,-3.82,1.02,.54,1.09,of),r(u,.45,-3.65,1.16,.23,1.28,re),r(u,l*.54,-2.8,.72,l*.48,.39,Le,.86,.49);for(let M of Ke){let v=u+M*.74;r(v,l*.49,-2.53,.122,l*.5,.18,re,.21,.23,.124*M),r(v,l-.57,-2.42,.218,.051,.26,qt)}r(u,l-.69,-3.2,.86,.63,.78,We,1.66,1.08),r(u,l+.054,-3.22,1.72,.105,1.18,re);let d=h>0?2:3,s=d*.9,f=u+h*(s+.77),p=l*(h>0?.31:.49),m=.51;r(f,m-.14,-4.14,s+.22,.18,1.62,Le),r(f,m+.033,-4.14,s+.29,.069,1.73,re),r(f,-.32,-4.14,s*.46,.46,.67,We,s+.15,1.51,-h*.03),r(f,-.83,-4.14,s*.47,.057,.69,qt);for(let M of Ke){let v=f+M*(s-.19);o([v-M*s*.46,-.76,-3.45],[v,m,-2.58],.088,qt,6),o([v-M*.76,-.42,-3.45],[v,m,-2.58],.048,ci,6)}r(f,p+1.1,-4.06,s+.33,.12,1.59,Le),r(f,p+1.25,-4.06,s+.33,.039,1.59,qt),sa(n,f+h*.45,p+1.22,-4.1,12,[[0,.99,re],[.16,.96,oa],[.91,.96,re],[1,.97,re]]),af(n,f+h*.45,p+2.2,-4.1,1.08,h<0?qt:We);for(let M=0;M<d;M++){let v=u+h*(1.65+M*1.73),S=Mm(t.citySeed,100+h*7+M),_=p;if(r(v,(_+1.05+m)*.5,-4.32,.885,(_+1.05-m)*.5,1.07,We),r(v,(_+1+m)*.5,-3.24,.85,(_+1-m)*.5,.051,ll),r(v-h*.81,(_+1+m)*.5,-3.14,.07,(_+1-m)*.5,.11,re),r(v,m+.39,-2.47,.84,.021,.032,qt),r(v-h*.84,m+.21,-2.47,.024,.21,.025,ci),r(v,_-.57,-3.03,.9,.071,.57,re),r(v,_+.98,-3.64,.887,.091,1.03,qt),r(v,_+.84,-2.66,.26,.037,.048,xo),r(v,_+.17,-2.53,.87,.036,.038,w0),r(v-.84*h,_-.19,-2.53,.04,.39,.04,ci),S()<.61){let w=S()<.47?Gr:We,A=[v-.82,_+.87,-3.19],P=[v+.82,_+.87,-3.19];c([v-.82,_+.54,-2.42],[v+.82,_+.54,-2.42],P,A,w),r(v,_+.49,-2.42,.82,.06,.047,w),a||r(v-.47,_+.46,-2.37,.13,.054,.03,re)}else{o([v-.83,_+.73,-2.74],[v+.83,_+.73,-2.74],.019,P5,4);for(let w=0;w<4;w++){let A=.13+S()*.16;r(v-.58+.37*w,_+.73-A,-2.73,.13,A,.022,w===1?Gr:re)}}}let b=Qe+h*Math.min(e+.81,t.cityChannel-.01),y=Qe+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),g=(M,v)=>[y,v,M];r(b,.06,-.98,.29,.18,.29,of),o([b,-.41,-.98],[b,.77,-.98],.48,Le,12,!0),o([b,.71,-.98],g(-1.84,1.27),.28,qt,12,!0),o(g(-1.84,1.17),g(-1.84,l+.19),.247,qt,12,!0),o(g(-1.84,l+.16),g(-2.23,l+.53),.251,qt,12,!0),o(g(-2.23,l+.53),g(-4.61,l+.53),.251,qt,12,!0);let x=t.outfallCount?t.cityChannel-.53:e-.55;o(g(-4.6,l+.53),[Qe+h*x,l+.53,-4.6],.264,qt,12,!0);for(let M=0;M<=5;M++){let v=1.16+(l-1.07)*M/5;o(g(-1.84,v-.067),g(-1.84,v+.068),.304,M===3?Gr:re,10,!0),o(g(-1.84,v),[u,v,-2.74],.058,ci,5)}if(o([b,.52,-.98],[b,.64,-.98],.51,aa,12,!0),!a){let M=u+h*.6;for(let v of Ke)r(M+v*1.11,l-1.37,-5.31,.047,1.56,.048,qt);r(M,l-1.29,-5.31,1.11,1.29,.024,L5),r(M,l-2.63,-5.31,1.27,.083,.16,re)}}}function vm(n,t){let e=.5*t.cityOpenSpan,i=t.outfallCount?t.outfallHeight:6.48;I5(n,t),k5(n,t),O5(n,t,e,Math.max(1.59,i)),z5(n,t,e,i),t.outfallCount&&U5(n,t),(!t.outfallCount||t.riverEnabled)&&B5(n,e),N5(n,e)}var A0=2*Math.PI,Mo=[-1,1],fr=-.72,fl=0,ca=32,la=33,cf=34,tn=35,ul=36,ln=37,rs=38,V5=39,lf=40,Am=41,Sm=42,G5=43,Tm=44,Pm=45,Em=46,uf=47,hf=48,H5=49,W5=50,dl=52,ha=53,q5=54,X5=55,j5=64;function _m(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function wm([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function Y5(n,t){function e(a,l,h,u,d){let s=d===fl?4:5.125,f=d===fl?.84:d;n(a,l,h,s,f),n(a,h,u,s,f)}function i(a,l,h,u,d,s,f,p=u,m=s,b=0){let y=(g,x)=>[a+(x?b:0)+(g===0||g===3?-1:1)*(x?p:u),l+(x?d:-d),h+(g<2?1:-1)*(x?m:s)];for(let g=0;g<4;g++){let x=(g+1)%4;e(y(g,!1),y(x,!1),y(x,!0),y(g,!0),f)}e(y(0,!0),y(1,!0),y(2,!0),y(3,!0),f),e(y(0,!1),y(3,!1),y(2,!1),y(1,!1),f)}function r(a,l,h,u,d=t?5:8,s=!1){let f=wm([l[0]-a[0],l[1]-a[1],l[2]-a[2]]),p=wm(_m(f,Math.abs(f[2])>.95?[1,0,0]:[0,0,1])),m=_m(f,p);function b(y,g){let x=h*Math.cos(g*A0/d),M=h*Math.sin(g*A0/d);return[y[0]+p[0]*x+m[0]*M,y[1]+p[1]*x+m[1]*M,y[2]+p[2]*x+m[2]*M]}for(let y=0;y<d;y++){let g=b(a,y),x=b(a,y+1),M=b(l,y+1),v=b(l,y);e(g,x,M,v,u),s&&(n(a,x,g,5.125,u),n(l,v,M,5.125,u))}}function o(a,l,h,u,d,s){i(a,l,h,u+.048,d+.048,.061,tn),i(a,l,h+.069,u,d,.014,s)}function c(a,l,h,u){n(a,l,h,5.125,u)}return{box:i,face:e,rod:r,light:o,cap:c,preview:t}}function Z5({box:n,rod:t,light:e,preview:i},r){let o=Vc(r),c=r.citySeed|0,a=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296);for(let l=0;l<Math.round(r.cityTowers);l++){let h=Math.floor(l/10),u=l%10,d=[1,2,0,3,4][Math.floor(u/2)]??0,s=u%2?1:-1,f=o?2.16:1,p=fr+((d+.5)*s+a()*.23-.115+.48*(h%2))*5.27*r.citySpread*f,m=(-12.8-h*6.3+a()*1.19)*f-r.citySetback,b=(1.46+a()*.82)*r.citySpread*f,y=(1.55+.85*a())*f,g=r.cityLift,x=-.4+g*(.84+.51*a()),M=(d===0&&h===0?.54:1)*r.cityHeight*(o?1.71:1),v=x+(8.7+h*3.2+a()*(11+h*3))*M,S=l%3===1?Pm:Tm,_=[lf,Am,Sm,G5][Math.floor(a()*4)]??lf,w=m+y,A=v-(1.1+3.6*a())*M,P=(a()-.5)*b*.62;n(p,(x+A)/2,m,b,(A-x)/2,y,_);let E=_===Sm?.27*s:0;if(n(p+P,(A+v)/2,m,b*.66,(v-A)/2,y*.88,_,b*(.66-Math.abs(E)),y*.88,E*b),n(p,A,m,b+.14,.11,y+.14,ln),n(p+P+E*b,v,m,(.71-Math.abs(E))*b,.146,y*.91,tn),n(p-b*.76,(A+x)/2,w,.13,(A-x)/2,.14,tn),l%3!==2&&e(p-b*.76,(A+x)/2,w+.13,.038,(A-x)*.43,S),l%4===0||h<2){let T=Math.max(1,Math.floor((A-x)/(o?8.2:4.8)));for(let C=1;C<T;C++){let R=x+(A-x)*C/T;n(p,R,m,b+.12,.079,y+.14,tn),C%3===1&&n(p,R-.084,w+.11,b*.91,.027,.029,S)}if(n(p+.49*b,v+.34,m,.23*b,.34,.65*y,ha),n(p+P,v+.77,m,.098,.77,.098,tn),n(p+P,v+1.58,m,.09,.1,.09,hf),!i&&(n(p+.14*b,v+.65,m-.41,.054,.65,.054,ln),n(p-.5*b,A+.57,m+.54*y,.32,.52,.31,la),h<2&&l%3===1)){let C=p+P+E*b;t([C,v+.16,m],[C,v+3.06,m],.058,ln,5),n(C,v+2.13,m,.33,.46,.13,ha),n(C,v+3.12,m,.085,.074,.09,hf)}}if(g>0){n(p,x-.49,m,b*.48,.92,y*.48,la,b+.28,y+.28),n(p,x+.41,m,b+.31,.13,y+.31,tn),n(p,x+.54,m,b+.29,.061,y+.29,S),n(p,x-1.56,m,b*.42,.14,y*.41,tn),n(p,x-1.7,m,b*.37,.034,y*.37,dl);for(let T of Mo){let C=p+T*b*.77;if(n(C,x-.43,m,b*.21,.72,y*.53,tn,b*.35,y*.62),n(C,x-1.16,m,b*.19,.048,y*.47,dl),!i&&h<3){n(C,x-1.81,m,.049,.63,.049,ln),n(C,x-2.43,m,.055,.073,.055,uf);for(let R of Mo)t([C,x-.97,m+R*y*.49],[p+T*b*1.03,x+.49,m+R*y],.076,ln,5),n(C,x-.51,m+R*y*.57,.21*b,.29,.081,ha)}}}}}function J5({box:n,rod:t,light:e,preview:i},r,o){let c=fr+o*r.cityChannel,a=fr+o*3.23,l=6.12*r.cityWorks,h=-r.depth-.38,u=o===-1?Tm:Pm;if(r.cityWorks>0){let d=c+o*2.47;n(d,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,fl),n(d,.04,2.44,2.49,.36,6,ca),n(d,.41,2.44,2.57,.08,6.04,cf),n(c-o*.113,.28,2.44,.039,.032,6,u),n(c+o*3.48,l*.5,2.29,2.35,l*.5,5.67,ca),n(c+o*3.48,l,2.29,2.41,.16,5.77,la);let s=Math.max(1,Math.floor(l/1.93));for(let y=0;y<s;y++){let g=.67+l*(y+.9)/s;n(c+o*1.37,g,2.31,1.13,.095,5.48,tn),n(c+o*.19,g+.021,2.31,.08,.08,5.5,ln);for(let x=0;x<6;x++){let M=-2.04+1.82*x;n(c+o*1.1,g-.83,M,.063,.45,.64,x%3===0?ha:Am),n(c+o*.21,g+.36,M,.042,.36,.04,tn),(2*y+x+o)%4!==0&&n(c+o*.34,g-.097,M,.093,.021,.71,u),(y+x)%3===0&&n(c+o*.091,g+.021,M,.021,.081,.47,rs),i||t([c+o*.31,g-.11,M],[c+o*1.17,g-.72,M],.061,tn,4)}n(c+o*.21,g+.69,2.24,.051,.042,5.44,ln)}let f=Math.max(.66,(r.cityChannel-2.64)*.53),p=fr+o*(2.63+f);n(p,3.22,-2.94,f,3.2,.29,ca),n(a,3.31,-2.41,.48,3.09,.31,la),n(a,6.52,-2.48,.67,.21,.52,ln),e(a,3.59,-2.08,.091,2.13,u);for(let y of Mo)n(a+y*.35,3.36,-2.07,.046,2.92,.094,tn);for(let y=0;y<6;y++)n(a,1.14+.85*y,-2.07,.47,.043,.062,tn),i||n(a+o*.39,1.14+.85*y,-1.97,.053,.068,.039,ln);let m=c+o*1.54,b=l*.51+5.56;n(m,6.45,-4.76,2.22,2.34,1.57,la),n(m,b,-4.65,1.93,2.6,1.32,lf),n(m,b+2.61,-4.65,2.09,.11,1.48,ln),n(m,b+2.52,-3.13,2.1,.06,.04,u),n(m,b+2.97,-4.38,.95,.37,.64,ha),n(m-o*.86,b+3.76,-4.75,.48,1.04,.46,ul),n(m-o*.86,b+4.73,-4.75,.49,.071,.47,hf);for(let y of Mo)n(c+o*.61+.24*y,4.28,-1.86,.027,3.76,.047,ln);for(let y=0;y<25;y++)n(c+o*.61,.64+y*.307,-1.84,.26,.024,.04,rs);if(o===-1){n(fr,3.12,-3.31,2.74,3.21,.32,ca),n(fr,6.33,-3.25,2.78,.073,.17,rs),n(fr,6.06,-2.96,2.74,.065,.043,X5);for(let y=0;y<7;y++)n(fr-2.54+y*.845,3.29,-2.89,.048,2.67,.086,tn)}}for(let d=0;d<Math.round(r.cityPipes);d++){let s=a+o*(.71+.36*d),f=6.8+(.77+.36*d)*r.cityWorks,p=d%2?.12:.19;t([s,.24,-1.82],[s,f,-1.82],p,ul,12,!0),t([s,f,-5.4],[s,f,-1.78],p,ul,12,!0);for(let m=0;m<=4;m++){let b=.52+(f-.52)*m/4;t([s,b-.057,-1.82],[s,b+.057,-1.82],p+.047,m===3?rs:ln,10,!0)}d%2===0&&n(s,f+.06,-1.68,.06,.091,.08,uf)}for(let d=o<0?0:1;d<Math.round(r.citySigns);d+=2){let s=Math.floor(d/2),f=-1.02+2.24*s,p=c+o*(.23+.2*(s%2)),m=4.85+Math.sin(d*2.73)*1.4+s*.51,b=.41+.14*(d%3),y=1.34+.45*(d%2);n(p+o*.49,m*.5,f-.29,.082,m*.52,.094,tn);for(let g of Mo)n(p,m+y*.71*g,f-.22,b+.19,.054,.043,ln);n(p,m,f,b+.097,y+.124,.14,tn),n(p,m,f+.16,b,y,.026,d%3===0?W5:H5),n(p+b*o,m,f+.211,.026,y,.027,u),n(p,m-y,f+.22,b,.031,.024,u);for(let g of Mo)n(p+(b+.081)*g,m,f+.014,.031,y*.92,.16,ln);if(s===0)for(let g=0;g<3;g++){let x=a+o*(1.04+.37*g),M=v=>[p+v*(x-p),m+y+v*(7.5-m-y)-4*v*(1-v)*(1.2+g*.33),f-.28-v*1.86];for(let v=0;v<9;v++)t(M(v/9),M((v+1)/9),.022,V5,4)}}}function K5({box:n,rod:t,preview:e},i,r=0){let o=i.outfallWidth*.5,c=i.outfallHeight;for(let a=r;a<Math.round(i.outfallCount);a++){let l=a%2?1:-1,h=fr+l*(i.cityChannel-.53),u=-.27+Math.floor(a/2)*2.18,d=f=>[h+l*f,c,u],s=e?12:24;t(d(0),d(3.41),o+.045,ul,s,!0),t(d(-.025),d(.087),o+.093,ln,s,!0),t(d(-.027),d(-.026),o,q5,s,!0);for(let f of[.19,1.26,2.48,3.32])t(d(f),d(f+.089),o+.085,rs,s,!0);if(!e)for(let f=0;f<10;f++){let p=f*A0/10,m=Math.sin(p)*(o+.054),b=Math.cos(p)*(o+.054);n(h-.032*l,c+m,u+b,.028,.024,.023,tn)}if(!Vc(i)){if(n(h+l*2.01,c-o-.15,u,1.42,.098,o+.25,la),c<5.7)n(h+l*2.19,c*.5-.25,u,.36,c*.5+.25,.41,ca);else{n(h+l*2.07,c+1.57,u,1.43,.168,o+.27,tn),n(h+l*2.07,c+1.73,u,1.51,.067,o+.31,ln),n(h+l*2.07,c-o-.31,u,1.07,.096,o+.13,tn);for(let p of Mo){n(h+l*1.4,c+.58,u+p*(o+.19),.061,1.04+o,.064,ln),n(h+l*2.72,c+.58,u+p*(o+.19),.061,1.04+o,.064,ln);let m=u+p*(o+.24);n(h+l*2.06,c+2.32,m,1.45,.038,.031,ln);for(let b of[.67,1.38,2.07,2.69,3.43])n(h+l*b,c+2.06,m,.029,.28,.031,tn);n(h+l*2.04,c-o-.37,u+p*o,.86,.06,.058,dl),e||(t([h+l*1.39,c-o-.21,m],[h+l*2.73,c+1.56,m],.05,ln,5),t([h+l*2.73,c-o-.21,m],[h+l*1.39,c+1.56,m],.048,tn,5),n(h+l*3.04,c+1.56,m,.32,.063,.039,rs),n(h+l*1.08,c+1.56,m,.43,.059,.039,Em))}let f=h+l*2.08;n(f,c+2.04,u,.59,.26,o+.04,ha),n(f,c+2.34,u,.61,.055,o+.09,tn),n(f,c-o-.42,u,.84,.035,.48*o,dl)}n(h+l*.58,c+o+.12,u,.122,.063,.082,uf)}}}function $5({box:n,face:t,rod:e,preview:i},r){let o=r.barrelScale;for(let[a,{x:l,y:h,z:u}]of Sp(r).entries()){let y=function(g,x,M){return[l+o*M*Math.sin(A0*g/m),h+o*x,u+o*M*Math.cos(A0*g/m)]};var c=y;let d=a%2?1:-1,s=-r.depth-.3,f=Math.max(.04,h-.13*o);if(n(l,(s+f)/2,u,.54*o,(f-s)/2,.49*o,fl),n(l,f-.23*o,u,.567*o,.24*o,.516*o,ca),n(l,h-.098*o,u,.638*o,.058*o,.526*o,rs),n(l,h-.025*o,u,.65*o,.025*o,.528*o,cf),n(l,h-.077*o,u+.527*o,.09*o,.025*o,.015*o,Em),r.cityWorks>0){let g=fr+d*(r.cityChannel+.47),x=Math.abs(l-g)*.5;x>.65*o&&n((l+g)/2,h-.081*o,u,x,.078*o,.374*o,cf)}let p=j5+4*a,m=i?16:32,b=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[g,[x,M,v]]of b.entries()){let S=b[g+1];if(!S)break;let[_,w]=S;for(let A=0;A<m;A++)t(y(A,x,M),y(A+1,x,M),y(A+1,_,w),y(A,_,w),v)}if(e([l,h+.675*o,u],[l,h+.699*o,u],.286*o,p+3,m,!0),!i)for(let g=0;g<6;g++){let x=2.37*g+a;e([l+.09*o*Math.sin(x),h+.7*o,u+.08*o*Math.cos(x)],[l+.239*o*Math.cos(x),h+(.72+.14*(g%3)/2)*o,u+.22*o*Math.sin(x)],.045*o,p+2,6,!0)}}}function Cm(n,t,e=!1){if(!n.cityBasin&&!n.citySluice&&!n.cityTowers&&!n.cityWorks&&!n.citySigns&&!n.cityPipes&&!n.outfallCount&&!n.barrelCount)return;let i=Y5(t,e);if(n.cityBasin>0?vm(i,n):Z5(i,n),Vc(n))bm(i,n);else for(let r of Mo)J5(i,n,r);K5(i,n,n.cityBasin>0?2:0),$5(i,n)}var os=114,Rm=115,ss=116,li=117,ff=118,vo=119;function df(n,t,e,i,r,o,c,a=!1){let{block:l}=An(n),h=Pt+t*(i-.25),u=a?li:102,d=Math.max(c+.084,Math.min(-.32,r-1.53));if(r-d<.23)return;let s=o?5:a?8:10,f=o?4:6;for(let y of[-1,1]){let x=function(v,S){let _=Math.cos(v),w=Math.sin(v),A=h+t*.313*(1-_);return Array.from({length:f},(P,E)=>{let T=E*ht/f,C=[_*Math.cos(T),-t*w*Math.cos(T),Math.sin(T)],R=[A+.034*C[0],S+.034*C[1],g+.034*C[2]];return{n:C,v:R}})};var b=x;let g=e+y*.334,M=x(0,d);for(let v=0;v<=s+1;v++){let S=Math.PI*Math.min(v,s)/s,_=x(S,v>s?r:r+.36+Math.sin(S)*.313);for(let w=0;w<f;w++){let A=(w+1)%f,P=M[w],E=_[w],T=_[A],C=M[A];n(P.v,E.v,T.v,5.125,u,P.n,E.n,T.n),n(P.v,T.v,C.v,5.125,u,P.n,T.n,C.n)}M=_}l(h+t*.376,r+.027,g,.14,.055,.14,a?ff:103),l(h+t*.11,d,g,.3,.068,.071,u)}let p=Math.max(1,Math.round((r-d-.08)/.29)),m=(r-d-.08)/p;for(let y=0;y<p;y++)l(h,r-(y+.56)*m,e,.1,.048,.676,u)}function Q5(n,t,e){for(let i=0;i<t.seats;i++){let r=i%2?1:-1,o=r>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),c=Gt+t.service+(t.length-t.service)*(Math.floor(i/2)+.5)/o,a=Pt+r*(t.half+t.deck*.59),l=el(n,[a,t.edge-.05,c],r>0?0:Math.PI,1),h=2.36+.12*Math.sin(i*17),u=Math.min(1.57,t.deck*.39);Fe(l,[0,0,0],[0,h+.09,0],.033,li),ue(l,[0,0,0],[[0,.23,li],[.12,.18,li],[.19,0,li]],8);let d=e?12:24,s=(f,p,m)=>{let b=f*ht/d+i*.54;return[u*p*Math.cos(b),h-m,u*p*Math.sin(b)]};for(let f=0;f<d;f++){let p=Math.floor(f/(d/12))%2?vo:ss,m=v=>!e&&v%2?.047:0,b=s(f,.48,.112+m(f)*.33),y=s(f+1,.48,.112+m(f+1)*.33),g=s(f+1,1,.52+m(f+1)),x=s(f,1,.52+m(f));l([0,h,0],y,b,p),l(b,y,g,p),l(b,g,x,p);let M=s(f,.99,.655+m(f)*1.62);l(x,g,M,p),l(g,s(f+1,.99,.655+m(f+1)*1.62),M,p)}for(let f of[-1,1]){let p=f*.63;mt(l,[-.37,.36,p],.64,.05,.322,ss),mt(l,[.54,.575,p],.36,.05,.322,vo,-.65),mt(l,[.7,.764,p],.107,.044,.257,ss,-.65),mt(l,[-.55,.418,p],.13,.014,.331,vo);for(let m of[-.76,.31])mt(l,[m,.178,p],.033,.186,.281,li,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let b=p+m;Fe(l,[-1.02,.36,b],[.26,.36,b],.027,li),Fe(l,[.26,.36,b],[.847,.8,b],.027,li)}}}}function t4(n,t,e,i){let{block:r}=An(n),o=mo(n,5.125),c=Gt+t.service,a=t.end-c;if(a<.4)return;let l=Math.ceil(a/2.33);for(let h of[-1,1]){let u=Pt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),d=t.edge-.05+e;for(let s=0;s<=l;s++){let f=c+.08+(a-.16)*s/l;Fe(o,[u,t.edge-.084,f],[u,d,f],.044,li),i||r(u,t.edge-.035,f,.17,.058,.17,li)}Fe(o,[u,d,c],[u,d,t.end],.049,vo,8),e>.28&&Fe(o,[u,d-e*.45,c],[u,d-e*.45,t.end],.033,li),r(u,t.edge+.008,c+a*.5,.075,.133,a,vo)}}function e4(n,t,e,i){let{block:r}=An(n),o=mo(n,5.125),c=t.stepRun/i,a=Math.min(.235,(t.edge+e-t.rise)/(i+1)),l=Math.min(2.68,t.half*.89),h=Pt+Math.max(0,t.half-t.radius-l*.5);for(let f=0;f<i;f++){let p=t.edge-(f+1)*a,m=t.end-(f+.5)*c;r(h,(p-e)*.5,m,l,p+e,c,os,!0),r(h,p-.015,m-c*.5+.021,l+.003,.039,.061,vo)}let u=h-l*.5+.118,d=[u,t.edge+.81,t.end+.106],s=[u,t.edge+.81-a*i,t.end-c*(i-.5)];for(let f of[d,s])Fe(o,[f[0],f[1]-.836,f[2]],f,.034,li);Fe(o,d,s,.042,li)}function n4(n,t,e){let{face:i}=An(n),{radius:r,half:o,edge:c,end:a,coping:l}=t,h=Math.min(l,t.apron),u=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function d(p,m,b,y){return u.map(([g,x])=>[p+b*(g===1?l:g),c+x,m+y*(g===1?h:g)])}function s(p,m){for(let y=1;y<p.length;y++)i(p[y-1],m[y-1],m[y],p[y],Rm);let b=([y,,g])=>[y,c-.014,g];n(b(p[5]),b(m[5]),b(m[6]),4,.74),n(b(p[5]),b(m[6]),b(p[6]),4,.74)}for(let p of[-1,1]){let m=Pt+p*o,b=d(m,Gt+r,p,0),y=d(m,a-r,p,0);p>0?s(b,y):s(y,b)}if(s(d(Pt+o-r,a,0,1),d(Pt-o+r,a,0,1)),!r)return;let f=Math.max(3,Math.ceil(Math.sqrt(r)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let b=Pt+p*o,y=m>0?a:Gt,g=c-.047,x=([S,,_])=>[S,e,_],M=[0,0,0],v=[];for(let S=0;S<=f;S++){let w=(p===m?S:f-S)*Math.PI/(2*f),A=p*Math.cos(w),P=m*Math.sin(w),E=[b+r*(A-p),g,y+r*(P-m)],T=d(E[0],E[2],A,P);S&&(n([b,g,y],M,E,5.125,ss),n([b,g-.014,y],[M[0],g-.014,M[2]],[E[0],g-.014,E[2]],4,.74),i(M,x(M),x(E),E,os),s(v,T)),v=T,M=E}}}function i4(n,t,e){let{block:i}=An(e);if(n.riverEnabled||n.waterwayEntry!=="Match"||t.channel||t.indoor&&n.hallBack||n.region==="Power station")return;let r=t.half+t.deck;if(t.indoor||n.resortWeir<=t.edge){i(Pt,(t.edge-8)/2,Gt-.58,r*2,t.edge+8,1.16,os,!0);return}let o=Math.min(2.95,t.half),c=n.resortWeir;i(Pt,(c-8)/2,Gt-1.26,o*2,c+8,2.44,os,!0),i(Pt,c-.002,Gt-.67,o*2+.13,.111,1.63,li),i(Pt,c-.139,Gt+.068,o*2+.13,.12,.15,vo),i(Pt,c*.5-.205,Gt-.005,o*2-.25,c-.03,.084,ff);for(let a of[-1,1]){let l=r-o;for(let h=0;h<3;h++){let u=Pt+a*(o+(h+.5)*l/3),d=c*(1-h*.288);i(u,(d-8)/2,Gt-1.12,l/3,d+8,2.23,ss,!0),i(u,d+.057,Gt-1.12,l/3+.13,.143,2.35,Rm),i(u,d-.106,Gt,l/3,.146,.047,vo)}}}function Lm(n,t,e=!1){let i=Ka(n),{half:r,length:o,end:c,rise:a,edge:l,deck:h,apron:u}=i,{face:d,block:s}=An(t),f=Gt+o*.5,p=-n.depth,m=p-.04,b=Pt-r,y=Pt+r,g=A=>[[b,p+a+A,c],[y,p+a+A,c],[y,p+A,Gt],[b,p+A,Gt]];d(...g(.036),os);let[x,M,v,S]=g(0);t(x,M,v,4,.74),t(x,v,S,4,.74);let _=Wn(n)==="landscape"?l-.053:Math.max(.04,l-.053),w=r+h;i4(n,i,t);for(let A of[-1,1]){let P=Pt+A*r,E=P+A*h*.5;s(E,(_+m)*.5,f,h,_-m,o,os,!0),s(E,_-.029,f,h-.012,.07,o-.003,ss),i.grate>0&&s(P+A*(i.coping+i.grate*.5+.025),_,f,i.grate,.03,o,ff)}s(Pt,(_+m)*.5,c+u*.5,w*2,_-m,u,os,!0),s(Pt,_-.026,c+u*.5,w*2-.013,.067,u-.003,ss),n4(t,i,p),n.resortSteps&&e4(t,i,n.depth,Math.round(n.resortSteps)),n.resortRail&&t4(t,i,n.resortRail,e),i.seats&&Q5(t,i,e);for(let A of[-1,1])for(let P of _p(n,i,A).places){let E=p+a*(P+.37)/o+.036;df(t,A,Gt+P,r,l,e,E,!0)}return i}var sn=100,Fi=101,hi=102,Ni=103,pf=104,r4=105,Im=106,So=107,o4=108,T0=109,km=110,s4=111,Dm=112,a4=113;function c4(n,t,e,i){let{block:r,face:o}=An(t),{hallHeight:c,hallDeck:a,hallWidth:l,hallLength:h}=n,u=h*n.hallPassages,d=Math.min(n.hallBeam,e*.36),s=Math.min(e-d*1.5,h-d),f=a+Math.min(c-a-.48,3.35+n.hallArch*1.62),p=Math.min(n.hallArch*s*.51,f-a-1.9),m=n.hallBack&&!n.riverEnabled&&n.waterwayEntry==="Match",b=Math.min(2.85,l-.1);if(m){r(Pt,-1.32,Gt-1.78,l*2,15.32,2.78,sn,!0),r(Pt,2.6,Gt-.335,l*2-.04,7.12,.14,o4),r(Pt,6.356,Gt-.93,b*2,.115,2.06,hi),r(Pt,6.216,Gt+.001,b*2+.08,.179,.16,Ni),r(Pt,6.128,Gt+.025,b*2-.04,.036,.127,s4),r(Pt,6.84,Gt-2.22,l*2,1.17,.26,T0),r(Pt,6.72,Gt-2.06,b*2-.21,.056,.07,km);let y=Math.min(c,7.26);r(Pt,y+.19,Gt-1.31,l*2,.38,2.82,Fi),r(Pt,y+.02,Gt+.04,l*2+.03,.064,.16,So),n.hallCeiling===1&&r(Pt,(c+y)/2,Gt-.64,l*2,c-y,1.31,sn);for(let g of[-1,1]){let x=Pt+g*l,M=l-b;r(x-g*M*.5,6.49,Gt-.87,M,.31,1.85,sn),r(x-g*.12,2.9,Gt-.19,.24,6.74,.38,So),r(x-g*.12,2.9,Gt+.02,.05,6.67,.056,hi),M>.48&&r(x-g*M*.5,(y+6.4)*.5,Gt-.96,M,y-6.4,1.82,sn)}}for(let y of[-1,1]){let g=Pt+y*l,x=g+y*d*.5,M=x+y*s*.5,v=e-s-d*.5,S=Gt-u*.5,_=(c+a)*.5;r(g+y*e*.5,(a-9)/2,S,e,a+9,u,sn,!0),r(M,c-.11,S,s+.04,.24,u,T0),r(g,(c-9)/2,S,d-.025,c+9,u,T0),r(x+y*(s+v*.5),_,S,v,c-a,u,T0),r(M,_,Gt-u,s+.18,c-a,.25,Ni);for(let w=0;w<n.hallPassages;w++){let A=Gt-w*h+.018,P=A-.48,E=f-.002;if(r(M,(c+f)/2,(A+P)*.5,s+.02,c-f,.48,sn),p>.01){let C=i?6:14;for(let R=0;R<C;R++){let L=Math.PI*R/C,I=Math.PI*(R+1)/C,k=M-s*.5*Math.cos(L),D=M-s*.5*Math.cos(I),N=E-p*(1-Math.sin(L)),B=E-p*(1-Math.sin(I)),F=f+.008;o([k,N,A],[D,B,A],[D,F,A],[k,F,A],sn),o([k,N,P],[k,F,P],[D,F,P],[D,B,P],T0),o([k,N,P],[D,B,P],[D,B,A],[k,N,A],So)}}let T=A-.36*h;r(M,f+.1,T,s+.064,.25,.28,Ni),r(M,f-.06,T,s*.56,.08,.152,km);for(let C of[-1,1])r(M+C*(s*.5-.038),a+.15,A-h*.5,.095,.29,h-.035,So),i||r(M+C*(s*.5-.025),a+1.09,A-h*.5,.084,.046,h-.022,hi)}}}function mf(n,t,e=!1){if(n=Jc(n),n.resortEnabled&&Lm(n,t,e),n.hallBypass||!n.hallBays)return;let{face:i,block:r}=An(t),o=Math.round(n.hallBays),c=n.hallLength,a=n.hallHeight,l=n.hallDeck,h=n.hallWidth,u=n.hallBeam,d=Math.min((c-u)*.63*n.hallArch,a-l-.82),s=Math.round(n.hallAisles),f=2.5+s*c,p=Gt+o*c,m=(Gt+p)/2,b=h+f,y=o*c,g=c*.48,M=d*(1-Math.sqrt(1-Math.min(1,g/(c-u))**2))>.21,v=9;function S(A,P,E,T,C,R){r(A,(P-v)/2,E,T,P+v,C,R,!0)}if(S(Pt,-n.depth+.014,m,b*2+.2,y+.2,sn),n.hallPassages&&c4(n,t,f,e),n.hallBack&&!n.hallPassages){if(!n.riverEnabled&&n.waterwayEntry==="Match"){S(Pt,6.36,Gt-1.22,b*2,2.37,sn),r(Pt,6.354,Gt-.23,Math.min(h*2,8),.083,.65,hi),r(Pt,6.23,Gt-.004,Math.min(h*2,8),.17,.085,Ni),r(Pt,a-.1,Gt-1.5,b*2,.23,3,Fi),r(Pt,(a+6.2)/2,Gt-2.71,b*2,a-6.17,.32,Ni);for(let A of[-1,1])r(Pt+A*(h+f/2),6.46,Gt-.93,f,.24,1.8,Fi),r(Pt+A*(h+f/2),a-.28,Gt-2.34,f,.032,.1,pf)}}else!n.hallBack&&!n.riverEnabled&&n.waterwayEntry==="Match"&&(r(Pt,6.63,Gt-.2,2*h,.23,.57,hi),r(Pt,(a+6.69)/2,Gt-.37,2*h,a-6.69,.15,Fi));r(Pt,(a-v)/2,p+.75,b*2,a+v,.2,Fi);let _=n.hallCeiling*b,w=b-_;if(n.hallSlats&&w>.12){let A=Math.min(1.31,w*.39),P=a+A;if(r(Pt,a+A*.5,Gt,w*2+.51,A,.79,sn),n.hallBack&&n.hallPassages&&!n.riverEnabled&&n.waterwayEntry==="Match"){let T=a-7.5;r(Pt,a-T*.5,Gt-.22,h*2,T,.61,sn)}for(let T of[-1,1])r(Pt+T*w,a+A*.5,m,.32,A,y+.45,sn);let E=Math.min(n.hallSlats,Math.ceil(w/.45));for(let T=1;T<E;T++){let C=Pt+w*(2*T/E-1);r(C,P-.123,m,.112,.23,y,hi),r(C,P-.268,m,.155,.061,y,Ni)}for(let T=0;T<=o;T++){let C=Gt+T*c;r(Pt,P-.26,C,w*2+.36,.56,.22,Fi),r(Pt,P-.54,C,w*2+.28,.052,.31,So)}}for(let A of[-1,1]){let P=Pt+A*(h+f/2);S(P,l,m,f,y,sn),r(Pt+A*(h+.018),l-.046,m,.097,.105,y,So),n.hallPassages&&(r(Pt+A*(h+.14),l+.003,m,.083,.017,y-.06,Ni),r(Pt+A*(h+.32),l+.004,m,.18,.016,y-.08,n.hallSigns?Im:So)),r(Pt+A*b,(a-v)/2,m,.26,a+v,y+.71,sn),r(Pt+A*(b-_/2),a+.17,m,_,.34,y+.48,Fi);for(let E=0;E<=s;E++){let T=Pt+A*(h+.24+E*c);for(let C=0;C<=o;C++){let R=Gt+C*c;if(S(T,a+.03,R,u,u,sn),r(T,l+.13,R,u+.113,.27,u+.113,So),r(T,a-.34,R,u+.21,.36,u+.18,Fi),C===o)continue;let L=R+c/2;if(r(T,a-.22,L,u,.44,c,Fi),d>0){let k=e?6:16,D=(c-u)/2,N=T-u/2,B=T+u/2,F=a-.431,O=F+.006;for(let G=0;G<k;G++){let K=Math.PI*G/k,Q=Math.PI*(G+1)/k,it=L-D*Math.cos(K),ft=L-D*Math.cos(Q),_t=F-d*(1-Math.sin(K)),St=F-d*(1-Math.sin(Q));i([N,_t,it],[N,St,ft],[N,O,ft],[N,O,it],sn),i([B,_t,it],[B,O,it],[B,O,ft],[B,St,ft],sn),i([N,_t,it],[B,_t,it],[B,St,ft],[N,St,ft],sn)}}let I=T+A*(E===s?1.07:c*.5);if(Math.abs(I-Pt)>b-_||E===0){let k=E===0?T-A*(u*.5+.065):I,D=a-(E===0?.68:.132);r(k,D,L,.36,.13,g+.12,Ni);for(let N of[-1,1]){r(k+N*.077,D-.072,L,.069,.047,g,pf);let B=L+N*g*.37;E>0?r(k,a-.034,B,.21,.11,.074,hi):M||r(k+A*.102,a-.508,B,.17,.285,.071,hi)}}}}if(!n.resortEnabled)for(let E=0;E<n.hallRails;E++){if((E%2?1:-1)!==A)continue;let T=Gt+c*(.53+Math.floor(E/2));if(T>p-.56)break;df(t,A,T,h,l,e,-n.depth+.014)}}for(let A=0;A<=o;A++){let P=Gt+A*c;if(_<b&&n.hallPassages)for(let E of[-1,1]){let T=Math.max(_,f+.1);r(Pt+E*(b-T*.5),a-.15,P,T,.3,.27,Fi)}else r(Pt,a-.15,P,b*2,.3,.27,Fi);if(A<n.hallSigns){let E=Pt+(A%2?1:-1)*(h-1.12),T=a-1.24;r(E,T,P,1.29,.53,.137,Ni),r(E,T,P,1.17,.434,.182,r4);for(let C of[-.48,.48])r(E+C,T+.61,P,.025,.83,.025,hi);if(n.hallPassages&&n.hallCeiling<1&&r(E,a-.16,P,2.92,.24,.19,Fi),!n.hallStairs&&A<o){let C=A%2?1:-1,R=Pt+C*(h+1.09),L=P+c*.5,I=Math.min(2.47,c-u-.24);for(let k of[-1,1])r(R,l+.198,L+k*I*.34,.44,.39,.087,Ni),r(R,l+.019,L+k*I*.34,.57,.055,.14,hi),r(R+C*.207,l+.58,L+k*I*.34,.067,.51,.054,hi);for(let k=0;k<3;k++)r(R+C*(k-1)*.165,l+.419,L,.153,.061,I,Dm);r(R+C*.193,l+.75,L,.076,.24,I,Dm)}}}for(let A=0;A<Math.min(o*2,n.hallStairs);A++){let P=A%2?1:-1,E=Math.floor(A/2),T=Gt+(E+.16)*c,C=Math.min(c,f-.24),R=Pt+P*(h+.24+C*.5),L=Math.min(2.24,C*.68,C-u),I=Math.min(n.hallStep,a-l-2.32),k=Math.ceil(I/.179),D=c*.72/k;for(let B=0;B<k;B++){let F=l+I*(B+1)/k,O=T+(k-B-.5)*D;r(R,(l+F)/2,O,L,F-l,D,sn,!0),r(R,F-.016,O+D*.47,L,.033,.042,Im)}let N=l+I;r(R,l+I*.5,T-.37,L,I,.74,sn,!0),r(R,(a+l)*.5,T-.752,L+.14,a-l,.34,sn),r(R,N+.97,T-.541,L*.66,1.94,.092,Ni);for(let B of[-1,1]){r(R+B*L*.149,N+.93,T-.489,L*.292,1.85,.017,a4);let F=R+B*(L*.5-.081),O=mo(t,5.125),G=[F,N+.85,T+D*.47],K=[F,l+.85+I/k,T+(k-.53)*D];Fe(O,G,K,.037,hi),Fe(O,[F,G[1],T-.58],G,.037,hi);for(let Q of k===2?[0,1]:[0,Math.floor(k*.5),k-1]){let it=T+(Q+.47)*D,ft=N-I*Q/k;Fe(O,[F,ft,it],[F,ft+.85,it],.029,hi)}}r(R,N+1.984,T-.52,L*.7,.098,.23,Ni),r(R,N+1.987,T-.391,L*.62,.06,.047,pf)}}var Yt=-.72,gn=Math.PI*2,Kt=[-1,1],ui=120,bl=121,Ui=122,Ti=123,Hr=124,Fm=125,fi=126,P0=127,Et=140,Ie=141,te=142,ve=143,hn=144,Cn=145,bn=146,di=147,Bn=148,gf=149,E0=150,Oi=151,ua=152,yl=153,Un=154,Qi=155,On=156,Nm=157,_o=158,un=159,bf=160,Bt=161,Rn=162,Bm=163,xl=164,Um=165,yf=166,Om=167,zm=168,Vm=169,Gm=170,kt=[0,0,1],oe=[0,1,0],{sin:pl,cos:ml,hypot:gl}=Math;function Y(n,t,e=1){return[n[0]+t[0]*e,n[1]+t[1]*e,n[2]+t[2]*e]}function Ue(n,t,e){return Y(n,Y(t,n,-1),e)}function dr(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Bi(n){let t=gl(...n)||1;return[n[0]/t,n[1]/t,n[2]/t]}function de(n,t,e,i){return r=>{let o=1-r,c=o*o*o,a=3*o*o*r,l=3*o*r*r,h=r*r*r;return[c*n[0]+a*t[0]+l*e[0]+h*i[0],c*n[1]+a*t[1]+l*e[1]+h*i[1],c*n[2]+a*t[2]+l*e[2]+h*i[2]]}}function Hm(n,t){let{block:e,face:i}=An(n);function r(s,f,p,m,b=8,y=1,g=!0,x=kt){let M=t?Math.ceil(m*.58):m,v=t?Math.max(4,Math.ceil(b*.6)):b,S=P=>typeof f=="number"?f:f(P),_=[],w=[],A=x;for(let P=0;P<=M;P++){let E=P/M,T=s(E),C=Math.max(0,E-.001),R=Math.min(1,E+.001),L=Y(s(R),s(C),-1),I=Bi(L),k=dr(A,I),D=Bi(gl(...k)<.01?dr(Math.abs(I[2])>.94?oe:kt,I):k);A=dr(I,D);let N=S(E),B=(S(R)-S(C))/Math.max(1e-6,gl(...L)),F=[],O=[];for(let G=0;G<v;G++){let K=gn*G/v,Q=ml(K),it=pl(K);F.push(Y(Y(T,D,Q*N),A,it*N*y)),O.push(Bi(Y(Y(Y([0,0,0],D,Q),A,it/y),I,-B)))}for(let G=0;G<v;G++){let K=(G+1)%v,Q=F[G],it=F[K],ft=_[G],_t=_[K];!Q||!it||(ft&&_t&&(n(ft,_t,it,5.125,p,w[G],w[K],O[K]),n(ft,it,Q,5.125,p,w[G],O[K],O[G])),g&&P===0&&n(T,it,Q,5.125,p),g&&P===M&&n(T,Q,it,5.125,p))}_=F,w=O}}function o(s,f,p,m,b=9){r(y=>Ue(s,f,y),p,m,1,b)}function c(s,f,p,m,b=20){o(Y(s,kt,-p/2),Y(s,kt,p/2),f,m,b)}function a(s,f,p,m){r(b=>Y(s,[ml(gn*b)*f,pl(gn*b)*f,0]),p,m,44,8,1,!1)}function l(s,f,p,m,b,y=0){let g=ml(y),x=pl(y),M=(T,C,R)=>Y(s,[T*g-C*x,T*x+C*g,R]),v=m/2,S=.16*Math.min(f,p),_=t?0:Math.min(.08,S*.31,.32*m),w=(T,C=0)=>{let R=f/2-C,L=p/2-C;return[M(-R+S,-L,T),M(R-S,-L,T),M(R,-L+S,T),M(R,L-S,T),M(R-S,L,T),M(-R+S,L,T),M(-R,L-S,T),M(-R,-L+S,T)]},A=w(-v),P=w(v-_),E=_?w(v,_):P;for(let T of[0,1,2,3,4,5,6,7]){let C=[1,2,3,4,5,6,7,0][T];i(A[T],A[C],P[C],P[T],b),_&&i(P[T],P[C],E[C],E[T],b),T&&T<7&&(n(E[0],E[T],E[C],5.125,b),n(A[0],A[C],A[T],5.125,b))}}function h(s,f,p=1,m=di){let b=Math.max(1,Math.ceil(gl(...Y(f,s,-1))/1.25));for(let y=0;y<=b;y++){let g=Ue(s,f,y/b);e(g[0],g[1]+p/2,g[2],.055,p,.055,m)}o(Y(s,oe,p),Y(f,oe,p),.036,m,6),t||o(Y(s,oe,p*.49),Y(f,oe,p*.49),.023,m,5)}function u(s,f,p,m,b,y=p){let g=Bi(dr(Y(f,s,-1),kt));function x(S,_,w,A){return Y(Y(S,g,w*_*.5),kt,A*m*.5)}let M=[x(s,p,-1,-1),x(s,p,1,-1),x(s,p,1,1),x(s,p,-1,1)],v=[x(f,y,-1,-1),x(f,y,1,-1),x(f,y,1,1),x(f,y,-1,1)];for(let S of[0,1,2,3]){let _=[1,2,3,0][S];i(M[S],v[S],v[_],M[_],b)}i(M[0],M[1],M[2],M[3],b),i(v[3],v[2],v[1],v[0],b)}function d(s,f,p){o(Y(s,oe,-4),s,f,p,16);let m=b=>Y(s,[f*.94*ml(b*gn/10),-.034,f*.94*pl(b*gn/10)]);for(let b=0;b<10;b++)n(Y(s,oe,-.034),m(b+1),m(b),4,.74)}return{tube:r,rod:o,disc:c,torus:a,beam:u,block:e,face:i,panel:l,railing:h,foot:d,preview:t}}var{sin:C0,cos:Ml}=Math;function qm({disc:n,torus:t,panel:e,beam:i,preview:r},o,c){let a=o.machineIris,l=Math.round(o.machineArmor),h=gn/Math.max(l,8);n(Y(c,kt,-.13*a),1.11*a,.19*a,Bt,56);for(let u of[1.13,.82,.57])t(Y(c,kt,.12*a),u*a,.046*a,u>.9?te:Et);t(Y(c,kt,.24*a),.486*a,.019*a,Cn);for(let u=0;u<l;u++){let d=Math.PI/2+(u-(l-1)*.5)*h,s=u%3===0?.039:0,f=(b,y,g)=>Y(c,[b*Ml(d)-y*C0(d),b*C0(d)+y*Ml(d),g+s],a),p=h*.84*a,m=u%4===1?Un:u%2?Rn:Bt;if(e(f(.995,0,.106),.47*a,p,.36*a,m,d-.105),e(f(1.069,-.012,.293),.263*a,.79*p,.058*a,Et,d),e(f(1.09,-.01,.339),.184*a,.68*p,.061*a,m,d),e(f(.765,0,.173),.3*a,.6*p,.244*a,Bt,d-.27),i(f(.94,.015,.342),f(.655,.083,.344),.064*a,.046*a,te,.047*a),n(f(.864,0,.367),.067*a,.047*a,Et,10),n(f(.864,0,.395),.039*a,.023*a,u%3?te:Cn,8),u%2===0)e(f(1.26,-.004,.068),.21*a,.45*p,.31*a,Bt,d),e(f(1.29,-.004,.237),.067*a,.32*p,.037*a,u%4?Bt:bn,d),e(f(1.07,.009,.375),.084*a,.61*p,.017*a,hn,d);else for(let b of[-1,0,1])e(f(1.093,b*h*.118,.375),.119*a,.019*a,.022*a,b?ve:Cn,d);if(!r)for(let b of Kt)n(f(.984,b*h*.31,.302),.018*a,.048*a,te,6)}}function Wm({rod:n,block:t},e,i){n(e,Y(e,oe,i),.052,Et,6),n(e,Y(e,oe,i*.57),.096,Bt,7),t(e[0],e[1]+i,e[2],.12,.22,.12,bn)}function xf({block:n,beam:t,railing:e},i,r,o,c){n(i,r,o,c,.18,1.32,Oi),n(i,r-.13,o+.63,c,.16,.13,Bt);for(let a of Kt){let l=i+a*(c/2-.53);t([l,r-.83,o-.55],[l-.37*a,r-.1,o+.37],.16,.27,Et),n(l,r-.18,o+.68,1.05,.13,.14,hn)}e([i-c/2,r+.08,o+.61],[i+c/2,r+.08,o+.61],.89,di)}function Xm(n,t){let{block:e,panel:i,beam:r,rod:o,disc:c,tube:a,preview:l}=n,h=t.machinePylons;for(let u of Kt){let d=h*(u===1?.87:1),s=Yt+u*(t.machineWidth+2.48),f=(b,y,g)=>[s+u*b,y,g];e(s,d*.5-1.8,-4.51,4.25,d+3.6,5.42,Qi,!0),e(s+u*2.1,d*.45-1.6,-6.9,2.74,d*.9+3.2,4.82,Bt,!0),i(f(.3,d*.51,-1.87),3.58,d*.95,.53,Et);let p=Math.max(1,Math.round(d/3.3)),m=d/p;for(let b=0;b<p;b++){let y=(b+.5)*m;i(f(.14,y,-1.34),3.48,m*.86,.62,b%2?Bt:Rn),i(f(.64,y,-.99),1.94,m*.59,.22,Bn);for(let g=0;g<4;g++)e(s+u*(.03+g*.36),y,-.863,.16,m*.48,.12,Et);if(i(f(-1.16,y,-1.02),.72,m*.74,.31,b%2?Un:Bt),i(f(-1.16,y+.21*m,-.84),.34,.13*m,.09,b%2?bn:Cn),!l)for(let g of Kt)c(f(1.49,y+g*m*.33,-.995),.076,.09,Et,6)}for(let b of Kt){let y=f(b*2.39,-.56,-.89),g=f(b*1.41,d*.49,-1.11);r(y,g,.98,1.22,Bt,.66),r(Y(y,kt,.68),Y(g,kt,.68),.58,.27,Un,.41),r(Y(y,kt,.86),Y(g,kt,.86),.29,.17,Et,.17);let x=s+u*(2.32+.32*b);o([x,-1,-.78],[x,d*.81,-.78],.121,On,8);for(let M=0;M<p;M++){let v=(M+.21)*m*.83;o([x,v,-.78],[x,v+.123,-.78],.169,Bt,8)}}i(f(0,d-.3,-3.49),4.81,1.17,4.43,Bt),i(f(0,d-.13,-1.09),3.76,.61,.44,_o),e(s,d+.23,-.86,4.88,.11,.49,te),d>5&&xf(n,s,d*.43,-.23,4.74),d>10&&xf(n,s,d-.73,-.46,4.94);for(let b=0;b<3;b++){Wm(n,f(1.51-b*1.15,d,-2.93),1.41+(b===0?2.19:.41*b));let y=f(1.01+b*.29,d*.83,-.72);a(de(y,Y(y,[0,-2.3,.17]),f(5.23,d*.37,.11*b),f(7.9,d*.76,-6)),.045+.016*b,ve,13,6)}e(s+u*6.54,d*.54-1.8,-9.62,4.23,d*1.08+3.6,5.61,Bt);for(let b=0;b<4;b++){let y=-10.2-b*.46,g=4.8+1.05*b,x=d*(1.02+.26*C0(.73+3*b+u));e(s+u*g,x*.5-1.6,y,1.76,x+3.2,4.7,Qi),e(s+u*g,x-.51,y+2.37,1.42,.29,.14,_o),b%2&&Wm(n,f(g,x,y),1.93)}if(t.machineIris>0){let b=t.machineIris;for(let y of Kt){let g=[Yt+u*.86*b,6.5+(.63+.28*y)*b,-3.4+.2*b],x=f(-1.87,d*(.56+y*.21),-2.28);o(g,x,.218,Et),o(Y(g,kt,.36),Y(x,kt,.36),.081,te)}}}}function l4({disc:n,torus:t,rod:e,tube:i,block:r},o,c,a){let l=(h,u,d)=>Y(o,[c*h,u,d],a);i(de(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*a,On,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*a,On,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*a,Bt,10);r(...l(0,0,.19),.55*a,.43*a,.51*a,Et),n(l(0,0,.47),.25*a,.24*a,te,12),n(l(0,0,.64),.083*a,.37*a,Bt,8),t(l(0,0,.83),.41*a,.053*a,E0);for(let h=0;h<5;h++){let u=gn*h/5;e(l(0,0,.83),l(.4*C0(u),.4*Ml(u),.83),.032*a,E0,6)}}function jm(n,t){let{block:e,rod:i,beam:r,tube:o,panel:c,disc:a,railing:l}=n,h=Math.round(t.machineLab),u=Math.max(5.6,t.machineWidth+1.39),d=6.43+h*3.36;e(Yt,d/2-1.72,-6.86,2*u+3.8,d+3.44,1.55,Qi,!0);for(let s=0;s<h;s++){let f=6.41+3.36*s,p=Yt+(s%2?1.89:-1.89);e(Yt,f+2.86,-5.17,2*u+1,.48,1.88,Bt),e(p,f+1.69,-5.69,6.8,1.99,.81,Et);for(let m=0;m<9;m++){let b=p+(m-4)*.73;e(b,f+1.89,-5.21,.64,1.17,.15,m===2+s?ve:_o),e(b,f+1.12,-5.24,.64,.33,.14,Bn)}xf(n,Yt,f+.12,-4.42,u*2+.4);for(let m of Kt){let b=Yt+m*(u-.17);e(b,f+2.47,1.44,.56,1.51,14.76,Bt);for(let y of[-3,1.21,5.42])r([b,f+.89,y],[b-1.47*m,f+2.66,y],.23,.23,Bt),e(b-m*1.27,f+2.16,y,1.59,.21,.38,ve),e(b-m*1.27,f+2.01,y,1.43,.087,.19,Nm)}}for(let s of Kt){let f=Yt+s*u,p=(y,g,x)=>[f+y*s,g,x];e(f+s*1.08,d*.5-1.75,1.24,1.81,d+3.5,15.29,Qi,!0);for(let y=0;y<4;y++){let g=-3.86+y*3.88;e(f,d*.5,g,.68,d,1.1,Bt),e(f-s*.2,1.12,g,.44,2.26,1.29,un),s===1&&e(Yt,d-.08,g,u*2,.52,.46,Et),l4(n,p(-.59,3.29-y*.17,g+.9),s,1.24-y*.063);for(let x=0;x<3;x++){let M=5.54+.42*x,v=p(-.42,M,g),S=p(-.42,M,g+3.88);i(v,S,x===2?.132:.183,x===1?un:Bt,9),i(v,Y(v,kt,.15),.221,te)}}e(f-.49*s,1.74,1.27,1.39,.18,14.45,Oi),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,On);let m=Yt+s*2.42,b=[m,5.27,-2.72];o(de([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,Bt,16,12);for(let y=0;y<3;y++){let g=m+s*(1.21+y*.56),x=6.63+y*.21;o(de([g,3.47,-3.01],[g,7.62,-3.01],[g,x,-3.14],[g,x,-6.54]),.13,y===1?On:Et,11,8)}c(Y(b,oe,.18),1.02,.71,.2,Et),e(Yt+s*2.64,5.59,-2.62,.43,.098,.11,bn),a(Y(b,kt,.13),.107,.08,te,8),e(Yt+s*1.66,3.16,-2.982,.14,6.17,.15,hn),e(f-s*.33,6.78,1.72,.56,.49,13.04,Et)}}function Ym({rod:n,tube:t,block:e,preview:i},r){let o=Math.round(r.machineCables),c=Math.max(4.75,r.machineWidth+.93),a=Math.max(7.92,r.machinePylons*.91,6.23+Math.round(r.machineLab)*2.84);for(let l=0;l<o;l++){let h=-2.85+l*1.48,u=a+.61*C0(l*4.77),d=.83+1.69*(.5+.5*Ml(l*13.79));for(let s of Kt){let f=Yt+s*c;n([f,-2,h],[f,u+.29,h],.157,Bt,8),e(f,u,h,.73,.51,.46,Et),e(f,u+.28,h,.43,.11,.28,bn),l&&n([f,u-.23,h],[f,u-1.1,h-1.48],.093,Bt,7)}for(let s=0;s<(i?2:4);s++){let f=[Yt-c,u,h+.087*s],p=[Yt+c,u-.13,h+.087*s],m=d*(1+s*.16),b=de(f,Y(f,[.29*c,-m,.57]),Y(p,[-.44*c,-m+.22*s,.57]),p);if(t(b,s===0?.094:.049,s===3?On:ve,20,6),s===0)for(let y of[.14,.89])n(b(y-.008),b(y+.008),.138,te,7)}}}function h4({block:n,beam:t,foot:e,railing:i,rod:r,torus:o,panel:c},a,l,h){let u=1.18*h;for(let d of Kt){let s=a+d*.77*u;e([s,.23,l],.24*h,Et),n(s,.33,l,.21*h,.16,1.43*h,On),n(s,.5,l+.52*h,.26*h,.09,.17*h,Bt),r([s-.17*h,.59,l+.52*h],[s+.17*h,.59,l+.52*h],.05,te,7),n(a+d*.59*u,.24,l+.71*h,.53*u,.19,.06,hn);let f=[s,.19,l+.81*h];o(f,.16*h,.067*h,ve),r([s,.38,l+.68*h],Y(f,oe,.14*h),.034,Et)}n(a,.36,l,2*u,.24,1.41*h,Oi),n(a,.17,l,1.81*u,.15,1.32*h,Et),n(a-u-1.23,.36,l,2.46,.24,1.41*h,Oi),t([a-.69*u,.01,l],[a-u-1.4,.24,l],.13,.47,Bt),i([a-u-2.43,.46,l+.63*h],[a-u-.08,.46,l+.63*h],.89,Bt),i([a-u-2.43,.46,l-.63*h],[a-.35*u,.46,l-.63*h],.89,un),c([a-u-1.25,.86,l+.66*h],.74,.42,.07,Et),n(a-u-1.25,.96,l+.71*h,.48,.06,.08,Cn)}function Zm(n,t){let{block:e,beam:i,disc:r,rod:o,tube:c,panel:a,torus:l,preview:h}=n,{x:u,z:d,reach:s,elbow:f}=Hd(t);h4(n,u,d,Math.max(.63,s));let p=(S,_,w)=>[u+s*S,.48+s*_,d+s*w],m=(S,_,w,A)=>{r(S,_*s,w*s,Et,14),r(Y(S,kt,(w/2+.012)*s),_*.79*s,.045*s,A,12),r(Y(S,kt,(w/2+.053)*s),_*.36*s,.059*s,te,6)};for(let S of Kt){let _=p(.36*S-.047,.23,.17*S),w=p(.36*S+.121,.807,.23*S),A=p(.186*S,1.37,.043*S),P=Y(_,[.067,-.139,.05],s);e(...P,.47*s,.18*s,.54*s,ve),a(Y(P,oe,.088*s),.47*s,.17*s,.54*s,Bt),a(Y(P,[.16,.046,.13],s),.22*s,.146*s,.36*s,hn);for(let T of Kt)o(Y(_,kt,.114*s*T),Y(w,kt,.114*s*T),.049*s,te,7),o(Y(_,kt,.114*s*T),Y(Ue(_,w,.63),kt,.114*s*T),.078*s,Et,7);i(Y(_,kt,.161*s),Y(w,kt,.161*s),.133*s,.11*s,Rn,.24*s),i(A,w,.282*s,.269*s,Et,.185*s),i(Y(A,kt,.141*s),Y(Ue(A,w,.68),kt,.141*s),.264*s,.11*s,S>0?Rn:Ie,.192*s),i(Y(Ue(A,w,.27),kt,.21*s),Y(Ue(A,w,.43),kt,.21*s),.241*s,.022*s,un),m(_,.117,.38,Ie),m(w,.162,.37,S>0?Ie:Rn),m(A,.141,.33,Bt);let E=de(A,Y(A,[-.42,.03,-.09],s),Y(w,[-.29,-.1,-.12],s),w);c(E,.036*s,ve,8,6)}a(p(0,1.391,0),.571*s,.293*s,.44*s,Bt),a(p(.023,1.42,.229),.431*s,.17*s,.043*s,hn),o(p(0,1.48,0),p(.06,2.06,0),.156*s,te);for(let S of Kt){let _=p(.168*S,1.5,0),w=p(.27*S+.072,2.07,.044);o(_,w,.079*s,Et),o(Ue(_,w,.21),Ue(_,w,.79),.093*s,On),c(de(p(.19*S,1.57,-.075),p(.44*S,1.73,-.24),p(.52*S,1.87,-.24),w),.042*s,ve,8)}a(p(-.159,2.12,-.288),.87*s,.92*s,.38*s,Bt),a(p(-.508,2.12,-.271),.27*s,.76*s,.41*s,un),o(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*s,Et,6),o(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*s,bn,6),c(de(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*s,ve,13),a(p(.028,2.18,0),.81*s,.657*s,.57*s,Bt,-.092),a(p(.072,2.22,.258),.702*s,.463*s,.19*s,Rn,-.092),a(p(.014,2.26,.369),.436*s,.174*s,.079*s,Bn,-.092),a(p(.232,2.094,.387),.272*s,.093*s,.048*s,un,-.092);for(let S=0;S<3;S++)e(...p(-.213+S*.074,2.11,.39),.043*s,.09*s,.026*s,S===2?bn:bf);o(p(.116,2.38,0),p(.174,2.87,.086),.141*s,ve),o(p(.139,2.512,0),p(.175,2.64,.064),.187*s,te),a(p(.185,2.831,.078),.706*s,.491*s,.532*s,Ie,-.09),a(p(.216,2.841,.319),.626*s,.341*s,.166*s,Et,-.09),a(p(.2,3.073,.113),.763*s,.132*s,.592*s,Rn,-.09);for(let[S,_,w,A]of[[.21,2.86,.132,Cn],[-.004,2.862,.061,bf],[.42,2.837,.062,bn]])r(p(S,_,.403),w*s,.067*s,yl,14),r(p(S,_,.443),w*.75*s,.027*s,A,14),h||l(p(S,_,.436),w*.85*s,w*.088*s,te);for(let S of Kt)o(p(.21+S*.32,2.61,.431),p(.21+S*.32,2.98,.427),.021*s,Et,6);o(p(-.11,2.61,.431),p(.53,2.61,.431),.028*s,te,6);let b=p(-.468,2.31,-.026),y=p(-.84,1.746,.059),g=p(-.692,1.254,.084);i(b,y,.241*s,.22*s,Et),i(y,g,.199*s,.26*s,Ie,.16*s),o(Y(y,kt,.14*s),Y(g,kt,.14*s),.043*s,te),a(Y(b,kt,.087*s),.412*s,.37*s,.33*s,Ie,-.36),m(b,.152,.57,Rn),m(y,.13,.32,Bt),m(g,.124,.29,Rn),l(p(-.72,.911,.077),.236*s,.062*s,On);for(let S of Kt)i(g,p(-.69+S*.087,1.104,.087),.071*s,.155*s,Et),i(p(-.69+S*.087,1.104,.087),p(-.7+S*.04,1.053,.087),.071*s,.155*s,Bt);let x=p(.524,2.35,.152),M=p(1.353,1.78,.29),v=p(1.53,1.61,.29);i(x,f,.212*s,.274*s,Et),o(Y(x,kt,.133*s),Y(f,kt,.133*s),.054*s,On),a(x,.403*s,.317*s,.376*s,Un,-.12),m(x,.146,.42,Ie),i(f,M,.241*s,.234*s,xl,.154*s),i(Y(f,kt,.111*s),Y(Ue(f,M,.74),kt,.111*s),.217*s,.135*s,Um,.169*s),i(Y(Ue(f,M,.31),kt,.194*s),Y(Ue(f,M,.57),kt,.194*s),.152*s,.041*s,Om),c(de(f,Y(f,[.09,.31,0],s),Y(M,[-.12,.31,0],s),M),.031*s,Vm,8,6),m(f,.157,.432,Rn),r(M,.139*s,.26*s,xl,12),r(Y(M,kt,.144*s),.075*s,.059*s,zm,9),o(M,v,.082*s,yf,8);for(let S of Kt){let _=Y(v,[S*.176,-.171,0],s);i(v,_,.108*s,.143*s,xl,.091*s),i(_,Y(v,[S*.074,-.332,0],s),.082*s,.123*s,yf,.031*s)}}function Mf(n,t,e){let{block:i,foot:r,beam:o,panel:c,rod:a,tube:l,preview:h}=n,{y:u,z:d}=Wd(t),s=Yt+e*za(t),f=(m,b,y)=>[s+m*e,u+b,d+y];r(f(.15,-.23,-.19),.439,Bt);for(let m=0;m<3;m++){let b=-.31-m*.27;a(f(.15,b-.059,-.19),f(.15,b+.059,-.19),.464,m===1?Ie:Et,14)}for(let m of Kt)o(f(.15+m*.31,-.69,-.19),f(.15+m*.64,-.27,-.19),.084,.35,te);i(...f(.21,-.221,-.17),1.62,.197,.98,Et),i(...f(.21,-.217,.34),1.46,.132,.034,hn),c(f(.21,-.091,-.21),1.38,.123,.81,Un),i(...f(.29,-.023,.013),.56,.048,.063,bn);for(let m of Kt){let b=f(.24+m*.54,.003,-.19);a(Y(b,oe,-.17),Y(b,oe,.087),.057,Bt,7),i(...b,.26,.111,.16,On)}if(t.machineArms<.5)o(f(.71,-.19,-.27),f(.71,.93,-.27),.141,.21,Bt),o(f(.71,.91,-.27),f(0,.91,-.27),.139,.19,Bt);else{let m=f(t.machineWidth-za(t),1.52-u,.12);l(de(m,Y(m,[-e*.83,-.41,0]),f(.47,-.69,-.16),f(.38,-.16,-.14)),.058,ve,13,7)}c(f(.034,.796,-.14),.288,.386,.387,Bt),l(de(f(.031,.86,-.2),f(.63,.95,-.2),f(.54,.43,-.07),f(.01,.46,-.04)),.047,ve,9,6),a(f(.061,.683,-.114),f(.026,.27,-.045),.119,On),a(f(.027,.31,-.052),f(0,.078,0),.076,te),a(f(0,.089,0),f(0,-.009,0),.078,Bm,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let b=.033+.019*Math.sin(gn*.29*m);a(f(0,-b,0),f(0,.003,0),.014+.005*Math.sin(m*2.7),Gm+m/256,5)}}function Jm(n,t){let{block:e,beam:i,rod:r,disc:o,torus:c,face:a,railing:l,panel:h,tube:u,preview:d}=n,s=t.machineHull,f=s+.07,p=Yt+t.machineWidth+4.11,m=t.machineZ+6.37,b=T=>[p+3.12*(1-T),0,m-15.86*(1-T)],y=(T,C,R)=>Y(b(T),[.981*R,C,.193*R]),g=T=>3.07*Math.sqrt(Math.max(0,1-T**5))+.021,x=(T,C,R,L=0)=>{let I=Math.max(.014,g(C)-L)*(.78+.22*R);return y(C,s*R,T*I)},M=16,v=6,S=t.machineBreach;for(let T of[.16,.32,.48,.64,.8,.91])n.foot(y(T,Math.min(.16,.34*s),0),.76*g(T),Et);for(let T=0;T<M;T++){let C=T/M,R=(T+1)/M;a(x(-1,C,1),x(-1,R,1),x(1,R,1),x(1,C,1),Oi);for(let L of Kt){let I=(G,K,Q=0)=>x(L,G,K,Q),k=I(C,1),D=I(R,1),N=I(C,0),B=I(R,0),F=(G,K,Q,it,ft)=>{L<0?a(G,K,Q,it,ft):a(it,Q,K,G,ft)};F(Y(N,oe,-3),Y(B,oe,-3),B,N,un),F(I(C,0,.54),I(R,0,.54),I(R,1,.54),I(C,1,.54),Et),T>0&&T<M-1&&(r(I(C,.04,.15),I(C,1,.15),.107,un,7),r(I(C,.17,.13),I(R,.17,.13),.076,On,6));let O=.729+.027*Math.sin(T);for(let G=0;G<v;G++){let K=G/v,Q=(G+1)/v,it=Math.hypot(((C+R)*.5-O)*3.3,((K+Q)*.5-.57)*1.37),ft=L<0?S*(.71+.15*Math.sin(T*2.61+G*7.43))-it:-1;if(ft>.071)continue;let _t=ft>0?-.43:0,St=G===0?un:G===v-1?Rn:T%7===4&&G===1?Un:Bt;F(I(C,K),I(R,K,_t),I(R,Q),I(C,Q),St)}if(r(k,D,.103,Et,7),L>0||C<.46||C>.79||S<.43?l(k,D,.81,Bt):r(k,Y(k,[-S*.66,.64,S*.31]),.042,un,6),T===M-1){r(D,B,.094,un,8);for(let G=1;G<11;G++){let K=G*.061;r(I(.979,K,-.032),I(G%2?.994:.987,K,-.065),.036,Rn,6)}}}}let _=x(-1,.947,.76,-.11);o(_,.416,.25,un,16),o(Y(_,kt,.13),.31,.061,ve,16),c(Y(_,kt,.17),.35,.054,Bt);let w=de(Y(_,kt,.21),Y(_,[.24,-1.17,.54]),y(1.02,.17,-1.33),y(1.06,-.78,-1.22));if(u(w,.068,Et,19,7),!d)for(let T=0;T<18;T+=2)r(w(T/18),w((T+1)/18),.09,On,6);let A=y(.27,f,0),P=(T,C,R)=>Y(A,[T,C,R]);e(...P(0,1.01,0),4.13,2.02,3.97,Rn),e(...P(0,2.11,0),4.37,.19,4.21,Bt),h(P(-.17,2.98,.32),4.61,1.61,3.47,Rn);for(let T=0;T<6;T++)e(...P(-2+T*.72,3.08,2.082),.605,.81,.143,_o),e(...P(-2+T*.72,1.06,2.007),.603,.73,.12,Bn);e(...P(-.19,3.24,2.17),4.33,.06,.061,Bt);for(let T of Kt){let C=y(.84,f,T*1.09);r(C,Y(C,oe,.57),.084,Bt,8),r(Y(C,[0,.56,-.2]),Y(C,[0,.56,.2]),.071,te,7)}for(let T=0;T<4;T++)e(...P(-2.481,3.08,-.86+T*.79),.18,.81,.63,_o);e(...P(-.12,3.86,.31),4.99,.21,3.81,Bt),l(P(-2.29,4,2),P(2.13,4,2),.83);for(let T of Kt){let C=y(.56,f,1.79*T);r(C,Y(C,oe,1.03),.284,un,10),r(Y(C,oe,.94),Y(C,oe,1.16),.328,Bt,10),e(...y(.76,f+.26,T*.81),.33,.52,.46,Et);let R=P(1.21*T,4.17,0),L=P(.21,7.87,.53);r(R,L,.032,ve,6)}r(P(.21,3.81,.53),P(.21,8.41,.53),.093,Bt),e(...P(.21,7.14,.53),2.43,.106,.16,un),e(...P(.21,8.52,.53),.18,.25,.18,bn);let E=y(.68,f,0);r(E,Y(E,oe,3.67),.117,Et),r(Y(E,oe,3.49),Y(E,oe,3.76),.156,Cn);for(let T of Kt){let C=y(.41,f+3.91,T*1.67);u(de(C,Y(C,oe,-1.62),Y(E,oe,1.49),Y(E,oe,3.41)),.033,ve,10,6)}i(y(.59,f,1.47),y(.64,f+2.93,.84),.31,.41,Un),i(y(.64,f+2.93,.84),y(.81,f+1.36,1.63),.264,.43,un)}function u4(n,t,e,i){let{block:r,beam:o,rod:c,panel:a,railing:l,tube:h,disc:u}=n,d=(g,x,M=0)=>Y(t,[g*e,x,M]);r(...d(0,-1.86),7.31,5.39,5.47,Qi);for(let g of Kt){let x=d(g*2.8,.73),M=d(g*1.41,i*.59);o(x,M,1.48,1.86,Bt,.91),o(Y(x,kt,1.06),Y(M,kt,1.06),.33,.31,un),c(d(g*2.91,.73,-1.81),M,.31,Bt,7)}let s=i*.59;r(...d(0,s),5.73,.77,4.21,Bt),r(...d(0,s-.28,2.17),5.61,.36,.19,hn),l(d(-2.76,s+.36,2.01),d(2.76,s+.36,2.01),.93,Bt),c(d(0,s+.24),d(0,s+1.43),1.69,Et,12),a(d(-1.09,s+2.43),4.51,2.46,3.62,Un),r(...d(-3.26,s+1.76),2.22,1.68,3.95,Qi),r(...d(1.31,s+1.59,1.63),1.68,2.23,2.05,Rn),r(...d(1.31,s+1.79,2.69),1.44,1.43,.12,_o);let f=d(.63,s+2.83,1.46),p=d(8.81,i+3.27,1.46),m=d(-1.01,i+.43);for(let g of Kt)o(d(-.93+g*1.81,s+2.81),m,.32,.37,Bt);for(let g of[-.65,.65])c(Y(m,[0,0,g]),Y(p,[0,0,g]),.058,ve,6);c(m,d(-3.36,s+1.46),.084,ve,6);let b=(g,x)=>Y(Ue(f,p,g),[e*x*(.86-.34*g),0,0]);for(let g of Kt)o(b(0,g),b(1,g),.23,.49,un,.17);for(let g=0;g<11;g++){let x=g%2?1:-1;o(b(g/11,x),b((g+1)/11,-x),.107,.18,Bt)}u(f,.91,1.11,Bt,12),u(p,.48,.74,Et,10),r(...Y(m,oe,.19),.26,.47,.27,bn);let y=Y(p,oe,-i*.42);for(let g of Kt)c(Y(p,[g*.22,0,0]),Y(y,[g*.22,0,0]),.043,ve,6);a(y,.77,.86,.59,hn),h(de(Y(y,oe,-.35),Y(y,oe,-1.62),Y(y,[.82,-1.38,0]),Y(y,[.52,-.79,0])),.091,Et,8,7)}function Km(n,t){let e=Math.round(t.machineCranes);for(let i=0;i<e;i++){let r=i%2?1:-1,o=Math.floor(i/2),c=Yt+r*(t.machineWidth+5.63+o*7.71),a=-14.42-o*4.42-i%2*6.37,l=11.93+1.91*Math.cos(7.21*i);u4(n,[c,0,a],-r,l),n.block(c,-1.66,a-1.21,12.63,4.75,6.71,Qi)}}var{sin:Pe,cos:as,hypot:f4}=Math;function d4({tube:n,foot:t,disc:e,preview:i},r){let o=r.machineWidth,c=r.machineHeight,a=Math.round(r.machineRibs),l=r.machineRibStep,h=Math.round(r.machineJoints);for(let u=0;u<a;u++){let d=r.machineZ+u*l;for(let f of Kt){let p=y=>{let g=Pe(y*Math.PI),x=o*(1-y*y*y-.165*g+.18*g*g*g);return[Yt+f*x,c*y+.41*g,d-.69*g-.28*Pe(y*gn)]},m=p(0);t(Y(m,oe,.29),.69,Ui),n(p,y=>.26+.29*(1-y)**6+.13*y**4,bl,30,12,1.12);for(let y=0;y<h;y++){let g=(y+.5)/h,x=p(g),M=Pe(Math.PI*g),v=.36+.33*(1-g)**7+.21*g**6,S=w=>p(g+(w-.5)*.87/h);n(S,w=>v*(.94+.15*Pe(w*Math.PI)-.17*w),ui,4,10,1.08);let _=Y(x,kt,v*.97);if(r.machineNerves>=.5&&(y+u)%3)for(let w of Kt){let A=de(Y(S(.09),kt,.69*v),Y(_,[.79*w,.38,.29],v),Y(_,[.44*w,.67,.72],v),Y(S(1),[.17*w,.04,1.21],v));n(A,P=>v*(.041+.234*Pe(Math.PI*P)),w<0?fi:Ti,6,6,.71)}else e(_,v*.39,v*.42,Ui,10),(!i||y%2===0)&&e(Y(_,kt,v*.231),v*.19,v*.075,y%4===0?Hr:Ti,8);if(r.machineSweep>0){let w=r.machineNerves>=.5?1+.21*Pe(g*gn+u*1.19):1,A=(.52+.77*M)*r.machineSweep*w,P=de(x,Y(x,[f*.74,.17,.31],A),Y(x,[f*.97,.71,.38],A),Y(x,[f*.83,1.17,.14],A));n(P,E=>.011+v*.57*(1-E)**1.35,Ti,5,6,.72)}}for(let y of Kt)n(x=>Y(p(x),[y*.26*f,.04*x,.37+.24*(1-x)**4+.15*x**7]),.066,y>0?fi:Ti,25,6);for(let y=0;y<Math.round(r.machineNerves);y++){let g=.22+.138*y,x=v=>Y(p(v),[-f*(.439+.043*y-.17*(1-v)**14),-.11*v,.22+.073*y+.063*Pe(14*v+y)]);n(v=>x(g*v),.021+y*.003,P0,16,6);let M=x(g);if(e(M,.104,.11,Ui,9),e(Y(M,kt,.061),.061,.043,Hr,8),u+1<a){let v=Y(M,kt,l),S=de(M,Y(M,[-f*.28,-.41,.34*l]),Y(v,[-f*.17,-.84,-.33*l]),v);n(S,.038,y%2?P0:fi,13,6)}}if(r.machineNerves>=.5){for(let g=0;g<4;g++){let x=.625+g*.072,M=p(x),v=de(M,Y(M,[-.37*f,.74,.49]),[Yt+f*(.41+g*.16),c-.16,d-.61+g*.17],[Yt+f*(.37+.15*g),c-.91-.13*g,d+.41]);n(v,S=>.024+.152*(1-S)+.049*Pe(S*Math.PI),g%2?fi:Ti,12,8,.87),!i&&g===1&&n(S=>Y(v(S),kt,.12*(1-S)+.034),.024,P0,12,6)}let y=p(.05);n(de(y,Y(y,[f*.19,.47,.81]),Y(y,[-f*.71,.97,.72]),Y(y,[-f*.72,1.41,.19])),g=>.019+.174*(1-g),Ti,9,8)}let b=Y(m,[-.46*f,1.16,.42]);if(e(b,.144,.19,fi,14),e(Y(b,kt,.097),.102,.023,Hr,12),u+1<a)for(let y=0;y<4;y++){let g=.52+.13*y,x=p(g),M=Y(x,[0,0,l]),v=de(x,Y(x,[-.52*f,-.53,.93]),Y(M,[-.45*f,-.96,-1.1]),M);n(v,S=>.074+.13*(1-Pe(Math.PI*S)),y%2?ui:fi,9)}}let s=[Yt,c-.23,d];if(r.machineNerves>=.5)for(let f of Kt){let p=de(Y(s,[f*.23,.05,.22]),Y(s,[f*1.46,.25,.34]),Y(s,[f*1.13,-.71,1.21]),Y(s,[f*.22,-1.03,.87]));n(p,m=>.03+.19*(1-m)+.071*Pe(m*Math.PI),Ti,11,8,.76),n(m=>Y(p(m),kt,.161-.12*m),.038,P0,11,6)}n(f=>Y(s,[0,-.67*as(f*Math.PI),.74*Pe(f*Math.PI)]),f=>.02+.65*Pe(f*Math.PI),Ui,15,16,.74,!0,[1,0,0]);for(let f=0;f<6;f++){let p=Y(s,[0,.09-f*.119,1.09-.029*f*f]);e(p,.31-f*.033,.12,f===5?Hr:fi,12)}}a>1&&n(u=>[Yt,c+.07,r.machineZ+l*(a-1)*u],.35,ui,1,14,1,!0,oe)}function p4({tube:n,foot:t,disc:e,torus:i,rod:r,beam:o,preview:c},a,l){let h=l%2?1:-1,u=Math.floor(l/2),d=a.machineZ+3.08*u,s=a.machineScale*(1-.13*u),f=[Yt+a.machineWidth*h,0,d],p=(y,g,x)=>Y(f,[h*y,g,x],s);t(Y(f,oe,.37),.74*s,Ui);let m=de(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));n(m,y=>s*(.46-.2*Pe(Math.PI*y)+.19*y**4),Ui,22,18,1,!1,[1,0,0]);for(let y=0;y<12;y++){let g=(y+.5)/12;n(x=>m(g+(x-.5)*.047),x=>s*(.52-.19*Pe(Math.PI*g)+.19*g**4+.031*Pe(x*Math.PI)),y%3===2?fi:ui,2,12,1,!1,[1,0,0])}let b=p(-.61,3.29,.64);if(e(b,.49*s,.09*s,bl),e(Y(b,kt,.051*s),.23*s,.047*s,Hr),e(Y(b,kt,.085*s),.17*s,.048*s,Ui),i(p(-.61,3.29,.81),.66*s,.069*s,Ti),a.machineLab>=.5){let y=p(-.61,3.29,.79),g=(v,S,_)=>Y(y,[as(v)*S,Pe(v)*S,_],s);i(y,.731*s,.071*s,Bt);for(let v=0;v<10;v++){let S=gn*v/10;e(g(S,.731,.062),.045*s,.057*s,v%5?te:hn,6),v%5||o(g(S,.7,.052),g(S,.92,.045),.19*s,.14*s,Un,.137*s)}let x=p(.71,2.96,-.24),M=p(.89,4.47,-.32);r(x,M,.127*s,Bt),r(M,Y(M,oe,.15),.143*s,bn),n(de(p(-.61,3.35,-.48),p(.43,3.61,-.72),x,M),.071*s,ve,11,7);for(let v of Kt){let S=p(.06,1.4+v*.31,.18);r(Y(S,oe,-.069),Y(S,oe,.069),.47*s,Bt,12),r(S,Y(S,[1.78*h,0,0]),.084*s,te)}}for(let y=0;y<8;y++){let g=y/7,x=de(p(.05+.51*g,.09,.19),p(1.5+g,.75,-.47*g),p(1.53+g,4.4+g,-.83),p(.32+.84*g,5.58+.25*Pe(gn*g)-2.11*g,-.86));if(n(x,v=>s*(.035+.139*Pe(v*Math.PI)),y%2?ui:Ui,12,7),y%2||c&&y%4)continue;let M=de(p(-.15,.09,.12),p(-1.5-.6*g,.81,-1.1*g),p(.15-.55*g,1.39,.74),p(-.52+.23*g,3.07,.28));n(M,(.061+.017*g)*s,y%2?fi:Ti,12,7)}for(let y of Kt){let g=de(p(-.61,3.82,-.68),p(-.61+y*1.54,4.17,.77),p(-.61+y*.85,2.83,1.16),p(-.61+y*.32,1.92,1.31));n(g,x=>s*(.008+.211*(1-x)),ui,13,8)}}function m4(n,t){let{disc:e,torus:i,tube:r,foot:o,preview:c}=n,a=t.machineIris,{y:l,z:h}=Gd(t),u=[Yt,l,h],d=(f,p,m)=>Y(u,[f*as(p),f*Pe(p),m],a);e(u,.93*a,.17*a,Ui,56);for(let[f,p,m,b]of[[.98,0,.073,ui],[.84,.09,.034,Ti],[.47,.153,.025,Hr],[.37,.22,.074,ui],[.262,.244,.025,fi]])i(Y(u,kt,p*a),f*a,m*a,b);let s=36;for(let f=0;f<s;f++){let p=f*gn/s;r(y=>d(.39+.58*y,p-.29+.52*y**.78,.119+.084*Pe(y*Math.PI)),y=>a*(.022+.055*Pe(y*Math.PI)),f%4?ui:Ti,7,8,.75);let b=de(d(.83,p,.08),d(1.09,p+.08,.13),d(1.25,p+.22,-.02),d(1.29+.17*as(4*p),p+.37,-.03));t.machineArmor<.5&&r(b,y=>a*(.004+.073*(1-y)),f%2?fi:ui,6,7,.74),(!c||f%2===0)&&e(d(.72,p+.06,.241),.022*a,.043*a,f%3?Ui:Hr,7)}t.machineArmor>=.5&&qm(n,t,u),e(Y(u,kt,.189*a),.28*a,.12*a,Hr,40),r(f=>Y(u,kt,a*(.246+.138*f)),f=>a*(.005+.197*Math.sqrt(1-f*f)),Fm,10,28,1,!0,oe);for(let f of Kt){let p=[Yt+f*(.72+a),.32,h+.61];o(p,.52,ui);for(let m=0;m<6;m++){let b=Y(p,[f*(m-2.5)*.16,0,.11*Pe(m)]),y=de(b,Y(b,[f*2,.34*l,-.13*m]),Y(b,[-f*1.26,.51*l,.27*m]),Y(u,[f*(.83+.017*m)*a,-.14*a,-.11*m]));r(y,.086+m*.013,m%2?fi:ui,17,7)}if(t.machineArmor>=.5){let m=Y(u,[f*.84,-.37,.098],a),b=Y(p,[f*.4,2.62,.96]);n.beam(p,b,.93,.81,Bt,.69),n.beam(b,m,.74,.76,Un,.57),n.rod(Y(m,kt,.47),Y(b,kt,.47),.123,te),fa(n,m,.51,.97),fa(n,b,.61,1.07)}}}function g4({block:n,tube:t,rod:e,panel:i},r){if(!Cr(r)||r.riverEnabled)return;let o=r.machineBays+r.machineArms+r.machineHoist+r.machineCrew+r.machineLab+r.machinePylons+r.machineHull+r.machineRobot+r.machineWeld+r.machineCranes>0,c=Math.max(5.23,r.machineWidth+1.2);n(Yt,1.17,-4.71,2*c,10.31,2.66,o?Et:bl,!0),n(Yt,6.34,-3.42,2*c,.135,.32,o?te:Ti);for(let a of Kt){if(o){n(Yt+a*(c+.17),2.83,-4.25,.87,7.15,2.86,Qi,!0);for(let l=0;l<3;l++){let h=Yt+a*(1.43+(c-1.44)*(l+.5)/3);i([h,5.66,-3.02],(c-1.51)*.311,.94,.28,l===1?Un:Bt),i([h,1.07,-3.02],(c-1.51)*.311,1.82,.25,Bt)}}for(let l=0;l<11;l++){let h=Yt+a*((l+1)*c/11-.21);if(o)n(h,2.69,-3.26,c*.079,7.14,.25,l%4?Bn:Ie),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,te,6);else{let u=de([h,-.67,-3.3],[h-a*1.26,1.95,-2.93],[h+a*.91,4.12,-3.51],[h,6.24,-3.29]),d=r.machineNerves>=.5&&l<3?Ui:l%3?ui:fi;t(u,s=>c*(.035+.014*as(gn*3*s)),d,18)}}}}function fa({disc:n,preview:t},e,i,r){n(e,i,r,Et);for(let o of Kt){let c=a=>Y(e,kt,o*(r*.5+a*i));if(n(c(.063),i*.916,i*.14,Ie),n(c(.15),i*.56,.096*i,ve),n(c(.21),i*.394,.097*i,te,12),n(c(.27),i*.262,.081*i,Et,6),!(t||o<0))for(let a=0;a<8;a++){let l=gn*a/8;n(Y(c(.146),[as(l),Pe(l),0],i*.726),i*.063,.079*i,te,6)}}}function b4(n,t,e){let{rod:i,block:r,beam:o,foot:c,tube:a,disc:l}=n,h=t.machineZ,u=Yt+e*t.machineWidth,d=[u,1.92,h],s=[Yt+e*za(t),t.machineLift,h],f=Y(s,d,-1),p=f4(...f)*.5,m=Math.sqrt(3.75**2-p*p),b=Y(Ue(d,s,.5),Bi(dr(f,kt)),e*m);c([u,.49,h],1.3,Et);for(let[x,M,v,S]of[[.55,.17,1.34,hn],[.71,.23,1.21,ve],[.93,.24,1.14,Ie],[1.13,.17,.98,te]])i([u,x-M/2,h],[u,x+M/2,h],v,S,22);r(u,1.43,h,1.52,.61,1.28,Ie);for(let x of Kt)r(u+x*.64,1.6,h,.21,.72,1.35,Et);r(u,1.44,h+.651,.84,.16,.063,Bn);function y(x,M,v){let S=Y(M,x,-1),_=Bi(dr(S,kt)),w=(A,P,E)=>Y(Y(Ue(x,M,A),_,v*P),kt,E);o(x,M,v,.79,Et,v*.7);for(let A of Kt){let P=(C,R,L)=>w(C,R,A*L);o(P(.03,0,.46),P(.74,.03,.46),v*.93,.187,Ie,v*.71),o(P(.19,.16,.56),P(.51,.15,.56),v*.31,.041,Bn),o(P(.22,-.17,.56),P(.62,-.11,.56),v*.12,.022,di),o(P(.64,0,.56),P(.83,0,.54),v*.68,.079,hn,v*.53);let E=w(.062,A*.6,0),T=w(.87,A*.53,0);o(w(.064,A*.31,0),E,.33,.54,Ie),o(w(.87,A*.24,0),T,.26,.46,Ie),i(E,Ue(E,T,.56),.146,Et),i(Ue(E,T,.49),Ue(E,T,.58),.163,di),i(Ue(E,T,.58),T,.087,te);for(let C=0;C<3;C++){let R=A*(.29-.11*C),L=de(w(.026,.16,R),w(.06,1.81+C*.19,R),w(.74,.85+.21*C,R),w(.92,.25,R));a(L,C===0?.064:.042,C===2?te:ve,14,6)}}}y(d,b,1.21),y(b,s,.91),fa(n,d,.82,1.55),fa(n,b,.72,1.29),fa(n,s,.49,1.09);let g=Y(s,oe,-.58);r(g[0],g[1],h,.81,.39,.79,Et),r(g[0],g[1],h+.41,.73,.23,.053,Ie),r(g[0],g[1],h+.46,.43,.092,.043,Cn),i(Y(s,oe,-.74),Y(s,oe,-.81),.25,Cn);for(let x of Kt){let M=Y(s,[x*.327,-.68,0]),v=Y(s,[x*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),S=Y(s,[x*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);o(M,v,.23,.48,Ie,.19),o(v,S,.193,.44,te,.047),l(M,.143,.58,Et,12),l(v,.12,.55,Et,12),l(Y(v,kt,.28),.068,.034,di,6)}}function y4(n,t){let{block:e,disc:i,rod:r,torus:o,beam:c,tube:a,preview:l}=n,h=Math.round(t.machineBays),u=4.3;for(let d of Kt){let s=Yt+d*(t.machineWidth+1.78),f=Yt+d*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*u,b=8.7+(d===1?1.71:0)+p%2*1.34,y=m-u*.5,g=s+d*2.09;e(f,-1.65,y,4.18,4.23,u,Et,!0),e(f,.51,y,4.31,.21,u,Oi),e(g,(b+.36)/2,y,4.15,b-.36,u,Et),e(g,3.1,m,4.07,4.71,.073,Ie),e(g,b-.61,m,3.97,1.16,.12,Bn),e(s,b*.51,y,.34,b,u*.89,Bn),e(s,.51*b,m,.43,b,.41,Ie),e(g,b+.1,y,4.42,.21,u,te),e(g,b+.73,y,2.73,1.13,2.61,Bn);for(let v of[1.81,5.31,7.74]){let S=s-.47*d;e(S,v,y,1.28,.17,u,Et),e(S-.71*d,v-.12,y,.071,.19,u,hn),e(S-.65*d,v+.91,y,.07,.064,u,di),e(S-.65*d,v+.51,y,.046,.042,u,te);for(let _=0;_<4;_++){let w=m-_*u/4;e(S-.65*d,v+.47,w,.067,.9,.067,di),e(s-.21*d,v+.94,w-.57,.04,1.1,.91,gf)}e(S-.76*d,v-.19,y,.051,.033,1.57,Cn)}e(s-d*1.3,2.72,m+.57,.18,.23,.41,Cn),e(s-d*.61,2.89,m+.38,1.74,.11,.176,Et);for(let v=0;v<4;v++){let S=g+(v-1.5)*.95,_=b+1.6+1.41*Pe(v+p+d);r([S,b,y+.91],[S,_,y+.91],.189,te),r([S,_-.14,y+.91],[S,_,y+.91],.233,Ie),e(S,2.97,m+.12,.74,4.07,.14,Bn)}let x=[g,6.31,m+.27];i(x,1.92,.62,di,32),i(Y(x,kt,.35),1.63,.14,ve,32),o(Y(x,kt,.47),1.75,.14,Et);let M=(v,S,_)=>Y(x,[as(v)*S,Pe(v)*S,_]);for(let v=0;v<12;v++){let S=v*gn/12;c(M(S,.29,.55),M(S+.42,1.55,.51),.25,.11,v%3?Et:te,.51),i(M(S+.14,1.89,.32),.052,.091,te,6),v%2===0&&r(M(S,.27,.69),M(S,1.76,.69),.038,Et,5)}i(Y(x,kt,.63),.41,.37,Ie),i(Y(x,kt,.83),.23,.074,te),l||o(Y(x,kt,.69),1.17,.024,te);for(let v=0;v<3;v++){let S=g+(v-1)*.56;a(de([S,4.51,m+.31],[S,.97,m+.31],[S,1.76,m+1.17],[S,-.04,m+1.17]),.207,v===0?Ie:te,9),r([S,3.14,m+.371],[S,3.44,m+.371],.247,Et)}}}}function x4({block:n,beam:t},e,i,r){n(e,i,r,2.34,1.02,.081,E0);let o=(c,a,l,h)=>{t([e+c,i+a,r+.048],[e+l,i+h,r+.048],.067,.023,di)};o(-.47,.39,-.47,-.36),o(-.47,-.35,-.61,-.3),o(-.83,.12,-.59,.12),o(-.59,.12,-.68,-.091),o(-.68,-.091,-.88,-.26),o(-.19,.237,-.394,.034),o(-.45,.11,-.33,-.135),o(-.33,-.135,-.11,-.28),o(.2,.31,.89,.31),o(.23,.31,.21,-.12),o(.21,-.12,.091,-.36)}function M4(n,t){let{block:e,beam:i,tube:r,rod:o,foot:c}=n,a=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,u=Yt+l*.31;for(let s of Kt){let f=Yt+s*l;c([f,.41,h],.67,Et),e(f,a/2,h,.62,a,.77,Ie),e(f,a/2,h+.41,.33,a,.074,Bn),e(f,a+.49,h,.87,.84,.92,Et);let p=2.25;for(let m=0;m<2;m++){let b=s<0?1:-1,y=h+.28*m;r(de([f,a,y],[f,a-p-.25*m,y+.47],[f+b*l*.62,a-p,y+.51],[Yt,a,y]),.039,ve,17,5)}i([f,a*.69,h],[f-s*1.73,a,h],.24,.39,Et),e(f,a+1.37,h,.13,.93,.13,Et),e(f,a+1.91,h,.21,.27,.21,bn)}for(let s of[0,1.04])e(Yt,a+s,h,l*2+.83,.23,.81,Ie),e(Yt,a+s,h+.41,l*2+.83,.093,.051,hn);for(let s=0;s<16;s++){let f=Yt-l+s*l/8,p=a+s%2*1.04,m=a+(s+1)%2*1.04;i([f,p,h],[f+l/8,m,h],.117,.24,Et)}if(t.machineHull||t.machineWeld>=.5){n.railing([Yt-l,a+1.15,h+.39],[Yt+l,a+1.15,h+.39],.91,Bt);for(let s of Kt){let f=Yt+s*(l-.39);for(let p=0;p<Math.floor(a/.37);p++)e(f,.32+.37*p,h+.58,.52,.047,.08,te);e(f-.27,a*.5,h+.58,.055,a,.08,Bt),e(f+.27,a*.5,h+.58,.055,a,.08,Bt),e(f-.68*s,a-.15,h+.33,.85,.12,.52,Et),e(f-.68*s,a-.24,h+.38,.71,.087,.18,Cn)}}x4(n,Yt,a+.51,h+.46),e(Yt,a-.32,h,1.47,.36,.69,Et),e(Yt,a-.55,h,1.15,.14,.49,Cn),e(u,a+.23,h,1.53,1.22,1.31,Ie),e(u,a+.27,h+.69,1.29,.63,.11,gf);let d=[u,Math.max(.14,a-2.71),h+.78];for(let s of Kt){let f=u+s*.22;o([f,a+.11,h+.78],[f,d[1],h+.78],.043,ve,6)}fa(n,d,.35,.53),r(s=>Y(d,[.21*Pe(4.6*s),-.24-.5*s+.088*Pe(6.9*s),0]),.067,te,11,7)}function v4({block:n,foot:t,rod:e,tube:i,disc:r,railing:o},c,a){let l=Yt+a*(c.machineWidth*.61+.27),h=c.machineZ+2.08,u=(s,f,p)=>[l-a*s,f+.33,h+p];for(let s of Kt)t(u(.63*s,-.094,.01),.28,Et),n(l,.216,h+.49*s,2.1,.19,.096,hn);if(n(l,.22,h,2.13,.22,.96,Oi),c.machineHull&&c.machineHoist){let s=Yt+a*(c.machineWidth+1.5),f=l+a*1.04;n((f+s)/2,.24,h,Math.abs(s-f),.18,.92,Oi),n(s,.24,h-1.02,.96,.18,2.98,Bt),o([f,.33,h-.41],[s,.33,h-.41],.84,Un),o([s+.41*a,.33,h+.41],[s+.41*a,.33,c.machineZ],.84,Un),e([s,.19,h],[s,-3.3,h],.23,Et)}n(l-a*.56,.78,h,.22,.93,.42,Et),n(l-a*.55,1.26,h,.39,.25,.56,Ie),n(l-a*.56,1.39,h,.32,.022,.42,ve);for(let s of Kt){n(l-a*(.56+.093*s),1.407,h,.066,.019,.26,s===1?bn:Cn);let f=u(s*.18,.117,s*.083),p=u(.076+s*.105,.491,s*.114);n(f[0]-.041*a,.412,f[2],.31,.15,.168,ve),e(f,p,.105,ua),e(p,u(s*.067,.86,s*.102),.119,ua),e(Ue(f,p,.49),Ue(f,p,.65),.11,di),r(p,.079,.18,Et,9);let m=u(.13,1.258,s*.206),b=u(.212,1.037,s*.292),y=u(.445,1.132,s*.134);e(m,b,.091,ua),e(b,y,.081,ua),e(Ue(b,y,.59),Ue(b,y,.8),.086,di),e(Ue(b,y,.83),y,.086,ve),e(u(-.189,.866,.09*s),u(-.112,1.382,.09*s),.087,Et)}let d=s=>u(s*.132,.79+s*.591,0);i(d,s=>.147+.053*Pe(Math.PI*s),ua,5,10,1.25),e(d(.19),d(.32),.218,Et),e(d(.94),d(1.1),.142,ve),i(s=>u(.189,1.365+.375*s,0),s=>.046+.151*Pe(Math.PI*s)**.66,di,8,12),i(s=>u(.287,1.488+.156*s,0),s=>.091+.055*Pe(Math.PI*s),yl,5,10),r(u(.141,1.557,0),.073,.419,Et,9),i(de(u(-.107,1.24,.13),u(-.224,1.28,.32),u(.117,1.01,.34),u(.195,1.53,.193)),.027,ve,11,6),n(l+.63*a,.606,h,.46,.56,.74,Et),n(l+.63*a,.617,h+.38,.36,.32,.03,Bn),n(l+.63*a,.93,h,.34,.091,.53,hn),e(u(-.81,.64,-.18),u(-.81,1.42,-.18),.028,te,6),e(u(-.81,1.43,-.18),u(-.81,1.54,-.18),.045,bn,7)}function $m(n,t,e=!1){if(!Ac(n))return;let i=Hm(t,e);g4(i,n),n.machineRibs>=.5&&d4(i,n);for(let r=0;r<Math.round(n.machinePods);r++)p4(i,n,r);n.machineIris&&m4(i,n),n.machinePylons&&Xm(i,n),n.machineLab>=.5&&jm(i,n),n.machineCables>=.5&&Ym(i,n),n.machineBays>=.5&&y4(i,n);for(let r=0;r<Math.round(n.machineArms);r++)b4(i,n,r?1:-1);n.machineRobot&&Zm(i,n),n.machineWeld>=.5&&(Mf(i,n,-1),n.machineArms>=1.5&&Mf(i,n,1)),n.machineHoist&&M4(i,n),n.machineHull&&Jm(i,n),n.machineCranes>=.5&&Km(i,n);for(let r=0;r<Math.round(n.machineCrew);r++)v4(i,n,r?1:-1)}var S4=2*Math.PI,Ft=n=>Math.exp(-n*n),Wr=(n,t)=>Math.sign(n)*Math.abs(n)**t;function ke(n,t,e){let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)}var cs=220;function vf(n){let t=n.maskScale,e=t*n.maskWidth,i=t*(.74+.26*n.maskCrane);return(r,o,c,a=cs)=>({p:[n.maskX+e*r,n.maskY+i*o,n.maskZ+t*c],n:[0,0,0],finish:a})}function qr(n,t,e,i,r="vertical"){let o=Array.from({length:t},(u,d)=>{let s=S4*d/t;return r==="face"?s-.62*Math.sin(s):s}),c=Array.from({length:e+1},(u,d)=>{let s=i(d/e);if(d>0&&d<e)return o.map(s);let f=s(0);return f.n[1]=d===0?-1:1,Array(t).fill(f)});function a(u,d){let s=c[u]?.[d];if(!s)throw new RangeError("Spillway vertex outside the sampled rings");return s}for(let u=1;u<e;u++)for(let d=0;d<t;d++){let s=a(u,d),f=a(u,(d+t-1)%t).p,p=a(u,(d+1)%t).p,m=a(u-1,d).p,b=a(u+1,d).p,y=p[0]-f[0],g=p[1]-f[1],x=p[2]-f[2],M=b[0]-m[0],v=b[1]-m[1],S=b[2]-m[2],_=g*S-x*v,w=x*M-y*S,A=y*v-g*M,P=Math.sqrt(_*_+w*w+A*A);s.n[0]=_/P,s.n[1]=w/P,s.n[2]=A/P}if(r==="shaft")for(let u of[0,e]){let d=a(u,0),s=u?e-1:1,f=[0,0,0];for(let p=0;p<t;p++){let{p:m}=a(s,p);f[0]+=d.p[0]-m[0],f[1]+=d.p[1]-m[1],f[2]+=d.p[2]-m[2]}d.n=Bi(f)}function l(u,d){return(u.p[0]-d.p[0])**2+(u.p[1]-d.p[1])**2+(u.p[2]-d.p[2])**2}function h(u,d,s){let f=u.finish===d.finish&&u.finish===s.finish?u.finish:[u.finish,d.finish,s.finish];n(u.p,d.p,s.p,5.125,f,u.n,d.n,s.n)}for(let u=0;u<e;u++)for(let d=0;d<t;d++){let s=(d+1)%t,f=a(u,d),p=a(u,s),m=a(u+1,s),b=a(u+1,d);u===0?h(p,m,b):u===e-1?h(f,p,b):l(f,m)<l(p,b)?(h(f,p,m),h(f,m,b)):(h(f,p,b),h(p,m,b))}}var _4=225,Sf=232,w4=233,{sin:pi,cos:Pi,PI:R0}=Math,A4=.442;function Qm(n,t,e,i,r,o,c,a){qr(n,a?10:18,a?14:28,l=>{let h=e(l),u=Bi(Y(e(l+.002),e(l-.002),-1)),d=Bi(dr(u,i)),s=dr(d,u),f=r(l)*pi(R0*l)**.24,p=c===Sf?.743+.119*Pi(6.3*l):.21+.29*Pi(5*l),m=.73*p+.176*pi(11*l),b=c===Sf?.62*ke(0,.24,l)*(1-ke(.57,.88,l)):0;return y=>{let g=Wr(pi(y),.79),x=Wr(Pi(y),.79),M=Ft((x-p)/.193)*Ft((l-.49)/.43)+b*Ft((x+m)/.183),[v,S,_]=Y(Y(h,d,o*f*g*(1-.23*M)),s,f*x);return t(v,S,_,c+.36*M+.089*(1-ke(0,.21,l)))}},"shaft")}function t2(n,t,e,i,r){let o=n.maskCheeks-.45,c=1.946+.16*o,a=de([i*1.16,1.19,.52],[i*(c+.32),1.44,.884],[i*(c+.29),1.049,-.91],[i*1.49,1.29,-1.82]);if(Qm(t,e,a,oe,u=>.147+.221*Ft((u-.109)/.197)+.106*Ft((u-.82)/.147)+.058*o,1.084,cs,r),!n.maskJaw)return;let l=n.maskJaw;if(qr(t,r?20:40,r?18:34,u=>{let d=1.365*u-2.19*l*(1-u),s=Ft((u-.19)/.215),f=1.731-.086*s+.213*Ft((u-.61)/.341),p=pi(R0*u)**.32,m=(.302+.193*s+.038*Pi(u*6)+.066*Ft((u-.82)/.112)+.059*o)*p,b=p*(1.215+.946*s+.064*u);return y=>{let g=Wr(pi(y),.79),x=Wr(Pi(y),.69),M=Ft((u-.61)/.24)*Ft((x-.47*u+.17)/.46),v=Ft((u-.244)/.132)*Ft((x-.742)/.183),S=Ft((x+.45-.461*u)/.139)*Ft((u-.63)/.249),_=Ft((u-.782-.073*x)/.044),w=Ft((u-.227)/.041)*Ft((x-.606)/.081)*ke(.21,.63,i*g),A=-.641+b*x+.191*s-.332*u;return e(i*(f-.363*s*x)+m*g*(1-.38*M-.227*v+.183*S-.114*_-.313*w),d+l*(.21*s*x+.111*s*i*g+.109*s*x*x),A,cs+.323*M+.26*v+.201*_+.311*w+.231*(1-ke(0,.21,u)))}}),!n.maskTusks)return;let h=Math.min(1,1.19*l)*n.maskTusks;for(let u=0;u<3;++u){let d=u===0,s=1.046-.346*u,f=1.367+u*.061,p=.264-l*(1.524-.036*u),m=.218+h*(d?1.096+.057*n.maskOdd*i:.813-.069*u);qr(t,r?10:16,r?8:14,b=>{let y=pi(b*R0)**(d?.503:.226),g=(d?.243*(1-.711*b):.132)*y,x=h*b*(d?.056+.342*b:.178),M=h*b*(1-.96*b)*(d?.52:.134);return v=>{let S=Wr(pi(v),.73),_=Wr(Pi(v),.764),w=Ft((S+.083*_)/.26)*(d?.24:1);return e(i*(f-x)+g*S,p+m*b-.071*w*b*y,s+1.227*g*_*(1-.18*w)+M,w4+Math.min(.477,.431*(1-ke(.136,.568,b))+.109*w))}})}}function e2(n,t,e,i,r){let o=Math.round(n.maskRibs);for(let c=0;c<o;++c){let a=.085*n.maskOdd*i*Pi(1.8*c),l=n.maskRibSpan*(1.91+1.01*c+a),h=de([i*1.47,.41-.279*c,-1.36],[i*(2.61+l),.221-.142*c,.36+.61*c],[i*(2.34+.63*l),-2.73-.79*c+a,2.738+.76*c],[i*(1.24+.53*c),-3.06-.91*c,.86+.21*c]);Qm(t,e,h,[0,0,1],u=>(.172+.29*(1-u)**5+.085*Ft((u-.23)/.116)+.059*Ft((u-.391)/.058)-.032*Ft((u-.46)/.053)-.081*u**4)/(1+.086*c),1.32,Sf,r)}}function T4(n,t,e,i){let r=(2*i+1)/e-1,o=Math.abs(r),c=n.maskOdd*pi(i*8.17+.52),a=n.maskOdd*Pi(i*3.713-.32),l=Ft((o-A4)/.084),h=Ft(o/.228),u=ke(.51,.76,o),d=Ft((o-.62)/.114),s=r*1.172,f=.182+.019*o*o,p=(.114*c-.131*a)/(1+.52*n.maskOdd**2),m=n.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*d-.082*u),b=Math.min(.32,(1.383+.142*h-.114*l)/e),y=1.402*pi(s),g=1.199-1.569*(1-Pi(s))-.466*o**6;return x=>{let M=pi(R0*x)**(.211+.26*l+.056*u),v=Ft((x-.63)/.156),S=b*M*(1.013+.113*v-(.616*l+.125*u)*(1-x)),_=(.181+.048*u-.076*h*(1-x)**2)*M,w=.5-.5*Pi(R0*x),A=w+(x-w)*(.31+.69*l),P=f-m+(m+.332)*A,E=b*(1-x)*(.481*c+.191*r+(.31*c+.096*a)*x),T=s+(1-x)*.157*c,C=n.maskBite*(1-x)*(.132+.081*c+.025*a+.112*h+.404*l*(x-.223));return R=>{let L=Wr(pi(R),.685),I=Wr(Pi(R),.788),k=Ft((L+.113*a)/.279)*u,D=Ft((L+.618*a)/.296)*Math.max(0,c),N=Ft((L-.279+.046*a)/.151)*(1-l),B=Ft((L+.51*a+.122*pi(x*16))/.122)*Ft((x-.123)/.22),F=E+S*L*(1+.074*a*L-.112*D*Ft(x/.22)),O=_*I*(1-.113*N-.069*B)+C,G=.423*Math.abs(L)**6+.127*N*M+.39*B+.511*ke(.417,.811,x);return t(y+F*Pi(T)+O*pi(T),P+M*(.058*c*L+(.098*k+.115*D)*Ft(x/.168)),g-F*pi(T)+O*Pi(T),_4+Math.min(.477,G))}}}function n2(n,t,e,i){let r=Math.round(n.maskFangs);for(let o=0;o<r;o++)qr(t,i?12:24,i?10:16,T4(n,e,r,o))}var rI=new Array(16).fill(0);function i2(n,t,e){let i=n.maskRegalia;if(!i)return;let r=n.maskScale,o=r*(.74+.26*n.maskCrane);function c(d,s,f){return[n.maskX+d*r*n.maskWidth,n.maskY+o*(s+Math.max(0,s-2.67)*(n.maskCrane-1)*.68),n.maskZ+f*r]}function a(d,s,f,p,m=.18,b=0){let y=0,g=0,x=0,M=d.at(-1);if(!M)return;for(let A of d)y+=A[0],g+=A[1],x+=M[0]*A[1]-M[1]*A[0],M=A;y/=d.length,g/=d.length,x<0&&d.reverse();let v=d.map(([A,P])=>{let E=s-b*(A-y);return{back:c(A,P,E-f),bevel:c(A,P,E-Math.min(.11,f*.56)),face:c(A+(y-A)*m,P+(g-P)*m,E+b*(A-y)*m)}});function S(A,P,E){let T=P[0]-A[0],C=P[1]-A[1],R=P[2]-A[2],L=E[0]-A[0],I=E[1]-A[1],k=E[2]-A[2],D=C*k-R*I,N=R*L-T*k,B=T*I-C*L,F=Math.hypot(D,N,B),O=[D/F,N/F,B/F];t(A,P,E,5.125,p,O,O,O)}let _=v[0],w=v.at(-1);if(!(!w||!_))for(let A of v)S(w.back,A.back,A.bevel),S(w.back,A.bevel,w.bevel),S(w.bevel,A.bevel,A.face),S(w.bevel,A.face,w.face),w!==_&&A!==_&&(S(_.face,w.face,A.face),S(_.back,A.back,w.back)),w=A}function l(d,s,f,p,m,b=e?10:18){let y=[];for(let g=0;g<b;++g){let x=g*2*Math.PI/b;y.push([d+Math.sin(x)*p,s+Math.cos(x)*p])}a(y,f,.22,m,.15)}for(let d=-5;d<=5;d++){let p=function(b,y){return[b*Math.sin(s+y),1.99+b*Math.cos(s+y)]};var h=p;let s=(.18+.051*i)*d,f=2.65+.76*i-.057*Math.abs(d)-.18*Math.abs(d%2),m=.084+.025*i;a([p(1.29,-m),p(f,-m),p(f,m),p(1.29,m)],.36,1.54,227,.15),a([p(1.97,-.058),p(f-.13,-.061),p(f-.13,.061),p(1.97,.058)],.48,.25,Math.abs(d)%2?228:229,.26)}for(let d of[-1,1]){let s=function(m,b,y,g,x=.24,M=.17){a(m.map(([v,S])=>[v*d,S]),b,y,g,M,x*d)};var u=s;let f=-.13-2.34*n.maskJaw;s([[1.64,f],[2.85,f+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let b=1.67+.4*m;s([[b,f],[b+.365,f],[b+.4,1.55],[b,1.51]],1.11-.13*m,1.08,227),s([[b+.116,f+.33],[b+.254,f+.33],[b+.266,1.47],[b+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}s([[1.49,f-.41],[3.24,f-.41],[2.88,f+.22],[1.59,f+.22]],1.14,3.1,227),s([[1.43,f-.98],[3.53,f-.98],[3.13,f-.24],[1.48,f-.24]],1.23,3.2,228),s([[1.49,f-.39],[3.27,f-.39],[3.21,f-.2],[1.52,f-.2]],1.31,.27,229);let p=.178*d*n.maskOdd;s([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),s([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),s([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),s([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),s([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),s([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(d*2.53,1.87,1.33,.72,227),l(d*2.53,1.87,1.47,.53,228),l(d*2.53,1.87,1.58,.4,229,8),l(d*2.53,1.87,1.7,.26,230,4),s([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),s([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}a([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),a([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),a([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var P4=222,E4=226,ls=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function C4(n){let t=n*(ls.length-1),e=Math.min(Math.floor(t),ls.length-2),i=t-e,r=ls[Math.max(0,e-1)],o=ls[e],c=ls[e+1],a=ls[Math.min(e+2,ls.length-1)];if(!r||!o||!c||!a)throw new RangeError("Height outside the skull profile");let l=h=>{let u=c[h]-o[h],d=(c[h]-r[h])*.5,s=(a[h]-o[h])*.5;return o[h]+i*(d+i*(3*u-2*d-s+i*(d+s-2*u)))};return[l(0),l(1),l(2),l(3)]}function r2(n,t){let e=Gp(n,t);return{x:.996+.05*n.maskOdd*t,y:2.04+.178*n.maskOdd*t,rx:.743*e,ry:.668*e}}function o2(n,t,e=!1){if(!n.maskScale)return;let i=n.maskOdd,r=n.maskCheeks-.45,o=n.maskRegalia>0?1:0,c=Math.round(n.maskFangs),a=vf(n),l=r2(n,-1),h=r2(n,1);qr(t,e?94:176,e?54:99,u=>{let[d,s,f,p]=C4(u),m=.5*(f+p),b=s+.24*r*Ft((d-1.24)/.42)*ke(0,.9,d),y=i*.056*ke(2.67,3.88,d),g=d+Math.max(0,d-2.67)*(n.maskCrane-1)*.68,x=ke(0,.126,u)*(1-ke(.814,1,u));return M=>{let v=Math.cos(M),S=Math.sin(M)*b,_=Math.abs(S),w=g+S*y,A=m+(f-m)*v;if(!u||u===1)return a(S,w,A);let P=S,E=0;if(_>1.09&&A<.08&&d<3.72){let rt=ke(1.09,1.62,_)*(1-ke(-.49,.08,A)),at=Math.hypot((A+.919+.219*(d-2.22))/1.118,(d-2.087+.106*A)/.89),ut=1-ke(.436,1.136,at),z=Ft((at-1.136)/.174)*ke(1.49,2.07,d),q=Math.hypot((A+2.093+.27*(d-1.45))/.167,(d-1.45)/.205),j=1-ke(.237,1.148,q),Z=Ft((q-1.189)/.416),ot=Ft((d-1.057)/.288)*Ft((A+2.242)/.267);P+=Math.sign(S)*rt*(.103*z-.36*ut+.086*Z-.196*j+.189*ot),w-=rt*.165*ot,E=rt*Math.max(.23*ut,.509*j)}if(v<=0)return a(P,w,A,cs+E);let T=S<0?l:h,C=(_-T.x)/T.rx,R=(d-T.y-.096*(_-T.x))/T.ry,L=C-.094*R+.106*R*R,I=(Math.abs(L)**2.42+Math.abs(R+.092*C*C)**2.5)**.406,k=(1-ke(.58,1.01,I))*(1+.22*Ft(I/.56)),D=Ft((I-1.098)/.171),N=Ft((_-1.766)/.261)*Ft((d-1.902)/.733),B=Ft((d-T.y-T.ry-.21*(_-T.x))/.216)*Ft((_-.86)/.77),F=Ft((_-.62)/.089)*Ft((d-T.y-T.ry+.06)/.21),O=(d-1.14)/.55,G=_/Math.max(.15,.331-.157*O),K=.545*Ft(_/.082)*(1-ke(-.69,-.21,O)),Q=(G**2.45+Math.abs(O-K)**2.71)**.395,it=1-ke(.59,1.015,Q),ft=Ft(_/.305)*Ft((d-1.57)/.604),_t=Ft(_/.183)*Ft((d-1.7)/.226),Nt=Ft((d-1.22-.21*(_-1.35))/.295)*Ft((_-1.57)/.57),Wt=Ft((_-.878)/.088)*Ft((d-T.y+T.ry+.267)/.091),nt=Ft((_-1.057+.23*(d-.93))/.3)*Ft((d-.82)/.33),gt=Ft((_-.68-.09*Math.sin(5.1*d))/.19)*Ft((d-.65)/.406),U=Ft((_-.475)/.46)*Ft((d-3.49)/.641),V=Ft((_-.184-.32*(d-2.62))/.105)*Ft((d-2.84)/.453),W=Ft((_-1.84+.416*(d-2.77))/.206)*Ft((d-3.14)/.74),et=Ft((d-.27)/.329)*(1-ke(1.14,1.36,_)),H=.138*V+.192*W+.164*F+.214*nt+.221*Wt,X=ke(.095,.63,v)*x,tt=Math.min(.56,.224*_*_)*(1-ke(2.52,3.58,d)),$=c?Math.cos(Math.PI*(c%2+c*.853*Math.asin(Math.min(1,_/1.402)))):0,st=Ft(_/.064)*Ft((d-1.065)/.246),vt=Math.max(k,it-.612*st),bt=.864*N+.171*D+.276*B-1.286*k,zt=.386*ft+.205*_t+.414*st+.113*Ft((Q-1.07)/.164)-1.116*it,Lt=(.423+.25*r)*Nt+.135*gt-.044*et*$,Ht=A+X*(tt+bt+.12*U+zt+Lt-H);w+=X*et*.028*$,o&&(Ht=Math.min(Ht,1.34-.19*_));let Ct=.344*Math.sign(S)*X*k*ke(.719,1.674,_),Ut=X*Math.min(1,Math.max(vt,1.42*H,.276*et*$));return a(P-Ct,w,Ht,cs+Math.max(E,Ut))}},"face");for(let u of[-1,1]){if(t2(n,t,a,u,e),e2(n,t,a,u,e),n.maskPop<=.015)continue;let d=u<0?l:h,s=.93*d.rx*Math.min(1,n.maskPop*1.68),f=(.968-.52*o)*s,p=(.9-.24*o)*s,m=d.x*u,b=.44+.568*n.maskPop,y=u*n.maskLook*.364,g=-.18-.059*i*u,x=u*o*.2*s;qr(t,e?24:40,e?14:28,_=>{let w=Math.PI*(_-.5),A=Math.sin(w),P=Math.cos(w);return E=>{let T=Math.sin(E)*P,C=Math.cos(E)*P,R=Math.hypot(T-y,A-g),L=(C>0?2*(1-ke(.094,.587,R)):0)-.38*(1-ke(0,.42,C)),I=C<0?Math.max(p,b+.48):p;return a(m+s*T,d.y+f*A+x*T,b+I*C,P4+L)}},"face");let M=y-.105,v=g+.138,S=b+p*Math.sqrt(1-M*M-v*v);qr(t,e?8:12,e?5:8,_=>w=>a(m+s*(M+.073*Math.sin(_*Math.PI)*Math.sin(w)),d.y+f*(v-.08*Math.cos(_*Math.PI))+x*M,S+p*.037*Math.sin(_*Math.PI)*Math.cos(w),E4))}i2(n,t,e),n2(n,t,a,e)}var vl=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],s2=(n,t)=>[n[0]+t[0],n[1]+t[1],n[2]+t[2]],_f=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],L0=([n,t,e])=>{let i=1/(Math.hypot(n,t,e)||1);return[n*i,t*i,e*i]},I0=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e,n[2]+(t[2]-n[2])*e];function jn(n,[t,e,i],r=0,o=1){let c=Math.cos(r),a=Math.sin(r),l=([u,d,s])=>[c*u+a*s,d,c*s-a*u],h=u=>{let[d,s,f]=l(u);return[t+o*d,e+o*s,i+o*f]};return(u,d,s,f,p,m,b)=>n(h(u),h(d),h(s),f,p&&l(p),m&&l(m),b&&l(b))}function Ln(n,t,e,i=1){let r=(a,l)=>a[Math.max(0,Math.min(a.length-1,l))],o=(a,l)=>{let h=vl(r(t[a],l+1),r(t[a],l-1)),u=vl(r(t,a+1)[l],r(t,a-1)[l]),[d,s,f]=L0(_f(h,u));return[d*i,s*i,f*i]},c=t[0].map((a,l)=>o(0,l));for(let a=1;a<t.length;a++){let l=t[a].map((f,p)=>o(a,p)),h=t[a-1],u=t[a],d=e[a-1],s=e[a];for(let f=1;f<h.length;f++)n(h[f-1],h[f],u[f],[d,d,s],c[f-1],c[f],l[f]),n(h[f-1],u[f],u[f-1],[d,s,s],c[f-1],l[f],l[f-1]);c=l}}function Ee(n,t,e,i,r=8,o=[0,0,1]){let c=e.map(l=>typeof l=="number"?[l,l]:l),a=t.map((l,h)=>{let u=L0(vl(t[h+1]??l,t[h-1]??l)),d=L0(_f(o,u)),s=_f(u,d),[f,p]=c[h],m=(b,y)=>[d[0]*b+s[0]*y,d[1]*b+s[1]*y,d[2]*b+s[2]*y];return Array.from({length:r+1},(b,y)=>{let g=Math.cos(ht*y/r),x=Math.sin(ht*y/r);return{p:s2(l,m(f*g,p*x)),n:L0(m((p||1)*g,(f||1)*x))}})});for(let l=1;l<t.length;l++){let h=a[l-1],u=a[l],d=c[l-1],s=c[l],f=vl(t[l],t[l-1]),p=Math.hypot(...f),m=(d[0]+d[1]-s[0]-s[1])/(2*p),b=({n:y})=>L0(s2(y,I0([0,0,0],f,m/p)));for(let y=1;y<=r;y++){let g=h[y-1],x=h[y],M=u[y-1],v=u[y];d[0]&&n(g.p,x.p,v.p,i,b(g),b(x),b(v)),s[0]&&n(g.p,v.p,M.p,i,b(g),b(v),b(M))}}}var R4=24,a2=25,da=31,L4=.3;function Sl(n,t,e=!1){let i=da+(e?.3:0),r=t?8:12,o=(d,s=0,f=0)=>[s,d-L4,f],c=(d,s,f=r)=>Ee(n,d.map(([p])=>o(p)),d.map(([,p])=>p),s,f);c([[0,0],[.001,.071],[.006,.075],[.032,.073],[.045,.055],[.051,.032],[.066,.03],[.067,.047],[.073,.047],[.074,0]],i),c([[.184,0],[.185,.043],[.192,.043],[.193,.031],[.209,.029],[.21,.05],[.217,.048],[.236,.026],[.243,0]],i),c([[.074,.038],[.09,.056],[.118,.064],[.15,.058],[.184,.038]],a2,r+2),c([[.074,.009],[.084,.008],[.085,0]],i,6),c([[.083,0],[.087,.006],[.097,.009],[.108,.006],[.125,0]],R4,6);for(let d of[-1,1]){let s=[[.063,.022],[.079,.05],[.081,.175],[.066,.205],[.036,.213]];Ee(n,s.map(([f,p])=>o(p,d*f)),s.map(()=>.0065),i,4)}let a=t?6:8,l=Array.from({length:a+1},(d,s)=>{let f=ht/2*(s/a);return o(.187+.113*Math.sin(f),.086*Math.cos(f))});if(Ee(n,l,l.map(()=>.0028),i,3),t)return;let h=a2+.3;for(let d of[.6,2.54,3.74,5.68]){let s=[[.073,.048],[.098,.068],[.135,.069],[.186,.044]];Ee(n,s.map(([f,p])=>o(f,p*Math.cos(d),p*Math.sin(d))),s.map(()=>.002),h,3)}let u=Array.from({length:13},(d,s)=>o(.118,.0695*Math.cos(ht*s/12),.0695*Math.sin(ht*s/12)));Ee(n,u,u.map(()=>.002),h,3,[0,1,0])}var wf=17,c2=21,Af=.79,mi=n=>{let t=Math.sin(n*127.1+3.7)*43758.5453;return t-Math.floor(t)-.5};function I4(n,t,e,i,r,o){let a=.34600000000000003,l=(u,d=.392)=>{let s=u%3?r:-i,[f,p]=u<2?e:t;return[s,d,f+p*s]},h=u=>[0,.98893,u<2?.14834:-.14834];for(let u=0;u<4;u++)on(n,l(u,a),l((u+1)%4,a),l((u+1)%4),l(u),o);on(n,l(3,a),l(2,a),l(1,a),l(0,a),o),n(l(0),l(1),l(2),o,h(0),h(1),h(2)),n(l(0),l(2),l(3),o,h(0),h(2),h(3))}function l2(n,t,e,i,r,o){let c=jn((s,f,p,m,b,y,g)=>n(s,f,p,5.125,m,b,y,g),t,e),a=jn((s,f,p,m,b,y,g)=>n(s,f,p,4,m,b,y,g),t,e),l=[0,0];for(let s=0;l[0]<i;s++){let f=l[0]+.19+.09*mi(s),p=f>i-.1?[i,0]:[f,.022*mi(s+280)];I4(c,l,p,.925+.07*mi(s+80),.925+.07*mi(s+160),wf+.85*mi(s+200)),l=p}let h=Math.max(1,Math.round(i/2.15)),u=i/h,d=o?8:12;for(let s of[-1,1]){mt(c,[.62*s,.25,i/2],.05,.094,i/2,c2-.2);let f=p=>m=>{let b=2*p+s,y=Math.max(0,m-.35);return[Af*s+.05*mi(b+19)*y,m,p*u+.05*mi(b+29)*y]};for(let p=0;p<=h;p++){let m=2*p+s,b=f(p),y=p%2===0;Ee(a,[b(r),b(.32),b(.321)],[.104,.104,0],Br,8);let g=y?1.95+.06*mi(m+9):1.24+.16*mi(m+9),x=[[r,.122],[-.1,.12],[.35,.114],[.8,.107],[g-.02,.1],[g,.082],[g+.012,0]];Ee(c,x.map(([E])=>b(E)),x.map(([,E])=>E),c2+.7*mi(m+49),d);let M=o?[.1,.128]:[.1,.127,.127],v=Array.from({length:3*M.length+1},(E,T)=>T);if(Ee(c,v.map(E=>b(1+.04*E/M.length)),v.map(E=>M[E%M.length]),S0,d),y){let E=jn(c,b(1.84));Ee(E,[[.06*s,-.005,0],[.31*s,0,0],[.35*s,.015,0],[.37*s,.055,0],[.371*s,.057,0]],[.025,.023,.02,.012,0],da-.3,6),Ee(E,[[.08*s,-.24,0],[.12*s,-.12,0],[.2*s,-.01,0]],[.018,.018,.018],da-.3,6),Sl(jn(E,[.29*s,.024,0],ht/4+.6*s+.3*mi(m+69),1.85),o)}if(p===h)break;let S=o?6:10,_=.27+.12*mi(m+59),w=b(1.06),A=f(p+1)(1.06),P=Array.from({length:S+1},(E,T)=>{let C=T/S,[R,L,I]=I0(w,A,C);return[R,L-4*_*C*(1-C),I]});Ee(c,P,P.map(()=>.021),S0,o?5:7,[0,1,0])}}for(let s=0;s<=h;s++){let f=s*u;for(let p of[-1,1]){let m=f+.135*p;mt(c,[0,.21,m],.99+.05*mi(s+p),.062,.024,wf+.3+.2*mi(s+5)),mt(c,[0,-.2,m+.04*p],Math.hypot(Af,.36),.05,.018,wf+.2,p*Math.atan2(.36,Af))}}}var gi=10.05,Xr=9.2,d2=11.65,Tf=.72,k4=3.7,h2=.6,pa=(n,t,e)=>Array.from({length:e+1},(i,r)=>{let o=ht*r/e+ht/2;return[n*Math.sin(o),t,n*Math.cos(o)]}),ma=n=>{let t=Math.sin(n*91.7+5.3)*43758.5453;return t-Math.floor(t)-.5};function D4(n,t,e){let i=2.5*n.signalTower,r=n.region==="Cavern"||n.region==="Sea arch"?7.5:1/0,o=[[0,0]];for(let[s,f]of[[.385,7],[.7,13],[1,16]])for(let p=0;p<f;p++)o.push([s*i*Math.sin(ht*p/f),s*i*Math.cos(ht*p/f)]);let c=o.map(()=>-n.depth),a=n.towerZ-i,l=n.towerZ+i;for(let s=0;s<t.length;s+=24){let f=t[s+2],p=t[s+10],m=t[s+18];if(f>l&&p>l&&m>l||f<a&&p<a&&m<a||t[s+6]>=1)continue;let b=f-n.towerZ,y=p-n.towerZ,g=m-n.towerZ,x=w=>t[w]*(s<e?1:sr(n.opening,n.bankStart,t[w+2]))-n.towerX,M=x(s),v=x(s+8),S=x(s+16);if(Math.min(M,v,S)>i||Math.max(M,v,S)<-i)continue;let _=(v-M)*(g-b)-(y-b)*(S-M);if(!(Math.abs(_)<1e-8))for(let[w,[A,P]]of o.entries()){let E=((A-M)*(g-b)-(P-b)*(S-M))/_,T=((v-M)*(P-b)-(y-b)*(A-M))/_;if(E<0||T<0||E+T>1)continue;let C=t[s+1]*(1-E-T)+t[s+9]*E+t[s+17]*T;C<r&&(c[w]=Math.max(c[w],C))}}let h=Math.min(...c),u=c.slice(0,21).sort((s,f)=>s-f),d=u[13];return d<.15?{foot:0,low:-n.depth,sole:-n.depth}:{foot:d,low:u[0],sole:h}}var F4=n=>(t,e,i,r,o,c,a)=>{let l=e[0]-t[0],h=e[1]-t[1],u=e[2]-t[2],d=i[0]-t[0],s=i[1]-t[1],f=i[2]-t[2],p=[h*f-u*s,u*d-l*f,l*s-h*d],m=Math.hypot(...p)||1,b=(g,x=[p[0]/m,p[1]/m,p[2]/m])=>{let M=[-g[0],d2-g[1],-g[2]],v=Math.hypot(...M);return Math.min(.45,.42*Math.max(0,.08+.92*((x[0]*M[0]+x[1]*M[1]+x[2]*M[2])/v))/(.3+.5*v*v))},y=r;n(t,e,i,[y+b(t,o),y+b(e,c),y+b(i,a)],o,c,a)};function u2(n,t,e,i,r,o,c,a,l){let h=jn(n,t,e),u=(b,y)=>[[b,0,y],...Array.from({length:a+1},(g,x)=>[b*Math.cos(ht*x/(2*a)),r+b*Math.sin(ht*x/(2*a)),y]),[-b,0,y]],d=u(i,0),s=u(i,-.07),f=u(i+o,0),p=u(i+o,-c),m=(b,y,g,x,M)=>{h(b,y,g,M),h(b,g,x,M)};for(let b=1;b<d.length;b++)m(f[b-1],f[b],d[b],d[b-1],wl),m(p[b-1],p[b],f[b],f[b-1],wl),m(d[b-1],d[b],s[b],s[b-1],wl);m(s[0],s[1],s[a+1],s[a+2],l(0));for(let b=2;b<a+1;b++)h(s[1],s[b],s[b+1],l(1))}var wl=ki+.03,f2=n=>ki+.12+.1*n,_l=n=>ki+.2+.25*n;function p2(n,t,e,i=new Float32Array,r=0){let o=n.signalTower,c=D4(n,i,r),a=Math.max(0,c.foot-(gi-k4)*o),l=[n.towerX,a,n.towerZ],h=(c.foot-a)/o,u=Math.atan2(-.7-n.towerX,15-n.towerZ),d=jn((nt,gt,U,V,W,et,H)=>t(nt,gt,U,5.125,V,W,et,H),l,u,o),s=jn((nt,gt,U,V,W,et,H)=>t(nt,gt,U,4,V,W,et,H),l,u,o),f=F4(d),p=e?24:36,m=(nt,gt,U,V=p)=>Ee(nt,gt.map(([W])=>[0,W,0]),gt.map(([,W])=>W),U,V),b=h+Tf,y=Xr-b,g=1.12+.075*y,x=nt=>{let gt=Math.max(0,(Xr-nt)/y);return 1.12+(g-1.12)*(.5*gt+.5*gt**4)},M=e?7:9,v=Array.from({length:M+1},(nt,gt)=>b-.05+(y+.05)*gt/M);Ln(d,v.map(nt=>pa(x(nt),nt,p)),v.map(nt=>_l((nt-b)/y))),m(d,[[Xr-.02,1.1],[Xr,1.2],[Xr+.1,1.22],[Xr+.12,1.12]],wl);let S=[0,.3,.6,1].map(nt=>[Xr+.1+.68*nt,1.12+.3*nt*nt]);Ln(d,S.map(([nt,gt])=>pa(gt,nt,p)),S.map(()=>_l(1)));let _=h-(c.sole-a)/o,w=Math.min(12,2+Math.ceil((_+.3)/.46)),A=Math.ceil((b+a/o)/.46)+1,P=A>w-3?0:A,E=Math.max(.46,(Tf+_+.2-.46*P)/(w-P)),T=nt=>b-.46*Math.min(nt,P)-E*Math.max(0,nt-P),C=h?T(w):(-n.depth-.28-a)/o;m(s,[[C,g+(h?.05*w+.1:.3)],[h+h2,g+.1],[h+h2+.001,0]],Br,16);for(let nt=0;nt<w;nt++){let gt=T(nt),U=12;for(let V=0;V<U;V++){let W=31*nt+V,et=g+.24+.05*nt+.1*ma(W),H=ht*(V+.5*(nt%2)+.16*ma(W+400))/U,X=ht*(V+1+.5*(nt%2)+.16*ma((V+1)%U+31*nt+400))/U;N4(d,H+.012,X-.012,T(nt+1)+.01,gt+(nt?0:.03*ma(W+50)),et,f2(ma(W+90)))}}let R=g+.14;u2(d,[0,b,R],0,.36,1.12,.17,.42,e?4:8,nt=>nt?v0:cr);let L=Tf+Math.min(h-(c.low-a)/o,h+.3),I=L<3?Math.ceil(L/.19):4;for(let nt=0;nt<I;nt++){let gt=(.19*(I-nt)+.2)/2;mt(d,[0,b-.19*nt-gt,R+.19+.075*nt],.6,gt,.23+.075*nt,f2(.6*ma(nt+7)))}m(jn(d,[0,b+1.98,R+.17]),[[-.13,0],[-.1,.07],[.1,.085],[.12,0]],v0,8),m(jn(d,[0,b+1.98,R+.17]),[[.1,.13],[.18,.05],[.24,.03],[.25,0]],Di,8),mt(d,[0,b+2.21,R+.02],.025,.025,.17,Di);for(let nt=0,gt=b+2.45;gt<Xr-.95;nt++,gt+=1.12){let U=-.95+.95*nt,V=x(gt)+.1;u2(d,[V*Math.sin(U),gt,V*Math.cos(U)],U,.15,.46,.09,.16,e?3:5,()=>v0)}let k=1.96;m(d,[[gi-.12,1.38],[gi-.119,k-.05],[gi-.09,k],[gi-.02,k]],he),m(f,[[gi-.02,k],[gi,k-.03],[gi+.001,1.1]],Zo);let D=e?10:14;for(let nt=0;nt<D;nt++){let gt=jn(d,[0,0,0],ht*(nt+.5)/D),U=[0,.35,.7,1].map(V=>[0,Xr-.42+1.12*Math.sin(V*ht/4),1.1+.74*(1-Math.cos(V*ht/4))]);Ee(gt,U,U.map(()=>[.045,.06]),Zo,4)}let N=e?16:24;for(let nt=0;nt<N;nt++){let gt=ht*nt/N,U=1.87*Math.sin(gt),V=1.87*Math.cos(gt);Ee(f,[[U,gi,V],[U,gi+.94,V]],[.02,.02],Di,4)}for(let[nt,gt]of[[.34,.013],[.64,.013],[.95,.028]])Ee(f,pa(1.87,gi+nt,24),Array(25).fill(gt),nt>.9?xe:Di,nt>.9?4:3,[0,1,0]);let B=1.15,F=gi+.78,O=gi+2.42,G=12;Ln(d,[gi,F].map(nt=>pa(B,nt,p)),[_l(0),_l(0)]),m(f,[[F-.02,B],[F,B+.06],[F+.05,B+.06],[F+.06,B-.08],[F+.061,0]],he);for(let nt=0;nt<G;nt++){let gt=ht*(nt+.5)/G,U=gt+ht/G,V=(W,et=gt)=>[B*Math.sin(et),W,B*Math.cos(et)];mt(f,V((F+O)/2),.035,(O-F)/2,.045,Zo,0,gt);for(let W of[.36,.7])Ee(f,[V(F+(O-F)*W),V(F+(O-F)*W,U)],[.018,.018],Zo,4,[0,1,0])}m(f,[[F+.05,.3],[F+.2,.26],[F+.21,.5],[F+.25,.5]],xe,16);let K=e?9:13,Q=[];for(let nt=0;nt<K;nt++){let gt=W=>d2+.74*(2*W-1),U=(nt+.5)/K,V=.5+.4*Math.sqrt(1-(2*U-1)**2);Q.push([gt(nt/K)+.004,V-.05],[gt(U),V],[gt((nt+1)/K)-.004,V-.035])}Ln(d,Q.map(([nt,gt])=>pa(gt,nt,e?16:20)),Q.map(()=>v0+.2)),m(f,[[O,0],[O+.001,B+.02]],he),m(d,[[O,B+.02],[O+.06,1.38],[O+.12,1.42],[O+.2,1.42],[O+.24,1.32]],he);let it=O+.24,ft=nt=>[it+1.12*Math.sin(nt*ht/4),.17+1.14*Math.cos(nt*ht/4)],_t=Array.from({length:(e?5:6)+1},(nt,gt)=>ft(gt/(e?5:6)));Ln(d,_t.map(([nt,gt])=>pa(gt,nt,p)),_t.map(()=>he));for(let nt=0;nt<G;nt++){let gt=ht*(nt+.5)/G,U=_t.map(([V,W])=>[(W+.01)*Math.sin(gt),V,(W+.01)*Math.cos(gt)]);Ee(d,U,U.map(()=>.028),he,4)}let St=it+1.12;m(d,[[St-.02,.24],[St+.16,.22],[St+.17,.33],[St+.22,.33],[St+.23,.12]],he,16);let Nt=Array.from({length:7},(nt,gt)=>[St+.5-.29*Math.cos(ht*gt/12),gt%6?.29*Math.sin(ht*gt/12):0]);m(d,Nt,xe,14),m(d,[[St+.76,.035],[15.6,.022],[15.72,0]],xe,6);let Wt=jn(d,[0,15.22,0],.5);Ee(Wt,[[-.62,0,0],[.5,0,0],[.501,0,0],[.74,0,0]],[.024,.024,.09,0],xe,4),mt(Wt,[-.56,0,0],.2,.13,.012,xe)}function N4(n,t,e,i,r,o,c){let a=(p,m,b)=>[b*Math.sin(p),m,b*Math.cos(p)],l=.05/o,h=.06,u=(t+e)/2,d=[a(t,i,o-.09),a(u,i,o-.09),a(e,i,o-.09),a(e,r,o-.09),a(u,r,o-.09),a(t,r,o-.09)],s=[a(t+l,i+h,o),a(u,i+h,o+.02),a(e-l,i+h,o),a(e-l,r-h,o),a(u,r-h,o+.02),a(t+l,r-h,o)],f=(p,m,b,y)=>{n(p,m,b,c),n(p,b,y,c)};for(let p=0;p<6;p++)f(d[p],d[(p+1)%6],s[(p+1)%6],s[p]);f(s[0],s[1],s[4],s[5]),f(s[1],s[2],s[3],s[4]),f(d[5],d[4],a(u,r,o-.5),a(t,r,o-.5)),f(d[4],d[3],a(e,r,o-.5),a(u,r,o-.5))}var zi=22,hs=23,ga=7,Al=3.52,B4=.017,us=-.013,U4=.297,O4=n=>n<.56?.018+.637*(1-(1-n/.56)**2.1):.655-.225*((n-.56)/.44)**2,Pf=n=>.425+.26*(1-n)**2.5+.1*n**4,z4=n=>-.165+.07*(1-n)**5+.15*Math.max(0,(n-.45)/.55)**2.2;function bi(n,t,e,i=0){let r=t*ht/4,o=.13+.68*(1-n)**3+.2*n**3,c=(1-o)*Math.sin(r)**.85+o*t**.9,a=(1-o)*(1-Math.cos(r)**.85)+o*t**1.1,l=z4(n),h=O4(n),u=(.05*(1-t)+.36*(1-t)**3.2)*(1-n)**2.6-.13*(1-a)*n**4,d=Math.hypot(h,Pf(n)-l),s=(Pf(n)-l)*Math.sin(r)+.12,f=-h*Math.cos(r),p=i/Math.max(.3*d,Math.hypot(s,f));return[e*Math.max(.012,c*h+s*p),l+a*(Pf(n)-l)+f*p,Al*n-1.84+u]}function k0(n,t,e=us){let i=0,r=1;for(let o=0;o<18;o++){let c=(i+r)/2;bi(n,c,1,e)[1]<t?i=c:r=c}return r}var x2=[0,.69,-1.87],m2=(n,t)=>bi(n,k0(n,t),1,us)[0],g2=n=>(n+1.84)/Al;function b2(n,t,e){let i=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),r=(o,c)=>Ee(n,o.map(([a])=>t.map((l,h)=>l+(e[h]-l)*a/i)),o.map(([,a])=>a),c,8,[0,1,0]);r([[0,0],[.003,.018],[.13,.017],[.135,.024],[1.2,.023],[1.64,.017],[1.75,[.032,.015]],[1.88,[.062,.011]],[2.06,[.07,.009]]],zi+.3),r([[2.06,[.07,.009]],[2.22,[.071,.008]],[2.33,[.06,.007]],[2.35,0]],qu),r([[.62,.023],[.625,.028],[.88,.028],[.885,.023]],zi-.45)}function y2(n,[t,e,i,r],o,c){let a=[0,0,c?1:-1];n(t,e,i,o,a),n(t,i,r,o,a)}function M2(n,t,e,i){let r=e?12:26,o=Array.from({length:r+1},(g,x)=>x/r);for(let g of[-1,1]){let x=(E,T)=>o.map(C=>bi(C,E,g,T*Math.min(1,.25+8*C)));for(let E=0;E<ga;E++){let T=E===ga-1?qu:Xu,C=x(E/ga,E?B4:0);Ln(n,[C,x((E+1)/ga,.002)],[T-.4,T+.4],-g),E&&Ln(n,[x(E/ga,.002),C],[T-.45,T-.45],-g);let R=(L,I)=>bi(1,L/ga,g,I);y2(n,[C.at(-1),R(E+1,.002),R(E+1,us),R(E,us)],zi,!0)}let M=[0,.25,.5,.75,1];Ln(n,M.map(E=>o.map(T=>{let C=k0(T,.09);return bi(T,C+(1-C)*E,g,us)})),M.map(E=>zi-.35+.25*E),g);let v=[[-.034,-.032],[-.034,.012],[.032,.012],[.032,-.03],[-.034,-.032]].map(([E,T])=>o.map(C=>{let R=bi(Math.min(C,.9945),1,g);return[g*Math.max(.002,g*R[0]+E),R[1]+T,R[2]]}));for(let E=1;E<v.length;E++)Ln(n,[v[E-1],v[E]],[zi+.42,zi+.42],g);for(let E of[0,r])y2(n,v.map(T=>T[E]),zi+.42,E>0);let S=e?7:15;for(let E=0;E<S;E++){let T=.1+.83*E/(S-1),C=k0(T,.09),R=[0,.3,.65,1].map(L=>bi(T,C+(.985-C)*L,g,us-.007));Ee(n,R,R.map(()=>[.012,.018]),zi+.05,5)}let[_,w,A]=bi(g2(.2),1,g);mt(n,[_,w+.018,A],.027,.012,.1,zi);let P=Array.from({length:8},(E,T)=>{let C=Math.PI*(1.08+.84*(1-T/7))+(T===0?.5:T===7?-.5:0);return[_,w+.092+.04*Math.sin(C),A+.042*Math.cos(C)]});Ee(n,P,P.map(()=>.008),xe,6,[1,0,0]),Ee(n,[[_,w+.02,A],[_,w+.055,A]],[.013,.009],xe,6)}let c=[-1,-.5,0,.5,1],a=k0(1,.1,0),l=(g,x)=>x.map(M=>c.map(v=>{let[S,_,w]=bi(1,Math.min(1,M),1);return[S*v,_+(M>1?.02+.035*(1-v*v):0),w+g]})),h=l(.004,[0,.2,a]),u=l(.004,[a,.58,.79,1,1.01]),d=l(-.024,[0,.2,a,.58,.79,1,1.01]);Ln(n,h,h.map(()=>Xu+.2)),Ln(n,u,u.map(()=>hs+.35)),Ln(n,d,d.map(()=>hs-.1),-1),Ln(n,[u.at(-1),d.at(-1)],[hs+.25,hs+.25]);let s=[.971,.97,.8,.62,.44,.27,.12,0].map(g=>{let[,x,M]=bi(g,0,1);return[0,x-.028,M]});for(let g of[.05,.1,.17,.26,.38,.55,.75,1]){let[,x,M]=bi(0,g,1);s.push([0,x-.028*(1-g)**6,M-.012])}let[,f,p]=s.at(-1);s.push([0,f+.07,p-.014],[0,f+.074,p-.014]);let m=s.map((g,x)=>x===0||x===s.length-1?0:x<8?[.043,.016]:[.036,.027]);Ee(n,s,m,zi+.2,8,[1,0,0]),Ln(n,o.map(g=>[-1,1].map(x=>bi(g,k0(g,.095),x,us))),o.map(()=>zi-.45),-1);for(let g=-2;g<=2;g++){let x=.155*g,M=Array.from({length:60},(_,w)=>.1+.0135*w).filter(_=>m2(_,.115)>Math.abs(x)+.085),v=Al*M[0]-1.84,S=Al*M.at(-1)-1.84;mt(n,[x,.114,(v+S)/2],.069,.009,(S-v)/2,zi+.12*Math.sin(g*5))}let b=(g,x,M,v=U4)=>{let S=(w,A)=>{let P=m2(g2(w),v-.012);return[[-P,A,w],[P,A,w]]},_=[S(g-x,v-.026),S(g-x,v),S(g+x,v),S(g+x,v-.026),S(g-x,v-.026)];for(let w=1;w<_.length;w++)Ln(n,[_[w-1],_[w]],[hs+M,hs+M],-1)};b(-.93,.115,.1),b(-.1,.125,.25);for(let[g,x]of[1.1,1.215,1.33,1.445].entries())b(x,.052,.1*Math.sin(g*3));b(.62,.025,-.1,.17);let y=[.004,.04,.08,.11];if(Ln(n,y.map(g=>[-1,1].map(x=>{let[M,v,S]=bi(g,1,x);return[M,v+.008,S]})),y.map(()=>hs+.2),-1),b2(n,[.15,.324,-.32],[.29,.66,1.98]),b2(n,[-.26,.328,1.32],[-.17,.325,-1.03]),i>0){let[,g,x]=bi(.075,1,1),M=e?4:7,v=Array.from({length:M+1},(S,_)=>{let w=Math.min(3.6,3.9*_/M);return[0,_?.4+.12*Math.sin(w):0,.12-.12*Math.cos(w)]});Ee(jn(n,[0,g,x],0,i),v,v.map((S,_)=>_<M?.012:0),da+.3,e?5:7,[1,0,0]),Sl(jn(t,[0,g+.385*i,x+.236*i],.5,i),e,!0)}}var Tl=ht/4,_e=28,ba=24,Ef=[-1,1];function v2(n,t){let e=t?ba:3*ba;ue(n,[0,0,0],[[-.46,1.331,_e],[-.46,1.387,_e],[.46,1.387,_e],[.46,1.331,_e],[-.46,1.331,_e]],e,Tl),ue(n,[0,0,0],[[-1.04,0,he],[-1.04,.15,_e],[-.57,.15,he],[-.57,.391,_e],[-.53,.425,_e],[-.314,.425,he],[-.27,.22,_e],[.27,.22,he],[.314,.425,_e],[.53,.425,_e],[.57,.391,he],[.57,.15,_e],[1.05,.15,_e],[1.05,0,_e]],t?16:32,Tl);for(let i of Ef){let r=i*.439;ue(n,[0,0,r],[[-.052,1.306,he],[-.052,1.64,_e],[-.026,1.665,_e],[.037,1.665,he],[.069,1.637,_e],[.069,1.585,he],[.046,1.569,_e],[.046,1.388,he],[.077,1.371,_e],[.077,1.313,he],[.045,1.286,_e],[-.052,1.306,_e]],e,i*Tl),ue(n,[0,0,r],[[-.052,.646,_e],[-.052,.711,he],[.058,.711,_e],[.077,.689,he],[.077,.646,_e],[-.052,.646,_e]],e,i*Tl);for(let o=0;o<ba;o++){let c=o*ht/ba;if(mt(n,He(c,1.483,i*.493),.105,.071,.013,_e,c),mt(n,He(c,1.483,i*.517),.046,.046,.013,he,c+ht/8),!(o%2)){mt(n,He(c,.858,r),.061,.489,.053,_e,c),mt(n,He(c,.837,r+.056*i),.019,.461,.009,he,c);for(let a of Ef){let l=He(c+a*.181,1.323,r),h=He(c+a*.061,.865,r);Fe(n,h,l,.038,_e,5),mt(n,h,.043,.043,.049,_e,c)}if(mt(n,He(c,.39,r),.083,.088,.093,_e,c),mt(n,He(c,.383,i*.556),.037,.037,.02,xe,c+ht/8),!t)for(let a of[.678,1.34])mt(n,He(c,a,i*.517),.028,.028,.016,xe,c+ht/8)}}}for(let i=0;i<ba;i++){let r=i*ht/ba,o=(c,a,l)=>He(r+a,c,.401*l);on(n,o(1.346,-.08,1),o(1.62,-.042,1),o(1.62,-.042,-1),o(1.346,-.08,-1),_e),on(n,o(1.62,-.042,1),o(1.773,.034,1),o(1.773,.034,-1),o(1.62,-.042,-1),_e);for(let c of Ef)mt(n,o(1.66,-.019,c),.041,.132,.018,_e,r+.71);mt(n,He(r+.034,1.754,0),.043,.015,.414,he,r+.54)}}var S2=26,Pl=27,fs=28,Cf=29,_2=30,El=24,ya=ht/4;function V4(n,t,e,i){let r=(o,c,a)=>[o*Math.sin(t)+c*Math.cos(t),o*Math.cos(t)-c*Math.sin(t),e+a];for(let o of[-1,1]){let c=.059*o;on(n,r(.3,-.078*o,c),r(.3,.078*o,c),r(1.419,.05*o,c),r(1.419,-.05*o,c),Pl),on(n,r(.3,.078*o,c),r(.3,.078*o,-c),r(1.419,.05*o,-c),r(1.419,.05*o,c),Pl)}mt(n,r(.398,0,0),.087,.073,.072,he,t),mt(n,r(.86,0,0),.078,.066,.063,fs,t),mt(n,r(.86,0,i*.064),.034,.034,.011,xe,t+ht/8),mt(n,r(1.331,0,0),.068,.056,.065,he,t),Fe(n,r(.866,.054,0),He(t+ht/12,1.39,e),.017,xe,5)}function G4(n,t,e){let i=t*.43,r=e?24:72;ue(n,[0,0,i],[[-.052,1.35,xe],[-.08,1.375,Pl],[-.08,1.523,xe],[-.065,1.55,fs],[.065,1.55,xe],[.08,1.523,Pl],[.08,1.375,xe],[.052,1.35,cr],[-.052,1.35,cr]],r,ya),ue(n,[0,0,i],[[-.035,.823,xe],[-.035,.897,he],[.035,.897,xe],[.035,.823,he],[-.035,.823,he]],r,ya);for(let o=0;o<El;o++){let c=ht*o/El;o%2===0&&V4(n,c,i,t),mt(n,He(c,1.45,t*.517),.036,.091,.013,he,c),e||ue(n,He(c,1.45,t*.529),[[0,.041,Di],[.018,.041,xe],[.026,.033,xe],[.026,0,xe]],6,t*ya)}}function H4(n){for(let t=0;t<El;t++){let e=ht*t/El;mt(n,He(e,1.52,0),.04,.136,.402,S2,e),mt(n,He(e+.018,1.702,0),.036,.082,.395,S2,e+.44),mt(n,He(e+.034,1.753,0),.044,.021,.408,he,e+.44);for(let i of[-1,1])mt(n,He(e+.013,1.649,i*.387),.054,.112,.018,fs,e+.31)}}function W4(n,t,e,i){let r=.81*t;for(let o of[-1,1]){let c=o*.73;ue(n,[c,0,r],[[e,.274,Br],[-1.225,.247,Br],[-1.225,0,Br]],8),ue(n,[c,0,r],[[i-.09,.277,ki],[i+.055,.268,he],[i+.079,.272,ki],[-1.236,.253,ki],[-1.124,.256,he],[-1.115,.285,ki],[-1.041,.283,ki],[-1.013,.25,ki],[-1.013,0,ki]],8);let a=-.602*o;mt(n,[c/2,-.52,r],.109,.678,.109,cr,a),mt(n,[c*.914,-.95,r],.127,.066,.124,fs,a),mt(n,[c*.39,-.405,r],.115,.055,.116,he,a),mt(n,[c*.71,-.742,r],.106,.089,.131,he);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])ue(n,[c*l,h,r+t*.111],[[0,.047,Di],[.037,.047,xe],[.037,0,xe]],6,t*ya)}mt(n,[0,-.742,r],.69,.078,.118,cr),mt(n,[0,-.81,r],.698,.013,.125,fs),mt(n,[0,-.205,r],.36,.064,.161,fs),ue(n,[0,0,r],[[-.14,0,Di],[-.14,.283,he],[.14,.283,xe],[.14,.218,Zo],[.14,0,Di]],16,ya)}function q4(n){ue(n,Z1,[[-1.08,0,xe],[-1.08,.165,Di],[-.59,.165,xe],[-.57,.36,he],[-.38,.36,cr],[-.31,.22,cr],[.31,.22,cr],[.38,.36,he],[.57,.36,xe],[.59,.165,Di],[1.01,.165,he],[1.019,.35,xe],[1.079,.36,xe],[1.09,.326,fs],[1.09,.178,xe],[1.146,.143,Cf],[1.182,.09,Cf],[1.194,0,Cf]],32,ya);for(let t=0;t<16;t++){let e=ht*t/16;mt(n,He(e,.38,1.052),.037,.051,.033,he,e);let i=t%4===0?.322:.266,r=He(e,.17,1.128),o=He(e,i,1.097);n(He(e-.154,.174,1.089),r,o,xe),n(r,He(e+.154,.174,1.089),o,he)}}function X4(n,t,e){let i=Math.ceil(t*(e?.8:2.4));for(let r=0;r<i;r++){let o=.011+.016*(r*.618%1),c=[r,o*1.6,0],a=[r,-o*1.6,0],l=[r+o,0,0],h=[[r,0,-o],[r-o,0,0],[r,0,o],l],u=l;for(let d of h)n(u,d,c,_2),n(d,u,a,_2),u=d}}function w2(n,t,e){let i=t.tideWheel,r=n0(t),o=el(n,r,e0(t),i),c=mo(n,5.25);if(t.oreForge)v2(c,e);else{let a=(-t.depth-.28-r[1])/i;for(let l of[-1,1])G4(c,l,e),W4(o,l,a,-r[1]/i);H4(c),q4(c)}t.tideSpray>0&&X4(mo(n,5.265625),t.tideSpray,e)}function A2(n,t,e=!1,i=e,r,o){let c=-n.depth-.28;n.signalTower>0&&p2(n,t,i,r,o),n.tideWheel>0&&w2(t,n,e);let a=l=>(h,u,d,s,f,p,m)=>t(h,u,d,l,s,f,p,m);if(n.skiff>0&&M2(a(5.9375),a(5.90625),i,n.skiffLamp),n.jetty>0&&(l2(t,[n.jettyX,0,n.jettyZ],n.jettyYaw*ht/360,n.jetty,c,i),n.skiff>0)){let[l,h]=Hp(n),u=[(.79-l)/n.skiff,1.06/n.skiff,-h/n.skiff],d=Array.from({length:13},(s,f)=>{let p=f/12,[m,b,y]=I0(u,x2,p);return[m,b-1.7*p*(1-p),y]});Ee(a(5.28125),d,d.map(()=>.018/n.skiff),S0+.4,6,[0,1,0])}}var wo=240,jr=241,$n=242,T2=243,Rf=244,Lf=245,Cl=246,{sin:Vi,cos:tr,PI:D0}=Math,xa=D0*2;function P2(n,t,e){let i=n.palaceHeight;if(!i)return;let{block:r,face:o}=An(t),c=n.palaceBulb,a=-.72,l=-3.84,h=n.palaceSpan/2,u=Math.round(n.palaceBays);function d(S,_,w,A){let P=xa/w,E=(C,R)=>Array.from({length:w},(L,I)=>[S+R*Vi((I-.5)*P),C,_+R*tr((I-.5)*P)]),T=[];for(let[C,R,L]of A){let I=E(C,R);if(L!==void 0)for(let k=0;k<w;k++){let D=(k+1)%w,N=T[k],B=T[D],F=I[D],O=I[k];if(!N||!B||!F||!O)throw new Error("A palace finish needs two complete rings");R===0?t(N,B,O,5.125,L):o(N,B,F,O,L)}T=I}}function s(S,_,w,A,P,E){let T=(R,L,I)=>[S+P*R*tr(A)+I*Vi(A),_+E*L,w-P*R*Vi(A)+I*tr(A)];function C(R,L,I,k){let D=T(-R,.71,I),N=T(R,.71,I);o(T(-R,L,I),T(R,L,I),N,D,k),t(D,N,T(0,.71+R*.56,I),5.125,k)}C(.5,0,.008,Lf),C(.39,.07,.015,$n),C(.314,.11,.021,Rf),e||(o(T(-.04,.1,.025),T(.04,.1,.025),T(.04,.9,.025),T(-.04,.9,.025),Lf),o(T(-.315,.59,.025),T(.315,.59,.025),T(.315,.63,.025),T(-.315,.63,.025),Lf))}function f(S,_,w,A,P,E){for(let T=0;T<w;T++){let C=T*xa/w,R=A*tr(D0/w);s(S+Vi(C)*R,P,_+tr(C)*R,C,1.36*A*Vi(D0/w),E)}}function p(S,_,w,A,P,E){let T=[[w-.18*A,.91*A],[w-.045*A,1.02*A,jr],[w,1.025*A,$n],[w+.05*A,.9*A,T2]],C=e?7:14;for(let L=1;L<=C;L++){let I=L/C,k=.87*(1-I)**1.5+.039+c*.41*Vi(D0*I**.82)**2;T.push([w+.05*A+I*P,k*A,T2])}let R=w+.05*A+P;T.push([R+A*.045,A*.081,$n],[R+A*.13,A*.085,Cl],[R+A*.19,A*.032,$n],[R+A*.58,0,$n]),d(S,_,E,T)}function m(S,_,w,A,P,E,T,C=-3.5){let R=A-1.64*w,L=[[C,w],[R-.37*w,w,wo],[R-.19*w,1.14*w,jr],[R-.12*w,1.14*w,$n],[R,1.08*w,wo],[R+.08*w,.91*w,jr],[A-.34*w,.91*w,wo],[A-.29*w,w,$n],[A-.15*w,1.08*w,wo]];if(d(S,_,E,L),f(S,_,E,.91*w,R+.134*w,1.09*w),T){for(let I=0;I<E;I++){let k=D=>[S+1.07*w*Vi(D),.316,_+1.07*w*tr(D)];t([S,.316,_],k((I-.5)*xa/E),k((I+.5)*xa/E),4,.74)}d(S,_,E,[[-.24,1.08*w],[.33,1.08*w,jr],[.43,w,$n]]),R>2.4&&(f(S,_,E,w,.96,Math.min(R-1.72,2.26)),d(S,_,E,[[.51,w*1.008],[.655,w*1.022,wo],[.71,w*1.022,$n],[.813,w,jr]]))}p(S,_,A,1.22*w,P,E)}function b(S,_,w,A,P,E,T){let C=e?12:24,R=(D,N,B)=>w?[S-w*B,N,_+w*D]:[S+D,N,_+B],L=P+E+.39,I=(D,N,B)=>{let F=D0*D/C,O=Vi(F);return R(-tr(F)*(A*.5+N),P+(E+N)*O*(.72+.28*O**7),B)};for(let D=0;D<C;D++){o(I(D,0,-T),I(D+1,0,-T),I(D+1,0,T),I(D,0,T),jr);for(let N of[-T,T]){let B=N>0?D:D+1,F=N>0?D+1:D,O=I(B,0,N),G=I(F,0,N),K=it=>[it[0],L,it[2]];o(O,G,K(G),K(O),wo);let Q=N*1.034;o(I(B,-.013,Q),I(F,-.013,Q),I(F,.175,Q),I(B,.175,Q),D%3===1?$n:jr),o(I(B,.174,Q),I(F,.174,Q),I(F,.224,Q),I(B,.224,Q),$n)}}let k=(D,N,B,F)=>r(S,D,_,w?B:A+.08,N,w?A+.08:B,F);k(L+.045,.1,2.22*T,$n),k(L+.184,.18,2.16*T,jr)}let y=7.1+2.6*i,g=Math.min(.79,.287*(y-6.52)),x=y-g*1.29,M=l+.19;function v(S,_,w,A){let P=(T,C)=>{let R=tr(T)*(w+C*A),L=Vi(T)*(w+C*A),I=R*tr(S);return[a+I*tr(_)+L*Vi(_),x+L*tr(_)-I*Vi(_),M+R*Vi(S)]},E=e?18:40;for(let T=0;T<E;T++){let C=xa*T/E,R=xa*(T+1)/E;o(P(C,-1),P(C,1),P(R,1),P(R,-1),Cl)}}r(a,y-.1*g,M,.084,.52*g,.081,$n),v(0,0,g,.055),v(1.12,.54,g*.82,.043),v(-1.15,-.54,g*.66,.032),d(a,M,10,[[x-g,.025],[x-g*.24,.029,$n],[x-g*.19,g*.176,Cl],[x,g*.257,Rf],[x+g*.19,g*.176,Rf],[x+g*.24,.029,Cl],[x+g,.025,$n]]),b(a,l-1.08,0,h*2+.44,6.58,y-6.58,1.64);for(let S of[-1,1]){let _=a+S*(h+.86);m(_,l,1.18,y+1.46,3.4*i,12,!0);let w=a+S*(h+4.04);m(w,l-2.4,1.44,7.42+1.48*i,2.67*i,12,!1),r((_+w)/2,5.82,l-1.67,3.6,4.56,2.5,wo),p((_+w)/2,l-1.42,8.12,.86,1.51*i,10);for(let A=0;A<u;A++){let P=l+3*A,E=P+3,T=4.2+.6*i;if(A+1===u)m(_,E,.79,T+.56,1.83*i,10,!0);else{r(_,(T-3.5)/2,E,.67,T+3.5,.66,wo,!0);for(let C of[.28,2.59,T-.11])r(_,C,E,.86,.18,.85,jr);p(_,E,T,.56,1.33*i,8)}b(_,P+1.5,S,3,2.56,T-3.21,.32)}}m(a,l-1.08,1.55,y+3.48,3.89*i,16,!1,y+.25);for(let S of[-1,1])m(a+S*1.78,l-2.03,.47,y+2.08,1.9*i,8,!1,y+.28)}function j4(n,t,e){return n<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(n+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(n-1.63-.19*(1-t/6.32))<.69/2+.08}function R2(n,t,e,i,r=e){let o=[],c=i&&Ir(i),a=i&&!i.riverEnabled&&i.region!=="Power station",l=0,h=0,u=0;for(let d of t){let s=Math.floor(n[d.start+6]),f=s===10?"hemp":s===11?"bamboo":"grass",p=f==="grass"?co(e,d.x,d.z,f,i,1,void 0,c):Bp(e,r,d.x,d.z,f,i,o,c);if(l&&n.copyWithin(u-l,u,p?d.end:d.start),u=d.end,!p){l+=d.end-d.start;continue}d.start-=l,d.end-=l,t[h++]=d;let m=p.x-d.x,b=p.z-d.z,y=p.y-.074,g=y-d.y;d.x+=m,d.z+=b;let x=a&&s===8&&j4(d.x,p.y,d.z);f!=="grass"&&o.push(d);for(let M=d.start;M<d.end;M+=8){let v=n[M+1]-d.y,S=s===8?Math.max(0,1-v*2.4):1;if(s===8&&v<1e-5?(n[M]=d.x+(n[M]+m-d.x)*.32,n[M+1]=p.y-.01,n[M+2]=d.z+(n[M+2]+b-d.z)*.32):(n[M]=n[M]+m*S,n[M+1]=n[M+1]+g,n[M+2]=n[M+2]+b*S),s===10||s===11)n[M+3]=d.x,n[M+4]=y,n[M+5]=d.z;else{x&&(n[M+7]=n[M+7]+8388608);let _=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let w=3;w<=5;w++)n[M+w]=n[M+w]*_}}d.y=y}return l&&n.copyWithin(u-l,u),t.length=h,n.subarray(0,n.length-l)}var ds=2*Math.PI,E2=[0,1,0],Y4=new Uint16Array([0,1,2]),If=(n,t)=>Math.sign(n)*Math.abs(n)**t;function Z4(n){let t=new ka(1,n).getAttribute("position"),e=[],i=new Uint16Array(t.count),r=new Map;for(let c=0;c<t.count;c++){let a=[t.getX(c),t.getY(c),t.getZ(c)],l=a.join(","),h=r.get(l);h===void 0&&(h=e.push(a)-1,r.set(l,h)),i[c]=h}let o=e.map(([c,a,l])=>{let h=5*c+3*a,u=4*l,d=9*a+8*l+5*c,s=20*c-12*a;return[.04*Math.sin(h-u),.05*Math.sin(d)+.025*Math.cos(s),.05*Math.cos(d)-.025*Math.sin(s),.04*Math.sin(h+u),.04*Math.cos(h+u)]});return{points:e,indices:i,waves:o,shapes:new Map}}function J4(n,t,e,i){let r=1/(Math.abs(n)+Math.abs(t)+Math.abs(e)),o=e>=0?n*r:(1-Math.abs(t)*r)*(n<0?-1:1),c=e>=0?t*r:(1-Math.abs(n)*r)*(t<0?-1:1);return Math.round((1+c)*31.5)<<18|Math.round((1+o)*31.5)<<12|i}var C2=new Map;function kf(n,t=!1,e,i=!1){let r=Wn(n)!=="landscape";n=Jc(n);let o=n.space==="Gorge",c=$c.indexOf(n.region),a=[],l=c===10&&n.flow===0,h=c>=6||c===1||c===3||c===4,u=Math.round(n.terrainSeed),d=736+c*16493+Math.imul(u,2654435761);function s(){return d=Math.imul(d,1664525)+1013904223>>>0,d/4294967296}let f=n.cityBasin>0||n.citySluice>0,p=t||i,m=r||f&&!n.foliage?1:p?n.foliage?6:4:n.foliage?19:14,b=e??new Float32Array(m*1024*1024),y=0,g=!1,x=Ir(n),M=x?.pool,v=f||Cr(n),S=Uo(n)&&!v,_=S,w=z=>sr(n.opening,n.bankStart,z),A=n.oreForge,P=[1,2,4,7],E=t?[0,1,2,3]:i?[0,1,2,4]:P,T=p&&n.foliage&&(!t||n.hemp>0||c===5)?[]:void 0,C,R=[],L=[],I=[0,0,0];function k(z){if(y+z<=b.length)return;let q=new Float32Array(Math.max(y+z,b.length*2));q.set(b),b=q}function D(z,q,j,Z,ot,dt){b[y++]=z[0],b[y++]=z[1],b[y++]=z[2],b[y++]=q,b[y++]=j,b[y++]=Z,b[y++]=ot,b[y++]=dt}function N(z,q,j,Z,ot,dt,lt){let ct=q[0]-z[0],pt=q[1]-z[1],Tt=q[2]-z[2],At=j[0]-z[0],Mt=j[1]-z[1],Ot=j[2]-z[2],It=pt*Ot-Tt*Mt,Vt=Tt*At-ct*Ot,$t=ct*Mt-pt*At,Xt=1/(Math.sqrt(It*It+Vt*Vt+$t*$t)||1);D(z,It*Xt,Vt*Xt,$t*Xt,Z,ot),D(q,It*Xt,Vt*Xt,$t*Xt,Z,dt),D(j,It*Xt,Vt*Xt,$t*Xt,Z,lt)}function B(z,q,j,Z,ot,dt,lt,ct){k(24);let pt=typeof Z=="number"?Z:Z[0];g&&pt===0&&(pt=.01);let Tt=g?-1:1,At=Tt*(typeof ot=="number"?ot:ot[0]),Mt=Tt*(typeof ot=="number"?ot:ot[1]),Ot=Tt*(typeof ot=="number"?ot:ot[2]);if(pt>=10&&pt<11&&(dt=I),!dt)return N(z,q,j,pt,At,Mt,Ot);lt??=dt,ct??=lt,D(z,dt[0],dt[1],dt[2],pt,At),D(q,lt[0],lt[1],lt[2],typeof Z=="number"?pt:Z[1],Mt),D(j,ct[0],ct[1],ct[2],typeof Z=="number"?pt:Z[2],Ot)}if(r){Ap(n,B),mf(n,B,t),Iu(n,B);let z=y/8;return{vertices:b.subarray(0,y),solidCount:z,roots:a,stones:void 0,branches:void 0,vines:void 0,architecture:{start:0,end:z},buildings:{parts:[[0,z]],city:!1,close:!1}}}function F(z,q,j,Z,ot,dt,lt=.55,ct=0,pt=(s()-.5)*.6,Tt,At){let Mt=y,Ot=d,It=()=>{T&&!g&&ct===0&&T.push({start:Mt,end:y,seed:Ot,args:[z,q,j,Z,ot,dt,lt,ct,pt,Tt,At]})};if(l&&q>1.4&&j<0||_&&!g||ct===4||ct===5&&o||!Tt&&ct===0&&Math.abs(z)>3.1&&j>-2&&j<10.5&&q>.8&&q<4&&Z<2.1||ct===0&&j>2&&Math.abs(z)<4.15&&q<.32&&q>=-.12)return;let Vt=s()*9,$t=(.56+.72*s())*(Tt==="sill"||Tt==="abutment"?-1:1);if(v&&!g)return;let Xt=x&&!g;if(Xt&&wp(x,z,j,Z,ot,dt,pt,w)||A&&!g&&qc(A,z,j))return;if(c===4&&lt===.28){let qe=E1(z,q,j,Z,ot,dt,pt,Vt,$t,w,p&&!C);if(Xt&&!du(x,qe.points,qe.points.length,w))return;if(C){for(let[Hi,yi,mr]of qe.faces)C([Hi,yi,mr],3,Y4);return}for(let[Hi,yi,mr,To]of qe.faces)B(Hi,yi,mr,0,To);It();return}let fe=Math.cbrt(Z*ot*dt),pe=E[fe<.19?0:fe<.6?1:fe<1.4?2:3],Oe=C2.get(pe);Oe||(Oe=Z4(pe),C2.set(pe,Oe));let{points:ze,indices:De,shapes:$e,waves:In}=Oe,je=$e.get(lt);je||(je=ze.map(([qe,Hi,yi])=>[If(qe,lt),If(Hi,lt),If(yi,lt)]),$e.set(lt,je));let zn=Math.cos(pt),yn=Math.sin(pt),Gi=ct===0&&!g&&!Tt&&pe>=2&&!C,Ao=lt===.42&&ot>3&&Math.abs(z)>4&&ct===0&&!g&&j+1.16*(dt+.09*Z)<-6,pr=Math.round($t*2048),xn=Math.cos(Vt),Yn=Math.sin(Vt),F0=Math.cos(2*Vt),va=Math.sin(2*Vt);for(let qe=0;qe<ze.length;qe++){let[Hi,yi,mr]=ze[qe],To=In[qe],N0=To[0]+To[1]*xn+To[2]*Yn+To[3]*F0+To[4]*va,Il=1+N0,Zr=Z*je[qe][0]*Il,B0=ot*je[qe][1]*Il,_a=dt*je[qe][2]*Il;R[qe]??=[0,0,0];let Ae=R[qe];if(Ae[0]=z+zn*Zr+yn*B0,Ae[1]=q+zn*B0-yn*Zr,Ae[2]=j+_a+Zr*.09,Ao&&Ae[1]>1){let Qn=Ae[1]-.19*Ae[0]+.12*Ae[2],Po=Math.sin(Qn*2.13+.48*Math.sin(Qn*.83)),ps=Math.max(0,.8-Math.abs(Po+N0))**2,kl=Math.min(1,Ae[1]-1)*(.22*ps+.09*(1+Math.sin(1.64*Qn+Vt)));Ae[0]-=zn*Zr*kl,Ae[2]-=_a*kl}if(At!==void 0&&Ae[1]<-.1){let Qn=Math.min(1,(-.1-Ae[1])*1.95);Ae[1]+=Qn*Math.min(0,At-Ae[1]),Ae[0]+=.27*Qn*Zr,Ae[2]+=.15*Qn*_a}if(Gi){let Qn=_a?mr*mr/_a:0,Po=(Zr?Hi*Hi/Zr:0)-.09*Qn,ps=B0?yi*yi/B0:0;L[qe]=J4(zn*Po+yn*ps,zn*ps-yn*Po,Qn,pr)}if(Tt==="sill"){let Qn=Math.max(0,Math.min(1,(yi+.14)/.55)),Po=Qn*Qn*(3-2*Qn),ps=.017*Math.sin(8*z+6*Ae[2])+.011*Math.sin(5*Ae[0]-2.1*Ae[2]),Uf=Math.max(0,Math.min(1,Math.abs(Ae[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*Ae[0]+Vt)+N0),Of=j+1.82*je[qe][2]+.03*Zr+.046*Math.sin(5*Ae[0]+Vt)+.67*Uf,W2=-Of-3.91+.287*Math.sin(2.86*Ae[0])+.172*Math.cos(4.8*Ae[0]+Vt)+.173*Math.min(1,Math.abs(Ae[0]+.72)),Dl=Math.max(0,Math.min(1,W2/.97)),q2=.283+.09*Math.sin(3*z+Ae[2])+.164*Math.cos(1.97*Ae[0]+Vt)+.63*N0,X2=Dl*Dl*(3-2*Dl)*Math.max(.103,q2),j2=Js+ps+.025*(yi-1)+Uf+X2;Ae[1]+=(j2-Ae[1])*Po,Ae[2]+=(Of-Ae[2])*Po}}if(Xt&&!du(x,R,ze.length,w))return;if(C){C(R,ze.length,De);return}k(De.length*8);let Sa=g&&ct===0?.01:ct,Ll=g?-$t:$t;for(let qe=0;qe<De.length;qe+=3){let Hi=De[qe],yi=De[qe+1],mr=De[qe+2];N(R[Hi],R[yi],R[mr],Sa,Gi?L[Hi]:Ll,Gi?L[yi]:Ll,Gi?L[mr]:Ll)}It()}B([-40,-n.depth,-40],[-40,-n.depth,54],[40,-n.depth,54],0,1,E2),B([-40,-n.depth,-40],[40,-n.depth,54],[40,-n.depth,-40],0,1,E2),S&&Lp(n,B,p);let O=T1(n),G=p?156:336,K=z=>Array.from({length:A1},(q,j)=>O(ds*z/G,j));if(!f&&!S){let z=K(0);for(let q=1;q<=G;q++){let j=K(q);for(let Z=1;Z<j.length;Z++)B(z[Z-1],z[Z],j[Z],0,.8),B(j[Z],j[Z-1],z[Z-1],0,.8);z=j}}let Q=y;M&&!M.indoor&&!f&&n.region==="Power station"&&Wu(n,B);let it=n.cityBasin>0?0:y;for(let z=0;z<10;z++){let q=-6.4+z*1.17,j=n.riverEnabled?.96:0,Z=n.region==="Power station"?2:0,ot=!n.riverEnabled&&!Z;F(q,2.45-j,-5.7-Z,1.35,3.26+s()*.38,2.25,.31,0,.04,ot?"abutment":void 0,-n.depth-.18),F(q,Js-.75-j-s()*.23,-4.86-Z,1.05,.75,1.62,.44,0,.07,ot?"sill":void 0)}for(let z=0;z<28;z++){let q=s()*12-6.8,j=-2.95-s()*.65;F(q,s()*1.1-.3,j,.55+s(),.55+s()*1.25,.35+s()*.65)}for(let z of[-1,1]){for(let q=0;q<54;q++){let j=s()*25-12,Z=z*(6.4+s()*4.5+Math.sin(j*.56)*1.1)-.6,ot=(j<0?6.2:2.2)+s()*5+Math.max(0,-j*.37),dt=h?Math.max(.12,.45-.04*j):c===5?.6:1,lt=n.rockHeight*(c>=6?1.4+2.1*s():c===4?2+s()*12:dt*ot),ct=n.rockWidth*(c===4?.56:1+s()*1.8),pt=Z*(h?1.2:1)+(n.riverEnabled&&j<-2?3.2*z:0);F(pt,lt/2-1,j,ct,lt/2+1,c===4?.72:1.2+s(),c===4?.28:.42,0,(s()-.5)*.28+n.rockTilt*z*.45)}for(let q=0;q<78;q++){let j=s()*15-4,Z=z*(4.8+s()*2.4+Math.sin(j*.67)*.8)-.55,ot=s()*1.6+.22,dt=s()*ot*1.35;F(Z,dt*.34-.13,j,ot,dt,ot*.86)}for(let q=0;q<95;q++){let j=s()*12-2,Z=z*(3+s()*2+Math.sin(j*.7))-.6,ot=s()**3*.56+.06;F(Z,-.08,j,ot,ot*.72,ot*.87,.69)}}for(let z=0;z<280;z++){let q=.1+s()**2*.58,j=s()*13-7,Z=-n.depth+q*(.07+s()*.32);F(j,Z,s()*15-3,q,q*.85,q,.78)}F(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),F(2.15,.32,-1.72,.96,1.07,1.12,.62),F(-3.8,.05,6.7,1.44,.76,1.32),F(3.35,.02,5.95,1.64,.91,1.42),F(-2.72,-.1,6.32,.65,.47,.65),F(n.region==="Cavern"?3.62:1.6,n.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let z=0;z<50;z++){let q=ds*z/50,j=32+s()*24,Z=8+s()*12+Math.sin(q*6)*6;F(Math.cos(q)*j,Z*.23,Math.sin(q)*j,9,Z*.8,10,.83,4)}for(let z=0;z<25;z++){let q=s()*1.3+.2;F(s()*25-12,7+s()*6,s()*18-12,q,q*.83,q,.6,5)}for(let z of[-1,1])for(let q=0;q<60;q++){let j=s()*9.2-7.5,Z=z*(4.83+s()*1.86)-.77,ot=.35+s()*1.14,dt=s()*(h?2.4:6.95);F(Z,dt,j,ot,.48+s(),ot*1.17,.5,0,z*(s()-.22))}let ft=u&&n.riverEnabled?.95:0,_t=n.region==="Power station"?1.24:0,St=!n.riverEnabled&&!_t?"abutment":void 0;if(F(1.08,4.86-ft-_t,-3.34-_t,.65,1.55,.54,.47,0,void 0,St),F(-1.64,5.99-ft-_t,-3.46-_t,.42,.53,.49,.58,0,void 0,St),F(-3.84,.96,-3.03,.74,1.93,.81,.48),n.region==="Redwall canyon")for(let z of[-1,1])for(let q=0;q<12;q++){let j=-13+q*2.57,Z=z*(7.12+1.26*Math.sin(q*1.75+z)+Math.max(j,0)*.49),ot=Math.max(2,Math.round(n.rockHeight*(7+Math.sin(3.5+z*q*1.09)*2-Math.max(j,0)*.36)));for(let dt=0;dt<ot;dt++){let lt=(2.26-1.12*dt/ot)*n.rockWidth;F(Z+z*(.18*dt+n.rockTilt),dt*1.28-.34,j,lt,1.11,2.27,.42,0,.037*z,"foundation")}}!x&&!v&&(y1(n,B,t),zp(n,B,t),R1(n,B,t));let Nt=y,Wt=0,nt=0;if(c===3){let z=x||A,q=[];for(let j=0;j<95;j++){let Z=j/94*Math.PI,ot=8,dt=s()*2-2,lt=-.78+Math.cos(Z)*6.8,ct=Math.sin(Z)*ot+1.35,pt=.8+s()*1.8,Tt=.68+s()*1.35,At=1+s(),Mt=(s()-.5)*.6;z?F(lt,ct,dt,pt,Tt,At,.48,6,Mt):(q.push({x:lt,y:ct,rx:pt,ry:Tt,tilt:Mt}),s(),s())}Wt=y,!z&&!v&&k1(n,q,B,t,i,b.subarray(it,y)),nt=y}let gt=y;for(let z=10.7;z<n.basin-10;z+=1.36)for(let q of[-1,1]){let j=4.7+.75*Math.sin(z*.78);F(q*j,-.27,z,1.45,.66+s()*.8,1.62,.58),F(q*(j+2.2),.01,z,2.6,1.44+s()*1.3,2.55,.59)}for(let z=-5;z<=5;z++)F(z*1.25,-.35,n.basin-12.5+s(),1.7,1.16+s()*.82,1.5,.59);let U=y;if(_=!1,n.altar){let z=d,q=-.52,j=3.14;F(q,-.42,j,1.59,.67,1.25,.36,0,-.024);for(let Z=0;Z<17;Z++){let ot=ds*(Z+s()*.5)/17,dt=.23+s()*.37,lt=q+Math.cos(ot)*1.46,ct=j+Math.sin(ot)*1.21;F(lt,-.23,ct,dt,.31+s()*.23,dt*.86,.42),F(lt+.24*Math.cos(ot),-.17,ct+.24*Math.sin(ot),.19,.22,.26)}d=z,h1(n,B)}let V=d;if(n.fire){F(wn.x,-.24,wn.z,1.12,.69,1,.38,0,0);for(let z=0;z<13;z++){let q=ds*z/13;F(wn.x+Math.cos(q)*.65,.49,wn.z+Math.sin(q)*.65,.23,.17,.2,.68)}}if(d=V,!M&&n.region==="Power station"){Wu(n,B);for(let z of[-1,1])F(-.72+z*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,z*.15),F(-.72+z*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,z*.11);d=V}if(n.region==="Pyramids"&&dm(n,B,t),n.region==="Ancient ruins"){X1(n,B);for(let z=0;z<4923;z++)s()}x&&(y=U);let W=y;v&&(y=n.cityBasin>0?0:it);let et=Js+.08,H=-.72,X=-3.26;if(a0(n)&&!n.cityBasin){g=!0;let z=p?66:126,q=p?36:72,j=S?q/2:q,Z=lt=>{let ct=26*lt/z,pt=S?1+.4*Math.min(1,Math.max(0,(ct-1)/4)):1,Tt=[];for(let At=-j;At<=j;At++){let Mt=Math.abs(At)/q,Ot=Mt<.5?Mt*10:5+(Mt-.5)*32,It=H+Math.sign(At)*Ot*pt,Vt=X-ct,$t=Ga(It,Vt);Tt.push([It,$t,Vt])}return Tt},ot=Z(S?.1*z/26:0),dt=([lt,,ct])=>[lt,-n.depth-4,ct-.56];for(let lt=1;lt<ot.length&&!S;lt++){let ct=ot[lt-1],pt=ot[lt];B(ct,dt(ct),pt,0,.68),B(pt,dt(ct),dt(pt),0,.68)}for(let lt=1;lt<=z;lt++){let ct=Z(lt);for(let pt=1;pt<ct.length;pt++){let Tt=ot[pt-1],At=ot[pt],Mt=ct[pt-1],Ot=ct[pt];B(Tt,At,Mt,0,.84),B(Mt,At,Ot,0,.84)}ot=ct}if(!S)for(let lt of[-1,1]){for(let ct=0;ct<11;ct++){let pt=H+lt*(3.83+.81*ct),Tt=2.1+1.34*s();F(pt,et-Tt-s()*1.5,X,.72+s(),Tt,.69+s(),.42)}for(let ct=0;ct<(t?54:146);ct++){let pt=.09+s()**2*.72,Tt=H+lt*(2.86+s()**2*2.36);F(Tt,et-pt*.39,X-s()*23,pt,pt*.85,pt*1.22,.57)}for(let ct=0;ct<16;ct++){let pt=.65+s()*1.1,Tt=H+lt*(4.4+s()*3.14);F(Tt,et-pt*.92,X-s()*24,pt,pt*1.43,pt*1.24,.46)}}g=!1}let tt=y;Cm(n,B,t);let $=y;mf(n,B,t),Iu(n,B),$m(n,B,t),o2(n,B,t),A2(n,B,t,p,b.subarray(0,y),it),P2(n,B,t);let st=y;sm(n,B,t);let vt=lm(n,B,t),bt=y/8;function xt(){let{opening:z,bankStart:q}=n;for(let j=it;z!==1&&j<y&&(!v&&j===U&&(j=W),j===tt&&(j=bt*8),!(j>=y));j+=8){let Z=b[j],ot=b[j+2];if(Math.abs(Z)>35)continue;let dt=sr(z,q,ot);b[j]=Z*dt,Math.floor(b[j+6])===10&&(b[j+3]=b[j+3]*dt)}}function zt(){if(!T)return;let z=a.filter(({start:Z})=>b[Z+6]>=10),q=Math.max(.18,n.basin/256)*5.8,j=T.filter(({start:Z,args:[ot,dt,lt,ct,pt,Tt,,,At=0]})=>{let Mt=1.12*(ct+Math.abs(At)*pt)+.25,Ot=1.24*(Tt+.09*ct)+.25,It=Z<U?[w(lt-Ot),w(lt+Ot)]:[1],Vt=Math.min(...It.map(Xt=>Xt*(ot-Mt)))-q,$t=Math.max(...It.map(Xt=>Xt*(ot+Mt)))+q;return Z<W&&dt+1.12*(pt+Math.abs(At)*ct)>0&&z.some(Xt=>Xt.x>Vt&&Xt.x<$t&&Math.abs(Xt.z-lt)<Ot+q)});return{light:j,addFull(Z){let ot=new Float32Array(4096),dt=!1;E=P,C=(lt,ct,pt)=>{ot.length<3*ct&&(ot=new Float32Array(3*ct));for(let Tt=0;Tt<ct;Tt++)ot.set(lt[Tt],3*Tt),dt||(ot[3*Tt]=Wo(n,ot[3*Tt],ot[3*Tt+2]));Z.addIndexed(ot,pt,0,0,pt.length)};for(let lt of j)d=lt.seed,dt=lt.start>=U,F(...lt.args);C=void 0}}}let Lt,Ht,Ct=()=>({vertices:b.subarray(0,y),solidCount:bt,roots:a,stones:zt(),branches:Lt,vines:Ht,architecture:{start:tt/8,end:st/8},buildings:{parts:[[Q,it],...v?[]:[[Nt,gt],[U,W]],[tt,8*bt]].map(([z=0,q=0])=>[z/8,q/8]),city:$>tt,close:$>tt||c===3}});if(S)return n.foliage&&kp(n,B,p),Ct();if(!n.foliage)return xt(),Ct();let{blade:Ut,stem:rt}=f1(B,t),at=p?2:3,ut=(z,q,j,Z,ot,dt,lt)=>{Ut(z,q,j,Z,ot,dt,lt,.3*Z,at),Ut(z,q+2.1,.12+.32*Z+j,.48*Z,ot,dt,lt*.92,1.6*Z,at+1)};if(a0(n)&&!n.cityBasin){g=!0;let z=p?Ut:ut;for(let q of[-1,1])for(let j=0;j<(t?58:142);j++){let Z=H+q*(3.08+s()*1.4),ot=X-s()*23,dt=8+s()*.98;for(let lt=0;lt<13;lt++){let ct=Z+s()*.22,pt=ot+s()*.22,Tt=[ct,Ga(ct,pt)-.114,pt],At=y;z(Tt,s()*ds,.12+s()*.24,.16+s()*.64,.008,dt,.81);for(let Mt=At;Mt<y;Mt+=8){let Ot=b[Mt+1]-Tt[1],It=1+Math.max(0,Ot-.085);for(let Vt=3;Vt<=5;Vt++)b[Mt+Vt]=b[Mt+Vt]*It}}}g=!1}d=318271+c*8071+Math.imul(u,2654435761);for(let z=0;z<145;z++){let q=z%2===0?-1:1,j=s()*11.6-3.3,Z=q*(3.76+s()*1.35+Math.sin(j*.65)*.53)-.57;if(n.fire&&Math.hypot(wn.x-Z,wn.z-j)<1.65)continue;let ot=s()*.62-.06,dt=.45+s(),lt=t0(s()*.95,Z,j,n.plantLayout);for(let ct=0;ct<23;ct++){let pt=.38+s()*.87,Tt=s()*ds,At=y,Mt=[Z+s()*.4,ot,j+s()*.4],Ot=.095+s()*.23,It=.0045+s()*.0045,Vt=Wo(n,Mt[0],Mt[2]);if(x&&Math.abs(Vt-Pt)<x.width&&Mt[2]>x.start&&Mt[2]<x.end){if(ct%8===0)for(let $t=0;$t<21;$t++)s();continue}if(ut(Mt,Tt,Ot,pt,It,8+lt,dt),ct%8===0){let Xt=pt+.24,fe=ct%16===0;fe&&Ut(Mt,Tt,.27,Xt,.0028,8+lt,dt,0,3);for(let pe=0;pe<7;pe++){let Oe=s()-.5,ze=.12+s()*.15,De=.14+s()*.27,$e=1-.3*(1-pe/7)/Xt,In=.27*$e*(.39+.61*$e),je=[Mt[0]+In*Math.cos(Tt),ot+Xt*$e,Mt[2]+In*Math.sin(Tt)];if(fe)for(let zn of[0,1])Ut(je,Tt+pe*2.4+zn*2.8+Oe,ze*.38,De*.46,.003,9+lt,dt,.06,at)}}a.push({x:Vt,y:ot,z:Mt[2],start:At,end:y})}}if(xt(),c===5)for(let z of[-1,1])for(let q=0;q<20;q++){let j=s()*7-4.2,Z=Wo(n,z*(3.71+s()*1.58)-.73,j),ot=s()*4.65+6.13,dt=y;p1(B,[Z,0,j],ot,w(j),40*z+q,p),a.push({start:dt,end:y,x:Z,y:0,z:j});for(let lt=0;lt<312;lt++)s()}for(let z=0;z<(t?11:38);z++){d=1288+c*1237+Math.imul(u,2654435761)+Math.imul(z+1,2246822507);let q=z%2===0?-1:1,j=n.plantLayout==="Cultivated",Z=j?7.83-Math.floor(z/2)*.55+.062*s():z<4?6.32+z*.27:s()*9-2,ot=j?q*(3.73+.08*s())-.52:z<4?(q<0?-3.92:2.85)+.25*s():q*(3.27+s()*.92)-.51,dt=Wo(n,ot,Z);if(n.fire&&Math.hypot(dt-wn.x,Z-wn.z)<2)continue;let lt=Math.max(.16,n.basin/256)*4.23;if(x&&Math.abs(dt-Pt)<x.width-lt&&Z>x.start+lt&&Z<x.end-lt)continue;let ct=z<4?.43:.04+s()*.51,pt=10+(z<4?z*.11+.02:t0(s(),dt,Z,n.plantLayout)),Tt=z<4?1.55+s()*.35:.92+s()*.89,At=y;if(I=[dt,ct,Z],n.hempForm!=="Classic fans"){b1(n.hempForm,I,pt,Tt,s,B,Ut,t),a.push({x:dt,y:ct,z:Z,start:At,end:y});continue}let Mt=t?16:28;rt(I,Tt,.013,pt,Mt,.19);let Ot=s()*ds;for(let It=0;It<Mt;It++){let Vt=It/Mt,$t=Ot+It*2.4,Xt=[dt,ct+Tt*(.19+Vt*.81),Z],fe=.13+(1-Vt)*.31,pe=.05+s()*.14;Ut(Xt,$t,fe,pe,.005,pt,.6,.06);let Oe=[dt+fe*Math.cos($t),Xt[1]+pe,Z+fe*Math.sin($t)],ze=(.25+s()*.22)*(1.3-.48*Vt);for(let De=-3;De<=3;De++){let $e=1-Math.abs(De)*.192;Ut(Oe,$t+De*.41,ze*$e,ze*$e*(Vt*.54-.47),.029*$e,pt,.54+s()*.53,.25+.2*$e*ze,t?4:8)}}a.push({x:dt,y:ct,z:Z,start:At,end:y})}if(Uc(n)||Lc(n)){let z=new Nc,q=[];if(Lc(n)&&(Lt=u1(dp(b.subarray(0,bt*8),n,t),t,z)),Uc(n)){let j=b.subarray(0,tt);Wt<nt&&(j=new Float32Array(tt-nt+Wt),j.set(b.subarray(0,Wt)),j.set(b.subarray(nt,tt),Wt)),q.push(...Oc(j,n,t,z)),Wt<nt&&q.push(...Oc(b.subarray(Wt,nt),n,t,z,!0));let Z=(bt-vt)*8;st<Z&&q.push(...Oc(b.subarray(st,Z),n,t,z))}Ht=z.finish(q)}return Ct()}function L2(n,t,e){let i=[],r=vu(Mu());for(let{x:c,z:a,start:l,end:h}of t){let u=n[l+6],d=Math.floor(u);if(d<8||d>10)continue;let s=-1/0,f=0;for(let p=l;p<h;p+=24)s=Math.max(s,n[p+1]),f=Math.max(f,Math.hypot(n[p]-c,n[p+2]-a));i.push({x:c,z:a,top:s,wide:f,kind:d===10?"hemp":"grass",from:u-d})}let{values:o}=e;for(let{plant:c,start:a,first:l,instances:h}of e.draws)if(c){let{min:u,max:d}=r.get(a),s=.25*(d.x-u.x+d.z-u.z);for(let f=16*l;f<16*(l+h);f+=16){let p=Math.hypot(o[f],o[f+4],o[f+8]),m=o[f+13];i.push({x:o[f+3],z:o[f+11],top:o[f+7]+p*d.y,wide:p*s,kind:m<0?"foreground":"shrubs",from:Math.abs(m)})}}return i}function K4(n,t,e,i){if(!i.parts.some(([o,c])=>c>o))return new qo(i,{cells:void 0});let r=Wc(wu(n));return new qo(i,()=>Xc(e,kf(r,t,void 0,!0).vertices,i))}function I2(n,t=!1,e,i=!1){let{vertices:r,solidCount:o,roots:c,architecture:a,buildings:l,branches:h,vines:u,stones:d}=kf(n,t,e,i),s=new Yc(r,d?0:o,n.basin,n.depth,n.space==="Gorge"),f=d?Up(s,r,o,d):s;s.branches=h,s.vines=u;let p=Kp(n,s);s.twin=void 0,s.solid=r1(s,r,o);let m=R2(r,c,s,n,f);s.plants=L2(m,c,p);let b=m.length/8,y=[];for(let x=c.length-1;x>=0;x--){let M=c[x],v=m[M.start+6];if(Math.floor(v)!==10)break;let S=M.start/8,_=M.end/8;_===b&&(b=S),y.push({first:S,end:_,threshold:v-10})}i?n.palms>=1?s.buildings=new qo(l,{cells:Xc(s,m,l)}):s.buildings=K4(n,t,s,l):s.buildings=new qo(l,()=>Xc(s,m,l));let g=s1(m,a.start);return{vertices:m,solidCount:o,withoutHemp:b,hemp:y.reverse(),architecture:{...a,bounds:g},buildings:l,terrain:s,field:p}}var ye=(n,t,e)=>n+(t-n)*e,Yr=(n,t=0,e=1)=>n<t?t:n>e?e:n;function Ma(n){let t=n,e=()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296);return{rnd:e,rand:(i,r)=>i+(r-i)*e(),choose:i=>i[Math.floor(e()*i.length)],reseed:i=>{t=i}}}var $4=(({rnd:n})=>Float32Array.from({length:4096},()=>n()*2-1))(Ma(76));function k2(n,t){let e=Math.floor(n),i=Math.floor(t),r=e+i*97,o=n-e,c=t-i;o=o*o*(3-2*o),c=c*c*(3-2*c);let a=l=>$4[l&4095];return ye(ye(a(r),a(r+1),o),ye(a(r+97),a(r+98),o),c)}var Rl=(n,t=1)=>`rgb(${n.map(e=>Math.round(Yr(e*t,0,255))).join()})`,D2=(n,t,e)=>[ye(n[0],t[0],e),ye(n[1],t[1],e),ye(n[2],t[2],e)],Df=(n,t)=>.5+.5*k2(n,t),F2=[148,132,118],Q4=[178,84,56],tv=[38,16,11],ev=[84,104,46],nv={"Coast redwood":[[118,134,82],[70,92,56],[42,62,42],[24,38,30]],"Giant sequoia":[[134,150,96],[84,110,72],[48,72,54],[26,42,36]]},B2=({girth:n,flare:t})=>n/2*(.92+.64*t);function U2({kind:n,height:t,girth:e,lean:i,flare:r}){let o=n==="Giant sequoia";return{axis:c=>{let a=c/t;return .07*i*t*a**1.5+.35*Math.sin(5*a)*a},radius:c=>{let a=Yr(1-c/t);return e/2*((o?.8*a**.52:.86*a**.8)+.06*a**.3+r*(.52*Math.exp(-c/2.2)+.12*Math.exp(-c/9)))}}}var iv={"Coast redwood":n=>1.12*Yr(n/.16)**.7*(1-n)**.62+.07,"Giant sequoia":n=>1.1*Yr(n/.2)**.6*(1-n**4)**.7+.05};function rv({kind:n,height:t,limbs:e,crown:i},r,{rnd:o},c){let a=t*e,l=r*(t/100)**.8,h=[];for(let u=Math.round(230*Math.sqrt(t/100)*(.55+.45*i));u>0;u--){let d=o()**.9,s=ye(a,t,d),f=2*Math.PI*o();h.push({z:s,right:Math.cos(f),near:Math.sin(f),length:Math.max(.5,l*iv[n](d)*(.4+.9*Df(s*.16,c))*ye(.55,1.25,o())),rise:ye(-.42,.1,o())+.8*d**3})}return h.sort((u,d)=>u.near-d.near)}function N2({c:n,x:t,y:e,scale:i},r,o,{rnd:c}){let{axis:a,radius:l}=U2(o),{z:h,length:u,right:d,near:s,rise:f}=r,p=.5+.5*s,m=d<0?-1:1,b=a(h)+.8*d*l(h),y=o.kind==="Giant sequoia",g=M=>[t+i*(b+d*u*M),e-i*(h+Math.sin(f)*u*M-.13*u*M*M+(y?.16:.09)*u*M**3)];n.lineCap="round",n.strokeStyle=Rl(y?[104,58,40]:[74,48,36],ye(.55,1,p)),n.lineWidth=Math.max(.5,i*(.03+(y?.028:.018)*u)),n.beginPath();for(let M=0;M<1.01;M+=.2)n.lineTo(...g(M));n.stroke();let x=nv[o.kind];for(let M=Math.round((10+13*u)*(.35+.65*o.crown)*ye(1,1.5,p)*Yr(i/6,.5,2.2));M>0;M--){let v=y?ye(.4,1.04,c()**.7):ye(.12,1.04,c()**.8),[S,_]=g(v),w=.3+.2*u*(1-.6*v),A=c()**1.3*w*1.15,P=S+i*(.8*w*(2*c()-1)+.4*d*c()),E=_+i*(A-(y?.35*w:.1)),T=Yr(.62-.58*A/w-.22*d+.5*(c()-.5))*ye(.45,1,p),C=i*ye(.28,.72,c()),R=y?ye(-2.2,2.2,c()):ye(.2,1.25,c())*m;n.strokeStyle=Rl(T>.55?x[0]:T>.3?x[1]:T>.14?x[2]:x[3],ye(.85,1.15,c())),n.lineWidth=Math.max(.55,i*ye(.07,.14,c())),n.beginPath(),n.moveTo(P,E),n.quadraticCurveTo(P+.6*Math.sin(R)*C,E+.1*C,P+Math.sin(R)*C,E+.8*Math.cos(R)*C),n.stroke()}}function*O2({c:n,x:t,y:e,scale:i},r,{rnd:o},c,{fine:a=1,alone:l=!1}={}){let{axis:h,radius:u}=U2(r),{height:d,girth:s,color:f,moss:p,bark:m,hollow:b}=r,y=(v,S)=>t+i*(h(v)+u(v)*S),g=v=>e-i*v,x=()=>{n.beginPath();for(let v of[-1,1])for(let S=0;S<=140;S++){let _=d*(v<0?S:140-S)/140;n.lineTo(y(_,v),g(_))}n.closePath()};n.save(),x(),l||n.clip();let M=D2(F2,Q4,f);n.fillStyle=Rl(M,.66),n.fillRect(t-40*i,g(d),80*i,d*i+4);for(let v=Math.round(30*s*i*a);v>0;v--){let S=2*o()-1,_=d*o()**1.5,w=ye(1.5,9,o()),A=Yr(.95-.78*(S+.35)**2-(S>.3?.18:0)),P=.7*Yr(1.6*Df(_*.06,2*S+c)-.72),E=o()<.12+.25*m,T=!E&&o()<.8*p*Math.exp(-_/9);n.globalAlpha=E?.75:.8,n.strokeStyle=Rl(E?tv:T?ev:D2(M,F2,P),ye(.32,1.12,A)*ye(.85,1.15,o())),n.lineWidth=i*s*ye(.012,.034,o())/a+.2,n.beginPath();for(let C=0;C<=5;C++){let R=_+w*C/5;n.lineTo(y(R,S+.03*Math.sin(1.3*R+v)),g(R))}n.stroke(),v%80===0&&(yield)}if(n.globalAlpha=1,b){let v=i*ye(1.5,7,b),S=i*s*ye(.1,.21,b),_=t+.1*i*s;n.fillStyle="#0b0a09",n.beginPath(),n.moveTo(_-S,e+4),n.bezierCurveTo(_-.9*S,e-.5*v,_-.35*S,e-.8*v,_+.1*S,e-v),n.bezierCurveTo(_+.35*S,e-.6*v,_+.8*S,e-.4*v,_+S,e+4),n.fill()}l&&(n.globalCompositeOperation="destination-in",x(),n.fill()),n.restore()}function*Ff(n,t,{seed:e=5,spread:i=8.4}={}){let r=Ma(e*7919),o=rv(t,i,r,e),c=o.findIndex(a=>a.near>-.05);for(let a of o.slice(0,c))N2(n,a,t,r),yield;yield*O2(n,t,r,e);for(let a of o.slice(c))N2(n,a,t,r),yield}var z2=(n,t,e)=>O2(n,{...t,height:1.45*e,moss:.3*t.moss},Ma(5*7919),5,{fine:3,alone:!0});function*V2({c:n,x:t,y:e,scale:i}){let{rnd:r}=Ma(4),o=6,c=4.2,a=s=>t+i*s,l=s=>e-i*s,h=(s,f)=>{n.fillStyle=f,n.beginPath();for(let[p,m]of s)n.lineTo(a(p),l(m));n.fill()},u=(s,f,p,m,b)=>{let y=()=>.75*(r()-.5),g=ye(.16,.36,r()),x=[s+y(),m+y()],M=[f+y(),m+y()],v=[s+y(),p],S=[f+y(),p];h([x,M,S,v],b?"#4a5550":"#69756d"),h([x,M,[M[0],M[1]-g],[x[0],x[1]-g]],b?"#6b7a56":"#8d9b70"),h([[ye(x[0],M[0],.72),x[1]-g],[M[0],M[1]-g],S,[ye(v[0],S[0],.72),p]],"#0d15124d")};for(let s of[-1,1])for(let f=o*1.02;f>0;){let p=Math.min(f,ye(1.3,2.9,r())),m=c*(.82+.34*(1.25-f/o)+.3*r());for(let b=.43*c;b<m;){let y=b+ye(1.1,2.4,r()),g=Math.min(m,y);u(s<0?-g:b,s<0?-b:g,Math.max(0,f-p-.5),f,s>0),b=y}f-=p,yield}let d=.98*o;h([[-.46*c,d],[.46*c,d],[.56*c,0],[-.56*c,0]],"#c9d6d6"),n.lineCap="round",n.lineWidth=Math.max(.35,.11*i);for(let s=0;s<170;s++){let f=.46*c*(2*r()-1),p=r(),m=o*(.98-p);n.strokeStyle=r()<.7?"#ffffff":"#93a9ab",n.beginPath(),n.moveTo(a(f*(1+.2*p)),l(m)),n.lineTo(a(f*(1.03+.2*p)),l(Math.max(0,m-ye(.5,1.8,r())))),n.stroke()}n.fillStyle="#ffffff8c";for(let s=0;s<40;s++)n.beginPath(),n.arc(a(.72*c*(r()+r()-1)),l(1.1*r()**2),i*ye(.12,.38,r()),0,7),n.fill()}function*Nf({c:n,x:t,y:e,scale:i},r,o){let{rnd:c}=Ma(12);n.lineCap="round",n.lineWidth=Math.max(.6,.1*i);for(let a=Math.round(.9*r*o);a>0;a--){let l=t+r*c(),h=5+5*c(),u=ye(.5,1.5,c())*i*(.5+.7*Df(l*.03,8));for(let d=0;d<h;d++){let s=ye(-1.25,1.25,d/h+.1*c()),f=u*ye(.7,1.1,c()),p=c();n.strokeStyle=p<.3?"#26352a":p<.7?"#3f5a38":"#6c8550",n.beginPath(),n.moveTo(l,e+1),n.quadraticCurveTo(l+.5*Math.sin(s)*f,e-.9*f,l+1.1*Math.sin(s)*f,e-.75*Math.cos(s)*f),n.stroke()}a%10===0&&(yield)}}function*G2({width:n,height:t,density:e,subject:i}){let r=new OffscreenCanvas(Math.round(n*e),Math.round(t*e)),o=r.getContext("2d",{willReadFrequently:!0});if(!o)throw Error("No canvas");o.scale(e,e);for(let c of ov(o,n,t,i))yield o.getImageData(0,0,1,1);return o.getImageData(0,0,1,1),r}function*ov(n,t,e,i){if(i.of==="foot"){let{look:o,ferns:c}=i,a=.93*e,l=Math.min(.47*t/B2(o),.1*e);yield*z2({c:n,x:.5*t,y:a,scale:l},o,a/l),Bf(n,t,a,[[0,"#c3cbc6e0"],[.7,"#a9b5af30"],[1,"#a9b5af00"]]),n.globalCompositeOperation="source-over",n.fillStyle="#26352a",n.fillRect(0,a-2,t,e);for(let h of[.02,.35,.68,1])yield*Nf({c:n,x:-9*h,y:a+h*(e-a),scale:(.35+.3*h)*l},t+18,.16*c);return}let r={c:n,x:0,y:e,scale:i.scale};i.of==="falls"?yield*V2({...r,x:t/2}):i.of==="ferns"?yield*Nf(r,t,i.amount):i.of==="tree"?(yield*Ff({...r,x:i.at},i.look,{spread:Math.min(8.4,Math.max(4,i.room/1.9))}),Bf(n,t,.42*e,[[0,"#e4e9e6c0"],[1,"#d3dad600"]])):(yield*Ff({...r,x:i.at},i.look,{seed:i.seed}),n.globalAlpha=i.fog,Bf(n,t,e,[[0,"#cdd5d1"]]))}function Bf(n,t,e,i){let r=n.createLinearGradient(0,0,0,e);for(let o of i)r.addColorStop(...o);n.globalCompositeOperation="source-atop",n.fillStyle=r,n.fillRect(0,0,t,e)}var H2;self.onmessage=({data:n})=>{if("leave"in n)return self.close();if("scans"in n)return Jp(n.scans);if("deer"in n){let d=Vd(n.deer);self.postMessage({key:n.key,skin:d},{transfer:[d.vertices,d.indices.buffer,...d.hairs?[d.hairs]:[]]});return}if("drawing"in n){let d=G2(n.drawing),s=d.next();for(;!s.done;)s=d.next();let f=s.value.transferToImageBitmap();self.postMessage(f,{transfer:[f]});return}let{vertices:t,solidCount:e,withoutHemp:i,hemp:r,architecture:o,buildings:c,terrain:a,field:l}=I2(n.settings,n.miniature,H2,n.compact);H2=n.compact?void 0:new Float32Array(t.buffer);let h=n.compact?t:t.slice(),u=n.settings.palms>=1?{cells:a.buildings?.space}:void 0;self.postMessage({id:n.id,vertices:h,solidCount:e,withoutHemp:i,hemp:r,architecture:o,heights:a.heights,face:a.face,footing:a.footing,solid:a.solid,buildings:c,built:u,plants:a.plants,branches:a.branches,vines:a.vines,field:l},{transfer:[h.buffer,o.bounds.buffer,a.heights.buffer,l.values.buffer,...a.vines?[a.vines.data]:[],...[a.face,a.footing,a.solid,u?.cells].flatMap(d=>d?[d.buffer]:[])]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
