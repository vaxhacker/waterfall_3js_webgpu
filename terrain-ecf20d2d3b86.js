"use strict";(()=>{var K1=Object.create;var mu=Object.defineProperty;var $1=Object.getOwnPropertyDescriptor;var Q1=Object.getOwnPropertyNames;var tm=Object.getPrototypeOf,em=Object.prototype.hasOwnProperty;var nm=(n,t)=>()=>{try{return t||n((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var im=(n,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of Q1(t))!em.call(n,r)&&r!==e&&mu(n,r,{get:()=>t[r],enumerable:!(i=$1(t,r))||i.enumerable});return n};var rm=(n,t,e)=>(e=n!=null?K1(tm(n)):{},im(t||!n||!n.__esModule?mu(e,"default",{value:n,enumerable:!0}):e,n));var ed=nm(()=>{"use strict"});var Lu=1;var ku=3;var Xc=0,Yc=1,jc=2,Zc=3,Jc=4,Kc=5,$c=6,Qc=7,Du=0,Fu=1,Nu=2;var fl=1,dl=2,pl=3,ml=4,gl=5,bl=6,xl=7;var yl=300;var Uu=302;var tl=1e3,Qo=1001,el=1002;var Bu=1006;var Ou=1008;var zu=1009;var Vu=1015;var Hu=1023;var ea=2300,o0=2301,i0=2302,nl=2303,il=2400,rl=2401,sl=2402;var Ml="",gi="srgb",ol="srgb-linear",al="linear",r0="srgb";var Gu=35044;var ta=2e3,a0=2001;function sm(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function om(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function cl(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var gu={},c0=null;function Wu(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function rn(...n){n=Wu(n);let t="THREE."+n.shift();if(c0)c0("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function Be(...n){n=Wu(n);let t="THREE."+n.shift();if(c0)c0("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function s0(...n){let t=n.join(" ");t in gu||(gu[t]=!0,rn(...n))}var am={[Xc]:Xc,[jc]:$c,[Jc]:Jc,[Zc]:Kc,[Yc]:Yc,[$c]:jc,[Qc]:Qc,[Kc]:Zc},ls=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let s=r.indexOf(e);s!==-1&&r.splice(s,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let s=0,a=r.length;s<a;s++)r[s].call(this,t);t.target=null}}},Rn=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var YM=Math.PI/180,cm=180/Math.PI;function E0(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Rn[n&255]+Rn[n>>8&255]+Rn[n>>16&255]+Rn[n>>24&255]+"-"+Rn[t&255]+Rn[t>>8&255]+"-"+Rn[t>>16&15|64]+Rn[t>>24&255]+"-"+Rn[e&63|128]+Rn[e>>8&255]+"-"+Rn[e>>16&255]+Rn[e>>24&255]+Rn[i&255]+Rn[i>>8&255]+Rn[i>>16&255]+Rn[i>>24&255]).toLowerCase()}function oe(n,t,e){return Math.max(t,Math.min(e,n))}function lm(n,t){return(n%t+t)%t}function kc(n,t,e){return(1-e)*n+e*t}function vl(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function hm(n,t){if(t.constructor===Float32Array)return n;let e=vl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function um(n,t){if(t.constructor===Float32Array)return n;let e=vl(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}var sn=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=oe(this.x,t.x,e.x),this.y=oe(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=oe(this.x,t,e),this.y=oe(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(oe(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(oe(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),s=this.x-t.x,a=this.y-t.y;return this.x=s*i-a*r+t.x,this.y=s*r+a*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},sr=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,s,a,o){let l=i[r+0],h=i[r+1],u=i[r+2],f=i[r+3],c=s[a+0],d=s[a+1],p=s[a+2],m=s[a+3];if(f!==m||l!==c||h!==d||u!==p){let b=l*c+h*d+u*p+f*m;b<0&&(c=-c,d=-d,p=-p,m=-m,b=-b);let x=1-o;if(b<.9995){let g=Math.acos(b),y=Math.sin(g);x=Math.sin(x*g)/y,o=Math.sin(o*g)/y,l=l*x+c*o,h=h*x+d*o,u=u*x+p*o,f=f*x+m*o}else{l=l*x+c*o,h=h*x+d*o,u=u*x+p*o,f=f*x+m*o;let g=1/Math.sqrt(l*l+h*h+u*u+f*f);l*=g,h*=g,u*=g,f*=g}}t[e]=l,t[e+1]=h,t[e+2]=u,t[e+3]=f}static multiplyQuaternionsFlat(t,e,i,r,s,a){let o=i[r],l=i[r+1],h=i[r+2],u=i[r+3],f=s[a],c=s[a+1],d=s[a+2],p=s[a+3];return t[e]=o*p+u*f+l*d-h*c,t[e+1]=l*p+u*c+h*f-o*d,t[e+2]=h*p+u*d+o*c-l*f,t[e+3]=u*p-o*f-l*c-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,s=t._z,a=t._order,o=Math.cos,l=Math.sin,h=o(i/2),u=o(r/2),f=o(s/2),c=l(i/2),d=l(r/2),p=l(s/2);switch(a){case"XYZ":this._x=c*u*f+h*d*p,this._y=h*d*f-c*u*p,this._z=h*u*p+c*d*f,this._w=h*u*f-c*d*p;break;case"YXZ":this._x=c*u*f+h*d*p,this._y=h*d*f-c*u*p,this._z=h*u*p-c*d*f,this._w=h*u*f+c*d*p;break;case"ZXY":this._x=c*u*f-h*d*p,this._y=h*d*f+c*u*p,this._z=h*u*p+c*d*f,this._w=h*u*f-c*d*p;break;case"ZYX":this._x=c*u*f-h*d*p,this._y=h*d*f+c*u*p,this._z=h*u*p-c*d*f,this._w=h*u*f+c*d*p;break;case"YZX":this._x=c*u*f+h*d*p,this._y=h*d*f+c*u*p,this._z=h*u*p-c*d*f,this._w=h*u*f-c*d*p;break;case"XZY":this._x=c*u*f-h*d*p,this._y=h*d*f-c*u*p,this._z=h*u*p+c*d*f,this._w=h*u*f+c*d*p;break;default:rn("Quaternion: .setFromEuler() encountered an unknown order: "+a)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],s=e[8],a=e[1],o=e[5],l=e[9],h=e[2],u=e[6],f=e[10],c=i+o+f;if(c>0){let d=.5/Math.sqrt(c+1);this._w=.25/d,this._x=(u-l)*d,this._y=(s-h)*d,this._z=(a-r)*d}else if(i>o&&i>f){let d=2*Math.sqrt(1+i-o-f);this._w=(u-l)/d,this._x=.25*d,this._y=(r+a)/d,this._z=(s+h)/d}else if(o>f){let d=2*Math.sqrt(1+o-i-f);this._w=(s-h)/d,this._x=(r+a)/d,this._y=.25*d,this._z=(l+u)/d}else{let d=2*Math.sqrt(1+f-i-o);this._w=(a-r)/d,this._x=(s+h)/d,this._y=(l+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(oe(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,s=t._z,a=t._w,o=e._x,l=e._y,h=e._z,u=e._w;return this._x=i*u+a*o+r*h-s*l,this._y=r*u+a*l+s*o-i*h,this._z=s*u+a*h+i*l-r*o,this._w=a*u-i*o-r*l-s*h,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,s=t._z,a=t._w,o=this.dot(t);o<0&&(i=-i,r=-r,s=-s,a=-a,o=-o);let l=1-e;if(o<.9995){let h=Math.acos(o),u=Math.sin(h);l=Math.sin(l*h)/u,e=Math.sin(e*h)/u,this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+s*e,this._w=this._w*l+a*e,this._onChangeCallback()}else this._x=this._x*l+i*e,this._y=this._y*l+r*e,this._z=this._z*l+s*e,this._w=this._w*l+a*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),s*Math.sin(e),s*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Z=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(bu.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(bu.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,s=t.elements;return this.x=s[0]*e+s[3]*i+s[6]*r,this.y=s[1]*e+s[4]*i+s[7]*r,this.z=s[2]*e+s[5]*i+s[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,s=t.elements,a=1/(s[3]*e+s[7]*i+s[11]*r+s[15]);return this.x=(s[0]*e+s[4]*i+s[8]*r+s[12])*a,this.y=(s[1]*e+s[5]*i+s[9]*r+s[13])*a,this.z=(s[2]*e+s[6]*i+s[10]*r+s[14])*a,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,s=t.x,a=t.y,o=t.z,l=t.w,h=2*(a*r-o*i),u=2*(o*e-s*r),f=2*(s*i-a*e);return this.x=e+l*h+a*f-o*u,this.y=i+l*u+o*h-s*f,this.z=r+l*f+s*u-a*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,s=t.elements;return this.x=s[0]*e+s[4]*i+s[8]*r,this.y=s[1]*e+s[5]*i+s[9]*r,this.z=s[2]*e+s[6]*i+s[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=oe(this.x,t.x,e.x),this.y=oe(this.y,t.y,e.y),this.z=oe(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=oe(this.x,t,e),this.y=oe(this.y,t,e),this.z=oe(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(oe(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,s=t.z,a=e.x,o=e.y,l=e.z;return this.x=r*l-s*o,this.y=s*a-i*l,this.z=i*o-r*a,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Dc.copy(this).projectOnVector(t),this.sub(Dc)}reflect(t){return this.sub(Dc.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(oe(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Dc=new Z,bu=new sr,ee=class{static{this.prototype.isMatrix3=!0}constructor(t,e,i,r,s,a,o,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,s,a,o,l,h)}set(t,e,i,r,s,a,o,l,h){let u=this.elements;return u[0]=t,u[1]=r,u[2]=o,u[3]=e,u[4]=s,u[5]=l,u[6]=i,u[7]=a,u[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,s=this.elements,a=i[0],o=i[3],l=i[6],h=i[1],u=i[4],f=i[7],c=i[2],d=i[5],p=i[8],m=r[0],b=r[3],x=r[6],g=r[1],y=r[4],v=r[7],M=r[2],S=r[5],w=r[8];return s[0]=a*m+o*g+l*M,s[3]=a*b+o*y+l*S,s[6]=a*x+o*v+l*w,s[1]=h*m+u*g+f*M,s[4]=h*b+u*y+f*S,s[7]=h*x+u*v+f*w,s[2]=c*m+d*g+p*M,s[5]=c*b+d*y+p*S,s[8]=c*x+d*v+p*w,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],s=t[3],a=t[4],o=t[5],l=t[6],h=t[7],u=t[8];return e*a*u-e*o*h-i*s*u+i*o*l+r*s*h-r*a*l}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],s=t[3],a=t[4],o=t[5],l=t[6],h=t[7],u=t[8],f=u*a-o*h,c=o*l-u*s,d=h*s-a*l,p=e*f+i*c+r*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=f*m,t[1]=(r*h-u*i)*m,t[2]=(o*i-r*a)*m,t[3]=c*m,t[4]=(u*e-r*l)*m,t[5]=(r*s-o*e)*m,t[6]=d*m,t[7]=(i*l-h*e)*m,t[8]=(a*e-i*s)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,s,a,o){let l=Math.cos(s),h=Math.sin(s);return this.set(i*l,i*h,-i*(l*a+h*o)+a+t,-r*h,r*l,-r*(-h*a+l*o)+o+e,0,0,1),this}scale(t,e){return s0("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Fc.makeScale(t,e)),this}rotate(t){return s0("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Fc.makeRotation(-t)),this}translate(t,e){return s0("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Fc.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Fc=new ee,xu=new ee().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),yu=new ee().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function fm(){let n={enabled:!0,workingColorSpace:ol,spaces:{},convert:function(r,s,a){return this.enabled===!1||s===a||!s||!a||(this.spaces[s].transfer===r0&&(r.r=ir(r.r),r.g=ir(r.g),r.b=ir(r.b)),this.spaces[s].primaries!==this.spaces[a].primaries&&(r.applyMatrix3(this.spaces[s].toXYZ),r.applyMatrix3(this.spaces[a].fromXYZ)),this.spaces[a].transfer===r0&&(r.r=to(r.r),r.g=to(r.g),r.b=to(r.b))),r},workingToColorSpace:function(r,s){return this.convert(r,this.workingColorSpace,s)},colorSpaceToWorking:function(r,s){return this.convert(r,s,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===Ml?al:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,s=this.workingColorSpace){return r.fromArray(this.spaces[s].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,s,a){return r.copy(this.spaces[a].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[ol]:{primaries:t,whitePoint:i,transfer:al,toXYZ:xu,fromXYZ:yu,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:gi},outputColorSpaceConfig:{drawingBufferColorSpace:gi}},[gi]:{primaries:t,whitePoint:i,transfer:r0,toXYZ:xu,fromXYZ:yu,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:gi}}}),n}var mi=fm();function ir(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function to(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var qs,l0=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{qs===void 0&&(qs=cl("canvas")),qs.width=t.width,qs.height=t.height;let r=qs.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=qs}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=cl("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),s=r.data;for(let a=0;a<s.length;a++)s[a]=ir(s[a]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(ir(e[i]/255)*255):e[i]=ir(e[i]);return{data:e,width:t.width,height:t.height}}else return rn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},dm=0,h0=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:dm++}),this.uuid=E0(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let s;if(Array.isArray(r)){s=[];for(let a=0,o=r.length;a<o;a++)r[a].isDataTexture?s.push(Nc(r[a].image)):s.push(Nc(r[a]))}else s=Nc(r);i.url=s}return e||(t.images[this.uuid]=i),i}};function Nc(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?l0.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(rn("Texture: Unable to serialize Texture."),{})}var pm=0,Uc=new Z,eo=class n extends ls{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=Qo,r=Qo,s=Bu,a=Ou,o=Hu,l=zu,h=n.DEFAULT_ANISOTROPY,u=Ml){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:pm++}),this.uuid=E0(),this.name="",this.source=new h0(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=s,this.minFilter=a,this.anisotropy=h,this.format=o,this.internalFormat=null,this.type=l,this.offset=new sn(0,0),this.repeat=new sn(1,1),this.center=new sn(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new ee,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Uc).x}get height(){return this.source.getSize(Uc).y}get depth(){return this.source.getSize(Uc).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){rn(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){rn(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==yl)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case tl:t.x=t.x-Math.floor(t.x);break;case Qo:t.x=t.x<0?0:1;break;case el:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case tl:t.y=t.y-Math.floor(t.y);break;case Qo:t.y=t.y<0?0:1;break;case el:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};eo.DEFAULT_IMAGE=null;eo.DEFAULT_MAPPING=yl;eo.DEFAULT_ANISOTROPY=1;var ll=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,s=this.w,a=t.elements;return this.x=a[0]*e+a[4]*i+a[8]*r+a[12]*s,this.y=a[1]*e+a[5]*i+a[9]*r+a[13]*s,this.z=a[2]*e+a[6]*i+a[10]*r+a[14]*s,this.w=a[3]*e+a[7]*i+a[11]*r+a[15]*s,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,s,l=t.elements,h=l[0],u=l[4],f=l[8],c=l[1],d=l[5],p=l[9],m=l[2],b=l[6],x=l[10];if(Math.abs(u-c)<.01&&Math.abs(f-m)<.01&&Math.abs(p-b)<.01){if(Math.abs(u+c)<.1&&Math.abs(f+m)<.1&&Math.abs(p+b)<.1&&Math.abs(h+d+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let y=(h+1)/2,v=(d+1)/2,M=(x+1)/2,S=(u+c)/4,w=(f+m)/4,_=(p+b)/4;return y>v&&y>M?y<.01?(i=0,r=.707106781,s=.707106781):(i=Math.sqrt(y),r=S/i,s=w/i):v>M?v<.01?(i=.707106781,r=0,s=.707106781):(r=Math.sqrt(v),i=S/r,s=_/r):M<.01?(i=.707106781,r=.707106781,s=0):(s=Math.sqrt(M),i=w/s,r=_/s),this.set(i,r,s,e),this}let g=Math.sqrt((b-p)*(b-p)+(f-m)*(f-m)+(c-u)*(c-u));return Math.abs(g)<.001&&(g=1),this.x=(b-p)/g,this.y=(f-m)/g,this.z=(c-u)/g,this.w=Math.acos((h+d+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=oe(this.x,t.x,e.x),this.y=oe(this.y,t.y,e.y),this.z=oe(this.z,t.z,e.z),this.w=oe(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=oe(this.x,t,e),this.y=oe(this.y,t,e),this.z=oe(this.z,t,e),this.w=oe(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(oe(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var On=class n{static{this.prototype.isMatrix4=!0}constructor(t,e,i,r,s,a,o,l,h,u,f,c,d,p,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,s,a,o,l,h,u,f,c,d,p,m,b)}set(t,e,i,r,s,a,o,l,h,u,f,c,d,p,m,b){let x=this.elements;return x[0]=t,x[4]=e,x[8]=i,x[12]=r,x[1]=s,x[5]=a,x[9]=o,x[13]=l,x[2]=h,x[6]=u,x[10]=f,x[14]=c,x[3]=d,x[7]=p,x[11]=m,x[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/Xs.setFromMatrixColumn(t,0).length(),s=1/Xs.setFromMatrixColumn(t,1).length(),a=1/Xs.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*s,e[5]=i[5]*s,e[6]=i[6]*s,e[7]=0,e[8]=i[8]*a,e[9]=i[9]*a,e[10]=i[10]*a,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,s=t.z,a=Math.cos(i),o=Math.sin(i),l=Math.cos(r),h=Math.sin(r),u=Math.cos(s),f=Math.sin(s);if(t.order==="XYZ"){let c=a*u,d=a*f,p=o*u,m=o*f;e[0]=l*u,e[4]=-l*f,e[8]=h,e[1]=d+p*h,e[5]=c-m*h,e[9]=-o*l,e[2]=m-c*h,e[6]=p+d*h,e[10]=a*l}else if(t.order==="YXZ"){let c=l*u,d=l*f,p=h*u,m=h*f;e[0]=c+m*o,e[4]=p*o-d,e[8]=a*h,e[1]=a*f,e[5]=a*u,e[9]=-o,e[2]=d*o-p,e[6]=m+c*o,e[10]=a*l}else if(t.order==="ZXY"){let c=l*u,d=l*f,p=h*u,m=h*f;e[0]=c-m*o,e[4]=-a*f,e[8]=p+d*o,e[1]=d+p*o,e[5]=a*u,e[9]=m-c*o,e[2]=-a*h,e[6]=o,e[10]=a*l}else if(t.order==="ZYX"){let c=a*u,d=a*f,p=o*u,m=o*f;e[0]=l*u,e[4]=p*h-d,e[8]=c*h+m,e[1]=l*f,e[5]=m*h+c,e[9]=d*h-p,e[2]=-h,e[6]=o*l,e[10]=a*l}else if(t.order==="YZX"){let c=a*l,d=a*h,p=o*l,m=o*h;e[0]=l*u,e[4]=m-c*f,e[8]=p*f+d,e[1]=f,e[5]=a*u,e[9]=-o*u,e[2]=-h*u,e[6]=d*f+p,e[10]=c-m*f}else if(t.order==="XZY"){let c=a*l,d=a*h,p=o*l,m=o*h;e[0]=l*u,e[4]=-f,e[8]=h*u,e[1]=c*f+m,e[5]=a*u,e[9]=d*f-p,e[2]=p*f-d,e[6]=o*u,e[10]=m*f+c}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(mm,t,gm)}lookAt(t,e,i){let r=this.elements;return ri.subVectors(t,e),ri.lengthSq()===0&&(ri.z=1),ri.normalize(),Ir.crossVectors(i,ri),Ir.lengthSq()===0&&(Math.abs(i.z)===1?ri.x+=1e-4:ri.z+=1e-4,ri.normalize(),Ir.crossVectors(i,ri)),Ir.normalize(),Za.crossVectors(ri,Ir),r[0]=Ir.x,r[4]=Za.x,r[8]=ri.x,r[1]=Ir.y,r[5]=Za.y,r[9]=ri.y,r[2]=Ir.z,r[6]=Za.z,r[10]=ri.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,s=this.elements,a=i[0],o=i[4],l=i[8],h=i[12],u=i[1],f=i[5],c=i[9],d=i[13],p=i[2],m=i[6],b=i[10],x=i[14],g=i[3],y=i[7],v=i[11],M=i[15],S=r[0],w=r[4],_=r[8],A=r[12],P=r[1],E=r[5],T=r[9],R=r[13],C=r[2],I=r[6],L=r[10],k=r[14],D=r[3],F=r[7],B=r[11],N=r[15];return s[0]=a*S+o*P+l*C+h*D,s[4]=a*w+o*E+l*I+h*F,s[8]=a*_+o*T+l*L+h*B,s[12]=a*A+o*R+l*k+h*N,s[1]=u*S+f*P+c*C+d*D,s[5]=u*w+f*E+c*I+d*F,s[9]=u*_+f*T+c*L+d*B,s[13]=u*A+f*R+c*k+d*N,s[2]=p*S+m*P+b*C+x*D,s[6]=p*w+m*E+b*I+x*F,s[10]=p*_+m*T+b*L+x*B,s[14]=p*A+m*R+b*k+x*N,s[3]=g*S+y*P+v*C+M*D,s[7]=g*w+y*E+v*I+M*F,s[11]=g*_+y*T+v*L+M*B,s[15]=g*A+y*R+v*k+M*N,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],s=t[12],a=t[1],o=t[5],l=t[9],h=t[13],u=t[2],f=t[6],c=t[10],d=t[14],p=t[3],m=t[7],b=t[11],x=t[15],g=l*d-h*c,y=o*d-h*f,v=o*c-l*f,M=a*d-h*u,S=a*c-l*u,w=a*f-o*u;return e*(m*g-b*y+x*v)-i*(p*g-b*M+x*S)+r*(p*y-m*M+x*w)-s*(p*v-m*S+b*w)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],s=t[1],a=t[5],o=t[9],l=t[2],h=t[6],u=t[10];return e*(a*u-o*h)-i*(s*u-o*l)+r*(s*h-a*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],s=t[3],a=t[4],o=t[5],l=t[6],h=t[7],u=t[8],f=t[9],c=t[10],d=t[11],p=t[12],m=t[13],b=t[14],x=t[15],g=e*o-i*a,y=e*l-r*a,v=e*h-s*a,M=i*l-r*o,S=i*h-s*o,w=r*h-s*l,_=u*m-f*p,A=u*b-c*p,P=u*x-d*p,E=f*b-c*m,T=f*x-d*m,R=c*x-d*b,C=g*R-y*T+v*E+M*P-S*A+w*_;if(C===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let I=1/C;return t[0]=(o*R-l*T+h*E)*I,t[1]=(r*T-i*R-s*E)*I,t[2]=(m*w-b*S+x*M)*I,t[3]=(c*S-f*w-d*M)*I,t[4]=(l*P-a*R-h*A)*I,t[5]=(e*R-r*P+s*A)*I,t[6]=(b*v-p*w-x*y)*I,t[7]=(u*w-c*v+d*y)*I,t[8]=(a*T-o*P+h*_)*I,t[9]=(i*P-e*T-s*_)*I,t[10]=(p*S-m*v+x*g)*I,t[11]=(f*v-u*S-d*g)*I,t[12]=(o*A-a*E-l*_)*I,t[13]=(e*E-i*A+r*_)*I,t[14]=(m*y-p*M-b*g)*I,t[15]=(u*M-f*y+c*g)*I,this}scale(t){let e=this.elements,i=t.x,r=t.y,s=t.z;return e[0]*=i,e[4]*=r,e[8]*=s,e[1]*=i,e[5]*=r,e[9]*=s,e[2]*=i,e[6]*=r,e[10]*=s,e[3]*=i,e[7]*=r,e[11]*=s,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),s=1-i,a=t.x,o=t.y,l=t.z,h=s*a,u=s*o;return this.set(h*a+i,h*o-r*l,h*l+r*o,0,h*o+r*l,u*o+i,u*l-r*a,0,h*l-r*o,u*l+r*a,s*l*l+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,s,a){return this.set(1,i,s,0,t,1,a,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,s=e._x,a=e._y,o=e._z,l=e._w,h=s+s,u=a+a,f=o+o,c=s*h,d=s*u,p=s*f,m=a*u,b=a*f,x=o*f,g=l*h,y=l*u,v=l*f,M=i.x,S=i.y,w=i.z;return r[0]=(1-(m+x))*M,r[1]=(d+v)*M,r[2]=(p-y)*M,r[3]=0,r[4]=(d-v)*S,r[5]=(1-(c+x))*S,r[6]=(b+g)*S,r[7]=0,r[8]=(p+y)*w,r[9]=(b-g)*w,r[10]=(1-(c+m))*w,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let s=this.determinantAffine();if(s===0)return i.set(1,1,1),e.identity(),this;let a=Xs.set(r[0],r[1],r[2]).length(),o=Xs.set(r[4],r[5],r[6]).length(),l=Xs.set(r[8],r[9],r[10]).length();s<0&&(a=-a),Ri.copy(this);let h=1/a,u=1/o,f=1/l;return Ri.elements[0]*=h,Ri.elements[1]*=h,Ri.elements[2]*=h,Ri.elements[4]*=u,Ri.elements[5]*=u,Ri.elements[6]*=u,Ri.elements[8]*=f,Ri.elements[9]*=f,Ri.elements[10]*=f,e.setFromRotationMatrix(Ri),i.x=a,i.y=o,i.z=l,this}makePerspective(t,e,i,r,s,a,o=ta,l=!1){let h=this.elements,u=2*s/(e-t),f=2*s/(i-r),c=(e+t)/(e-t),d=(i+r)/(i-r),p,m;if(l)p=s/(a-s),m=a*s/(a-s);else if(o===ta)p=-(a+s)/(a-s),m=-2*a*s/(a-s);else if(o===a0)p=-a/(a-s),m=-a*s/(a-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+o);return h[0]=u,h[4]=0,h[8]=c,h[12]=0,h[1]=0,h[5]=f,h[9]=d,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,i,r,s,a,o=ta,l=!1){let h=this.elements,u=2/(e-t),f=2/(i-r),c=-(e+t)/(e-t),d=-(i+r)/(i-r),p,m;if(l)p=1/(a-s),m=a/(a-s);else if(o===ta)p=-2/(a-s),m=-(a+s)/(a-s);else if(o===a0)p=-1/(a-s),m=-s/(a-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+o);return h[0]=u,h[4]=0,h[8]=0,h[12]=c,h[1]=0,h[5]=f,h[9]=0,h[13]=d,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},Xs=new Z,Ri=new On,mm=new Z(0,0,0),gm=new Z(1,1,1),Ir=new Z,Za=new Z,ri=new Z,Mu=new On,vu=new sr,hs=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,s=r[0],a=r[4],o=r[8],l=r[1],h=r[5],u=r[9],f=r[2],c=r[6],d=r[10];switch(e){case"XYZ":this._y=Math.asin(oe(o,-1,1)),Math.abs(o)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-a,s)):(this._x=Math.atan2(c,h),this._z=0);break;case"YXZ":this._x=Math.asin(-oe(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(o,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-f,s),this._z=0);break;case"ZXY":this._x=Math.asin(oe(c,-1,1)),Math.abs(c)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-a,h)):(this._y=0,this._z=Math.atan2(l,s));break;case"ZYX":this._y=Math.asin(-oe(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(c,d),this._z=Math.atan2(l,s)):(this._x=0,this._z=Math.atan2(-a,h));break;case"YZX":this._z=Math.asin(oe(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,h),this._y=Math.atan2(-f,s)):(this._x=0,this._y=Math.atan2(o,d));break;case"XZY":this._z=Math.asin(-oe(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(c,h),this._y=Math.atan2(o,s)):(this._x=Math.atan2(-u,d),this._y=0);break;default:rn("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return Mu.makeRotationFromQuaternion(t),this.setFromRotationMatrix(Mu,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return vu.setFromEuler(this),this.setFromQuaternion(vu,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};hs.DEFAULT_ORDER="XYZ";var u0=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},bm=0,Su=new Z,Ys=new sr,er=new On,Ja=new Z,Zo=new Z,xm=new Z,ym=new sr,_u=new Z(1,0,0),wu=new Z(0,1,0),Au=new Z(0,0,1),Tu={type:"added"},Mm={type:"removed"},js={type:"childadded",child:null},Bc={type:"childremoved",child:null},us=class n extends ls{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:bm++}),this.uuid=E0(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new Z,e=new hs,i=new sr,r=new Z(1,1,1);function s(){i.setFromEuler(e,!1)}function a(){e.setFromQuaternion(i,void 0,!1)}e._onChange(s),i._onChange(a),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new On},normalMatrix:{value:new ee}}),this.matrix=new On,this.matrixWorld=new On,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new u0,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ys.setFromAxisAngle(t,e),this.quaternion.multiply(Ys),this}rotateOnWorldAxis(t,e){return Ys.setFromAxisAngle(t,e),this.quaternion.premultiply(Ys),this}rotateX(t){return this.rotateOnAxis(_u,t)}rotateY(t){return this.rotateOnAxis(wu,t)}rotateZ(t){return this.rotateOnAxis(Au,t)}translateOnAxis(t,e){return Su.copy(t).applyQuaternion(this.quaternion),this.position.add(Su.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(_u,t)}translateY(t){return this.translateOnAxis(wu,t)}translateZ(t){return this.translateOnAxis(Au,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(er.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?Ja.copy(t):Ja.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),Zo.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?er.lookAt(Zo,Ja,this.up):er.lookAt(Ja,Zo,this.up),this.quaternion.setFromRotationMatrix(er),r&&(er.extractRotation(r.matrixWorld),Ys.setFromRotationMatrix(er),this.quaternion.premultiply(Ys.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(Be("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Tu),js.child=t,this.dispatchEvent(js),js.child=null):Be("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Mm),Bc.child=t,this.dispatchEvent(Bc),Bc.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),er.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),er.multiply(t.parent.matrixWorld)),t.applyMatrix4(er),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Tu),js.child=t,this.dispatchEvent(js),js.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let a=this.children[i].getObjectByProperty(t,e);if(a!==void 0)return a}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let s=0,a=r.length;s<a;s++)r[s].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Zo,t,xm),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Zo,ym,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,s=this.matrix.elements;s[12]+=e-s[0]*e-s[4]*i-s[8]*r,s[13]+=i-s[1]*e-s[5]*i-s[9]*r,s[14]+=r-s[2]*e-s[6]*i-s[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let s=this.children;for(let a=0,o=s.length;a<o;a++)s[a].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(o=>({...o,boundingBox:o.boundingBox?o.boundingBox.toJSON():void 0,boundingSphere:o.boundingSphere?o.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(o=>({...o})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function s(o,l){return o[l.uuid]===void 0&&(o[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=s(t.geometries,this.geometry);let o=this.geometry.parameters;if(o!==void 0&&o.shapes!==void 0){let l=o.shapes;if(Array.isArray(l))for(let h=0,u=l.length;h<u;h++){let f=l[h];s(t.shapes,f)}else s(t.shapes,l)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let o=[];for(let l=0,h=this.material.length;l<h;l++)o.push(s(t.materials,this.material[l]));r.material=o}else r.material=s(t.materials,this.material);if(this.children.length>0){r.children=[];for(let o=0;o<this.children.length;o++)r.children.push(this.children[o].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let o=0;o<this.animations.length;o++){let l=this.animations[o];r.animations.push(s(t.animations,l))}}if(e){let o=a(t.geometries),l=a(t.materials),h=a(t.textures),u=a(t.images),f=a(t.shapes),c=a(t.skeletons),d=a(t.animations),p=a(t.nodes);o.length>0&&(i.geometries=o),l.length>0&&(i.materials=l),h.length>0&&(i.textures=h),u.length>0&&(i.images=u),f.length>0&&(i.shapes=f),c.length>0&&(i.skeletons=c),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=r,i;function a(o){let l=[];for(let h in o){let u=o[h];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};us.DEFAULT_UP=new Z(0,1,0);us.DEFAULT_MATRIX_AUTO_UPDATE=!0;us.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var qu={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Lr={h:0,s:0,l:0},Ka={h:0,s:0,l:0};function Oc(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var un=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=gi){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,mi.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=mi.workingColorSpace){return this.r=t,this.g=e,this.b=i,mi.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=mi.workingColorSpace){if(t=lm(t,1),e=oe(e,0,1),i=oe(i,0,1),e===0)this.r=this.g=this.b=i;else{let s=i<=.5?i*(1+e):i+e-i*e,a=2*i-s;this.r=Oc(a,s,t+1/3),this.g=Oc(a,s,t),this.b=Oc(a,s,t-1/3)}return mi.colorSpaceToWorking(this,r),this}setStyle(t,e=gi){function i(s){s!==void 0&&parseFloat(s)<1&&rn("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let s,a=r[1],o=r[2];switch(a){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,e);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,e);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(o))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,e);break;default:rn("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let s=r[1],a=s.length;if(a===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,e);if(a===6)return this.setHex(parseInt(s,16),e);rn("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=gi){let i=qu[t.toLowerCase()];return i!==void 0?this.setHex(i,e):rn("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=ir(t.r),this.g=ir(t.g),this.b=ir(t.b),this}copyLinearToSRGB(t){return this.r=to(t.r),this.g=to(t.g),this.b=to(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=gi){return mi.workingToColorSpace(Cn.copy(this),t),Math.round(oe(Cn.r*255,0,255))*65536+Math.round(oe(Cn.g*255,0,255))*256+Math.round(oe(Cn.b*255,0,255))}getHexString(t=gi){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=mi.workingColorSpace){mi.workingToColorSpace(Cn.copy(this),e);let i=Cn.r,r=Cn.g,s=Cn.b,a=Math.max(i,r,s),o=Math.min(i,r,s),l,h,u=(o+a)/2;if(o===a)l=0,h=0;else{let f=a-o;switch(h=u<=.5?f/(a+o):f/(2-a-o),a){case i:l=(r-s)/f+(r<s?6:0);break;case r:l=(s-i)/f+2;break;case s:l=(i-r)/f+4;break}l/=6}return t.h=l,t.s=h,t.l=u,t}getRGB(t,e=mi.workingColorSpace){return mi.workingToColorSpace(Cn.copy(this),e),t.r=Cn.r,t.g=Cn.g,t.b=Cn.b,t}getStyle(t=gi){mi.workingToColorSpace(Cn.copy(this),t);let e=Cn.r,i=Cn.g,r=Cn.b;return t!==gi?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(Lr),this.setHSL(Lr.h+t,Lr.s+e,Lr.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(Lr),t.getHSL(Ka);let i=kc(Lr.h,Ka.h,e),r=kc(Lr.s,Ka.s,e),s=kc(Lr.l,Ka.l,e);return this.setHSL(i,r,s),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,s=t.elements;return this.r=s[0]*e+s[3]*i+s[6]*r,this.g=s[1]*e+s[4]*i+s[7]*r,this.b=s[2]*e+s[5]*i+s[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Cn=new un;un.NAMES=qu;var Gi=class{constructor(t=new Z(1/0,1/0,1/0),e=new Z(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(Ci.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(Ci.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=Ci.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let s=i.getAttribute("position");if(e===!0&&s!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let a=0,o=s.count;a<o;a++)t.isMesh===!0?t.getVertexPosition(a,Ci):Ci.fromBufferAttribute(s,a),Ci.applyMatrix4(t.matrixWorld),this.expandByPoint(Ci);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),$a.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),$a.copy(i.boundingBox)),$a.applyMatrix4(t.matrixWorld),this.union($a)}let r=t.children;for(let s=0,a=r.length;s<a;s++)this.expandByObject(r[s],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Ci),Ci.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Jo),Qa.subVectors(this.max,Jo),Zs.subVectors(t.a,Jo),Js.subVectors(t.b,Jo),Ks.subVectors(t.c,Jo),kr.subVectors(Js,Zs),Dr.subVectors(Ks,Js),os.subVectors(Zs,Ks);let e=[0,-kr.z,kr.y,0,-Dr.z,Dr.y,0,-os.z,os.y,kr.z,0,-kr.x,Dr.z,0,-Dr.x,os.z,0,-os.x,-kr.y,kr.x,0,-Dr.y,Dr.x,0,-os.y,os.x,0];return!zc(e,Zs,Js,Ks,Qa)||(e=[1,0,0,0,1,0,0,0,1],!zc(e,Zs,Js,Ks,Qa))?!1:(t0.crossVectors(kr,Dr),e=[t0.x,t0.y,t0.z],zc(e,Zs,Js,Ks,Qa))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Ci).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Ci).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(nr[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),nr[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),nr[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),nr[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),nr[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),nr[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),nr[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),nr[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(nr),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},nr=[new Z,new Z,new Z,new Z,new Z,new Z,new Z,new Z],Ci=new Z,$a=new Gi,Zs=new Z,Js=new Z,Ks=new Z,kr=new Z,Dr=new Z,os=new Z,Jo=new Z,Qa=new Z,t0=new Z,as=new Z;function zc(n,t,e,i,r){for(let s=0,a=n.length-3;s<=a;s+=3){as.fromArray(n,s);let o=r.x*Math.abs(as.x)+r.y*Math.abs(as.y)+r.z*Math.abs(as.z),l=t.dot(as),h=e.dot(as),u=i.dot(as);if(Math.max(-Math.max(l,h,u),Math.min(l,h,u))>o)return!1}return!0}var Ke=new Z,e0=new sn,vm=0,rr=class extends ls{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:vm++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=Gu,this.updateRanges=[],this.gpuType=Vu,this.version=0,this._normalizationScale=t!==void 0?vl(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,s=this.itemSize;r<s;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)e0.fromBufferAttribute(this,e),e0.applyMatrix3(t),this.setXY(e,e0.x,e0.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)Ke.fromBufferAttribute(this,e),Ke.applyMatrix3(t),this.setXYZ(e,Ke.x,Ke.y,Ke.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)Ke.fromBufferAttribute(this,e),Ke.applyMatrix4(t),this.setXYZ(e,Ke.x,Ke.y,Ke.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)Ke.fromBufferAttribute(this,e),Ke.applyNormalMatrix(t),this.setXYZ(e,Ke.x,Ke.y,Ke.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)Ke.fromBufferAttribute(this,e),Ke.transformDirection(t),this.setXYZ(e,Ke.x,Ke.y,Ke.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,s){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r),s=this._normalize(s)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=s,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):hm(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):um(t,this.array)}};var f0=class extends rr{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var d0=class extends rr{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var cs=class extends rr{constructor(t,e,i){super(new Float32Array(t),e,i)}},Sm=new Gi,Ko=new Z,Vc=new Z,p0=class{constructor(t=new Z,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):Sm.setFromPoints(t).getCenter(i);let r=0;for(let s=0,a=t.length;s<a;s++)r=Math.max(r,i.distanceToSquared(t[s]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Ko.subVectors(t,this.center);let e=Ko.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(Ko,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Vc.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Ko.copy(t.center).add(Vc)),this.expandByPoint(Ko.copy(t.center).sub(Vc))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},_m=0,pi=new On,Hc=new us,$s=new Z,si=new Gi,$o=new Gi,hn=new Z,m0=class n extends ls{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:_m++}),this.uuid=E0(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(sm(t)?d0:f0)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let s=new ee().getNormalMatrix(t);i.applyNormalMatrix(s),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return pi.makeRotationFromQuaternion(t),this.applyMatrix4(pi),this}rotateX(t){return pi.makeRotationX(t),this.applyMatrix4(pi),this}rotateY(t){return pi.makeRotationY(t),this.applyMatrix4(pi),this}rotateZ(t){return pi.makeRotationZ(t),this.applyMatrix4(pi),this}translate(t,e,i){return pi.makeTranslation(t,e,i),this.applyMatrix4(pi),this}scale(t,e,i){return pi.makeScale(t,e,i),this.applyMatrix4(pi),this}lookAt(t){return Hc.lookAt(t),Hc.updateMatrix(),this.applyMatrix4(Hc.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter($s).negate(),this.translate($s.x,$s.y,$s.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,s=t.length;r<s;r++){let a=t[r];i.push(a.x,a.y,a.z||0)}this.setAttribute("position",new cs(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let s=t[r];e.setXYZ(r,s.x,s.y,s.z||0)}t.length>e.count&&rn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Gi);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Be("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new Z(-1/0,-1/0,-1/0),new Z(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let s=e[i];si.setFromBufferAttribute(s),this.morphTargetsRelative?(hn.addVectors(this.boundingBox.min,si.min),this.boundingBox.expandByPoint(hn),hn.addVectors(this.boundingBox.max,si.max),this.boundingBox.expandByPoint(hn)):(this.boundingBox.expandByPoint(si.min),this.boundingBox.expandByPoint(si.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&Be('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new p0);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){Be("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new Z,1/0);return}if(t){let i=this.boundingSphere.center;if(si.setFromBufferAttribute(t),e)for(let s=0,a=e.length;s<a;s++){let o=e[s];$o.setFromBufferAttribute(o),this.morphTargetsRelative?(hn.addVectors(si.min,$o.min),si.expandByPoint(hn),hn.addVectors(si.max,$o.max),si.expandByPoint(hn)):(si.expandByPoint($o.min),si.expandByPoint($o.max))}si.getCenter(i);let r=0;for(let s=0,a=t.count;s<a;s++)hn.fromBufferAttribute(t,s),r=Math.max(r,i.distanceToSquared(hn));if(e)for(let s=0,a=e.length;s<a;s++){let o=e[s],l=this.morphTargetsRelative;for(let h=0,u=o.count;h<u;h++)hn.fromBufferAttribute(o,h),l&&($s.fromBufferAttribute(t,h),hn.add($s)),r=Math.max(r,i.distanceToSquared(hn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&Be('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){Be("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,s=e.uv,a=this.getAttribute("tangent");(a===void 0||a.count!==i.count)&&(a=new rr(new Float32Array(4*i.count),4),this.setAttribute("tangent",a));let o=[],l=[],h=new Uint8Array(i.count);for(let A=0;A<i.count;A++)o[A]=new Z,l[A]=new Z;let u=new Z,f=new Z,c=new Z,d=new sn,p=new sn,m=new sn,b=new Z,x=new Z;function g(A,P,E){h[A]=h[P]=h[E]=1,u.fromBufferAttribute(i,A),f.fromBufferAttribute(i,P),c.fromBufferAttribute(i,E),d.fromBufferAttribute(s,A),p.fromBufferAttribute(s,P),m.fromBufferAttribute(s,E),f.sub(u),c.sub(u),p.sub(d),m.sub(d);let T=1/(p.x*m.y-m.x*p.y);isFinite(T)&&(b.copy(f).multiplyScalar(m.y).addScaledVector(c,-p.y).multiplyScalar(T),x.copy(c).multiplyScalar(p.x).addScaledVector(f,-m.x).multiplyScalar(T),o[A].add(b),o[P].add(b),o[E].add(b),l[A].add(x),l[P].add(x),l[E].add(x))}let y=this.groups;y.length===0&&(y=[{start:0,count:t.count}]);for(let A=0,P=y.length;A<P;++A){let E=y[A],T=E.start,R=E.count;for(let C=T,I=T+R;C<I;C+=3)g(t.getX(C+0),t.getX(C+1),t.getX(C+2))}let v=new Z,M=new Z,S=new Z,w=new Z;function _(A){S.fromBufferAttribute(r,A),w.copy(S);let P=o[A];v.copy(P),v.sub(S.multiplyScalar(S.dot(P))).normalize(),M.crossVectors(w,P);let T=M.dot(l[A])<0?-1:1;a.setXYZW(A,v.x,v.y,v.z,T)}for(let A=0,P=i.count;A<P;++A)h[A]&&_(A);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new rr(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let c=0,d=i.count;c<d;c++)i.setXYZ(c,0,0,0);let r=new Z,s=new Z,a=new Z,o=new Z,l=new Z,h=new Z,u=new Z,f=new Z;if(t)for(let c=0,d=t.count;c<d;c+=3){let p=t.getX(c+0),m=t.getX(c+1),b=t.getX(c+2);r.fromBufferAttribute(e,p),s.fromBufferAttribute(e,m),a.fromBufferAttribute(e,b),u.subVectors(a,s),f.subVectors(r,s),u.cross(f),o.fromBufferAttribute(i,p),l.fromBufferAttribute(i,m),h.fromBufferAttribute(i,b),o.add(u),l.add(u),h.add(u),i.setXYZ(p,o.x,o.y,o.z),i.setXYZ(m,l.x,l.y,l.z),i.setXYZ(b,h.x,h.y,h.z)}else for(let c=0,d=e.count;c<d;c+=3)r.fromBufferAttribute(e,c+0),s.fromBufferAttribute(e,c+1),a.fromBufferAttribute(e,c+2),u.subVectors(a,s),f.subVectors(r,s),u.cross(f),i.setXYZ(c+0,u.x,u.y,u.z),i.setXYZ(c+1,u.x,u.y,u.z),i.setXYZ(c+2,u.x,u.y,u.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)hn.fromBufferAttribute(t,e),hn.normalize(),t.setXYZ(e,hn.x,hn.y,hn.z)}toNonIndexed(){function t(o,l){let h=o.array,u=o.itemSize,f=o.normalized,c=new h.constructor(l.length*u),d=0,p=0;for(let m=0,b=l.length;m<b;m++){o.isInterleavedBufferAttribute?d=l[m]*o.data.stride+o.offset:d=l[m]*u;for(let x=0;x<u;x++)c[p++]=h[d++]}return new rr(c,u,f)}if(this.index===null)return rn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let o in r){let l=r[o],h=t(l,i);e.setAttribute(o,h)}let s=this.morphAttributes;for(let o in s){let l=[],h=s[o];for(let u=0,f=h.length;u<f;u++){let c=h[u],d=t(c,i);l.push(d)}e.morphAttributes[o]=l}e.morphTargetsRelative=this.morphTargetsRelative;let a=this.groups;for(let o=0,l=a.length;o<l;o++){let h=a[o];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let l in i){let h=i[l];t.data.attributes[l]=h.toJSON(t.data)}let r={},s=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],u=[];for(let f=0,c=h.length;f<c;f++){let d=h[f];u.push(d.toJSON(t.data))}u.length>0&&(r[l]=u,s=!0)}s&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let a=this.groups;a.length>0&&(t.data.groups=JSON.parse(JSON.stringify(a)));let o=this.boundingSphere;return o!==null&&(t.data.boundingSphere=o.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let h in r){let u=r[h];this.setAttribute(h,u.clone(e))}let s=t.morphAttributes;for(let h in s){let u=[],f=s[h];for(let c=0,d=f.length;c<d;c++)u.push(f[c].clone(e));this.morphAttributes[h]=u}this.morphTargetsRelative=t.morphTargetsRelative;let a=t.groups;for(let h=0,u=a.length;h<u;h++){let f=a[h];this.addGroup(f.start,f.count,f.materialIndex)}let o=t.boundingBox;o!==null&&(this.boundingBox=o.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var g0=class n extends m0{constructor(t=[],e=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:r};let s=[],a=[];o(r),h(i),u(),this.setAttribute("position",new cs(s,3)),this.setAttribute("normal",new cs(s.slice(),3)),this.setAttribute("uv",new cs(a,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function o(g){let y=new Z,v=new Z,M=new Z;for(let S=0;S<e.length;S+=3)d(e[S+0],y),d(e[S+1],v),d(e[S+2],M),l(y,v,M,g)}function l(g,y,v,M){let S=M+1,w=[];for(let _=0;_<=S;_++){w[_]=[];let A=g.clone().lerp(v,_/S),P=y.clone().lerp(v,_/S),E=S-_;for(let T=0;T<=E;T++)T===0&&_===S?w[_][T]=A:w[_][T]=A.clone().lerp(P,T/E)}for(let _=0;_<S;_++)for(let A=0;A<2*(S-_)-1;A++){let P=Math.floor(A/2);A%2===0?(c(w[_][P+1]),c(w[_+1][P]),c(w[_][P])):(c(w[_][P+1]),c(w[_+1][P+1]),c(w[_+1][P]))}}function h(g){let y=new Z;for(let v=0;v<s.length;v+=3)y.x=s[v+0],y.y=s[v+1],y.z=s[v+2],y.normalize().multiplyScalar(g),s[v+0]=y.x,s[v+1]=y.y,s[v+2]=y.z}function u(){let g=new Z;for(let y=0;y<s.length;y+=3){g.x=s[y+0],g.y=s[y+1],g.z=s[y+2];let v=b(g)/2/Math.PI+.5,M=x(g)/Math.PI+.5;a.push(v,1-M)}p(),f()}function f(){for(let g=0;g<a.length;g+=6){let y=a[g+0],v=a[g+2],M=a[g+4],S=Math.max(y,v,M),w=Math.min(y,v,M);S>.9&&w<.1&&(y<.2&&(a[g+0]+=1),v<.2&&(a[g+2]+=1),M<.2&&(a[g+4]+=1))}}function c(g){s.push(g.x,g.y,g.z)}function d(g,y){let v=g*3;y.x=t[v+0],y.y=t[v+1],y.z=t[v+2]}function p(){let g=new Z,y=new Z,v=new Z,M=new Z,S=new sn,w=new sn,_=new sn;for(let A=0,P=0;A<s.length;A+=9,P+=6){g.set(s[A+0],s[A+1],s[A+2]),y.set(s[A+3],s[A+4],s[A+5]),v.set(s[A+6],s[A+7],s[A+8]),S.set(a[P+0],a[P+1]),w.set(a[P+2],a[P+3]),_.set(a[P+4],a[P+5]),M.copy(g).add(y).add(v).divideScalar(3);let E=b(M);m(S,P+0,g,E),m(w,P+2,y,E),m(_,P+4,v,E)}}function m(g,y,v,M){M<0&&g.x===1&&(a[y]=g.x-1),v.x===0&&v.z===0&&(a[y]=M/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function x(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.detail)}};var b0=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){rn("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),s=0;e.push(0);for(let a=1;a<=t;a++)i=this.getPoint(a/t),s+=i.distanceTo(r),e.push(s),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,s=i.length,a;e?a=e:a=t*i[s-1];let o=0,l=s-1,h;for(;o<=l;)if(r=Math.floor(o+(l-o)/2),h=i[r]-a,h<0)o=r+1;else if(h>0)l=r-1;else{l=r;break}if(r=l,i[r]===a)return r/(s-1);let u=i[r],c=i[r+1]-u,d=(a-u)/c;return(r+d)/(s-1)}getTangent(t,e){let r=t-1e-4,s=t+1e-4;r<0&&(r=0),s>1&&(s=1);let a=this.getPoint(r),o=this.getPoint(s),l=e||(a.isVector2?new sn:new Z);return l.copy(o).sub(a).normalize(),l}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new Z,r=[],s=[],a=[],o=new Z,l=new On;for(let d=0;d<=t;d++){let p=d/t;r[d]=this.getTangentAt(p,new Z)}s[0]=new Z,a[0]=new Z;let h=Number.MAX_VALUE,u=Math.abs(r[0].x),f=Math.abs(r[0].y),c=Math.abs(r[0].z);u<=h&&(h=u,i.set(1,0,0)),f<=h&&(h=f,i.set(0,1,0)),c<=h&&i.set(0,0,1),o.crossVectors(r[0],i).normalize(),s[0].crossVectors(r[0],o),a[0].crossVectors(r[0],s[0]);for(let d=1;d<=t;d++){if(s[d]=s[d-1].clone(),a[d]=a[d-1].clone(),o.crossVectors(r[d-1],r[d]),o.length()>Number.EPSILON){o.normalize();let p=Math.acos(oe(r[d-1].dot(r[d]),-1,1));s[d].applyMatrix4(l.makeRotationAxis(o,p))}a[d].crossVectors(r[d],s[d])}if(e===!0){let d=Math.acos(oe(s[0].dot(s[t]),-1,1));d/=t,r[0].dot(o.crossVectors(s[0],s[t]))>0&&(d=-d);for(let p=1;p<=t;p++)s[p].applyMatrix4(l.makeRotationAxis(r[p],d*p)),a[p].crossVectors(r[p],s[p])}return{tangents:r,normals:s,binormals:a}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function Sl(){let n=0,t=0,e=0,i=0;function r(s,a,o,l){n=s,t=o,e=-3*s+3*a-2*o-l,i=2*s-2*a+o+l}return{initCatmullRom:function(s,a,o,l,h){r(a,o,h*(o-s),h*(l-a))},initNonuniformCatmullRom:function(s,a,o,l,h,u,f){let c=(a-s)/h-(o-s)/(h+u)+(o-a)/u,d=(o-a)/u-(l-a)/(u+f)+(l-o)/f;c*=u,d*=u,r(a,o,c,d)},calc:function(s){let a=s*s,o=a*s;return n+t*s+e*a+i*o}}}var Pu=new Z,Eu=new Z,Gc=new Sl,Wc=new Sl,qc=new Sl,na=class extends b0{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new Z){let i=e,r=this.points,s=r.length,a=(s-(this.closed?0:1))*t,o=Math.floor(a),l=a-o;this.closed?o+=o>0?0:(Math.floor(Math.abs(o)/s)+1)*s:l===0&&o===s-1&&(o=s-2,l=1);let h,u;this.closed||o>0?h=r[(o-1)%s]:(Eu.subVectors(r[0],r[1]).add(r[0]),h=Eu);let f=r[o%s],c=r[(o+1)%s];if(this.closed||o+2<s?u=r[(o+2)%s]:(Pu.subVectors(r[s-1],r[s-2]).add(r[s-1]),u=Pu),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,p=Math.pow(h.distanceToSquared(f),d),m=Math.pow(f.distanceToSquared(c),d),b=Math.pow(c.distanceToSquared(u),d);m<1e-4&&(m=1),p<1e-4&&(p=m),b<1e-4&&(b=m),Gc.initNonuniformCatmullRom(h.x,f.x,c.x,u.x,p,m,b),Wc.initNonuniformCatmullRom(h.y,f.y,c.y,u.y,p,m,b),qc.initNonuniformCatmullRom(h.z,f.z,c.z,u.z,p,m,b)}else this.curveType==="catmullrom"&&(Gc.initCatmullRom(h.x,f.x,c.x,u.x,this.tension),Wc.initCatmullRom(h.y,f.y,c.y,u.y,this.tension),qc.initCatmullRom(h.z,f.z,c.z,u.z,this.tension));return i.set(Gc.calc(l),Wc.calc(l),qc.calc(l)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new Z().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var ia=class n extends g0{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,s,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};function Xu(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(Ru(r))r.isRenderTargetTexture?(rn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(Ru(r[0])){let s=[];for(let a=0,o=r.length;a<o;a++)s[a]=r[a].clone();t[e][i]=s}else t[e][i]=r.slice();else t[e][i]=r}}return t}function Dn(n){let t={};for(let e=0;e<n.length;e++){let i=Xu(n[e]);for(let r in i)t[r]=i[r]}return t}function Ru(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function Qs(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function n0(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Fr=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],s=e[i-1];n:{t:{let a;e:{i:if(!(t<r)){for(let o=i+2;;){if(r===void 0){if(t<s)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===o)break;if(s=r,r=e[++i],t<r)break t}a=e.length;break e}if(!(t>=s)){let o=e[1];t<o&&(i=2,s=o);for(let l=i-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===l)break;if(r=s,s=e[--i-1],t>=s)break t}a=i,i=0;break e}break n}for(;i<a;){let o=i+a>>>1;t<e[o]?a=o:i=o+1}if(r=e[i],s=e[i-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,s,r)}return this.interpolate_(i,s,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,s=t*r;for(let a=0;a!==r;++a)e[a]=i[s+a];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},x0=class extends Fr{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:il,endingEnd:il}}intervalChanged_(t,e,i){let r=this.parameterPositions,s=t-2,a=t+1,o=r[s],l=r[a];if(o===void 0)switch(this.getSettings_().endingStart){case rl:s=t,o=2*e-i;break;case sl:s=r.length-2,o=e+r[s]-r[s+1];break;default:s=t,o=i}if(l===void 0)switch(this.getSettings_().endingEnd){case rl:a=t,l=2*i-e;break;case sl:a=1,l=i+r[1]-r[0];break;default:a=t-1,l=e}let h=(i-e)*.5,u=this.valueSize;this._weightPrev=h/(e-o),this._weightNext=h/(l-i),this._offsetPrev=s*u,this._offsetNext=a*u}interpolate_(t,e,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,h=l-o,u=this._offsetPrev,f=this._offsetNext,c=this._weightPrev,d=this._weightNext,p=(i-e)/(r-e),m=p*p,b=m*p,x=-c*b+2*c*m-c*p,g=(1+c)*b+(-1.5-2*c)*m+(-.5+c)*p+1,y=(-1-d)*b+(1.5+d)*m+.5*p,v=d*b-d*m;for(let M=0;M!==o;++M)s[M]=x*a[u+M]+g*a[h+M]+y*a[l+M]+v*a[f+M];return s}},y0=class extends Fr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,h=l-o,u=(i-e)/(r-e),f=1-u;for(let c=0;c!==o;++c)s[c]=a[h+c]*f+a[l+c]*u;return s}},M0=class extends Fr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},v0=class extends Fr{interpolate_(t,e,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=t*o,h=l-o,u=this.inTangents,f=this.outTangents;if(!u||!f){let p=(i-e)/(r-e),m=1-p;for(let b=0;b!==o;++b)s[b]=a[h+b]*m+a[l+b]*p;return s}let c=o*2,d=t-1;for(let p=0;p!==o;++p){let m=a[h+p],b=a[l+p],x=d*c+p*2,g=f[x],y=f[x+1],v=t*c+p*2,M=u[v],S=u[v+1],w=Am(i,e,g,M,r);s[p]=Yu(w,m,y,S,b)}return s}};function Yu(n,t,e,i,r){let s=1-n;return s*s*s*t+3*s*s*n*e+3*s*n*n*i+n*n*n*r}function wm(n,t,e,i,r){let s=1-n;return 3*s*s*(e-t)+6*s*n*(i-e)+3*n*n*(r-i)}function Am(n,t,e,i,r){let s=(n-t)/(r-t);for(let a=0;a<8;a++){let o=Yu(s,t,e,i,r)-n;if(Math.abs(o)<1e-10)break;let l=wm(s,t,e,i,r);if(Math.abs(l)<1e-10)break;s=Math.max(0,Math.min(1,s-o/l))}return s}var oi=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Qs(e,this.TimeBufferType),this.values=Qs(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:Qs(t.times,Array),values:Qs(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),n0(t.settings)&&(i.settings={inTangents:Qs(t.settings.inTangents,Array),outTangents:Qs(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new M0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new y0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new x0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new v0(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case ea:e=this.InterpolantFactoryMethodDiscrete;break;case o0:e=this.InterpolantFactoryMethodLinear;break;case i0:e=this.InterpolantFactoryMethodSmooth;break;case nl:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return rn("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ea;case this.InterpolantFactoryMethodLinear:return o0;case this.InterpolantFactoryMethodSmooth:return i0;case this.InterpolantFactoryMethodBezier:return nl}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t;n0(this.settings)&&(Cu(this.settings.inTangents,t),Cu(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;n0(this.settings)&&(Iu(this.settings.inTangents,t),Iu(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,s=0,a=r-1;for(;s!==r&&i[s]<t;)++s;for(;a!==-1&&i[a]>e;)--a;if(++a,s!==0||a!==r){s>=a&&(a=Math.max(a,1),s=a-1);let o=this.getValueSize();this.times=i.slice(s,a),this.values=this.values.slice(s*o,a*o)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(Be("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,s=i.length;s===0&&(Be("KeyframeTrack: Track is empty.",this),t=!1);let a=null;for(let o=0;o!==s;o++){let l=i[o];if(typeof l=="number"&&isNaN(l)){Be("KeyframeTrack: Time is not a valid number.",this,o,l),t=!1;break}if(a!==null&&a>l){Be("KeyframeTrack: Out of order keys.",this,o,l,a),t=!1;break}a=l}if(r!==void 0&&om(r))for(let o=0,l=r.length;o!==l;++o){let h=r[o];if(isNaN(h)){Be("KeyframeTrack: Value is not a valid number.",this,o,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===i0,s=t.length-1,a=1;for(let o=1;o<s;++o){let l=!1,h=t[o],u=t[o+1];if(h!==u&&(o!==1||h!==t[0]))if(r)l=!0;else{let f=o*i,c=f-i,d=f+i;for(let p=0;p!==i;++p){let m=e[f+p];if(m!==e[c+p]||m!==e[d+p]){l=!0;break}}}if(l){if(o!==a){t[a]=t[o];let f=o*i,c=a*i;for(let d=0;d!==i;++d)e[c+d]=e[f+d]}++a}}if(s>0){t[a]=t[s];for(let o=s*i,l=a*i,h=0;h!==i;++h)e[l+h]=e[o+h];++a}return a!==t.length?(this.times=t.slice(0,a),this.values=e.slice(0,a*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,n0(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function Cu(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]+=t}function Iu(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}oi.prototype.ValueTypeName="";oi.prototype.TimeBufferType=Float32Array;oi.prototype.ValueBufferType=Float32Array;oi.prototype.DefaultInterpolation=o0;var Nr=class extends oi{constructor(t,e,i){super(t,e,i)}};Nr.prototype.ValueTypeName="bool";Nr.prototype.ValueBufferType=Array;Nr.prototype.DefaultInterpolation=ea;Nr.prototype.InterpolantFactoryMethodLinear=void 0;Nr.prototype.InterpolantFactoryMethodSmooth=void 0;var S0=class extends oi{constructor(t,e,i,r){super(t,e,i,r)}};S0.prototype.ValueTypeName="color";var _0=class extends oi{constructor(t,e,i,r){super(t,e,i,r)}};_0.prototype.ValueTypeName="number";var w0=class extends Fr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let s=this.resultBuffer,a=this.sampleValues,o=this.valueSize,l=(i-e)/(r-e),h=t*o;for(let u=h+o;h!==u;h+=4)sr.slerpFlat(s,0,a,h-o,a,h,l);return s}},ra=class extends oi{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new w0(this.times,this.values,this.getValueSize(),t)}};ra.prototype.ValueTypeName="quaternion";ra.prototype.InterpolantFactoryMethodSmooth=void 0;var Ur=class extends oi{constructor(t,e,i){super(t,e,i)}};Ur.prototype.ValueTypeName="string";Ur.prototype.ValueBufferType=Array;Ur.prototype.DefaultInterpolation=ea;Ur.prototype.InterpolantFactoryMethodLinear=void 0;Ur.prototype.InterpolantFactoryMethodSmooth=void 0;var A0=class extends oi{constructor(t,e,i,r){super(t,e,i,r)}};A0.prototype.ValueTypeName="vector";var T0=class{constructor(t,e,i){let r=this,s=!1,a=0,o=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(u){o++,s===!1&&r.onStart!==void 0&&r.onStart(u,a,o),s=!0},this.itemEnd=function(u){a++,r.onProgress!==void 0&&r.onProgress(u,a,o),a===o&&(s=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(u){r.onError!==void 0&&r.onError(u)},this.resolveURL=function(u){return u=u.normalize("NFC"),l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,f){return h.push(u,f),this},this.removeHandler=function(u){let f=h.indexOf(u);return f!==-1&&h.splice(f,2),this},this.getHandler=function(u){for(let f=0,c=h.length;f<c;f+=2){let d=h[f],p=h[f+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},ju=new T0,P0=class{constructor(t){this.manager=t!==void 0?t:ju,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,s){i.load(t,r,e,s)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};P0.DEFAULT_MATERIAL_NAME="__DEFAULT";var _l="\\[\\]\\.:\\/",Tm=new RegExp("["+_l+"]","g"),wl="[^"+_l+"]",Pm="[^"+_l.replace("\\.","")+"]",Em=/((?:WC+[\/:])*)/.source.replace("WC",wl),Rm=/(WCOD+)?/.source.replace("WCOD",Pm),Cm=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",wl),Im=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",wl),Lm=new RegExp("^"+Em+Rm+Cm+Im+"$"),km=["material","materials","bones","map"],hl=class{constructor(t,e,i){let r=i||Le.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,s=i.length;r!==s;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Le=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(Tm,"")}static parseTrackName(t){let e=Lm.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let s=i.nodeName.substring(r+1);km.indexOf(s)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=s)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(s){for(let a=0;a<s.length;a++){let o=s[a];if(o.name===e||o.uuid===e)return o;let l=i(o.children);if(l)return l}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,s=i.length;r!==s;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,s=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){rn("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let h=e.objectIndex;switch(i){case"materials":if(!t.material){Be("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){Be("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){Be("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===h){h=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){Be("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){Be("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){Be("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(h!==void 0){if(t[h]===void 0){Be("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let a=t[r];if(a===void 0){let h=e.nodeName;Be("PropertyBinding: Trying to update property for track: "+h+"."+r+" but it wasn't found.",t);return}let o=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?o=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(o=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(s!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){Be("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){Be("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[s]!==void 0&&(s=t.morphTargetDictionary[s])}l=this.BindingType.ArrayElement,this.resolvedProperty=a,this.propertyIndex=s}else a.fromArray!==void 0&&a.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=a):Array.isArray(a)?(l=this.BindingType.EntireArray,this.resolvedProperty=a):this.propertyName=r;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][o]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Le.Composite=hl;Le.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Le.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Le.prototype.GetterByBindingType=[Le.prototype._getValue_direct,Le.prototype._getValue_array,Le.prototype._getValue_arrayElement,Le.prototype._getValue_toArray];Le.prototype.SetterByBindingTypeAndVersioning=[[Le.prototype._setValue_direct,Le.prototype._setValue_direct_setNeedsUpdate,Le.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Le.prototype._setValue_array,Le.prototype._setValue_array_setNeedsUpdate,Le.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Le.prototype._setValue_arrayElement,Le.prototype._setValue_arrayElement_setNeedsUpdate,Le.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Le.prototype._setValue_fromArray,Le.prototype._setValue_fromArray_setNeedsUpdate,Le.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var jM=new Float32Array(1);var ul=class{static{this.prototype.isMatrix2=!0}constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let s=this.elements;return s[0]=t,s[2]=e,s[1]=i,s[3]=r,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?rn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var Fm=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Nm=`#ifdef USE_ALPHAHASH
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
#endif`,Um=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Bm=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Om=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,zm=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Vm=`#ifdef USE_AOMAP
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
#endif`,Hm=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Gm=`#ifdef USE_BATCHING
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
#endif`,Wm=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,qm=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Xm=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Ym=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,jm=`#ifdef USE_IRIDESCENCE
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
#endif`,Zm=`#ifdef USE_BUMPMAP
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
#endif`,Jm=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Km=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,$m=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Qm=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,t2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,e2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,n2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,i2=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,r2=`#define PI 3.141592653589793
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
} // validated`,s2=`vec3 transformedNormal = objectNormal;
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
#endif`,o2=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,a2=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,c2=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,l2=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,h2="gl_FragColor = linearToOutputTexel( gl_FragColor );",u2=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,f2=`#ifdef USE_ENVMAP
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
#endif`,d2=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,p2=`#ifdef USE_ENVMAP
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
#endif`,m2=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,g2=`#ifdef USE_ENVMAP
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
#endif`,b2=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,x2=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,y2=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,M2=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,v2=`#ifdef USE_GRADIENTMAP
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
}`,S2=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,_2=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,w2=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,A2=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,T2=`#ifdef USE_ENVMAP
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
#endif`,P2=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,E2=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,R2=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,C2=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,I2=`PhysicalMaterial material;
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
#endif`,L2=`uniform sampler2D dfgLUT;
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
}`,k2=`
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
#endif`,D2=`#if defined( RE_IndirectDiffuse )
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
#endif`,F2=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,N2=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,U2=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,B2=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,O2=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,z2=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,V2=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,H2=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,G2=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,W2=`#if defined( USE_POINTS_UV )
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
#endif`,q2=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,X2=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Y2=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,j2=`#if defined( USE_MORPHCOLORS )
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
#endif`,Z2=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,J2=`#ifdef USE_MORPHTARGETS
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
#endif`,K2=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,$2=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,Q2=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,tg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,eg=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ng=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,ig=`#ifdef USE_NORMALMAP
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
#endif`,rg=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,sg=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,og=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,ag=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,cg=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,lg=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,hg=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,ug=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,fg=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,dg=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,pg=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,mg=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,gg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,bg=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,xg=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,yg=`float getShadowMask() {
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
}`,Mg=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,vg=`#ifdef USE_SKINNING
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
#endif`,Sg=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,_g=`#ifdef USE_SKINNING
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
#endif`,wg=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Ag=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Tg=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Pg=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Eg=`#ifdef USE_TRANSMISSION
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
#endif`,Rg=`#ifdef USE_TRANSMISSION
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
#endif`,Cg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Ig=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Lg=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,kg=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Dg=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Fg=`uniform sampler2D t2D;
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
}`,Ng=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Ug=`uniform float backgroundBlurriness;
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
}`,Bg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Og=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,zg=`#include <common>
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
}`,Vg=`#if DEPTH_PACKING == 3200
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
}`,Hg=`#define DISTANCE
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
}`,Gg=`#define DISTANCE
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
}`,Wg=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,qg=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Xg=`uniform float scale;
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
}`,Yg=`uniform vec3 diffuse;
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
}`,jg=`#include <common>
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
}`,Zg=`uniform vec3 diffuse;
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
}`,Jg=`#define LAMBERT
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
}`,Kg=`#define LAMBERT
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
}`,$g=`#define MATCAP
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
}`,Qg=`#define MATCAP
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
}`,tb=`#define NORMAL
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
}`,eb=`#define NORMAL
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
}`,nb=`#define PHONG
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
}`,ib=`#define PHONG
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
}`,rb=`#define STANDARD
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
}`,sb=`#define STANDARD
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
}`,ob=`#define TOON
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
}`,ab=`#define TOON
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
}`,cb=`uniform float size;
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
}`,lb=`uniform vec3 diffuse;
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
}`,hb=`#include <common>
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
}`,ub=`uniform vec3 color;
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
}`,fb=`uniform float rotation;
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
}`,db=`uniform vec3 diffuse;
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
}`,ae={alphahash_fragment:Fm,alphahash_pars_fragment:Nm,alphamap_fragment:Um,alphamap_pars_fragment:Bm,alphatest_fragment:Om,alphatest_pars_fragment:zm,aomap_fragment:Vm,aomap_pars_fragment:Hm,batching_pars_vertex:Gm,batching_vertex:Wm,begin_vertex:qm,beginnormal_vertex:Xm,bsdfs:Ym,iridescence_fragment:jm,bumpmap_pars_fragment:Zm,clipping_planes_fragment:Jm,clipping_planes_pars_fragment:Km,clipping_planes_pars_vertex:$m,clipping_planes_vertex:Qm,color_fragment:t2,color_pars_fragment:e2,color_pars_vertex:n2,color_vertex:i2,common:r2,defaultnormal_vertex:s2,displacementmap_pars_vertex:o2,displacementmap_vertex:a2,emissivemap_fragment:c2,emissivemap_pars_fragment:l2,colorspace_fragment:h2,colorspace_pars_fragment:u2,envmap_fragment:f2,envmap_common_pars_fragment:d2,envmap_pars_fragment:p2,envmap_pars_vertex:m2,envmap_physical_pars_fragment:T2,envmap_vertex:g2,fog_vertex:b2,fog_pars_vertex:x2,fog_fragment:y2,fog_pars_fragment:M2,gradientmap_pars_fragment:v2,lightmap_pars_fragment:S2,lights_lambert_fragment:_2,lights_lambert_pars_fragment:w2,lights_pars_begin:A2,lights_toon_fragment:P2,lights_toon_pars_fragment:E2,lights_phong_fragment:R2,lights_phong_pars_fragment:C2,lights_physical_fragment:I2,lights_physical_pars_fragment:L2,lights_fragment_begin:k2,lights_fragment_maps:D2,lights_fragment_end:F2,lightprobes_pars_fragment:N2,logdepthbuf_fragment:U2,logdepthbuf_pars_fragment:B2,logdepthbuf_pars_vertex:O2,logdepthbuf_vertex:z2,map_fragment:V2,map_pars_fragment:H2,map_particle_fragment:G2,map_particle_pars_fragment:W2,metalnessmap_fragment:q2,metalnessmap_pars_fragment:X2,morphinstance_vertex:Y2,morphcolor_vertex:j2,morphnormal_vertex:Z2,morphtarget_pars_vertex:J2,morphtarget_vertex:K2,normal_fragment_begin:$2,normal_fragment_maps:Q2,normal_pars_fragment:tg,normal_pars_vertex:eg,normal_vertex:ng,normalmap_pars_fragment:ig,clearcoat_normal_fragment_begin:rg,clearcoat_normal_fragment_maps:sg,clearcoat_pars_fragment:og,iridescence_pars_fragment:ag,opaque_fragment:cg,packing:lg,premultiplied_alpha_fragment:hg,project_vertex:ug,dithering_fragment:fg,dithering_pars_fragment:dg,roughnessmap_fragment:pg,roughnessmap_pars_fragment:mg,shadowmap_pars_fragment:gg,shadowmap_pars_vertex:bg,shadowmap_vertex:xg,shadowmask_pars_fragment:yg,skinbase_vertex:Mg,skinning_pars_vertex:vg,skinning_vertex:Sg,skinnormal_vertex:_g,specularmap_fragment:wg,specularmap_pars_fragment:Ag,tonemapping_fragment:Tg,tonemapping_pars_fragment:Pg,transmission_fragment:Eg,transmission_pars_fragment:Rg,uv_pars_fragment:Cg,uv_pars_vertex:Ig,uv_vertex:Lg,worldpos_vertex:kg,background_vert:Dg,background_frag:Fg,backgroundCube_vert:Ng,backgroundCube_frag:Ug,cube_vert:Bg,cube_frag:Og,depth_vert:zg,depth_frag:Vg,distance_vert:Hg,distance_frag:Gg,equirect_vert:Wg,equirect_frag:qg,linedashed_vert:Xg,linedashed_frag:Yg,meshbasic_vert:jg,meshbasic_frag:Zg,meshlambert_vert:Jg,meshlambert_frag:Kg,meshmatcap_vert:$g,meshmatcap_frag:Qg,meshnormal_vert:tb,meshnormal_frag:eb,meshphong_vert:nb,meshphong_frag:ib,meshphysical_vert:rb,meshphysical_frag:sb,meshtoon_vert:ob,meshtoon_frag:ab,points_vert:cb,points_frag:lb,shadow_vert:hb,shadow_frag:ub,sprite_vert:fb,sprite_frag:db},wt={common:{diffuse:{value:new un(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new ee},alphaMap:{value:null},alphaMapTransform:{value:new ee},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new ee}},envmap:{envMap:{value:null},envMapRotation:{value:new ee},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new ee}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new ee}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new ee},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new ee},normalScale:{value:new sn(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new ee},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new ee}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new ee}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new ee}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new un(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new un(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new ee},alphaTest:{value:0},uvTransform:{value:new ee}},sprite:{diffuse:{value:new un(16777215)},opacity:{value:1},center:{value:new sn(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new ee},alphaMap:{value:null},alphaMapTransform:{value:new ee},alphaTest:{value:0}}},Zu={basic:{uniforms:Dn([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.fog]),vertexShader:ae.meshbasic_vert,fragmentShader:ae.meshbasic_frag},lambert:{uniforms:Dn([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,wt.lights,{emissive:{value:new un(0)},envMapIntensity:{value:1}}]),vertexShader:ae.meshlambert_vert,fragmentShader:ae.meshlambert_frag},phong:{uniforms:Dn([wt.common,wt.specularmap,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,wt.lights,{emissive:{value:new un(0)},specular:{value:new un(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:ae.meshphong_vert,fragmentShader:ae.meshphong_frag},standard:{uniforms:Dn([wt.common,wt.envmap,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.roughnessmap,wt.metalnessmap,wt.fog,wt.lights,{emissive:{value:new un(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:ae.meshphysical_vert,fragmentShader:ae.meshphysical_frag},toon:{uniforms:Dn([wt.common,wt.aomap,wt.lightmap,wt.emissivemap,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.gradientmap,wt.fog,wt.lights,{emissive:{value:new un(0)}}]),vertexShader:ae.meshtoon_vert,fragmentShader:ae.meshtoon_frag},matcap:{uniforms:Dn([wt.common,wt.bumpmap,wt.normalmap,wt.displacementmap,wt.fog,{matcap:{value:null}}]),vertexShader:ae.meshmatcap_vert,fragmentShader:ae.meshmatcap_frag},points:{uniforms:Dn([wt.points,wt.fog]),vertexShader:ae.points_vert,fragmentShader:ae.points_frag},dashed:{uniforms:Dn([wt.common,wt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:ae.linedashed_vert,fragmentShader:ae.linedashed_frag},depth:{uniforms:Dn([wt.common,wt.displacementmap]),vertexShader:ae.depth_vert,fragmentShader:ae.depth_frag},normal:{uniforms:Dn([wt.common,wt.bumpmap,wt.normalmap,wt.displacementmap,{opacity:{value:1}}]),vertexShader:ae.meshnormal_vert,fragmentShader:ae.meshnormal_frag},sprite:{uniforms:Dn([wt.sprite,wt.fog]),vertexShader:ae.sprite_vert,fragmentShader:ae.sprite_frag},background:{uniforms:{uvTransform:{value:new ee},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:ae.background_vert,fragmentShader:ae.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new ee}},vertexShader:ae.backgroundCube_vert,fragmentShader:ae.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:ae.cube_vert,fragmentShader:ae.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:ae.equirect_vert,fragmentShader:ae.equirect_frag},distance:{uniforms:Dn([wt.common,wt.displacementmap,{referencePosition:{value:new Z},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:ae.distance_vert,fragmentShader:ae.distance_frag},shadow:{uniforms:Dn([wt.lights,wt.fog,{color:{value:new un(0)},opacity:{value:1}}]),vertexShader:ae.shadow_vert,fragmentShader:ae.shadow_frag}};Zu.physical={uniforms:Dn([Zu.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new ee},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new ee},clearcoatNormalScale:{value:new sn(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new ee},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new ee},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new ee},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new ee},sheen:{value:0},sheenColor:{value:new un(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new ee},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new ee},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new ee},transmissionSamplerSize:{value:new sn},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new ee},attenuationDistance:{value:0},attenuationColor:{value:new un(0)},specularColor:{value:new un(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new ee},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new ee},anisotropyVector:{value:new sn},anisotropyMap:{value:null},anisotropyMapTransform:{value:new ee}}]),vertexShader:ae.meshphysical_vert,fragmentShader:ae.meshphysical_frag};var pb=new ee;pb.set(-1,0,0,0,1,0,0,0,1);var M6={[fl]:"LINEAR_TONE_MAPPING",[dl]:"REINHARD_TONE_MAPPING",[pl]:"CINEON_TONE_MAPPING",[ml]:"ACES_FILMIC_TONE_MAPPING",[bl]:"AGX_TONE_MAPPING",[xl]:"NEUTRAL_TONE_MAPPING",[gl]:"CUSTOM_TONE_MAPPING"};var v6=new Float32Array(16),S6=new Float32Array(9),_6=new Float32Array(4);var w6={[fl]:"Linear",[dl]:"Reinhard",[pl]:"Cineon",[ml]:"ACESFilmic",[bl]:"AgX",[xl]:"Neutral",[gl]:"Custom"};var A6={[Lu]:"SHADOWMAP_TYPE_PCF",[ku]:"SHADOWMAP_TYPE_VSM"};var T6={[Uu]:"ENVMAP_MODE_REFRACTION"};var P6={[Du]:"ENVMAP_BLENDING_MULTIPLY",[Fu]:"ENVMAP_BLENDING_MIX",[Nu]:"ENVMAP_BLENDING_ADD"};var mb=new ee;mb.set(-1,0,0,0,1,0,0,0,1);var E6=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var R0=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],or=Object.fromEntries(R0.map((n,t)=>[n,t])),In={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},Al=In.fore[2][1];function Br({leg:n,deep:t,long:e,wide:i,neck:r,skull:s,bone:a,muscle:o,mane:l=In.mane,tail:h=1}){let u=w=>w<Al?w*n:Al*n+(w-Al)*t,f=([w,_,A])=>[w*i,u(_),A*e],c=w=>w.map(f),[d,p,m,...b]=In.spine,[,x,g]=In.spine[3],[,y,v]=f(In.spine[3]),M=b.map(([,w,_])=>{let A=r.long*(w-x),P=r.long*(_-g),E=Math.sin(r.up),T=Math.cos(r.up);return[0,y+A*T+P*E,v+P*T-A*E]}),S=s/In.skull;return{spine:[...c([d,p,m]),...M],tail:[f(In.tail[0]),f(In.tail[1].map((w,_)=>In.tail[0][_]+h*(w-In.tail[0][_])))],switch:h,fore:c(In.fore),hind:c(In.hind),skull:s,ring:In.ring.map(w=>w*S*(1+.3*(r.girth[2]/S-1))),trunk:In.trunk.map(([w,_,A,P,E])=>[w*e,u(_),A*i,P*t,E*t]),neck:In.neck.map((w,_)=>w.map(A=>A*r.girth[_])),bone:a,muscle:o,mane:l,upper:[i,t,e],lower:[a,n,a]}}var gb={"White-tailed deer":{male:Br({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:In,fawn:Br({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:Br({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:Br({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:Br({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:Br({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:Br({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:Br({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},Ju=new Map;function zn(n){let t=`${n.kind} ${n.role}`,e=Ju.get(t);return e||(e=bb(n,gb[n.kind][n.role]),Ju.set(t,e)),e}function bb(n,t){let e={},[i,r,s,a,o,l,h]=t.spine;Object.assign(e,{pelvis:i,loin:r,chest:s,neck1:a,neck2:o,neck3:l,head:h,tail1:t.tail[0],tail2:t.tail[1]});for(let[p,m]of[["L",1],["R",-1]]){let b=(x,g)=>x.forEach((y,v)=>{let[M,S,w]=g[v];e[y+p]=[m*M,S,w]});b(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),b(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[u,f,c]=t.ring,d=t.skull;return{animal:n,build:t,at:e,skull:d,ring:{middle:[0,-.09*d,-.06*d],axis:[0,.78,.626],wide:u,nape:f,throat:c}}}var zr={fur:0,horn:1,antler:2,gland:3},Or=(n,t=0,e=1)=>Math.min(e,Math.max(t,n)),xb=(n,t,e,i,r)=>t+.5*r*(e-n+r*(2*n-5*t+4*e-i+r*(3*(t-e)+i-n))),C0=31,no=class{data;limbs=[];owner;reach;constructor(t,e=3){let i=[],r=[],s=t.flatMap(a=>a.pair?[a,yb(a)]:[a]);for(let a of[...s.filter(o=>!o.carve),...s.filter(o=>o.carve)]){let o=a.stations,l=o.length-1,h=r.length,u=typeof a.joint=="string"?[a.joint]:a.joint,f=p=>{let m=Math.min(l-1,Math.floor(p)),b=p-m,x=g=>o[Or(m+g,0,l)];return x(0).map((g,y)=>{let v=xb(x(-1)[y],x(0)[y],x(1)[y],x(2)[y],b);return y<3?v:Math.max(5e-4,v)})},c=l*(l>1?e*(a.swept?2:1):1),d=p=>{let m=f(Math.max(0,p-1)*l/c),b=f(Math.min(c,p+1)*l/c),x=[0,1,2].map(y=>b[y]-m[y]),g=Math.hypot(...x)||1e-6;return x.map(y=>y/g)};for(let p=0;p<c;p++){let m=f(p*l/c),b=f((p+1)*l/c),x=[b[0]-m[0],b[1]-m[1],b[2]-m[2]],g=Math.hypot(...x)||1e-6,y=x.map(P=>P/g),v=a.side??[1,0,0],M=v[0]*y[0]+v[1]*y[1]+v[2]*y[2],S=v.map((P,E)=>P-M*y[E]),w=Math.hypot(...S),_=S.map(P=>P/w),A=[y[1]*_[2]-y[2]*_[1],y[2]*_[0]-y[0]*_[2],y[0]*_[1]-y[1]*_[0]];i.push(m[0],m[1],m[2],x[0],x[1],x[2],..._,...A,...y,m[3],m[4],m[5],b[3],b[4],b[5],p*l/c,(p+1)*l/c,1/(g*g),a.swept?1+(p===0?1:0)+(p===c-1?2:0):0,...d(p),...d(p+1)),r.push(this.limbs.length)}this.limbs.push({tube:a,first:h,last:r.length,blend:a.blend??.02,soft:a.soft??.015,joints:o.map((p,m)=>or[u[Math.min(m,u.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let a=0;a<r.length;a++){let o=a*C0,l=this.data;this.reach[a]=.5/Math.sqrt(l[o+23])+Math.max(l[o+15],l[o+16],l[o+17],l[o+18],l[o+19],l[o+20])}}near(t,e,i,r){let{data:s,reach:a,limbs:o}=this,l=[];for(let h of o)for(let u=h.first;u<h.last;u++){let f=u*C0,c=t-s[f]-.5*s[f+3],d=e-s[f+1]-.5*s[f+4],p=i-s[f+2]-.5*s[f+5],m=r+h.blend+a[u];c*c+d*d+p*p<m*m&&l.push(u)}return l}along=0;elsewhere=!1;piece(t,e,i,r,s=!1){let a=this.data,o=t*C0,l=e-a[o],h=i-a[o+1],u=r-a[o+2],f=(l*a[o+3]+h*a[o+4]+u*a[o+5])*a[o+23],c=!1;this.elsewhere=!1;let d=a[o+24];if(d){let I=l*a[o+25]+h*a[o+26]+u*a[o+27],L=(a[o+3]-l)*a[o+28]+(a[o+4]-h)*a[o+29]+(a[o+5]-u)*a[o+30];if(c=I>=0&&L>=0,c?f=I/(I+L||1):this.elsewhere=I<0?!(d-1&1):!(d-1&2),s&&this.elsewhere)return 9}f=Or(f);let p=l-f*a[o+3],m=h-f*a[o+4],b=u-f*a[o+5],x=p*a[o+6]+m*a[o+7]+b*a[o+8],g=p*a[o+9]+m*a[o+10]+b*a[o+11],y=c?0:p*a[o+12]+m*a[o+13]+b*a[o+14],v=a[o+15]+f*(a[o+18]-a[o+15]),M=g>0?16:17,S=a[o+M]+f*(a[o+M+3]-a[o+M]),w=Math.min(v,.5*(a[o+16]+a[o+17]+f*(a[o+19]+a[o+20]-a[o+16]-a[o+17])));this.along=a[o+21]+f*(a[o+22]-a[o+21]);let _=x/v,A=g/S,P=y/w,E=Math.sqrt(_*_+A*A+P*P);if(E<1e-4)return-Math.min(v,S);let T=_/v,R=A/S,C=P/w;return E*(E-1)/Math.sqrt(T*T+R*R+C*C)}tube={d:9,u:0,piece:0,next:0};nearest(t,e,i,r,s){let{owner:a,tube:o}=this,l=a[t[e]],h=!1;for(o.d=9,o.u=0,o.piece=t[e];e<t.length&&a[t[e]]===l;e++){let u=this.piece(t[e],i,r,s,h),f=!this.elsewhere;(f===h?u>=o.d:h)||(h=f,o.d=u,o.u=this.along,o.piece=t[e])}return o.next=e,o}distance(t,e,i,r){let s=9;for(let a=0;a<r.length;){let o=this.limbs[this.owner[r[a]]],{d:l,next:h}=this.nearest(r,a,t,e,i);a=h;let u=o.blend,f=o.tube.carve?s+l:s-l,c=Math.max(0,u-Math.abs(f))/u,d=c*c*u*.25;s=o.tube.carve?Math.max(s,-l)+d:Math.min(s,l)-d}return s}owners(t,e,i,r){let{data:s}=this,a=[];for(let b=0;b<r.length;){let x=this.limbs[this.owner[r[b]]],{d:g,u:y,piece:v,next:M}=this.nearest(r,b,t,e,i);b=M,!x.tube.carve&&!x.tube.relief&&a.push({d:g,u:y,limb:x,piece:v})}let o=Math.min(...a.map(({d:b})=>b)),l=new Float32Array(R0.length),h=[0,0,0],u=0,f=0,c=0,d=a[0];for(let b of a){let{limb:x,d:g,u:y,piece:v}=b,{tube:M}=x;g===o&&(d=b);let S=Math.exp((o-g)/.06);if(S>.004)for(let E=0;E<3;E++)h[E]+=S*(M.flow?.[E]??(M.lay??1)*s[v*C0+12+E]);let w=Math.exp((o-g)/x.soft);if(w<.004)continue;let _=Math.min(x.joints.length-2,Math.floor(y)),A=y-_,P=A*A*(3-2*A);l[x.joints[_]]+=w*(1-P),l[x.joints[_+1]]+=w*P,u+=w*(M.fur??.012),f+=w*(M.breath??0),c+=w}let p=[...l.keys()].sort((b,x)=>l[x]-l[b]).slice(0,4),m=p.reduce((b,x)=>b+l[x],0);return{joints:p,weights:p.map(b=>l[b]/m),lay:h,fur:u/c,breath:f/c,skin:zr[d.limb.tube.skin??"fur"]}}},Tl=n=>n.replace(/[LR]$/,t=>t==="L"?"R":"L"),yb=n=>({...n,joint:typeof n.joint=="string"?Tl(n.joint):n.joint.map(Tl),stations:n.stations.map(([t,...e])=>[-t,...e]),...n.side?{side:[n.side[0],-n.side[1],-n.side[2]]}:{},...n.flow?{flow:[-n.flow[0],n.flow[1],n.flow[2]]}:{}}),Pl=R0.map(n=>or[Tl(n)]),ar=40;var Mb=.16,sa=class{room=4096;view=new DataView(new ArrayBuffer(this.room*ar));indices=[];count=0;add(t){if(this.count===this.room){let l=new Uint8Array(this.view.buffer);this.room*=2;let h=new Uint8Array(this.room*ar);h.set(l),this.view=new DataView(h.buffer)}let{view:e}=this,i=this.count*ar,r=(l,h)=>e.setInt16(l,Math.round(32767*Or(h,-1)),!0),s=(l,h)=>e.setInt8(l,Math.round(127*Or(h,-1))),a=(l,h)=>e.setUint8(l,Math.round(255*Or(h)));for(let[l,h]of t.p.entries())e.setFloat32(i+4*l,h,!0);for(let[l,h]of t.n.entries())r(i+12+2*l,h);r(i+18,t.breath??0);for(let[l,h]of(t.lay??[0,-1,0]).entries())s(i+20+l,h);s(i+23,(t.fur??0)/Mb);let o=255;for(let l=0;l<4;l++){e.setUint8(i+24+l,t.joints[l]??0);let h=l===0?0:Math.round(255*(t.weights[l]??0));o-=h,l&&e.setUint8(i+28+l,h)}return e.setUint8(i+28,o),e.setUint8(i+32,t.skin),a(i+33,t.shade??1),a(i+34,t.thin??0),a(i+35,t.spare??0),e.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*ar),indices:new Uint32Array(this.indices)}}};function El(n,t,e,i){let[r,s,a]=t.cell,o=t.min[0]<=0,l=o?-.5*r:t.min[0],[,h,u]=t.min,f=Math.ceil((t.max[0]-l)/r)+1,c=Math.ceil((t.max[1]-h)/s)+1,d=Math.ceil((t.max[2]-u)/a)+1,p=.4*Math.min(r,a),m=new Float32Array(f*c*d).fill(1),b=(E,T,R)=>E+f*(T+c*R),x=6,g=Math.ceil((f-1)/x),y=Math.ceil((c-1)/x),v=Math.ceil((d-1)/x),M=[],S=.5*x*Math.hypot(r,s,a);for(let E=0;E<v;E++)for(let T=0;T<y;T++)for(let R=0;R<g;R++){let C=l+(R+.5)*x*r,I=h+(T+.5)*x*s,L=u+(E+.5)*x*a,k=n.near(C,I,L,S+.03),D=k.length?n.distance(C,I,L,k):9,F=Math.abs(D)>2.2*S+.01;if(M.push(F?void 0:k),!(F&&D>0))for(let B=E*x;B<=Math.min(d-1,(E+1)*x);B++)for(let N=T*x;N<=Math.min(c-1,(T+1)*x);N++)for(let U=R*x;U<=Math.min(f-1,(R+1)*x);U++){let z=b(U,N,B);F?m[z]=-1:m[z]===1&&(m[z]=n.distance(l+U*r,h+N*s,u+B*a,k)-p)}}let w=(E,T,R,C,I)=>{let k=(B,N,U)=>n.distance(B-.01*I[0],N-.01*I[1],U-.01*I[2],C),D=[k(E+.03,T,R)-k(E-.03,T,R),k(E,T+.03,R)-k(E,T-.03,R),k(E,T,R+.03)-k(E,T,R-.03)],F=Math.hypot(...D)||1;return[D[0]/F,D[1]/F,D[2]/F]},_=new Map,A=(E,T,R)=>{let C=b(E,T,R),I=_.get(C);if(I)return I;let L=M[Math.floor(E/x)+g*(Math.floor(T/x)+y*Math.floor(R/x))]??[],k=0,D=0,F=0,B=0;for(let G=0;G<12;G++){let Y=G>>2,tt=G&1,K=G>>1&1,it=Y===0?[0,tt,K]:Y===1?[tt,0,K]:[tt,K,0],V=m[b(E+it[0],T+it[1],R+it[2])],X=m[b(E+it[0]+ +(Y===0),T+it[1]+ +(Y===1),R+it[2]+ +(Y===2))];if(V<0==X<0)continue;let q=V/(V-X);k+=it[0]+(Y===0?q:0),D+=it[1]+(Y===1?q:0),F+=it[2]+(Y===2?q:0),B++}k=l+(E+k/B)*r,D=h+(T+D/B)*s,F=u+(R+F/B)*a;let N=o&&E===0;N&&(k=0);let U=[0,1,0];for(let G=0;G<2;G++){let tt=n.distance(k,D,F,L),K=N?0:n.distance(k+8e-4,D,F,L)-n.distance(k-8e-4,D,F,L),it=n.distance(k,D+8e-4,F,L)-n.distance(k,D-8e-4,F,L),V=n.distance(k,D,F+8e-4,L)-n.distance(k,D,F-8e-4,L),X=Math.hypot(K,it,V)||1;if(U=[K/X,it/X,V/X],G)break;let q=Or(tt*2*8e-4/X,-.7*s,.7*s);N||(k-=q*U[0]),D-=q*U[1],F-=q*U[2]}let z=n.owners(k,D,F,L),J=G=>Or(n.distance(k+G*U[0],D+G*U[1],F+G*U[2],L)/G),$=Or(.35*J(.012)+.35*J(.03)+.3*J(.06)),nt=z.lay[0]*U[0]+z.lay[1]*U[1]+z.lay[2]*U[2],at=z.lay.map((G,Y)=>G-nt*U[Y]),yt=Math.hypot(...at)||1,bt=at.map(G=>G/yt),Et=[k,D,F],{skin:Qt,fur:ve,breath:le}=z,O={shade:$,skin:Qt,fur:ve,breath:le,...i?.(Et,w(k,D,F,L,U),ve)},H=e.add({...O,p:Et,n:U,lay:bt,joints:z.joints,weights:z.weights}),j=N?H:e.add({...O,p:[-k,D,F],n:[-U[0],U[1],U[2]],lay:[-bt[0],bt[1],bt[2]],joints:z.joints.map(G=>Pl[G]),weights:z.weights}),Q={left:H,right:j,p:Et};return _.set(C,Q),Q},P=E=>t.keep?.(...E)??1;for(let E=0;E<d-1;E++)for(let T=0;T<c-1;T++)for(let R=0;R<f-1;R++){let C=m[b(R,T,E)]<0;for(let I=0;I<3;I++){let L=m[b(R+ +(I===0),T+ +(I===1),E+ +(I===2))]<0;if(C===L)continue;let[k,D]=I===0?[[0,1,0],[0,0,1]]:I===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(R<k[0]+D[0]||T<k[1]+D[1]||E<k[2]+D[2])continue;let F=[[0,0],[1,0],[1,1],[0,1]].map(([nt,at])=>A(R-nt*k[0]-at*D[0],T-nt*k[1]-at*D[1],E-nt*k[2]-at*D[2]));if(F.every(({p:nt})=>P(nt)<=0))continue;C||F.reverse();let[B,N,U,z]=F,J=(nt,at)=>(nt[0]-at[0])**2+(nt[1]-at[1])**2+(nt[2]-at[2])**2,$=J(B.p,U.p)<J(N.p,z.p)?[B,N,U,B,U,z]:[N,U,z,N,z,B];e.face(...$.map(nt=>nt.left)),e.face(...$.reverse().map(nt=>nt.right))}}}function Ku(n,t,e){let i=t[0].length,r=(l,h)=>[l[0]-h[0],l[1]-h[1],l[2]-h[2]],s=l=>{let h=Math.hypot(...l);return h>1e-12?[l[0]/h,l[1]/h,l[2]/h]:void 0},a=[0,-1,0],o=t.map((l,h)=>{let u=l.map((f,c)=>{let d=r(l[(c+1)%i],l[(c+i-1)%i]),p=r(t[Math.min(t.length-1,h+1)][c],t[Math.max(0,h-1)][c]);return s([d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]])});return a=s(u.reduce((f,c)=>c?[f[0]+c[0],f[1]+c[1],f[2]+c[2]]:f,[0,0,0]))??a,l.map((f,c)=>n.add({...e(h,c),p:f,n:u[c]??a}))});for(let l=0;l+1<t.length;l++)for(let h=0;h<i;h++){let u=(h+1)%i,[f,c,d,p]=[o[l][h],o[l][u],o[l+1][u],o[l+1][h]];n.face(f,c,d,f,d,p)}}var vb={"White-tailed deer":{beam:[[0,0,0],[1.6,4,-2.6],[6,8.6,-6],[12.5,12.6,-7],[18.3,16,-3],[21.4,18.6,4],[20.8,20.6,11.5],[17,22,18],[12,23.2,22.5]],radius:[[0,1.95],[.06,1.75],[.3,1.6],[.6,1.3],[.85,.85],[1,.16]],plane:[0,1,.2],tines:[{at:.38,to:[-1.5,21,-1.5],bow:[.8,0,-1.6],from:.18,thick:.62},{at:.075,to:[-.6,10,2.6],bow:[.5,0,.9],from:.3,thick:.5},{at:.58,to:[-2.6,18,.5],bow:[1,0,-1.3],from:.42,thick:.62},{at:.77,to:[-3,10.5,1.5],bow:[.8,0,-.6],from:.68,thick:.62}],pitch:.4,foot:[.025,.058,.046]},"Red deer":{beam:[[0,0,0],[3,6.5,-5],[9,17,-13],[17,30,-19],[25,44,-21],[31,58,-18.5],[34,70,-14],[34.5,81,-10]],radius:[[0,3.3],[.05,2.8],[.35,2.25],[.7,1.95],[.84,2.1],[.93,1.2],[1,.2]],plane:[0,0,1],tines:[{at:.03,to:[5,9,29],bow:[2.5,-5.5,0],from:.18,thick:.56},{at:.46,to:[6,9,24],bow:[2,-4,0],from:.3,thick:.5},{at:.83,to:[-9,17,-7],bow:[1,0,-3],from:.42,thick:.62},{at:.13,to:[6.5,9.5,23],bow:[2.5,-4.5,0],from:.55,thick:.46},{at:.85,to:[6,15,10],bow:[2,-1.5,1],from:.66,thick:.6},{at:.88,to:[8,13,-8],bow:[2,-2,-1],from:.78,thick:.56},{at:.9,to:[-8,13,6],bow:[-1,-1.5,1],from:.9,thick:.52}],pitch:.33,foot:[.026,.056,.048]},"Fallow deer":{beam:[[0,0,0],[2.2,4.5,-4.6],[6.8,11.5,-10.8],[12.6,20,-15.2],[17.6,28.5,-16.4],[20.8,37,-14.6],[22.4,45,-10.8],[22.6,52,-6]],radius:[[0,2.1],[.06,1.75],[.35,1.45],[.55,1.05],[.9,.7],[1,.3]],palm:[[0,0],[.42,0],[.58,2.8],[.75,5],[.87,5.3],[.94,4.6],[.98,3],[1,.8]],plane:[.25,0,1],tines:[{at:.035,to:[2,6,15],bow:[1,-3,0],from:.18,thick:.55},{at:.4,to:[3,6.5,12.5],bow:[1,-2.5,0],from:.32,thick:.52},{at:.55,to:[.4,-3.2,-8],bow:[0,1.2,0],from:.5,thick:.62,flat:1.7},{at:.66,to:[.5,-.4,-7.5],bow:[0,-.7,0],from:.58,thick:.66,flat:2.1},{at:.75,to:[.3,1.8,-7.4],bow:[0,-.8,0],from:.66,thick:.7,flat:2.2},{at:.83,to:[.2,3.8,-7],bow:[0,-.7,0],from:.74,thick:.74,flat:2.2},{at:.9,to:[0,5.8,-5.5],bow:[0,-.5,-.3],from:.8,thick:.9,flat:2.1},{at:.95,to:[-.2,7,-1.5],bow:[0,0,.4],from:.86,thick:.9,flat:2},{at:.93,to:[-.4,5.5,4.2],bow:[0,0,.5],from:.92,thick:.9,flat:1.9}],pitch:.34,foot:[.0235,.058,.055]}},{PI:$u,abs:Sb,cos:Rl,exp:oa,max:lr,min:I0,sin:cr}=Math,aa=(n,t,e)=>n+(t-n)*e,Wi=(n,t,e)=>{let i=I0(1,lr(0,(e-n)/(t-n)));return i*i*(3-2*i)},ca=([n,t,e])=>new Z(n,t,e),L0=n=>new na(n,!1,"centripetal");function Qu(n,t){let e=n.findIndex(([l])=>l>=t),i=e<0?n.length-1:lr(1,e),[r,s]=n[i-1],[a,o]=n[i];return aa(s,o,I0(1,lr(0,(t-r)/(a-r))))}function la(n,t,e){let i=cr(n*127.1+t*311.7+e*74.7)*43758.5453;return i-Math.floor(i)}var tf=(n,t,e,i)=>1+i*(2*la(n,t,e)-1),_b=n=>Wi(.08,.4,n);function wb({beam:n},t,e,i){let r=aa(.2,1,Wi(.02,.95,t)),s=1.5*r*(la(e,i,20)-.5),a=L0(n.map(ca)).getLength(),o=1-_b(t);return L0(n.map((l,h)=>{let u=h/(n.length-1),f=s*u**2,c=new Z(.3,.92,.24*u).multiplyScalar(.8*a*u);return ca(l).lerp(c,o).multiplyScalar(r*tf(e,i,0,.05)).add(new Z(f,0,-f))}))}var Ab=({from:n},t,e,i,r)=>Wi(n-.04,n+.3,e)*tf(i,r,t+1,.16);function Tb(n,t,e,i){let{radius:r,palm:s,plane:a,tines:o}=n,l=aa(.42,1,Wi(0,1,t)),h=Wi(.42,.95,t),u=wb(n,t,e,i),f=u.getLength(),c=y=>l*Qu(r,y),d=y=>s?h*Qu(s,y):0,p=c(.06),m=o.map((y,v)=>Ab(y,v,t,e,i)),b=y=>m[y]>=.06&&(y<=2||la(e,i,y+40)>=.12),x=y=>o.reduce((v,{at:M,flat:S},w)=>v+(b(w)&&!S?.2*m[w]*oa(-(((y-M)*f/(1.6*p))**2)):0),1+.05*cr(.8*y*f+40*la(e,i,30))*Wi(0,.1,y)),g=[{part:"stalk",start:-4,pale:0,plane:new Z(0,0,1),curve:L0([new Z(-.6,-3.4,1.4),new Z(-.3,-1.6,.6),new Z(0,.15,0)]),size:y=>[aa(1.02,.86,y)*p,aa(1.02,.86,y)*p]},{part:"beam",start:0,pale:0,plane:ca(a),curve:u,size:y=>[c(y)*x(y)+d(y),c(y)*x(y)]}];return o.forEach(({at:y,to:v,bow:M,thick:S,flat:w=0},_)=>{if(!b(_))return;let A=m[_],P=ca(v).multiplyScalar(A),E=ca(M).multiplyScalar(A),T=c(y),R=u.getPointAt(y).addScaledVector(P.clone().normalize(),(w?.55:.72)*d(y)),C=(k,D)=>R.clone().addScaledVector(P,k).addScaledVector(E,D),I=lr(.35,S*T*(.6+.4*A)),L=P.length();g.push({part:"tine",start:y*f,pale:Wi(.6,1,y),flat:w>0,curve:L0([R,C(.36,1),C(.72,.75),C(1,0)]),plane:w?u.getTangentAt(y):Sb(v[2])>v[1]?new Z(1,0,0):new Z(0,0,1),size:k=>{let D=w?1:1+.75*oa(-lr(0,k*L-.6*T)/(.55*T)),F=I*D*(.08+.92*(1-k)**.62);return[F+h*w*A*(1-Wi(0,.85,k)),F]}})}),g}function Pb(n,{pitch:t,foot:e},i){let{at:{head:r},skull:s}=zn(n),a=s/.3,o=Rl(t),l=cr(t),h=({x:f,y:c,z:d})=>[i*f,c*o+d*l,d*o-c*l];return{turn:h,place:f=>{let[c,d,p]=h(f);return[i*e[0]*a+c/100,r[1]+e[1]*a+d/100,r[2]+e[2]*a+p/100]}}}function ef(n,t,e,i,r){if(t<=0)return;let s=vb[n.kind],a=[24,14,7,5][i],o=[.55,1.1,2.4,5][i];for(let l of[1,-1]){let{turn:h,place:u}=Pb(n,s,l);for(let{part:f,curve:c,size:d,plane:p,start:m,pale:b,flat:x}of Tb(s,t,e,l)){let g=c.getLength(),y=lr(3,Math.round(g/o)),v=f==="stalk",M=f==="beam",S=Array.from({length:y+1},(L,k)=>k/y);M&&i<2&&S.splice(1,1,...[.15,.35,.6,.85,1.15].map(L=>L/g));let w=S.map(L=>{let k=c.getPointAt(L),D=c.getTangentAt(L),F=L*g,[B,N]=d(L),U=p.clone().addScaledVector(D,-p.dot(D)).normalize(),z=D.clone().cross(U),J=lr(0,L-.1/g),$=I0(1,L+.1/g),[nt,at]=d(J),[yt,bt]=d($),Et=($-J)*g,Qt=M?.24*oa(-(((F-.6)/.45)**2)):0;return Array.from({length:a+1},(ve,le)=>{let O=2*$u*le/a,H=Rl(O),j=cr(O),Q=Qt*(.55+.9*la(e,3*l,le%a)),G=v?0:.05*(1-Wi(.45,.85,L))*(cr(5*O+2.4*cr(.23*F+9*e))+.5*cr(3*O-1.7*cr(.31*F+4*e))),Y=1+Q+G*(B>2*N?.3:1),tt=(H*H*(yt-nt)+j*j*(bt-at))/Et-2*N*Q*(F-.6)/.45**2;return r.add({p:u(k.clone().addScaledVector(U,B*Y*H).addScaledVector(z,N*Y*j)),n:h(U.clone().multiplyScalar(H/B).addScaledVector(z,j/N).normalize().addScaledVector(D,-lr(-1.5,I0(1.5,tt))).normalize()),lay:h(D),joints:[or.head],weights:[1],fur:0,skin:zr.antler,shade:1-(M?.4*oa(-2*F):v||x?0:.45*oa(-F/1.6)),thin:le/a,spare:lr(b,Wi(M?.6:.35,1,L)),own:(m+F)/100})})}),_=(L,k,D)=>r.face(...l>0?[L,k,D]:[L,D,k]);for(let L=0;L+1<w.length;L++)for(let k=0;k<a;k++){let[D,F,B,N]=[w[L][k],w[L][k+1],w[L+1][k],w[L+1][k+1]];_(D,F,B),_(F,N,B)}let[A,...P]=w.at(-1);for(let L=0;L+2<a;L++)_(A,P[L],P[L+1]);if(!M)continue;let E=c.getTangentAt(0).negate(),[T]=d(0),R=p.clone().addScaledVector(E,-p.dot(E)).normalize(),C=R.clone().cross(E),I=Array.from({length:a},(L,k)=>{let D=2*$u*k/a;return r.add({p:u(R.clone().multiplyScalar(1.1*T*Rl(D)).addScaledVector(C,1.1*T*cr(D))),n:h(E),lay:h(R),joints:[or.head],weights:[1],fur:0,skin:zr.antler,shade:.5,thin:k/a,spare:0,own:0})});for(let L=1;L+1<a;L++)_(I[0],I[L+1],I[L])}}}var Mn=(n,t,e)=>[n[0]+e*(t[0]-n[0]),n[1]+e*(t[1]-n[1]),n[2]+e*(t[2]-n[2])],qi=[0,-1,-.12],Eb=[0,-.12,-1];function Cl(n){let{build:{trunk:t}}=zn(n);return e=>{let i=t.findIndex(([c])=>c>e),r=i<0?t.length-2:Math.max(0,i-1),s=t[r],a=t[r+1],o=Math.min(1,Math.max(0,(e-s[0])/(a[0]-s[0]))),[,l,h,u,f]=s.map((c,d)=>c+o*(a[d]-c));return{middle:l,half:h,above:u,below:f}}}function k0(n){let{at:t,ring:e,skull:i,build:{trunk:r,neck:s,bone:a,muscle:o,mane:l,switch:h,upper:u,lower:f}}=zn(n),[c,d,p]=u,m=(k,D,F,B)=>{let N=t[k],U=/^(cannon|pastern|hoof|shank|fetlock|claw)/.test(k)?f:u;return[N[0]+U[0]*D,N[1]+U[1]*F,N[2]+U[2]*B]},b=([k,D,F],B,N=B,U=N)=>[k,D,F,o*B,o*N,o*U],x=([k,D,F],B,N=B,U=N)=>[k,D,F,a*B,a*N,a*U],g=([k,D,F],[B,N,U])=>[k,D,F,B,N,U],[y,v,M]=e.middle,S=[t.head[0]+y,t.head[1]+v,t.head[2]+M],w=[0,S[1]+i/6*e.axis[1],S[2]+i/6*e.axis[2]],_=.7,A=Cl(n),P=(k,D,F)=>{let{middle:B,half:N,above:U,below:z}=A(k),J=D*Math.PI/2;return[(N-F)*Math.cos(J),B+((D>0?U:z)-F)*Math.sin(J),k]},E=[{joint:["pelvis","pelvis","pelvis","loin","loin","chest","chest","chest","chest"],lay:-1,soft:.05,breath:.5,fur:.014,stations:r.map(([k,D,F,B,N])=>[0,D,k,F,B,N])},{joint:["chest","neck1","neck2","neck3","head","head"],lay:-1,blend:.08,soft:.05,fur:l,swept:!0,stations:[g(Mn(t.chest,t.neck1,.55),[1.02*s[0][0],1.05*s[0][1],s[0][2]]),g(t.neck1,s[0]),g(t.neck2,s[1]),g(Mn(t.neck2,S,.55),s[2]),g(S,[e.wide,e.nape,e.throat]),g(w,[_*e.wide,_*e.nape,_*e.throat])]},{joint:["tail1","tail1","tail2","tail2","tail2"],blend:.035,fur:.07*h,stations:[b(m("tail1",0,.005,.03),.032,.024,.022),b(Mn(t.tail1,t.tail2,.5),.034,.015,.017),b(t.tail2,.042,.013,.016),b(m("tail2",0,-.085*h,-.012),.042,.012,.014),b(m("tail2",0,-.165*h,-.016),.013,.007,.007)]},{joint:["pelvis","loin","loin","chest","chest"],relief:!0,blend:.04,stations:[-.32,-.18,0,.16,.29].map(k=>{let[,D]=P(p*k,1,.012*a);return x([0,D,p*k],.012)})}],T=Array.from({length:9},(k,D)=>{let F=(.205-.036*D)*p;return{pair:!0,joint:"chest",relief:!0,blend:.012,stations:[.62,.3,-.05,-.38+.03*D].map((B,N)=>x(P(F-(.0066*N+.00165*D)*N*p,B,.0105*a),.0052,.0068))}}),R=[{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.45,-.9],stations:[b(m("bladeL",.006,-.005,.012),.022,.03,.03),b(Mn(m("bladeL",.034,0,.028),t.armL,.5),.028,.034,.03),b(m("armL",.002,.018,.008),.026,.03,.03)]},{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.5,-.87],stations:[b(m("bladeL",.01,-.015,-.045),.02,.04,.035),b(Mn(m("bladeL",.036,0,-.05),t.armL,.45),.03,.045,.045),b(m("armL",.004,.03,-.03),.028,.03,.035)]},{pair:!0,joint:["bladeL","bladeL","armL"],relief:!0,blend:.014,stations:[x(m("bladeL",.032,-.02,0),.006),x(Mn(m("bladeL",.072,0,.006),t.armL,.5),.0075),x(m("armL",.03,.032,-.006),.008)]},{pair:!0,joint:["armL","armL","forearmL"],blend:.045,soft:.03,flow:[0,-.75,-.6],stations:[b(m("armL",0,.012,0),.032,.034,.04),b(Mn(t.armL,t.forearmL,.5),.038,.034,.044),b(m("forearmL",.004,.01,.008),.032,.032,.034)]},{pair:!0,joint:["bladeL","armL","forearmL"],blend:.045,soft:.035,flow:[0,-.7,-.7],stations:[b(m("bladeL",.036,-.105,-.035),.026,.05,.045),b(m("forearmL",.008,.12,.015),.036,.055,.052),b(m("forearmL",.004,.025,-.022),.026,.032,.026)]},{pair:!0,joint:"forearmL",blend:.012,soft:.02,flow:qi,stations:[x(m("forearmL",-.002,.032,-.034),.0125,.013,.012),x(m("forearmL",-.004,.004,-.03),.012,.012,.011)]},{pair:!0,joint:["chest","chest","chest"],blend:.06,flow:qi,stations:[b([.03*c,t.armL[1]+.02*d,t.armL[2]+.018*p],.03,.034,.034),b([.038*c,t.armL[1]-.065*d,t.armL[2]-.02*p],.034,.036,.034),b([.04*c,t.forearmL[1]-.008*d,t.forearmL[2]+.02*p],.028,.03,.03)]}],C=[{pair:!0,joint:"pelvis",relief:!0,blend:.035,stations:[x(m("thighL",.018,.062,.135),.014),x(m("thighL",.004,.078,.085),.012)]},{pair:!0,joint:["pelvis","pelvis","thighL","pelvis"],blend:.06,soft:.05,flow:Eb,stations:[b(m("thighL",-.012,.055,.12),.04,.042,.04),b(m("thighL",-.008,.035,.045),.052,.055,.06),b(m("thighL",-.01,.015,-.04),.05,.052,.06),b(m("thighL",-.03,-.015,-.128),.03,.034,.036)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.75,-.66],stations:[b(m("thighL",.01,.03,.105),.032,.03,.05),b(m("thighL",.022,-.07,.078),.04,.04,.07),b(m("thighL",.028,-.16,.075),.038,.032,.06),b(m("gaskinL",.002,.008,.012),.026,.022,.03)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.8,-.6],stations:[b(m("thighL",-.028,0,-.128),.032,.05,.032),b(m("thighL",-.004,-.085,-.095),.046,.085,.04),b(m("thighL",.008,-.17,-.055),.042,.085,.034),b(m("thighL",.008,-.25,-.055),.026,.045,.02)]},{pair:!0,joint:["loin","pelvis","gaskinL"],blend:.05,soft:.05,flow:[0,-.7,-.7],stations:[b(m("gaskinL",-.012,.075,.125),.012,.03,.03),b(m("gaskinL",-.008,.05,.065),.012,.024,.03),b(m("gaskinL",-.004,.015,.02),.014,.016,.024)]}],I=(k,D,F,B)=>[{pair:!0,joint:[k,k,k,D],blend:.012,flow:qi,fur:.007,stations:[x(Mn(t[k],t[D],B),.0125,.0135,.0125),x(Mn(t[k],t[D],.45),.0105,.0112,.0095),x(Mn(t[k],t[D],.86),.0118,.0112,.0105),x(t[D],.0155,.0145,.0145)]},{pair:!0,joint:[k,k,D],blend:.005,flow:qi,fur:.009,stations:[x(m(k,0,-.035,-.0165),.0085,.006,.0075),x(Mn(m(k,0,0,-.0185),m(D,0,0,-.018),.5),.0068,.0055,.0062),x(m(D,0,.006,-.015),.0115,.008,.0085)]},...[-1,1].map(N=>({pair:!0,joint:[D,D,F],blend:.007,flow:qi,fur:.008,stations:[x(m(D,.0055*N,-.004,.001),.0092,.0125,.0125),x(Mn(m(D,.0078*N,0,.002),m(F,.0092*N,0,-.002),.55),.0088,.0112,.0112),x(m(F,.0098*N,.003,-.004),.0098,.0128,.0145)]}))],L=[{pair:!0,joint:["forearmL","forearmL","forearmL","cannonL"],blend:.03,soft:.02,flow:qi,fur:.009,stations:[x(m("forearmL",.002,0,.004),.032,.036,.036),x(Mn(t.forearmL,t.cannonL,.28),.0265,.031,.031),x(Mn(t.forearmL,t.cannonL,.62),.018,.0205,.0195),x(Mn(t.forearmL,t.cannonL,.9),.0165,.0175,.0165)]},{pair:!0,joint:"cannonL",blend:.012,soft:.012,flow:qi,fur:.007,stations:[x(m("cannonL",0,.018,.003),.0182,.0165,.0155),x(m("cannonL",0,-.016,.001),.0162,.0145,.0145)]},{pair:!0,joint:"forearmL",blend:.012,soft:.012,flow:qi,stations:[x(m("cannonL",-.002,.018,-.014),.008,.008,.0095),x(m("cannonL",-.002,0,-.0145),.0075,.007,.0085)]},...I("cannonL","pasternL","hoofL",.06),{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.035,soft:.025,flow:[0,-.9,-.4],fur:.01,stations:[x(m("gaskinL",-.002,-.004,-.008),.034,.034,.05),x(Mn(t.gaskinL,t.shankL,.32),.0315,.031,.04),x(Mn(t.gaskinL,t.shankL,.66),.0205,.0205,.0215),x(m("shankL",0,.012,.008),.0165,.0165,.015)]},{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.03,soft:.02,flow:[0,-.9,-.4],fur:.012,stations:[b(m("gaskinL",0,-.03,-.125),.028,.06,.04),x(m("gaskinL",-.005,-.095,-.135),.0145,.05,.028),x(m("shankL",-.001,.082,-.012),.0095,.042,.014),x(m("shankL",0,.046,-.03),.0095,.03,.011)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:qi,fur:.01,stations:[x(m("shankL",0,.046,-.032),.0098,.0085,.0085),x(m("shankL",0,.006,-.022),.0125,.017,.0125),x(m("shankL",0,-.032,-.0145),.0118,.015,.0105)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:qi,fur:.008,stations:[x(m("shankL",0,.012,.004),.0178,.0165,.016),x(m("shankL",0,-.026,.001),.0145,.014,.013)]},...I("shankL","fetlockL","clawL",.1)];return[...E,...C,...R,...L,...T].map(k=>({...k,blend:o*(k.blend??.02),soft:o*(k.soft??.015)}))}function D0(n){let{at:t,ring:{middle:[e,i,r],axis:s}}=zn(n);return(a,o,l)=>(a-t.head[0]-e)*s[0]+(o-t.head[1]-i)*s[1]+(l-t.head[2]-r)*s[2]}var nf=32;function rf({vertices:n,indices:t},e){let i=new DataView(n),r=new DataView(new ArrayBuffer(e*nf)),s=new Float64Array(t.length/3),a=(f,c)=>i.getFloat32(f*ar+4*c,!0),o=(f,c)=>i.getInt8(f*ar+c),l=0;for(let f=0;f<s.length;f++){let[c,d,p]=[t[3*f],t[3*f+1],t[3*f+2]];if(i.getUint8(c*ar+32)===zr.fur){let m=[0,1,2].map(x=>a(d,x)-a(c,x)),b=[0,1,2].map(x=>a(p,x)-a(c,x));l+=Math.hypot(m[1]*b[2]-m[2]*b[1],m[2]*b[0]-m[0]*b[2],m[0]*b[1]-m[1]*b[0])}s[f]=l}let h=7,u=()=>(h=Math.imul(h^h>>>15,739982445)+1831565813|0,((h^h>>>13)>>>0)/2**32);for(let f=0,c=0;f<e;f++){let d=l*(f+u())/e;for(;c<s.length-1&&s[c]<d;)c++;let p=[t[3*c],t[3*c+1],t[3*c+2]],m=Math.sqrt(u()),b=u(),x=[1-m,m*(1-b),m*b],g=p[x.indexOf(Math.max(...x))],y=f*nf,v=g*ar;for(let M=0;M<3;M++)r.setFloat32(y+4*M,p.reduce((S,w,_)=>S+x[_]*a(w,M),0),!0),r.setInt8(y+12+M,Math.round(i.getInt16(v+12+2*M,!0)/258)),r.setInt8(y+16+M,o(g,20+M));r.setInt8(y+15,Math.round(254*u()-127)),r.setInt8(y+19,Math.min(127,Math.round(o(g,23)*(.7+.5*u()+.35*u()**6))));for(let M=0;M<8;M++)r.setUint8(y+20+M,i.getUint8(v+24+M));for(let M=0;M<3;M++)r.setUint8(y+28+M,i.getUint8(v+33+M));r.setUint8(y+31,Math.round(255*Math.min(1,Math.max(0,i.getFloat32(v+36,!0)/.64))))}return r.buffer}var{max:io,min:Dl}=Math;function Vn(n,t){let e=n.findIndex(([c])=>c>=t),i=e<0?n.length-1:io(1,e),r=c=>{let[d,p]=[n[c-1],n[c]];return d&&p?(p[1]-d[1])/(p[0]-d[0]):void 0},s=c=>{let d=r(c)??r(c+1),p=r(c+1)??d;return d*p<=0?0:2*d*p/(d+p)},[a,o]=n[i-1],[l,h]=n[i],u=l-a,f=Dl(1,io(0,(t-a)/u));return o+f*(u*s(i-1)+f*(3*(h-o)-u*(2*s(i-1)+s(i))+f*(u*(s(i-1)+s(i))-2*(h-o))))}var sf={net:[[[0,9.5,276],[0,8.5,286],[0,1,293],[0,-11,295.5],[0,-22,292.5],[0,-32,284.5],[0,-39,273],[0,-46.5,266],[0,-51.5,255],[0,-52.5,241]],[[0,10.5,270],[8.5,9.5,281],[12,1.5,290.5],[13,-11,292.5],[12.5,-22,290],[11,-32,283],[9.5,-39.5,272],[9,-47.5,264],[7.5,-52.5,252.5],[0,-54,234]],[[0,11.5,257],[14.5,10.5,266],[23.5,4,275],[27,-8,278],[25.5,-20,276.5],[21.5,-32,271],[18.5,-40,262],[16.5,-47.5,254],[12,-52.5,243],[0,-54.5,224]],[[0,16,239],[13.5,14,245],[22.5,6.5,250],[26,-5.5,252],[27.5,-18.5,252],[25,-31.5,249],[22.5,-41,244],[19.5,-49.5,237],[13,-55,229],[0,-56.5,209]],[[0,24.5,217],[13.5,23,220],[22.5,14.5,223],[27.5,-.5,225],[29,-15.5,225],[28,-29.5,223],[25.5,-41,219],[20.5,-51.5,213.5],[13.5,-57,206],[0,-58.5,193]],[[0,33.5,192],[14,32,194],[24.5,22,196],[30,6,197],[33.5,-11.5,197],[33,-27.5,196],[29,-41,194],[22.5,-53,190],[14.5,-58.5,185],[0,-59.5,175]],[[0,42.5,167],[16,41,169],[27.5,30.5,170.5],[34.5,13,171.5],[38.5,-6.5,171.5],[38,-25.5,171],[33.5,-41.5,169],[25.5,-54.5,166],[16,-60.5,162],[0,-60.5,155]],[[0,51,144],[19,50,145],[33,40.5,146],[40,22.5,147],[45,-.5,147],[44,-23,146.5],[38,-42.5,145],[28.5,-57.5,142.5],[17.5,-63.5,139],[0,-62,134]],[[0,58.5,120],[23.5,58.5,120.5],[42,50,121],[48,28.5,121.5],[50.5,4.5,122],[47.5,-21,122],[41.5,-43.5,121],[31,-60.5,119.5],[18.5,-66,117],[0,-62.5,114]],[[0,62.5,97],[25.5,62.5,97],[46.5,53.5,97.5],[52.5,30,98],[54,5.5,98.5],[50,-20.5,98.5],[44,-44.5,98],[32.5,-62.5,97],[19.5,-68.5,95],[0,-62.5,93]],[[0,63,73],[24,62.5,73],[43.5,52.5,73],[48.5,31.5,73],[51,8,73.5],[50,-19,74],[45.5,-44.5,74],[34.5,-63.5,74],[21,-69.5,73],[0,-61.5,72]],[[0,60.5,47],[22.5,59,47],[40,49.5,47],[46,32.5,47],[48.5,8.5,47.5],[49.5,-18.5,48],[46,-43,49],[36,-61.5,51],[23,-68,58],[0,-65,60]],[[0,56,20],[21.5,53.5,20],[39,44.5,19],[46.5,29.5,18],[48.5,7,18],[48.5,-19,24],[45,-42,32],[36,-59,41],[22.5,-68,49],[0,-70,53]],[[0,40,-28],[21,37,-28],[38,26,-24],[48,8,-14],[51,-12,-2],[51,-32,12],[47,-50,26],[37,-65,38],[22,-74,47],[0,-77,51]],[[0,12,-66.5],[18.5,9.5,-63.5],[34.5,2.5,-55],[47,-7.5,-42],[53,-20.5,-26.5],[53,-36.5,-6],[47,-54.5,16.5],[34.5,-69,34.5],[18.5,-79,46.5],[0,-82,50.5]]],relief:[[44,14,139,9,4.5,6,-3.2],[41,8.5,146,9,4,6,-2],[48,5,128,9,5,16,1.9],[38,-7,163,9,5,18,1.9],[31,-13,192,8,4,14,.9],[37,-20,158,14,12,20,-1.3],[47,-26,78,12,22,24,2.2],[50,34,70,10,12,11,-2.6],[48,40,92,10,5,12,1.4],[22,11,205,9,5,26,-1.2],[22,-18,256,9,8,12,1.3],[33,-2,188,8,3,16,.5],[37,3,166,8,3,12,.4],[0,-20,288,1.7,9,8,-1.3],[0,57,104,9,14,20,-1.2]],mouth:4.7,eye:{at:[36.5,24,107],axis:[.87,.13,.47],tilt:.24,radius:17.5,width:16.6,upper:10.8,lower:8.4,iris:.15},nose:{at:[15,-7.5,288],axis:[.56,.02,.83],length:8.2,height:3.9,back:275,pad:[[-36,9],[-30,14],[-24,13.5],[-16,11.5],[-10,12.5],[-4,17],[1,18],[6,17],[14,14]]},ear:{at:[38,46,12],axis:[.7,.68,-.2],face:[.35,.05,.93],length:160,width:42,base:19},tear:[[45,16,129],[40,6,152]],jaw:[0,14,52],coat:{cheek:[7758161,6839377],forehead:[7753785,5852223],bridge:[5919051,5458757],crown:[5652272,4602674],throat:[13156531,12893619],chin:[13486271,13288893],eyeRing:[12299931,11840157],earBack:[7494729,6576463],earRim:[3024416,2762274],earInside:[12827567,12696498],noseRing:[4931898,4603705],band:1,lipSpot:1}},Il=[44,36,0],Ll={cheek:[6639935,5786946],forehead:[6307627,4997175],bridge:[5194555,4603705],crown:[5059620,3879466],throat:[8745824,7892321],chin:[11116434,10722192],eyeRing:[8548445,7826527],earBack:[8020816,6971479],band:.12,lipSpot:.35},kl={cheek:[8546639,7168341],forehead:[6242862,4997432],bridge:[7166022,5919049],crown:[4534049,3682346],eyeRing:[12035727,11247762],earBack:[8086349,6905427],earRim:[4864558,4471346],band:.3,lipSpot:.25},Rb={"White-tailed deer":{male:{along:[[0,0],[107,117],[215,235],[295,320]],above:[[0,1.12],[107,1.1],[165,1.1],[225,1.15],[290,1.14]],below:[[0,1.12],[75,1.18],[165,1.15],[225,1.14],[290,1.14]],wide:[[0,1.1],[60,1.17],[107,1.17],[165,1.16],[225,1.17],[290,1.17]],eye:1.04,iris:.15,ear:{length:165,width:44,base:20,axis:[.93,.2,-.3],at:Il},coat:{}},female:void 0,fawn:{along:[[0,0],[107,73],[215,131],[295,180]],above:[[0,.66],[50,.84],[107,.8],[165,.62],[225,.56],[290,.56]],below:[[0,.62],[75,.64],[165,.56],[225,.52],[290,.54]],wide:[[0,.64],[50,.76],[107,.77],[165,.63],[225,.55],[290,.55]],eye:.8,iris:.05,ear:{length:112,width:32,base:13},coat:{cheek:[8282960,7233104],forehead:[8146227,6048316]}}},"Red deer":{male:{along:[[0,0],[107,153],[215,326],[295,446]],above:[[0,1.48],[50,1.5],[107,1.46],[165,1.42],[225,1.52],[290,1.62]],below:[[0,1.5],[75,1.54],[165,1.44],[225,1.42],[290,1.55]],wide:[[0,1.48],[60,1.52],[107,1.5],[165,1.4],[225,1.46],[290,1.66]],eye:1.18,iris:.75,ear:{length:205,width:52,base:26,axis:[.93,.24,-.3],at:Il},coat:Ll},female:{along:[[0,0],[107,133],[215,283],[295,386]],above:[[0,1.25],[50,1.22],[107,1.18],[165,1.2],[225,1.28],[290,1.36]],below:[[0,1.27],[75,1.24],[165,1.2],[225,1.22],[290,1.32]],wide:[[0,1.26],[60,1.22],[107,1.21],[165,1.17],[225,1.22],[290,1.36]],eye:1.12,iris:.55,ear:{length:208,width:50,base:25,axis:[.66,.72,-.22]},coat:Ll},fawn:{along:[[0,0],[107,94],[215,174],[295,236]],above:[[0,.84],[50,1.02],[107,.96],[165,.8],[225,.77],[290,.8]],below:[[0,.8],[75,.82],[165,.74],[225,.71],[290,.76]],wide:[[0,.81],[50,.93],[107,.92],[165,.79],[225,.74],[290,.8]],eye:.93,iris:.2,ear:{length:142,width:38,base:17},coat:{...Ll,cheek:[7690820,6510668],forehead:[7029805,5457467]}}},"Fallow deer":{male:{along:[[0,0],[107,109],[215,211],[295,291]],above:[[0,1],[50,1.07],[107,1.07],[165,.99],[225,.93],[290,.92]],below:[[0,1],[75,1.06],[165,.98],[225,.9],[290,.92]],wide:[[0,1],[60,1.09],[107,1.09],[165,.98],[225,.9],[290,.92]],eye:1,iris:.35,ear:{length:132,width:39,base:18,axis:[.94,.16,-.3],at:Il},coat:kl},female:{along:[[0,0],[107,98],[215,189],[295,261]],above:[[0,.88],[50,.95],[107,.94],[165,.85],[225,.8],[290,.8]],below:[[0,.88],[75,.9],[165,.84],[225,.78],[290,.8]],wide:[[0,.88],[60,.92],[107,.92],[165,.84],[225,.78],[290,.8]],eye:.95,iris:.3,ear:{length:126,width:37,base:17},coat:kl},fawn:{along:[[0,0],[107,70],[215,124],[295,170]],above:[[0,.62],[50,.84],[107,.8],[165,.6],[225,.52],[290,.51]],below:[[0,.58],[75,.61],[165,.54],[225,.48],[290,.5]],wide:[[0,.6],[50,.75],[107,.77],[165,.6],[225,.51],[290,.51]],eye:.77,iris:.15,ear:{length:84,width:29,base:12},coat:{...kl,cheek:[8940624,7431255]}}}};function Cb({along:n,above:t,below:e,wide:i,eye:r,iris:s,ear:a,coat:o},l){let h=985*l/n.at(-1)[1],u=f=>f.map(([c,d])=>[c,d*h]);return{along:u(n),above:u(t),below:u(e),wide:u(i),eye:r*h,iris:s,coat:o,ear:{...a,length:a.length*h,width:a.width*h,base:a.base*h}}}function Ib(n,{along:t,above:e,below:i,wide:r,eye:s,iris:a,ear:o,coat:l}){let h=t.map(([P,E])=>[E,P]),u=t.at(-1)[1]/t.at(-1)[0],f=(P,E)=>E<0?E*u:Vn(P,E),c=([P,E,T])=>[P*Vn(r,T),E*Vn(E>0?e:i,T),f(t,T)],{at:d,axis:p,radius:m,width:b,upper:x,lower:g,tilt:y}=n.eye,v=n.nose,M=v.at[2],S=Vn(r,M),w=c(d),_=s,A=m*(_-Vn(r,d[2]));return{net:n.net.map(P=>P.map(c)),relief:n.relief.map(([P,E,T,R,C,I,L])=>{let k=Vn(r,T);return[...c([P,E,T]),R*k,C*k,I*u,L*Math.sqrt(u)]}),mouth:n.mouth,jaw:c(n.jaw),tear:[c(n.tear[0]),c(n.tear[1])],eye:{at:[w[0]-.8*A,w[1],w[2]-.3*A],axis:p,tilt:y,radius:m*_,width:b*_,upper:x*_,lower:g*_,iris:a},nose:{at:c(v.at),axis:v.axis,length:v.length*S,height:v.height*S,back:f(t,v.back),pad:v.pad.map(([P,E])=>[P*Vn(P>0?e:i,M),E*S])},ear:{at:c(o.at??n.ear.at),axis:o.axis??n.ear.axis,face:n.ear.face,length:o.length,width:o.width,base:o.base},coat:{...n.coat,...l},from:{plain:n,home:({x:P,y:E,z:T})=>{let R=T<0?T/u:Vn(h,T);return new Z(P/Vn(r,R),E/Vn(E>0?e:i,R),R)}}}}function Lb(n,{ring:t,skull:e,at:i},r){let a=new Z(...t.middle).multiplyScalar(1e3),o=new Z(...t.axis).normalize(),l=new Z(0,o.z,-o.y),h=e/.3,u=n[0].length-1,f=(g,y,v)=>{let M=1e3*(1-g/(700*h)),S=Math.cos(y);return a.clone().addScaledVector(o,g).addScaledVector(l,(M*(S>0?t.nape:t.throat)+v)*S).add(new Z((M*t.wide+v)*Math.sin(y),0,0))},c=g=>{let y=g.clone().sub(a).addScaledVector(o,-d(g)).normalize();for(let v=0;v<6;v++){let[M,S,w]=[g.x,g.y,g.z].map((_,A)=>_/1e3+i.head[A]);g.addScaledVector(y,-1e3*r.distance(M,S,w,r.near(M,S,w,.05))-.8)}return g},d=g=>g.clone().sub(a).dot(o),p=n.slice(0,-1).map((g,y)=>g.map(v=>{let M=new Z(...v),S=d(M);if(y<n.length-6||S>60*h)return M;let w=M.clone().sub(a).addScaledVector(o,-S),_=w.dot(l),A=f(io(0,S),Math.atan2(w.x/t.wide,_/(_>0?t.nape:t.throat)),2),P=w.length()<A.clone().sub(a).addScaledVector(o,-io(0,S)).length(),E=Dl(1,io(0,P?(60*h-S)/(36*h):(34*h-S)/(26*h)));return M.lerp(A,P?E:E*E*(3-2*E))})),m=p.at(-1),b=m.map((g,y)=>c(f(-6*h,y*Math.PI/u,0))),x=m.map((g,y)=>f(Dl(14*h,.5*io(0,d(g))),y*Math.PI/u,1));return[...p,x,b].map(g=>g.map(({x:y,y:v,z:M},S)=>[S%u?y:0,v,M]))}var of=new Map;function af(n){let t=`${n.kind} ${n.role}`,e=of.get(t);if(e)return e;let i=Rb[n.kind][n.role],r=zn(n),s=i?Ib(sf,Cb(i,r.skull)):sf,{middle:[a,o,l],axis:h}=r.ring,u={...s,net:Lb(s.net,r,new no(k0(n))),neck:{at:[1e3*a,1e3*o,1e3*l],axis:h}};return of.set(t,u),u}var qe={skull:0,ear:1,upperLid:2,lowerLid:3,jaw:4,nostril:5,eye:6},Ne={fur:0,leather:1,rim:2,ear:3,eye:4,dark:5,mouth:6};function kb({ear:{at:n,axis:t,face:e,length:i,width:r,base:s}}){let a=fn(n),o=fn(t).normalize(),l=fn(e).addScaledVector(o,-fn(e).dot(o)).normalize(),h=l.clone().cross(o),u=[[0,ur],[.05,ur],[.14,2.5],[.28,1.7],[.5,1.24],[.8,1.05],[1,.9]],f=[[0,s],[.06,s*1.08],[.17,r*.7],[.32,r*.93],[.52,r],[.68,r*.9],[.82,r*.67],[.92,r*.4],[.975,r*.19],[1,.6]],c=i/160;function d(p,m,b){let x=Vn(u,Ve(0,p)),y=Vn(f,Ve(0,p))*(1+.09*St(.1,.4,p)*m*m*(m>0?-1:1))/(x>ur/2?1:vn(x)),v=m*x,M=l.clone().multiplyScalar(Ii(v)).addScaledVector(h,-vn(v));return a.clone().addScaledVector(o,p*i).addScaledVector(l,-.5*y*(1-Ii(x))+y-9*c*p*p).addScaledVector(h,c*(5*vn(ur*p)-6*p*p)).addScaledVector(M,b*c-y)}return{shell:d,root:a,out:o,front:l,across:h}}var{PI:ur,abs:_n,atan2:Fl,cos:Ii,exp:Li,hypot:Nl,max:Ve,min:hr,sin:vn,sqrt:Ul}=Math,ai=(n,t=0,e=1)=>hr(e,Ve(t,n)),Se=(n,t,e)=>n+(t-n)*e,St=(n,t,e)=>{let i=ai((e-n)/(t-n));return i*i*(3-2*i)},fn=([n,t,e])=>new Z(n,t,e);function Db({net:n,relief:t,mouth:e}){let i=n.length,r=n[0].length,s=r-1,a=r/2,o=n.map(m=>m.map(fn)),l=o.map(m=>m.map(b=>b.clone())),h=r+4,u=new Float64Array(3*h*(i+4));function f(m,b){if(m<0||b<0||b>s){let[y,v,M]=f(_n(m),b<0?-b:b>s?2*s-b:b);return[m<0!=(b<0||b>s)?-y:y,v,M]}if(m<i)return l[m][b].toArray();let x=f(i-1,b),g=f(2*i-2-m,b);return[2*x[0]-g[0],2*x[1]-g[1],2*x[2]-g[2]]}let c=()=>{for(let m=-2;m<i+2;m++)for(let b=-2;b<r+2;b++)u.set(f(m,b),3*((m+2)*h+b+2))},d=m=>[(1-m)**3/6,(3*m**3-6*m*m+4)/6,(3*(m+m*m-m**3)+1)/6,m**3/6];function p(m,b){let x=ai(Math.floor(m),-1,i-1),g=ai(Math.floor(b),-1,s),y=d(m-x),v=d(b-g),M=0,S=0,w=0;for(let _=0;_<4;_++)for(let A=0;A<4;A++){let P=y[_]*v[A],E=3*((x+_+1)*h+g+A+1);M+=P*u[E],S+=P*u[E+1],w+=P*u[E+2]}return new Z(M,S,w)}c();for(let m=0;m<4;m++)l=l.map((b,x)=>b.map((g,y)=>g.clone().add(o[x][y]).sub(p(x,y)))),c();return(m,b)=>{let x=p(m,b),g=.02,y=0;for(let[v,M,S,w,_,A,P]of t){let E=((_n(x.x)-v)/w)**2+((x.y-M)/_)**2+((x.z-S)/A)**2;E<9&&(y+=P*Li(-E))}if(y-=(1-St(e-.4,e+.5,m))*2.6*Li(-(((b-a)/.17)**2)),_n(y)>.001){let v=p(m+g,b).sub(p(m-g,b));x.addScaledVector(p(m,b+g).sub(p(m,b-g)).cross(v).normalize(),y)}return(b===0||b===s||m===0)&&(x.x=0),x}}var ro=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],Sn=(n,t,e)=>[Se(n[0],t[0],e),Se(n[1],t[1],e),Se(n[2],t[2],e)];function cf(n,t){let e=Object.fromEntries(Object.entries(n.coat).map(([p,m])=>[p,ro(typeof m=="number"?0:m[t])])),{band:i,lipSpot:r}=n.coat,{plain:s,home:a}=n.from??{plain:n,home:p=>p},{eye:o,nose:l,ear:h}=s,u=fn(o.at).addScaledVector(fn(o.axis).normalize(),o.radius*.9),f=l.at[2],c=fn(h.at),d={from:fn(s.tear[0]),to:fn(s.tear[1])};return(p,m)=>{let b=a(p),x=_n(b.x),g=f-b.z,y=St(.2,.85,m.y),v=Sn(e.cheek,e.bridge,Ve(y,1-St(42,122,g-.8*Ve(0,b.y+8))));v=Sn(v,e.forehead,y*St(120,170,g)),v=Sn(v,e.crown,St(.5,.95,m.y)*St(195,235,g)*(1-St(14,40,x)));let M=St(.35,.8,-m.y);v=Sn(v,e.throat,M*St(70,130,g)*(1-St(205,245,g)));let S=St(25.5,30,-b.y)*(1-St(45,80,g));v=Sn(v,e.chin,S);let w=St(3,12,x-.4*Ve(0,b.y)),_=g-16-.3*Ve(0,b.y+6);v=Sn(v,e.noseRing,(1-St(6,12,_))*(1-S)),v=Sn(v,e.chin,i*w*(.42+.38*St(-14,2,b.y))*St(6,12,_)*(1-St(13,25,_)));let A=Li(-(((g-41)/9)**2)-((b.y+34)/5)**2)*St(8,16,x);v=Sn(v,[.13,.1,.085],r*ai(1.25*A));let P=new Z(x,b.y,b.z).sub(u),E=Nl(P.z*.8,P.y*1.05,P.x*.5),T=.62+.38*St(4,12,_n(P.y));v=Sn(v,e.eyeRing,.9*T*Li(-(((E-17.5)/4.6)**2))),v=Sn(v,e.noseRing,.85*St(14,11,E));let R=ai((b.z-d.from.z)/(d.to.z-d.from.z)),C=d.from.clone().lerp(d.to,R);v=Sn(v,e.noseRing,.8*(1-.6*R)*Li(-(C.sub(P.add(u)).lengthSq()/8)));let I=new Z(x,b.y,b.z).distanceTo(c);return Sn(v,e.earInside,.6*Li(-((I/15)**2))*St(0,8,b.z-c.z))}}function lf(n,t=2,e=t<2?0:11e4){let i=[.34,.62,1][t],r=O=>Ve(2,Math.round(O*i)),s=Db(n),a=n.net.length-1,o=n.net[0].length-1,l=(o+1)/2,h=[],u=[],f=new Z(0,0,-1);function c({p:O,flow:H=f,part:j=qe.skull,stuff:Q=Ne.fur,share:G=0,sky:Y=1,cover:tt=1,uv:K=[0,0],dye:it}){return h.push({p:O,flow:H,part:j,stuff:Q,share:G,sky:Y,cover:tt,uv:K,dye:it}),h.length-1}let d=(O,H,j,Q)=>u.push(O,H,j,H,Q,j),p={u:[7.05,10.1],v:[1.8,4.2]},m={u:[10.4,13.8],v:[.4,3.5]},b={u:[.4,2.45],v:[1.35,3.8]};function x(O){let H=[0],j=0;for(let[Q,G]of O){let Y=r(G);for(let tt=1;tt<=Y;tt++)H.push(tt===Y?Q:Se(j,Q,tt/Y));j=Q}return H}let g=x([[b.u[0],5],[b.u[1],18],[n.mouth,14],[p.u[0],18],[p.u[1],22],[m.u[0],3],[m.u[1],20],[a,9]]),y=x([[m.v[0],4],[b.v[0],7],[p.v[0],4],[m.v[1],12],[b.v[1],4],[p.v[1],4],[l,8],[o,26]]),v=n.nose.length/8.2,[M,S]=[0,n.mouth].map(O=>s(O,l).z),w=n.jaw[2],_=O=>{let{z:H}=s(hr(O,n.mouth),l);return ai((H-S)/(M-S)*(M-w)/(H-w))},A=(O,H)=>Se(_(O),1,St(l,l+2.2,H))*(1-St(8.6,11.4,O));function P(O,H,j){let Q=_n(O.x),G=St(-1.4,1.4,(Vn(n.nose.pad,O.y)-Q)/v)*St(-1.6,1.6,(O.z-n.nose.back)/v-.012*(Q/v)**2+8*St(-6,-20,O.y/v)),Y=Se(1,.4,St(n.mouth-3,n.mouth,H)),tt=(1-St(n.mouth-.3,n.mouth+.15,H))*(1-St(.07*Y,.26*Y,_n(j-l)));return Ve(G,tt)}function E(O,H){let j=s(O,H),Q=.03,G=s(hr(a,O+Q),H).sub(s(Ve(0,O-Q),H));if(G.normalize(),n.neck){let{at:K,axis:it}=n.neck,V=fn(it).normalize().negate(),X=-j.clone().sub(fn(K)).dot(V);G.lerp(V,1-St(12,45,X)).normalize()}let Y=P(j,O,H),tt=H>l||H===l&&O>n.mouth;return{p:j,flow:G,part:tt?qe.jaw:qe.skull,stuff:Y>.5?Ne.leather:Ne.fur,share:tt?A(O,H):0,sky:1-.45*Li(-(((H-l)/.12)**2))*(1-St(n.mouth-.2,n.mouth+.4,O))-.3*St(6.6,9,H),cover:1-Y,uv:[300-j.z+.3*j.y,12*v*H],dye:void 0}}let T=(O,H,j)=>H>O.u[0]&&H<O.u[1]&&j>O.v[0]&&j<O.v[1],R=[p,m,b],C=g.map(O=>y.map(H=>R.some(j=>T(j,O,H))?-1:c(E(O,H)))),I=y.indexOf(l),L=g.indexOf(n.mouth),k=g.slice(0,L).map(O=>c({...E(O,l),part:qe.jaw,share:A(O,l)})),D=(O,H,j)=>j&&H===I&&O<L?k[O]:C[O][H];for(let O=0;O+1<g.length;O++)for(let H=0;H+1<y.length;H++){let j=(g[O]+g[O+1])/2,Q=(y[H]+y[H+1])/2;if(R.some(Y=>T(Y,j,Q)))continue;let G=H>=I;d(D(O,H,G),D(O,H+1,G),D(O+1,H,G),D(O+1,H+1,G))}function F(O){let[H,j]=O.u.map(K=>g.indexOf(K)),[Q,G]=O.v.map(K=>y.indexOf(K)),Y=[],tt=(K,it)=>Y.push({id:C[K][it],u:g[K],v:y[it]});for(let K=Q;K<G;K++)tt(H,K);for(let K=H;K<j;K++)tt(K,G);for(let K=G;K>Q;K--)tt(j,K);for(let K=j;K>H;K--)tt(K,Q);return Y}function B(O,H,j){let Q=O;for(let G=1;G<=H;G++){let Y=O.map((tt,K)=>c(j(G/H,K)));Y.forEach((tt,K)=>{let it=(K+1)%Y.length;d(Q[K],Q[it],tt,Y[it])}),Q=Y}return Q}function N(O,H,j){let Q=1/0,G=[0,0],Y=new Z;for(let tt=1,[K,it]=[Se(O.u[0],O.u[1],.5),Se(O.v[0],O.v[1],.5)];tt>.004;tt*=.35){for(let V=-4;V<=4;V++)for(let X=-4;X<=4;X++){let q=K+V/8*tt*(O.u[1]-O.u[0]),et=it+X/8*tt*(O.v[1]-O.v[0]),rt=Y.copy(s(q,et)).sub(H).cross(j).lengthSq();rt<Q&&(Q=rt,G=[q,et])}[K,it]=G}return G}function U(O,H,j,Q,G,Y,tt){let K=(ut,st)=>{let ht=s(ut,st).sub(H);return[ht.dot(Q),ht.dot(G),ht.dot(j)]},it=O.dot(Q),V=O.dot(G),X=.04,[q,et,rt]=K(Y,tt);for(let ut=0;ut<4&&Nl(it-q,V-et)>.02;ut++){let[st,ht]=K(Y+X,tt),[dt,mt]=K(Y,tt+X),vt=(st-q)/X,ct=(dt-q)/X,Rt=(ht-et)/X,Tt=(mt-et)/X,gt=vt*Tt-ct*Rt;if(_n(gt)<.001)break;Y+=ai((Tt*(it-q)-ct*(V-et))/gt,-.4,.4),tt+=ai((vt*(V-et)-Rt*(it-q))/gt,-.4,.4),[q,et,rt]=K(Y,tt)}return{u:Y,v:tt,height:rt}}function z(){let{at:O,axis:H,tilt:j,radius:Q,width:G,upper:Y,lower:tt}=n.eye,K=fn(O),it=fn(H).normalize(),V=new Z(0,0,1).addScaledVector(it,-it.z).normalize(),X=V.clone().multiplyScalar(Ii(j)).addScaledVector(it.clone().cross(V),vn(j)*(it.clone().cross(V).y>0?-1:1)),q=it.clone().cross(X);q.y<0&&q.negate();let et=F(p),rt=et.map(({u:Bt,v:Ut})=>{let Ue=s(Bt,Ut).sub(K),Pe=Ue.dot(q),ln=Fl(Pe/(Pe>0?Y:tt),Ue.dot(X)/G),ni=Ve(0,Ii(ln))**8;return{a:ln,x:G*Ii(ln)*(1+.16*ni),y:(Pe>0?Y:tt)*Math.sign(vn(ln))*_n(vn(ln))**1.25-1.8*ni}}),ut=(Bt,Ut,Ue)=>{let{x:Pe,y:ln}=rt[Bt],ni=Nl(Pe,ln),ii=(ni+Ut)/Q;return K.clone().addScaledVector(it,Ue*Ii(ii)).addScaledVector(X,Ue*vn(ii)*Pe/ni).addScaledVector(q,Ue*vn(ii)*ln/ni)},st=Bt=>Bt.clone().sub(K).addScaledVector(it,-Bt.clone().sub(K).dot(it)),ht=[[5,2,1],[3.5,2.1,.85],[2.2,1.9,.5],[1.15,1.5,.15],[.4,.95,0],[-.1,.3,0],[-.1,-.4,0]],dt=r(14),mt=dt+ht.length,vt=Q+ht[0][1],ct=et.map(({u:Bt,v:Ut})=>st(s(Bt,Ut))),Rt=et.map((Bt,Ut)=>st(ut(Ut,ht[0][0],vt))),Tt=Rt.map(Bt=>Bt.clone().multiplyScalar(1.5)),gt=(Bt,Ut)=>Ut<.45?ct[Bt].clone().lerp(Tt[Bt],.5*St(0,.45,Ut)+.5*Ut/.45):Tt[Bt].clone().lerp(Rt[Bt],(Ut-.45)/.55),Nt=et.map(({u:Bt,v:Ut})=>({u:Bt,v:Ut,height:0})),Jt=h.length;B(et.map(({id:Bt})=>Bt),mt,(Bt,Ut)=>{let Ue=Math.round(Bt*mt),Pe=rt[Ut].y>0,ln=_n(vn(rt[Ut].a)),ni=Pe?qe.upperLid:qe.lowerLid,ii=(.9*Y+.55*tt)/Q/(ur/2)*ln*(Pe?.86:.2),En=Ue-dt-1,[Qi,Rr,Gs]=ht[Ve(0,En)],xe=hr(1,Ue/(dt+1)),Bn=En<0?gt(Ut,xe):st(ut(Ut,Qi,Q+Rr));Gs>0&&(Nt[Ut]=U(Bn,K,it,X,q,Nt[Ut].u,Nt[Ut].v));let yn=Nt[Ut],zi=Ul(Ve(0,(Q+Rr)**2-Bn.lengthSq())),Vi=1.6,rs=(zi-yn.height)/Vi,Ws=yn.height+Vi*(rs>30?rs:Math.log1p(Li(rs))),tr=En<0?Se(yn.height,Ws,St(0,.4,xe)):Se(zi,Ws,Gs),ss=En<0?(Pe?1.2:.4)*ln*Li(-(((xe-.88)/.08)**2)):0,Cr=E(yn.u,yn.v),Ee=En<0?0:St(1.5,3,En);return Cr.p.copy(K).add(Bn).addScaledVector(it,tr-ss),Cr.flow.addScaledVector(Bn.clone().normalize(),.9*St(.2,.9,xe)).normalize(),{...Cr,part:ni,share:ii*(En<0?.6*St(.6,1,xe):Se(.6,1,St(0,3,En))),stuff:Ee>.5?Ne.rim:Ne.fur,cover:1-Ee,sky:1-.22*St(.3,1,xe)-.25*ss}});let se=r(44),Kt=r(18),be=[c({p:K.clone().addScaledVector(it,Q+1.9),part:qe.eye,stuff:Ne.eye,cover:0,flow:it})];for(let Bt=1;Bt<=Kt;Bt++){let Ut=Bt/Kt*1.45,Ue=Q+1.9*(1-St(0,.72,Ut)),Pe=Array.from({length:se},(ni,ii)=>{let En=2*ur*ii/se,Qi=K.clone().addScaledVector(it,Ue*Ii(Ut)).addScaledVector(X,Ue*vn(Ut)*Ii(En)).addScaledVector(q,Ue*vn(Ut)*vn(En));return c({p:Qi,part:qe.eye,stuff:Ne.eye,cover:0,flow:it})}),ln=X.clone().cross(q).dot(it)>0;Pe.forEach((ni,ii)=>{let En=(ii+1)%se,[Qi,Rr]=ln?[ii,En]:[En,ii];be.length===1?u.push(be[0],Pe[Qi],Pe[Rr]):d(be[Qi],Pe[Qi],be[Rr],Pe[Rr])}),be=Pe}let Je=Jt+(dt+3)*et.length;return et.map((Bt,Ut)=>Je+Ut)}function J(){let{shell:O,root:H,out:j,front:Q,across:G}=kb(n),Y=F(m),tt=Y.map(({u:ct,v:Rt})=>{let Tt=s(ct,Rt).sub(H);return Fl(Tt.dot(G),-Tt.dot(Q))/ur}),K=tt.indexOf(hr(...tt)),it=ct=>[...ct.slice(K),...ct.slice(0,K)],V=it(Y),X=it(tt),[q,et]=N(m,H,j),rt=B(V.map(({id:ct})=>ct),r(14),(ct,Rt)=>{let{u:Tt,v:gt}=V[Rt],Nt=E(Se(Tt,q,.62*ct),Se(gt,et,.62*ct)),Jt=ct**2.4,se=Nt.flow.clone().lerp(j,Jt).normalize();return Nt.p.lerp(O(-.16*(1-ct),X[Rt],0),Jt),{...Nt,flow:se,part:qe.ear,share:.3*Jt,sky:1-.3*Jt,stuff:Ne.fur,cover:1}}),ut=[...X,1],st=r(46),ht=ct=>Se(.3,1,St(0,.16,ct));function dt(ct){let Rt=[];for(let Tt=0;Tt<=st;Tt++){let gt=ct&&Tt===0?-.1:1-(1-Tt/st)**1.25;Rt.push(ut.map((Nt,Jt)=>{if(!ct&&Tt===0)return rt[Jt%rt.length];let se=Jt===0?-1:Nt,Kt=Ve(St(.75,1,_n(se))*St(.12,.3,gt),St(.9,1,gt)),be=ct?Se(Se(3.4,1.8,St(0,.4,gt)),.7,Kt):0,Je=O(gt,se,be),Bt=O(hr(1,gt+.01),se,be).sub(O(gt-.01,se,be)).normalize(),Ut=ct?Bt.addScaledVector(G,-.9*se).addScaledVector(Q,.5).normalize():Bt.addScaledVector(G,.25*se).normalize();return c({p:Je,flow:Ut,part:qe.ear,share:ht(gt),stuff:Ne.ear,uv:[gt,se],cover:ct?.999:1,sky:ct?Se(.2,.95,St(.02,.55,gt)*(.6+.4*_n(se)))*St(-.1,.03,gt):1})}))}for(let Tt=0;Tt<st;Tt++)for(let gt=0;gt<ut.length-1;gt++){let[Nt,Jt,se,Kt]=[Rt[Tt][gt],Rt[Tt][gt+1],Rt[Tt+1][gt],Rt[Tt+1][gt+1]];ct?d(Jt,Nt,Kt,se):d(Nt,Jt,se,Kt)}if(ct){let Tt=c({p:O(-.2,0,0).lerp(O(-.2,1,0),.5),part:qe.ear,stuff:Ne.dark,cover:0,sky:0});for(let gt=0;gt<ut.length-1;gt++)u.push(Tt,Rt[0][gt],Rt[0][gt+1])}return Rt}let mt=dt(!1),vt=dt(!0);for(let ct=0;ct<st;ct++){let Rt=ut.length-1;d(mt[ct][Rt],vt[ct][Rt],mt[ct+1][Rt],vt[ct+1][Rt]),d(vt[ct][0],mt[ct][0],vt[ct+1][0],mt[ct+1][0])}for(let ct=0;ct<ut.length-1;ct++)d(mt[st][ct],mt[st][ct+1],vt[st][ct],vt[st][ct+1])}function $(){let{at:O,axis:H,length:j,height:Q}=n.nose,G=fn(H).normalize(),[Y,tt]=N(b,fn(O),G),K=s(Y,tt),it=new Z(.86,.35,-.5).addScaledVector(G,-G.dot(new Z(.86,.35,-.5))).normalize(),V=G.clone().cross(it);V.y<0&&V.negate();let X=F(b),q=X.map(({u:mt,v:vt})=>{let ct=s(mt,vt).sub(K),Rt=Fl(ct.dot(V)/Q,ct.dot(it)/j),Tt=j*Ii(Rt),gt=Q*vn(Rt)*(1-.45*Ii(Rt));return{x:Tt,y:gt+.045*Ve(0,Tt+3)**2-1.2}}),et=(mt,vt)=>{let{x:ct,y:Rt}=q[mt];return K.clone().addScaledVector(it,ct*vt).addScaledVector(V,Rt*vt)},rt=r(12),ut=[[1,-.3],[.95,.5],[.87,2],[.76,5],[.6,9.5],[.32,14],[0,16]],st=rt+ut.length,ht=X.map(({u:mt,v:vt})=>{let ct=s(mt,vt).sub(K);return ct.addScaledVector(G,-ct.dot(G))}),dt=X.map(({u:mt,v:vt})=>({u:mt,v:vt,height:0}));B(X.map(({id:mt})=>mt),st,(mt,vt)=>{let ct=Math.round(mt*st),{x:Rt,y:Tt}=q[vt],gt=it.clone().multiplyScalar(Rt).addScaledVector(V,1.6*Tt).normalize(),Nt=St(-4,5,Rt);if(ct>rt){let Ut=ct-rt-1,[Ue,Pe]=ut[Ut];return{p:et(vt,Ue).addScaledVector(G,.8*Nt-Pe).addScaledVector(new Z(-.35,.1,0),Pe),flow:gt,part:qe.nostril,share:1-.1*Ut,stuff:Ne.leather,cover:0,sky:[.85,.6,.34,.14,.05,.02,.02][Ut]}}let Jt=ct/(rt+1),se=ht[vt].clone().lerp(et(vt,1).sub(K),Jt),Kt=U(se,K,G,it,V,dt[vt].u,dt[vt].v),be=E(Kt.u,Kt.v);dt[vt]=Kt;let Je=(.7+1.3*Nt)*Li(-(((Jt-.8)/.24)**2));be.p.copy(K).add(se).addScaledVector(G,Se(Kt.height,.8*Nt+.3,St(.45,1,Jt))+Je);let Bt=be.cover*(1-St(.7,.92,Jt));return{...be,cover:Bt,stuff:Bt<.5?Ne.leather:Ne.fur,flow:Bt>.5?be.flow:gt,part:qe.nostril,share:St(.2,1,Jt)}})}function nt(){let O=v,H=r(7),j=[.4,.24,.22],Q=[.1,.075,.075],G=[.74,.69,.57],Y=g.slice(0,L+1).map(st=>({u:st,p:s(st,l)})),tt=st=>{let ht=st?qe.jaw:qe.skull,dt=[...Y,{u:n.mouth,p:Y.at(-1).p.clone().add(new Z(-6*O,0,-26*O))}].map(({u:mt,p:vt})=>Array.from({length:H+1},(ct,Rt)=>{let Tt=Rt/H,gt=St(n.mouth-2.5,n.mouth,mt),Nt=st?0:.5*vn(vt.z/O*1.3)*St(.3,.7,Tt);return c({p:new Z(vt.x*(1-Tt),vt.y+(st?-5:7)*O*vn(Tt*ur/2)+Nt*O,vt.z-9*O*Tt),part:ht,stuff:Ne.mouth,share:st?A(mt,l):0,cover:0,sky:.75*(1-.85*gt)*(1-.5*Tt),dye:Sn(Q,j,St(.12,.45,Tt))})}));for(let mt=0;mt+1<dt.length;mt++)for(let vt=0;vt<H;vt++){let[ct,Rt,Tt,gt]=[dt[mt][vt],dt[mt+1][vt],dt[mt][vt+1],dt[mt+1][vt+1]];st?d(ct,Rt,Tt,gt):d(Rt,ct,gt,Tt)}return dt.at(-1)},[K,it]=[tt(!1),tt(!0)];for(let st=0;st<H;st++)d(K[st],K[st+1],it[st],it[st+1]);let V=Y[0].p,X=Y.at(-1).p,q=V.z-X.z-8*O,et=r(8),rt=r(14),ut=Array.from({length:rt+1},(st,ht)=>{let dt=ht/rt,mt=9.5*O*Ul(Ve(0,1-(1-hr(1,dt/.35))**2))+.05,vt=V.z-11*O-q*dt,ct=s(n.mouth*hr(1,.45+.6*dt),l).y-2*O;return Array.from({length:et+1},(Rt,Tt)=>{let gt=ur*Tt/et;return c({p:new Z(Ve(0,mt*vn(gt)),ct+.36*mt*Ii(gt)-.5*O*Li(-((mt*vn(gt)/(1.5*O))**2)),vt),part:qe.jaw,share:1,stuff:Ne.mouth,cover:0,sky:.75*(1-.8*dt),dye:[.47,.3,.29]})})});for(let st=0;st<rt;st++)for(let ht=0;ht<et;ht++)d(ut[st][ht],ut[st][ht+1],ut[st+1][ht],ut[st+1][ht+1]);for(let st=0;st<4;st++){let ht=.25+.42*st,dt=s(ht,l),mt=s(ht+.2,l).sub(s(Ve(0,ht-.2),l)).normalize(),vt=(2.5-.35*st)*O,ct=new Z(-mt.z,0,mt.x).normalize().multiplyScalar(dt.x>0?1:-1);ct.z>0&&ct.negate();let Rt=dt.clone().addScaledVector(ct,4.5*O),Tt=[[-.6,-5],[.6,-5],[1,1.5],[.8,3.4-.3*st],[-.8,3.4-.3*st],[-1,1.5]],[gt,Nt]=[0,1.6].map(Kt=>Tt.map(([be,Je])=>c({p:Rt.clone().addScaledVector(mt,be*vt).addScaledVector(ct,Kt*O*(1-.12*(Je+5))).add(new Z(0,Je*O,0)),part:qe.jaw,share:1,stuff:Ne.mouth,cover:0,sky:.8,dye:Sn(Q,G,St(-4,-1,Je))}))),Jt=new Z().crossVectors(h[gt[1]].p.clone().sub(h[gt[0]].p),h[gt[2]].p.clone().sub(h[gt[0]].p)).dot(ct)<0,se=(Kt,be,Je)=>Jt?u.push(Kt,be,Je):u.push(Kt,Je,be);for(let Kt=1;Kt<5;Kt++)se(gt[0],gt[Kt],gt[Kt+1]),se(Nt[0],Nt[Kt+1],Nt[Kt]);for(let Kt=0;Kt<6;Kt++){let be=(Kt+1)%6;se(gt[Kt],Nt[Kt],gt[be]),se(gt[be],Nt[Kt],Nt[be])}}}let at=[[.09,.075,.07],[.09,.075,.07]],yt=[[.3,.27,.24],[.3,.27,.24]],bt=hf(907),Et=[];function Qt(O){let{at:H,axis:j}=n.eye,Q=fn(H),G=fn(j).normalize();O.forEach((Y,tt)=>{let{p:K,part:it,share:V}=h[Y],X=h[O[(tt+1)%O.length]].p,q=it===qe.upperLid,et=K.clone().sub(Q),rt=et.addScaledVector(G,-et.dot(G)).normalize(),ut=X.clone().sub(K).normalize(),st=ai(_n(rt.y)*1.25-.18)*(rt.z>0?1-.45*rt.z:1);for(let ht=0;ht<(q?2:1);ht++){let dt=.5*(bt()-.5)-.25*rt.z;Et.push({p:K.clone().lerp(X,bt()).addScaledVector(G,.15*ht),n:rt.clone().addScaledVector(G,.2).normalize(),flow:G.clone().addScaledVector(rt,q?.25:.7).addScaledVector(ut,dt).normalize(),curl:.3*(bt()-.5),lift:q?.75:.2,joint:it,share:V,sky:.9,chance:0,length:Ve(1.5,(q?11:4.5)*st*(.8+.35*bt())),width:q?.24:.16,dyes:at})}})}function ve(){let O=[{u:[1.8,4.2],v:[3.5,4.7],rows:4,each:5,length:34,fall:.35},{u:[1.2,3.8],v:[5.5,7.6],rows:3,each:5,length:30,fall:.9},{u:[7,8],v:[1.6,2],rows:1,each:3,length:34,fall:-.6},{u:[7.2,9.2],v:[4.5,5.1],rows:2,each:3,length:42,fall:.6}];for(let{u:[H,j],v:[Q,G],rows:Y,each:tt,length:K,fall:it}of O)for(let V=0;V<Y;V++)for(let X=0;X<tt;X++){let q=Se(H,j,(X+.25+.5*bt())/tt),et=Se(Q,G,(V+.25+.5*bt())/Y),rt=.03,ut=E(q,et),st=s(q,et+rt).sub(s(q,et-rt)).cross(s(q+rt,et).sub(s(q-rt,et))).normalize();Et.push({p:ut.p,n:st,flow:ut.flow.clone().addScaledVector(st,1.3).add(new Z(0,-it,.2)).normalize(),curl:.5*(bt()-.5),lift:-.15,joint:ut.part,share:ut.share,sky:1,chance:.02+.98*bt(),length:K*(.6+.6*bt()),width:.17,dyes:bt()<.5?at:yt})}}let le=z();return J(),$(),t&&(nt(),Qt(le),ve()),Fb(n,h,u,e,Et)}function hf(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function Fb(n,t,e,i,r){let s=t.length,a=new Map,o=new Int32Array(s),l=[];t.forEach(({p:y,part:v,stuff:M},S)=>{let w=Math.round(y.x*64)*73856093^Math.round(y.y*64)*19349663^Math.round(y.z*64)*83492791,_=(M===Ne.mouth?3:0)+(v===qe.jaw?1:M===Ne.eye?2:0),A=w*6+_,P=a.get(A);P===void 0&&(P=l.length,a.set(A,P),l.push(new Z)),o[S]=P});let h=new Z,u=new Z;for(let y=0;y<e.length;y+=3){let[v,M,S]=[e[y],e[y+1],e[y+2]];h.copy(t[M].p).sub(t[v].p).cross(u.copy(t[S].p).sub(t[v].p));for(let w of[v,M,S])l[o[w]].add(h)}let f=t.map(({p:y},v)=>{let M=l[o[v]].clone();return _n(y.x)<1e-4&&(M.x=0),M.lengthSq()>1e-12?M.normalize():M.set(0,0,1)}),c=new ArrayBuffer(2*s*48),d=new DataView(c),p=[cf(n,0),cf(n,1)],m=t.map((y,v)=>p.map((M,S)=>Nb(n,y,f[v],M,S))),b=y=>Math.round(ai(y,-1,1)*32767),x=y=>Math.round(ai(y)*255);for(let y of[1,-1])t.forEach(({p:v,flow:M,part:S,stuff:w,share:_,sky:A,cover:P,uv:E},T)=>{let R=(y>0?T:s+T)*48,C=f[T];for(let I of[y*v.x,v.y,v.z])d.setFloat32(R,I/1e3,!0),R+=4;for(let I of[y*C.x,C.y,C.z,A,y*M.x,M.y,M.z,P])d.setInt16(R,b(I),!0),R+=2;for(let I of[S,w,x(_),y>0?0:1])d.setUint8(R++,I);for(let I of E)d.setFloat32(R,I,!0),R+=4;for(let I of m[T]){for(let L of I)d.setUint8(R++,x(L));d.setUint8(R++,255)}});let g=new Uint32Array(2*e.length);g.set(e);for(let y=0;y<e.length;y+=3)g[e.length+y]=e[y]+s,g[e.length+y+1]=e[y+2]+s,g[e.length+y+2]=e[y+1]+s;return{vertices:c,indices:g,hairs:Ob(n,t,f,m,e,i,r)}}function Nb(n,t,e,i,r){if(t.dye)return t.dye;if(t.stuff===Ne.leather||t.stuff===Ne.rim)return[.11,.095,.09];if(t.stuff!==Ne.ear)return i(t.p,e);let{earBack:s,earRim:a,earInside:o}=n.coat,[l,h]=t.uv,u=Ve(St(.8,1,_n(h))*St(.2,.4,l),St(.86,1,l));if(t.cover<1)return Sn(ro(o[r]),ro(a[r]),.75*St(.35,1,u));let f=Sn(ro(s[r]),ro(a[r]),.85*u);return Sn(i(t.p,e),f,St(0,.12,l))}function Ub(n,{p:t,stuff:e,cover:i,uv:r,part:s},a){if(e===Ne.ear){let[f,c]=r;if(i<1){let d=Ve(St(.45,.9,_n(c)),1-St(.12,.4,f));return{length:Se(26,9,Ve(St(.6,1,_n(c)),St(.7,1,f))),width:.2,lift:.55,dense:Se(.14,.6,d)}}return{length:Se(8,5,St(0,.3,f)),width:.24,lift:.22,dense:1}}let{plain:o,home:l}=n.from??{plain:n,home:f=>f},h=o.nose.at[2]-l(t).z,u=Se(2.2,6.5,St(12,110,h));return u=Se(u,9.5,St(.4,.95,a.y)*St(170,240,h)),u=Se(u,15,St(.1,.8,-a.y)*St(130,230,h)),u=Se(u,13,St(255,300,h)),(s===qe.upperLid||s===qe.lowerLid)&&(u=hr(u,3.4)),{length:u,width:Se(.2,.3,St(2,9,u)),lift:.24,dense:St(.35,.9,i)}}function Bb(n){let t=new ArrayBuffer(n*32),e=new DataView(t),i=a=>Math.round(ai(a,-1,1)*127),r=a=>Math.round(ai(a)*255);function s(a,{p:o,n:l,flow:h,curl:u,lift:f,joint:c,share:d,sky:p,chance:m,length:b,width:x,dyes:[g,y]},v){let M=a*32;for(let S of[v*o.x,o.y,o.z])e.setFloat32(M,S/1e3,!0),M+=4;for(let S of[v*l.x,l.y,l.z,u,v*h.x,h.y,h.z,f])e.setInt8(M++,i(S));for(let S of[c,r(d),r(p),r(m)])e.setUint8(M++,S);for(let S of[...g,Ul(b/100),...y,x])e.setUint8(M++,r(S))}return{buffer:t,put:s}}function Ob(n,t,e,i,r,s,a){let o=2*a.length,{buffer:l,put:h}=Bb(o+s);if(a.forEach((y,v)=>{h(2*v,y,1),h(2*v+1,y,-1)}),!s)return l;let u=t.map((y,v)=>y.cover>.3&&(y.stuff===Ne.fur||y.stuff===Ne.ear)?Ub(n,y,e[v]):void 0),f=new Float64Array(r.length/3),c=new Z,d=new Z,p=0;for(let y=0;y<f.length;y++){let v=[r[3*y],r[3*y+1],r[3*y+2]],M=c.copy(t[v[1]].p).sub(t[v[0]].p).cross(d.copy(t[v[2]].p).sub(t[v[0]].p)).length()/2,S=0;for(let w of v){let _=u[w];_&&(S+=_.dense/(_.length*_.width)/3)}p+=M*S,f[y]=p}let m=hf(4117),b=Math.round(s*.618),x=(y,v)=>v?x(v,y%v):y;for(;x(b,s)>1;)b++;let g=0;for(let y=0;y<s;y++){let v=(y+m())/s*p;for(;g<f.length-1&&f[g]<v;)g++;let M=m(),S=m();M+S>1&&(M=1-M,S=1-S);let w=[[r[3*g],1-M-S],[r[3*g+1],M],[r[3*g+2],S]],_=new Z,A=new Z,P=new Z,E=[0,0,0,0,0,0],T=0,R=0,C=0,I=0,L=0,k=0;for(let[U,z]of w){let J=t[U],$=u[U];_.addScaledVector(J.p,z),A.addScaledVector(e[U],z),P.addScaledVector(J.flow,z),I+=z*J.share,L+=z*J.sky,i[U].flat().forEach((nt,at)=>{E[at]+=z*nt}),$&&(T+=z*$.length,R+=z*$.width,C+=z*$.lift,k+=z)}let D=m()<.5?1:-1,F=.8+.4*m();T*=F/k,R/=k,C/=k,A.normalize(),P.addScaledVector(A,-P.dot(A)).normalize().addScaledVector(c.copy(A).cross(P),.42*(m()-.5)).normalize();let B=.91+.18*m(),N=E.map(U=>U*B);h(o+y*b%s,{p:_,n:A,flow:P,curl:m()-.5,lift:C*(.7+.6*m()),joint:t[w[0][0]].part,share:I,sky:L,chance:0,length:T,width:R,dyes:[N.slice(0,3),N.slice(3)]},D)}return l}var uf=[[0,0,.93],[.08,.05,.98],[.3,.24,.97],[.62,.58,.98],[.93,.95,1],[1,1,.98]],zb=[18,12,8,6];function ff(n,t,e){let{at:i,build:{bone:r}}=zn(n),s=zb[t],a=Array.from({length:s},(h,u)=>2*Math.PI*u/s),o=t>1?uf.filter((h,u)=>u!==1&&u!==3):uf,l=(h,u,f=!1)=>{for(let c of[1,-1]){let d=c>0?u:u.map(m=>m.map(([b,x,g])=>[-b,x,g]).reverse()),p=[c>0?or[h]:Pl[or[h]]];Ku(e,d,m=>({joints:p,weights:[1],skin:zr.horn,lay:[0,-1,0],shade:f?.3:.55+.45*Math.min(1,m/2)}))}};for(let[h,u,f]of[["hoofL","pasternL",1],["clawL","fetlockL",.94]]){let[c,d,p]=i[h],[m,b,x]=i[u],g=r*f;for(let y of[-1,1]){let v=(A,P,E)=>a.map(T=>{let R=Math.cos(T),C=-Math.sin(T),I=Math.max(0,R),L=.013+.029*P,k=.0225-.003*P,D=C*y>0?.0112:.0082,F=1-(.12+.4*P)*I*I;return[c+g*(.0108*y+D*E*C*F-.0034*y*P*I**2),A,p+g*(-.001+(R>0?L:-k)*Math.abs(R)**.86)]}),M=d-.001*g;l(h,o.map(([A,P,E])=>v(M*(1-A),P,E)));let S=v(0,1,.98),w=[c+.0108*g*y,.0025*g,p+.004*g];if(l(h,[S,S.map(A=>[0,1,2].map(P=>A[P]+.55*(w[P]-A[P]))),S.map(()=>w)],!0),t>2)continue;l(u,[[0,.0062],[.35,.0066],[.7,.0046],[.92,.0022],[1,3e-4]].map(([A,P])=>a.filter((E,T)=>t<1||T%2===0).map(E=>[m+g*(y*(.0105+.004*A)+P*-Math.sin(E)*.85),b+g*(.004-.021*A+.35*P*Math.cos(E)),x+g*(-.0195-.009*A+P*Math.cos(E))])))}}}var Wt=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},{max:so,min:df,abs:Bl,hypot:pf}=Math;function mf(n){let{at:t,build:{upper:[e,i,r],trunk:s,switch:a,mane:o}}=zn(n),l=Cl(n),h=D0(n),u=t.thighL,f=[u[0]-.03*e,u[1]-.01*i,u[2]-.13*r],c=t.forearmL,d=t.shankL,p=t.cannonL,m=n.kind==="Red deer",b=n.kind==="Fallow deer",x=s[0][0],[,g,y]=t.tail1,v=t.tail2[1]-.165*a*i;return([M,S,w],[_,A,P])=>{let E=Bl(M),T=M<0?-_:_,{middle:R,half:C,above:I,below:L}=l(so(x,w)),k=(S-R)/(S>R?I:L),D=E/C,F=Math.atan2(k,D)/(Math.PI/2),B=R+I-S+.45*E,N=Wt(1.5,1.15,pf(k,D))*Wt(x-.06,x+.02,w),U=Wt(y+.015*e,y-.015*e,w)*Wt(g+.02,g-.02,S)*Wt(.075*e,.05*e,E)*Wt(f[1]-.27*i,f[1]-.2*i,S),z=Wt(.02*r,-.2*r,w),J=N*Wt(.1,-.35,A)*Wt(-.4+.14*z,-.62+.14*z,F)*Wt(t.armL[2]+.03*r,c[2],w),$=Wt(.15,.75,-T)*Wt(.02*e,.05*e,E),nt=$*Wt(0,-.12*r,w)*Wt(d[1]+.02*i,d[1]+.15*i,S)*Wt(u[1]-.05,u[1]-.16*i,S),at=$*Wt(.05*r,.12*r,w)*Wt(p[1]-.02,p[1]+.12*i,S)*Wt(c[1]+.1*i,c[1]-.02,S),yt=pf(E/(m?.115*e:.095*e),(S-f[1]+(m?.02:.055)*i)/((m?.15:.13)*i)),bt=Wt(1.15,.85,yt)*Wt(.15,.6,-P),Et=Wt(.85,.98,-P)*Wt(u[1]-.3*i,u[1]-.2*i,S)*Wt(f[1]+.03,f[1]-.03,S)*Wt(.09*e,.05*e,E),Qt=U*so(Wt(-.1,.5,P),Wt(.018*e,.028*e,E),b?0:Wt(v+.07*i,v+.03*i,S)),ve=b?.9*N*Wt(.075,.04,Bl(F+.3+.05*Math.sin(41*w)))*Wt(c[2]+.01,c[2]-.06,w)*Wt(u[2]+.02*r,u[2]+.1*r,w):0,le=m||b?so(ve,.8*J,.55*nt,.4*at,bt*(1-U),b?Qt:0):so(J,nt,.8*at,Et,Qt),O=N*Wt(.86,.98,F),H=N*Wt(.3,.98,F),j=Wt(t.neck1[1],t.neck2[1],S)*Wt(-.2,-.8,P)*Wt(0,.1,-h(M,S,w)),Q=Wt(.5,0,Bl(yt-1.12)/.3)*Wt(.1,.5,-P)*(1-U)*Wt(.25,.6,E/(.1*e)),G=m&&o>.03?.5*Wt(t.neck1[2]-.16*r,t.neck1[2]+.06*r,w)*Wt(c[1],c[1]+.15*i,S)*Wt(0,-.12,h(M,S,w)):0,Y=b?so(.85*O,.16*H,.9*Q,U*(1-Qt)):so(.62*O,.42*H,.42*j,m?.55*Q:0,G,.25*U*(1-Qt)),tt=Wt(t.neck1[2]-.1*r,t.neck1[2],w)*Wt(.2,-.5,A)*Wt(0,-.1,h(M,S,w)),K=Wt(.1,.7,-P)*Wt(1.9,1,yt);return{longer:1+.9*tt+.8*K*(1-U)+.5*J,white:df(1,le),dark:df(1,Y)*(1-.8*le),down:B}}}var F0=[{trunk:.009,leg:[.0045,.011],head:2,hairs:6e4},{trunk:.016,leg:[.007,.02],head:1,hairs:18e3},{trunk:.03,leg:[.0105,.036],head:0,hairs:0},{trunk:.05,leg:[.015,.06],head:0,hairs:0}],u8=F0.length;function Vb(n,t){let{at:e,skull:i,build:{upper:[r,s,a],bone:o}}=zn(n),l=new no(k0(n)),{trunk:h,leg:u}=F0[t],[f,c]=u.map(S=>S*Math.min(1,o)),d=D0(n),p=.3*h,m=e.forearmL[1]-.07*s,b=-.72*a,x=new sa,g=mf(n),y=(S,w,_)=>{let{white:A,dark:P,down:E,longer:T}=g(S,w);return{thin:P,spare:A,own:E,fur:_*T}};El(l,{min:[0,m-.08,b],max:[.34*r,e.head[1]+.3*i,e.head[2]+.7*i],cell:[h,h,h],keep:(S,w,_)=>Math.min(w-m+p,.04*i-d(S,w,_))},x,y);let v=Math.max(e.pasternL[1],e.fetlockL[1])+.03*o,M=.3*f;for(let[S,w,_]of[[v-M,m+p,c],[-1,v+M,f]])El(l,{min:[.02*r,Math.max(-.01,S-2*_),b],max:[.2*r,w+.05,.5*a],cell:[f,_,f],keep:(A,P)=>Math.min(P-S,w-P)},x,y);return ff(n,t,x),x.done()}function gf({part:n,animal:t,level:e,age:i=0,seed:r=0}){if(n==="body"){let a=Vb(t,e),{hairs:o}=F0[e];return o?{...a,hairs:rf(a,o)}:a}if(n==="head")return lf(af(t),F0[e].head);let s=new sa;return ef(t,i,r,e,s),s.done()}function Ot(n){let t={},e={},i={};for(let r of Object.keys(n)){let[s,a,o,l,h,u,f]=n[r];t[r]=s,e[r]=[a,o,l,h,u],i[r]=f}return{controls:e,defaults:t,advice:i}}var Ol=Ot({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),Hb={...Ol.defaults,worksEnabled:!1,worksDivider:!0},m8=["worksEnabled","worksDivider",...Object.keys(Ol.controls)],N0=2.2;var U0=1.4,ao=24;function oo(n,t,e){return{name:n,description:t,patch:{...Ol.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var g8=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...Hb,worksEnabled:!0}},oo("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),oo("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),oo("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),oo("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),oo("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),oo("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var Gb=.08,b8=1+Gb,x8=1.5*Math.sqrt(3);var S8=Ot({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function B0(n){return n.machineIris>0||n.machineHoist>0||n.machinePylons>0||n.machineRobot>0||n.machineHull>0||Math.max(n.machineRibs,n.machinePods,n.machineArms,n.machineBays,n.machineCrew,n.machineLab,n.machineCables,n.machineWeld,n.machineCranes)>=.5}function fr(n){return n.machineCut>0&&B0(n)}function ha(n){let t=Math.min(5.35,n.machineWidth-1.1);return n.machineWidth-1.2-(t-1.2)*(n.machineReach-.1)/.9}function bf(n){let t=n.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function xf(n){let t=n.machineRobot/3.2,e=-.72-Math.max(.56*n.machineWidth,1.28*t+.6),i=n.machineZ+n.machineRobotZ;return{x:e,z:i,reach:t,elbow:[e+.69*t,.48+1.94*t,i+.26*t]}}function yf(n){return{y:Math.max(.34,n.machineLift-1.72),z:n.machineZ+.19}}var O0=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},Vr=(n,t,e)=>n+(t-n)*e;function co(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)&16777215)/16777216}function $e(n,t,e){let i=Math.floor(n),r=Math.floor(t),s=O0(0,1,n-i),a=O0(0,1,t-r);return Vr(Vr(co(i,r,e),co(i+1,r,e),s),Vr(co(i,r+1,e),co(i+1,r+1,e),s),a)}var Mf=(n,t,e)=>t?n.wander*(2*$e(.83*e+3.7*t,1.5+t,n.seed)-1):0,Wb=(n,t)=>1-(1-Math.min(1,Math.max(0,t/n.nose)))**n.curve;function qb({across:n,y:t,size:e},i,r,s){let a=(i-n)/e,o=(r-t)/e,l=a*a+(o>0?4:.6)*o*o+.5*($e(2.1*i/e+50,2.3*r/e,s)-.5);return l<1?.95*e*Math.min(1,1-l)**.6:0}function fs(n,t,e){let i=t-n.x,{steps:r}=n,s=Math.min(n.top-n.foot,Math.max(0,n.top-e))/n.top,a=n.run*s+4*n.bulge*s*Math.max(0,1-s),o=r[0].middle,l=r[0].half;for(let p=0;p<r.length;p++){let m=r[p],b=m.y+Mf(n,p,i)-e;if(b<=0)break;let x=Wb(m,b);a+=m.depth*(p?1+(.4+2*n.wander)*($e(1.17*i,9.5+p,n.seed)-.5):1)*x;let g=(b-m.nose)/Math.max(.05,m.y-m.nose-(r[p+1]?.y??n.foot));o=Vr(o,m.middle,x),l=Vr(l,m.half*Vr(1,m.flare,Math.min(1,Math.max(0,g))),x),g>0&&g<1&&(a-=m.cut*Math.sin(Math.PI*g**.6))}let h=Math.max(0,Math.abs(i-o)-l);a+=n.notch*(1-Math.exp(-h*h/.2));let u=(e+.5*n.bed*$e(.6*i,21.5,n.seed))/n.bed,f=Math.floor(u),c=Vr(co(f,5,n.seed),co(f+1,5,n.seed),O0(.72,1,u-f))-.5;a+=n.beds*c*(.3+1.4*$e(.9*i,.7*f,n.seed)),a+=n.lumps*($e(.71*i+40,.93*e,n.seed)+.4*$e(2.3*i,2.9*e+20,n.seed)-.7);let d=Math.min(1,Math.abs(i)/n.half);return a+=n.bow*(1-d*d),n.boss&&(a+=qb(n.boss,i,e,n.seed)),n.z-r[0].depth+Vr(a,r[0].depth-n.back,O0(n.half,n.half+n.fade,Math.abs(i)))}function ua(n,t){return n.steps.map((e,i)=>{let r=e.y+Mf(n,i,t-n.x),s=r-e.nose;return{y:r,back:fs(n,t,r),nose:s,brink:fs(n,t,s)}})}var zl=n=>Math.min(1,Math.max(0,n)),ci=n=>{let t=zl(n);return t*t*(3-2*t)},vf=(n,t,e)=>n+e*(t-n);function Sf(n,t){let e=zl(t/n.riverLength),i=ci((e-.71)/.29);return-.72+n.meander*Math.min(1,n.riverLength/12)*(Math.sin(5*e)*ci(e/.3)-.41*i)}function ds(n,t){let e=ci((t/n.riverLength-.71)/.29),i=ci(t/Math.min(4.5,n.riverLength*.51)),r=vf(3.9*n.lip,n.riverWidth*(1+.052*Math.sin(t*1.45)+.033*Math.sin(t*2.7)),i);return{x:Sf(n,t),half:r*(.5-.21*e),y:6.48+(n.riverGrade*t+.11)*ci(t/1.35)}}function ps(n){return n.fallStrength>0&&(n.waterfallShape==="Horseshoe"||n.waterfallShape==="Victoria")}function Vl(n,t,e){let i=n.fallStrength*.01*(1-ci(t/Math.min(5,n.riverLength)));return n.waterfallShape==="Victoria"?3.1*e*i:n.waterfallShape!=="Horseshoe"?0:3.7*i*(Math.sin(2.73*e)-1.75*e+17.6*e**5*(1-.7*ci(t/3)))}function Xb(n,t,e,i){let r=n.fallStrength*.01*(1-ci(t/Math.min(5,n.riverLength)));if(n.waterfallShape==="Victoria")return e/(i+3.1*r);if(n.waterfallShape!=="Horseshoe"||!r)return e/i;let s=3.7*r,a=17.6*(1-.7*ci(t/3)),o=Math.max(-.5,Math.min(.5,e/(i+.98*s)));for(let l=0;l<5;l++){let h=a*o**4,u=i*o+s*(Math.sin(2.73*o)+o*(h-1.75))-e;if(Math.abs(u)<1e-10)break;let f=i+s*(2.73*Math.cos(2.73*o)-1.75+5*h);o=Math.max(-.5,Math.min(.5,o-u/f))}return o}function Yb(n,t){return(n.waterfallShape==="Victoria"?.23*Math.sin(12*t)+.17*Math.sin(27*t):3.7*(1-Math.cos(2.73*t)))*n.fallStrength*.01}function jb(n,t,e,i){if(n+e+i<-1e-8)return-1;let r=Math.max(0,n);for(let s=0;s<6;s++){let a=zl(r/1.45),o=r/t,l=n-r+e*(1-ci(a))+i*(1-ci(o));if(Math.abs(l)<1e-10)break;let h=1+6*e*a*(1-a)/1.45+6*i*o*(1-o)/t;r=Math.max(0,Math.min(t,r+l/h))}return r}function fa(n,t){let e=-3.26-t,i=Math.abs(n+.72),r=Math.min(1,Math.max(0,(i-2.7)/2.2)+Math.max(0,(e-20)/3)),s=.64*Math.sin(n*.8+t*.74)+.52*Math.cos(t*.64-n*.23),a=Math.sin(n*4.35+t*2.17)*Math.cos(t*3.71-n)*.24;return 6.48+r*(.55+s+a)-Math.max(0,i-10,1.7*(e-22))**1.45}var lo=(n,t)=>ds(n,t).half+(ps(n)?Vl(n,t,.5):0),Hl=(n,t)=>ps(n)?Yb(n,Math.min(.5,Math.max(-.5,Xb(n,0,t- -.72,3.9*n.lip)))):0;function Gl(n,t,e){let i=n.riverEnabled?Math.min(5,n.riverLength):5;if(!ps(n)||-3.26-e>=i)return e;let r=Hl(n,t),s=Math.max(0,-3.26-e);for(let a=0;a<4;a++){let o=Math.abs(t-Sf(n,s))-lo(n,s);if(s=jb(-3.26-e,i,0,r*(1-ci((o-1.2)/3.8))),s<0)return e}return-3.26-s}function _f(n,t,e){let i=Math.max(0,-3.26-e),{x:r,y:s}=ds(n,i),a=lo(n,i),o=Math.abs(t-r)-a,l=n.riverLength,h=-.72+(o>0?Math.sign(t-r)*(3+o):3*(t-r)/a),u=i+Math.min(1,.07*l)*(.55+.33*Math.sin(2.2*t)+.19*Math.sin(4.1*t)),f=.8+Math.sin(e*2.13+t)*.06+.065*Math.sin(t*1.74-e*.7),c=1.06+.29*Math.sin(1.74*t)+.44*Math.cos(e+.91*t);return s+vf(f,Math.max(f,c),ci((u-l+1.19)/1.03))+fa(h,e)-6.48}function Hr({dials:n,choices:t,texts:e,...i}){let r=Object.entries(t??{}),s=Object.entries(e??{}),a=Object.fromEntries(r.map(([o,[l]])=>[o,l]));return{...i,controls:n?.controls??{},starts:a,defaults:{...Object.fromEntries(s.map(([o,[l]])=>[o,l])),...n?.defaults,...a},readers:Object.fromEntries(s.map(([o,[,,l]])=>[o,l])),advice:{...n?.advice,...Object.fromEntries([...r.map(([o,[,,,l]])=>[o,l]),...s.map(([o,[,l]])=>[o,l])])},choices:Object.fromEntries(r.map(([o,[,l,h]])=>[o,[l,h]]))}}var Af=Ot({slideRun:[0,"Rock slope",0,8,.05,"m","Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall."],slideSteps:[3,"Steps",1,7,1,"","Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope."],slideLedge:[.55,"Ledge depth",0,1,.01,"\xD7","Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more."],slideRound:[.5,"Rounded edges",0,1,.01,"\xD7","Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear."],slideBulge:[0,"Bulge",-1.5,2,.01,"m","Swell the middle of the rock outward, or hollow it into a bowl."],slideCut:[0,"Undercut",0,1,.01,"m","Hollow the rock below each edge. The water falls free in front of it."],slideGather:[.3,"Gather or spread",-1,1,.01,"\xD7","Draw the water into a narrow chute on its way down, or let it spread into a fan."],slideBeds:[.15,"Thin beds",0,1,.01,"\xD7","Roughen smooth stone with thin layers. The water turns white where it trips over them."]}),Zb=Object.keys(Af.defaults),I8=Hr({lock:"Falls & river",dials:Af,ground:Zb});function Jb(n){return n.space!=="Gorge"||n.pattern!=="None"?"This world has no gorge, so the falls have no rock to run down.":n.region==="Power station"?"The power station takes the place of the falls here.":n.riverEnabled?"Upstream river is on, and its falls don\u2019t run down rock yet.":n.hardFloor?"Hard floor is on, and falls onto it don\u2019t run down rock yet.":["Horseshoe","Victoria","Multnomah","Latourell"].includes(n.waterfallShape)?`${n.waterfallShape} falls take a path of their own that doesn\u2019t run down rock yet.`:""}var ho=n=>n.slideRun>0&&!Jb(n);var Tf=(n,t,e,i,r,s)=>{let a=Math.abs(n+.72);return t<1.4&&t+r>.4&&a>2.4&&a-i<3.9&&e+s>-2.4&&e-s<2.6};var da=6.43,wf=(n,t,e)=>n+(t-n)*e;function Wl(n){let t=Math.round(n.terrainSeed)+11,e=Math.round(n.slideSteps),i=(w,_)=>$e(5.5*w+.5,3.5*_+.5,t),r=(w,_,A)=>{let P=Array.from({length:e},(T,R)=>(_+i(R,w))**A),E=P.reduce((T,R)=>T+R,0);return P.map(T=>T/E)},s=r(1,.3,2.2),a=r(2,.4,1.4),o=e>1?n.slideRun*n.slideLedge:0,l=1.95*n.lip,h=n.slideGather,u=1-a[0],f=da,c=0,d=.6*Math.min(1,Math.max(0,l-1)),p=s.map((w,_)=>{let A=w*da,P=f,E=e>1?_/(e-1):0;f-=A,_&&(c+=(.35+.3*Math.max(0,h))*Math.min(1,1.2/l)*(2*i(_,3)-1)),_===e-1&&(c=.19);let T=h>0?wf(1,1-.78*h,E**1.3):wf(1,1-1.5*h,E),R=(h<0&&e===1?l:l*T*(_?.68+.62*i(_,4):1))+.06;return{y:P,middle:c,half:R,nose:Math.min(.72*A,.07+n.slideRound*(_?.5:.32)),depth:_?o*a[_]/u:2.55+d,curve:_?4:5,cut:n.slideCut*(_?.75:1),flare:e>1?1:h<0?1-h*(.5+1.8/Math.max(.3,n.lip)):1-.7*h}}),m=Math.max(...p.map(w=>Math.abs(w.middle)+w.half*Math.max(1,w.flare))),b={x:-.72,top:da,z:d-3.24,foot:-n.depth,half:Math.max(2.6,m+.9),fade:1.7,back:1.7,run:n.slideRun-o,bulge:n.slideBulge,notch:.16+.5*Math.max(0,h),beds:.02+.22*n.slideBeds,bed:.17+.16*i(0,5),lumps:.1+.08*n.slideBeds,wander:e>1?Math.min(.42,.45*Math.min(...p.map((w,_)=>s[_]*da-w.nose))):0,bow:.22,seed:t,steps:p},x=e>2?Kb(b):b,g=p.map((w,_)=>({v:w,i:_,height:s[_]*da})).filter(({v:w,height:_},A)=>A&&_>1&&w.half>.8).sort((w,_)=>_.height-w.height)[0];if(!g)return x;let{v:y,i:v}=g,M=Math.min(.38,.14+.1*y.half),S=y.middle+(i(0,6)>.5?1:-1)*(.2+.4*i(1,6))*y.half;return{...x,boss:{across:S,y:ua(x,x.x+S)[v].nose-.3*M,size:M}}}function Kb(n){let t=.7*Math.max(...n.steps.map(i=>i.half));return Array.from({length:8},(i,r)=>{let s={...n,seed:n.seed+r},a=ua(s,n.x-t),l=ua(s,n.x+t).map((h,u)=>h.y-a[u].y);return{front:s,least:Math.min(...l.slice(1).map((h,u)=>Math.abs(h-l[u])))}}).reduce((i,r)=>r.least>i.least?r:i).front}var $b=Ot({cliffBelly:[62,"Cliff face",-100,100,1,"%","Turn the face from an undercut bowl into a bulging slope. Zero stands it upright."],cliffShore:[-62,"Shoreline",-100,100,1,"%","Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove."],cliffCap:[.8,"Cap overhang",0,1.5,.01,"m","Let the hard gray beds at the top reach out over the softer stone below them."],cliffLedges:[50,"Ledges",0,100,1,"%","Wear the soft beds back so that the hard ones stand out as ledges. Zero leaves the face smooth."],cliffSeeps:[60,"Mineral stripes",0,100,1,"%","Stain the cliff with iron, manganese and algae where water seeps out between the beds."],cliffCaves:[50,"Shore caves",0,100,1,"%","Let the waves cut caves and a notch into the foot of the cliff."],cliffTrees:[60,"Trees on the edge",0,100,1,"%","Grow birch, maple and spruce along the top. Some lean out over the lake."],cliffShallows:[4,"Shallow water",0,14,.1,"m","Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue."]}),Pf=["cliffBelly","cliffShore","cliffCap","cliffLedges","cliffCaves","cliffShallows"],O8=Hr({lock:"Landscape",dials:$b,ground:Pf,words:"sandstone lake shore headland"}),bs=n=>n.region==="Lake cliff";var gs=(n,t,e)=>Math.min(e,Math.max(t,n)),ke=(n,t,e)=>n+(t-n)*e,de=(n,t,e)=>{let i=gs((e-n)/(t-n),0,1);return i*i*(3-2*i)},dr=-.72,ms=-3.26,ql=6.48,Fn=5.62,Xl=1.12,pr=.15,Qb=n=>Math.round(n.terrainSeed)%997+11;function t3(n){let t=Math.max(0,n.cliffBelly/100),e=Math.max(0,-n.cliffBelly/100),i=n.cliffLedges/50;return{x:dr,top:6.44,z:ms+.06,foot:-n.depth-.4,half:400,fade:1,back:0,run:.55+5.4*t-.2*e,bulge:-1.15*t-1.75*e,notch:0,beds:.03+(.085-.04*t)*i,bed:pr,lumps:.1+.05*t,wander:.06,bow:0,seed:Qb(n),steps:[{y:6.44,nose:.14,depth:2.4,curve:5,middle:0,half:400,cut:.2+.5*Math.min(1,n.cliffCap),flare:1},{y:Xl,nose:.12,depth:.16+.12*i,curve:3,middle:0,half:400,cut:.95*t,flare:1}]}}function Yl(n){let t=t3(n),e={...t,beds:0},{seed:i}=t,r=ho(n)?Wl(n):void 0,s=!r&&ps(n),a=1.95*n.lip+(s?Vl(n,0,.5):0),o=r?r.half-.6:a+.5,l=r&&{...r,half:400,bow:0},h=(O,H)=>fs(l,dr+O,H)-ms+ke(-.07,.04,de(r.half-.7,r.half-.05,Math.abs(O)))+r.bow*(1-Math.min(1,Math.abs(O)/r.half)**2),u=(O,H,j=0)=>$e(O,j+100*H,i),f=(O,H)=>$e(O,100*H,i),c=n.cliffShore/100,d=Math.max(0,n.cliffBelly/100),p=n.cliffCaves/100,m=.25,b=110,x=b/m,g=.61*i,y=r?Math.max(0,r.half-2.6):s?Math.max(0,a-1.4):0,v=O=>{let H=Math.sign(O),j=Math.abs(O),Q=Math.max(0,j-y),G=c<0?(H<0?1.75:.16)*-c*de(3.6,9.2,Q):.98*H*c*de(2.6,8.2,Q),Y=de(H<0?15:22,H<0?30:40,j),tt=.42*Math.sin(.113*j+.7*H+g)*de(9,26,j)+.2*Math.sin(.31*j+2*g)*de(6,14,j);return G*(1-(c<0&&H<0?.66:.86)*Y)+tt-1.25*H*de(82,102,j)},M=O=>O.map(H=>({...H,z:H.z+Hl(n,H.x)*(1-de(a+.8,a+8,Math.abs(H.x-dr)))})),S=O=>{let H=[{x:dr,z:0,nx:0,nz:1}],j=dr,Q=0;for(let G=1;G<=x;G++){let Y=v(O*(G-.5)*m);j+=O*Math.cos(Y)*m,Q+=O*Math.sin(Y)*m;let tt=v(O*G*m);H.push({x:j,z:Q,nx:-Math.sin(tt),nz:Math.cos(tt)})}return s?M(H):H},w=S(-1),_=S(1),A=(O,H)=>H.some(({x:j,z:Q})=>Q>-1||Q<-n.riverLength-2?!1:O*(j-ds(n,-Q).x)<lo(n,-Q)+3.4);for(;n.riverEnabled&&y<14&&(A(-1,w)||A(1,_));)y++,w=S(-1),_=S(1);function P(O){let H=O<0?w:_,j=Math.min(x-1e-6,Math.abs(O)/m),Q=Math.floor(j),G=j-Q,Y=H[Q],tt=H[Q+1],K=ke(Y.nx,tt.nx,G),it=ke(Y.nz,tt.nz,G),V=Math.hypot(K,it);return{x:ke(Y.x,tt.x,G),z:ke(Y.z,tt.z,G)+ms,nx:K/V,nz:it/V}}let E=Array.from({length:34},(O,H)=>{let j=H%2?1:-1,Q=f(H,33)<.4,G=(.4+.9*f(H,2)**2)*(Q?1.8:1),Y=(.45+.75*f(H,3))*(Q?.45:1),tt=j*(4.1+2.9*Math.floor(H/2)+2.2*f(H,1));return[0,1,2].map(K=>({at:tt+K*(K%2?1:-1)*G*(.45+.5*f(3*H+K,34)),wide:G*(K?.45+.6*f(3*H+K,35):1),high:Y*(K?.35+.75*f(3*H+K,36):1),deep:(.9+1.2*f(H,4))*(K?.5+.5*f(3*H+K,37):1),lean:1.5*(f(3*H+K,42)-.5)}))}).flat(),T=O=>Math.floor(O*.43+.8*f(Math.floor(O/5),4));function R(O,H){let j=.55+.95*f(H,5),Q=K=>K/j+2.7*u(K*.21,6)+5*f(H,3),G=Q(O),Y=Math.abs(G-Math.round(G))*j,tt=Y<.08?Math.abs(Q(O+.02)-Q(O-.02))*j/.04:1;return{crack:Y/Math.min(1,Math.max(.01,tt)),id:Math.floor(G)+131*H}}let C=O=>.42*f(R(O,90).id,15)**2+.16*u(O*2.3,16),I=O=>1-de(a+.1,a+.55,Math.abs(O)),L=O=>de(o,o+2.8,Math.abs(O)),k=O=>1.95*n.lip+(a-1.95*n.lip)*(1-de(0,5,O));function D(O,H){let j=s?Gl(n,O,H):H,Q=Math.max(0,ms-j),G=Math.abs(O-dr),Y=.5*Math.sin(.21*O+.13*j+g)+.32*Math.sin(.47*O-.3*j+1.3)+.09*Math.sin(1.9*O+1.1*j),tt=7.5+.034*gs(O,-10,26)+.34*Y+.05*Math.min(Q,14);if(!n.riverEnabled){let ut=k(Q)+.12+.2*Math.sin(Q);return ke(tt,6.44+.3*de(1.9,3.4,Q),(1-de(ut,ut+.45,G))*(1-de(4,7,Q)))}let K=de(.12,.6,Q),{x:it,y:V}=ds(n,Q),X=Math.abs(O-it)-lo(n,Q),q=ke(_f(n,O,j)-.05,tt,Math.max(de(3.8,9,X),de(18,21.5,Q))),et=ke(.12+.2*Math.sin(Q),.9,K),rt=(1-de(et,et+ke(.45,.8,K),X))*(1-de(n.riverLength,n.riverLength+2,Q));return ke(ke(tt,q,K),ke(6.44,Math.min(ql-1.05,V-n.riverDepth-.3),K),rt)}function F(O,H){let j=Math.max(0,ms-(s?Gl(n,O,H):H));return n.riverEnabled?Math.abs(O-ds(n,j).x)-lo(n,j):Math.abs(O-dr)-k(j)}let B=n.riverEnabled?Math.min(ql-1.05,ds(n,0).y-n.riverDepth-.3):1/0,N=NaN,U=[];function z(O,H,j){let{x:Q,z:G,nx:Y,nz:tt}=P(O);O!==N&&(U=[]),N=O;let K=j;for(let it=.16,V=0;-it>K-.1;it+=.08,V++){let X=it+.4,q=U[V]??D(Q-Y*X,G-tt*X),et=q-.12-H;U[V]=q,K=Math.max(K,.1-it-2.5*Math.max(0,et))}return K}let J=(O,H)=>de(.36,.5,$e(.13*H,6000.5+3.7*O,i));function $(O,H){let j=H/pr+.5*$e(.6*O,21.5,i),Q=Math.floor(j),G=de(.72,1,j-Q),Y=it=>{let V=f(it,61);return 1.5*(f(it,60)-.5)+(V>.8?2*de(.4,.75,$e(.16*O,6200.5+2.9*it,i)):0)},tt=it=>ke(Y(it),ke(Y(it-1),ke(Y(it-2),Y(it-3),J(it-2,O)),J(it-1,O)),J(it,O)),K=G>0?ke(tt(Q),tt(Q+1),G):tt(Q);return t.beds*K*ke(1,.35,de(Fn-1.3,Fn-.5,H))*(.2+1.5*$e(.9*O,.7*Q+6400,i))}let nt=at();function at(){let O=[],j=[];for(let G=Math.ceil(Fn/pr);G<8.4/pr;G++){let Y=T(G),tt=j.at(-1);tt?.course===Y?tt.high=G:j.push({course:Y,low:G,high:G})}let Q=(G,Y)=>.34*f(R(Y,G).id,7)+.13*f(G,9);for(let G=1;G<j.length-1;G++){let{course:Y,low:tt,high:K}=j[G],it=j[G-1].course,V=j[G+1].course;if(K-tt>2)continue;let X=R(-45,Y).id;for(let q=-45;q<45;q+=.05){let et=R(q,Y).id;if(et===X)continue;X=et;let rt=[Q(Y,q-.1),Q(Y,q+.1),Q(it,q),Q(V,q)],ut=1-de(.08,.18,Math.max(...rt)-Math.min(...rt));ut>0&&O.push({at:q,low:tt,high:K,depth:1-.85*ut})}}return O}function yt(O,H){for(let j of nt)if(H>=j.low&&H<=j.high&&Math.abs(O-j.at)<.3)return j.depth;return 1}function bt(O,H){let j=I(O),Q=L(O),G=fs(Q<1?t:e,dr+O,H)-ms;if(Q>0&&(G=Q<1?ke(G,fs(e,dr+O,H)-ms+$(O,H),Q):G+$(O,H)),H>Fn-.25&&j<1){let Y=H/pr+.5*$e(.6*O,21.5,i),tt=Math.floor(Y),K=de(.72,1,Y-tt),it=q=>{let et=T(q),{crack:rt,id:ut}=R(O,et);return .34*(f(ut,7)-.55)-.13*(rt<.08?(1-de(0,.08,rt))*yt(O,q):0)+.13*(f(et,9)-.5)+.07*(f(q,10)-.5)*(.3+1.4*u(O*1.4+7*q,10))},X=n.cliffCap*(.5+.8*u(O*.33,8))+ke(it(tt),it(tt+1),K)-.25*de(6.9,7.7,H)**2;G=ke(G,r?Math.max(X,h(O,H)+.2+.5*X):X,de(Fn-.16,Fn+.02,H)*(1-j))}if(Q>0&&H<2.1&&d>0){let Y=H/.31+.8*$e(.35*O,41.5,i),tt=Math.floor(Y),K=de(.66,1,Y-tt),it=ke(f(tt,17),f(tt+1,17),K)*(.35+u(O*.8+5*tt,18));G+=Q*.42*(n.cliffLedges/50)*d*de(2.1,1.1,H)*(it-.3)}if(Q>0&&H<Fn){let Y=gs((Fn-H)/Fn,0,1),tt=u(O*.13,11)-.45;G+=Q*Y*(3*d*tt+.8*(u(O*.42,12)-.5)+.3*(u(O*1.6,13,.3*H)-.5)),G+=Q*Y**1.4*2*d*Math.max(0,-c)*Math.exp(-(((O+4.6)/3.2)**2))}if(r){let Y=de(o,o+6.5,Math.abs(O));Y<1&&(G=ke(h(O,H),G,ke(Y,1,de(Fn-.16,Fn+.02,H)*(1-j))))}else if(Q<1&&H<6.2){let Y=1.42*n.reach*Math.sqrt(1-Math.max(0,H)/ql)-.42,tt=Math.max(0,G-Y+.12);G-=(1-Q)*(tt*tt)/(tt+.24)}return G<0&&H<6.2&&H>B-.9?z(O,H,G):G}function Et(O,H){let j=bt(O,H),Q=L(O);if(Q<=0||H>=1.7)return j;let G=(.1+.6*p*u(O*.38,14))*Math.exp(-(((Math.max(H,-.1)-.05)/.27)**2)),Y=0;if(p>0){let tt=.62*(u(O*1.9,38,.8*H)-.5)+.34*(u(O*4.3,39,2.6*H)-.5)+.16*(u(O*9.7,40,6.5*H)-.5);for(let K of E){let it=(O-K.at+.3*tt+K.lean*Math.max(0,H))/(K.wide*(.55+.75*p));if(Math.abs(it)>=1.4)continue;let V=K.high*(.5+.8*p),X=H>0?H/V:0,q=it*it+X*X+.9*tt;q<1&&(Y=Math.max(Y,K.deep*p*de(0,Math.max(.3,.27/V),1-q)*(.8+.4*u(O*2.7,41,2*H))))}}return j-=Q*(G+Y),j}let Qt=(O,H)=>pr*(H-.5*$e(.6*O,21.5,i)),ve=O=>r?de(r.half-.6,r.half+2.5,Math.abs(O)):1,le=p>0?E.flatMap(O=>[-1,1].map(H=>{let j=O.wide*(.55+.75*p);return{at:O.at+H*j,wide:.45*j+.2}})):[];return{seed:i,front:t,spot:P,notch:I,top:D,bankEdge:F,broken:C,mouths:le,face:bt,out:Et,veers:ve,bedLine:Qt,chance:f,noise:u,reach:b-1}}function Ef({face:n,veers:t}){let a=Math.round(160)+1,o=new Float32Array(a*15),l=(h,u)=>{let f=gs((u+60)/.75,0,a-1.001),c=Math.floor(f),d=f-c,p=h*a+c;return ke(o[p],o[p+1],d)};for(let h=1;h<15;h++){let u=Fn-(h-.5)*.4;for(let f=0;f<a;f++){let c=f*.75-60,d=(n(c+.6,u)-n(c-.6,u))/1.2,p=(n(c,u-.45)-n(c,u+.3))/.75,m=c+.4*gs(d*Math.max(0,p)/(1+d*d),-.9,.9);o[h*a+f]=gs(l(h-1,m)+m-c,-2.9,2.9)}}return(h,u)=>{let f=gs((Fn-u)/.4,0,13.999),c=Math.floor(f);return t(h)*ke(l(c,h),l(c+1,h),f-c)}}var n3=Ot({stainTannin:[0,"Tannin",0,1,.01,"\xD7","Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it."],stainSilt:[0,"Silt",0,1,.01,"\xD7","Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water."],stainClay:[.5,"Clay color",0,1,.01,"","Go from gray through yellow to red clay. Needs Silt."],stainStreaks:[.5,"Clear streaks",0,1,.01,"\xD7","Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt."]}),X8=Hr({lock:"Falls & river",dials:n3});var t7=Ot({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var s3={time:1e9,gate:N0,head:N0,level:U0,supply:ao,sluice:ao,spill:ao,arrival:ao,outlet:500,bypass:1e6,overflow:1e6,storage:N0*650,basin:U0*950,initial:1e9,supplied:1e12,drained:1e12},m7=Object.keys(s3);var o3=Ot({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),uo={...o3.defaults,floodEnabled:!1},v7={"Still pool":uo,"Spring thaw":{...uo,floodEnabled:!0},"Flash flood":{...uo,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...uo,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...uo,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...uo,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};var a3=36;var S7=2*a3;function Rf(n){let t=new Map,e=new Z;for(let{start:i,base:r,count:s}of n.meshes){let a=new Gi;for(let o=r;o<r+s;o++)a.expandByPoint(e.fromArray(n.vertices,o*8));t.set(i,a)}return t}var C7=Ot({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[1,"Clear natural banks",0,1,1,"","Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function V0(n){return!n.hallBypass&&n.hallBays>0&&n.hallCut>0}var F7=Ot({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),c3={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},Zl=Object.keys(c3);function Cf(n){return Zl[n]==="cornice"?2:1}var fo=6+2/256,po=6+3/256;function If(n,t,e,i){let r=Zl.indexOf(t),s=r<<21,a=Cf(r);function o(h,u,f,c){let d=Math.round(1023*(.5+a*(u/e-.5))),p=Math.round(1023*(.5+a*(f/i-.5)));return[h,s|+c<<20|p<<10|d]}function l(h,u,f){let c=[h[1],u[1],f[1]];h[2]&&u[2]&&f[2]?n(h[0],u[0],f[0],po,c,h[2],u[2],f[2]):n(h[0],u[0],f[0],po,c)}return{draw:l,vertex:o}}var l3={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function xs(n,t,e){let{image:i,bounds:r,size:s,outline:a}=l3[t],{vertex:o,draw:l}=If(n,t,...i),[h,u,f,c]=r,[d,p,m]=s,b=(h+f)/2,x=(u+c)/2,g=o(e(0,0,m),b,x,!0);if(t==="ship"){let M=a.map(([E,T],R)=>{let C=d*(E-b)/(f-h),I=p*(x-T)/(c-u),L=1/Math.max(Math.abs(C)/.74,Math.abs(I)/.56),k=Math.sin(4.78*R);return[e(C,I,.003),e(C*1.015,I*1.015,.004),e(C*1.027,I*1.027,.016+k*.002),e(C*1.043,I*1.043,.024),e(C*1.102,I*1.102,.021+k*.002),e(C*L*.9,I*L*.9,.003),e(C*L,I*L,-.003)]}),S=e(0,0,0)[2]-e(0,1,0)[2],w=1/Math.hypot(1,S),_=[0,S*w,w],A=[.39,.48,.81,.92,.94,.96,.96],P=M.at(-1);for(let E of M){for(let T=1;T<E.length;T++){let R=P?.[T-1],C=E[T-1],I=E[T],L=P?.[T],k=A[T-1],D=A[T];if(!R||!C||!I||!L||!k||!D)continue;let F=T>=4?_:void 0;n(R,C,I,fo,[k,k,D],F),n(R,I,L,fo,[k,D,D],F)}P=E}}let y=a.map(([M,S],w)=>{let _=d*(M-b)/(f-h),A=p*(x-S)/(c-u),P=Math.sin(7.51*w+.42),E=.971+.012*P;return[o(e(_*E,A*E,m),b+E*(M-b),x+E*(S-x),!0),o(e(_,A,m-Math.min(m*.63,.016-P*.006)),M,S,!1),o(e(1.013*_,1.013*A,-.007),M,S,!1)]}),v=y.at(-1);for(let M of y)v&&(l(g,M[0],v[0]),l(v[0],M[0],M[1]),l(v[0],M[1],v[1]),l(v[1],M[1],M[2]),l(v[1],M[2],v[2])),v=M}function Lf(n,t,e){let{vertex:i,draw:r}=If(n,"column",397,624),s=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],a=e?8:14,o=[];for(let[l,[h,u,f,c]]of s.entries()){let d=1.734*(.5-(h-37)/551),p=l===0||l===s.length-1,m=i(t(0,d,0),(u+f)/2,h,!1),b=[];for(let x=0;x<=a;x++){let g=(x/a-.5)*Math.PI,y=Math.sin(g),v=u+(f-u)*(y+1)*.5,M=t(c*y,d,c*Math.cos(g)),S=i(M,v,h,!p&&x>0&&x<a),w=M[0]-m[0][0],_=M[2]-m[0][2],A=1/Math.hypot(w,_);S[2]=[w*A,0,_*A];let P=b[x-1],E=o[x],T=o[x-1];P&&E&&T&&(r(T,P,S),r(T,S,E)),P&&p&&(l===0?r(m,[P[0],P[1]],[S[0],S[1]]):r(m,[S[0],S[1]],[P[0],P[1]])),b.push(S)}o=b}}var bi=n=>[50,`Macro ${n}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],h3=Ot({macro1:bi(1),macro2:bi(2),macro3:bi(3),macro4:bi(4),macro5:bi(5),macro6:bi(6),macro7:bi(7),macro8:bi(8),macro9:bi(9),macro10:bi(10),macro11:bi(11),macro12:bi(12)});var u3=Object.keys(h3.controls);function H0(n,t,e=31){return n.macroMap.some(({targets:i},r)=>{let s=n.routes[u3[r]];return s&&(s&e)!==0&&i.some(({key:a})=>t(a))})}var ys=-.72,kf=10.5,pa=12.3,Df=n=>7.6*n.stackHeight-.69,G0=n=>n?8.35:7.55,Jl=n=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,G0(n)-.33,-3.49,.64]],W0=n=>[{pitch:2.4,bottom:n?8.6:7.92,top:11,z:-7.6,bays:5},{pitch:1.5,bottom:11.22,top:12.6,z:-9.9,bays:5},{pitch:.9,bottom:6.74,top:9.1,z:-7.74,bays:3}],Ff=n=>[G0(n),...W0(n).flatMap(({pitch:t,bottom:e,top:i,z:r})=>[t,e+.28,i-.26,r]),...Jl(n).flat()],G7=Ff(!0),W7=Ff(!1);function Kl(n){return n.vineDensity>0||n.vineDrop>0||!!n.routes.vineDensity||!!n.routes.vineDrop||H0(n,t=>t==="vineDensity"||t==="vineDrop")}function $l(n,t,e,i){let r=307+Math.round(t.terrainSeed)*1664525,s=()=>(r=Math.imul(r,1664525)+1013904223>>>0,r/4294967296),a=[],o=[],l=24,h=[e?90:340,e?128:435],u=[0,0],f=new Z,c=new Z,d=new Z,p=t.region==="Power station";for(let g=0;g<n.length;g+=l){let y=n[g+6];if(y!==0&&y!==4&&Math.floor(y)!==6)continue;let v=y!==0,M=n[g+7];if(M<0||y===6.4375||y===po||y===fo||v&&p&&(Math.round(M)===4||Math.round(M)>=6)||n[g+5]<-.66||Math.abs(n[g+4])>.91||(f.fromArray(n,g),Math.abs(f.x)>18||f.z<-12||f.z>16||f.y>18))continue;c.fromArray(n,g+8),d.fromArray(n,g+16);let w=Math.min(f.y,c.y,d.y),_=Math.max(f.y,c.y,d.y);if(_<.47||_-w<.32)continue;let A=c.sub(f).cross(d.sub(f)).length()*.5;if(A<.036||A>130)continue;let P=Math.min(46,Math.floor(A*(v?2.1:.91)+s())),E=v?1:0,T=v?a:o,R=h[E];for(let C=0;C<P;C++){let I=u[E]+1;u[E]=I;let L=I<=R?I-1:Math.floor(I*s());L<R&&(T[L]=g)}}let m=g=>g.toArray(),b=new Z(0,1,0);for(let g of[a,o]){let y=g===a;for(let v of g){let J=function(nt){let at=L?E.clone().addScaledVector(b,-nt*Math.min(k,E.y-.02)):E.clone().lerp(T,D+F*nt);return L?at.addScaledVector(w,.082*Math.sin(k*nt*3.4+z)*nt):at.lerp(A,Math.min(.25,.13/Math.max(.2,k))*(.5+.48*Math.sin(z+k*nt*5))),at.addScaledVector(S,.021+.006*Math.cos(z+13*nt)+(L?.14*nt:0))};var x=J;let M=[0,8,16].map(nt=>new Z().fromArray(n,v+nt)).sort((nt,at)=>nt.y-at.y),S=new Z().fromArray(n,v+3).normalize(),w=S.clone().cross(b).normalize(),_=M[0],A=M[1],P=M[2],E=_.clone().lerp(A,s()*.52),T=P.clone().lerp(A,s()*.44),R=E.z<-1.5||Math.max(...M.map(nt=>Math.abs(nt.x)))<2.6;if(p&&y&&R&&E.y<6.2&&Math.min(E.x,T.x)<ys+3.4&&Math.max(E.x,T.x)>ys-3.4)continue;let C=s(),I=.002+.996*s(),L=s()<.37;if(T.y<.32||T.y<=E.y+.13)continue;E.y<.02&&E.lerp(T,(.02-E.y)/(T.y-E.y));let k=Math.min(E.distanceTo(T),.66+3.56*s());if(k<.16)continue;L&&E.copy(T);let D=L?0:s()*(1-k/E.distanceTo(T)),F=k/Math.max(.051,E.distanceTo(T)),B=Math.min(23,Math.ceil(k*6)+1),N=.006+.012*s(),U=(.58+.82*s())*(y?1.04:1),z=6.28*s(),$=J(0);for(let nt=1;nt<=B;nt++){let at=nt/B,yt=J(at);if(yt.y<0||$.y<0)break;let bt=(y?2:0)+(L?4:0)+at*.949,Et=N*(1-.6*at),Qt=m($.clone().addScaledVector(w,-Et)),ve=m($.clone().addScaledVector(w,Et)),le=m(yt.clone().addScaledVector(w,Et)),O=m(yt.clone().addScaledVector(w,-Et)),H=m($);i(Qt,ve,le,13+I,bt,H),i(Qt,le,O,13+I,bt,H);let j=m(yt);for(let Q=0;Q<(e?1:2);Q++){let G=w.clone().multiplyScalar((nt+Q)%2===0?1:-1);G.addScaledVector(S,.22+s()*.76).addScaledVector(b,s()*1.32-.73).normalize();let Y=U*(.096+.136*s())*(1-.39*at),tt=G.clone().cross(S).normalize().multiplyScalar(Y*(.29+.19*s())),K=m(yt.clone().addScaledVector(G,Y).addScaledVector(b,-.09*Y)),it=yt.clone().addScaledVector(G,Y*.41),V=m(it.clone().sub(tt)),X=m(it.clone().add(tt)),q=m(it.clone().addScaledVector(S,Y*.158));i(j,V,q,14+I,bt,j),i(q,V,K,14+I,bt,j),i(j,q,X,14+I,bt,j),i(q,K,X,14+I,bt,j)}if(!e&&nt%3===1&&C<.8){let Q=yt.clone().addScaledVector(S,.092),G=m(Q);for(let Y=0;Y<5;Y++){let tt=it=>m(Q.clone().addScaledVector(b,.042*Math.sin(it)).addScaledVector(w,.042*Math.cos(it)).addScaledVector(S,.025)),K=Y*Math.PI*.4;i(G,tt(K-.49),tt(K+.49),15+I,bt,j)}}$=yt}}}}var Nf=Ot({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),f3=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],rA=["weatherCycle",...f3,"snowCover"],d3={weatherCycle:!1,...Nf.defaults},sA={...Nf.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};function Gr(n,t,e,i,r,s,a,o,l,h,u,f={}){return{...d3,weatherCycle:!0,weather:n,rain:t,wind:e,slant:i,mist:r,haze:s,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:a,stormHold:o,stormClear:l,stormBreak:h,stormPhase:u,...f}}var oA={"Passing shower":Gr("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),"Lake effect":Gr("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":Gr("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":Gr("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:Gr("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":Gr("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":Gr("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":Gr("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var p3=["Carpet","Cushion","Feather","Peat","Curtain","Star","Wild mix"],m3=["Stain","Map","Rosettes","Beards","Red cups","Sunburst","Wild mix"],g3=Ot({mossDepth:[1,"Moss depth",0,3,.01,"\xD7","Let the moss swell further out from the stone. Zero leaves a thin film."],mossShoots:[1,"Shoot size",.5,2.5,.01,"\xD7","Grow finer or coarser shoots, stars and fronds."],mossHang:[.35,"Hanging length",0,1.5,.01,"m","Let moss and beard lichen hang below ledges and roots. Zero grows none."],mossHabitat:[.7,"Natural spots only",0,1,.01,"","Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls."],mossStalks:[.25,"Spore stalks",0,1,.01,"","Raise thin stalks with a capsule at the tip above the moss."],mossBlush:[.5,"Red tips",0,1,.01,"","Turn the heads of peat moss and young spore stalks from green to wine red."],mossGlow:[1,"Backlight",0,3,.01,"\xD7","Let a low sun shine through the tips of the moss."],mossDrops:[.3,"Water drops",0,1,.01,"","Bead water on the tips and let drops fall from hanging moss."],mossDry:[0,"Dryness",0,1,.01,"","Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays."],mossSpread:[100,"Spread",0,100,1,"%","Set how far moss and lichen have come, from the first dots through islands to full cover."],mossSpeed:[0,"Growth speed",-10,10,.1,"%/s","Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it."],lichenCurl:[1,"Lichen relief",0,3,.01,"\xD7","Raise the crusts and curled edges of lichen from the stone."]}),Uf=Hr({lock:"Plants",dials:g3,choices:{mossKind:["Carpet","Kind of moss",p3,"Choose the moss that grows here."],lichenKind:["Stain","Kind of lichen",m3,"Choose the lichen that grows here. Raise Lichen cover to see it."]},words:"moss lichen peat feather cushion old man beard crust green damp stone growth"}),hA=Uf.defaults,uA=Uf.starts;var xA=Ot({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss cover",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss fuzz",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen cover",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Prefer damp spots",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Growth on buildings",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var X0=128,Ql=48;function th(n){return n.branchCover>0||!!n.routes.branchCover||H0(n,t=>t==="branchCover")}var q0=n=>Math.max(0,Math.min(1,n));function Y0(n,t,e){let i=q0(1-t/3.1)*q0(1.8-Math.abs(n)/7.5),r=q0(1-((n+.72)**2+(e+2.64)**2)/61)*q0((8-t)/2);return Math.max(i,r)}var dn=new Z(-2.52,.68,4.32);var DA=Ot({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function Bf(n){return Array.from({length:Math.round(n.barrelCount)},(t,e)=>({x:n.barrelX+(e%2?1:-1)*n.barrelSpread,y:n.barrelDeck,z:n.barrelZ+Math.floor(e/2)*Math.max(n.barrelSpacing,1.06*n.barrelScale)}))}function j0(n){return!n.cityBasin&&n.citySluice>0}var x3=[0,0,0,0];function Z0(n,t){if(!n.cityBasin)return x3;let e=Math.abs(n.cityMotion),i=6,r=i*2+e*n.cityStop,a=(t*n.cityMotion%r+r)%r,o=Math.min(1,a/i),l=Math.max(0,(a-i-e*n.cityStop)/i),h=o-l,u=h*h*(3-2*h);return[Math.max(2.4+n.cityBasin,Math.floor((n.outfallCount-1)/2)*2.18+1.15),u,0,0]}var xt=-.72,Ct=-3.26,y3=Ot({resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),M3={resortEnabled:!1,...y3.defaults},BA=Object.keys(M3);function J0(n){let t=!n.hallBypass&&n.hallBays>0,e=n.citySluice>0||n.cityBasin>0,i=n.cityBasin?Z0(n,0)[0]:1/0,r=!t&&!e&&n.region==="Power station",s=Math.min(n.resortWidth/2,t?n.hallWidth-Math.max(0,n.hallBeam*.5-.28):1/0,e?n.cityChannel-1.05:1/0,n.cityBasin?n.cityOpenSpan*.5-.39:1/0,r?3.56:1/0,n.stoneGateway?Math.max(1.5,n.stoneGateway*2.82):1/0),a=Math.max(r?1.68:0,n.cityBasin?2.84:0,n.stoneGateway?1.87+n.stoneGateway*1.57:0),o=Math.min(n.resortLength,n.basin-9.3,i-1.35-Ct,t?n.hallBays*n.hallLength:1/0),l=Ct+o,h=t?Math.max(n.hallDeck+.085,n.resortEdge):n.resortEdge,u=Math.min(n.resortDeck,t?n.hallWidth-s+.85:1/0,e?n.cityChannel-s-.2:1/0),f=Math.min(u,i-.7-l,t?n.hallBays*n.hallLength+.64-o:1/0),c=Math.min(n.resortRadius,o*.17,s*.57),d=Math.min(n.resortCoping,u-.04),p=Math.min(n.resortGrate,Math.max(0,u-d-.08)),m=t||u<2.8||n.resortRail>0?0:Math.min(Math.round(n.resortShades),Math.max(0,2*Math.floor((o-a)/3.55))),b=Math.min(n.depth-.35,n.depth*n.resortRise/100),x=Math.min(.355*n.resortSteps,o*.39);return{half:s,length:o,end:l,edge:h,deck:u,apron:f,radius:c,coping:d,grate:p,seats:m,rise:b,indoor:t,channel:e,service:a,stepRun:x}}function Of(n,t,e){let i=Math.max(t.radius,t.service)+.46,r=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,s=[],a=n.hallBeam*.5+.5,o=t.indoor&&t.half+.45>n.hallWidth+.18-n.hallBeam*.5;function l(c){return c<i||c>r||o&&Math.abs(c-Math.round(c/n.hallLength)*n.hallLength)<a-1e-6?!1:s.every(d=>Math.abs(c-d)>=1.04-1e-6)}if(t.indoor)for(let c=e>0?1:0;c<n.hallRails;c+=2){let d=(Math.floor(c/2)+.5)*n.hallLength;l(d)&&s.push(d)}let h=s.length,u=h?s[h-1]+.52:i-.46,f=Math.min(e<0?Math.ceil(n.resortLadders/2):Math.floor(n.resortLadders/2),Math.max(0,Math.floor((r+.46-u)/1.04)));for(let c=0;c<f;c++){let d=u+(r+.46-u)*(c+.5)/f,p=o?Math.round(d/n.hallLength)*n.hallLength:d,m=Math.sign(d-p)||1,b=[d,p+m*a,p-m*a].find(l);b!==void 0&&s.push(b)}return{places:s,count:s.length-h}}var OA=new Array(32).fill(0);function mr(n){let t=n.resortEnabled?J0(n):void 0;if(V0(n)){let i=n.hallWidth+2.5+n.hallLength*n.hallAisles+.14,r=Ct-Math.max(3.2,n.hallPassages*n.hallLength+.14),s=Ct+n.hallLength*n.hallBays+.85;return{pool:t,width:i,start:r,end:s}}if(!t)return null;let e=n.riverEnabled||n.region==="Power station"||t.channel?.05:t.indoor||n.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:Ct-e,end:t.end+t.apron}}function zf(n,t,e,i,r,s,a,o){let l=1.24*(s+i*.09);if(e-l<n.start||e+l>n.end)return!1;let h=1.12*(i+Math.abs(a)*r),u=Math.max(o(e-l),o(e+l));return(t-h)*u>xt-n.width&&(t+h)*u<xt+n.width}function eh(n,t,e,i){let r=1/0,s=-1/0,a=1/0,o=-1/0;for(let g=0;g<e;g++){let y=t[g];if(!y)return!1;let v=y[0]*i(y[2])-xt;r=Math.min(r,v),s=Math.max(s,v),a=Math.min(a,y[2]),o=Math.max(o,y[2])}if(r>=n.width||s<=-n.width||a>=n.end||o<=n.start)return!0;let l=Math.max(s,-r)-n.width,h=n.start-a,u=o-n.end,f=Math.max(l,h,u),c=f===l,d=c?s-r:o-a;if(f<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=c?s>-r?1:-1:f===h?-1:1,m=c?xt+p*n.width:p<0?n.start:n.end,b=Math.min(f,2),x=b/(b+d-f);for(let g=0;g<e;g++){let y=t[g];if(!y)return!1;let v=c?i(y[2]):1,M=c?0:2,S=(y[M]*v-m)*p;S>=b||(y[M]=(m+p*(b+(S-b)*x))/v)}return!0}var nh=new WeakMap;function Vf(n){for(;;){let t=nh.get(n)??Object.getPrototypeOf(n);if(!t||t.lip===void 0)return n;n=t}}var Xi=.25,S3=n=>Xi+.07*n,qf=n=>n>.03&&n<.47,{sin:ki,cos:gr,PI:ma}=Math,Hf=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],Gf=n=>ps(n)?n.waterfallShape+n.fallStrength:"";function Xf(n){if(!bs(n))return n;let t=Vf(n);if(Hf.every(i=>n[i]===t[i])&&Gf(n)===Gf(t))return n;let e={};for(let i in n)e[i]=n[i];for(let i of[...Hf,"waterfallShape","fallStrength"])e[i]=t[i];return nh.set(e,t),e}var Ms=n=>1+n/128;function Yf(n,t,e,i){let r=e[0]-n[0],s=e[1]-n[1],a=e[2]-n[2],o=i[0]-t[0],l=i[1]-t[1],h=i[2]-t[2],u=s*h-a*l,f=a*o-r*h,c=r*l-s*o,d=Math.sqrt(u*u+f*f+c*c)||1;return[u/d,f/d,c/d]}function _3(n,t){let e=t?.2:.1,i=r=>{let s=[],a=0,o=e;for(;a<n.reach;){s.push(r*a),a>9&&(o=Math.min(t?4:2,o*(t?1.09:1.045)));let l=!t&&a<22&&n.mouths.some(h=>Math.abs(r*a-h.at)<h.wide);a+=l?Math.min(o,.034+.0016*a):o}return[...s,r*n.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function w3(n,t,e,i){let r=[-e-.3,-1.3,-.62,-.28,-.08,.02];for(let a of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(a);if(!i){for(let a=-4;a<3;a++)r.push(Xl+.03*a);for(let a=.06;a<1.4;a+=.04)r.push(a)}let s=Math.ceil(9.4/pr);for(let a=1;a<s;a++){let o=n.bedLine(t,a);r.push(o+.72*pr),i||r.push(o+.01)}return r.sort((a,o)=>a-o)}function jf(n,t,e=!1){let i=Xf(n),r=Yl(i),s=Ef(r),a=_3(r,e),o=0,l=0,h=a.map(g=>{let{x:y,z:v,nx:M,nz:S}=r.spot(g),_=r.top(y+.4*M,v+.4*S)-r.broken(g)*(1-r.notch(g)),A=w3(r,g,i.depth,e).map(P=>{let E=Math.min(P,_),T=r.out(g,E);return E<Fn&&(l=Math.min(l,T)),[y+M*T,E,v+S*T]});return o=A.length-1,A}),u=Math.max(.7,.3-l),f=u-.7,c=7+f,d=[.08,.3,.7,1.4,2.5,4.2,...f?[4.2+f]:[],c],p=h.map((g,y)=>{let{nx:v,nz:M}=r.spot(a[y]),S=g[o],w=-.8*v,_=-.8*M-.35,A=Math.hypot(w,_);for(let E of d){let T=S[0]+w/A*E,R=S[2]+_/A*E;g.push([T,r.top(T,R)-(E===c?.15:0),R])}let P=g.at(-1);return g.push([P[0],-i.depth-.3,P[2]]),g}),m=p.map((g,y)=>{let v=p[Math.max(0,y-1)],M=p[Math.min(p.length-1,y+1)];return g.slice(1).map((S,w)=>w>=o&&w<o+d.length?Zf(r,S[0],S[2]):Yf(v[w],M[w],M[w+1],v[w+1]))}),b=(g,y)=>g[0]===y[0]&&g[1]===y[1]&&g[2]===y[2],x=[];for(let g=1;g<a.length;g++){let y=p[g-1],v=p[g],M=Ms(a[g-1]),S=Ms(a[g]),w=(P,E)=>P.map((T,R)=>R>o?Xi:S3(s(E,T[1]))),_=g>1?x:w(y,a[0]),A=w(v,a[g]);x=A;for(let P=1;P<y.length;P++){let E=y[P-1],T=v[P-1],R=v[P],C=y[P],I=m[g-1][P-1],L=m[g][P-1];b(T,R)||t(E,T,R,[_[P-1],A[P-1],A[P]],[M,S,S],I,L,L),b(E,C)||t(E,R,C,[_[P-1],A[P],_[P]],[M,S,M],I,L,I)}}for(let g of[0,a.length-1]){let y=p[g],v=y[o+d.length],M=Ms(a[g]),S=[v[0],-i.depth-.3,v[2]];for(let w=1;w<y.length;w++){let _=y[w-1],A=y[w];g?t(S,A,_,Xi,M):t(S,_,A,Xi,M)}}A3(i,r,t,e,u),T3(i,r,t),E3(i,r,t,e),R3(i,r,t,e)}function Zf(n,t,e){let r=n.top(t-.12,e)-n.top(t+.12,e),s=n.top(t,e-.12)-n.top(t,e+.12),a=Math.hypot(r,2*.12,s);return[r/a,2*.12/a,s/a]}function A3(n,t,e,i,r){let a=[];for(let g=-t.reach;g<=t.reach;g+=1)a.push(t.spot(g));let o=[...a,{x:a.at(-1).x,z:-118},{x:a[0].x,z:-118}],l=(g,y)=>{let v=!1,M=1/0;for(let S=0,w=o.length-1;S<o.length;w=S++){let _=o[w],A=o[S];if(_.z>y!=A.z>y&&g<_.x+(y-_.z)/(A.z-_.z)*(A.x-_.x)&&(v=!v),S&&S<a.length){let P=A.x-_.x,E=A.z-_.z,T=Math.min(1,Math.max(0,((g-_.x)*P+(y-_.z)*E)/(P*P+E*E)));M=Math.min(M,(g-_.x-T*P)**2+(y-_.z-T*E)**2)}}return v?Math.sqrt(M):-1},h=(g,y,v,M)=>{let S=[g],w=Math.sign(y-g),_=i?2:1;for(;(y-S.at(-1))*w>0;){let A=S.at(-1),P=Math.max(0,Math.abs(A-g)-v);S.push(A+w*Math.min(4,_*(.8+M*P)))}return S},u=h(-.72,112,13,.07),f=h(-.72,-112,13,.07),c=[...f.slice(1).reverse(),...u],d=h(16,-118,40,.09).reverse(),p=d.map(g=>c.map(y=>{let v=l(y,g);if(v<r)return;let M=.07*(1-Math.min(1,Math.max(0,(v-r-3.5)/1.6)))+.35*Math.max(0,2.6-v);return{point:[y,t.top(y,g)-M,g],normal:Zf(t,y,g)}})),m=(g,y)=>{let v=p[y]?.[g],M=p[y]?.[g+1],S=p[y+1]?.[g+1],w=p[y+1]?.[g];return v&&M&&S&&w&&[v,M,S,w]},b=([g,,y])=>[g,-n.depth-.3,y],x=g=>Ms(Math.max(-109,Math.min(109,g[0]+.72)));for(let g=0;g<d.length-1;g++)for(let y=0;y<c.length-1;y++){let v=m(y,g);if(!v)continue;let[M,S,w,_]=v,A=v.map(({point:P})=>x(P));e(M.point,_.point,w.point,Xi,[A[0],A[3],A[2]],M.normal,_.normal,w.normal),e(M.point,w.point,S.point,Xi,[A[0],A[2],A[1]],M.normal,w.normal,S.normal);for(let[P,E,T]of[[M,S,m(y,g-1)],[S,w,m(y+1,g)],[w,_,m(y,g+1)],[_,M,m(y-1,g)]])T||(e(P.point,E.point,b(E.point),Xi,[x(P.point),x(E.point),x(E.point)]),e(P.point,b(E.point),b(P.point),Xi,[x(P.point),x(E.point),x(P.point)]))}}function T3(n,t,e){let i=[-n.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,n.basin/256),s=.75*n.basin+4,a,o=0,l=f=>i.map((c,d)=>{let p=i[d-1]??c,m=i[d+1]??c,b=Math.ceil((m-p)/.1),x=t.out(f,c);if(d)for(let g=0;g<=b;g++)x=Math.min(x,t.out(f,p+(m-p)*g/b));return x-.09}),h=l(-s-r),u=l(-s);for(let f=-s;f<=s;f+=r){let{x:c,z:d,nx:p,nz:m}=t.spot(f),b=h;h=u,u=l(f+r);let x=1/0,g=i.map((v,M)=>{let S=Math.min(b[M],h[M],u[M]);return v>-.2&&(x=Math.min(x,S)),[c+p*(v>-.2?x:S),v,d+m*(v>-.2?x:S)]}),y=g.at(-1);for(let v of[0,.6,2,5,10,20]){let M=y[0]-.4*p*v,S=y[2]-v;g.push([M,t.top(M,S)-.08,S])}if(a)for(let v=1;v<g.length;v++){let M=Ms(o),S=Ms(f);e(a[v-1],g[v-1],g[v],0,[M,S,S]),e(a[v-1],g[v],a[v],0,[M,S,M])}a=g,o=f}}function P3(n,t){let e=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:s,nx:a,nz:o}=n.spot(i),l=n.face(i,0);e.push({x:r+a*l,z:s+o*l,nx:a,nz:o})}return(i,r)=>{let s=1/0,a=1;for(let o of e){let l=i-o.x,h=r-o.z,u=l*l+h*h;u>=s||(s=u,a=l*o.nx+h*o.nz<0?-1:1)}return a*Math.sqrt(s)}}function rh(n,t,e,i){let r=1+.32*ki(.41*e+.17*i+1.1)+.2*ki(.93*e-.52*i),s=Math.max(.2,n.cliffShallows),a=Math.max(0,t)/s*r,o=.12*ki(.9*e+.5*i)+.09*gr(1.3*i-.7*e),l=Math.min(1,Math.max(0,(i-n.basin+19)/6))**2,h=1.15*Math.exp(-(((e+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-n.depth,-2.6*l-.42-o*Math.min(1,a+.4)-2.35*(1-Math.exp(-.62*a))-.1*Math.max(0,t-s)-h)}function E3(n,t,e,i){let r=P3(t,.5*n.basin+6),s=Math.ceil(n.basin/(i?1.2:.6)),a=(d,p)=>{let m=n.basin*(d/s-.5),b=-12+n.basin*p/s;return[m,rh(n,r(m,b),m,b),b]},o=Array.from({length:s+1},(d,p)=>a(p,0));for(let d=1;d<=s;d++){let p=o.map((m,b)=>a(b,d));for(let m=1;m<=s;m++){let b=o[m-1],x=o[m],g=p[m],y=p[m-1];Math.max(b[1],x[1],g[1],y[1])<=-n.depth+.001||(e(b,y,g,0,1),e(b,g,x,0,1))}o=p}let l=Math.min(30,3.4*n.cliffShallows)+2,h=.5*n.basin,u=i?40:70,f=d=>{let{x:p,z:m,nx:b,nz:x}=t.spot(d),g=t.face(d,0)-.6;return Array.from({length:11},(y,v)=>{let M=l*(v/10)**1.4,S=p+b*(g+M),w=m+x*(g+M);return[S,rh(n,M-.6,S,w),w]})},c=d=>Math.abs(d[0])<h-1.5&&d[2]>-10.5&&d[2]<n.basin-13.5;for(let d of[-1,1]){let p=f(d*8);for(let m=9;m<=u;m+=1){let b=f(d*m),x=d<0?b:p,g=d<0?p:b;for(let y=1;y<b.length;y++){let v=x[y-1],M=g[y-1],S=g[y],w=x[y];[v,M,S,w].every(c)||(e(v,w,S,Xi,1),e(v,S,M,Xi,1))}p=b}}}function R3(n,t,e,i){let r=i?3:5;for(let s=0;s<74;s++){let a=L=>t.chance(s,20+L),o=Math.floor(s/7),h=(o%2?1:-1)*(3.4+3.1*Math.floor(o/2)+2.4*t.chance(o,19))+(a(1)-.5)*3.2,{x:u,z:f,nx:c,nz:d}=t.spot(h),p=t.face(h,0),m=p+.1+2.3*a(2)**1.7,b=u+c*m,x=f+d*m;if(Math.abs(b+.72)<2.3&&x<4)continue;let g=.12+.46*a(3)**2.6,y=g*(.8+.7*a(4)),v=g*(.35+.45*a(5)),M=g*(.7+.5*a(6)),S=rh(n,m-p,b,x)+v*.55,w=a(7)*ma,_=(a(8)-.5)*.7,A=(a(9)-.5)*.7,P=gr(w),E=ki(w),T=(L,k,D)=>{let F=(Math.abs(L)**9+Math.abs(k)**9+Math.abs(D)**9)**-.1111111111111111,B=1+.22*(t.noise(3*(L+2*D)+9*s,30)-.5)+.12*(t.chance(Math.floor(k*2.4+9)+20*s,31)-.5)*(1-Math.abs(k)),N=L*F*y*B,U=k*F*v,z=D*F*M*B,J=N-U*A,$=z-U*_;return[b+J*P+$*E,S+U+N*A+z*_,x-J*E+$*P]},R=[(L,k)=>T(L,k,1),(L,k)=>T(-L,k,-1),(L,k)=>T(1,k,-L),(L,k)=>T(-1,k,L),(L,k)=>T(L,1,-k),(L,k)=>T(L,-1,k)],C=L=>Ms(h+2*(a(10)-.5)+L[0]-b+.7*(L[2]-x)),I=L=>2*L/r-1;for(let L of R)for(let k=0;k<r;k++)for(let D=0;D<r;D++){let F=L(I(k),I(D)),B=L(I(k+1),I(D)),N=L(I(k+1),I(D+1)),U=L(I(k),I(D+1)),z=Yf(F,B,N,U);e(F,B,N,0,[C(F),C(B),C(N)],z),e(F,N,U,0,[C(F),C(N),C(U)],z)}}}var C3=1,Wf=2,I3={maple:0,birch:1,spruce:2,bush:3,dead:4},ih=(n,t,e=2)=>Math.round(Math.max(.1,n)*32)/32+(I3[t]+5*e)/1024,L3=n=>(t,e)=>{let{x:i,z:r,nx:s,nz:a}=n.spot(t),o=n.out(t,n.top(i,r)-.1);return{x:i+s*(o-.45*e),z:r+a*o-(.45*a+.9)*e,nx:s,nz:a}};function Jf(n,t,e=!1){if(n.cliffTrees<=0)return;let i=Xf(n),r=Yl(i),s=i.cliffTrees/100,a=e?.3:1,o=1,l=a,h=2,u=()=>(o=Math.imul(o,1664525)+1013904223>>>0,o/4294967296),f=g=>{o=Math.imul(g+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,u()};function c(g,y,v,M,S){let w=u()*2*ma,_=(u()-.5)*1.5,A=v*(.5+.5*u()),P=gr(w)*v,E=_*v*.6,T=ki(w)*v,R=Math.hypot(...y)||1,[C,I,L]=g;t([C-P,I-E,L-T],[C+P,I+E,L+T],[C-T*.8,I+A,L+P*.8],C3,ih(M,S,h),[y[0]/R,y[1]/R,y[2]/R])}function d(g,y,v,M,S){let w=v<.02?3:5,_=y[0]-g[0],A=y[1]-g[1],P=y[2]-g[2],E=Math.hypot(_,A,P)||1,T=Math.abs(A/E)>.9,R=T?0:-P,C=T?P:0,I=T?-A:_,L=Math.hypot(R,C,I)||1;R/=L,C/=L,I/=L;let k=(A*I-P*C)/E,D=(P*R-_*I)/E,F=(_*C-A*R)/E,B=(N,U,z)=>{let J=2*ma*z/w,$=gr(J),nt=ki(J),at=[$*R+nt*k,$*C+nt*D,$*I+nt*F];return[[N[0]+U*at[0],N[1]+U*at[1],N[2]+U*at[2]],at]};for(let N=0;N<w;N++){let[U,z]=B(g,v,N),[J,$]=B(g,v,N+1),[nt,at]=B(y,M,N+1),[yt,bt]=B(y,M,N);t(U,J,nt,Wf,ih(1,S),z,$,at),t(U,nt,yt,Wf,ih(1,S),z,at,bt)}}function p(g,y,v,M=r.top(g,y)-.05){h=Math.floor(6*u());for(let S=0;S<46*l;S++){let w=u()*2*ma,_=u(),A=Math.sqrt(1-_*_),P=v*(.55+.45*u()),E=[gr(w)*A,_,ki(w)*A];c([g+E[0]*P*1.3,M+E[1]*P,y+E[2]*P*1.3],E,v*.17/Math.sqrt(l),.5+.55*_,"bush")}}function m(g,y,v,M,S,w){let _=r.top(g,y)-.05,A=v*(M==="birch"?.013:.017),P=I=>{let L=v*I*(1.4-.4*I);return[g+S*L,_+v*I*(1-.22*Math.hypot(S,w)),y+w*L]},E=e?2:4;for(let I=0;I<E;I++)d(P(I/E),P((I+1)/E),A*(1-I/E)+.004,A*(1-(I+1)/E)+.004,M);if(M==="spruce"){let I=210*l;for(let L=0;L<I;L++){let k=.1+.9*(L/I),D=Math.abs(k*11%1-.5),F=L*2.4+u(),B=v*.17*(1-k)**.8*(.62+.75*D)+.015,N=P(k),U=B*(.45+.55*u());c([N[0]+gr(F)*U,N[1]-U*.5,N[2]+ki(F)*U],[gr(F),.45,ki(F)],(.015+.046*(1-k))*v/Math.sqrt(l),.42+.6*(U/(B+.01))*(.5+.5*k),M)}return}let T=M==="birch",R=T?9:8,C=P(.62);for(let I=0;I<R;I++){let L=(T?.4:.34)+.6*((I+u()*.8)/R),k=I*2.4+u()*.9,D=P(L),F=v*(T?.2:.26)*Math.sqrt(1.12-L)*(.7+.6*u()),B=F*(.55+.5*u()),N=[D[0]+gr(k)*F,D[1]+B,D[2]+ki(k)*F];if(e||d(D,N,A*.42*(1.1-L)+.003,.0025,M),M==="dead")continue;let U=v*(T?.115:.155)*(.8+.5*u()),z=(T?44:64)*l;for(let J=0;J<z;J++){let $=2*u()-1,nt=u()*2*ma,at=Math.sqrt(1-$*$),yt=U*(.5+.5*Math.cbrt(u())),bt=[gr(nt)*at,$,ki(nt)*at],Et=[N[0]+bt[0]*yt*1.15,N[1]+$*yt*.8,N[2]+bt[2]*yt*1.15],Qt=[bt[0]+3.6*(Et[0]-C[0])/v,$+.35+2*(Et[1]-C[1])/v,bt[2]+3.6*(Et[2]-C[2])/v];c(Et,Qt,v*(T?.03:.037)/Math.sqrt(l),.5+.34*($+1)*(yt/U),M)}}}let b=L3(r),x=(g,y,v)=>i.riverEnabled?r.bankEdge(g,y)<(y<-3.6?.9:0)+v&&y>-i.riverLength-4:r.bankEdge(g,y)<v&&y>-8;for(let g=0;g<760;g++){f(g);let y=g%2?1:-1,v=g%5<2,M=y*(1.5+58*u()**1.5),S=u(),w=u(),_=u(),A=u(),P=r.noise(.19*M,50+(v?1:0)),E=Math.min(1,Math.max(0,2.2*P-.6));if(S>s*(v?.35+.8*E:.75+.45*E))continue;let T=b(M,v?.12+.6*A:.7+12*A**1.3);if(x(T.x,T.z,.5))continue;let R=w<.36||w>.93?"maple":w<.7?"birch":w<.86?"spruce":"dead",C=(.25+.75*E)*(.3+.7*_),I=(R==="spruce"?1.1:R==="birch"?1.25:.95)+(R==="spruce"?3.3:2.4)*C*(v?.72:1),L=v?.32*u()**2:.05*(u()-.5);l=a*Math.max(.3,Math.min(1,1.15-Math.abs(M)/45))*(v||A<.25?1:.6);let k=v&&g%45===5?.75:L;if(h=Math.min(5,Math.floor(6*(.55*u()+.5*r.noise(.31*M+9,52)))),m(T.x,T.z,I,R,T.nx*k+.06*(u()-.5),T.nz*k+.06*(u()-.5)),!v||A>.7||e)continue;let D=r.top(T.x,T.z),F=I*.009;for(let B=0;B<4;B++){let N=M+(B-1.5)*.16*(.6+u()),{x:U,z,nx:J,nz:$}=r.spot(N),nt=r.top(U,z)-.02,at=r.out(N,nt-.1)+.03,yt=.12+.4*u()**2,bt=.12*(u()-.5),Et=[U+J*at,nt-.04,z+$*at],Qt=[Et[0]+$*bt,nt-yt,Et[2]-J*bt];d([T.x,D+.03,T.z],Et,F,F*.7,R),d(Et,Qt,F*.7,.004,R)}}for(let g=0;g<300;g++){f(3e4+g);let y=g%2?1:-1,v=y*(1.5+62*u()**1.3),M=u(),S=u(),w=u(),_=u();if(M>1.4*s)continue;let A=b(v,.9+4.2*_);if(x(A.x,A.z,.7))continue;let P=S<.5?"maple":S<.75?"birch":"spruce";l=(Math.abs(v)<9?1:Math.abs(v)<18?.6:.3)*a,h=Math.min(5,Math.floor(6*(.55*u()+.5*r.noise(.31*v+9,52)))),m(A.x,A.z,1.5+1.1*w+1.1*_+(P==="spruce"?.5:0),P,.05*(u()-.5),.05*(u()-.5))}l=a;for(let g=0;g<620;g++){f(1e4+g);let y=g%2?1:-1,v=y*(1+42*u()**1.4),M=u(),S=u(),w=u();if(M>.35+.65*s)continue;let _=b(v,-.02+1.5*S**1.6);x(_.x,_.z,.25)||p(_.x,_.z,.12+.24*w)}for(let g=0;g<26;g++){f(2e4+g);let y=(g%2?1:-1)*(4.5+26*u()),v=1.2+2.2*u()**2,{x:M,z:S,nx:w,nz:_}=r.spot(y),A=r.out(y,v);r.out(y,v-.2)-A>.16&&u()<s&&p(M+w*A,S+_*A,.14+.2*u(),v-.03)}}var k3={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},D3={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},Kf={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},$f=[0,1,2,3,4,5,6,7].map(n=>[Math.cos(n*.25*Math.PI),Math.sin(n*.25*Math.PI)]);function mo(n,t,e){return 1+(n-1)*Math.min(1,Math.max(0,(e-t)/6))}function go(n,t,e){return t*mo(n.opening,n.bankStart,e)}function vs(n,t,e,i,r,s=1,a,o=r&&mr(r),l=D3[i]){let h=Math.max(n.spacing,k3[i]),u=i==="fern"||i==="fungus"||i==="grass",f=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,c,d=-1/0;for(let p=0;p<s;p++){let m=$f[p*3%8],b=p===0?0:Math.max(.16,h)*(.84+Math.floor((p-1)/8)*1.69),x=t+m[0]*b,g=e+m[1]*b,y=n.at(x,g);if(y<.054||y>l)continue;let v=n.samplePosition(x,g);if(o&&v.z>o.start-h&&v.z<o.end+h&&Math.abs(v.x-xt)<o.width+h){let R=o.pool;if(i!=="palm"||!R||R.indoor||R.deck<2.8||r?.resortRail||v.z<Ct+R.service+.5||v.z>R.end-.5||Math.abs(v.x-xt)<R.half+R.deck*.7)continue;let C=v.x>xt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(C){let I=(R.length-R.service)/C;if(Math.abs((v.z-Ct-R.service)/I%1-.5)*I<1.56)continue}}if(r?.fire&&Math.hypot(v.x-dn.x,v.z-dn.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||a?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<f**2))continue;let M=0,S=0,w=0,_=0;for(let[R,C]of $f){let I=n.at(x+R*h,g+C*h),L=(I-y)/h;I<-.05||Math.abs(L)>Kf[i]+.51||(M++,w+=L*R,_+=L*C,S+=Math.abs(L))}if(M<(u?5:6))continue;w*=2/M,_*=2/M;let A=Math.hypot(w,_);if(A>Kf[i])continue;let P=Math.exp(-y*(r?.plantLayout==="Waterside"?2.3:1.23)),E=u||r?.plantLayout==="Waterside"?P:.68-.74*Math.abs(.4-P),T=.22*M+.48*E-.4*A-.073*S-.86*b;if(T>d&&(d=T,c={x:v.x,y,z:v.z,dx:w,dz:_},p===0&&M===8&&A<.43))break}return c}function ga(n,t,e,i){if(i==="Cultivated")return n*.9;let r=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,n+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*n-1))))}function Qf(n){if(!Math.round(n.terrainSeed))return"";if(n.region==="Open highlands"){if(n.bed==="Slate"&&n.riverEnabled&&n.waterfallShape==="Split fan")return"stack";if(n.bed==="Marble")return"granite";if(n.bed==="Copper"||n.bed==="Jade")return"terraces";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}if(n.region==="Redwall canyon"){if(n.bed==="Marble")return"salt";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}return n.bed==="Glacial ice"&&(n.region==="Open highlands"||n.region==="Frozen moon")?"ice":""}function td(n,t,e){let i=Qf(n);if(!i)return;let{sin:r,cos:s,PI:a}=Math,o=-.72,l=Math.round(n.terrainSeed)*a*(3-Math.sqrt(5)),h=e?16:40;function u(f,c,d,p,m,b=0){let x=l+3.7*f+1.9*c,g=m.at(-1)?.[0];if(!g)return;let y=Math.min(i==="mesa"?.21:.084,g*.13),v=[[-n.depth-.2,1],...m],M=[];for(let[S,w]of v){let _=b*Math.max(0,S)/g,A=[];for(let E=0;E<h;E++){let T=2*a*E/h,R=r(3*T+x+.17*S)+.67*s(7*T-x),C=.086*R+.029*s(13*T+S*3.4),I=i==="mesa"?.071*r(4*T+2.2*S+x):0,L=w*(1+C+I);A.push([f+_+d*L*s(T),S+y*(r(T+x)+.28*R+.6*s(2*T+.47*S)),c+p*L*r(T)])}let P=.86+.11*s(S*2.1+x);for(let[E,T]of A.entries()){let R=(E+1)%h,C=A[R],I=M[E],L=M[R];C&&(I&&L&&(t(I,T,C,0,P),t(I,C,L,0,P)),S===g&&t([f+_,g,c],C,T,0,1.09))}M=A}}if(i==="stack"){u(o+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let f of[-1,1]){if(i==="ice"||i==="salt"||i==="terraces"){for(let c=0;c<6;c++){let d=l+2.36*c+f,p=.25+c*1.29+.36*s(d),m=o+f*(3.94+.53*r(d)),b=1.99+.29*s(d),x=(i==="ice"?.47:i==="salt"?.12:.27)*(1+.46*r(d));u(m,p,b,b*.69,[[-.15,.84],[x*.57,1.05],[x,1],[x+.24,.69],[x+.28,.54]])}if(i!=="ice")continue}for(let c=0;c<5;c++){let d=l+c*2.31+f,p=o+f*(5.37+c*1.83+.43*r(d)),m=-5.18+1.34*s(d),b=(6.92+1.76*r(d)+.89*s(2*d))*n.rockHeight,x=(2.73+.31*s(d))*n.rockWidth;if(i==="granite")u(p,m,x,x*1.08,[[.1,1.12],[b*.35,1.03],[b*.65,.92],[b*.81,.87],[b*.94,.62],[b,.27]],f*(.36+n.rockTilt));else if(i==="ice")u(p,m,x*.86,x,[[.8,1.15],[b*.67,1],[b*.91,.86],[b,.53]],.79*r(d));else{let g=[[.06,1.11]],y=5+Math.round(1.4*r(d));for(let v=1;v<=y;v++){let M=v===y?1:(v+.21*r(3.83*v+d))/y,S=1.1-M*.31+.067*r(2.9*v+d),w=.051+.027*r(d*2.4+v);g.push([b*(M-.2/y),S-w],[b*M,S])}u(p,m,x,x,g,f*(.5+n.rockTilt))}}}}var oh=rm(ed(),1);var aT=Ot({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function nd(n,t){return(n.maskEyes-.62*Math.max(0,n.maskEyes-1))*(1+.106*n.maskOdd*t)}var hT=Ot({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."],wizardHat:[0,"Wizard hat",0,3.8,.01,"m","Float a soft felt hat on the pool. Set the brim diameter to zero to lift it out. Place it over open water."],wizardHatX:[-1.5,"Hat X",-8,8,.01,"m","Centre the drift path left or right in the pool."],wizardHatZ:[3.4,"Hat Z",-3,12,.01,"m","Move the hat away from the falls toward the near bank."],wizardHatYaw:[12,"Hat turn",-180,180,.1,"\xB0","Rotate the hat and its brass brooch around the crown."],wizardHatDrift:[.45,"Hat drift",0,1.8,.01,"m","Widen the slow eddy around the mooring. At zero, the brim still rises and dips with the waves."],wizardHatHue:[255,"Felt hue",0,360,1,"\xB0","Dye the cloth while keeping the gold piping, leather band and brooch."],wizardHatGem:[.9,"Moonstone",0,4,.01,"\xD7","Light the stone in the brass clasp. Its halo falls across the brim and water."]});var uT=Array(12).fill(0);var{defaults:pT,controls:mT,advice:gT}=Ot({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Hang a storm lantern over the skiff\u2019s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var F3=Math.PI/180,ba=n=>n.tideYaw*F3,xa=n=>[n.tideX,(1.79-n.tideDraft)*n.tideWheel,n.tideZ];function id(n){return n.jetty?[1.1+.72*n.skiff,.34+1.78*n.skiff]:[0,0]}var rd={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},sh={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},sd=.47,od=n=>[-.72-4.31*n,3.21*n],K0=(n,t,e)=>e>-3.26&&Math.abs(t+.72)<8*n,Di={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},yT=2*Math.PI/Di.cams,ad=Di.roller+Di.half;var MT=Math.PI/30;var vT=-Math.acos((-Di.y-ad)/Di.radius),N3=Math.hypot(Di.x,Di.y+Di.radius),cd=Math.sqrt(N3**2-ad**2);var ST=new Float32Array(28);var TT=Ot({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...rd,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var PT=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...sh}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...sh,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var CT=Ot({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});function B3(n){let t=new DataView(n.buffer,n.byteOffset,n.byteLength),e=[],i=0,r=0,s=0;for(;i<n.byteLength;){let l=t.getUint32(i,!0),h=t.getUint32(i+4,!0);e.push({base:r,count:l,start:s,length:h}),r+=l,s+=h,i+=8+l*16+h*2,i+=i%4}let a=new Float32Array(r*8),o=new Uint32Array(s);i=0;for(let{base:l,count:h,start:u,length:f}of e){i+=8;for(let c=0;c<h;c++)for(let d=0;d<8;d++)a[(l+c)*8+d]=t.getInt16(i,!0)/(d<3?8192:d<6?32767:16384),i+=2;for(let c=0;c<f;c++,i+=2)o[u+c]=l+t.getUint16(i,!0);i+=i%4}return{meshes:e,vertices:a,indices:o}}var ah=oh.default instanceof Uint8Array?B3(oh.default):void 0;function hd(n){ah=n}function ch(){if(!ah)throw Error("Landscape scans have not loaded.");return ah}var ya=n=>[n,n,n],ld=new WeakMap;function lh(n){let t=ld.get(n);return t||(t=Rf(n),ld.set(n,t)),t}function ud(n,t){let e=ch(),{meshes:i,vertices:r,indices:s}=e,a=mr(n),o=n.cityBasin>0||n.citySluice>0||fr(n),l=a&&!o&&lh(e),h=i.map(()=>[]);if(bs(n)&&!o)return{draws:[],values:new Float32Array};let u=n.region==="Cavern",f=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(n.region),c=Math.round(n.terrainSeed),d=68072+Math.imul(c,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new On,b=new Z,x=new Float32Array(Math.max(...i.map(A=>A.count))*3),g=!0,y=ho(n);function v(A,P,E,T,R=0,C=0,I=!0,L=0){if(o&&A<5)return;if(a&&!n.foliage&&A>=5){p(),p();return}if(n.oreForge&&A<5&&K0(n.oreForge,P[0],P[2]))return;g&&A<5&&P[2]>-3.8&&n.region!=="Cavern"&&(E=[E[0]*n.rockWidth,E[1]*n.rockHeight,E[2]*n.rockWidth],C+=Math.sign(P[0])*n.rockTilt*.5);let k=y&&I&&A>0&&A<5&&typeof P[1]=="number"&&Tf(P[0],P[1],P[2],...E);k&&(R*=.2,C*=.2);let D=i[A];if(m.makeRotationFromEuler(new hs(R,T,C,"YXZ")).scale(b.fromArray(E)).setPosition(P[0],typeof P[1]=="number"?P[1]:0,P[2]),k||typeof P[1]!="number"){let z=m.elements,J=1/0,$=-1/0;for(let nt=0;nt<D.count;nt++){let at=(D.base+nt)*8,yt=z[1]*r[at]+z[5]*r[at+1]+z[9]*r[at+2];J=Math.min(J,yt),$=Math.max($,yt)}z[13]=typeof P[1]=="number"?Math.min(P[1],-J-.34*($-J)):-n.depth-$+Math.min(n.depth*.74,($-J)*(1-P[1].embed))}let F=.74+p()*.45,B=p()*6.28;if(A<5&&a&&l){let z=l.get(D.start).clone().applyMatrix4(m);if(z.max.x>xt-a.width&&z.min.x<xt+a.width&&z.max.z>a.start&&z.min.z<a.end)return}let N=m.elements,U=A===0?3:A<5?5:A<7?7:A<9?8:9;if(h[A].push(N[0],N[4],N[8],N[12],N[1],N[5],N[9],N[13],N[2],N[6],N[10],N[14],U,L,F,B),!(U>5||!I)){for(let z=0;z<D.count;z++)b.fromArray(r,(D.base+z)*8).applyMatrix4(m).toArray(x,z*3);t.addIndexed(x,s,D.base,D.start,D.length)}}let M=(A,P)=>go(n,A,P);{for(let A of[-1,1]){for(let P=0;P<4;P++){let E=P===0&&n.region==="Power station"?-6.6:-4.65+P*3.64,T=f?1.4:3.3+p()*1.85;v(0,[M(A*(5.95+p()*.56)-.64,E),T*.57-.65,E],[2.25,T*.76,1.68],-A*1.56+p()*.3,0,A*.14)}for(let P=0;P<22;P++){let E=P*.56-3.6,T=M(A*(4.02+p()*.94+Math.sin(E)*.4)-.56,E);if(n.fire&&Math.hypot(dn.x-T,dn.z-E)<2.6)continue;let R=.52+p()**2*1.16;v(1+P%4,[T,R*.24-.13,E],[R,R*.74,R],p()*6.28,p()*.45)}}if(n.region!=="Mud flats"||n.flow>0){let A=n.region==="Power station"?-6.62:-4.62;for(let P=0;P<4;P++)v(0,[-4.9+P*2.84,2.55,A],[1.43,2.74,1.27],.04*P)}if((n.region!=="Mud flats"||n.flow>0)&&v(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),c)for(let A of[-1,1]){let P=2.6+p()*4.6,E=2.8+p()*1.1;for(let T=0;T<4;T++){let R=P+(p()-.5)*3.6,C=M(-.6+A*(E+p()-.5),R),I=(T===0?1.25:.3+p()*.55)*(.6+p()*.6);v(T+1,[C,-I*p()*.8,R],[I,I*.72,I*1.16],p()*6.28)}}else{v(2,[M(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),v(4,[M(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),v(1,[u?3.64:1.88,u?-.65:-.16,3.33],[.68,.55,.61],1.9),v(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),v(3,[M(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let A of[-1,1])v(2,[A<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],A*2.43)}for(let A=0;A<45;A++){let P=p()*7-4,E=1+p()*10,T=.12+p()*.31;v(2,[P,{embed:.27+p()*.29},E],ya(T),A*3.8)}}g=!1;let S=n.shelter==="Deep cave"||n.shelter==="Landscape"&&u;if(n.fire||S||n.shelter==="Rock shelter"){let{x:A,y:P,z:E}=dn;v(3,[A-.75,P-1.14,E-.04],[2.22,.99,1.96],1.67),(S||n.shelter==="Rock shelter")&&(v(0,[A-1.15,P+1.06,E-2.4],[1.62,1.64,.88],.42),v(0,[A-2.6,P+1.08,E-.1],[2.11,1.8,.86],1.55),S&&v(2,[A-2.61,P-.26,E+.45],[1.28,.57,.91],1.8))}{for(let A of[-1,1])for(let P=0;P<4;P++){let E=7.85+P*.43,T=A*(2.98+P*.23)-.6,R=M(T,E);v(2,[R,-.24,E],ya(.94),P*2.21);let C=vs(t,R,E,"fern",n,17,void 0,a);C&&v(5,[C.x,C.y-.11,C.z],ya(1.47+P*.25),P*1.61,.26,A*.28,!1,-.14-.23*P)}for(let A=0;A<235;A++){let P=A%2===0?-1:1,E=p()*13-3.86,T=n.plantLayout==="Waterside"?2.44:2.91,R=n.plantLayout==="Waterside"?1.6:2.11,C=M(-.61+P*(T+p()*R),E),I=A%5===0,L=vs(t,C,E,I?"shrub":"fern",n,5,void 0,a);if(!L)continue;let k=I?7+A%2:A%4===0?9:5+Math.floor(p()*2),D=(I?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*L.y)),F=ga(p()*.97,L.x,L.z,n.plantLayout);v(k,[L.x,L.y-.094*D,L.z],ya(D),A*2.4,-.16*L.dz,.12*P+.18*L.dx,!1,F)}for(let A of[-1,1])for(let P=0;P<15;P++){let E=p()*9-5.3,T=M(A*(4.62+p()*1.32)-.75,E),R=vs(t,T,E,"shrub",n,9,void 0,a);R&&v(7+P%2,[R.x,R.y-.17,R.z],ya(.9+p()*1.04),p()*6.28,.06,A*.3,!1,p()*.85)}}let w=[],_=[];for(let[A,P]of h.entries())P.length&&(w.push({...i[A],first:_.length/16,instances:P.length/16,plant:A>=5}),_.push(...P));return{draws:w,values:new Float32Array(_)}}var pP=64*512;var O3=(n,t)=>{let e=Math.max(0,Math.floor((n- -1.2)/.4)),i=Math.min(31,Math.floor((t- -1.2)/.4));return e>i?0:-1<<e&-1>>>31-i};var hh=(n,t,e,i,r)=>Math.max(n,t,e)<i||Math.min(n,t,e)>r;function fd(n,t,e){let i=new Uint32Array(n.heights.length),r=.9*n.spacing,s=(l,h,u)=>Math.max(Math.sqrt(l*l+u*u)/r,Math.abs(h)/(.9*.4)),a=!1,o=(l,h,u,f,c,d,p,m,b)=>{if(hh(l,f,p,-14.5,14.5)||hh(u,d,b,-14.5,14.5)||hh(h,c,m,-1.2,-1.2+32*.4))return;let x=s(f-l,c-h,d-u),g=s(p-f,m-c,b-d),y=s(l-p,h-m,u-b);if(x>g||y>g)return o(f,c,d,p,m,b,l,h,u);if(g>24){let S=(f+p)/2,w=(c+m)/2,_=(d+b)/2;o(l,h,u,f,c,d,S,w,_),o(l,h,u,S,w,_,p,m,b);return}let v=Math.ceil(x)||1,M=Math.ceil(y)||1;for(let S=0;S<=v;S++)for(let w=0;w<=M*(1-S/v);w++){let _=S/v,A=w/M,P=n.cell(l+_*(f-l)+A*(p-l),u+_*(d-u)+A*(b-u));if(P<0)continue;let E=h+_*(c-h)+A*(m-h);i[P]|=O3(E,E),a=!0}};for(let[l,h]of e)for(let u=8*l;u<8*h;u+=24){let f=t[u+6];f===0||f===4||o(t[u],t[u+1],t[u+2],t[u+8],t[u+9],t[u+10],t[u+16],t[u+17],t[u+18])}return a?i:void 0}var Ma=24,me=256,uh=160,bo=.05,$0=-5,fh=-7;var Q0=class n{branches;face;behind;rocks;trunks;heights=new Float32Array(me*me);solid;built;plants;dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,i=Ma,r=2.4,s=!1){this.dx=i/me,this.origin=Ma/2/this.dx,this.heights.fill(-r),s&&(this.face=new Float32Array(uh*uh).fill(-1)),this.add(t,e)}copy(){let t=new n(new Float32Array,0,this.dx*me,0);return t.heights.set(this.heights),t.branches=this.branches,t.solid=this.solid,t.built=this.built,t.plants=this.plants,t.trunks=this.trunks,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let i=0;i<e*8;i+=24){let r=t[i+6];r!==0&&r!==4||this.triangle(t,i,i+8,i+16)}}addIndexed(t,e,i,r,s){this.ridges=void 0,this.bed=void 0;for(let a=r;a<r+s;a+=3)this.triangle(t,(e[a]-i)*3,(e[a+1]-i)*3,(e[a+2]-i)*3)}triangle(t,e,i,r){let s=t[e],a=t[e+1],o=t[e+2],l=t[i],h=t[i+1],u=t[i+2],f=t[r],c=t[r+1],d=t[r+2];this.face&&Math.min(s,l,f)<3&&Math.max(s,l,f)>$0&&Math.min(o,u,d)<1&&Math.max(o,u,d)>-3.2&&Math.max(a,h,c)<4&&Math.max(a,h,c)>0&&this.raster(this.face,uh,(s-$0)/bo,a,(o-a-fh)/bo,(l-$0)/bo,h,(u-h-fh)/bo,(f-$0)/bo,c,(d-c-fh)/bo),this.raster(this.heights,me,s/this.dx+me/2,a,o/this.dx+this.origin,l/this.dx+me/2,h,u/this.dx+this.origin,f/this.dx+me/2,c,d/this.dx+this.origin)}raster(t,e,i,r,s,a,o,l,h,u,f){let c=Math.max(0,Math.ceil(Math.min(i,a,h))),d=Math.min(e-1,Math.max(i,a,h));if(c>d)return;let p=Math.max(0,Math.ceil(Math.min(s,l,f))),m=Math.min(e-1,Math.max(s,l,f));if(p>m)return;let b=(a-i)*(f-s)-(l-s)*(h-i);if(!(Math.abs(b)<1e-8))for(let x=p;x<=m;x++)for(let g=c;g<=d;g++){let y=((g-i)*(f-s)-(x-s)*(h-i))/b,v=((a-i)*(x-s)-(l-s)*(g-i))/b;if(y<0||v<0||y+v>1)continue;let M=x*e+g;t[M]=Math.max(t[M],r+y*(o-r)+v*(u-r))}}cell(t,e){let i=Math.round(t/this.dx)+me/2,r=Math.round(e/this.dx+this.origin);return i<0||r<0||i>=me||r>=me?-1:i+r*me}at(t,e){let i=this.cell(t,e);return i<0?-2.4:this.heights[i]}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let r=this.heights;for(let s=0;s<r.length;s++){let a=s%me<me-1?s+1:s,o=s<r.length-me?me:0;e[s]=Math.min(0,Math.max(r[s]??0,r[a]??0,r[s+o]??0,r[a+o]??0))}}let i=this.dx*(t?1.8:2.4);for(let r=0;r<me;r++){let s=me*r;for(let a=s+1;a<s+me;a++)e[a]=Math.max(e[a],e[a-1]-i);for(let a=s+me-2;a>=s;a--)e[a]=Math.max(e[a],e[a+1]-i)}for(let r=me;r<e.length;r++)e[r]=Math.max(e[r],e[r-me]-i);for(let r=e.length-me-1;r>=0;r--)e[r]=Math.max(e[r],e[r+me]-i);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,i,r){let s=e/this.dx+me/2-r,a=i/this.dx+this.origin-r,o=Math.max(0,Math.min(me-1,s)),l=Math.max(0,Math.min(me-1,a)),h=Math.min(me-2,Math.floor(o)),u=Math.min(me-2,Math.floor(l)),f=o-h,c=l-u,d=h+u*me,p=t[d]*(1-f)+t[d+1]*f,m=t[d+me]*(1-f)+t[d+me+1]*f;return p*(1-c)+m*c-(Math.abs(s-o)+Math.abs(a-l))*2.4*this.dx}normal(t,e){return new Z(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var z3=.1,V3=2.4,H3=.5;function dd(n,t,e){let{heights:i,spacing:r}=n,s=new Uint8Array(i.length),a=new Int16Array(i.length),o=r*Math.sqrt(i.length),l=!1,h=(u,f)=>{let c=u<0?0:f-i[u];c>z3&&c<V3&&(s[u]=1,l=!0)};for(let u=0;u<8*e;u+=24){let f=t[u+6];if(f===0||f===4)continue;let c=t[u],d=t[u+1],p=t[u+2],m=t[u+8]-c,b=t[u+9]-d,x=t[u+10]-p,g=t[u+16]-c,y=t[u+17]-d,v=t[u+18]-p,M=Math.max(-Ma/2,p+Math.min(0,x,v)),S=Math.min(o-Ma/2,p+Math.max(0,x,v));if(M>S)continue;let w=x*g-m*v,_=Math.max(Math.abs(m),Math.abs(b),Math.abs(x)),A=Math.max(Math.abs(g),Math.abs(y),Math.abs(v));if(f>1&&Math.abs(w)<r*Math.max(_,A)){let R=Math.ceil(_/(.6*r)),C=Math.ceil(A/(.6*r));for(let I=0;I<=R;I++)for(let L=0;L<=C*(1-I/R);L++){let k=I/R,D=L/C;h(n.cell(c+k*m+D*g,p+k*x+D*v),d+k*b+D*y)}}if(Math.abs(w)<1e-9)continue;let P=Math.sign(t[u+4]+t[u+12]+t[u+20]),E=n.samplePosition(Math.max(-o/2,c+Math.min(0,m,g)),M),T=Math.min(o/2,c+Math.max(0,m,g));for(let R=E.z;R<=S;R+=r)for(let C=E.x;C<=T;C+=r){let I=C+.0137*r-c,L=R+.0071*r-p,k=(L*g-I*v)/w,D=(I*x-L*m)/w;if(k<0||D<0||k+D>1)continue;let F=n.cell(C,R),B=d+k*b+D*y;h(F,B),F>=0&&B>i[F]+H3&&(a[F]+=P)}}if(l){for(let[u,f]of a.entries())f>0&&(s[u]=1);return s}}var yo=384,pd=6,xo=.025,AP=20*yo,TP=10*yo,PP=12*yo;function md(n,t){let e=Math.floor(t/yo),i=new Float32Array(e*pd);for(let r=0;r<e;r++){let s=r*yo*8,a=1/0,o=1/0,l=1/0,h=-1/0,u=-1/0,f=-1/0;for(let d=s;d<s+yo*8;d+=8){if(n[d+6]!==0&&!qf(n[d+6])||n[d+7]<0){a=1/0;break}let p=n[d],m=n[d+1],b=n[d+2];a=Math.min(a,p),o=Math.min(o,m),l=Math.min(l,b),h=Math.max(h,p),u=Math.max(u,m),f=Math.max(f,b)}if(a>h)continue;let c=r*pd;i[c]=a-xo,i[c+1]=o-xo,i[c+2]=l-xo,i[c+3]=h+xo,i[c+4]=u+xo,i[c+5]=f+xo}return i}var G3=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function gd(n,t){let r=(l,h,u,f,c,d,p=1)=>{let m=Math.min(.12,u*.32),b=Math.min(m*.32,(d-c)*.2);function x(M,S,w=1){let _=(u-S)*w,A=(f-S)*w,P=m*w;return[[l-_+P,M,h+A],[l+_-P,M,h+A],[l+_,M,h+A-P],[l+_,M,h-A+P],[l+_-P,M,h-A],[l-_+P,M,h-A],[l-_,M,h-A+P],[l-_,M,h+A-P]]}let g=x(c,0),y=x(d-b,0,p),v=x(d,b,p);for(let[M,S]of G3)t(g[M],g[S],y[S],4,.67),t(g[M],y[S],y[M],4,.67),t(y[M],y[S],v[S],4,.88),t(y[M],v[S],v[M],4,.88),t([l,d,h],v[M],v[S],4,.92),t([l,c,h],g[S],g[M],4,.56)};if(r(-.52,3.14,1.34,.94,-n.depth-.2,.28),r(-.52,3.14,1.21,.81,.28,.41),r(-.52,3.14,1.03,.6,.41,1.33),r(-.52,3.14,1.11,.66,1.33,1.4),r(-.52,3.14,1.22,.74,1.4,1.56),n.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;r(h,2.56,.13,.14,.26,1.96),r(h,2.56,.16,.17,1.96,2.05)}return}function s(l,h,u,f,c){let d=(m,b,x)=>[-.52+Math.cos(b)*m,l+Math.sin(b)*m,x];function p(m,b,x,g,y){t(m,b,x,4,y),t(m,x,g,4,y)}for(let m=0;m<c;m++){let b=m*f/c,x=(m+1)*f/c,g=2.744,y=2.394,v=_=>d(u,_,g-.033),M=_=>d(h,_,g-.033),S=_=>d(h+.035,_,g),w=_=>d(u-.04,_,g);p(S(b),w(b),w(x),S(x),m%2?.75:.87),p(M(b),S(b),S(x),M(x),.89),p(w(b),v(b),v(x),w(x),.97),p(d(u,b,y),d(u,x,y),v(x),v(b),.83),p(d(h,x,y),d(h,b,y),M(b),M(x),.52),p(d(u,b,y),d(h,b,y),d(h,x,y),d(u,x,y),.63)}}let a=n.altarForm==="Twin spires",o=n.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;r(h,2.56,.245,.242,.255,.53),r(h,2.56,.21,.201,.53,.65),r(h,2.56,.17,.184,.65,1.66),r(h,2.56,.227,.218,1.66,1.79);let u=-.52+l*.766;r(u,3.717,.081,.106,.405,1.33),r(u,3.726,.116,.122,.41,.498),r(u,3.726,.116,.122,1.238,1.33),!o&&(a?(r(h,2.56,.17,.171,1.79,2.495,.72),r(h,2.56,.141,.144,2.495,2.59),r(h,2.56,.129,.131,2.59,2.982,.054),r(-.52+l*.68,2.59,.17,.16,1.56,1.889),r(-.52+l*.68,2.59,.181,.171,1.889,1.965),r(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(r(h,2.56,.154,.15,1.79,2.536),r(h,2.56,.239,.212,2.536,2.65)))}o?(s(1.79,.93,1.251,Math.PI,21),r(-.52,2.56,.135,.23,2.717,3.112,1.25)):a||(s(2.102,.362,.553,2*Math.PI,28),r(-.52,2.56,1.358,.229,2.65,2.783),r(-.52,2.56,1.201,.218,2.783,2.885),r(-.52,2.56,.51,.205,2.885,2.997,.64))}var dh=-1,bd=-2,Ss=10,tc=12,va=12,ph=1.35,xd=2.2,Sa=class{constructor(t,e,i){this.vertices=t;this.side=e;this.scale=i;this.width=2*Ss*i,this.near=e?-ph:xd,this.depth=new Float32Array(this.width*tc*i).fill(-va),this.faces=new Int32Array(this.depth.length).fill(dh)}vertices;side;scale;width;depth;near;faces;add(t,e){let i=this.vertices,r=this.side?2:0,s=(i[t+r]+Ss)*this.scale,a=(i[t+r+8]+Ss)*this.scale,o=(i[t+r+16]+Ss)*this.scale,l=Math.max(0,Math.ceil(Math.min(s,a,o))),h=Math.min(this.width-1,Math.max(s,a,o));if(l>h)return;let u=i[t+1]*this.scale,f=i[t+9]*this.scale,c=i[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(u,f,c))),p=Math.min(tc*this.scale-1,Math.max(u,f,c));if(d>p)return;let m=this.side?-this.side:1,b=i[t+2-r]*m,x=i[t+10-r]*m,g=i[t+18-r]*m,y=(a-s)*(c-u)-(o-s)*(f-u);if(!(Math.abs(y)<1e-7))for(let v=d;v<=p;v++)for(let M=l;M<=h;M++){let S=((M-s)*(c-u)-(o-s)*(v-u))/y,w=((a-s)*(v-u)-(M-s)*(f-u))/y;if(S<0||w<0||S+w>1)continue;let _=b+S*(x-b)+w*(g-b),A=v*this.width+M;_>this.near||_<=this.depth[A]||(this.depth[A]=_,this.faces[A]=e?bd:t)}}point(t,e){let i=t%this.width/this.scale-Ss,r=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],r,i):e.set(i,r,this.depth[t])}sample(t,e){let i=Math.floor((t+Ss)*this.scale),r=Math.floor(e*this.scale);if(i<0||r<1||i+1>=this.width||r+1>=tc*this.scale)return;let s=this.vertices,a=this.side?2:0,o=-va,l=dh;for(let d=0;d<4;d++){let p=this.faces[(r+(d>>1))*this.width+i+(d&1)];if(p===bd)return;if(p===dh||p===l)continue;let m=s[p+a],b=s[p+1],x=s[p+a+8]-m,g=s[p+9]-b,y=s[p+a+16]-m,v=s[p+17]-b,M=x*v-y*g,S=((t-m)*v-y*(e-b))/M,w=(x*(e-b)-(t-m)*g)/M;if(S<-1e-6||w<-1e-6||S+w>1.000001)continue;let _=s[p+2-a],A=_+S*(s[p+10-a]-_)+w*(s[p+18-a]-_),P=this.side?-this.side*A:A;P>o&&P<=this.near&&(o=P,l=p)}if(l<0)return;let h=this.side?new Z(-this.side*o,e,t):new Z(t,e,o),u=new Z().fromArray(s,l),f=new Z().fromArray(s,l+8).sub(u).cross(new Z().fromArray(s,l+16).sub(u)).normalize(),c=this.side?-this.side*f.x:f.z;if(!(Math.abs(c)<.26))return c<0&&f.negate(),{p:h,n:f,face:l,lift:0,prop:s[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}step(t,e,i){let r=this.horizontal(t.p),s=i*this.horizontal(e),a=i*e.y,o=this.sample(r+s,t.p.y+a);if(!o||o.prop!==t.prop||o.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(o.p);if(l<.45*i**2||l>2.25*i**2)return;let h=this.sample(r+.5*s,t.p.y+.5*a);if(!h||h.prop!==t.prop)return;let u=h.p.sub(t.p.clone().lerp(o.p,.5));if(!(u.lengthSq()>.026**2))return o.lift=1.1*Math.max(0,u.dot(h.n)),o}};function W3(n,t,e,i,r){let s=e?-1:1,a=.118+.053*r(),o=(i?10:16)*a,l=.7*(r()-.5),h=.26+.23*r(),u=[];for(let x=0;x<(i?30:64);x++){let g=x===0?2*a:r()*o,y=l*g+(.24+h*g)*(r()*2-1),v=n.sample(n.horizontal(t.p)+y,t.p.y+s*g);if(!v||v.prop!==t.prop)continue;let{p:M}=v,S=.35+1.4*Y0(M.x,M.y,M.z);u.push({p:M,weight:S,nearest:-1,d2:(a*5.6)**2})}let f=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],c=[],d=new Z,p=i?16:32,m=0;for(let x=0;x<(i?11:19)&&f.length<p;x++){let g=f.length;for(let y of u){if(!y.d2)continue;for(let M=m;M<g;M++){let S=y.p.distanceToSquared(f[M].p);S<y.d2&&(y.nearest=M,y.d2=S)}if(y.d2<=(1.29*a)**2){y.d2=0;continue}let v=y.nearest;v<0||f[v].children.length===2||(c[v]??=new Z,c[v].addScaledVector(d.subVectors(y.p,f[v].p),y.weight/Math.sqrt(y.d2)))}for(let y=0;y<g&&f.length<p;y++){let v=c[y];if(!v||v.lengthSq()<1e-10)continue;let M=f[y],S=M.children.length>0;v.normalize(),!S&&M.parent>=0&&v.addScaledVector(d.subVectors(M.p,f[M.parent].p).normalize(),.44),v.y+=e?-.29:.16,v.projectOnPlane(M.n).normalize();let w=n.step(M,v,a);if(v.set(0,0,0),!w||f.some(T=>w.p.distanceToSquared(T.p)<(.71*a)**2))continue;let{x:_,y:A,z:P}=w.p,E=S?1+Math.floor(61*r()**(.81+.47*Y0(_,A,P))):0;M.lift=Math.max(M.lift,w.lift),M.children.push(f.length),f.push({...w,parent:y,depth:M.depth+1,children:[],gate:E,mass:1})}if(f.length===g)break;m=g}if(f.length<(i?4:6))return;let b=new Uint8Array(f.length);for(let x=f.length-1;x>0;x--){let g=f[x];f[g.parent].mass+=g.mass,b[g.parent]=Math.max(b[g.parent],1+b[x])}for(let x=1;x<f.length;x++){let g=f[x],y=f[g.parent];if(g.gate=Math.max(Math.min(g.gate,62-b[x]),y.gate?y.gate+1:0),!e||i||g.mass<3||x%2&&g.depth>2&&g.children.length===1)continue;let v=d.subVectors(g.p,y.p).normalize(),M=new Z().crossVectors(g.n,v).multiplyScalar(x&2?1:-1);M.addScaledVector(v,.84+.57*Math.cos(x*13.41)).normalize();let S=n.step(g,M,Math.min(.2,a*(1.19+.32*Math.sin(x*5.13))));S&&!f.some(w=>w.p.distanceToSquared(S.p)<(.42*a)**2)&&(g.hold=S)}return f}var q3=[10,14,17,21,32,100,101,155,220],X3=(n,t,e)=>{if(t<0||n===po||n===fo)return;if(n===0)return"support";let i=Math.round(t);if(n===5.125)return i>=92&&i<=95||i>=164&&i<=170?void 0:q3.includes(i)?"support":"mask";if(!(n!==4&&Math.floor(n)!==6)&&!(n>=6+17/256&&n<=6+19/256))return n===6.4375||e&&(i===4||i>=6)?"mask":"support"};function Y3(n){if(n.length<=Ql)return n;let t=Ql/2,e=Array.from({length:4},()=>[]),i=r=>e[2*Number(r.prop)+Number(r.root)];for(let r of n.slice(t)){let{p:s,n:a}=r.joints[0],o=.05*(s.z+1)**2+.04*(s.y-3.72)**2+.09*(Math.abs(s.x+.72)-3.6)**2,l=.6+.4*Math.max(0,a.z),h=(.36+.014*r.joints.length)*l/(1+o);i(r).push({plant:r,score:h})}for(let r of e)r.sort((s,a)=>s.score-a.score);return n.map((r,s)=>s<t?r:i(r).pop().plant)}function yd(n,t,e,i=X3){let r=e?9:16,s=new Sa(n,0,r),a=new Sa(n,1,r),o=new Sa(n,-1,r),l=[s,a,o],h=t.region==="Power station";for(let v=0;v<n.length;v+=24){let M=i(n[v+6],n[v+7],h);if(!M)continue;let S=n[v+1],w=n[v+9],_=n[v+17];if(Math.max(S,w,_)<=0||Math.min(S,w,_)>=tc)continue;let A=Math.min(n[v],n[v+8],n[v+16]),P=Math.max(n[v],n[v+8],n[v+16]);if(P<-va||A>va)continue;let E=Math.min(n[v+2],n[v+10],n[v+18]);if(Math.max(n[v+2],n[v+10],n[v+18])<-va||E>Ss)continue;let R=M==="mask";E<=xd&&s.add(v,R),P>=ph&&a.add(v,R),A<=-ph&&o.add(v,R)}let u=[],f=[],c=[],d=[],p=new Z;for(let[v,M]of l.entries())for(let S=0;S<M.faces.length;S+=7){let w=M.faces[S];if(w<0)continue;let _=n[w+6]?f:u,A=S*3+v;_.push(A),M.point(S,p),_===f?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(A):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&c.push(A)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),b=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),x=[],g=e?32:X0,y=[0,0];for(let v=0;v<g*8&&x.length<g;v++){let M=f.length&&(v%2||!u.length),S=M?d:c,w=S.length&&v%5?S:M?f:u;if(!w.length)break;let _=w[Math.floor(b()*w.length)],A=l[_%3];A.point(Math.floor(_/3),p);let P=A.sample(A.horizontal(p),p.y);if(!P||x.some(({joints:I})=>I[0].p.distanceToSquared(P.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&b()<.8||!P.prop&&b()>.24+1.1*Y0(p.x,p.y,p.z))continue;let E=y[+P.prop],T=E%2===1,R=W3(A,P,T,e,b);if(!R)continue;y[+P.prop]=E+1;let C=(.002+.61803398875*Math.floor(E/2))%1;x.push({joints:R,prop:P.prop,root:T,priority:C,phase:b()})}return Y3(x)}function xi(n,t,e){return{p:n.toArray(),code:Math.round(t*63)<<11|Math.round(e*127)<<17}}function vd(n,t,e){let{x:i,y:r,z:s}=n.divideScalar(n.manhattanLength()||1),a=s>=0?i:(1-Math.abs(r))*(i<0?-1:1),o=s>=0?r:(1-Math.abs(i))*(r<0?-1:1);return Math.round((.5+.5*a)*t)+(1+t)*Math.round((.5+.5*o)*e)}function _s(n,t,e,i,r,s){let a=e.clone().projectOnPlane(t).normalize(),o=t.clone().cross(a),l=[];for(let h=0;h<r;h++){let u=2*Math.PI*h/r,f=a.clone().multiplyScalar(Math.cos(u)).addScaledVector(o,Math.sin(u)),c=n.clone().addScaledVector(f,i);if(s!==void 0){let d=1+.13*Math.cos(3*u+s)+.08*Math.sin(5*u-s),p=Math.sin(u)*1.16,m=Math.cos(u)*.76;c.copy(n).addScaledVector(a,m*i*d).addScaledVector(o,p*i*d),f.copy(a).multiplyScalar(m/.76**2).addScaledVector(o,p/1.16**2)}l.push({p:c.toArray(),code:vd(f,63,63)<<11})}return l}function j3(n,t,e,i){let r=n.hold,s=r.p.clone().sub(t).normalize(),a=Math.min(.016,e*.46),o=s.clone().cross(n.n).normalize(),l=Math.sin(6.2*t.y+4.3*t.z),h=t.clone().lerp(r.p,.37).addScaledVector(n.n,a*.63+r.lift).addScaledVector(o,a*1.55*l),u=t.clone().lerp(r.p,.71).addScaledVector(n.n,a*.32+r.lift).addScaledVector(o,a*(l-.78)),f=t.toArray(),c=(m,b,x)=>i(m,b,x,f),d=_s(h,s,n.n,a*.69,4),p=_s(u,s,r.n,a*.35,4);_a(_s(t,s,n.n,a,4),d,c),_a(d,p,c),_a(p,_s(r.p,s,r.n,a*.07,4),c)}function _a(n,t,e,i=n){for(let r=0;r<n.length;r++){let s=(r+1)%n.length,a=n[r],o=n[s],l=i[r].p,h=i[s].p;e(a,o,t[r],l,h,l),e(t[r],o,t[s],l,h,h)}}function Z3(n,t,e,i,r,s,a){let o=e.clone().sub(i).projectOnPlane(r);if(o.lengthSq()<.14)return;o.multiplyScalar(.125*n.distanceTo(t)).clampLength(0,.01);let l=n.clone().lerp(t,.5).add(o),h=t.clone().sub(n).normalize(),u=_s(l,h,r,s,8,a);for(let f of u)f.code|=1<<23;return u}var J3=[[1,.06],[2,.6],[3,.95],[4,1],[5,.86],[6,.65],[7,.31]],K3=[[3,.93],[5,.8]],Wr=new Z(0,1,0);function Md(n,t,e,i,r,s){let a=t.n,o=Wr.clone().cross(a).normalize().multiplyScalar(e).addScaledVector(a,.42+.92*i()).addScaledVector(Wr,1.52*i()-.61);o.addScaledVector(a,Math.max(0,.39-o.dot(a))).normalize();let l=(.145+.115*i())*(t.children.length?1:.81),h=o.clone().cross(a).normalize().applyAxisAngle(o,i()*1.15-.575),u=l*(.23+.19*i()),f=.1+i()*.22,c=e*(.69-3.89*f),d=n.toArray(),p=new Z,m=new Z;function b(S){let w=S/8;return p.copy(o).addScaledVector(Wr,.28-1.02*w).addScaledVector(a,Math.PI*f*Math.cos(w*Math.PI)),m.copy(h).applyAxisAngle(o,c*(w-.49)),w}function x(S,w,_){let A=m.clone().addScaledVector(a,-.43*_).cross(p);return{p:S.toArray(),code:w*3+1+_<<11|vd(A,15,15)<<16}}b(0);let g=x(n,0,0),y=g,v=g;for(let[S,w]of r?K3:J3){let _=b(S),A=.15*Math.sin(11.31*f+3.34*_),P=.12*Math.sin(49*l+19*_),E=w*(1+P+(_-.5)*(f-.21)*3.4),T=n.clone().addScaledVector(o,_*l).addScaledVector(Wr,l*_*(.28-.51*_)).addScaledVector(m,u*A*E).addScaledVector(a,l*f*Math.sin(_*Math.PI)),R=x(T,S,0),C=T.addScaledVector(a,-.23*u*E),I=x(C.clone().addScaledVector(m,-(1+A)*u*E),S,-1),L=x(C.addScaledVector(m,(1-A)*u*E),S,1);g!==y&&(s(g,y,I,d),s(y,v,L,d)),s(y,R,I,d),s(y,L,R,d),g=I,v=L,y=R}b(8);let M=x(n.clone().addScaledVector(o,l).addScaledVector(Wr,-.23*l),8,0);s(g,y,M,d),s(y,v,M,d)}function $3(n,t,e,i){let r=n.toArray(),s=.042+e()*.038,a=t.clone().addScaledVector(Wr,e()-.3).applyAxisAngle(Wr,Math.sin(s*315)*.34).normalize(),o=Wr.clone().cross(a).normalize(),l=a.clone().cross(o),h=n.clone().addScaledVector(a,s*1.61),u=xi(h,.17,.5),f=e()*Math.PI,c=xi(h.clone().addScaledVector(a,s*.27),.24,.5),d=p=>xi(h.clone().addScaledVector(a,s*.13).addScaledVector(o,s*.226*Math.cos(p)).addScaledVector(l,s*.226*Math.sin(p)),.31,.2);i(xi(n.clone().addScaledVector(o,-.006),0,0),xi(n.clone().addScaledVector(o,.006),0,1),u,r);for(let p=0;p<5;p++){let m=f+p*Math.PI*.4,b=o.clone().multiplyScalar(Math.cos(m)).addScaledVector(l,Math.sin(m)),x=s*(1+.11*Math.sin(2*m)),g=s*(.39+.18*Math.sin(m)),y=b.clone().cross(a).multiplyScalar(s*.415),v=h.clone().addScaledVector(b,x*.55).addScaledVector(a,g),M=xi(v.clone().sub(y),.6,0),S=xi(v.clone().add(y),.6,1),w=xi(v.addScaledVector(a,-.17*s),.5,.5),_=h.clone().addScaledVector(b,x*.85).addScaledVector(a,g*1.12);i(u,M,w,r),i(u,w,S,r);let A=xi(_.clone().addScaledVector(y,-.74),.91,.11),P=xi(_.clone().addScaledVector(y,.78),.91,.89),E=xi(_.addScaledVector(b,x*.16).addScaledVector(a,-s*.14),1,.5);i(M,A,w,r),i(w,A,E,r),i(w,E,P,r),i(w,P,S,r);let T=d(m-Math.PI*.2),R=d(m+Math.PI*.2);i(u,T,R,r),i(c,T,R,r);let C=h.clone().addScaledVector(b,s*.135).addScaledVector(a,s*.34);i(T,c,xi(C,.23,1),r)}}function Sd(n,t,e){let i=0;return n.map(({joints:r,prop:s,root:a,priority:o,phase:l},h)=>{let u=Math.floor(l*4294967296),f=()=>(u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296),c=t?3:a?8:4,d=r.map((M,S)=>(a?.0114:.0042)*Math.sqrt(M.mass)*(.8+.36*l)*(S?M.children.length?1:.21:.34)),p=r.map((M,S)=>{let w=a?8e-4+.46*d[S]:.002+.66*d[S];return M.p.clone().addScaledVector(M.n,S?w+M.lift:-1.13*d[S])}),m=r.map((M,S)=>{let w=M.children[0]??S,_=M.parent<0?S:M.parent;return p[w].clone().sub(p[_]).normalize()}),b=r.map((M,S)=>{let w=a?6.28*l+.21*M.depth:void 0;return _s(p[S],m[S],M.n,d[S],c,w)}),x=[],g=0;for(let M=1;M<r.length;M++){let S=r[M];g=Math.max(g,S.depth);let w=S.parent,_=r[w].children[1]===M,A=S.depth-1|S.gate<<5;_&&x.push(A|S.mass<<11);let P=(k,D=A)=>(F,B,N,U,z=U,J=U)=>{e(F.p,B.p,N.p,k+h/X0,[F.code|D,B.code|D,N.code|D],U,z,J),i+=3},E=p[M],T=p[w],R=_?_s(T,E.clone().sub(T).normalize(),r[w].n,Math.min(d[w],d[M]*1.13),c):b[w],C=P(a?23:20),I=a&&!t&&!_&&w?Z3(T,E,m[w],m[M],S.n,.5*(d[w]+d[M]),6.28*l+.21*(S.depth-.5)):void 0;if(I&&_a(R,I,C),_a(I??R,b[M],C,R),S.hold&&j3(S,E,d[M],P(23,A+1+(S.gate?32:0))),a)continue;let L=M%2?1:-1;Md(E,S,L,f,t,P(21)),!t&&(S.children.length===0||f()<.42)&&Md(E,S,-L,f,!1,P(21)),!S.children.length&&!t&&$3(E,S.n,f,P(22))}let{p:y,n:v}=r[0];return{x:y.x,y:y.y,z:y.z,nx:v.x,ny:v.y,nz:v.z,prop:s,root:a,priority:o,phase:l,depth:g,forks:Uint16Array.from(x),end:i}})}var Q3=[],tx=[],mh=1/Math.hypot(.45,.85);function ex(n,t){let e=t?tx:Q3;return e[n]??=Array.from({length:n},(i,r)=>{let s=r+1===n,a=(r+1)/n,o=Math.round(24*a)<<18,l=t?1-.94*Math.max(0,(a-.35)/.65)**1.6:s?0:Math.sin(Math.PI*a)**.74*(n>4&&r%2?.78:1),h=s?0:Math.min(1,.092*(1-a)+1.07*Math.sin(Math.PI*a));return{breadth:l,envelope:h,left:o,right:o+((s&&!t?1:2)<<16)}}),e[n]}function _d(n,t){let e=[0,0,0];function i(s,a,o,l,h,u,f,c=.2,d=3,p=!1){let m=Math.cos(a),b=Math.sin(a),x=u<10,g=u>=10&&u<11&&d===3,y=p?m*.38-b*.23:m*.56-b*.29,v=(R,C)=>{let I=o*R*(x?.39+.61*R:1),L=C*h+(p?.033*o*(m-b)*R*R:0);return[s[0]+I*m-b*L,s[1]+l*R+c*R*(1-R)+L*y*R,s[2]+I*b+m*L]},M=[m*.45*mh,.85*mh,b*.45*mh],S=p?((Math.round(a*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/o))):Math.round(f*32768),w=p?.092:g?.84:x?.8:.12,_=ex(d,x),A=v(0,-w),P=v(0,w),E=p?S+(Math.round(h*w*500)<<5):S,T=E+(2<<16);for(let R=0;R<d;R++){let C=(R+1)/d,{breadth:I,envelope:L,left:k,right:D}=_[R],F=p?L:I,B=v(C,F);if(x){let z=v(R/d,0),J=v(C,0),$=1/Math.hypot(J[0]-z[0],J[1]-z[1],J[2]-z[2]);for(let nt of[0,1,2])M[nt]=(J[nt]-z[nt])*$}e[0]=E,e[1]=T;let N=p?S+(Math.round(h*F*500)<<5):S;if(e[2]=N+D,n(A,P,B,u,e,M),!F)break;let U=v(C,-F);e[1]=N+D,e[2]=N+k,n(A,B,U,u,e,M),A=U,P=B,E=N+k,T=N+D}}function r(s,a,o,l,h,u){let f=t?3:4,c=(3<<16)+Math.round(.87*32768),d=(24<<18)+c,p=[c,d,c],m=[d,d,c],b=g=>{let y=o*(1-.68*g);return Array.from({length:f},(v,M)=>{let S=2*Math.PI*M/f;return[s[0]+y*Math.cos(S),s[1]+a*g,s[2]+y*Math.sin(S)]})},x=b(0);for(let g=u>0?0:1;g<=h;g++){let y=b(u+g/h*(1-u));for(let v=0;v<f;v++){let M=(v+1)%f;n(x[v],y[v],x[M],l,p,s),n(y[v],y[M],x[M],l,m,s)}x=y}}return{blade:i,stem:r}}var{sin:Mo,cos:wa,min:gh,max:nx,round:br,PI:qr}=Math,wd=.14;function Ad(n,t,e,i,r,s){let a=(T,R=0,C=0)=>{let I=Mo(T*127.1+R*311.7+C*74.7+r*53.3)*43758.5453;return I-Math.floor(I)},o=(T,R,C)=>T|(br(R*(32/qr))&63)<<2|br((C/qr+.5)*31)<<8,l=(T,R,C,I)=>[T[0]+I*wa(R)*wa(C),T[1]+I*Mo(C),T[2]+I*Mo(R)*wa(C)],h=(T,R,C)=>[T[0]-C*Mo(R),T[1],T[2]+C*wa(R)];function u(T,R,C,I,L,k){let D=o(2,C,I),F=$=>D|br($*2e3)<<14,B=8192,[N,U,z,J]=[h(T,C,-L),h(T,C,L),h(R,C,-k),h(R,C,k)];n(N,U,z,11.01,[F(L),F(L)|B,F(k)],t),n(U,J,z,11.01,[F(L)|B,F(k)|B,F(k)],t)}function f(T,R,C,I,L,k){let D=o(3,R,C)|br(L*500)<<15|br(k*31)<<19,F=l(T,R,C+.12,I*.34),B=l(T,R,C,I),N=h(F,R,-L),U=h(F,R,L);n(T,N,B,11.01,[D,D|8192,D|24576],t),n(T,B,U,11.01,[D,D|24576,D|16384],t)}function c(T,R,C,I,L,k){for(let D=0;D<L;D++){let F=(D-(L-1)/2)*.7+.5*(a(I,D,1)-.5),B=.32*(.72+.5*a(I,D,2)),N=nx(-1.5,C-.25-.7*a(I,D,3));f(T,R+F,N,B,B*.076,.6*k+.4*a(I,D,4))}}let d=br(e/.3),p=Array.from({length:d},(T,R)=>.35+Mo(qr*((R+.5)/d)**.8)),m=e/p.reduce((T,R)=>T+R),b=2*qr*a(1),x=.07*a(2),g=.7+.5*a(3),y=gh(wd,i*(.0072*e+.01)),v=[];for(let T=0,R=t,C=0;T<=d;T++){let I=qr/2-x-g*C**3;v.push({p:R,t:C,r:y*(1-C**1.8*.95),pitch:I});let L=(p[T]??0)*m;R=l(R,b,I,L),C+=L/e}let M=s?4:6,S=br(15*a(4))<<14,w=T=>Array.from({length:M+1},(R,C)=>{let I=2*qr*C/M,{p:L,r:k}=v[T],D=1|(br(64*C/M)&63)<<2|T<<8|S|(s?0:br(k*(63/wd))<<18);return[[L[0]+k*wa(I),L[1],L[2]+k*Mo(I)],D]}),_=v.findIndex(({r:T})=>T<.014),A=s?2:1;for(let T=0;T<_;T+=A){let R=w(T),C=w(gh(_,T+A));for(let I=0;I<M;I++){let[L,k,D,F]=[R[I],C[I],C[I+1],R[I+1]];n(L[0],k[0],F[0],11.01,[L[1],k[1],F[1]],t),n(k[0],D[0],F[0],11.01,[k[1],D[1],F[1]],t)}}for(let T=_;T<d;T++){let R=v[T],C=v[T+1];u(R.p,C.p,b,R.pitch,R.r,C.r)}let P=2*qr*a(5),E=.24+.18*a(6);for(let T=1;T<=d;T++){let{p:R,t:C}=v[T];if(C<E)continue;let I=gh(1,(C-E)/(1-E));for(let L=0;L<(s||T%3===0?1:2);L++){let k=2*T+L+10,D=(.3+.95*(1-I)**.8)*(L?.62:1)*(.75+.5*a(k,1)),F=P+qr*(T%2)+(L?.45:-.45)+.8*(a(k,2)-.5),B=R,N=L?2:3;for(let U=0;U<N;U++){let z=.62-.45*U,J=l(B,F,z,D/N);u(B,J,F,z,.004-.001*U,.003-.001*U);let $=(U+T)%2?1:-1;c(J,F+.7*$,z,4*k+U,s?3:2,U/3),B=J,F+=.3*(a(k,U,7)-.5)}c(B,F,-.4,4*k+3,3,1)}}}var ix={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var Aa=Math.PI*2,bh=2.399963,Td=n=>Array.from({length:n},(t,e)=>{let i=Aa*e/n;return{theta:i,c:Math.cos(i),s:Math.sin(i)}}),rx={3:Td(3),6:Td(6)},Qe=(n,t,e,i)=>[n[0]+Math.cos(t)*e,n[1]+i,n[2]+Math.sin(t)*e];function Pd(n,t,e,i,r,s,a,o){let l=[0,0,0],h=(M,S)=>1<<23|S<<21|64+Math.round((M[0]-n[0])*288)<<14|35+Math.round((M[1]-n[1])*240)<<7|64+Math.round((M[2]-n[2])*288);function u(M,S,w,_=0,A=_,P=A){l[0]=h(M,_),l[1]=h(S,A),l[2]=h(w,P),o(M,S,w,t,l)}let f=e*(.995+.063*Math.cos(3*r)),c=M=>Qe(n,r+.49*Math.sin(M*8.1+r),i*M*M*.31,M*f),d=a?s?6:4:s?12:6,p=a?5:s?15:8,m=[],b=[];for(let M=0;M<=p;M++){let S=M/p,w=c(S),_=i*Math.sin(Math.PI*S)**.51*(.91-.36*S+.055*Math.sin(18*S+r)+.033*Math.sin(32*S-r)),A=[],P=[];for(let E=0;E<d;E++){let T=r+Aa*(E+.36*M+.136*Math.sin(M*4.72+E*1.92))/d,R=.093*Math.cos(1.98*T+8*S)+.062*Math.sin(T*3.34+M*1.13),C=(M+2*E)%3===0,I=(.24*Math.sin(7.1*T+M)+(C?.15:-.04))*f/p,L=M===0||M===p?w:Qe(w,T,_*((C?1.07:.9)+R),I);A.push(L),P.push(M===p?1:+(M>0&&(a&&C||R>.13)))}if(M)for(let E=0;E<d;E++){let T=(E+1)%d;if(!a&&M>1&&M<p&&(M+2*E)%3===0){let R=r+Aa*(E+.36*M+.21*Math.sin(1.97*E+M))/d,C=Qe(A[E],R,i*(.117+.058*Math.cos(5*R)),f*.015);u(m[E],m[T],C,b[E],b[T],1),u(m[T],A[E],C,b[T],P[E],1),u(A[E],m[E],C,P[E],b[E],1);let I=(.012+.097*i)*(1.08-.2*S);y(C,R,I,M%2?-1:1),s&&E<3&&M%2===0&&y(C,R,I*.78,-1)}else M>1&&u(m[E],m[T],A[E],b[E],b[T],P[E]);M<p&&u(m[T],A[T],A[E],b[T],P[T],P[E])}m=A,b=P}function x(M,S,w){let _=(T,R)=>2*Math.round((T-R)*.5)+R,A=_(64+(M[0]-n[0])*288,w),P=_(35+(M[1]-n[1])*240,S>>1),E=_(64+(M[2]-n[2])*288,S&1);return 7<<21|A<<14|P<<7|E}function g(M,S,w){let _=(.143+.031*Math.sin(2.6*S))*(1-w*.48),A=.13+.32*Math.cos(2.45*S)+.73*w,P=.12*Math.sin(S*6.1),E=S+.3*Math.sin(4*S),T=N=>Qe(M,S+(E-S)*N,_*N,_*(A+.48*(1-N))*N),R=T(1),C=T(a?.5:1/3),I=Qe(C,S-1.57,.158*_,-_*P),L=Qe(C,S+1.57,.158*_,_*P),k=x(M,0,0),D=x(I,1,0),F=x(L,1,1),B=x(R,3,0);if(o(M,I,L,t,[k,D,F]),a)o(I,R,L,t,[D,B,F]);else{let N=T(.6666666666666666),U=Qe(N,E-1.57,.131*_,-.34*_*P),z=Qe(N,E+1.57,.131*_,.34*_*P),J=x(U,2,0),$=x(z,2,1);o(I,U,L,t,[D,J,F]),o(L,U,z,t,[F,J,$]),o(U,R,z,t,[J,B,$])}}function y(M,S,w,_){let A=S+_*(.64+.52*Math.sin(2.3*S)),P=w*(.84+.31*Math.sin(S*6.13+_)),E=.6*Math.cos(2.9*S),T=Qe(M,A,P*.56,P*.6),R=Qe(T,A+_*.91,P*.57,P*(.46+E)),C=A+Math.PI/2,I=Qe(M,C,.0023,0),L=Qe(T,C+_*.54,.00141,37e-5);u(M,I,L,2),u(M,L,T,2),u(T,L,R,2)}let v=a?3:s?22:7;for(let M=0;M<v;M++){let S=r+bh*M+.19*Math.sin(7.1*M+r),w=(M+.3)*.912/v;g(c(w),S,w)}}function Ed(n,t,e,i,r,s,a,o){let l=ix[n],h=l.height+(i-1.42)*l.scatter,u=r()*Aa,f=n==="Low screen of green",c=8;function d(g,y,v,M){let S=g[0]===t,w=M===void 0?.74:.36,_=[],A=[];for(let P=0;P<g.length;P++){let E=P/(g.length-1),T=g[Math.max(0,P-1)],R=g[Math.min(P+1,g.length-1)],C=R[0]-T[0],I=R[1]-T[1],L=R[2]-T[2],k=M===void 0?0:I/Math.hypot(C,L),D=S&&P===1,F=y*(S&&P===2?1.08:1-w*E),B=S&&P<2?16:21,N=Math.round(24*E)<<18|3<<16|B,U=[],z=rx[v].map(({theta:J,c:$,s:nt},at)=>{if(M!==void 0){if(P)U.push(A[at]|N);else{let Et=M+Math.atan2($,-nt*k),Qt=16+Math.round(15*nt/Math.sqrt(1+nt*nt*k*k));U.push(N|(Math.round(64*Et/Aa)&63)<<10|Qt<<5)}return Qe(g[P],M+Math.PI/2,F*$,F*nt)}let yt=D?.48:-($*C+nt*L)/Math.max(1e-4,I),bt=16+Math.round(15*yt/Math.sqrt(1+yt*yt));if(U.push(N|Math.round(64*at/v)<<10|bt<<5),D){let Et=Math.cos(3*J+u)+.37*Math.sin(J+u);return Qe(g[P],J,y*(1.86+.62*Et),-.008*Et)}return Qe(g[P],J,F,0)});if(P)for(let J=0;J<v;J++){let $=(J+1)%v;s(_[J],z[J],_[$],e,[A[J],U[J],A[$]]),s(z[J],z[$],_[$],e,[U[J],U[$],A[$]])}_=z,A=U}}function p(g,y,v,M){let S=l.length*(1.21-.32*v)*(M?.91:v>.83?.83:1)*(1+.08*Math.sin(y*2.46)),w=S*(.57+.08*Math.cos(y*4.1)),_=(.16+.16*v+.18*Math.sin(y*3.21))*w,A=Qe(g,y,w,_),P=n==="Sativa"||n==="Tall stand",E=o&&v>=.6?1:o||M?2:P&&v<.67?4:3,T=(f?-.23:-.44)+.48*v+.16*Math.sin(9.5*y),R=.29*Math.sin(2*y),C=.402+1.51*l.width/l.length;d([g,A],.0049,3,y);for(let I=-E;I<=E;I++){let L=Math.abs(I)/E,k=(1-.63*L**1.49)*(1+.034*Math.sin(13*y+I*3.9)),D=S*k,F=I*(C+.051*L+.018*Math.sin(I+y)),B=o||M||L===1?4:I===0?8:6,N=T*Math.cos(F)+R*Math.sin(F)-.11*L,U=l.width*k**.79*(M||v>=.83?.82:1),z=y+F,J=.6+.16*Math.sin(2*z);a(A,z,D,D*N,U,e,1,J*D,B,!0)}}let m=[t];for(let g=0;g<c;g++){let y=g/(c-1),v=l.start+(1-l.start)*y,M=Qe(t,u+y*1.5,v*v*.057,v*h);m.push(M)}let b=[t[0],t[1]+.075,t[2]],x=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];d([t,b,x,...m.slice(1)],.016,o?3:6);for(let g=0;g<c;g++)p(m[g+1],u+bh*g,g/c,!1);p(m[c],u+.94,.76,!0),p(m[c-1],u-1.42,.69,!0),Pd(m[c],e,l.flower,l.radius,u,!0,o,s);for(let g=0;g<l.branches;g++){let y=g/l.branches,v=u+1.26+bh*g,M=m[1+Math.floor(y*5)],S=l.reach*(1+.18*Math.sin(v*2.72))*(f?1:1-.4*y),w=l.crown+(1-l.crown)*y+(r()-.5)*.09,_=t[1]+h*w-M[1],A=[M,Qe(M,v,S*.49,_*.21),Qe(M,v+.07,S*.85,_*.59),Qe(M,v+.12,S,_)];d(A,.008,3),!o&&(g%2===0||l.branches<6)&&p(A[1],v-.57,.44,!0),!o&&l.branches===4&&p(A[2],v+2.13,.64,!0),o||p(A[2],v+.49,.66,!0),p(A[3],v-.28,.86,!0);let P=f?.96:.7+.18*y;Pd(A[3],e,l.flower*P,l.radius*P,v,!1,o,s)}}function Rd(n,t,e){let i=n.waterfallShape==="Multnomah";if(!i&&n.waterfallShape!=="Latourell")return;let r=-.72,{cos:s,sin:a,PI:o}=Math;function l(c,d,p,m,b,x=0){t(c,d,p,x,b),t(c,p,m,x,b)}function h(c,d,p,m,b){let x=e?3:9,g=(y,v)=>{let M=y/x,S=v%6*o/3+.18*s(b),w=m*(1+.07*a(b+y*5)+.05*a(S*2+b));return[c+w*s(S)+.036*a(b+M*5)+.06*(c-r)*M,-.7+M*(p+.7)+.034*a(S+b),d+w*a(S)+.052*a(M*7+b)]};for(let y=0;y<6;y++){for(let v=0;v<x;v++)l(g(v,y),g(v+1,y),g(v+1,y+1),g(v,y+1),.84+.16*s(b+v*.8));t(g(x,y+1),g(x,y),[c+.06*(c-r),p,d],0,1.12)}}for(let c=-18;c<=18;c++){let d=c*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=a(c*52.8),b=6.1+.18*m+p*(1.16+.98*s(c*.93)),x=-3+.23*a(d*3.7);if(h(r+d,i&&p<.1?Math.min(x,-3.34):x,b,.21,c*11.4),!i){let g=.44+.23*m+p*(2.53+1.59*s(d*2.17));h(r+d,-2.58+.13*m,g,.22,c*3.47)}}if(!i)return;for(let c=-10;c<=10;c++){let d=c*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*s(c*2));for(let b=0;b<3;b++)h(r+d,-2.67+b*.48+p*.24,m,.36,c*7+b);p>.45&&h(r+d,-.78,m+.13,.45,c)}function u(c,d,p,m,b,x,g=0){let y=[r+c,p,b],v=[r+d,p+g,b],M=[r+d,m+g,b],S=[r+c,m,b],w=([_,A])=>[_,A,b-x];l(y,v,M,S,1.46,6),l(w(S),w(M),w(v),w(y),1.33,6);for(let[_,A]of[[y,S],[S,M],[M,v],[v,y]])l(_,A,w(A),w(_),1.33,6)}let f=c=>2.24-.26*c*c;for(let c=-20;c<20;c++){let d=c/10;u(d,d+.1,f(d),f(d)+.14,-.46,.38,f(d+.1)-f(d))}u(-2.92,2.92,2.38,2.48,-.44,.42);for(let c of[-.44,-.81]){u(-2.92,2.92,2.67,2.71,c,.05);for(let d=-13;d<=13;d++){let p=d*.216;u(p-.019,p+.019,2.48,2.68,c,.05),d%2===0&&Math.abs(d)<10&&u(p-.036,p+.036,f(p)+.09,2.39,c-.03,.06)}}}var Ea=(n,t,e,i,r,s,a=!1)=>({group:n,glass:t,chrome:e,paper:i,bar:r,ink:s,stripes:a}),Ta=Ea.bind(null,"Early desktops"),Xe=Ea.bind(null,"Windows"),Xr=Ea.bind(null,"Macintosh"),vo=(n,t,e,i,r)=>Ea("Workstations",n,t,e,i,r),li="#000",_e="#fff",ec="#000080",Pa=192/255*100,So=[220,240,0,0,100,100,0,0],Cd=[210,215,0,0,100,100,0,0],Id="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",sx="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",Ld="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",kd={"Amiga Workbench":Ta([210,33,100,0,100,100,0,0],"workbench",33,_e,"#0055aa",!0),"Atari ST":Ta([150,140,0,0,100,100,0,0],"gem",100,_e,li,!0),"GEOS 64":Ta([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",li,!0),"PC/GEOS":Ta([185,187,7,0,100,100,0,0],"motif",78,"#00676b",_e,!0),"Windows 1.0":Xe([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",_e),"Windows 2.0":Xe([227,240,0,0,100,100,0,0],"win2",100,li,_e),"Windows 3.0":Xe(So,"win3",76,"#000080",_e),"Windows 3.1":Xe(So,"win3",Pa,ec,_e),"Windows 3.11":Xe(So,"win3",Pa,ec,_e),"Windows 3.11 Rainy Day":Xe([204,215,24,0,100,100,0,0],"win3",75,"#40566d",_e),"Windows 3.11 Hot Dog":Xe([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":Xe([180,189,31,0,100,100,0,0],"win3",76,"#005b61",_e),"Windows NT 3.51":Xe([182,186,11,0,100,100,0,0],"win3",76,"#004f58",_e),"Windows 95":Xe(So,"classic",Pa,ec,_e),"Windows NT 4.0":Xe(So,"classic",Pa,ec,_e),"Windows 98":Xe(So,"classic",Pa,"linear-gradient(90deg,#000080,#1084d0)",_e),"Windows 2000":Xe([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",_e),"Windows Me":Xe([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",_e),"Windows XP":Xe([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",_e),"Windows XP Olive":Xe([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",_e),"Windows Vista":Xe([194,209,36,42,91,81,16,8],"aero",90,Ld+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":Xe([210,207,45,45,95,84,14,7],"aero",92,Ld+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":Xe([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",li),"Windows 10":Xe([213,207,0,0,25,100,0,0],"fluent",97,_e,li),"Windows 11":Xe([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",_e),"Mac System 1":Xr(Cd,"system",100,_e,li,!0),"Mac System 6":Xr(Cd,"system",100,_e,li,!0),"Mac System 7":Xr([226,226,3,0,100,100,0,0],"system",92,"#ddd",li,!0),"Mac OS 8":Xr([235,240,0,0,100,100,0,0],"platinum",87,Id,li,!0),"Mac OS 9 Platinum":Xr([234,238,0,0,100,100,0,0],"platinum",87,Id,li,!0),"Mac OS X Aqua":Xr([215,213,12,12,95,98,5,10],"aqua",96,sx,"#121516",!0),"Mac OS X Brushed":Xr([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":Xr([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",_e),"DOS ASCII":Ta([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:vo([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",_e),"Solaris OpenWindows":vo([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",li),"Sun NeWS":vo([211,210,0,0,100,100,0,0],"news",96,_e,li),"OSF/Motif":vo([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",_e),NeXTSTEP:vo([210,210,0,0,100,100,0,0],"nextstep",67,li,_e),"SGI IRIX":vo([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":Ea("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",_e)},ox=Object.keys(kd);var Dd=Object.fromEntries(ox.map(n=>[n,kd[n].glass]));var xh=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],GP=Ot({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var Fd=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],XP=Ot({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var KP=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...Fd];var $P=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...xh],QP=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...xh,"Retro","Medieval","Film"],nc=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon","Lake cliff"];var ax=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],tE=["Stick",...ax];var cx={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...Dd},eE=Object.keys(cx);var Nd=27,lx=(n,t)=>n.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function Ud(n){let t=nc.indexOf(n.region),e=mr(n),i=Math.round(n.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(s,a){let o=lx(n,a),l=Math.sin(s)*o,h=Math.cos(s)*o+(n.basin-24)*.5;if(e&&Math.abs(l-xt)<e.width+1.2&&h>e.start-1.2&&h<e.end+1.2)return[l,-n.depth-.02,h];let u=Math.sin(.43*l+.19*h+i)+Math.cos(.52*h-.17*l)+Math.sin(.25*l+Math.cos(.78*h)),f=.24*Math.sin(2.56*l+.92*h)*Math.cos(h*2.45),c=.62*Math.sin(.16*l+Math.cos(.11*h)+i)+.36*Math.cos(.26*h+.2*l-i),d=Math.max(0,a-5)*(n.cityTowers>0?Math.max(0,1-n.cityLift/9):1),p=Math.min(1.2,(a-2.35)*.88)+u*.31+f,m=Math.abs(Math.sin(l*.54+h*.18+.69*u)),b=d*(.54+c*.35+.073*m),x=Math.sin(4.3*b+.49*u)*.14,g=d*(.29+c*.19)+.38*Math.sin(.59*l+.26*h+c),y=d*(.58+.21*c)+.43*u,v=2.6*Math.floor(y/2.6)+.24*(y%2.6),M=t===13?v+m*.22:t===11?g:b+x+(m-.5)*.83,S=a===0?-n.depth-.02:p+M*Math.min(1,d*.33);return[l,S,h]}}var yh=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],Bd=.035;function Od(n,t,e,i,r,s,a,o,l,h,u){let{floor:f,hypot:c,max:d,min:p,sin:m,cos:b}=Math,x=[],g=[],y=(B,N,U)=>{let z=m(B*127.1+N*311.7+U*74.7+o*53.3)*43758.5453;return z-f(z)},v=t-r,M=t+1.02*r*b(a),S=h(e),w=i*S,_=Math.tan(a)*S,A=1/c(1,_),P=_*A,E=.4+.12*y(0,0,1),T=Math.PI*y(0,0,2),R=w*(y(0,0,3)-.5),C=s*(y(0,0,4)-.5),I=.15+.6*y(0,0,5);function L(B,N,U){let z=1.04-.07*(U-v)/(M-v),J=e+N*z,nt=[(n*S+B*z*A+_*(U-t))/h(J),U-B*z*P,J];return x.push(nt),nt}function k(B,N){let U=E*(B+N/2+.52*(y(B,N,6)-.5)),z=E*(N*.866+.52*(y(B,N,7)-.5));return[U*b(T)-z*m(T),U*m(T)+z*b(T)]}let D=new Map,F=Math.ceil(1.6*(w+s)/E);for(let B=-F;B<=F;B++)for(let N=-F;N<=F;N++){let[U,z]=k(B,N),J=d(Math.abs(U)/w,Math.abs(z)/s);if(J>1)continue;let $=M-I*c(U-R,z-C)-.7*y(B,N,8)**2;J>.6&&y(B,N,9)<.3&&($-=M*(.05+.4*y(B,N,10)**2));let nt=y(B,N,11)<.2?1.2:.25;D.set(`${B},${N}`,{u:U,w:z,top:$,tu:nt*(y(B,N,12)-.5),tw:nt*(y(B,N,13)-.5),tone:l*(.86+.28*y(B,N,14))})}for(let[B,N]of D){let[U=0,z=0]=B.split(",").map(Number),{u:J,w:$,top:nt,tone:at}=N,yt=yh.map(([G,Y])=>D.get(`${U+G},${z+Y}`)),bt=yh.map(([G,Y],tt)=>{let[K,it]=yh[(tt+1)%6],V=k(U+G,z+Y),X=k(U+K,z+it);return[(J+V[0]+X[0])/3,($+V[1]+X[1])/3]}),Et=(G,Y)=>{let[tt,K]=bt[Y];return G?G.top+G.tu*(tt-G.u)+G.tw*(K-G.w):v},Qt=yt.map((G,Y)=>[Y,(Y+5)%6].some(tt=>Et(N,tt)>Et(G,tt)-Bd)),ve=(G,Y,tt)=>{let[K,it]=bt[G];return L(K+(J-K)*tt,it+($-it)*tt,Y)},le=u?0:Bd,O=bt.map((G,Y)=>ve(Y,Et(N,Y),Qt[Y]&&Qt[(Y+1)%6]?2.4*le/E:0)),H=L(J,$,nt),j=[],Q=1+1.6*y(U,z,15);for(let G=nt-Q*(.4+y(U,z,16)),Y=17;!u&&G>0;Y++)j.unshift(G),G-=Q*(.6+.8*y(U,z,Y));for(let G=0;G<6;G++){let Y=(G+5)%6,tt=at*(Qt[G]?1.1:.7);if(g.push([H,O[G],O[Y],[at*1.05,tt,tt]]),!Qt[G])continue;let K=yt[G],it=rt=>p(Et(K,rt),Et(N,rt)-le)-.15,V=d(it(G),it(Y)),X=(rt,ut)=>{let st=(ht,dt,mt)=>{let vt=Et(yt[ut],rt)>ht,ct=K&&ht<Et(K,rt)+.1?.6:1;return{p:ve(rt,ht,vt?0:dt),tone:at*(vt?.5:1.08)*ct*mt}};return[st(it(rt),0,1),...j.filter(ht=>ht>V+.08).flatMap(ht=>[st(ht-.07,0,1),st(ht,.07,.45),st(ht+.03,0,1)]),st(Et(N,rt)-le,0,1),...u?[]:[{p:O[rt],tone:at*1.2}]]},q=X(Y,Y),et=X(G,(G+1)%6);for(let rt=1;rt<q.length;rt++){let ut=q[rt-1],st=q[rt],ht=et[rt],dt=et[rt-1];g.push([ut.p,st.p,ht.p,[ut.tone,st.tone,ht.tone]],[ut.p,ht.p,dt.p,[ut.tone,ht.tone,dt.tone]])}}}return{points:x,faces:g}}var{sin:Hn,cos:hi,PI:zd}=Math;function Vd(n,t,e){let i=n.region==="Cavern",r=n.shelter==="Deep cave"||i&&n.shelter==="Landscape",s=r||n.shelter==="Rock shelter";if(!i&&!s)return;function a(c,d,p,m){let b=Array.from({length:c+1},(x,g)=>p(g/c,0));for(let x=1;x<=d;x++){let g=b.map((y,v)=>p(v/c,x/d));for(let y=0;y<c;y++)t(b[y],g[y],b[y+1],6,m),t(b[y+1],g[y],g[y+1],6,m);b=g}}if(i){let c=e?54:104,d=e?42:82,p=(m,b,x)=>{let g=zd*m,y=-4.4+b*14.1+Hn(g*5.4)*.51+hi(g*13+b*8)*.11,v=.42*hi(9*g+.21*y)+.19*Hn(g*24+y*.77)+.09*hi(41*g-1.8*y),M=.43*Hn(y*1.47+4*g)+.18*hi(y*2.62-11*g)+.09*Hn(y*4.3+29*g),S=v+M,w=6.74+.45*Hn(b*7)+S*.61+x*2.5,_=9.25*n.caveHeight+1.24+.49*hi(8*b)+S+.23*Hn(13*b+6*g)+x*2.5;return[-.52+hi(g)*w+.21*Hn(y),-1.55+Hn(g)*_,y]};a(c,d,(m,b)=>p(m,b,0),.77),a(c,d,(m,b)=>p(1-m,b,1),.86),a(c,5,(m,b)=>p(1-m,0,b),.7),a(c,5,(m,b)=>p(m,1,b),.79)}if(!s)return;let{x:o,y:l,z:h}=dn,u=(c,d)=>{let p=2*d-1,m=zd*(c-.5),b=Math.sqrt(Math.max(0,1-p*p)),g=(r?2.36:2.03)*b*(1+.036*hi(18*d)+.033*Hn(34*d)),y=o-2.94+.14*hi(9*d),v=.09*Hn(21*d+4*m)+.065*hi(47*d-9*m)+.034*Hn(67*d+3*m),M=1.59+g+v,S=3.77+.35*(n.caveHeight-1)+.18*hi(7*d)+v,w=Hn(m)*(.65+.08*hi(d*33))-.63*Math.min(0,Hn(m))**2*(1-b),_=1-hi(m);return[y+hi(m)*M,l+S+w+_*(Hn(m)>0?2.65:-1.75),h-.45+p*(r?2.26:1.96)]},f=e?22:44;a(f,e?30:64,(c,d)=>u(1-c,d),.74);for(let c of[0,1]){let d=[o-2.94,l+3.28,h-.45+(2*c-1)*(r?2.26:1.96)];for(let p=0;p<f;p++)t(d,u((p+c)/f,c),u((p+1-c)/f,c),6,.73)}}var Hd=101325,hx=Ot({gasPressure:[Hd,"Air pressure",.01,Hd,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),dE={"Sea level":hx.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var ux=2501e3,fx=333500;var pE=ux/fx;var Gd=49,px=168,mx=4,gx=4*mx,bx=gx+84;var xx=bx+8*Gd*px;var yx=4*Gd,ME=xx+4*yx,Mx=9.81;var vE={slow:1,x:0,z:0,half:1,speed:Math.sqrt(2*6.4*Mx)};var _o=6.4;var IE=Ot({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var Ln=1,ne=2,Ht=3,Mh=4,vh=5,Ra=6,Wd=7,qd=8,yi=9,Sh=10,Ca=11,_h=12,Fi=13,vx=14,Sx=15,_x=16,wx=17,Xd={core:-.5,pane:-.42,wall:.03,ring:.09},jd=W0(!1)[2].top+.22;function Yd(n,t){return{x:ys+n*10.62,post:ys+n*9.17,z:-9.23-t*.91,high:10.75+.08*t,low:jd+1.16}}function wh(n,t){let e=-n.depth-.4,i=_o-(n.riverEnabled?.15:.01),r=ys,[s,a,o]=W0(n.riverEnabled);function l(S,w,_,A,P,E=6){t(S,w,_,E,P),t(S,_,A,E,P)}function h(S,w,_,A,P,E,T,R=A,C=T){let I=[S-w,P,R],L=[S+w,P,R],k=[S+w,P,_],D=[S-w,P,_],F=[S-w,E,A],B=[S+w,E,A],N=[S+w,E,_],U=[S-w,E,_],z=P===e?4:6;l(I,L,B,F,T,z),l(L,k,N,B,T,z),l(k,D,U,N,T,z),l(D,I,F,U,T,z),l(F,B,N,U,C,z),P!==e&&l(I,D,k,L,T)}function u(S,w,_,A,P){for(let E of[.18,.44])h(S,w,_-.02,_+.02,A+E,A+E+.04,Ht);for(let E=0;E<=P;E++)h(S-w+2*w*E/P,.023,_-.025,_+.025,A,A+.48,Ht)}function f(S,w,_,A,P=12,E="y"){function T(R,[C,I]){let L=2*R*Math.PI/P,k=I*Math.cos(L),D=I*Math.sin(L);return E==="y"?[S+k,w+C,_+D]:[S+C,w-k,_+D]}for(let[R,C]of A.entries()){let I=A[R+1];if(!I)break;let L=C[2],k=T(0,C),D=T(0,I);for(let F=1;F<=P;F++){let B=T(F,I),N=T(F,C);C[1]===0?t(k,D,B,6,L):I[1]===0?t(k,D,N,6,L):l(k,D,B,N,L),k=N,D=B}}}function c(S,w,_,A,P,E,T,R=12){let C=(I,L,k)=>[S+E*Math.cos(2*I*Math.PI/R),L,k+E*Math.sin(2*I*Math.PI/R)];for(let I=0;I<R;I++)l(C(I,w,A),C(I,_,P),C(I+1,_,P),C(I+1,w,A),T)}function d(S){let{x:w,post:_}=Yd(S,0),A=jd;h(w,.42,-11.6,-8.67,A,A+.07,ne),h(w,.27,-11.42,-8.85,A+.07,A+.42,Ht),h(w,.31,-11.46,-8.81,A+.42,A+.46,Ht);for(let E=0;E<17;E++){let T=-11.32+E*.149;for(let R of[-1,1])h(w+R*.335,.065,T-.02,T+.02,A+.1,A+.4,Ht)}for(let E of[-1,1])h(w+E*.2,.025,-11.34,-11.26,A+.46,A+.7,Ht);f(w,A+.78,-11.3,[[-.36,0,Ht],[-.36,.13,Ht],[.36,.13,Ht],[.36,0,Ht]],10,"x");let P=[];for(let E=0;E<7;E++)P.push([E*.075,.115,ne],[E*.075+.045,.058,ne]);for(let E=0;E<3;E++){let{z:T,high:R,low:C}=Yd(S,E);h(_,.29,T-.087,T+.087,R-.13,R+.05,Ht),f(w,A+.46,T,[[0,.1,Ht],[.05,.1,Ht],[.05,0,Ht]],8),f(w,A+.52,T,[...P,[.53,.05,ne]],8),f(w,A+1.05,T,[[0,.05,yi],[.09,.05,yi],[.12,.075,yi],[.16,.075,yi],[.16,0,yi]],8);for(let I=0;I<4;I++){let L=.05+I*.032,k=R+(C-R)*L-4*(.33+.09*E)*L*(1-L);f(_+(w-_)*L,k-.012,T,[[0,0,ne],[0,.062,ne],[.024,.062,ne],[.024,0,ne]],7)}}}h(r,4.08,-11,n.riverEnabled?-3.38:-3.26,e,i,ne);for(let S of[-1,1]){let w=r+S*4.17;h(w,.59,-9,-2.86,e,7.62,ne,-1.7),h(w,.7,-8.8,-2.74,7.62,7.86,ne),h(w,.5,-5.2,-2.94,7.86,8.26,ne),h(w,.36,-5,-3.1,8.26,8.62,ne),h(w,.44,-5.1,-3.02,8.62,8.72,Ca);let _=r+S*6.26;h(_,1.67,-12,-3.94,e,6.92,ne,-2.9),h(_,1.75,-9.8,-3.2,6.92,7.16,ne),u(_,1.63,-3.32,7.16,6);for(let A of[-1,0,1])h(_+A*1.5,.19,-4.1,-3.3,e,6.92,ne,-1.7);for(let A of[-1,1]){let P=_+A*.75,E=T=>-3.72+.82*(6.92-T)/(6.92-e);c(P,e,6.9,E(e),E(6.9),.36,wx,16);for(let T=.6;T<6.9;T+=1.05)f(P,T,E(T),[[-.07,.35,Ht],[-.07,.43,Ht],[.07,.43,Ht],[.07,.35,Ht]],16)}for(let[A,P,E,T]of Jl(n.riverEnabled)){let R=r+S*A;h(R,.038,E-.76,E+.034,P+.14*T,P+.19*T,Ht),f(R,P,E,[[-.08*T,0,Wd],[-.06*T,.087*T,Wd],[.04*T,.1*T,ne],[.04*T,.193*T,Ht],[.077*T,.193*T,Ht],[.16*T,.053*T,Ht],[.16*T,0,Ht]])}}let p=G0(n.riverEnabled);for(let S=-1;S<=1;S++){let w=r+S*2.4;h(w,1.18,-4.57,-4.15,p-.52,p,Ra);for(let _ of[-.52,-.063])h(w,1.19,-4.23,-3.87,p+_,p+_+.063,Ht);for(let _=0;_<6;_++){let A=w-1.14+.38*(_+_%2),P=A+(_%2?-.38:.38),E=p-.46,T=p-.06;l([A-.04,E,-3.92],[A+.04,E,-3.92],[P+.04,T,-3.92],[P-.04,T,-3.92],yi);for(let R of[-1,1]){let C=A+R*.04,I=P+R*.04,L=R===-1?-4.15:-3.92,k=R===-1?-3.92:-4.15;l([C,E,L],[C,E,k],[I,T,k],[I,T,L],Ht)}(_%2===0||_===5)&&h(A,.072,-3.96,-3.88,E-.025,E+.051,Ht),_%2===0&&h(P,.072,-3.96,-3.88,T-.051,T+.025,Ht)}h(w,.518,-4.6,-3.9,p+.25,p+.343,Ht);for(let _ of[-.394,.394])h(w+_,.079,-4.396,-4.1,p+.343,p+.703,Ht,-3.999),h(w+_,.088,-4.41,-4.091,p+.703,p+.735,yi);f(w,p+.583,-4.25,[[-.534,0,yi],[-.534,.072,Ht],[-.301,.072,Ht],[-.301,.223,yi],[-.254,.223,Ht],[-.254,.145,Sx],[.254,.145,Ht],[.254,.223,yi],[.301,.223,Ht],[.301,.072,Ht],[.534,.072,yi],[.534,0,yi]],12,"x")}for(let S of[-1,1])h(r+S*1.2,.11,-8.8,-3.89,i,p,ne);h(r,4.59,-9,-3.55,p,p+.25,ne),u(r,3.62,-3.62,p+.25,13);function m(S,w,_,A){let P=(T,R,C)=>[S+A*T+_*C,R,w-_*T+A*C];function E(T,R,C,I,L,k,D){l(P(T-R,L,I),P(T+R,L,I),P(T+R,k,I),P(T-R,k,I),D),l(P(T+R,L,I),P(T+R,L,C),P(T+R,k,C),P(T+R,k,I),D),l(P(T-R,L,C),P(T-R,L,I),P(T-R,k,I),P(T-R,k,C),D),l(P(T-R,k,I),P(T+R,k,I),P(T+R,k,C),P(T-R,k,C),D),l(P(T-R,L,C),P(T+R,L,C),P(T+R,L,I),P(T-R,L,I),D)}return{at:P,slab:E}}function b(S,w,_,A,P,E,T=.16){let{pitch:R,bottom:C,top:I}=P,{core:L,pane:k,wall:D,ring:F}=Xd,{at:B,slab:N}=m(S,w,_,A),U=R*.37,z=C+.28,J=I-.26,$=Math.min(.84*U,(J-z)*.3),nt=P===s?14:8,at=(bt,Et=0)=>J-$*(1-Math.sqrt(1-bt*bt))+Et,yt=P===s?.36:.17;for(let bt=0;bt<=E;bt++){if(P===a&&A>0&&bt>0&&bt<E-1)continue;let Et=(bt-E/2)*R,Qt=bt===0||bt===E,ve=Qt?T:R*.09,le=Qt?Et+Math.sign(Et)*(T-.16):Et,O=P===s?I+.56:I-.1;if(N(le,ve,L,yt,C+.092,O,Ln),N(le,ve+.05,L,yt+.05,O,O+.1,ne),bt===E)break;let H=Et+R*.5,j=(K,it,V)=>B(H+K,it,V),Q=J-$,G=j(0,z,k);t(G,j(U,z,k),j(U,Q,k),6,Mh),t(G,j(-U,Q,k),j(-U,z,k),6,Mh);let Y=(K,it,V,X,q,et,rt)=>l(j(K,V,q),j(it,V,et),j(it,X,et),j(K,X,q),rt);Y(-U,U,C,z,D,D,Ln),Y(-R*.5,-U,C,I,D,D,Ln),Y(U,R*.5,C,I,D,D,Ln),Y(-U,-U,z,Q,D,k,Ln),Y(U,U,z,Q,k,D,Ln);let tt=R*.075;for(let K=0;K<nt;K++){let it=-Math.cos(Math.PI*K/nt),V=-Math.cos(Math.PI*(K+1)/nt),X=U*it,q=U*V,et=(rt,ut,st,ht)=>l(j(X,at(it,rt),st),j(q,at(V,rt),st),j(q,at(V,ut),st),j(X,at(it,ut),st),ht);t(G,j(q,at(V),k),j(X,at(it),k),6,Mh),et(0,tt,F,ne),l(j(X,at(it),k),j(q,at(V),k),j(q,at(V),F),j(X,at(it),F),ne),l(j(X,at(it,tt),F),j(q,at(V,tt),F),j(q,at(V,tt),D),j(X,at(it,tt),D),ne),l(j(X,at(it,tt),D),j(q,at(V,tt),D),j(q,I,D),j(X,I,D),Ln)}N(H,R*.045,k,.15,J-.05,Math.min(I,J+.24),ne),N(H,U+.06,k,.16,z-.12,z,ne)}}function x(S,w,_=0){let{bays:A,pitch:P,z:E,bottom:T,top:R}=w,C=A*P*.5,{core:I}=Xd,L=_?.32:0,k=(F,B,N,U)=>h(S+_*L,C+F+L,-18.6-F,E+F,B,N,U),D=_?.25:.2;h(S+_*(L-D),C+L-D,-18.6-I,E+I,T,R,Ln),k(.2,T,T+.126,ne),k(.24,R,R+.135,ne),k(.24,R+.135,R+.22,Ca),b(S,E,0,1,w,A),w===s?b(S,-18.6,0,-1,w,3,.4):b(S,-18.6,0,-1,w,A),_&&b(S+_*(C+.64),-13.16,_,0,w,11,.4)}function g(S,w,_,A){let P=A+.644,E=A+.162;h(S,_+.09,w-.878,w+.878,A,E,Ca);for(let T of[-1,1]){let R=S-_*T,C=S+_*T,I=w+T*.8;l([R,E,I],[C,E,I],[C,P,w],[R,P,w],vx),t([C,E,I],[C,E,w-T*.8],[C,P,w],6,Ht)}h(S,_+.05,w-.065,w+.065,P-.039,P+.035,Ca)}function y(S,w,_,A){let P=w-(A?1.45:1.9),E=A?w+1.6:-7.2,T=A?11.38:7.16;A?h(S,1.6,P,E,e,11.2,Ln):(h(S,1.72,P-.05,E+.2,e,T+.3,ne,-5.6),h(S,1.32,P+.28,E-.28,T,11.2,Ln),R(S,E,0,1,T+.3),R(S+_*1.6,w,_,0,o.top+.22)),h(S,1.68,P-.08,E+.08,11.2,11.38,ne);for(let C of[-1,1])for(let I of[P+.26,E-.26])h(S+C*1.34,.26,I-.26,I+.26,T,11.72,Ln),h(S+C*1.34,.31,I-.31,I+.31,11.72,11.82,ne);h(S,1.3,P+.5,E-.45,11.38,11.9,Ln),h(S,1.37,P+.43,E-.38,11.9,12.02,ne),h(S,1.18,w-1.18,Math.max(w+1.18,E-.9),12.02,pa,ne);function R(C,I,L,k,D){let{at:F,slab:B}=m(C,I,L,k),N=1.08;l(F(-N,D,-.27),F(N,D,-.27),F(N,11.2,-.27),F(-N,11.2,-.27),_h);let U=N/2;for(let z=1;z<4;z++)B(z*U-N,.11,-.28,-.05,D,11.2,Ln);B(0,N,-.28,-.02,D-.02,D+.16,ne)}}function v(S){h(S,.44,-8.05-.5,-8.05+.7,e,o.bottom,ne,-5.9),h(S,.4,-8.05-.45,-8.05+.6,o.bottom,10.3,Ln),h(S,.46,-8.05-.51,-8.05+.66,10.3,10.42,ne),h(S,.29,-8.05-.34,-8.05+.45,10.42,10.8,Ln),h(S,.35,-8.05-.4,-8.05+.51,10.8,10.9,Ca),h(S,.09,-8.05+.59,-8.05+.615,o.bottom+.5,10.05,_h)}if(!n.riverEnabled){h(r,6,-18.6,-6.07,e,s.bottom,Ht);for(let S=-1;S<=1;S++)h(r+2.76*S,1.353,-18.676,-18.562,-.25,s.bottom-.22,_x);for(let S of[-1.5,-.5,.5,1.5])h(r+2.76*S,.161,-19.065,-18.538,-.25,s.bottom-.22,ne);h(r,4.337,-19.119,-18.55,s.bottom-.22,s.bottom,ne)}if(!n.riverEnabled)for(let S of[-1,1])h(r+S*5.32,.71,-7.5,-6.03,6.9,s.bottom+.03,ne);x(r,s),x(r,a);let M=a.top+.22;for(let S=0;S<3;S++)g(r,-11.4-S*2.9,3.4,M);for(let S=0;S<3;S++){let w=2.3-S*.58,_=M+.36*S-.36;h(r,w,-10.5,-9.62+.03*S,S?_:a.bottom,_+.36,Ln),h(r,w+.06,-10.56,-9.56+.03*S,_+.36,_+.45,ne)}for(let S=-2;S<=2;S++)h(r+S*.42,.1,-9.6,-9.48,a.bottom+.3,M+.9,_h);for(let S of[-1,1]){let w=r+S*kf;h(r+S*10.72,1.75,-18.6,-7.7,e,o.bottom,ne,-6.35);for(let _ of[-.45,.45])h(w+S*_,.2,-8.1,-7.2,e,o.bottom,ne,-5.3);x(w,o,S),v(r+S*12.1);for(let _=0;_<3;_++)g(w+S*.2,-13.1-_*2.1,1.35,o.top+.22);d(S);for(let _ of[!1,!0]){let A=r+S*(_?5.61:7.54),P=_?-17.32:-10.24;y(A,P,S,_);let E=Df(n),T=pa+E;f(A,pa,P,[[0,1.14,ne],[.16,1.14,Fi],[.22,1.05,Fi],[.4,1.05,vh],[.4,.8,vh]],32);let R=pa+.4,C=E-1.5,I=(D,F)=>{let B=D*Math.PI/32,N=.98-.4*F-.055*(1-Math.cos(16*B))*.5;return[A+N*Math.cos(B),R+C*F,P+N*Math.sin(B)]};for(let D=0;D<64;D++)l(I(D,0),I(D,1),I(D+1,1),I(D+1,0),vh);f(A,T,P,[[-1.16,.5,Fi],[-1.12,.63,Fi],[-1.02,.63,Fi],[-.92,.77,Fi],[-.8,.77,Fi],[-.8,.62,Fi],[-.34,.6,Fi],[-.26,.7,Fi],[-.05,.7,Fi],[0,.66,Ra],[0,.5,Ra],[-1,.5,Ra],[-1,0,Ra]],32);let L=Math.round(C/.31),k=D=>P+.98+.085-.4*D;for(let D of[-1,1])c(A+D*.16,R,R+C,k(0),k(1),.021,Sh);for(let D=0;D<L;D++){let F=(D+.5)/L,B=R+C*F,N=k(F);if(h(A,.16,N-.015,N+.015,B-.014,B+.014,Sh),D%4===0||D===L-1)for(let U of[-1,1])h(A+U*.16,.023,N-.16,N,B-.031,B+.031,Sh)}for(let D of[.16,.34])f(A,T-.8+D,P,[[0,.72,Ht],[0,.76,Ht],[.04,.76,Ht],[.04,.72,Ht]],24);for(let D=0;D<12;D++){let F=D*Math.PI/6+.2,B=A+.74*Math.cos(F),N=P+.74*Math.sin(F);h(B,.02,N-.02,N+.02,T-.8,T-.42,Ht)}for(let D of[-1,1]){let F=A+.33*S*D;h(F,.035,P+.64*D-.035,P+.64*D+.035,T-.8,T-.38,Ht),f(F,T-.38,P+.64*D,[[0,.101,Ht],[.037,.101,qd],[.169,.086,qd],[.19,.064,Ht],[.19,.093,Ht],[.222,0,Ht]],8)}}}}var ws=6,Ax=6.125,Zd=6.1875,Jd=6.25,Tx=6.375,{sin:xr,cos:wo,max:Ia,min:ic,hypot:Kd,PI:Qd}=Math,$d=2*Qd,La=1.16,rc=.77,Gn=La+8*rc,Px=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],Ex=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function tp(n,t){let e=90731,i=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),r=(f,c)=>{let d=2.48*(mo(n.opening,Ia(.6,n.bankStart),c)-1),p=f<0&&n.fire?1.23*ic(1,Ia(0,(c-1.6)/1.43)):0;return f*ic(2.85,Ia(p,d))};function s(f,c=ws,d=.016){let p=.84+.24*i(),m=[0,1,2].map(g=>f.reduce((y,v)=>y+v[g]/8,0)),b=(...g)=>{let y=g[0];for(let v=2;v<g.length;v++){let M=g[v-1],S=g[v],w=M.map((P,E)=>P-y[E]),_=S.map((P,E)=>P-y[E]);(w[1]*_[2]-w[2]*_[1])*(y[0]-m[0])+(w[2]*_[0]-w[0]*_[2])*(y[1]-m[1])+(w[0]*_[1]-w[1]*_[0])*(y[2]-m[2])>0?t(y,M,S,c,p):t(y,S,M,c,p)}},x=f.map((g,y)=>{let v=d*(.6+2*i()**3);return[1,2,4].map(M=>{let S=[...g];for(let w of[1,2,4]){if(w===M)continue;let _=f[y^w],A=v/Kd(_[0]-g[0],_[1]-g[1],_[2]-g[2]);for(let P of[0,1,2])S[P]+=A*(_[P]-g[P])}return S})});for(let g=0;g<3;g++){let y=(g+1)%3,v=(g+2)%3,M=1<<g,S=1<<y,w=1<<v;for(let _ of[0,M])b(x[_][g],x[_|S][g],x[_|S|w][g],x[_|w][g]);if(d)for(let _ of[0,S,w,S|w])b(x[_][y],x[_|M][y],x[_|M][v],x[_][v])}if(d)for(let[g,y,v]of x)b(g,y,v)}function a(f,c,d,p,m,b,x,g){s(Array.from({length:8},(y,v)=>[f+(v&1?d:-d),v&2?b:m,c+(v&4?p:-p)]),x,g)}function o(f,c,d,p,m){let b=[f-d,m,c+p],x=[f+d,m,c-p];t(b,[f+d,m,c+p],x,4,.9),t(b,x,[f-d,m,c-p],4,.9)}function l(f,c,d){let m=Ia(...d.map(([x])=>x)),b=(x,g)=>{let[y,v]=d[x],[M,S]=d[Ia(0,x-1)],[w,_]=d[ic(d.length-1,x+1)],A=$d*g/24,P=Kd(w-M,_-S),E=[f+y*xr(A),v,c+y*wo(A)],T=[(_-S)/P*xr(A),(M-w)/P,(_-S)/P*wo(A)];return{p:E,n:T,shade:1-1.5*(m-y)}};for(let x=1;x<d.length;x++)for(let g=0;g<24;g++){let y=b(x-1,g),v=b(x-1,g+1),M=b(x,g),S=b(x,g+1);t(y.p,v.p,M.p,ws,[y.shade,v.shade,M.shade],y.n,v.n,M.n),t(M.p,v.p,S.p,ws,[M.shade,v.shade,S.shade],M.n,v.n,S.n)}}function h(f,c,...d){let p=$d/40,m=(x,[g,,y])=>{let v=p*x,M=(.507-.12*(g-La)/(Gn-La))*(x%2?.957:1);return[f+M*xr(v),g+(y?.(v)??0),c+M*wo(v)]},b=d.at(-1);for(let x=0;x<40;x++){let g=p*x,y=g+p,v=[xr(g),0,wo(g)],M=[xr(y),0,wo(y)],[S,w]=x%2?[2,0]:[4,2];for(let _=1;_<d.length;_++){let A=d[_-1],P=d[_],E=m(x+1,A),T=m(x,P);t(m(x,A),E,T,Zd,[S+A[1],w+A[1],S+P[1]],v,M,v),t(T,E,m(x+1,P),Zd,[S+P[1],w+A[1],w+P[1]],v,M,M)}}for(let x=0;b[2]&&x<20;x++){let g=m(10+x,b),y=m(11+x,b),v=m(9-x,b),M=m(10-x,b);x>0&&t(g,y,M,ws,b[1]),x<19&&t(M,y,v,ws,b[1])}}for(let f of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=f*3.84-.68+r(f,p),b=d===0?f>0?2:4:d===1?6:8;a(m,p,.99,.99,-n.depth-.1,.7,Ax),a(m,p,1.02,1.02,.7,.804),o(m,p,.966,.966,.79),a(m,p,.65,.65,.804,.95),l(m,p,Px);for(let x=0;x<b;x++){let g=La+x*rc,y=.84+.2*i();h(m,p,[g,.4],[g+.03,y],[g+rc,y])}if(d<2){let x=La+b*rc,g=y=>.3+(d?-f:f)*.2*xr(y)+.04*xr(3*y+p)+.02*xr(8*y);h(m,p,[x,.4],[x+.03,.95],[x,1,g]);continue}l(m,p,Ex),a(m,p,.655,.655,Gn+.31,Gn+.385,Jd),a(m,p,.69,.69,Gn+.385,Gn+.47)}let c=f*3.84-.68;for(let d of[-1,1])a(c,-1.7+d*1.4545,.54,1.4545,Gn+.47,Gn+.8);a(c,-1.7,.53,2.9,Gn+.8,Gn+.93,Tx);for(let d=0;d<24;d++)for(let p of[-1,1])a(c+p*.57,1.1-d*.243,.045,.06,Gn+.82,Gn+.93,ws,0);for(let d=0;d<5;d++)d!==(f>0?2:1)&&a(c,.66-d*1.18,.64,.59,Gn+.93,Gn+1.1);f>0&&xs(t,"cornice",(d,p,m)=>[c+d,Gn+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,b=f*(2.36+d*.39)-.64+r(f,m),x=ic(.77,d*.18+.108+i()*.036);a(b,m,.222,.62,-n.depth-.08,x+.014,ws,d<2?.011:0),o(b,m,.208,.6,x)}}function u(f,c,d,p,m){s(Array.from({length:8},(b,x)=>{let g=(f+(x&1))*Qd/23,y=x&2?d:c;return[-.68+(3.42+y)*wo(g),8.275+(.81+y)*xr(g),x&4?p:-4.56]}),m)}for(let f=0;f<23;f++){if(f===11){u(f,-.06,.94,-3.2,Jd);continue}u(f,0,.7,-3.39),u(f,.68,.82,-3.31)}}var lt=2*Math.PI,ka=[0,0,0],Ni=.82,je=10,Ft=11,Lt=12,Yi=13,Mi=14,ui=15,Ao=16,Da=18,Ah=19,Th=20;function To(n,[t,e,i],r,s){let a=Math.cos(r)*s,o=Math.sin(r)*s,l=([h,u,f])=>[t+a*h+o*f,e+s*u,i-o*h+a*f];return(h,u,f,c)=>n(l(h),l(u),l(f),c===Ni?4:5.125,c)}function Yr(n,t){return(e,i,r,s)=>n(e,i,r,t,s)}function Ye(n,t,e,i,r,s){n(t,e,i,s),n(t,i,r,s)}var he=(n,t,e)=>[Math.sin(n)*t,e,Math.cos(n)*t],De=(n,t,e)=>[Math.sin(n)*t,Math.cos(n)*t,e];function qt(n,[t,e,i],r,s,a=0){let o=Math.cos(a),l=Math.sin(a);function h(u,[f,c]){let d=u*lt/s,p=c*Math.cos(d);return[t+c*Math.sin(d),e+f*o-p*l,i+f*l+p*o]}for(let[u,f]of r.entries()){let c=r[u+1];if(!c)break;let d=h(0,f),p=h(0,c);for(let m=1;m<=s;m++){let b=h(m,c),x=h(m,f);f[1]&&n(d,x,b,f[2]),c[1]&&n(d,b,p,f[2]),d=x,p=b}}}function Fa(n,t,e,i,r=12){let s=Array.from({length:r/2+1},(a,o)=>[-e*Math.cos(lt*o/r),o===0||o===r/2?0:e*Math.sin(lt*o/r),i]);qt(n,t,s,r)}function ot(n,[t,e,i],r,s,a,o,l=0,h=0){let u=Math.cos(l),f=Math.sin(l),c=Math.cos(h),d=Math.sin(h);function p(m,b){let x=m===0||m===3?-r:r,g=m<2?a:-a,y=u*x+f*b;return[t+c*y+d*g,e+u*b-f*x,i-d*y+c*g]}for(let m=0;m<4;m++){let b=(m+1)%4;Ye(n,p(m,-s),p(b,-s),p(b,s),p(m,s),o)}Ye(n,p(0,s),p(1,s),p(2,s),p(3,s),o),Ye(n,p(3,-s),p(2,-s),p(1,-s),p(0,-s),o)}function ep(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function np([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function ie(n,t,e,i,r,s=6){let a=np([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),o=np(ep(a,Math.abs(a[2])>.95?[1,0,0]:[0,0,1])),l=ep(o,a);function h(u,f){let c=i*Math.cos(lt*f/s),d=i*Math.sin(lt*f/s);return[u[0]+c*o[0]+d*l[0],u[1]+c*o[1]+d*l[1],u[2]+c*o[2]+d*l[2]]}for(let u=0;u<s;u++)Ye(n,h(t,u),h(e,u),h(e,u+1),h(t,u+1),r)}var kn=0,Re=6+9/256,pt=6+10/256,te=6+11/256,Eo=6+13/256,sp=6+14/256,Rx=6+15/256,Wn=6+17/256,yr=6+18/256,Cx=6+19/256,Po=6+20/256,ip=6+21/256,op=6+22/256,rp=6+23/256,Mr=6+25/256,pn=[-1,1];function Ph({face:n},t,e,i,r,s,a,o){let l=(u,f,c)=>[Math.sin(u)*f,t+Math.cos(u)*f,e+c],h=Math.PI/a;for(let u=0;u<a;u++){let f=u*2===a-1,c=u*h-lt/4,d=c+h,p=r*(f?.94:1),m=s*(f?1.052:1),b=i+(f?.138:.034*Math.sin(3*u)),x=.84+.11*Math.cos(u*3.62),g=[l(c,p,b),l(d,p,b),l(d,m,b),l(c,m,b)],y=[l(c,p,-i),l(d,p,-i),l(d,m,-i),l(c,m,-i)];n(...g,Mr,x),n(y[3],y[2],y[1],y[0],Re,x);for(let[A,P]of[[0,1],[1,2],[2,3],[3,0]])n(y[A],y[P],g[P],g[A],Re,x*.76);let v=c+h*.076,M=d-h*.076,S=p+.067,w=m-.067,_=b+.054;n(l(v,S,_),l(M,S,_),l(M,w,_),l(v,w,_),f?te:o,x),n(l(v,S,b),l(M,S,b),l(M,S,_),l(v,S,_),pt),n(l(v,w,_),l(M,w,_),l(M,w,b),l(v,w,b),pt),n(l(v,S,b),l(v,S,_),l(v,w,_),l(v,w,b),pt),n(l(M,S,_),l(M,S,b),l(M,w,b),l(M,w,_),pt)}}function ap({face:n},t,e,i,r){for(let s=0;s<r;s++){let a=e-.172*(s+.5),o=.52+s%2*lt/4,l=(h,u)=>{let f=h*lt/8,c=(.081+u)*Math.sin(f);return[t+Math.cos(o)*c,a+(.129+u)*Math.cos(f),i+Math.sin(o)*c]};for(let h=0;h<8;h++)n(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),pt)}return e-.172*r}function cp(n,t,e,i,r,s,a){for(let o=0;o<18;o++){let l=o*2.39996,h=Math.sqrt((o+.5)/18),u=t+r*Math.sin(l)*h,f=i+s*Math.cos(l)*h,c=.085+.035*Math.sin(o*8.31),d=a&&o%3===0?sp:o%4===0?pt:Po;ot(n,[u,e+.062*(1-h),f],c,c*.78,c,d,l,l*3.1)}}function Ro({block:n,plaque:t,face:e},i,r,s,a,o){n(i,s,a+.096,.062,r-.09,r+o+.07,Po);let l=s+.079;e([i-a,r,l],[i+a,r,l],[i+a,r+o,l],[i-a,r+o,l],op);for(let h of pn){n(i+h*a,s+.087,.044,.079,r,r+o,pt);let u=r+(h>0?o:0);n(i,s+.088,a+.074,.123,u-.054,u+.061,pt),t(i,u,s+.207,.076,.071,.029,te,lt/8)}for(let h=-1;h<=1;h++){let u=i+a*h*.48;for(let f of pn){let c=u+f*.024,d=s+.138;e([u,r,d],[c,r,l],[c,r+o,l],[u,r+o,d],pt)}}for(let h of[.17,.76])n(i,s+.124,a,.033,r+h*o,r+h*o+.048,pt)}function Ix({block:n,plaque:t},e,i,r){n(0,i-.52,r,.601,e-.273,e,Re),n(0,i+.093,r,.081,e-.207,e-.057,pt);let s=Math.ceil(r);for(let a=-s;a<=s;a++){let o=(r-.091)*a/s;n(o,i,.035,.042,e,e+.818,pt),n(o,i,.059,.057,e-.247,e+.145,pt),t(o,e-.126,i+.159,.054,.05,.047,te,lt/8)}for(let a of[.341,.804])n(0,i,r,.045,e+a-.041,e+a+.039,pt)}function Lx(n,t){let{bed:e,block:i,draw:r,plaque:s,turn:a}=n;for(let u of pn){let f=7.632*u;for(let c of[2.122,5.363]){i(f,c,.621,.744,e,.73,kn),i(f,c,.493,.522,.71,4.69,kn),i(f,c,.698,.791,-.306,.608,Re),i(f,c,.729,.834,.603,.794,Mr),i(f,c,.644,.781,.793,4.169,Re,.87,.521,.569),i(f,c,.644,.668,4.162,4.322,pt),i(f,c,.633,.689,4.31,4.72,Re,1,.717,.981);for(let d of pn){i(f+d*.394,c+.623,.052,.073,.793,4.164,pt,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])s(f+d*.394,p,c+.699,.049,.055,.036,te)}Ro(n,f,2.046,c+.71,.216,1.694)}i(f,3.51,.701,3.039,4.716,5.051,Re),i(f,3.539,.771,3.073,4.834,4.944,pt),i(f,3.501,.632,2.719,5.049,9.27,Re),i(f,3.57,.741,2.981,8.176,8.467,Mr),i(f,3.534,.768,3.083,8.179,8.292,pt),Ro(n,f,5.801,6.23,.332,1.991);for(let c=0;c<=3;c++)i(f+(c-1.5)*.442,6.512,.031,.035,5.04,5.82,pt);i(f,6.514,.724,.046,5.766,5.841,pt),i(u*7.828,2.667,.418,3.736,e,9.33,kn),i(u*7.828,2.667,.447,3.767,-.148,9.38,Re,.67)}let o=-6.327,l=6.014;i(-6.984,l,1.07,.14,6.98,7.262,Eo),i(-7.273,l,.102,.115,5.992,7.004,pt,1,.102,.115,.863);for(let u of[o-.366,o+.254])i(u,l,.052,.182,6.912,7.308,pt),s(u,7.136,l+.176,.043,.061,.047,te);qt(r,[o,6.907,l],[[-.167,0,pt],[-.167,.227,te],[.165,.226,pt],[.165,.198,te],[.182,.179,pt],[.182,0,pt]],12,lt/4);let h=3.961;t?ie(r,[o,6.908,l],[o,h,l],.057,pt):ap(n,o,6.866,l,17);for(let u of pn)ie(r,[o,h+.051,l],[o+u*.382,h-.736,l],.031,pt);a(o,l,[[h-1.091,0,pt],[h-1.091,.239,pt],[h-.942,.338,te],[h-.856,.359,pt],[h-.741,.415,te],[h-.68,.419,pt],[h-.687,0,pt]],t?10:18),cp(r,o,h-.635,l,.282,.297,!0)}function kx({face:n,plaque:t},e,i){let{die:r,z:s}=Di;function a(u,f,c,d){return[[r-f+d,u,s+c],[r+f-d,u,s+c],[r+f,u,s+c-d],[r+f,u,s-c+d],[r+f-d,u,s-c],[r-f+d,u,s-c],[r-f,u,s-c+d],[r-f,u,s+c-d]]}let o=a(i,.191,.204,.036),l=a(e+.302,.237,.193,.061),h=o;for(let u of[a(i+.048,.203,.211,.036),a(i+.136,.286,.249,.061),a(e+.229,.286,.249,.061),l]){for(let[f,c]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])n(h[f],h[c],u[c],u[f],yr,f%2?1.34:.86);h=u}for(let[u,f,c]of[[1,2,3],[3,4,5],[5,6,7]])n(o[c],o[f],o[u],o[0],yr),n(l[0],l[u],l[f],l[c],yr);for(let u of pn){let f=s+u*.247;for(let c of[e+.19,e-.241])t(r,c,f,.224,.024,u*.029,yr,0,.11);t(r,e,f,.142,.141,u*.036,yr,lt/8),t(r,e,f+u*.034,.087,.088,u*.024,yr,lt/8);for(let c of pn)t(r+c*.187,e,f,.027,.029,u*.022,yr,lt/8)}}function lp(n,t){let{bed:e,block:i,draw:r,plaque:s}=n;Lx(n,t);let a=4.72;Ph(n,a,-1.04,.45,2.751,3.633,17,pt),Ph(n,a,0,.594,2.69,3.617,19,Mr);for(let o of pn){let l=o*3.396;i(l,-.452,.673,1.013,e,a-.047,kn),i(l,-.452,.78,1.158,-.255,.678,Re),i(l,-.452,.711,1.041,.678,a,Re),i(l,-.456,.787,1.129,.678,.912,Mr),i(l,-.416,.794,1.104,4.321,a,Mr),i(l,-.414,.803,1.113,4.322,4.391,te);for(let c of pn)i(l+c*.526,.621,.067,.046,.912,4.327,pt);Ro(n,l,1.939,.613,.251,1.401),i(l+o*.078,-.591,.832,.809,a,9.76,Re),i(o*5.978,-.902,1.929,1.631,e,10.89,kn),i(o*5.978,-.902,1.982,1.659,-.291,10.92,Re,.76);for(let c=0;c<3;c++){let d=o*(4.478+1.211*c);for(let p of[1.18,4.651,8.21])Ro(n,d,p,.78,.303,1.862);i(d+.57*o,.668,.16,.31,.179,10.83,Mr)}for(let c of[.694,3.61,7.177])i(o*5.994,.739,2.021,.372,c,c+.372,Re),i(o*5.994,1.081,2.057,.071,c+.21,c+.285,te);let h=o*2.476;i(h,.903,.149,.73,7.787,8.211,pt),i(h,1.477,.176,.179,7.721,8.349,Eo),s(h,7.963,1.656,.112,.111,.043,te,lt/8);let u=ap(n,h,7.854,1.463,t?10:17),f=4.201;t&&ie(r,[h,u,1.463],[h,4.942,1.463],.042,pt),i(h,1.463,.136,.128,f,t?4.98:u,pt);for(let c of[f+.109,f+.529])i(h,1.463,.151,.146,c,c+.074,te)}for(let o=-8;o<=8;o++){let l=o*.262,h=7.148-.203*l*l;i(l,-.71,.048,.062,h,8.605,pt),i(l,-.71,.012,.019,h-.16,h,te,1,.048,.062)}i(0,-.649,2.801,.091,7.644,7.842,pt),i(0,-1.389,2.816,.093,6.524,8.409,Eo),i(0,-1.286,2.817,.071,6.532,6.748,pt);for(let o=-4;o<=4;o++){let l=o*.468;i(l,-1.248,.039,.051,6.715,8.241,pt),s(l,6.638,-1.22,.044,.043,.027,te,lt/8)}s(0,6.827,-1.194,.191,.191,.056,pt,lt/8),s(0,6.827,-1.143,.127,.127,.033,te,lt/8),i(0,-.863,3.92,.762,8.209,11.673,Re),Ix(n,8.523,.993,7.89)}function hp(n,t){let{bed:e,block:i,draw:r,plaque:s,turn:a}=n;i(0,.491,1.956,2.16,e,.629,kn),i(0,-.082,1.57,1.36,.618,1.43,kn),i(0,-.666,1.551,.779,1.415,3.784,kn),i(0,0,.91,.708,3.813,9.825,kn),i(0,.491,2.032,2.202,-.216,.461,Re,.83),i(0,.491,2.065,2.229,.46,.569,pt);for(let o=-4;o<=4;o++)i(o*.447,.491,.222,2.186,.569,.649,Mr,.78+Math.sin(o*3.2)*.15),s(o*.447,.512,2.697,.06,.055,.04,te);i(0,-.072,1.62,1.419,.648,1.332,Re),i(0,-.052,1.73,1.519,1.332,1.512,pt),i(0,-.648,1.607,.861,1.509,3.829,Po);for(let o of pn){i(o*1.285,.581,.311,.69,1.492,2.419,Re),i(o*1.389,.511,.199,.511,2.419,3.853,Re),i(o*1.662,.19,.254,1.04,.643,3.723,Re,.83,.132,.971,-.177*o,-.138),i(o*1.372,1.327,.272,.094,1.579,2.361,pt),s(o*1.365,2.011,1.417,.139,.144,.075,te,lt/8),ie(r,[o*1.782,.981,.728],[o*.815,1.873,.742],.121,pt,8),i(o*1.748,1.024,.138,.196,.636,3.87,pt);for(let l of[.853,1.463,2.468,3.489])i(o*1.748,1.024,.178,.217,l,l+.137,te),s(o*1.748,l+.061,1.237,.061,.062,.041,pt,lt/8);Ro(n,o*1.273,.854,1.354,.197,.354)}Ph(n,2.419,1.109,.334,.976,1.522,13,Mr);for(let o=0;o<16;o++){let l=(h,u)=>{let f=(h-8)*.128;return[f,1.49+u*(.969+Math.sqrt(1.073-f*f)),.292+.53*f*f]};n.face(l(o,0),l(o+1,0),l(o+1,1),l(o,1),Rx,1,.01)}i(0,.819,1.024,.549,1.507,1.611,sp);for(let o=0;o<4;o++)cp(r,(o-1.5)*.456,1.633,1.086,.253,.281,!0);for(let o=-4;o<=4;o++){let l=o*.216;i(l,1.387,.023,.032,1.49,1.863,pt),i(l,1.387,.029,.036,1.862,1.989,te,1,.003,.006)}i(0,1.415,1.114,.038,1.711,1.776,pt),i(0,0,1.873,1.541,3.79,4.109,pt),i(0,0,1.774,1.454,4.109,5.951,Re,.89,.977,.765),i(0,0,.977,.765,5.95,9.847,Re);for(let o of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-o)/1.842)),h=1.021+.881*l,u=.811+.75*l;i(0,0,h,u,o,o+.114,pt);for(let f=-2;f<=2;f++)s(h*f*.418,o+.056,u-.002,.053,.049,.026,te)}for(let o of pn)i(o*1.58,1.491,.086,.123,4.106,5.951,pt,1,.086,.114,-o*.712,-.681),i(o*1.099,1.484,.048,.084,4.106,5.951,te,1,.048,.093,-o*.484,-.682),Ro(n,o*.347,6.88,.786,.232,1.361);qt(r,[0,4.137,1.619],[[-.29,0,pt],[-.29,.428,pt],[-.046,.448,te],[.032,.388,pt],[.032,.284,te],[.025,0,Po]],t?10:20,lt/4),s(0,4.137,1.641,.161,.161,.049,te,lt/8),s(0,4.137,1.682,.091,.091,.029,op,lt/8),i(0,1.605,.218,.328,1.295,1.432,pt);for(let o of pn)i(o*.158,1.672,.068,.274,1.359,1.553,te),i(o*.527,2.121,.104,.124,.64,1.133,pt),ie(r,[o*.39,1.018,2.122],[o*.62,1.018,2.122],.068,pt),s(o*.527,1.024,2.235,.059,.06,.046,te,lt/8);i(0,2.121,.243,.216,.81,1.106,kn),a(0,2.121,[[.648,.314,pt],[.772,.361,pt],[.866,.422,te],[.921,.421,pt],[1.118,.493,te],[1.177,.495,pt],[1.177,.413,Po],[1.134,.403,rp],[1.134,0,rp]],t?12:24);for(let o=0;o<4;o++){let l=-1.692+o*.312;i(l,2.114,.139,.313,.643,.813,pt,.78,.106,.302),o<3&&i(l+.146,2.113,.139,.313,.812,.985,pt,.819,.106,.302)}for(let o=0;o<6;o++){let l=.533-o*.156,h=2.861+o*.299;i(-.631,h,1.005,.143,e,l-.017,kn),i(-.631,h,1.053,.151,l-.196,l,Re),i(-.631,h+.149,1.054,.023,l-.061,l+.003,pt)}for(let o of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,u=.535-l*.156;i(o,h,.032,.035,u-.143,u+.641,pt),i(o,h,.049,.051,u+.492,u+.55,te)}ie(r,[o,1.193,2.836],[o,.361,4.383],.042,pt)}}function Dx({block:n,plaque:t,bed:e},i){let r=i+2.417;n(2.844,0,.504,.694,e,r+.391,kn),n(2.844,0,.543,.728,-.178,r+.427,Re),n(2.844,0,.637,.779,.337,.447,pt);for(let s of[1.238,r-.932,r+.179]){n(2.844,0,.59,.776,s,s+.147,pt);for(let a of pn)t(2.844+.406*a,s+.072,.767,.058,.054,.027,te,lt/8)}n(1.057,0,1.267,.486,r-.11,r,pt),n(1.053,0,1.27,.503,r-.17,r-.104,Eo);for(let s of pn){n(1.052,s*.431,1.271,.061,r,r+.231,Eo),n(1.052,s*.431,1.271,.073,r+.211,r+.263,te);for(let a of[-.134,.509,1.142,1.766,2.191])n(a,s*.435,.039,.086,r-.173,r+.271,pt),t(a,r+.112,s*.519,.028,.028,s*.021,te);n(2.361,s*.411,.112,.062,r-1.269,r-.133,pt,1,.113,.062,-1.111)}n(2.294,0,.102,.368,r-.014,r+.356,Po)}function Fx({bed:n,block:t,draw:e,plaque:i},r){for(let s of pn){let a=s*.866;t(0,a,.347,.169,n,.435,kn),t(0,a,.196,.129,.417,r-.169,kn),t(0,a,.38,.193,-.133,.381,Re),t(0,a,.392,.196,.377,.458,pt),t(0,a,.351,.189,.458,r-.16,Re,.91,.214,.15),t(0,a,.334,.187,r-.29,r-.143,pt);for(let o of pn)i(o*.253,r-.217,a+.182,.048,.041,.028,te);qt(e,[0,r,a],[[-.16,.15,pt],[-.16,.236,te],[-.136,.262,pt],[.136,.262,te],[.16,.236,pt],[.16,.15,pt]],16,lt/4)}}function up(n,t){let{bed:e,block:i,draw:r,plaque:s}=n,{x:a,y:o,z:l,die:h,radius:u,roller:f,half:c,depth:d,cams:p}=Di,m=1.79-t,b=m+o,x=b-d,g=x-.389;Dx(n,m),Fx(n,m),qt(r,[0,m,0],[[1.041,.15,Wn],[1.309,.15,Wn],[1.352,.212,Wn],[1.709,.212,Wn],[1.756,.169,Wn],[1.788,.173,Wn],[1.806,.123,Wn],[1.806,0,Wn]],16,lt/4);for(let v=0;v<p;v++){let M=v*lt/p,S=w=>[w*Math.sin(M),m-w*Math.cos(M),l];ot(r,S(.302),.057,.164,.152,Wn,-M),qt(r,S(u),[[-.194,0,Wn],[-.194,f,Wn],[.183,f,Wn],[.201,f*.8,Wn],[.201,0,Wn]],12,lt/4)}i(-1.236,l,1.625,.504,e,g-.018,kn),i(h,l,.229,.131,g-.031,x-.013,kn),i(-1.236,l,1.657,.521,-.317,g-.073,Re),i(-1.236,l,1.674,.538,g-.073,g,pt);for(let v=0;v<9;v++){let M=-2.778+v*.387;i(M,l+.512,.038,.043,g-.261,g+.017,pt),s(M,g-.071,l+.548,.029,.029,.024,te)}for(let v of pn){let M=l+v*.24;i(a,M,.18,.068,g,b+.054,Eo),i(a,M,.208,.083,b-.168,b+.111,pt),i(a,M,.226,.094,g,g+.132,te);for(let S of pn)i(a+.429*S,M,.07,.067,g,b-.116,pt,1,.061,.068,-.315*S)}qt(r,[a,b,l],[[-.35,0,te],[-.35,.099,te],[.36,.098,te],[.361,.147,pt],[.411,.143,te],[.431,.111,te],[.431,0,te]],16,lt/4);let y=a+cd;ot(r,[(y+h)/2,b,l],(y-h)/2,c,.119,Cx);for(let v of[a-.28,a+.278,h+.43,h+.546])ot(r,[v,b,l],.039,.129,.128,yr),s(v,b,l+.124,.03,.031,.021,yr,lt/8);kx(n,b,x),i(h,l,.425,.389,g,x-.286,pt,1,.32,.24),i(h,l,.32,.24,x-.286,x-.187,pt,1,.268,.221),i(h,l,.27,.222,x-.187,x-.144,pt,1,.423,.301),i(h,l,.423,.301,x-.144,x-.074,pt),i(h,l,.467,.161,x-.074,x-.016,ip),i(h,l,.467,.161,x-.016,x,ip,1,.443,.143)}var Oe=[-1,1],As=0,Ce=6+4/256,ft=6+5/256,Nx=6+6/256,fp=6+7/256,$t=6+8/256,Xt=6+12/256,zt=6+16/256,vr=6+20/256,Yt=6+24/256;function ji(n,t,e,i,r,s=0){let a=Math.cos(s),o=Math.sin(s),l=([y,v,M])=>[e+r*(a*y+o*M),r*v,i+r*(a*M-o*y)],h=(-t.depth-.12)/r,u=(y,v,M,S)=>n(l(y),l(v),l(M),S,1);function f(y,v,M,S,w,_=1,A=_){let P=l(y),E=l(v),T=l(M),R=l(S);n(P,E,T,w,_===A?_:[_,_,A]),n(P,T,R,w,_===A?_:[_,A,A])}function c(y,v,M,S,w,_,A=Ce,P=1,E=M,T=S,R=0,C=0,I=P){let L=[y-M,w,v+S],k=[y+M,w,v+S],D=[y+M,w,v-S],F=[y-M,w,v-S],B=[y+R-E,_,v+C+T],N=[y+R+E,_,v+C+T],U=[y+R+E,_,v+C-T],z=[y+R-E,_,v+C-T];f(L,k,N,B,A,P),f(k,D,U,N,A,P),f(D,F,z,U,A,P),f(F,L,B,z,A,P),f(B,N,U,z,A,I),w!==h&&f(F,D,k,L,A,P*.67)}function d(y,v,M,S,w=1){qt((_,A,P,E)=>n(l(_),l(A),l(P),E,w),[y,0,v],M,S)}function p(y,v,M,S,w,_,A,P=0,E=.25){let T=Math.cos(P),R=Math.sin(P);function C(L,k,D){let F=(L===0||L===3?-S:S)*k*Math.sign(_),B=(L<2?-w:w)*k;return[y+T*F-R*B,v+R*F+T*B,M+D]}let I=L=>C(L,1-E,_);for(let L=0;L<4;L++){let k=(L+1)%4;f(C(L,1,0),C(k,1,0),I(k),I(L),A)}f(I(0),I(1),I(2),I(3),A)}function m(y,v,M,S,w,_,A){let P=Math.ceil((_-w)/.21),E=(M-S)/P,T=(_-w)/P;c(y,(M+S)/2,v+.21,(M-S)/2,h,w-.22,As);for(let R=0;R<P;R++){let C=M-R*E,I=w+R*T;c(y,C-.5*E,v,E*.51,w-.25,I+T,Yt,.56+.08*Math.sin(R*3.79),v,E*.51,0,0,1.19),c(y,C,v,.037,I+T-.036,I+T+.004,Yt,1.15)}for(let R of Oe){let C=y+R*(v+.12);c(C,M-.17,.18,.31,w-.29,_+.18,Ce,.94,.18,.31,0,S-M),c(C,M+.03,.16,.12,w+.06,_+.24,A,.94,.16,.12,0,S-M),c(C,M+.127,.057,.047,w+.117,_+.28,ft,.92,.057,.047,0,S-M),c(C,S,.229,.251,_-.12,_+.29,ft),c(C,S,.264,.273,_+.29,_+.367,A),c(C,M,.36,.432,w-.39,w+.53,Ce,.94,.29,.37),c(C,M,.31,.39,w+.34,w+.46,A),c(C,M,.33,.407,w+.481,w+.573,Yt),p(C,w+.104,M+.395,.196,.196,.091,A,lt/8),p(C,w+.104,M+.483,.102,.102,.051,ft,lt/8)}}function b(y,v,M,S,w,_,A,P){c(0,0,v+.06,M+.06,h,_-.18,As),c(0,0,v+.18,M+.18,_-.26,_,Yt,.77);let E=(v-S)/y,T=(M-w)/y,R=(A-_)/y;for(let C=0;C<y;C++){let I=_+C*R,L=v-C*E,k=M-C*T,D=L-E*.46,F=k-T*.46;c(0,0,L,k,I,I+R*.78,Ce,.85,D,F),c(0,0,D+.06,F+.06,I+R*.78,I+R*.91,C%2?P:Yt),c(0,0,D+.086,F+.086,I+R*.91,I+R*.963,ft,.72,D+.144,F+.144),c(0,0,D+.144,F+.144,I+R*.963,I+R,Yt,1.04);for(let B of Oe){let N=Math.min(.287,R*.287);c(B*(L-N),k-N+.043,N,N,I,I+R*.778,ft,.84,N,N,B*(D-L),F-k)}}}function x(y,v){let M=t.terraceRelief*1.91;if(!M)return;let S=M/3,w=v/4.5;for(let _ of Oe)for(let A=0;A<3;A++){let P=y+A*S,E=4-A,T=_*(.428-.105*A),R=w*(E+.489);c(0,T,R,.168,P,P+.193*S,A===1?$t:ft);for(let C=-E;C<=E;C++){let I=w*(C===0?.512:.244);c(C*w,T,I,.132,P+.193*S,P+S,ft,.921,I*.94,.127,0,-_*.106)}_===1&&(p(0,P+S*.597,T+.121,w*.473,S*.401,.079,A===1?Xt:$t),p(0,P+S*.597,T+.196,w*.217,S*.227,.049,Yt))}c(0,0,w*2.46,.362,y+M,y+M+.23*S,ft),c(0,0,w*1.48,.317,y+M+.23*S,y+M+.43*S,$t)}function g(y,v,M,S,w,_,A,P=!1){let E=M/_;for(let T=-_+1;T<_;T+=2){let R=y+T*E,C=P&&T===0?.25/256:0;c(R,v-.035,.939*E,.107,S,S+w,A,.74);for(let I of Oe){let L=S+w*(I>0?.651:.055);p(R+I*.412*E,L+w*.14,v+.062,.521*E,w*.146,.071,ft+C,0,.119),p(R+I*.672*E,S+w*.496,v+.063,.214*E,w*.17,.069,ft+C,0,.119)}p(R,S+w*.493,v+.071,Math.min(.295*E,.186*w),.178*w,.062,Xt+C,lt/8)}}return{bed:h,draw:u,block:c,face:f,turn:d,stairs:m,platform:b,comb:x,frieze:g,plaque:p,world:l}}function Ux({block:n,stairs:t,platform:e,comb:i,frieze:r,plaque:s},a){e(a,5.18,4.28,2.62,1.65,.81,7.09,$t),t(0,1.12,5.32,1.76,.6,7.1,$t),n(0,-1.05,2.32,.43,7.09,9.19,Ce,.35);for(let o of Oe){n(o*2.04,.16,.3,1.22,7.09,9.19,Ce),n(o*.64,1.1,.18,.28,7.09,9.19,Yt),n(o*1.77,1.1,.24,.29,7.09,9.19,Yt),n(o*2.04,1.36,.29,.1,7.18,9.1,$t);for(let l of[o*.64,o*1.77]){n(l,1.104,.257,.332,7.09,7.35,ft),n(l,1.104,.26,.333,8.916,9.102,zt),n(l,1.104,.289,.374,9.102,9.19,ft),s(l,8.135,1.39,.156,.695,.072,$t,0,.121);for(let h of[7.802,8.147,8.492])s(l,h,1.459,.093,.102,.018,ft,lt/8)}n(o*.853,-.562,.283,.223,7.09,8.704,$t,.61)}n(0,-.503,.59,.141,8.532,8.791,ft,.61),n(0,0,2.422,1.516,9.154,9.27,Xt),n(0,0,2.52,1.6,9.19,9.4,Yt),n(0,0,2.47,1.54,9.4,10.12,$t,.9,2.1,1.24),r(0,1.5,2.29,9.45,.39,9,Yt),n(0,0,2.23,1.34,10.12,10.24,Yt),i(10.24,2.14)}function Bx({block:n,stairs:t,platform:e,frieze:i,plaque:r,draw:s},a){e(a,9.7,4.92,5.35,2.18,4.76,10.62,$t);for(let o of Oe){let l=o*2.68,h=o>0?$t:Xt;t(l,1.67,6.07,2.35,6.43,10.62,h),n(l,0,2.18,1.84,10.62,10.98,Yt),n(l,0,2.07,1.73,10.98,11.08,h),n(l,-.68,1.9,.75,11.08,12.96,vr,.65);for(let u of Oe){n(l+u*1.38,.08,.58,1.56,11.08,12.96,Yt),n(l+u*1.38,1.65,.47,.055,11.13,12.96,h);let f=l+u*1.38;n(f,1.719,.349,.038,11.416,12.619,ft,.87),r(f,12.016,1.756,.293,.491,.065,h),qt(s,[f,12.016,1.797],[[0,.249,ft],[.084,.238,zt],[.114,.196,ft],[.114,.127,Xt],[.093,.078,h],[.093,0,h]],10,lt/4);for(let d of[11.123,12.816])n(f,1.68,.549,.134,d,d+.096,zt);let c=l+u*1.824;n(c,5.899,.393,.419,6.425,7.183,Ce,.86,.266,.286),n(c,5.899,.297,.312,7.183,7.312,h),r(c,6.814,6.21,.213,.232,.13,h,lt/8)}n(l,0,2.16,1.83,12.96,13.16,zt),n(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),i(l,1.82,2.07,13.22,.44,7,Yt),n(l,0,2.04,1.7,14.02,14.17,Yt),n(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let u=-2;u<=2;u++){let f=l+u*.719,c=14.859+(u===0?.317:Math.abs(u)===2?.167:0);n(f,.553,.183,.393,14.458,c,h,1.13,.244,.411),n(f,.553,.253,.438,c,c+.115,Yt),r(f,(14.458+c)*.5,.948,.134,.173,.083,zt,lt/8)}}}function Ox({bed:n,block:t,comb:e,frieze:i,turn:r,draw:s,plaque:a}){for(let o of Oe){let l=o*4.28;t(l,0,1.26,1.27,n,1.12,As),t(l,0,1.43,1.42,.84,1.31,Yt),t(l,0,1.21,1.14,1.31,5.49,Ce),t(l,1.112,1.19,.113,1.348,1.562,Xt),t(l,1.124,1.213,.144,1.562,1.712,ft),t(l,1.138,.758,.086,1.715,5.431,$t,.78);for(let u of Oe){let f=l+u*.972;r(f,1.133,[[1.711,.224,ft],[1.927,.231,zt],[2.032,.171,ft],[4.989,.171,Xt],[5.056,.193,ft],[5.208,.231,ft]],8),t(f,1.167,.234,.229,5.183,5.486,ft)}for(let u=0;u<3;u++){let f=2.362+u*1.183;a(l,f,1.224,.537,.537,.087,ft,lt/8,.078),a(l,f,1.302,.389,.389,.082,Xt,lt/8,.094),qt(s,[l,f,1.384],[[-.031,.34,ft],[.051,.321,zt],[.076,.289,ft],[.076,.189,$t],[.114,.151,Xt],[.118,0,Xt]],12,lt/4)}t(l,0,1.34,1.29,5.49,5.78,Yt),t(l,0,1.31,1.25,5.78,5.91,Xt);for(let u=0;u<7;u++){let f=5.91+u*.354,c=2.79-.298*u,d=5.49-.045*u;t(o*(c+d)*.5,0,(d-c)*.5,1.13,f,f+.354,Ce,.83+.04*u),t(o*(c+.21),0,.21,1.27,f,f+.354,Yt),t(o*(c+.491),1.19,.077,.099,f,f+.354,Xt),t(o*(c+.179),1.25,.117,.052,f+.057,f+.297,zt,.89),t(o*(d-.201),1.152,.217,.077,f,f+.354,ft)}let h=o*3.829;a(h,7.255,1.117,.931,.888,.086,$t,0,.074);for(let u of Oe){let f=h+u*.601;t(f,1.231,.182,.089,6.838,7.672,ft);for(let c of Oe){let d=7.255+c*.592;t(h+u*.211,1.231,.207,.089,d-.168,d+.168,ft),a(f,d,1.196,.132,.121,.074,zt,lt/8)}}a(h,7.255,1.194,.273,.273,.129,Xt,lt/8),a(h,7.255,1.323,.152,.152,.078,ft,lt/8)}t(0,0,5.27,1.29,8.388,8.62,Yt),t(0,0,5.16,1.17,8.62,9.13,$t),i(0,1.17,5.1,8.67,.4,17,Yt),t(0,0,5.31,1.32,9.13,9.31,Yt),e(9.31,3.76)}function zx({bed:n,block:t,plaque:e},i,r){let s=Math.ceil(i/.74),a=Math.min(.215,i*.1),o=(i-4*a)/s;for(let l=0;l<s+4;l++){let h=l<s?o:a,u=l<s?(l+.5)*o:s*o+(l-s+.5)*a,f=l<s?.68+(r-.68)*Math.max(0,1-l/Math.min(7,s)):.68-(l-s+1)*.18;t(0,u,.95,h*.5,n,f-.055,As),t(0,u,1.01,h*.5,f-.18,f-.035,Ce,.61);for(let c=-1;c<=1;c++){let d=Math.cos(l*31+c*7.79);t(c*.68,u,.335,h*.487,f-.04,f+.015*d,Yt,.94+.063*d)}if(!(l>=s))for(let c of Oe){if(t(c*.97,u,.12,h*.496,f-.09,f+.14,Yt),l%4)continue;let d=c*.952;t(d,u,.237,.246,f,f+.579,Ce,.93,.19,.207),t(d,u,.244,.254,f+.467,f+.54,Xt),t(d,u,.269,.274,f+.579,f+.663,Yt),t(d,u,.221,.232,f+.663,f+.758,ft,1,.124,.138),e(d,f+.287,u+.212,.101,.104,.058,$t,lt/8)}}}function Vx({block:n,stairs:t,platform:e,turn:i,draw:r,face:s},a,o){e(a,4.51,3.89,2.68,2.6,.84,4.93,Xt),t(0,1.28,5.56,2.66,.64,4.93,zt);let l=o?24:48;i(0,0,[[4.93,2.58,Yt],[5.19,2.46,$t],[5.29,2.45,ft],[5.29,0,ft]],l);let h=5.29,u=6.934;function f(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:u}function c(d,p,m){let b=lt*d/l,x=m?2.45-(p-h)*.135:1.763;return[x*Math.sin(b),p,x*Math.cos(b)]}for(let d=0;d<l;d++){let p=f(d);p>h&&(s(c(d,h,!0),c(d+1,h,!0),c(d+1,p,!0),c(d,p,!0),Ce),s(c(d+1,h,!1),c(d,h,!1),c(d,p,!1),c(d+1,p,!1),Ce,.62)),p<u&&(p!==h&&s(c(d,p,!0),c(d+1,p,!0),c(d+1,p,!1),c(d,p,!1),ft),f(d-1)===u&&s(c(d,p,!0),c(d,p,!1),c(d,u,!1),c(d,u,!0),zt),f(d+1)===u&&s(c(d+1,p,!1),c(d+1,p,!0),c(d+1,u,!0),c(d+1,u,!1),zt))}n(0,2.535,.804,.172,4.93,5.104,ft),n(0,2.362,.721,.148,5.104,5.294,ft),n(0,2.132,.957,.238,6.932,7.21,zt),i(0,0,[[5.28,.767,Ce],[6.94,.767,Ce]],l,.51);for(let d=0;d<7;d++){let p=.343*d;ot(r,[1.197*Math.sin(p),h+.181*d,1.197*Math.cos(p)],.273,.102,.493,ft,0,p)}i(0,0,[[u,0,ft],[u,2.228,Ce],[7.2,2.19,Yt],[7.21,2.39,Yt],[7.4,2.39,Xt],[7.54,2.26,Yt],[7.59,0,Yt]],l);for(let d=0;d<12;d++){let p=(d+.5)*lt/12,m=Math.sin(p),b=Math.cos(p);if(i(1.78*m,1.78*b,[[7.52,.37,Yt],[7.78,.37,$t],[7.95,.33,Ce],[9.21,.29,zt],[9.34,.36,Yt],[9.49,.38,Yt]],8),ot(r,[1.837*m,9.309,1.837*b],.404,.143,.331,ft,0,p),ot(r,[1.842*m,7.765,1.842*b],.391,.189,.356,$t,0,p),d<=1||d>=10)continue;let x=2.333*m,g=2.333*b;n(x,g,.162,.162,5.297,7.217,$t,.92,.114,.114,-.14*m,-.14*b),ot(r,[x,5.448,g],.2,.105,.238,zt,0,p)}i(0,0,[[7.56,.75,Ce],[9.44,.75,Ce]],l,.57),i(0,0,[[9.45,0,Yt],[9.45,2.29,Yt],[9.58,2.38,$t],[9.84,2.38,zt],[9.96,2.29,ft],[10.118,2.247,ft],[10.118,1.791,Ce],[10.624,1.73,Xt],[10.708,1.814,ft],[10.82,1.782,Yt],[10.82,0,Yt]],l);for(let d=0;d<24;d++){let p=d*lt/24,m=2.373*Math.sin(p),b=2.373*Math.cos(p);if(ot(r,[m,9.725,b],.181,.147,.064,ft,lt/8,p),ot(r,[m*1.023,9.725,b*1.023],.107,.091,.039,Xt,lt/8,p),d%6===0)continue;let x=.152+.092*(1+Math.cos(p*3));ot(r,[1.536*Math.sin(p),10.812+x,1.536*Math.cos(p)],.209,x,.202,Ce,0,p)}}function Hx({draw:n,block:t},e,i){let s=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,ft,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,$t,.87);let a=[[-.171,.386,vr],[-.192,.424,ft],[-.201,.47,zt],[-.185,.497,ft],[-.185,.848,zt],[-.207,.874,ft],[-.194,.914,ft],[-.13,.958,$t],[.13,.958,ft],[.194,.914,ft],[.207,.874,zt],[.185,.848,ft],[.185,.497,zt],[.201,.47,ft],[.192,.424,vr],[.171,.386,ft],[-.171,.386,ft]],o=i?24:48,l=(u,f,c,d)=>{let p=([m,b,x])=>[x*e,3.24+b*e,s-m*e];n(p(u),p(f),p(c),d)};qt(l,[0,0,0],a,o,lt/4);for(let u of Oe){let f=(c,d,p,m)=>{let b=([x,g,y])=>[x*u,g,y*u];l(b(c),b(d),b(p),m)};for(let c of Oe){let d=function(m,b,x){let g=lt*m/o,y=.673+.111*c*Math.sin(3*g)+b*(x?.034:.061),v=x?.235+.028*c*Math.cos(3*g):.181;return[y*Math.sin(g),y*Math.cos(g),v]};var h=d;let p=c>0?Xt:$t;for(let m=0;m<o;m++){let b=d(m,-1,!0),x=d(m,1,!0),g=d(m+1,1,!0),y=d(m+1,-1,!0);f(b,y,g,p),f(b,g,x,p);for(let v of Oe){let M=d(m,v,!1),S=d(m+1,v,!1);v>0?(f(M,x,g,ft),f(M,g,S,ft)):(f(M,S,y,ft),f(M,y,b,ft))}}}for(let c=0;c<6;c++){let d=(c+.5)*lt/6;qt(f,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,$t],[.224,.068,zt],[.242,.054,ft],[.242,.031,Xt],[.239,0,Xt]],i?6:10,lt/4)}}}function Gx(n){let t=(e,i,r,s)=>{let a=([o,l,h])=>[o,.947+.746*l+.666*h,.963-.666*l+.746*h];n(a(e),a(i),a(r),s)};for(let e=-5;e<=5;e++){let i=1.202*e;ot(t,[i,0,-.026],.583,.557,.054,ft),ot(t,[i,0,.034],.247,.247,.031,$t,lt/8),ot(t,[i,0,.067],.157,.157,.028,Xt,lt/8),ot(t,[i,0,.102],.087,.087,.024,zt,lt/8);for(let r of Oe)ot(t,[i+r*.271,-r*.428,.046],.259,.049,.047,Yt),ot(t,[i+r*.477,-r*.087,.044],.052,.299,.048,Yt),ot(t,[i+r*.407,r*.242,.047],.122,.058,.043,Yt)}}function Wx(n,t,e,i){let{block:r,bed:s,draw:a,plaque:o,frieze:l}=n;r(0,-.28,6.77,1.78,s,.259,As),r(0,-.26,6.81,1.85,-.176,.332,Ce,.71),r(0,-.26,6.84,1.88,.332,.426,ft),r(0,-.304,6.72,1.733,.426,1.47,Ce,.73,6.72,1.267,0,-.466),Gx(a),r(0,-.71,6.797,1.284,1.47,1.56,$t),r(0,-.71,6.837,1.307,1.56,1.68,ft),r(0,-.954,6.698,.913,1.68,4.962,Ce,.78),r(0,-.885,6.747,1.023,1.68,1.84,ft,.69,6.7,.984),r(0,-.906,6.712,.935,1.84,1.91,Xt);for(let f of Oe){let c=f*6.354;r(c,-.7,.381,1.014,1.624,4.89,Ce);for(let p of[1.91,4.499])r(c,-.703,.416,1.046,p,p+.128,$t),r(c,-.703,.448,1.088,p+.128,p+.203,Yt);let d=f*.68;r(d,.012,.049,.053,1.91,4.664,$t);for(let p of[2.043,4.403])o(d,p,.054,.116,.116,.096,Xt,lt/8)}for(let f of[1.918,4.635])r(0,.006,.68,.056,f,f+.063,$t);r(0,-.946,6.77,1.04,4.73,4.828,ft),r(0,-.946,6.823,1.097,4.828,4.91,Xt),r(0,-.955,6.788,1.022,4.91,5.26,$t,.71),l(0,.078,6.694,4.936,.291,19,ft),r(0,-.955,6.826,1.09,5.26,5.331,zt),r(0,-.955,6.89,1.134,5.331,5.45,Yt),Hx(n,i,t);let h=-e*4.51,u=e>0?6.88:6.4;r(h,-.994,1.993,1.107,5.45,5.562,$t);for(let f=-2;f<=2;f++){let c=h+f*.837;if(!(e>0&&f===0))for(let d of[-1.58,-.36])r(c,d,.182,.229,5.562,5.73,Yt),r(c,d,.141,.18,5.73,u-.139,ft,.77),r(c,d,.179,.221,u-.139,u,zt)}if(e>0&&r(h,-1.697,1.817,.212,5.561,u,Ce,.55),r(h,-.972,2.022,1.102,u,u+.159,ft),r(h,-.972,1.973,1.048,u+.159,u+.477,$t,.9,1.817,.94),r(h,-.972,1.864,.987,u+.477,u+.561,ft),l(h,.08,1.903,u+.203,.223,9,zt,e===1),e>0)for(let f=-3;f<=3;f++){let c=.112*(4-Math.abs(f));r(h+f*.49,-1.155,.189,.274,u+.561,u+.56+c,ft)}}function qx({block:n,bed:t,turn:e,world:i,draw:r,plaque:s},a,o,l){n(0,0,1.77,.79,t,.08,As),n(0,0,1.53,.59,.08,.615,As),n(0,0,1.83,.85,-.22,.112,Ce,.68,1.79,.81),n(0,0,1.78,.81,.112,.17,Yt,.82,1.68,.71),n(0,0,1.67,.7,.17,.408,$t,.42);for(let m of Oe){for(let b=-5;b<=5;b++){let x=b*.297;n(x,m*.712,.133,.019,.182,.392,ft,.86),ot(r,[x,.287,m*.741],.073,.073,.014,Xt,lt/8),ot(r,[x,.287,m*.756],.039,.039,.014,zt,lt/8)}for(let b=-2;b<=2;b++)n(m*1.68,b*.268,.019,.118,.182,.392,ft,.86),ot(r,[m*1.704,.287,b*.268],.06,.06,.014,Xt,lt/8,lt/4)}n(0,0,1.69,.71,.398,.442,Xt),n(0,0,1.7,.72,.442,.491,Yt,.86,1.75,.772),n(0,0,1.75,.772,.491,.543,ft,.94),n(0,0,1.62,.643,.543,.62,ft,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function u(m,b,x=1,g=o?10:20,y){let v=[];for(let[M,S]of b.entries()){let[w,_,A,P]=S,E=b[M-1]??S,T=b[M+1]??S,R=Math.atan2(T[1]-E[1],T[0]-E[0]),C=[];for(let I=0;I<g;I++){let L=I*lt/g,k=A*h(Math.cos(L)),D=w-k*Math.sin(R);C.push(i([D,_+.6+k*Math.cos(R),m+P*h(Math.sin(L))+(y?.(D)??0)]))}if(M){let I=E[4]??ft,L=C.map((k,D)=>{let F=A?C:v,B=F[(D+g-1)%g],N=F[(D+1)%g],U=v[D];if(!B||!N||!U)throw new Error("Missing contour point");let z=N[0]-B[0],J=N[1]-B[1],$=N[2]-B[2],nt=k[0]-U[0],at=k[1]-U[1],yt=k[2]-U[2],bt=J*yt-$*at,Et=$*nt-z*yt,Qt=z*at-J*nt,ve=Math.max(1e-9,Math.hypot(bt,Et,Qt));return[bt/ve,Et/ve,Qt/ve]});for(let k=0;k<g;k++){let D=(k+1)%g,F=v[k],B=v[D],N=C[D],U=C[k];if(!F||!B||!N||!U)throw new Error("Incomplete carving");E[2]&&a(F,B,N,I,x,L[k],L[D],L[D]),A&&a(F,N,U,I,x,L[k],L[D],L[k])}}v=C}}function f(m,b,x,g,y,v,M=ft,S=1){u(x,[[m,b-y,0,0,M],[m,b-y*.65,g*.81,v*.81,M],[m,b,g,v,M],[m,b+y*.65,g*.81,v*.81,M],[m,b+y,0,0]],S,o?8:12)}u(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,$t],[.132,.225,.26,.441,zt],[.098,.23,.278,.464,Xt],[-.022,.235,.281,.462,zt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,Xt],[-.848,.97,.212,.313,zt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let c=(m,b,x,g)=>{let y=([v,M,S])=>[-.525-.661*M+.75*S,1.514+.75*M+.661*S,-v];r(y(m),y(b),y(x),g)};for(let m of Oe){ot(c,[m*.169,.024,-.036],.137,.093,.063,Xt,-m*.17),ot(c,[m*.259,.042,-.034],.062,.124,.069,zt,-m*.17),ot(c,[m*.198,.022,.036],.069,.058,.015,$t,-m*.17);for(let b=0;b<3;b++)ot(c,[m*(.115+.041*b),-.086,.009],.018,.069-b*.011,.027,ft,m*(.11+b*.17))}qt(c,[0,0,0],[[-.09,.118,$t],[.041,.117,zt],[.057,.103,Xt],[.057,.077,ft],[.077,.046,ft],[.077,0,ft]],16,lt/4);for(let m of Oe){let b=m*.228;u(b,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,$t],[.643,.848,.2,.212,zt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,zt],[1.079,.338,.15,.166,Xt],[1.102,.248,.143,.16,zt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),f(1.245,.059,b,.287,.058,.185,$t,.7),f(1.211,.144,b,.225,.106,.166),f(1.285,.174,b,.076,.087,.175,Xt);for(let x=0;x<5;x++){let g=b+m*(.063*x-.132),y=1-x*.084;f(1.419-x*.01,.139,g,.105*y,.063*y,.041*y)}s(1.089,.892,m*.354,.08,.066,.051*m,zt,.197),u(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,zt],[-.899,.557,.176,.152,Xt],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,zt],[-.42,.447,.155,.139,Xt],[-.332,.516,.154,.135,zt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),f(-.124,.636,m*.416,.148,.117,.096);for(let x=0;x<4;x++){let g=.574+.05*x,y=.108+.014*x;u(m*(.414+.017*x),[[-.201,g-.044,0,0],[-.137,g-.018,.039,.05],[-.063,g,.033,.05],[.013,g+.004,.033,.045],[y-.039,g+.008,.03,.041],[y-.011,g+.009,.025,.033],[y,g+.008,0,0]],1,o?8:12,v=>-m*1.69*(v-.016)**2)}u(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),qt(r,[-.378,1.076,m*.521],[[-.026,.074,$t],[.026,.07,zt],[.036,.048,Xt],[.036,0,Xt]],10,m*lt/4),qt(r,[.04,.853,m*.453],[[-.016,.099,$t],[.026,.103,zt],[.038,.078,Xt],[.05,.049,ft],[.05,0,ft]],12,m*lt/4)}if(e(.021,0,[[1.069,0,ft],[1.069,.214,ft],[1.117,.248,$t],[1.154,.278,ft],[1.246,.393,zt],[1.267,.414,$t],[1.31,.443,Xt],[1.337,.458,ft],[1.386,.467,zt],[1.404,.451,ft],[1.404,.392,ft],[1.37,.37,ft],[1.267,.196,ft],[1.267,0,ft]],o?24:48,.91),l>0){let m=1.267+.128*l/100,b=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,b+.001,fp],[m,0,fp]],o?24:48)}let d=-.906;u(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,o?16:32);for(let m of Oe){let y=function(v,M,S,w,_,A,P,E=1){let T=[];for(let R of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let C=1-Math.abs(R)**2;T.push([x+M*R,v+.013*R*m+A*C,S*C**.58,_*C**.49,P])}u(w,T,E,o?8:12,g)};var p=y;f(d+m*.276,1.274,.037,.085,.153,.095);let b=d+m*.307;s(b,1.823,.078,.084,.155,.046,$t,0,.09),qt(r,[b,1.83,.113],[[-.047,.118,ft],[.041,.118,zt],[.063,.109,Xt],[.077,.085,Xt],[.077,.063,ft],[.068,.054,vr],[.048,.046,vr],[.048,.023,zt],[.061,.018,zt],[.061,0,zt]],o?12:24,lt/4);let x=d+m*.122,g=v=>-1.04*(v-d)**2;y(1.264,.118,.069,.236,.066,.002,ft),y(1.334,.111,.043,.275,.025,.001,vr,.65),y(1.334,.094,.029,.283,.022,.001,Nx,.68),y(1.334,.036,.027,.303,.006,0,vr,.97),y(1.349,.128,.039,.274,.053,.037,ft),y(1.327,.115,.022,.272,.036,-.025,ft),f(d+m*.053,1.233,.296,.045,.038,.046),f(d+m*.047,1.215,.327,.024,.012,.019,vr,.66)}u(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),f(d,1.133,.277,.113,.019,.024,vr,.76),u(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),u(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),u(0,[[d,1.423,0,0],[d,1.423,.308,.31,zt],[d,1.456,.322,.326,$t],[d,1.597,.321,.327,Xt],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,o?16:32);for(let m=-2;m<=2;m++){let b=d+m*.116,x=.321-.013*m*m,g=m===0?.092:.062;qt(r,[b,2.127,x],[[-.029,g,zt],[.029,g,ft],[.041,g*.82,Xt],[.041,g*.52,Xt],[.035,0,Xt]],6,lt/4)}for(let m of Oe)for(let b=-2;b<=2;b++)f(d+m*(.316-.009*b*b),1.52,.108*b,.027,.062,.039,ft)}function dp(n,t,e){let i=Math.round(n.terraceLevels);if(n.oreForge){let a=n.oreForge;if(lp(ji(t,n,-.72,-.92,a),e),hp(ji(t,n,...od(a),a,sd),e),n.tideWheel){let[o,,l]=xa(n);up(ji(t,n,o,l,n.tideWheel,ba(n)),n.tideDraft)}}let r=-.72-7.65*n.terraceSpread*Math.max(.8,n.rainTemple),s=.398;if(n.rainTemple){let a=ji(t,n,r,-4.32,n.rainTemple,s);Ux(a,i),xs(t,"lintel",(o,l,h)=>a.world([o,9.154-h,.981+l]))}if(n.twinShrines){let a=n.riverEnabled?23.5:2.2;Bx(ji(t,n,-.72,-a-7.75*n.twinShrines,n.twinShrines),i)}if(n.stoneGateway){let a=ji(t,n,-.72,-1.39,n.stoneGateway);Ox(a),Lf(t,(o,l,h)=>a.world([3.266+o,3.36+l,1.113+h]),e)}if(n.causeway){let a=4.42*n.rainTemple,o=a?r+Math.sin(s)*a:-6.28,l=a?-4.32+Math.cos(s)*a:.42;zx(ji(t,n,o,l,1,.57),n.causeway,Math.max(.84,2.24*n.rainTemple))}if(n.roundLookout){let a=-.72+7.05*n.terraceSpread*Math.max(.8,n.roundLookout);Vx(ji(t,n,a,-3.51,n.roundLookout,-.59),i,e)}if(n.courtWalls)for(let a of Oe){let o=-.72+a*4.75*n.terraceSpread,l=ji(t,n,o,5.03,n.courtWalls,-a*lt/4);Wx(l,e,a,n.courtRing),a===1&&xs(t,"brow",(h,u,f)=>l.world([-4.51+h,7.194+u,.086+f]))}n.chacMool&&qx(ji(t,n,-.72,3.31,n.chacMool,n.chacYaw*lt/360),t,e,n.chacWater)}var mp=[[0,1],[1,2],[2,3],[3,0]],Rh=0,Ts=4,qn=5,Xx=6,Zr=12,Ui=25,ye=26,Jr=27,ge=126,Ps=127,oc=-.72,Zi=[-1,1];function wn(n,[t,e,i],r=0,s=1){let a=Math.cos(r)*s,o=Math.sin(r)*s,l=([h,u,f])=>[t+a*h+o*f,e+s*u,i+a*f-o*h];return(h,u,f,c)=>n(l(h),l(u),l(f),c)}function mn(n,t,e,i,r,s){ot(n,[0,(r+i)/2,0],t,(r-i)/2,e,s);let a=r-.004;Ye(n,[-t,a,e],[t,a,e],[t,a,-e],[-t,a,-e],Rh)}function jr(n,t,e,i,r,s,a){qt(n,t,[[-r,e-i,s],[-r,e,s],[r,e,s],[r,e-i,s],[-r,e-i,s]],a,Math.PI/2)}function sc(n,t,e,i,r,s,a,o){let l=(c,d,p)=>[Math.sin(c)*d,Math.cos(c)*d,s+p],h=c=>[l(t,i,c),l(e,i,c),l(e,r,c),l(t,r,c)],u=h(a),f=h(-a);Ye(n,u[0],u[1],u[2],u[3],o),Ye(n,f[3],f[2],f[1],f[0],o);for(let[c,d]of mp)Ye(n,u[d],u[c],f[c],f[d],o)}function Eh(n,t,e,i,r){let s=wn(n,t,0,e);if(qt(s,[0,0,0],[[-.31,.93,ye],[.04,1,ge],[.17,.91,ye],[.17,.75,ge],[.21,.68,i],[.39,.47,i],[.45,0,i]],r?8:16,Math.PI/2),!r)for(let o=0;o<4;o++){let l=o*lt/4;ot(s,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,ge,l)}}function Ch(n,t,e,i){let r=wn(n,t,0,e);if(qt(r,[0,0,0],[[0,.34,Ui],[.12,.33,ge],[.18,.23,Ps],[.52,.185,ye],[.54,.26,ge],[.71,.11,ye],[.91,0,ye]],i?6:10),!i){for(let s=0;s<6;s++){let a=s*lt/6;ot(r,[.206*Math.sin(a),.35,.206*Math.cos(a)],.018,.187,.022,ye,0,a)}qt(r,[0,.27,0],[[0,.223,ge],[.032,.22,ge]],10)}}function Yx(n,t,e,i){let r=e*4.37;for(let o of Zi){let l=wn(n,[o*4.42,0,0]);mn(l,1.29,1.25,t,.36,Ui),mn(l,1.19,1.17,.36,.66,qn),mn(l,.96,.89,.66,.66+r,Ts);let h=wn(l,[0,.66+r,0]);for(let c of Zi)ot(l,[c*.805,.66+r/2,.937],.09,r/2,.117,Zr),ot(l,[c*.805,.66+r/2,1.06],.022,r/2,.014,ge),ot(h,[0,-.12,c*.957],1.09,.137,.097,ye);ot(h,[0,0,0],1.17,.084,1.19,qn),ot(h,[0,.128,0],1.04,.047,1.13,ge);let u=wn(h,[o*.765,.17,0]),f=o<0?2.85:1.73;ot(u,[0,.18,0],.71,.18,.82,Ui);for(let c of Zi)ot(u,[c*.405,.33+f/2,0],.165,f/2,.66,Ts),ot(u,[c*.405,.33+f/2,.68],.084,f/2,.056,Zr),i||ot(u,[c*.405,.33+f/2,.743],.018,f/2,.012,ge);if(ot(u,[0,f+.44,0],.74,.125,.89,qn),ot(u,[0,f+.65,0],.58,.092,.68,ye),Ch(u,[0,f+.72,0],.98,i),!i)for(let c=0;c<9;c++){let d=c%4===1?Jr:ge;ot(h,[(c-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let s=wn(n,[0,.826+r,0]),a=Math.PI/35;for(let o=-17;o<=17;o++){let l=o*a,h=l-a*.5,u=l+a*.5,f=.83+(o%4===0?.068:.007*Math.sin(3*o)),c=o%4===0;sc(s,h,u,3.49,c?4.52:4.28+.049*Math.sin(7*o),0,f,c?qn:Ts),sc(s,h,u,3.54,3.82,f,.05,Zr),i||(sc(s,h,u,3.79,3.86,f+.065,.034,ge),sc(s,h+.006,u-.006,3.62,3.69,f+.057,.023,c?Jr:ye),c&&ot(s,[4.085*Math.sin(l),4.085*Math.cos(l),f+.03],.123,.123,.054,ge,l+Math.PI/4))}if(jr(s,[0,4.18,.978],.65,.21,.164,ye,i?14:32),Eh(s,[0,4.18,1.134],.537,Ps,i),!i)for(let o=0;o<16;o++){let l=o*lt/16;ot(s,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,o%2?.102:.19,.047,ge,l)}}function jx(n,t,e,i){for(let r of Zi){let s=wn(n,[oc+r*5.83,0,.29]),a=2.24,o=r>0||e>2;for(let l=0;l<=e;l++){let h=wn(s,[0,0,l*a]),u=l===e&&o,f=u?1.14+.28*r:3.97+.44*r;if(mn(h,.72,.67,t,.26,Ui),mn(h,.57,.57,.26,.54,qn),mn(h,.374,.38,.54,f,Ts),u){ot(h,[.04,f,.026],.335,.108,.351,qn,-.19);continue}if(ot(h,[0,f-.21,0],.452,.086,.45,ye),ot(h,[0,f-.034,0],.527,.11,.534,qn),l===e||l===e-1&&o){Ch(h,[0,f+.07,0],.84,i);continue}if(ot(h,[0,f+.238,a/2],.483,.171,a/2,Ts),ot(h,[0,f+.476,a/2],.555,.071,a/2,Ui),ot(h,[-.49*r,f+.224,a/2],.051,.075,a/2,Zr),!i){for(let c of Zi)ot(h,[-.38*r,f/2+.21,.261*c],.048,(f-.71)/2,.059,qn);for(let c=0;c<6;c++)ot(h,[-.546*r,f+.224,(c+.5)*a/6],.016,.051,.051,c%3?ge:Ps)}}}}function Zx(n,t,e,i,r){let s=wn(n,[oc+e*4.28,0,1.31],-.67*e);mn(s,.88,.93,t,.45,Ui),mn(s,.73,.8,.45,1.21,Ts),mn(s,.84,.89,1.21,1.36,ye),mn(s,.78,.83,1.36,1.57,qn);let a=wn(s,[0,1.57,0],0,i),o=(u,[f,c,d],p,m=0)=>{let b=wn(a,u),x=([g,y,v])=>[g*f,y*c,v*d+y*m];Fa((g,y,v,M)=>b(x(g),x(y),x(v),M),[0,0,0],1,p,r?6:10)};o([0,.25,-.12],[.46,.286,.66],Ui),o([0,.923,-.135],[.525,.744,.811],qn,.35),o([0,1.77,.335],[.215,.858,.254],Xx,.132),o([0,2.504,.515],[.316,.289,.39],Zr,.054),qt(a,[0,2.693,.538],[[0,.258,ye],[.079,.284,ge],[.124,.176,ye],[.39,0,ye]],8);for(let u of Zi)if(o([u*.27,2.551,.672],[.061,.1,.103],ge),o([u*.301,2.552,.696],[.042,.064,.061],Jr),o([u*.445,.848,-.237],[.181,.506,.769],Zr,.467),!r)for(let f=0;f<7;f++){let c=u*(.61-.009*(f-3)**2),d=.762+.077*f;ie(a,[c,d+.183,.256-.033*f],[c*.897,d-.39,-.587-.051*f],.041,f%3===0?ge:ye)}qt(a,[0,2.12,.381],[[-.134,.236,ge],[-.11,.246,ye],[.048,.227,ge],[.073,.224,ge]],10);let l=r?4:9,h=(u,f)=>{let c=u/l,d=.128*(1-c),p=f*lt/8;return[d*Math.sin(p),2.484-.723*c*c+d*Math.cos(p),.798+1.12*c-.283*c*c]};for(let u=0;u<l;u++)for(let f=0;f<8;f++){let c=u===0||u===l-1?ge:ye;a(h(u,f),h(u+1,f),h(u,f+1),c),u<l-1&&a(h(u,f+1),h(u+1,f),h(u+1,f+1),c)}}function Jx(n,t,e,i){let r=wn(n,[-4.935,0,2.454]);mn(r,.98,.56,t,1.523,Ts),mn(r,1.025,.56,1.523,1.662,qn);for(let l of Zi)ot(r,[l*.887,1.664,0],.038,.006,.56,ge),ot(r,[l*.755,1.664,0],.018,.006,.56,ye);let s=wn(n,[1.13,0,3.014]),a=(l,h,u)=>[-h*Math.cos(l*.059),u,h*Math.sin(l*.059)],o=(l,h,u,f,c,d)=>{let p=x=>[a(l,h,x),a(l+1,h,x),a(l+1,h+c,x),a(l,h+c,x)],m=p(u),b=p(f);Ye(s,m[3],m[2],m[1],m[0],d);for(let[x,g]of mp)Ye(s,m[x],m[g],b[g],b[x],d);if(f===t){let x=p(u-.004);Ye(s,x[3],x[2],x[1],x[0],Rh)}};for(let l=0;l<e;l++){let h=1.662-.152*l,u=l<3?2.05:1.75+.074*Math.cos(6*l);if(o(l,5.04,h,t,u,l%4?qn:Ui),!i&&l%4===0){let f=(l+.5)*.059,c=5.04+.5*u;ot(s,a(l+.5,c,h+.003),.107,.006,.107,ge,0,Math.PI/4+f),ot(s,a(l+.5,c,h+.012),.071,.005,.071,Zr,0,Math.PI/4+f)}if(!i||l%4===0)for(let f of[5.14,4.864+u])o(l,f,h+.009,h-.025,.076,l%4?ye:Jr)}}function pp(n,t,e,i){let r=wn(n,[oc+1.92*e,0,4.86],-.29*e);mn(r,.425,.41,t,-.37,Ui),mn(r,.268,.211,-.37,1.645,qn),mn(r,.31,.256,1.645,1.753,ye),ot(r,[0,.691,.213],.198,.903,.031,ye);for(let s of Zi)ot(r,[.19*s,.691,.249],.013,.91,.016,ge);for(let s=0;s<=14;s++){let a=s%5===0,o=a?.158:.082;ot(r,[o-.158,s/10,.248],o,a?.021:.012,.014,a?Jr:Ps),!i&&s>0&&s%5===0&&ot(r,[0,s/10,.282],.044,.044,.022,ge,Math.PI/4)}Ch(r,[0,1.752,0],.768,i)}function Kx(n,t,e,i){let r=wn(n,[3.026,0,3.923],-.481);mn(r,1.05,.7,t,.28,Ui),mn(r,.886,.614,.28,.503,qn),mn(r,.566,.402,.503,.805,ye);let s=wn(r,[0,.804+1.37*e,0],0,e),a=[0,0,0],o=(h,u,f)=>[Math.sin(h)*u,Math.cos(h)*u,f],l=i?28:64;jr(s,a,1.51,.224,.118,ye,l),jr(s,[0,0,.125],1.524,.048,.033,ge,l),jr(s,[0,0,.131],1.31,.039,.022,Jr,l),jr(s,a,.972,.063,.062,ge,l),jr(s,a,.377,.076,.073,ye,l/2),i||jr(s,[0,0,.077],.914,.026,.019,ye,l);for(let h=0;h<48;h++){let u=h%6===0,f=h*lt/48;if((u||!i)&&ot(s,o(f,1.395,.138),u?.041:.017,u?.092:.043,.028,u?Ps:ge,f),!u)continue;let c=o(f,h%12===0?1.346:.968,.02),d=o(f,.28,.137),p=o(f-.371,.315,.019),m=o(f+.371,.315,.019);if(s(p,d,c,ge),s(d,m,c,ye),s(m,p,c,Ui),h%12===0&&Eh(s,o(f,.956,.107),.127,Ps,i),!i){let b=f+lt/16,x=o(b,1.122,.031);jr(s,x,.168,.034,.045,ye,12),ot(s,o(b,1.122,.116),.115,.115,.029,ge,b+Math.PI/4),ot(s,o(b,1.122,.154),.07,.07,.019,Zr,b+Math.PI/4),ot(s,o(b,1.122,.182),.034,.034,.016,Ps,b+Math.PI/4)}}Eh(s,[0,0,.193],.374,Jr,i);for(let h of Zi)ie(s,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,ye),i||Fa(s,[h*1.492,0,0],.134,ge,8)}function gp(n,t,e){if(!(n.relicGate||n.relicBays||n.relicIbis||n.relicSteps||n.relicGauge||n.relicDial))return 0;let i=(o,l,h,u)=>{u===Rh?t(o,l,h,4,.72):t(o,l,h,6+u%100/256,u===ye||u===Jr?.38:1)},r=-n.depth-.23;if(n.relicGate&&Yx(wn(i,[oc,0,-1.034]),r,n.relicGate,e),n.relicBays&&jx(i,r,n.relicBays,e),n.relicIbis)for(let o of Zi)Zx(i,r,o,n.relicIbis,e);let s=0,a=(o,l,h,u)=>{s+=3,i(o,l,h,u)};return n.relicSteps&&Jx(a,r,n.relicSteps,e),n.relicGauge&&pp(a,r,1,e),n.relicGauge>1&&pp(a,r,-1,e),n.relicDial&&Kx(a,r,n.relicDial,e),s}var Ih=6,Co=6.125,bp=6.25,$x=6.375,Qx=6.4375,{sin:ty,cos:ey,max:ac,min:xp,hypot:ny,floor:lc,round:yp,imul:cc,PI:iy}=Math;function Ji(n,t,e){let i=cc(n,374761393)^cc(t,668265263)^cc(e,1274126177);return i=cc(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function Lh(n,t,e){let i=lc(n),r=lc(t),s=n-i,a=t-r,o=s*s*(3-2*s),l=a*a*(3-2*a);return(1-l)*((1-o)*Ji(i,r,e)+o*Ji(i+1,r,e))+l*((1-o)*Ji(i,r+1,e)+o*Ji(i+1,r+1,e))}function Mp(n,t,e){let i=(l,h,u,f,c,d,p=[1,1,1,1])=>{t(l,h,u,c,[p[0],p[1],p[2]],d),t(l,u,f,c,[p[0],p[2],p[3]],d)};function r(l,h,u,f){let c=f*n.monumentHeight,d=.78*f,p=c/n.tiers,m=d/n.tiers,b=xp(1,ac(.35,(28-n.tiers)/11)),x=n.tiers-ac(1,yp(n.tiers*.069)),g=e||n.tiers<12?10:18,y=n.tiers<12?.07:0,v=b>.4?64:0,M=[[-n.depth-.2,d,0],[0,d,0]];for(let _=1;_<=x;_++){let A=p*_,P=d-m*(_-b);y&&M.push([A-y,P,128*_]),M.push([A,P-y,128*_+(y&&v)],[A,d-m*_,128*_+v])}let S=d-m*x,w=p*x;for(let _=0;_<4;_++){let A=.54+_*iy/2,P=ty(A),E=ey(A),T=(U,z,J)=>[h+P*J+E*U,z,u+E*J-P*U];t([h,.05,u],T(-d,.05,d),T(d,.05,d),4,.8),t(T(-S,w,S),T(S,w,S),[h,c,u],bp,1);let R=(U,z,J,$)=>{if($<=0||U===M.length-1)return 0;let nt=z%g===0,at=yp($/p);if(nt)return .1+.9*Ji(at,l+(_+z/g)%4,5)**3;let yt=l+_;return .07*Ji(at,z,yt)+.12*Lh(J*1.7,$*1.3,yt)+1.3*ac(0,Lh(J*.5,$*.36,yt+40)-.6)},C=[];if(M.forEach(([U,z,J],$)=>{let nt=Array.from({length:g+1},(at,yt)=>{let bt=ac(.7*z,z-.45),Et=yt===0?-z:yt===g?z:bt*(2*(yt-1)/(g-2)-1),Qt=R($,yt,Et,U);return{p:T(Et,U,z),d:$?lc(512*xp(Qt,C[yt].d+U-M[$-1][0]))/512:0}});for(let at=0;$&&at<g;at++){let yt=[C[at],C[at+1],nt[at+1],nt[at]],[bt,Et,Qt,ve]=yt.map(({p:G,d:Y})=>[G[0],G[1]-.5*Y,G[2]]),le=[Qt[0]-bt[0],Qt[1]-bt[1],Qt[2]-bt[2]],O=[ve[0]-Et[0],ve[1]-Et[1],ve[2]-Et[2]],H=!v&&U===M[$-1][0]?[P*c,d,E*c]:[le[1]*O[2]-le[2]*O[1],le[2]*O[0]-le[0]*O[2],le[0]*O[1]-le[1]*O[0]],j=ny(...H)||1,Q=yt.map(({d:G},Y)=>1+G+2*(J+2*at+(Y>1?1:0)));i(yt[0].p,yt[1].p,yt[2].p,yt[3].p,Qx,[H[0]/j,H[1]/j,H[2]/j],Q)}C=nt}),f<19||n.tiers<25)continue;let I=[.88,.88,.88,.88],L=26,k=.2,D=w+.03,F=S-.06,B=(U,z,J=0)=>{let $=d*(1-z/c)+m*b+.04;return T(U*$,z,$-J)},N=U=>c*.74+.17*lc(12*Lh(U*.21,_,l)+2*Ji(U,_,l));for(let U=0;U<L;U++){let z=2*U/L-1,J=2*(U+1)/L-1,$=N(U);i(B(z,$),B(J,$),B(J,D),B(z,D),Co,void 0,I),i(B(z,D),B(J,D),T(J*F,D,F),T(z*F,D,F),Co,void 0,I),i(B(z,$,k),B(J,$,k),B(J,$),B(z,$),Co,[0,-1,0],I);let nt=U?N(U-1):$,at=nt>$?-1:1;nt!==$&&i(B(z,$),B(z,nt),B(z,nt,k),B(z,$,k),Co,[at*E,0,-at*P],I)}}}r(10,-8.8*n.monumentSpacing,-17.8,14.1),r(20,9.4*n.monumentSpacing,-14,11.25),r(30,1.1*n.monumentSpacing,-32,19.1);function s(l,h,u,...f){let c=([x,g,y])=>[[l-g,x,h+y],[l+g,x,h+y],[l+g,x,h-y],[l-g,x,h-y]];for(let x=1;x<f.length;x++){let g=c(f[x-1]),y=c(f[x]);for(let v=0;v<4;v++)i(g[v],g[(v+1)%4],y[(v+1)%4],y[v],u)}let[d,p,m,b]=c(f.at(-1));i(d,p,m,b,u)}function a(l,h,u,f,c){i([l-u,c,h+f],[l+u,c,h+f],[l+u,c,h-f],[l-u,c,h-f],4,void 0,[.9,.9,.9,.9])}let o=-n.depth-.1;for(let l of[-1,1]){let h=-.72+l*6.04,u=-4.15;s(h,u,Co,[o,1.06,1.12],[4.63,.933,.986]),a(h,u,.92,.97,4.62),l===1&&xs(t,"ship",(f,c,d)=>{let p=4.04+c,m=1-.12*((p+n.depth+.1)/(4.73+n.depth));return[h+f,p,u+1.12*m+d]}),s(h,u,Ih,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),s(h,u,Ih,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),s(h,u,$x,[5.21,.28,.28],[8.02,.185,.185]),s(h,u,bp,[8.02,.185,.185],[8.64,.002,.002]);for(let f=0;f<5;f++){let c=h+l*(1.68+f*1.43),d=4.18-f*.58+.22*Ji(f,l,7);s(c,-4.4,Co,[o,.72,1.21],[d,.72,1.17]),a(c,-4.4,.69,1.16,d-.01);let p=d+.14+.05*Ji(f,0,l),m=1.23+.05*Ji(0,f,9);s(c,-4.4,Ih,[d,.68,1.15],[d,.76,m],[p,.75,m-.02])}}}var Nn=[-1,1],hc=0,Rs=32,gn=33,Cs=34,Dt=35,on=36,ue=37,Es=38,ry=39,Dh=41,Lo=44,Na=45,uc=46,_p=47,sy=48,oy=49,ay=50,Io=53,Sr=54,vp=55,cy=95,kh=96,Sp=97;function Is({box:n,preview:t},e,i,r,s,a){let o=Math.ceil(2*s/1.45);for(let l=0;l<=o;l++){let h=s*(l*2/o-1);n(e+(a?0:h),i+.5,r+(a?h:0),.026,.51,.026,Dt)}for(let l of[.51,1.02])t&&l<1||n(e,i+l,r,a?.025:s,.026,a?s:.025,l>1?ue:Dt)}function Fh({box:n,rod:t,preview:e},i,r,s,a){let o=(l,h,u=0)=>[i+a*l,r+h,s+u];for(let l of Nn){let h=o(.049*l,.094,.14*l);n(...h,.152,.09,.074,Sr);let u=o(-.053,.57,l*.097);t(h,u,.071,Dt,6),t(u,o(.042,.915,l*.09),.094,Dt,6);let f=o(.02,1.117,l*.229);t(o(.039,1.361,l*.186),f,.079,kh,6),e||t(o(.029,1.273,l*.202),o(.026,1.224,l*.211),.084,Sp,6),t(f,o(-.223,1.126,.093*l),.068,Dt,6,!0)}n(...o(.025,1.157),.139,.274,.174,kh,.112,.21),n(...o(.018,1.196),.14,.034,.202,Sp),n(...o(.19,1.17),.061,.196,.128,Dt),t(o(0,1.386),o(-.043,1.627),.117,Sr,8,!0),t(o(-.034,1.609),o(-.043,1.728),.148,kh,8,!0),t(o(-.061,1.589),o(-.061,1.621),.157,ue,8),e||n(...o(-.163,1.547),.023,.038,.096,Lo)}function ly(n,t){let{box:e,rod:i,light:r,preview:s}=n,a=6.48+t.citySluice,o=a+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,hc),e(-.72,3.1,-3.341,2.72,3.2,.105,gn),e(-.72,6.295,-3.63,2.72,.119,.39,Dt),e(-.72,6.417,-3.284,2.75,.024,.103,ue),e(-.72,6.156,-3.291,2.47,.042,.036,vp),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,Dt),e(-.72,(o+6.09)/2,-5.73,2.86,(o-6.09)/2,.26,Sr),e(-.72,o-.14,-4.56,2.82,.13,1.19,Dt),e(-.72,6.57,-5.392,1.89,.061,.048,vp);for(let u=-7;u<=7;u++)e(-.72+.259*u,(o+6.21)*.5,-5.239,.028,(o-6.21)*.5,.048,Dt)}for(let u=-3;u<=3;u++)e(-.72+u*.68,3.06,-3.239,.049,3.11,.051,Dt),s||e(-.72+u*.68,1.21,-3.163,.079,.058,.036,on);for(let u of[.46,2.37,4.28])e(-.72,u,-3.196,2.33,.043,.031,Dt);e(-.72,a+.372,-3.98,2.53,.37,.135,gn),e(-.72,a+.078,-3.818,2.53,.08,.069,Dt),e(-.72,a+.647,-3.805,2.53,.069,.053,ue);for(let u=-3;u<=3;u++)e(-.72+u*.71,a+.355,-3.782,.028,.28,.064,Dt);for(let u of Nn){let f=_=>-.72+u*_,c=u<0?Lo:Na,d=f(2.56),p=f(t.cityChannel),m=(h-2.37)*.5,b=f(2.37+m);e(b,3,-3.44,m,3.34,.51,Rs),e(b,(o+5.84)/2,-4.53,m,(o-5.84)/2,1.27,gn),e(1.18*u,.106,.49,.124,.312,.51,cy),e(d,(o-.27)/2,-2.9,.429,(o+.27)/2,.419,Rs,.342,.286),e(d,o-.048,-2.85,.455,.138,.451,Dt),e(d,3.24,-2.44,.284,2.93,.123,Dt),e(d,3.13,-2.28,.194,2.49,.057,Sr),r(d,3.15,-2.215,.053,2.39,c);for(let _ of Nn)e(d+.235*_,3.21,-2.298,.033,2.83,.051,ue);for(let _=0;_<7;_++){let A=.54+_*.843;e(d,A,-2.199,.291,.046,.064,on),s||(e(d+u*.233,A,-2.121,.042,.042,.018,ue),e(d-u*.229,A,-2.12,.041,.043,.017,ue))}e(d,6.869,-2.451,.312,.602,.127,gn),r(d,6.79,-2.27,.099,.241,_p);let x=f(1.57);i([x,a+.211,-3.643],[x,o+.13,-3.643],.081,ue,8),i([x,a+.436,-3.643],[x,o-.131,-3.643],.141,on,10,!0),e(x,a+.28,-3.637,.123,.092,.148,Dt),r(f(.804),a+.053,-3.721,.594,.036,c),e(f(1.986),a+.075,-3.712,.411,.081,.054,Es);let g=(t.cityChannel-2.65)*.5+.68;e(f(2.37+g),6.096,-2.477,g,.113,.659,Cs),Is(n,f(2.62+g),6.206,-1.892,g-.233,!1);let y=p+u*.37,v=a+2.2+u*.48,M=_=>[y,_,-4.41];i(M(o-.36),M(o+.216),.422,Dt,12,!0),i(M(o+.148),M(o+.204),.439,ue,12),i(M(o-.23),M(v-.06),.337,on,s?9:15),i(M(v-.45),M(v-.248),.367,c,12),i(M(v-.245),M(v),.397,Dt,12,!0),i(M(v),M(v+.013),.304,Sr,12,!0),e(y+u*.59,o+.495,-4.51,.328,.497,.486,Io);let S=Math.ceil((o-6.21)/.31),w=f(3.203);for(let _ of Nn)e(w+_*.231,(o+6.788)*.5,-2.666,.024,(o-5.622)*.5,.035,ue);for(let _=0;_<S;_++)e(w,6.307+_*(o-6.255)/S,-2.65,.243,.021,.031,ue)}e(-.72,o-.131,-3.314,h,.131,.779,Dt),e(-.72,o-.151,-2.523,2.23,.12,.057,gn),e(-.72,o-.261,-2.453,2.13,.032,.067,ue),Is(n,-.72,o,-2.609,2.886,!1),t.cityWorks>.82&&Fh(n,-.72+1.79,o,-3.015,1)}function hy({rod:n,box:t,preview:e},i,r){let s=Math.round(i.cityPipes);if(!s)return;let a=7.51+i.citySluice;for(let l=0;l<s;l++){let h=-.72+r*(3.227+l*.404),u=l%2?.117:.168,f=5.55-.283*l,c=(m,b=-2.044)=>[h,m,b];n(c(-.29),c(f-.34),u,on,e?6:10);let d=m=>c(f-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)n(d(m/p),d((m+1)/p),u,on,e?6:10);n(d(1),c(f,-3.04),u,on,e?6:10);for(let m of[.45,1.86,3.36,f-.57])n(c(m-.06),c(m+.06),u+.034,ue,8,!0);if(l===0){let m=[h,2.51,-1.51];n(c(2.51),m,.079,ue,8,!0);let b=g=>[h+.312*Math.cos(g),2.51+.312*Math.sin(g),-1.507],x=e?8:16;for(let g=0;g<x;g++){let y=g*2*Math.PI/x,v=b(y);n(v,b((g+1)*2*Math.PI/x),.035,on,5),g%(x/4)===0&&n(m,v,.024,ue,4)}}e||(n(c(f,-2.85),c(f,-2.742),u+.054,Es,10,!0),n(c(.58),c(.78),u+.011,Dt,8))}for(let l of[.45,1.86,3.36]){let h=-.72+r*(3.228+(s-1)*.202);t(h,l,-1.813,s*.207,.054,.051,Dt);for(let u of Nn)t(h+u*(s*.206),l,-2.386,.042,.047,.566,Dt)}let o=-.72+r*(i.cityChannel+1.05);t(o,a+.041,-3.285,.96,.088,.521,Cs),t(o,a+.537,-3.061,.54,.41,.387,Io),t(o,a+.984,-3.061,.567,.059,.397,ue)}function uy(n,t,e,i,r){let{box:s,rod:a,preview:o}=n,l=-.72+e*t.cityChannel,h=T=>l+e*T,u=t.outfallHeight,f=.5*t.outfallWidth,c=u-f-.113,d=u-f>r+.28,p=e===-1?Lo:Na,m=h(2.49),b=T=>[m,T,i];s(h(.824),c,i,1.001,.098,f+.182,Dt),s(h(.791),c+.095,i,.925,.034,f+.162,gn),s(h(-.188),c,i,.041,.072,f+.169,Es),s(h(-.183),u+f+.11,i,.091,.072,.131,_p),a([h(-.435),u,i],[h(-.368),u,i],f+.061,p,o?10:18,!0);let x=h(.258),g=u+f+.29;a([x,u+f,i],[x,g,i],.046,ue,6),a([x,g,i-.092],[x,g,i+.084],.167,Dt,12,!0),a([x,g,i+.085],[x,g,i+.091],.131,uc,12,!0),o||a([x,g,i+.102],[x+.055,g+.087,i+.102],.017,Sr,5,!0);for(let T of Nn){let R=i+T*(f+.13);c>.67&&a([h(-.07),c-.037,R],[h(1.16),Math.max(.32,c-.88),R],.058,ue,5),s(h(.59),c-.078,R,.752,.081,.051,on)}if(!d){if(u+f+.091>r){let T=(u+f+.29-r)/2;s(m,r+T,i,.782,T,f+.178,gn),s(m,r+T*2,i,.842,.065,f+.216,Dt)}return}let y=Math.max(r+.16,u-f-1.31),v=u-r>2.4,M=u+f+(v?2.27:1.57),S=y-.167;if(S>r){let T=Math.max(1,Math.ceil((S-r)/2.42));for(let R of Nn){let C=i+.779*R;for(let I of[.264,1.73,3.27])s(h(I),(S+r)/2,C,.112,(S-r)/2,.102,Dt),s(h(I),r+.119,C,.204,.142,.2,ue);for(let I=0;I<T;I++){let L=r+(S-r)*I/T,k=r+(S-r)*(I+1)/T;s(h(1.774),L,C,1.638,.104,.125,Dt);for(let D of[0,1.49])a([h(.26+D),L,C],[h(1.744+D),k,C],.072,ue,4),o||a([h(.26+D),k,C],[h(1.744+D),L,C],.06,on,4)}}a([h(1.11),r-.08,i],[h(1.11),c,i],.227,on,10),a([h(1.11),c-.21,i],[h(1.11),c+.08,i],.276,ue,10,!0)}if(s(h(1.896),y-.116,i,1.918,.117,1.024,Dt),s(h(1.897),y-.132,i+1.022,1.851,.063,.029,ue),s(h(.633),y-.134,i+1.071,.373,.054,.028,p),s(h(1.31),c-.158,i,.894,.075,f+.15,Dt),c-y>.14)for(let T of Nn)s(h(.637),(y+c)/2,i+T*(f+.129),.084,(c-y)/2,.074,Dt);let w=o?12:20,_=v&&t.outfallCount<=2?1.254:.881,A=M-(v?.728:.461),P=(T,R,C)=>[m+Math.sin(C*2*Math.PI/w)*_*R,T,i+Math.cos(C*2*Math.PI/w)*_*R],E=[[y,.79,Dt],[y+.224,1,gn],[A,1,on],[A+.158,.947,gn],[M-.091,.64,ue],[M,.43,Dt]];for(let[T,[R,C,I]]of E.entries()){let L=E[T+1];if(!L)break;let[k,D]=L;for(let F=0;F<w;F++)n.face(P(R,C,F),P(R,C,F+1),P(k,D,F+1),P(k,D,F),I),!o&&T===1&&a(P(R,1,F),P(k,1,F),.039,Dt,5)}a(b(M-.049),b(M+.024),.53*_,Dt,w,!0);for(let T of[y+.11,u+f+.202,A])a(b(T-.069),b(T+.069),_+.042,ue,w,!0);if(a(b(A-.255),b(A-.124),_+.022,p,w),a(b(M),b(M+.35),.217,Dt,w,!0),a(b(M+.34),b(M+.471),.178,sy,w,!0),v&&t.outfallCount<=2){s(h(1.934),y-.154,i,2.014,.121,_+.483,Cs),Is(n,h(1.92),y,i+_+.41,1.827,!1);let T=A-.5;for(let R=0;R<w;R++){let C=P(T,1.16,R),I=P(T,1.16,R+1),L=P(T+.576,1.16,R),k=P(T+.576,1.16,R+1);a(C,I,.056,Dt,5),a(L,k,.029,ue,5),R%2===0&&(a(C,L,.026,Dt,4),a(P(T,.976,R),C,.042,ue,5))}e===1&&Fh(n,h(.69),y,i+1.11,e)}}function fy(n,t,e){let{box:i,rod:r,preview:s}=n,a=-.72+e*t.cityChannel,o=x=>a+e*x,l=e<0?Lo:Na,h=.465,u=h+6.09*t.cityWorks,f=-t.depth-.28,c=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,b=(p-d)/2;if(i(o(2.56),(f+.312)/2,m,2.53,(.312-f)/2,b,hc),i(o(2.555),-.013,m,2.578,.369,b+.016,Rs),i(o(2.55),.389,m,2.625,.076,b+.048,Cs),t.cityWorks>0){i(o(3.243),(u+h)/2,m,1.981,(u-h)/2,b,Rs),i(o(3.243),u-.074,m,2.119,.087,b+.065,gn);let x=Math.max(1,Math.floor((u-h)/2.64)),g=(u-h)/x;for(let y=-1;y<=4;y++){let v=-.27+2.18*y,M=y>=0&&y<c,S=v+.989;i(o(1.182),(h+u)/2,S,.146,(u-h)/2,.093,gn),y<4&&(i(o(-.081),.274,v,.044,.031,.84,l),i(o(-.114),.058,S,.099,.39,.135,Sr),i(o(-.116),.441,S,.107,.06,.148,Es));for(let w=0;w<x;w++){let _=h+g*w,A=_+g,P=M&&Math.abs(A-t.outfallHeight)<.5*t.outfallWidth+.268,E=M&&t.outfallHeight+.5*t.outfallWidth>_&&t.outfallHeight-.5*t.outfallWidth<A,T=v-.994,R=v+.994;if(E)i(o(1.189),(A+_)/2,v,.121,g*.451,.898,Dt),i(o(1.065),(A+_)/2,v,.047,g*.411,.831,Io);else if(g>2.23&&(y===3||y===1&&w===0))i(o(1.198),_+1.061,v,.081,1.062,.57,Dt),i(o(1.093),_+1.03,v,.043,1.029,.451,gn),i(o(1.048),_+1.576,v,.014,.279,.366,Sr),i(o(1.027),_+1.572,v,.011,.223,.307,Dh),i(o(1.012),_+1.054,v+.318,.046,.027,.101,ue),i(o(1.066),_+2.177,v,.18,.082,.428,Dt),i(o(1.042),_+2.117,v,.136,.037,.314,uc);else if(g>1.26){let C=(y+w+(e<0?0:1))%3,I=A-.875;if(i(o(1.231),I,v,.069,.491,.836,Dt),i(o(1.163),I,v,.027,.437,.743,C===1?Io:Dh),!s){for(let L of Nn)i(o(1.089),I,v+.456*L,.054,.46,.032,ue);i(o(1.167),I-.484,v,.233,.052,.874,gn)}}if(P||(i(o(.744),A-.095,v,.593,.087,1.09,Cs),i(o(.152),A-.109,v,.087,.116,1.091,Dt),(y+2*w)%3!==1?i(o(.194),A-.192,v,.099,.041,.708,l):i(o(.051),A-.103,v,.031,.077,.516,Es),g>1.08&&r([o(.274),A-.184,S],[o(1.196),A-.863,S],.078,Dt,4),(!M||t.outfallHeight+.5*t.outfallWidth<=A||t.outfallHeight-.5*t.outfallWidth>A+1.1)&&Is(n,o(.181),A,v,1.088,!0)),!s)for(let C of[T,R])i(o(1.063),(A+_)/2,C,.053,g*.499,.025,ue)}}if(u>2.92){let v=Math.ceil((u-h)/.302),M=o(.684);for(let S of Nn)i(M+.237*S,(u+h)/2+.446,6.184,.026,(u-h)/2+.45,.036,ue);for(let S=1;S<=v;S++)i(M,h+(u-h)*S/v,6.184,.251,.025,.033,Dt);i(M,u-.094,6.184,.367,.093,.197,Es),c<2&&(i(o(2.35),u+.36,2.851,1.041,.356,.937,Io),i(o(2.35),u+.781,2.851,1.083,.071,.985,gn),e<0&&c===1&&t.outfallHeight<u-1.1&&Fh(n,o(.673),u,1.475,e))}}else c>0&&i(o(2.41),.321,-.27+1.09*(c-1),1.43,.149,1.09*c,Rs);for(let x=0;x<c;x++)uy(n,t,e,-.27+x*2.18,u);if(t.cityWorks&&c>=2){let x=u+.74,g=Math.min(2,Math.max(1,Math.round(t.cityPipes)));i(o(4.38),u+.09,m,.746,.079,b,Cs),Is(n,o(5.02),u+.162,m,b,!0);for(let y=0;y<g;y++){let v=3.977+.61*y,M=w=>[o(v),x,w],S=y===0?.236:.169;r(M(-3.124),M(8.695),S,on,10,!0),r(M(8.627),[o(v),u-.14,8.627],S,on,8,!0);for(let w=0;w<6;w++){let _=-2.15+w*1.984;i(o(v),x-.337,_,.17,.29,.152,Dt),r(M(_-.069),M(_+.069),S+.065,w%2?ue:Es,10,!0)}}for(let y=0;y<c;y++){let v=-.27+y*2.18,M=Math.min(x,t.outfallHeight);r([o(2.49),M,v],[o(3.98),M,v],.159,on,8,!0),M<x&&r([o(3.98),M,v],[o(3.98),x,v],.157,on,8,!0),M<t.outfallHeight&&r([o(2.49),M,v],[o(2.49),t.outfallHeight,v],.162,on,8,!0)}}}function dy(n,t){let{box:e,rod:i,preview:r}=n,s=-t.depth-.32,a=t.basin-10,o=-16;e(-.72,(s+.11)*.5,-11.22,9,(.11-s)*.5,5.16,hc),e(-.72,.108,-11.23,9.01,.058,5.21,gn),e(-.72,-.048,-73.9,96,.111,58.07,gn);for(let l of Nn){let h=m=>-.72+l*(t.cityChannel+m),u=l<0?Lo:Na,f=a-o;e(h(15.08),(s+.11)*.5,o+f*.5,15,(.11-s)*.5,f*.5,hc),e(h(45.08),.092,o+f*.5,45.026,.071,f*.5,gn);let c=(9.76+a)*.5,d=(a-9.76)*.5;e(h(1.96),.12,c,1.989,.265,d,Rs),e(h(1.96),.425,c,2.058,.04,d,Cs);for(let m=11.16;m<a-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,u),e(h(.69),.741,m,.107,.276,.106,Dt),e(h(.69),1.041,m,.089,.072,.091,uc);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let b=-3.68+6.39*m,x=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),g=h(9.29);e(g,x*.5,b,2.37,x*.5,2.87,gn),e(g,x+.06,b,2.469,.093,2.931,Dt),e(h(6.921),x-.763,b,.101,.458,2.49,Dh),e(h(6.824),x-.185,b,.016,.041,2.619,u);for(let y of Nn){let v=S=>[g,S,b+1.344*y],M=x+.98+(m===0?2.18*y+2.49:.13*y);i(v(x),v(M),.551,on,r?6:10,!0),i(v(M-.24),v(M-.11),.638,ue,r?6:10,!0),i(v(M),v(M+.012),.45,Sr,r?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,Rs);for(let m=-1;m<=1;m++){let b=p+m*2.47,x=2.24+.19*m;e(b,(x+.39)/2,-10.31,.875,(x-.39)/2,2.31,Dt),e(b,1.31,-7.972,.796,.628,.052,Io),e(b,x,-10.31,.914,.074,2.46,ue);for(let g of Nn){let y=b+.51*g;i([y,x,-9.31],[y,x+.732,-9.31],.097,on,6,!0),e(y,x+.77,-9.31,.101,.045,.102,m?Dt:uc)}}Is(n,p,.405,-6.91,3.856,!1),Is(n,h(4.945),.405,-10.67,3.764,!0)}}function py({box:n,rod:t,preview:e},i,r){let s=-.72+r*i.cityChannel,a=r<0?Lo:Na;for(let o=r<0?0:1;o<Math.round(i.citySigns);o+=2){let l=Math.floor(o/2),h=.82+2.18*l,u=s-r*(.504+.089*(l%2)),f=5.17+Math.sin(o*2.73)*.95+.58*l,c=.378+.083*(o%3),d=1.196+.183*(o%2),p=s+r*.362;n(p,f*.5+d*.51,h-.189,.069,f*.5+d*.51,.086,Dt);for(let m of Nn)n((u+p)*.5,f+m*d*.69,h-.119,.51,.05,.091,ue),n(u+m*c,f,h,.033,d,.087,m===r?a:ue);if(n(u,f,h,c+.063,d+.094,.094,Dt),n(u,f,h+.124,c,d,.023,o%3===0?ay:oy),n(u+r*c,f,h+.158,.024,d,.038,a),n(u,f-d,h+.141,c,.023,.026,a),l===0){let m=s+r*.544,b=7.51+i.citySluice;for(let x=0;x<(e?1:3);x++){let g=y=>[p+(m-p+.146*x)*y,(f+d)*(1-y)+b*y-4*y*(1-y)*(.772+x*.238),h-.176-y*3.7];for(let y=0;y<9;y++)t(g(y/9),g((y+1)/9),.018,ry,4)}}}}function wp(n,t){dy(n,t),ly(n,t);for(let e of Nn)fy(n,t,e),hy(n,t,e),py(n,t,e)}var He=-.72,ze=[-1,1],ko=2*Math.PI,Uh=0,my=32,gy=34,Xn=35,Ua=37,by=39,xy=46,Tp=48,dc=53,jt=56,It=57,we=58,_r=59,Fe=60,Do=61,Bh=62,Kr=63,yy=92,Nh=93,My=94,Ls=95,No=96,Ap=97,vy=98,fc=99;function Fo(n,t,e,i,r,s){let a=(o,[l,h])=>[t+h*Math.sin(o*ko/r),e+l,i+h*Math.cos(o*ko/r)];for(let[o,l]of s.entries()){let h=s[o+1];if(!h)break;for(let u=0;u<r;u++)n.face(a(u,l),a(u+1,l),a(u+1,h),a(u,h),l[2])}}function Sy(n,t){let{box:e,face:i,rod:r,preview:s}=n,a=Z0(t,0)[0],o=-3.9,l=t.cityChannel+.63,h=2.35,u=-t.depth,f=s?6:12,c=(g,y,v)=>{let M=Math.floor(g/(f+1))%4,S=(M+g%(f+1)/f)*Math.PI*.5,w=He+(M<2?1:-1)*(l-h),_=M===0||M===3?a-h:o+h;return[w+(h+v)*Math.sin(S),y,_+(h+v)*Math.cos(S)]},d=[[u,0,Ap],[.18,0,It],[.24,-.046,jt],[.32,-.052,jt],[.32,.45,It],[.22,.53,we],[-.07,.52,It],[-.12,.53,jt],[-.26,.46,we],[u+.14,.04,It],[u-.22,-.88,we]];for(let g=0;g<(f+1)*4;g++){for(let[M,[S,w,_]]of d.entries()){let A=d[M+1];if(!A)break;let[P,E]=A;i(c(g,S,w),c(g,P,E),c(g+1,P,E),c(g+1,S,w),_)}i(c(g,.15,.02),c(g+1,.15,.02),c(g+1,.15,.41),c(g,.15,.41),Uh);let y=[He,u,0],v=[He,u-.22,0];n.cap(y,c(g,u,0),c(g+1,u,0),Ap),n.cap(v,c(g+1,u-.22,-.88),c(g,u-.22,-.88),we),g%(f+1)%(f/3)===0&&(r(c(g,-.07,.54),c(g,u+.12,.08),.1,jt,6),r(c(g,.32,.23),c(g,.43,.23),.083,No,6,!0))}let m=(l-h)/3.5;for(let g=-3;g<=3;g++){let y=He+g*m,v=g===2?Fe:Xn;if(e(y,-.47,a+.467,m*.43,.179,.039,v),e(y,-.47,a+.514,m*.34,.064,.031,g===0?No:dc),!s)for(let M of ze)r([y+M*m*.433,-.14,a+.537],[y+M*m*.405,u+.11,a+.066],.046,It,5),e(y+M*m*.382,-.45,a+.54,.031,.039,.032,Ua)}let b=He+l-.13,x=a-2.7;e(b,.14,x,.18,.36,.92,we),e(b-.06,.52,x,.27,.039,.98,It);for(let g=-5;g<=5;g++)e(b-.197,.12,x+g*.157,.03,.23,.018,Ua);for(let g of ze){let y=He+g*(l+.4),v=g===1?6:4,M=Math.min(3.36,a-.89);for(let S=0;S<v;S++){let w=-1.55+M*S/v;e(y,.27+S*.105,w,.53,.078,.5*M/v,jt),e(y+g*.45,.54+S*.105,w,.026,.27,.026,Fe),S&&r([y+g*.45,.698+S*.105,w-M/v],[y+g*.45,.803+S*.105,w],.035,It,5)}e(y,.23,-1.55+.5*M,.5,.23,.47*M,we);for(let S=0;S<3;S++){let w=-.94+S*(a-1.74)/2;e(y,.37,w,.15,.056,.23,It),e(y,.54,w,.075,.14,.085,we),e(y,.68,w,.14,.036,.14,It)}}}function Pp(n,t){let e=Math.imul(t+13,2654435761)^Math.imul(n+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function Oh(n,t,e,i,r,s){Fo(n,t,e,i,n.preview?10:18,[[0,r,jt],[.08*r,r,Kr],[.23*r,.92*r,It],[.29*r,1.06*r,s],[.55*r,.91*r,s],[.78*r,.63*r,s],[.92*r,.24*r,It],[.98*r,.17*r,It],[1.4*r,.02*r,It]]),n.box(t,e+1.42*r,i,.047,.069,.047,Tp)}function _y(n,t){let{box:e,rod:i,preview:r}=n;for(let s=0;s<Math.round(t.cityTowers);s++){let a=Pp(t.citySeed,s),o=Math.floor(s/8),l=Math.floor(s%8/2),h=s%2?1:-1,u=o===0,f=8.2*t.citySpread,c=u?.5*t.cityOpenSpan+5.1:(o%2?1.4:4.5)-(o>1?4:0),d=He+h*(c+(l+.34*a())*f)*(1+.18*o),p=-11.5-t.citySetback-o*11.1-a()*5.4,m=(1.42+1.35*a())*Math.sqrt(t.citySpread),b=-.83+t.cityLift*(.46+.88*a())-.87*o,x=(6+a()*13+o*1.21)*t.cityHeight,g=m*(.67+.21*a()),y=u&&!r?20:o<2?12:7,v=s%3===1?It:Fe;if(Fo(n,d,b,p,y,[[-1.38*m,.07*m,It],[-1.13*m,.23*m,we],[-.87*m,.34*m,No],[-.82*m,.41*m,we],[-.42*m,m,jt],[-.18*m,1.29*m,It],[-.14*m,1.36*m,we],[0,1.36*m,jt],[.06*m,1.33*m,jt],[.06*m,.03,jt]]),u||!r&&o<3){for(let S=0;S<8;S++){let w=Math.sin(ko*S/8)*m,_=Math.cos(ko*S/8)*m;i([d+w*.24,b-1.13*m,p+_*.24],[d+w*1.28,b-.17*m,p+_*1.28],.08,jt,5)}let M=d+h*.83*m;e(M,b+x*.18,p,m*.29,x*.18,m*.32,fc),e(M,b+x*.36,p,m*.34,.12,m*.35,jt),e(M,b+x*.36+.39,p,m*.19,.32,m*.18,Fe,.04,.05)}if(s%4===3||s%5===2){e(d,b+x*.35,p,g,x*.35,g*.71,fc),e(d,b+x*.7,p,g+.17,.18,g*.74,jt),e(d,b+x*.845,p,g*.75,x*.155,g*.64,Do),e(d,b+x,p,g*.76,.13,g*.7,v),e(d,b+x+.67,p,.045,.67,.044,Ua);for(let M of ze)e(d+M*g*.85,b+x*.38,p+g*.71,.11,x*.38,.14,jt)}else{if(Fo(n,d,b,p,y,[[0,g,Do],[.54*x,g*.88,jt],[.54*x+.22,g,we],[.54*x+.44,g*.94,Do],[x-.7,g*.66,jt],[x-.53,g*.82,Kr],[x-.19,g*.82,It],[x,g*.84,jt],[x,.03,jt]]),u||!r&&o<3)for(let M=0;M<7;M++){let S=Math.sin(ko*M/7)*g,w=Math.cos(ko*M/7)*g;i([d+S,b,p+w],[d+S*.69,b+x-.43,p+w*.69],.092,jt,5)}s%3!==0?Oh(n,d,b+x,p,.68*g,v):(e(d,b+x+.54*g,p,.42*g,.54*g,.42*g,Fe,.14,.14),e(d,b+x+1.09*g+1,p,.043,1,.043,It))}if((u||o===1)&&s%3!==1)for(let M of ze){let S=d+M*.81*m,w=p+.54*m,_=x*(.25+.34*a()),A=m*(.16+.18*a());Fo(n,S,b,w,r?6:9,[[0,A,fc],[_*.77,A,jt],[_*.78+.09,A*1.15,Do],[_,A*.96,Fe],[_+A*.43,A*.84,It],[_+1.1*A,.034,It]]),r||(e(S,b+_+A+.61,w,.035,.64,.039,Xn),e(S,b+_+A+1.31,w,.051,.069,.05,Tp))}if(!r&&u){let M=d-h*1.12*m;e(M,b-1.1,p,.096,1.11,.088,Xn),e(M,b-2.26,p,.072,.108,.076,xy)}}}function wy(n,t,e,i,r,s){let{box:a,rod:o,face:l}=n;for(let h of ze){let u=t+h*.39,f=t+h*r,c=(d,p,m=0)=>[u+(f-u)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),i+s*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,b=h>0?p:m,x=h>0?m:p;l(c(b,1),c(x,1),c(x,-1),c(b,-1),It),l(c(b,-1,-.12),c(x,-1,-.12),c(x,1,-.12),c(b,1,-.12),we);for(let g of ze)l(c(p,g,-.13),c(m,g,-.13),c(m,g),c(p,g),jt),n.preview||o(c(p,g,-.14),c(m,g,-.14),.026,It,4);d%3===0&&o(c(p,1),c(p,-1),.047,Fe,5)}for(let d of ze){let p=t+h*(r-.49),m=i+d*(s-.45);a(p,e-1.14,m,.075,1.29,.078,Fe),o([p,e-.62,m],[p-h*.81,e+.24,m],.057,It,5),o([p,e+.08,m],[u,e+.14,m],.07,Xn,5),a(p,e-.76,m,.105,.18,.11,Kr)}}}function Ay(n,t,e,i){let{box:r,rod:s}=n;for(let a of ze)s([t+.16*a,e+.05,i+.08*a],[t+.089*a,e+.79,i],.079,we,5),s([t+.18*a,e+1.25,i],[t+.24*a,e+.88,i+.11],.063,_r,5);r(t,e+1,i,.16,.31,.118,_r,.205,.127),r(t,e+1.12,i,.205,.044,.133,jt),r(t,e+1.47,i,.123,.147,.11,It),r(t,e+1.62,i,.17,.054,.149,_r,.117,.128)}function Ty(n,t){let{box:e,rod:i,preview:r}=n,s=-4.12,a=He-t-2.91,o=6.77;e(a,o-.28,s,3.15,.26,2.5,we),e(a,o-.09,s,3.23,.09,2.62,jt),e(a+2.03,o-.81,s,.89,.36,1.67,Fe,1.09,2.03);for(let p of ze){let m=s+1.42*p;i([a+2.03,4.76,m],[a-1.81,o-.49,m],.13,It,7),e(a+.25,o-.56,m,2.56,.097,.14,Xn)}e(a,o+1.13,s-1.46,3,1.14,.81,we,2.84,.76,.16);for(let p=0;p<3;p++){let m=a+(p-1)*1.9;if(e(m,o+1.03,s-.58,.84,1.04,.1,It),e(m,o+.95,s-.43,.74,.95,.07,p===2?Kr:dc),e(m,o+2.19,s-.41,.74,.081,.11,Kr),p!==2&&e(m,o+.26,s-.33,.27,.046,.038,jt),!r)for(let b of ze)e(m+.74*b,o+1,s-.31,.045,1,.057,Xn)}wy(n,a,o+2.46,s,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=s+2.48+.21*p;if(e(a-1.63,o-.066-l*p,m,.663,.074,.126,jt),p%3===0)for(let b of ze)e(a-1.63+b*.61,o+.27-l*p,m,.029,.31,.031,Fe)}for(let p of ze){let m=a-1.63+p*.61;i([m,o+.58,s+2.48],[m,o+.58-l*11,s+4.79],.042,It,6),i([m,o-.18,s+2.44],[m,o-.18-l*11,s+4.79],.097,Fe,5)}let h=o-.27-11*l;e(a-1.63,h,s+5.03,1.23,.19,.54,we),e(a-2.63,h,s+3.47,.41,.19,1.62,we),e(a-2.63,h+.19,s+3.47,.42,.038,1.62,jt),e(a-2.63,h-.27,s+1.8,.47,.31,.39,Fe),e(a-2.97,h+.73,s+3.51,.037,.041,1.71,It);for(let p of[2.02,3.63,5.13])e(a-2.97,h+.45,s+p,.039,.29,.039,Xn);e(a-1.67,h+.76,s+5.46,1.25,.041,.04,It);for(let p of ze)e(a-1.67+p*1.22,h+.45,s+5.46,.045,.31,.043,Xn);i([a-1.63,o-.55-11*l,s+5.02],[a-.7,o-2.51,s+1.24],.139,It),e(a-2.84,o+.37,s+2.57,.4,.034,.039,Fe),e(a-.19,o+.37,s+2.57,.81,.034,.039,Fe);for(let p of[-3.17,-2.48,-.96,.54])e(a+p,o+.186,s+2.57,.024,.184,.022,It);Ay(n,a+2.03,o,s+1.63);let u=a+1.19,f=s+3.14;e(u,o+1.46,s+1.34,.105,1.47,.11,Fe),e(u,o+2.91,s+2.24,.12,.128,1.4,_r),i([u,o+1.64,s+1.34],[u,o+2.91,s+3.23],.081,It),i([u-.18,o+2.76,f],[u+.18,o+2.76,f],.16,Xn,10,!0);for(let p of ze)e(u+.29*p,5.6,f,.03,3.97,.03,My),e(u+.31*p,1.27,f,.054,.51,.544,Nh);e(u,1.27,f,.586,.47,.498,yy),e(u,1.27,f+.508,.16,.078,.015,Nh),e(u,1.74,f,.59,.059,.55,Nh),e(u,.62,f,.81,.14,.74,jt);let c=a+3.72;e(c,6.49,-7.7,.87,.2,3.48,we),e(c,6.675,-7.7,.72,.04,3.21,Bh),e(c,6.76,-7.1,.49,.18,1.59,It,.55,1.25),e(c,7.06,-7.45,.44,.21,.7,_r),e(c,7.31,-7.48,.46,.07,.74,jt),r||(e(c,7.86,-7.46,.022,.58,.031,Ua),e(c+.26,8.25,-7.46,.23,.136,.026,_r));let d=a-2.17;Fo(n,d,o,-6.48,12,[[0,1.32,jt],[3.17,1.13,Do],[4.13,1.25,It],[4.31,1.25,It]]),Oh(n,d,o+4.31,-6.48,1.27,Fe)}function Py(n,t){let{box:e,face:i}=n;e(He,5.86,-6.92,t,.31,3.7,we),e(He,6.22,-3.42,t+.06,.071,.31,It);for(let r of ze){let s=(a,o,l)=>[r*(1+o),l,a/24];for(let a=0;a<24;a++)i(s(a,0,-.34),s(a+1,0,-.34),s(a+1,0,.21),s(a,0,.21),Ls),i(s(a,0,.21),s(a+1,0,.21),s(a+1,.31,.21),s(a,.31,.21),Ls),i(s(a,.31,.21),s(a+1,.31,.21),s(a+1,.31,-.42),s(a,.31,-.42),Ls),i(s(a,-1,-.32),s(a,0,-.32),s(a+1,0,-.32),s(a+1,-1,-.32),Ls);i(s(24,-1,-.42),s(24,.31,-.42),s(24,.31,.24),s(24,-1,.24),Ls),i(s(24,-1,.24),s(24,.31,.24),s(23.63,.31,.24),s(23.63,-1,.24),Ls),i(s(23.63,-1,.24),s(23.63,.31,.24),s(23.63,.31,-.42),s(23.63,-1,-.42),Ls)}}function Ey(n,t){let{box:e,face:i,rod:r}=n,s=t.outfallHeight,a=t.outfallWidth*.84,o=t.cityChannel-.53,l=o+a+.32,h=s+.2*t.outfallWidth,u=(f,c,d)=>{let p=f/24-1;return[He+p*l,c,-5.23+1.43*p*p-6.13*d]};for(let f=0;f<48;f++){i(u(f,h,0),u(f+1,h,0),u(f+1,h,1),u(f,h,1),Bh),i(u(f,s-.85,1),u(f+1,s-.85,1),u(f+1,s-.85,0),u(f,s-.85,0),Fe);for(let c of[0,1]){let d=h+(c?.37:0);i(u(f,s-.85,c),u(f+1,s-.85,c),u(f+1,d,c),u(f,d,c),we),(c===1||Math.abs(f-23.5)*l/24<o-a)&&(r(u(f,d,c),u(f+1,d,c),c?.094:.061,It,5),c||r(u(f,s-.73,c),u(f+1,s-.73,c),.058,jt,5))}}for(let f of ze){let c=He+f*o;if(e(c,s-.49,-4.25,a+.17,.29,1.87,we),e(c,s-.21,-2.36,a+.15,.086,.081,It),f<0||t.outfallCount>1){let p=[c-a,h,-2.32],m=[c+a,h,-2.32];i(p,m,[c+a,h+.007,-5.5],[c-a,h+.007,-5.5],Bh)}else e(c,h,-4.22,a,.049,1.88,gy);for(let p of ze){let m=c+p*(a+.091);e(m,s-.16,-3.32,.105,.62,1.05,jt),e(m,s+.48,-3.32,.12,.067,1.14,It),e(m,s-.01,-2.23,.083,.31,.045,No)}if(e(c+f*(a+.18),s-.12,-6.87,.13,.66,3.08,jt),e(c+f*(a+.18),s+.58,-6.87,.17,.058,3.14,It),e(c,s+.05,-9.99,a+.23,.68,.32,Fe),e(c,s+.64,-9.99,a+.31,.089,.43,It),e(c,h+.23,-9.64,.55,.153,.072,dc),!n.preview)for(let p of ze)e(c+p*.72,h+.23,-9.61,.028,.159,.074,No)}}function Ry(n,t,e,i){let{box:r,face:s,rod:a,preview:o}=n,l=t.outfallCount>0,h=i-.51,u=e+.72,f=(d,p,m)=>{let b=d*Math.PI/36;return[He+u*Math.cos(b),.16+Math.max(.15,h-.46)*Math.sin(b)+p,m]},c=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=f(d,0,c),m=f(d+1,0,c);s(m,p,[p[0],h,c],[m[0],h,c],we),s(f(d,0,c-1.1),f(d+1,0,c-1.1),m,p,Fe);for(let b of[0,.31])a(f(d,b,c+.03),f(d+1,b,c+.03),b?.064:.148,b?It:jt,6);if(d%3===1){let b=f(d,.18,c+.08);r(...b,.065,.078,.036,Kr)}}if(r(He,h-.08,c-.57,u,.096,.61,It),r(He,h-.28,c-.57,u,.12,.6,we),!l){r(He,h*.49,c-.84,u,h*.53,.31,we);for(let d=-5;d<=5;d++){let p=He+d*u/5.6;r(p,h*.48,c-.5,.137,h*.52,.11,Xn,.046,.054),o||r(p+.047,h*.41,c-.374,.018,h*.46,.021,It)}for(let d of ze){let p=He+d*u*.61;r(p,2.16,c-.48,.32,1.81,.059,Fe),r(p,2.57,c-.39,.047,1.22,.028,Kr),r(p,.91,c-.38,.38,.34,.084,It),r(p,.91,c-.282,.31,.23,.025,dc)}}}function Cy(n,t,e,i){let{box:r,rod:s,face:a,preview:o}=n,l=Math.max(1.64,i-.79);for(let h of ze){let u=He+h*(e+.88);r(u,l*.5,-4.21,.77,l*.5+.29,1.39,my),r(u,-.02,-3.82,1.02,.54,1.09,Uh),r(u,.45,-3.65,1.16,.23,1.28,jt),r(u,l*.54,-2.8,.72,l*.48,.39,we,.86,.49);for(let v of ze){let M=u+v*.74;r(M,l*.49,-2.53,.122,l*.5,.18,jt,.21,.23,.124*v),r(M,l-.57,-2.42,.218,.051,.26,It)}r(u,l-.69,-3.2,.86,.63,.78,Fe,1.66,1.08),r(u,l+.054,-3.22,1.72,.105,1.18,jt);let f=h>0?2:3,c=f*.9,d=u+h*(c+.77),p=l*(h>0?.31:.49),m=.51;r(d,m-.14,-4.14,c+.22,.18,1.62,we),r(d,m+.033,-4.14,c+.29,.069,1.73,jt),r(d,-.32,-4.14,c*.46,.46,.67,Fe,c+.15,1.51,-h*.03),r(d,-.83,-4.14,c*.47,.057,.69,It);for(let v of ze){let M=d+v*(c-.19);s([M-v*c*.46,-.76,-3.45],[M,m,-2.58],.088,It,6),s([M-v*.76,-.42,-3.45],[M,m,-2.58],.048,Xn,6)}r(d,p+1.1,-4.06,c+.33,.12,1.59,we),r(d,p+1.25,-4.06,c+.33,.039,1.59,It),Fo(n,d+h*.45,p+1.22,-4.1,12,[[0,.99,jt],[.16,.96,Do],[.91,.96,jt],[1,.97,jt]]),Oh(n,d+h*.45,p+2.2,-4.1,1.08,h<0?It:Fe);for(let v=0;v<f;v++){let M=u+h*(1.65+v*1.73),S=Pp(t.citySeed,100+h*7+v),w=p;if(r(M,(w+1.05+m)*.5,-4.32,.885,(w+1.05-m)*.5,1.07,Fe),r(M,(w+1+m)*.5,-3.24,.85,(w+1-m)*.5,.051,fc),r(M-h*.81,(w+1+m)*.5,-3.14,.07,(w+1-m)*.5,.11,jt),r(M,m+.39,-2.47,.84,.021,.032,It),r(M-h*.84,m+.21,-2.47,.024,.21,.025,Xn),r(M,w-.57,-3.03,.9,.071,.57,jt),r(M,w+.98,-3.64,.887,.091,1.03,It),r(M,w+.84,-2.66,.26,.037,.048,Kr),r(M,w+.17,-2.53,.87,.036,.038,Ua),r(M-.84*h,w-.19,-2.53,.04,.39,.04,Xn),S()<.61){let _=S()<.47?_r:Fe,A=[M-.82,w+.87,-3.19],P=[M+.82,w+.87,-3.19];a([M-.82,w+.54,-2.42],[M+.82,w+.54,-2.42],P,A,_),r(M,w+.49,-2.42,.82,.06,.047,_),o||r(M-.47,w+.46,-2.37,.13,.054,.03,jt)}else{s([M-.83,w+.73,-2.74],[M+.83,w+.73,-2.74],.019,by,4);for(let _=0;_<4;_++){let A=.13+S()*.16;r(M-.58+.37*_,w+.73-A,-2.73,.13,A,.022,_===1?_r:jt)}}}let b=He+h*Math.min(e+.81,t.cityChannel-.01),x=He+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),g=(v,M)=>[x,M,v];r(b,.06,-.98,.29,.18,.29,Uh),s([b,-.41,-.98],[b,.77,-.98],.48,we,12,!0),s([b,.71,-.98],g(-1.84,1.27),.28,It,12,!0),s(g(-1.84,1.17),g(-1.84,l+.19),.247,It,12,!0),s(g(-1.84,l+.16),g(-2.23,l+.53),.251,It,12,!0),s(g(-2.23,l+.53),g(-4.61,l+.53),.251,It,12,!0);let y=t.outfallCount?t.cityChannel-.53:e-.55;s(g(-4.6,l+.53),[He+h*y,l+.53,-4.6],.264,It,12,!0);for(let v=0;v<=5;v++){let M=1.16+(l-1.07)*v/5;s(g(-1.84,M-.067),g(-1.84,M+.068),.304,v===3?_r:jt,10,!0),s(g(-1.84,M),[u,M,-2.74],.058,Xn,5)}if(s([b,.52,-.98],[b,.64,-.98],.51,No,12,!0),!o){let v=u+h*.6;for(let M of ze)r(v+M*1.11,l-1.37,-5.31,.047,1.56,.048,It);r(v,l-1.29,-5.31,1.11,1.29,.024,vy),r(v,l-2.63,-5.31,1.27,.083,.16,jt)}}}function Ep(n,t){let e=.5*t.cityOpenSpan,i=t.outfallCount?t.outfallHeight:6.48;Sy(n,t),_y(n,t),Ry(n,t,e,Math.max(1.59,i)),Cy(n,t,e,i),t.outfallCount&&Ey(n,t),(!t.outfallCount||t.riverEnabled)&&Py(n,e),Ty(n,e)}var Ba=2*Math.PI,$r=[-1,1],Ki=-.72,mc=0,Uo=32,Bo=33,zh=34,Ge=35,pc=36,tn=37,ks=38,Iy=39,Vh=40,Lp=41,Rp=42,Ly=43,kp=44,Dp=45,Fp=46,Gh=47,Hh=48,ky=49,Dy=50,gc=52,Oo=53,Fy=54,Ny=55,Uy=64;function Cp(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Ip([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function By(n,t){function e(o,l,h,u,f){let c=f===mc?4:5.125,d=f===mc?.84:f;n(o,l,h,c,d),n(o,h,u,c,d)}function i(o,l,h,u,f,c,d,p=u,m=c,b=0){let x=(g,y)=>[o+(y?b:0)+(g===0||g===3?-1:1)*(y?p:u),l+(y?f:-f),h+(g<2?1:-1)*(y?m:c)];for(let g=0;g<4;g++){let y=(g+1)%4;e(x(g,!1),x(y,!1),x(y,!0),x(g,!0),d)}e(x(0,!0),x(1,!0),x(2,!0),x(3,!0),d),e(x(0,!1),x(3,!1),x(2,!1),x(1,!1),d)}function r(o,l,h,u,f=t?5:8,c=!1){let d=Ip([l[0]-o[0],l[1]-o[1],l[2]-o[2]]),p=Ip(Cp(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=Cp(d,p);function b(x,g){let y=h*Math.cos(g*Ba/f),v=h*Math.sin(g*Ba/f);return[x[0]+p[0]*y+m[0]*v,x[1]+p[1]*y+m[1]*v,x[2]+p[2]*y+m[2]*v]}for(let x=0;x<f;x++){let g=b(o,x),y=b(o,x+1),v=b(l,x+1),M=b(l,x);e(g,y,v,M,u),c&&(n(o,y,g,5.125,u),n(l,M,v,5.125,u))}}function s(o,l,h,u,f,c){i(o,l,h,u+.048,f+.048,.061,Ge),i(o,l,h+.069,u,f,.014,c)}function a(o,l,h,u){n(o,l,h,5.125,u)}return{box:i,face:e,rod:r,light:s,cap:a,preview:t}}function Oy({box:n,rod:t,light:e,preview:i},r){let s=j0(r),a=r.citySeed|0,o=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296);for(let l=0;l<Math.round(r.cityTowers);l++){let h=Math.floor(l/10),u=l%10,f=[1,2,0,3,4][Math.floor(u/2)]??0,c=u%2?1:-1,d=s?2.16:1,p=Ki+((f+.5)*c+o()*.23-.115+.48*(h%2))*5.27*r.citySpread*d,m=(-12.8-h*6.3+o()*1.19)*d-r.citySetback,b=(1.46+o()*.82)*r.citySpread*d,x=(1.55+.85*o())*d,g=r.cityLift,y=-.4+g*(.84+.51*o()),v=(f===0&&h===0?.54:1)*r.cityHeight*(s?1.71:1),M=y+(8.7+h*3.2+o()*(11+h*3))*v,S=l%3===1?Dp:kp,w=[Vh,Lp,Rp,Ly][Math.floor(o()*4)]??Vh,_=m+x,A=M-(1.1+3.6*o())*v,P=(o()-.5)*b*.62;n(p,(y+A)/2,m,b,(A-y)/2,x,w);let E=w===Rp?.27*c:0;if(n(p+P,(A+M)/2,m,b*.66,(M-A)/2,x*.88,w,b*(.66-Math.abs(E)),x*.88,E*b),n(p,A,m,b+.14,.11,x+.14,tn),n(p+P+E*b,M,m,(.71-Math.abs(E))*b,.146,x*.91,Ge),n(p-b*.76,(A+y)/2,_,.13,(A-y)/2,.14,Ge),l%3!==2&&e(p-b*.76,(A+y)/2,_+.13,.038,(A-y)*.43,S),l%4===0||h<2){let T=Math.max(1,Math.floor((A-y)/(s?8.2:4.8)));for(let R=1;R<T;R++){let C=y+(A-y)*R/T;n(p,C,m,b+.12,.079,x+.14,Ge),R%3===1&&n(p,C-.084,_+.11,b*.91,.027,.029,S)}if(n(p+.49*b,M+.34,m,.23*b,.34,.65*x,Oo),n(p+P,M+.77,m,.098,.77,.098,Ge),n(p+P,M+1.58,m,.09,.1,.09,Hh),!i&&(n(p+.14*b,M+.65,m-.41,.054,.65,.054,tn),n(p-.5*b,A+.57,m+.54*x,.32,.52,.31,Bo),h<2&&l%3===1)){let R=p+P+E*b;t([R,M+.16,m],[R,M+3.06,m],.058,tn,5),n(R,M+2.13,m,.33,.46,.13,Oo),n(R,M+3.12,m,.085,.074,.09,Hh)}}if(g>0){n(p,y-.49,m,b*.48,.92,x*.48,Bo,b+.28,x+.28),n(p,y+.41,m,b+.31,.13,x+.31,Ge),n(p,y+.54,m,b+.29,.061,x+.29,S),n(p,y-1.56,m,b*.42,.14,x*.41,Ge),n(p,y-1.7,m,b*.37,.034,x*.37,gc);for(let T of $r){let R=p+T*b*.77;if(n(R,y-.43,m,b*.21,.72,x*.53,Ge,b*.35,x*.62),n(R,y-1.16,m,b*.19,.048,x*.47,gc),!i&&h<3){n(R,y-1.81,m,.049,.63,.049,tn),n(R,y-2.43,m,.055,.073,.055,Gh);for(let C of $r)t([R,y-.97,m+C*x*.49],[p+T*b*1.03,y+.49,m+C*x],.076,tn,5),n(R,y-.51,m+C*x*.57,.21*b,.29,.081,Oo)}}}}}function zy({box:n,rod:t,light:e,preview:i},r,s){let a=Ki+s*r.cityChannel,o=Ki+s*3.23,l=6.12*r.cityWorks,h=-r.depth-.38,u=s===-1?kp:Dp;if(r.cityWorks>0){let f=a+s*2.47;n(f,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,mc),n(f,.04,2.44,2.49,.36,6,Uo),n(f,.41,2.44,2.57,.08,6.04,zh),n(a-s*.113,.28,2.44,.039,.032,6,u),n(a+s*3.48,l*.5,2.29,2.35,l*.5,5.67,Uo),n(a+s*3.48,l,2.29,2.41,.16,5.77,Bo);let c=Math.max(1,Math.floor(l/1.93));for(let x=0;x<c;x++){let g=.67+l*(x+.9)/c;n(a+s*1.37,g,2.31,1.13,.095,5.48,Ge),n(a+s*.19,g+.021,2.31,.08,.08,5.5,tn);for(let y=0;y<6;y++){let v=-2.04+1.82*y;n(a+s*1.1,g-.83,v,.063,.45,.64,y%3===0?Oo:Lp),n(a+s*.21,g+.36,v,.042,.36,.04,Ge),(2*x+y+s)%4!==0&&n(a+s*.34,g-.097,v,.093,.021,.71,u),(x+y)%3===0&&n(a+s*.091,g+.021,v,.021,.081,.47,ks),i||t([a+s*.31,g-.11,v],[a+s*1.17,g-.72,v],.061,Ge,4)}n(a+s*.21,g+.69,2.24,.051,.042,5.44,tn)}let d=Math.max(.66,(r.cityChannel-2.64)*.53),p=Ki+s*(2.63+d);n(p,3.22,-2.94,d,3.2,.29,Uo),n(o,3.31,-2.41,.48,3.09,.31,Bo),n(o,6.52,-2.48,.67,.21,.52,tn),e(o,3.59,-2.08,.091,2.13,u);for(let x of $r)n(o+x*.35,3.36,-2.07,.046,2.92,.094,Ge);for(let x=0;x<6;x++)n(o,1.14+.85*x,-2.07,.47,.043,.062,Ge),i||n(o+s*.39,1.14+.85*x,-1.97,.053,.068,.039,tn);let m=a+s*1.54,b=l*.51+5.56;n(m,6.45,-4.76,2.22,2.34,1.57,Bo),n(m,b,-4.65,1.93,2.6,1.32,Vh),n(m,b+2.61,-4.65,2.09,.11,1.48,tn),n(m,b+2.52,-3.13,2.1,.06,.04,u),n(m,b+2.97,-4.38,.95,.37,.64,Oo),n(m-s*.86,b+3.76,-4.75,.48,1.04,.46,pc),n(m-s*.86,b+4.73,-4.75,.49,.071,.47,Hh);for(let x of $r)n(a+s*.61+.24*x,4.28,-1.86,.027,3.76,.047,tn);for(let x=0;x<25;x++)n(a+s*.61,.64+x*.307,-1.84,.26,.024,.04,ks);if(s===-1){n(Ki,3.12,-3.31,2.74,3.21,.32,Uo),n(Ki,6.33,-3.25,2.78,.073,.17,ks),n(Ki,6.06,-2.96,2.74,.065,.043,Ny);for(let x=0;x<7;x++)n(Ki-2.54+x*.845,3.29,-2.89,.048,2.67,.086,Ge)}}for(let f=0;f<Math.round(r.cityPipes);f++){let c=o+s*(.71+.36*f),d=6.8+(.77+.36*f)*r.cityWorks,p=f%2?.12:.19;t([c,.24,-1.82],[c,d,-1.82],p,pc,12,!0),t([c,d,-5.4],[c,d,-1.78],p,pc,12,!0);for(let m=0;m<=4;m++){let b=.52+(d-.52)*m/4;t([c,b-.057,-1.82],[c,b+.057,-1.82],p+.047,m===3?ks:tn,10,!0)}f%2===0&&n(c,d+.06,-1.68,.06,.091,.08,Gh)}for(let f=s<0?0:1;f<Math.round(r.citySigns);f+=2){let c=Math.floor(f/2),d=-1.02+2.24*c,p=a+s*(.23+.2*(c%2)),m=4.85+Math.sin(f*2.73)*1.4+c*.51,b=.41+.14*(f%3),x=1.34+.45*(f%2);n(p+s*.49,m*.5,d-.29,.082,m*.52,.094,Ge);for(let g of $r)n(p,m+x*.71*g,d-.22,b+.19,.054,.043,tn);n(p,m,d,b+.097,x+.124,.14,Ge),n(p,m,d+.16,b,x,.026,f%3===0?Dy:ky),n(p+b*s,m,d+.211,.026,x,.027,u),n(p,m-x,d+.22,b,.031,.024,u);for(let g of $r)n(p+(b+.081)*g,m,d+.014,.031,x*.92,.16,tn);if(c===0)for(let g=0;g<3;g++){let y=o+s*(1.04+.37*g),v=M=>[p+M*(y-p),m+x+M*(7.5-m-x)-4*M*(1-M)*(1.2+g*.33),d-.28-M*1.86];for(let M=0;M<9;M++)t(v(M/9),v((M+1)/9),.022,Iy,4)}}}function Vy({box:n,rod:t,preview:e},i,r=0){let s=i.outfallWidth*.5,a=i.outfallHeight;for(let o=r;o<Math.round(i.outfallCount);o++){let l=o%2?1:-1,h=Ki+l*(i.cityChannel-.53),u=-.27+Math.floor(o/2)*2.18,f=d=>[h+l*d,a,u],c=e?12:24;t(f(0),f(3.41),s+.045,pc,c,!0),t(f(-.025),f(.087),s+.093,tn,c,!0),t(f(-.027),f(-.026),s,Fy,c,!0);for(let d of[.19,1.26,2.48,3.32])t(f(d),f(d+.089),s+.085,ks,c,!0);if(!e)for(let d=0;d<10;d++){let p=d*Ba/10,m=Math.sin(p)*(s+.054),b=Math.cos(p)*(s+.054);n(h-.032*l,a+m,u+b,.028,.024,.023,Ge)}if(!j0(i)){if(n(h+l*2.01,a-s-.15,u,1.42,.098,s+.25,Bo),a<5.7)n(h+l*2.19,a*.5-.25,u,.36,a*.5+.25,.41,Uo);else{n(h+l*2.07,a+1.57,u,1.43,.168,s+.27,Ge),n(h+l*2.07,a+1.73,u,1.51,.067,s+.31,tn),n(h+l*2.07,a-s-.31,u,1.07,.096,s+.13,Ge);for(let p of $r){n(h+l*1.4,a+.58,u+p*(s+.19),.061,1.04+s,.064,tn),n(h+l*2.72,a+.58,u+p*(s+.19),.061,1.04+s,.064,tn);let m=u+p*(s+.24);n(h+l*2.06,a+2.32,m,1.45,.038,.031,tn);for(let b of[.67,1.38,2.07,2.69,3.43])n(h+l*b,a+2.06,m,.029,.28,.031,Ge);n(h+l*2.04,a-s-.37,u+p*s,.86,.06,.058,gc),e||(t([h+l*1.39,a-s-.21,m],[h+l*2.73,a+1.56,m],.05,tn,5),t([h+l*2.73,a-s-.21,m],[h+l*1.39,a+1.56,m],.048,Ge,5),n(h+l*3.04,a+1.56,m,.32,.063,.039,ks),n(h+l*1.08,a+1.56,m,.43,.059,.039,Fp))}let d=h+l*2.08;n(d,a+2.04,u,.59,.26,s+.04,Oo),n(d,a+2.34,u,.61,.055,s+.09,Ge),n(d,a-s-.42,u,.84,.035,.48*s,gc)}n(h+l*.58,a+s+.12,u,.122,.063,.082,Gh)}}}function Hy({box:n,face:t,rod:e,preview:i},r){let s=r.barrelScale;for(let[o,{x:l,y:h,z:u}]of Bf(r).entries()){let x=function(g,y,v){return[l+s*v*Math.sin(Ba*g/m),h+s*y,u+s*v*Math.cos(Ba*g/m)]};var a=x;let f=o%2?1:-1,c=-r.depth-.3,d=Math.max(.04,h-.13*s);if(n(l,(c+d)/2,u,.54*s,(d-c)/2,.49*s,mc),n(l,d-.23*s,u,.567*s,.24*s,.516*s,Uo),n(l,h-.098*s,u,.638*s,.058*s,.526*s,ks),n(l,h-.025*s,u,.65*s,.025*s,.528*s,zh),n(l,h-.077*s,u+.527*s,.09*s,.025*s,.015*s,Fp),r.cityWorks>0){let g=Ki+f*(r.cityChannel+.47),y=Math.abs(l-g)*.5;y>.65*s&&n((l+g)/2,h-.081*s,u,y,.078*s,.374*s,zh)}let p=Uy+4*o,m=i?16:32,b=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[g,[y,v,M]]of b.entries()){let S=b[g+1];if(!S)break;let[w,_]=S;for(let A=0;A<m;A++)t(x(A,y,v),x(A+1,y,v),x(A+1,w,_),x(A,w,_),M)}if(e([l,h+.675*s,u],[l,h+.699*s,u],.286*s,p+3,m,!0),!i)for(let g=0;g<6;g++){let y=2.37*g+o;e([l+.09*s*Math.sin(y),h+.7*s,u+.08*s*Math.cos(y)],[l+.239*s*Math.cos(y),h+(.72+.14*(g%3)/2)*s,u+.22*s*Math.sin(y)],.045*s,p+2,6,!0)}}}function Np(n,t,e=!1){if(!n.cityBasin&&!n.citySluice&&!n.cityTowers&&!n.cityWorks&&!n.citySigns&&!n.cityPipes&&!n.outfallCount&&!n.barrelCount)return;let i=By(t,e);if(n.cityBasin>0?Ep(i,n):Oy(i,n),j0(n))wp(i,n);else for(let r of $r)zy(i,n,r);Vy(i,n,n.cityBasin>0?2:0),Hy(i,n)}function Yn(n){function t(i,r,s,a,o){n(i,r,s,5.125,o),n(i,s,a,5.125,o)}function e(i,r,s,a,o,l,h,u=!1){if(a<=0||o<=0||l<=0)return;let f=i-a/2,c=i+a/2,d=r-o/2,p=r+o/2,m=s+l/2,b=s-l/2;if(t([f,d,m],[c,d,m],[c,p,m],[f,p,m],h),t([c,d,b],[f,d,b],[f,p,b],[c,p,b],h),t([f,d,b],[f,d,m],[f,p,m],[f,p,b],h),t([c,d,m],[c,d,b],[c,p,b],[c,p,m],h),t([f,p,m],[c,p,m],[c,p,b],[f,p,b],h),t([f,d,b],[c,d,b],[c,d,m],[f,d,m],h),u){let x=p-.014;n([f+.004,x,m-.004],[c-.004,x,m-.004],[c-.004,x,b+.004],4,.74),n([f+.004,x,m-.004],[c-.004,x,b+.004],[f+.004,x,b+.004],4,.74)}}return{face:t,block:e}}var Ds=114,Up=115,Fs=116,jn=117,Wh=118,Qr=119;function qh(n,t,e,i,r,s,a,o=!1){let{block:l}=Yn(n),h=xt+t*(i-.25),u=o?jn:102,f=Math.max(a+.084,Math.min(-.32,r-1.53));if(r-f<.23)return;let c=s?5:o?8:10,d=s?4:6;for(let x of[-1,1]){let y=function(M,S){let w=Math.cos(M),_=Math.sin(M),A=h+t*.313*(1-w);return Array.from({length:d},(P,E)=>{let T=E*lt/d,R=[w*Math.cos(T),-t*_*Math.cos(T),Math.sin(T)],C=[A+.034*R[0],S+.034*R[1],g+.034*R[2]];return{n:R,v:C}})};var b=y;let g=e+x*.334,v=y(0,f);for(let M=0;M<=c+1;M++){let S=Math.PI*Math.min(M,c)/c,w=y(S,M>c?r:r+.36+Math.sin(S)*.313);for(let _=0;_<d;_++){let A=(_+1)%d,P=v[_],E=w[_],T=w[A],R=v[A];n(P.v,E.v,T.v,5.125,u,P.n,E.n,T.n),n(P.v,T.v,R.v,5.125,u,P.n,T.n,R.n)}v=w}l(h+t*.376,r+.027,g,.14,.055,.14,o?Wh:103),l(h+t*.11,f,g,.3,.068,.071,u)}let p=Math.max(1,Math.round((r-f-.08)/.29)),m=(r-f-.08)/p;for(let x=0;x<p;x++)l(h,r-(x+.56)*m,e,.1,.048,.676,u)}function Gy(n,t,e){for(let i=0;i<t.seats;i++){let r=i%2?1:-1,s=r>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),a=Ct+t.service+(t.length-t.service)*(Math.floor(i/2)+.5)/s,o=xt+r*(t.half+t.deck*.59),l=To(n,[o,t.edge-.05,a],r>0?0:Math.PI,1),h=2.36+.12*Math.sin(i*17),u=Math.min(1.57,t.deck*.39);ie(l,[0,0,0],[0,h+.09,0],.033,jn),qt(l,[0,0,0],[[0,.23,jn],[.12,.18,jn],[.19,0,jn]],8);let f=e?12:24,c=(d,p,m)=>{let b=d*lt/f+i*.54;return[u*p*Math.cos(b),h-m,u*p*Math.sin(b)]};for(let d=0;d<f;d++){let p=Math.floor(d/(f/12))%2?Qr:Fs,m=M=>!e&&M%2?.047:0,b=c(d,.48,.112+m(d)*.33),x=c(d+1,.48,.112+m(d+1)*.33),g=c(d+1,1,.52+m(d+1)),y=c(d,1,.52+m(d));l([0,h,0],x,b,p),l(b,x,g,p),l(b,g,y,p);let v=c(d,.99,.655+m(d)*1.62);l(y,g,v,p),l(g,c(d+1,.99,.655+m(d+1)*1.62),v,p)}for(let d of[-1,1]){let p=d*.63;ot(l,[-.37,.36,p],.64,.05,.322,Fs),ot(l,[.54,.575,p],.36,.05,.322,Qr,-.65),ot(l,[.7,.764,p],.107,.044,.257,Fs,-.65),ot(l,[-.55,.418,p],.13,.014,.331,Qr);for(let m of[-.76,.31])ot(l,[m,.178,p],.033,.186,.281,jn,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let b=p+m;ie(l,[-1.02,.36,b],[.26,.36,b],.027,jn),ie(l,[.26,.36,b],[.847,.8,b],.027,jn)}}}}function Wy(n,t,e,i){let{block:r}=Yn(n),s=Yr(n,5.125),a=Ct+t.service,o=t.end-a;if(o<.4)return;let l=Math.ceil(o/2.33);for(let h of[-1,1]){let u=xt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),f=t.edge-.05+e;for(let c=0;c<=l;c++){let d=a+.08+(o-.16)*c/l;ie(s,[u,t.edge-.084,d],[u,f,d],.044,jn),i||r(u,t.edge-.035,d,.17,.058,.17,jn)}ie(s,[u,f,a],[u,f,t.end],.049,Qr,8),e>.28&&ie(s,[u,f-e*.45,a],[u,f-e*.45,t.end],.033,jn),r(u,t.edge+.008,a+o*.5,.075,.133,o,Qr)}}function qy(n,t,e,i){let{block:r}=Yn(n),s=Yr(n,5.125),a=t.stepRun/i,o=Math.min(.235,(t.edge+e-t.rise)/(i+1)),l=Math.min(2.68,t.half*.89),h=xt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<i;d++){let p=t.edge-(d+1)*o,m=t.end-(d+.5)*a;r(h,(p-e)*.5,m,l,p+e,a,Ds,!0),r(h,p-.015,m-a*.5+.021,l+.003,.039,.061,Qr)}let u=h-l*.5+.118,f=[u,t.edge+.81,t.end+.106],c=[u,t.edge+.81-o*i,t.end-a*(i-.5)];for(let d of[f,c])ie(s,[d[0],d[1]-.836,d[2]],d,.034,jn);ie(s,f,c,.042,jn)}function Xy(n,t,e){let{face:i}=Yn(n),{radius:r,half:s,edge:a,end:o,coping:l}=t,h=Math.min(l,t.apron),u=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function f(p,m,b,x){return u.map(([g,y])=>[p+b*(g===1?l:g),a+y,m+x*(g===1?h:g)])}function c(p,m){for(let x=1;x<p.length;x++)i(p[x-1],m[x-1],m[x],p[x],Up);let b=([x,,g])=>[x,a-.014,g];n(b(p[5]),b(m[5]),b(m[6]),4,.74),n(b(p[5]),b(m[6]),b(p[6]),4,.74)}for(let p of[-1,1]){let m=xt+p*s,b=f(m,Ct+r,p,0),x=f(m,o-r,p,0);p>0?c(b,x):c(x,b)}if(c(f(xt+s-r,o,0,1),f(xt-s+r,o,0,1)),!r)return;let d=Math.max(3,Math.ceil(Math.sqrt(r)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let b=xt+p*s,x=m>0?o:Ct,g=a-.047,y=([S,,w])=>[S,e,w],v=[0,0,0],M=[];for(let S=0;S<=d;S++){let _=(p===m?S:d-S)*Math.PI/(2*d),A=p*Math.cos(_),P=m*Math.sin(_),E=[b+r*(A-p),g,x+r*(P-m)],T=f(E[0],E[2],A,P);S&&(n([b,g,x],v,E,5.125,Fs),n([b,g-.014,x],[v[0],g-.014,v[2]],[E[0],g-.014,E[2]],4,.74),i(v,y(v),y(E),E,Ds),c(M,T)),M=T,v=E}}}function Yy(n,t,e){let{block:i}=Yn(e);if(n.riverEnabled||t.channel||t.indoor&&n.hallBack||n.region==="Power station")return;let r=t.half+t.deck;if(t.indoor||n.resortWeir<=t.edge){i(xt,(t.edge-8)/2,Ct-.58,r*2,t.edge+8,1.16,Ds,!0);return}let s=Math.min(2.95,t.half),a=n.resortWeir;i(xt,(a-8)/2,Ct-1.26,s*2,a+8,2.44,Ds,!0),i(xt,a-.002,Ct-.67,s*2+.13,.111,1.63,jn),i(xt,a-.139,Ct+.068,s*2+.13,.12,.15,Qr),i(xt,a*.5-.205,Ct-.005,s*2-.25,a-.03,.084,Wh);for(let o of[-1,1]){let l=r-s;for(let h=0;h<3;h++){let u=xt+o*(s+(h+.5)*l/3),f=a*(1-h*.288);i(u,(f-8)/2,Ct-1.12,l/3,f+8,2.23,Fs,!0),i(u,f+.057,Ct-1.12,l/3+.13,.143,2.35,Up),i(u,f-.106,Ct,l/3,.146,.047,Qr)}}}function Bp(n,t,e=!1){let i=J0(n),{half:r,length:s,end:a,rise:o,edge:l,deck:h,apron:u}=i,{face:f,block:c}=Yn(t),d=Ct+s*.5,p=-n.depth,m=p-.04,b=xt-r,x=xt+r,g=A=>[[b,p+o+A,a],[x,p+o+A,a],[x,p+A,Ct],[b,p+A,Ct]];f(...g(.036),Ds);let[y,v,M,S]=g(0);t(y,v,M,4,.74),t(y,M,S,4,.74);let w=l-.053,_=r+h;Yy(n,i,t);for(let A of[-1,1]){let P=xt+A*r,E=P+A*h*.5;c(E,(w+m)*.5,d,h,w-m,s,Ds,!0),c(E,w-.029,d,h-.012,.07,s-.003,Fs),i.grate>0&&c(P+A*(i.coping+i.grate*.5+.025),w,d,i.grate,.03,s,Wh)}c(xt,(w+m)*.5,a+u*.5,_*2,w-m,u,Ds,!0),c(xt,w-.026,a+u*.5,_*2-.013,.067,u-.003,Fs),Xy(t,i,p),n.resortSteps&&qy(t,i,n.depth,Math.round(n.resortSteps)),n.resortRail&&Wy(t,i,n.resortRail,e),i.seats&&Gy(t,i,e);for(let A of[-1,1])for(let P of Of(n,i,A).places){let E=p+o*(P+.37)/s+.036;qh(t,A,Ct+P,r,l,e,E,!0)}return i}var Ze=100,vi=101,Zn=102,Si=103,Xh=104,jy=105,Op=106,ts=107,Zy=108,Oa=109,zp=110,Jy=111,Vp=112,Ky=113;function $y(n,t,e,i){let{block:r,face:s}=Yn(t),{hallHeight:a,hallDeck:o,hallWidth:l,hallLength:h}=n,u=h*n.hallPassages,f=Math.min(n.hallBeam,e*.36),c=Math.min(e-f*1.5,h-f),d=o+Math.min(a-o-.48,3.35+n.hallArch*1.62),p=Math.min(n.hallArch*c*.51,d-o-1.9),m=n.hallBack&&!n.riverEnabled,b=Math.min(2.85,l-.1);if(m){r(xt,-1.32,Ct-1.78,l*2,15.32,2.78,Ze,!0),r(xt,2.6,Ct-.335,l*2-.04,7.12,.14,Zy),r(xt,6.356,Ct-.93,b*2,.115,2.06,Zn),r(xt,6.216,Ct+.001,b*2+.08,.179,.16,Si),r(xt,6.128,Ct+.025,b*2-.04,.036,.127,Jy),r(xt,6.84,Ct-2.22,l*2,1.17,.26,Oa),r(xt,6.72,Ct-2.06,b*2-.21,.056,.07,zp);let x=Math.min(a,7.26);r(xt,x+.19,Ct-1.31,l*2,.38,2.82,vi),r(xt,x+.02,Ct+.04,l*2+.03,.064,.16,ts),n.hallCeiling===1&&r(xt,(a+x)/2,Ct-.64,l*2,a-x,1.31,Ze);for(let g of[-1,1]){let y=xt+g*l,v=l-b;r(y-g*v*.5,6.49,Ct-.87,v,.31,1.85,Ze),r(y-g*.12,2.9,Ct-.19,.24,6.74,.38,ts),r(y-g*.12,2.9,Ct+.02,.05,6.67,.056,Zn),v>.48&&r(y-g*v*.5,(x+6.4)*.5,Ct-.96,v,x-6.4,1.82,Ze)}}for(let x of[-1,1]){let g=xt+x*l,y=g+x*f*.5,v=y+x*c*.5,M=e-c-f*.5,S=Ct-u*.5,w=(a+o)*.5;r(g+x*e*.5,(o-9)/2,S,e,o+9,u,Ze,!0),r(v,a-.11,S,c+.04,.24,u,Oa),r(g,(a-9)/2,S,f-.025,a+9,u,Oa),r(y+x*(c+M*.5),w,S,M,a-o,u,Oa),r(v,w,Ct-u,c+.18,a-o,.25,Si);for(let _=0;_<n.hallPassages;_++){let A=Ct-_*h+.018,P=A-.48,E=d-.002;if(r(v,(a+d)/2,(A+P)*.5,c+.02,a-d,.48,Ze),p>.01){let R=i?6:14;for(let C=0;C<R;C++){let I=Math.PI*C/R,L=Math.PI*(C+1)/R,k=v-c*.5*Math.cos(I),D=v-c*.5*Math.cos(L),F=E-p*(1-Math.sin(I)),B=E-p*(1-Math.sin(L)),N=d+.008;s([k,F,A],[D,B,A],[D,N,A],[k,N,A],Ze),s([k,F,P],[k,N,P],[D,N,P],[D,B,P],Oa),s([k,F,P],[D,B,P],[D,B,A],[k,F,A],ts)}}let T=A-.36*h;r(v,d+.1,T,c+.064,.25,.28,Si),r(v,d-.06,T,c*.56,.08,.152,zp);for(let R of[-1,1])r(v+R*(c*.5-.038),o+.15,A-h*.5,.095,.29,h-.035,ts),i||r(v+R*(c*.5-.025),o+1.09,A-h*.5,.084,.046,h-.022,Zn)}}}function Hp(n,t,e=!1){if(n.resortEnabled&&Bp(n,t,e),n.hallBypass||!n.hallBays)return;let{face:i,block:r}=Yn(t),s=Math.round(n.hallBays),a=n.hallLength,o=n.hallHeight,l=n.hallDeck,h=n.hallWidth,u=n.hallBeam,f=Math.min((a-u)*.63*n.hallArch,o-l-.82),c=Math.round(n.hallAisles),d=2.5+c*a,p=Ct+s*a,m=(Ct+p)/2,b=h+d,x=s*a,g=a*.48,v=f*(1-Math.sqrt(1-Math.min(1,g/(a-u))**2))>.21,M=9;function S(A,P,E,T,R,C){r(A,(P-M)/2,E,T,P+M,R,C,!0)}if(S(xt,-n.depth+.014,m,b*2+.2,x+.2,Ze),n.hallPassages&&$y(n,t,d,e),n.hallBack&&!n.hallPassages){if(!n.riverEnabled){S(xt,6.36,Ct-1.22,b*2,2.37,Ze),r(xt,6.354,Ct-.23,Math.min(h*2,8),.083,.65,Zn),r(xt,6.23,Ct-.004,Math.min(h*2,8),.17,.085,Si),r(xt,o-.1,Ct-1.5,b*2,.23,3,vi),r(xt,(o+6.2)/2,Ct-2.71,b*2,o-6.17,.32,Si);for(let A of[-1,1])r(xt+A*(h+d/2),6.46,Ct-.93,d,.24,1.8,vi),r(xt+A*(h+d/2),o-.28,Ct-2.34,d,.032,.1,Xh)}}else n.hallBack||(r(xt,6.63,Ct-.2,2*h,.23,.57,Zn),r(xt,(o+6.69)/2,Ct-.37,2*h,o-6.69,.15,vi));r(xt,(o-M)/2,p+.75,b*2,o+M,.2,vi);let w=n.hallCeiling*b,_=b-w;if(n.hallSlats&&_>.12){let A=Math.min(1.31,_*.39),P=o+A;if(r(xt,o+A*.5,Ct,_*2+.51,A,.79,Ze),n.hallBack&&n.hallPassages&&!n.riverEnabled){let T=o-7.5;r(xt,o-T*.5,Ct-.22,h*2,T,.61,Ze)}for(let T of[-1,1])r(xt+T*_,o+A*.5,m,.32,A,x+.45,Ze);let E=Math.min(n.hallSlats,Math.ceil(_/.45));for(let T=1;T<E;T++){let R=xt+_*(2*T/E-1);r(R,P-.123,m,.112,.23,x,Zn),r(R,P-.268,m,.155,.061,x,Si)}for(let T=0;T<=s;T++){let R=Ct+T*a;r(xt,P-.26,R,_*2+.36,.56,.22,vi),r(xt,P-.54,R,_*2+.28,.052,.31,ts)}}for(let A of[-1,1]){let P=xt+A*(h+d/2);S(P,l,m,d,x,Ze),r(xt+A*(h+.018),l-.046,m,.097,.105,x,ts),n.hallPassages&&(r(xt+A*(h+.14),l+.003,m,.083,.017,x-.06,Si),r(xt+A*(h+.32),l+.004,m,.18,.016,x-.08,n.hallSigns?Op:ts)),r(xt+A*b,(o-M)/2,m,.26,o+M,x+.71,Ze),r(xt+A*(b-w/2),o+.17,m,w,.34,x+.48,vi);for(let E=0;E<=c;E++){let T=xt+A*(h+.24+E*a);for(let R=0;R<=s;R++){let C=Ct+R*a;if(S(T,o+.03,C,u,u,Ze),r(T,l+.13,C,u+.113,.27,u+.113,ts),r(T,o-.34,C,u+.21,.36,u+.18,vi),R===s)continue;let I=C+a/2;if(r(T,o-.22,I,u,.44,a,vi),f>0){let k=e?6:16,D=(a-u)/2,F=T-u/2,B=T+u/2,N=o-.431,U=N+.006;for(let z=0;z<k;z++){let J=Math.PI*z/k,$=Math.PI*(z+1)/k,nt=I-D*Math.cos(J),at=I-D*Math.cos($),yt=N-f*(1-Math.sin(J)),bt=N-f*(1-Math.sin($));i([F,yt,nt],[F,bt,at],[F,U,at],[F,U,nt],Ze),i([B,yt,nt],[B,U,nt],[B,U,at],[B,bt,at],Ze),i([F,yt,nt],[B,yt,nt],[B,bt,at],[F,bt,at],Ze)}}let L=T+A*(E===c?1.07:a*.5);if(Math.abs(L-xt)>b-w||E===0){let k=E===0?T-A*(u*.5+.065):L,D=o-(E===0?.68:.132);r(k,D,I,.36,.13,g+.12,Si);for(let F of[-1,1]){r(k+F*.077,D-.072,I,.069,.047,g,Xh);let B=I+F*g*.37;E>0?r(k,o-.034,B,.21,.11,.074,Zn):v||r(k+A*.102,o-.508,B,.17,.285,.071,Zn)}}}}if(!n.resortEnabled)for(let E=0;E<n.hallRails;E++){if((E%2?1:-1)!==A)continue;let T=Ct+a*(.53+Math.floor(E/2));if(T>p-.56)break;qh(t,A,T,h,l,e,-n.depth+.014)}}for(let A=0;A<=s;A++){let P=Ct+A*a;if(w<b&&n.hallPassages)for(let E of[-1,1]){let T=Math.max(w,d+.1);r(xt+E*(b-T*.5),o-.15,P,T,.3,.27,vi)}else r(xt,o-.15,P,b*2,.3,.27,vi);if(A<n.hallSigns){let E=xt+(A%2?1:-1)*(h-1.12),T=o-1.24;r(E,T,P,1.29,.53,.137,Si),r(E,T,P,1.17,.434,.182,jy);for(let R of[-.48,.48])r(E+R,T+.61,P,.025,.83,.025,Zn);if(n.hallPassages&&n.hallCeiling<1&&r(E,o-.16,P,2.92,.24,.19,vi),!n.hallStairs&&A<s){let R=A%2?1:-1,C=xt+R*(h+1.09),I=P+a*.5,L=Math.min(2.47,a-u-.24);for(let k of[-1,1])r(C,l+.198,I+k*L*.34,.44,.39,.087,Si),r(C,l+.019,I+k*L*.34,.57,.055,.14,Zn),r(C+R*.207,l+.58,I+k*L*.34,.067,.51,.054,Zn);for(let k=0;k<3;k++)r(C+R*(k-1)*.165,l+.419,I,.153,.061,L,Vp);r(C+R*.193,l+.75,I,.076,.24,L,Vp)}}}for(let A=0;A<Math.min(s*2,n.hallStairs);A++){let P=A%2?1:-1,E=Math.floor(A/2),T=Ct+(E+.16)*a,R=Math.min(a,d-.24),C=xt+P*(h+.24+R*.5),I=Math.min(2.24,R*.68,R-u),L=Math.min(n.hallStep,o-l-2.32),k=Math.ceil(L/.179),D=a*.72/k;for(let B=0;B<k;B++){let N=l+L*(B+1)/k,U=T+(k-B-.5)*D;r(C,(l+N)/2,U,I,N-l,D,Ze,!0),r(C,N-.016,U+D*.47,I,.033,.042,Op)}let F=l+L;r(C,l+L*.5,T-.37,I,L,.74,Ze,!0),r(C,(o+l)*.5,T-.752,I+.14,o-l,.34,Ze),r(C,F+.97,T-.541,I*.66,1.94,.092,Si);for(let B of[-1,1]){r(C+B*I*.149,F+.93,T-.489,I*.292,1.85,.017,Ky);let N=C+B*(I*.5-.081),U=Yr(t,5.125),z=[N,F+.85,T+D*.47],J=[N,l+.85+L/k,T+(k-.53)*D];ie(U,z,J,.037,Zn),ie(U,[N,z[1],T-.58],z,.037,Zn);for(let $ of k===2?[0,1]:[0,Math.floor(k*.5),k-1]){let nt=T+($+.47)*D,at=F-L*$/k;ie(U,[N,at,nt],[N,at+.85,nt],.029,Zn)}}r(C,F+1.984,T-.52,I*.7,.098,.23,Si),r(C,F+1.987,T-.391,I*.62,.06,.047,Xh)}}var kt=-.72,an=Math.PI*2,Vt=[-1,1],Jn=120,Mc=121,wi=122,fi=123,wr=124,Gp=125,Kn=126,za=127,Mt=140,Ae=141,Gt=142,fe=143,en=144,bn=145,cn=146,$n=147,An=148,Yh=149,Va=150,Ai=151,zo=152,vc=153,Tn=154,Bi=155,Pn=156,Wp=157,es=158,nn=159,jh=160,Pt=161,xn=162,qp=163,Sc=164,Xp=165,Zh=166,Yp=167,jp=168,Zp=169,Jp=170,_t=[0,0,1],Zt=[0,1,0],{sin:bc,cos:xc,hypot:yc}=Math;function W(n,t,e=1){return[n[0]+t[0]*e,n[1]+t[1]*e,n[2]+t[2]*e]}function Ie(n,t,e){return W(n,W(t,n,-1),e)}function $i(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function _i(n){let t=yc(...n)||1;return[n[0]/t,n[1]/t,n[2]/t]}function re(n,t,e,i){return r=>{let s=1-r,a=s*s*s,o=3*s*s*r,l=3*s*r*r,h=r*r*r;return[a*n[0]+o*t[0]+l*e[0]+h*i[0],a*n[1]+o*t[1]+l*e[1]+h*i[1],a*n[2]+o*t[2]+l*e[2]+h*i[2]]}}function Kp(n,t){let{block:e,face:i}=Yn(n);function r(c,d,p,m,b=8,x=1,g=!0,y=_t){let v=t?Math.ceil(m*.58):m,M=t?Math.max(4,Math.ceil(b*.6)):b,S=P=>typeof d=="number"?d:d(P),w=[],_=[],A=y;for(let P=0;P<=v;P++){let E=P/v,T=c(E),R=Math.max(0,E-.001),C=Math.min(1,E+.001),I=W(c(C),c(R),-1),L=_i(I),k=$i(A,L),D=_i(yc(...k)<.01?$i(Math.abs(L[2])>.94?Zt:_t,L):k);A=$i(L,D);let F=S(E),B=(S(C)-S(R))/Math.max(1e-6,yc(...I)),N=[],U=[];for(let z=0;z<M;z++){let J=an*z/M,$=xc(J),nt=bc(J);N.push(W(W(T,D,$*F),A,nt*F*x)),U.push(_i(W(W(W([0,0,0],D,$),A,nt/x),L,-B)))}for(let z=0;z<M;z++){let J=(z+1)%M,$=N[z],nt=N[J],at=w[z],yt=w[J];!$||!nt||(at&&yt&&(n(at,yt,nt,5.125,p,_[z],_[J],U[J]),n(at,nt,$,5.125,p,_[z],U[J],U[z])),g&&P===0&&n(T,nt,$,5.125,p),g&&P===v&&n(T,$,nt,5.125,p))}w=N,_=U}}function s(c,d,p,m,b=9){r(x=>Ie(c,d,x),p,m,1,b)}function a(c,d,p,m,b=20){s(W(c,_t,-p/2),W(c,_t,p/2),d,m,b)}function o(c,d,p,m){r(b=>W(c,[xc(an*b)*d,bc(an*b)*d,0]),p,m,44,8,1,!1)}function l(c,d,p,m,b,x=0){let g=xc(x),y=bc(x),v=(T,R,C)=>W(c,[T*g-R*y,T*y+R*g,C]),M=m/2,S=.16*Math.min(d,p),w=t?0:Math.min(.08,S*.31,.32*m),_=(T,R=0)=>{let C=d/2-R,I=p/2-R;return[v(-C+S,-I,T),v(C-S,-I,T),v(C,-I+S,T),v(C,I-S,T),v(C-S,I,T),v(-C+S,I,T),v(-C,I-S,T),v(-C,-I+S,T)]},A=_(-M),P=_(M-w),E=w?_(M,w):P;for(let T of[0,1,2,3,4,5,6,7]){let R=[1,2,3,4,5,6,7,0][T];i(A[T],A[R],P[R],P[T],b),w&&i(P[T],P[R],E[R],E[T],b),T&&T<7&&(n(E[0],E[T],E[R],5.125,b),n(A[0],A[R],A[T],5.125,b))}}function h(c,d,p=1,m=$n){let b=Math.max(1,Math.ceil(yc(...W(d,c,-1))/1.25));for(let x=0;x<=b;x++){let g=Ie(c,d,x/b);e(g[0],g[1]+p/2,g[2],.055,p,.055,m)}s(W(c,Zt,p),W(d,Zt,p),.036,m,6),t||s(W(c,Zt,p*.49),W(d,Zt,p*.49),.023,m,5)}function u(c,d,p,m,b,x=p){let g=_i($i(W(d,c,-1),_t));function y(S,w,_,A){return W(W(S,g,_*w*.5),_t,A*m*.5)}let v=[y(c,p,-1,-1),y(c,p,1,-1),y(c,p,1,1),y(c,p,-1,1)],M=[y(d,x,-1,-1),y(d,x,1,-1),y(d,x,1,1),y(d,x,-1,1)];for(let S of[0,1,2,3]){let w=[1,2,3,0][S];i(v[S],M[S],M[w],v[w],b)}i(v[0],v[1],v[2],v[3],b),i(M[3],M[2],M[1],M[0],b)}function f(c,d,p){s(W(c,Zt,-4),c,d,p,16);let m=b=>W(c,[d*.94*xc(b*an/10),-.034,d*.94*bc(b*an/10)]);for(let b=0;b<10;b++)n(W(c,Zt,-.034),m(b+1),m(b),4,.74)}return{tube:r,rod:s,disc:a,torus:o,beam:u,block:e,face:i,panel:l,railing:h,foot:f,preview:t}}var{sin:Ha,cos:_c}=Math;function Qp({disc:n,torus:t,panel:e,beam:i,preview:r},s,a){let o=s.machineIris,l=Math.round(s.machineArmor),h=an/Math.max(l,8);n(W(a,_t,-.13*o),1.11*o,.19*o,Pt,56);for(let u of[1.13,.82,.57])t(W(a,_t,.12*o),u*o,.046*o,u>.9?Gt:Mt);t(W(a,_t,.24*o),.486*o,.019*o,bn);for(let u=0;u<l;u++){let f=Math.PI/2+(u-(l-1)*.5)*h,c=u%3===0?.039:0,d=(b,x,g)=>W(a,[b*_c(f)-x*Ha(f),b*Ha(f)+x*_c(f),g+c],o),p=h*.84*o,m=u%4===1?Tn:u%2?xn:Pt;if(e(d(.995,0,.106),.47*o,p,.36*o,m,f-.105),e(d(1.069,-.012,.293),.263*o,.79*p,.058*o,Mt,f),e(d(1.09,-.01,.339),.184*o,.68*p,.061*o,m,f),e(d(.765,0,.173),.3*o,.6*p,.244*o,Pt,f-.27),i(d(.94,.015,.342),d(.655,.083,.344),.064*o,.046*o,Gt,.047*o),n(d(.864,0,.367),.067*o,.047*o,Mt,10),n(d(.864,0,.395),.039*o,.023*o,u%3?Gt:bn,8),u%2===0)e(d(1.26,-.004,.068),.21*o,.45*p,.31*o,Pt,f),e(d(1.29,-.004,.237),.067*o,.32*p,.037*o,u%4?Pt:cn,f),e(d(1.07,.009,.375),.084*o,.61*p,.017*o,en,f);else for(let b of[-1,0,1])e(d(1.093,b*h*.118,.375),.119*o,.019*o,.022*o,b?fe:bn,f);if(!r)for(let b of Vt)n(d(.984,b*h*.31,.302),.018*o,.048*o,Gt,6)}}function $p({rod:n,block:t},e,i){n(e,W(e,Zt,i),.052,Mt,6),n(e,W(e,Zt,i*.57),.096,Pt,7),t(e[0],e[1]+i,e[2],.12,.22,.12,cn)}function Jh({block:n,beam:t,railing:e},i,r,s,a){n(i,r,s,a,.18,1.32,Ai),n(i,r-.13,s+.63,a,.16,.13,Pt);for(let o of Vt){let l=i+o*(a/2-.53);t([l,r-.83,s-.55],[l-.37*o,r-.1,s+.37],.16,.27,Mt),n(l,r-.18,s+.68,1.05,.13,.14,en)}e([i-a/2,r+.08,s+.61],[i+a/2,r+.08,s+.61],.89,$n)}function t1(n,t){let{block:e,panel:i,beam:r,rod:s,disc:a,tube:o,preview:l}=n,h=t.machinePylons;for(let u of Vt){let f=h*(u===1?.87:1),c=kt+u*(t.machineWidth+2.48),d=(b,x,g)=>[c+u*b,x,g];e(c,f*.5-1.8,-4.51,4.25,f+3.6,5.42,Bi,!0),e(c+u*2.1,f*.45-1.6,-6.9,2.74,f*.9+3.2,4.82,Pt,!0),i(d(.3,f*.51,-1.87),3.58,f*.95,.53,Mt);let p=Math.max(1,Math.round(f/3.3)),m=f/p;for(let b=0;b<p;b++){let x=(b+.5)*m;i(d(.14,x,-1.34),3.48,m*.86,.62,b%2?Pt:xn),i(d(.64,x,-.99),1.94,m*.59,.22,An);for(let g=0;g<4;g++)e(c+u*(.03+g*.36),x,-.863,.16,m*.48,.12,Mt);if(i(d(-1.16,x,-1.02),.72,m*.74,.31,b%2?Tn:Pt),i(d(-1.16,x+.21*m,-.84),.34,.13*m,.09,b%2?cn:bn),!l)for(let g of Vt)a(d(1.49,x+g*m*.33,-.995),.076,.09,Mt,6)}for(let b of Vt){let x=d(b*2.39,-.56,-.89),g=d(b*1.41,f*.49,-1.11);r(x,g,.98,1.22,Pt,.66),r(W(x,_t,.68),W(g,_t,.68),.58,.27,Tn,.41),r(W(x,_t,.86),W(g,_t,.86),.29,.17,Mt,.17);let y=c+u*(2.32+.32*b);s([y,-1,-.78],[y,f*.81,-.78],.121,Pn,8);for(let v=0;v<p;v++){let M=(v+.21)*m*.83;s([y,M,-.78],[y,M+.123,-.78],.169,Pt,8)}}i(d(0,f-.3,-3.49),4.81,1.17,4.43,Pt),i(d(0,f-.13,-1.09),3.76,.61,.44,es),e(c,f+.23,-.86,4.88,.11,.49,Gt),f>5&&Jh(n,c,f*.43,-.23,4.74),f>10&&Jh(n,c,f-.73,-.46,4.94);for(let b=0;b<3;b++){$p(n,d(1.51-b*1.15,f,-2.93),1.41+(b===0?2.19:.41*b));let x=d(1.01+b*.29,f*.83,-.72);o(re(x,W(x,[0,-2.3,.17]),d(5.23,f*.37,.11*b),d(7.9,f*.76,-6)),.045+.016*b,fe,13,6)}e(c+u*6.54,f*.54-1.8,-9.62,4.23,f*1.08+3.6,5.61,Pt);for(let b=0;b<4;b++){let x=-10.2-b*.46,g=4.8+1.05*b,y=f*(1.02+.26*Ha(.73+3*b+u));e(c+u*g,y*.5-1.6,x,1.76,y+3.2,4.7,Bi),e(c+u*g,y-.51,x+2.37,1.42,.29,.14,es),b%2&&$p(n,d(g,y,x),1.93)}if(t.machineIris>0){let b=t.machineIris;for(let x of Vt){let g=[kt+u*.86*b,6.5+(.63+.28*x)*b,-3.4+.2*b],y=d(-1.87,f*(.56+x*.21),-2.28);s(g,y,.218,Mt),s(W(g,_t,.36),W(y,_t,.36),.081,Gt)}}}}function Qy({disc:n,torus:t,rod:e,tube:i,block:r},s,a,o){let l=(h,u,f)=>W(s,[a*h,u,f],o);i(re(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*o,Pn,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*o,Pn,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*o,Pt,10);r(...l(0,0,.19),.55*o,.43*o,.51*o,Mt),n(l(0,0,.47),.25*o,.24*o,Gt,12),n(l(0,0,.64),.083*o,.37*o,Pt,8),t(l(0,0,.83),.41*o,.053*o,Va);for(let h=0;h<5;h++){let u=an*h/5;e(l(0,0,.83),l(.4*Ha(u),.4*_c(u),.83),.032*o,Va,6)}}function e1(n,t){let{block:e,rod:i,beam:r,tube:s,panel:a,disc:o,railing:l}=n,h=Math.round(t.machineLab),u=Math.max(5.6,t.machineWidth+1.39),f=6.43+h*3.36;e(kt,f/2-1.72,-6.86,2*u+3.8,f+3.44,1.55,Bi,!0);for(let c=0;c<h;c++){let d=6.41+3.36*c,p=kt+(c%2?1.89:-1.89);e(kt,d+2.86,-5.17,2*u+1,.48,1.88,Pt),e(p,d+1.69,-5.69,6.8,1.99,.81,Mt);for(let m=0;m<9;m++){let b=p+(m-4)*.73;e(b,d+1.89,-5.21,.64,1.17,.15,m===2+c?fe:es),e(b,d+1.12,-5.24,.64,.33,.14,An)}Jh(n,kt,d+.12,-4.42,u*2+.4);for(let m of Vt){let b=kt+m*(u-.17);e(b,d+2.47,1.44,.56,1.51,14.76,Pt);for(let x of[-3,1.21,5.42])r([b,d+.89,x],[b-1.47*m,d+2.66,x],.23,.23,Pt),e(b-m*1.27,d+2.16,x,1.59,.21,.38,fe),e(b-m*1.27,d+2.01,x,1.43,.087,.19,Wp)}}for(let c of Vt){let d=kt+c*u,p=(x,g,y)=>[d+x*c,g,y];e(d+c*1.08,f*.5-1.75,1.24,1.81,f+3.5,15.29,Bi,!0);for(let x=0;x<4;x++){let g=-3.86+x*3.88;e(d,f*.5,g,.68,f,1.1,Pt),e(d-c*.2,1.12,g,.44,2.26,1.29,nn),c===1&&e(kt,f-.08,g,u*2,.52,.46,Mt),Qy(n,p(-.59,3.29-x*.17,g+.9),c,1.24-x*.063);for(let y=0;y<3;y++){let v=5.54+.42*y,M=p(-.42,v,g),S=p(-.42,v,g+3.88);i(M,S,y===2?.132:.183,y===1?nn:Pt,9),i(M,W(M,_t,.15),.221,Gt)}}e(d-.49*c,1.74,1.27,1.39,.18,14.45,Ai),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,Pn);let m=kt+c*2.42,b=[m,5.27,-2.72];s(re([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,Pt,16,12);for(let x=0;x<3;x++){let g=m+c*(1.21+x*.56),y=6.63+x*.21;s(re([g,3.47,-3.01],[g,7.62,-3.01],[g,y,-3.14],[g,y,-6.54]),.13,x===1?Pn:Mt,11,8)}a(W(b,Zt,.18),1.02,.71,.2,Mt),e(kt+c*2.64,5.59,-2.62,.43,.098,.11,cn),o(W(b,_t,.13),.107,.08,Gt,8),e(kt+c*1.66,3.16,-2.982,.14,6.17,.15,en),e(d-c*.33,6.78,1.72,.56,.49,13.04,Mt)}}function n1({rod:n,tube:t,block:e,preview:i},r){let s=Math.round(r.machineCables),a=Math.max(4.75,r.machineWidth+.93),o=Math.max(7.92,r.machinePylons*.91,6.23+Math.round(r.machineLab)*2.84);for(let l=0;l<s;l++){let h=-2.85+l*1.48,u=o+.61*Ha(l*4.77),f=.83+1.69*(.5+.5*_c(l*13.79));for(let c of Vt){let d=kt+c*a;n([d,-2,h],[d,u+.29,h],.157,Pt,8),e(d,u,h,.73,.51,.46,Mt),e(d,u+.28,h,.43,.11,.28,cn),l&&n([d,u-.23,h],[d,u-1.1,h-1.48],.093,Pt,7)}for(let c=0;c<(i?2:4);c++){let d=[kt-a,u,h+.087*c],p=[kt+a,u-.13,h+.087*c],m=f*(1+c*.16),b=re(d,W(d,[.29*a,-m,.57]),W(p,[-.44*a,-m+.22*c,.57]),p);if(t(b,c===0?.094:.049,c===3?Pn:fe,20,6),c===0)for(let x of[.14,.89])n(b(x-.008),b(x+.008),.138,Gt,7)}}}function tM({block:n,beam:t,foot:e,railing:i,rod:r,torus:s,panel:a},o,l,h){let u=1.18*h;for(let f of Vt){let c=o+f*.77*u;e([c,.23,l],.24*h,Mt),n(c,.33,l,.21*h,.16,1.43*h,Pn),n(c,.5,l+.52*h,.26*h,.09,.17*h,Pt),r([c-.17*h,.59,l+.52*h],[c+.17*h,.59,l+.52*h],.05,Gt,7),n(o+f*.59*u,.24,l+.71*h,.53*u,.19,.06,en);let d=[c,.19,l+.81*h];s(d,.16*h,.067*h,fe),r([c,.38,l+.68*h],W(d,Zt,.14*h),.034,Mt)}n(o,.36,l,2*u,.24,1.41*h,Ai),n(o,.17,l,1.81*u,.15,1.32*h,Mt),n(o-u-1.23,.36,l,2.46,.24,1.41*h,Ai),t([o-.69*u,.01,l],[o-u-1.4,.24,l],.13,.47,Pt),i([o-u-2.43,.46,l+.63*h],[o-u-.08,.46,l+.63*h],.89,Pt),i([o-u-2.43,.46,l-.63*h],[o-.35*u,.46,l-.63*h],.89,nn),a([o-u-1.25,.86,l+.66*h],.74,.42,.07,Mt),n(o-u-1.25,.96,l+.71*h,.48,.06,.08,bn)}function i1(n,t){let{block:e,beam:i,disc:r,rod:s,tube:a,panel:o,torus:l,preview:h}=n,{x:u,z:f,reach:c,elbow:d}=xf(t);tM(n,u,f,Math.max(.63,c));let p=(S,w,_)=>[u+c*S,.48+c*w,f+c*_],m=(S,w,_,A)=>{r(S,w*c,_*c,Mt,14),r(W(S,_t,(_/2+.012)*c),w*.79*c,.045*c,A,12),r(W(S,_t,(_/2+.053)*c),w*.36*c,.059*c,Gt,6)};for(let S of Vt){let w=p(.36*S-.047,.23,.17*S),_=p(.36*S+.121,.807,.23*S),A=p(.186*S,1.37,.043*S),P=W(w,[.067,-.139,.05],c);e(...P,.47*c,.18*c,.54*c,fe),o(W(P,Zt,.088*c),.47*c,.17*c,.54*c,Pt),o(W(P,[.16,.046,.13],c),.22*c,.146*c,.36*c,en);for(let T of Vt)s(W(w,_t,.114*c*T),W(_,_t,.114*c*T),.049*c,Gt,7),s(W(w,_t,.114*c*T),W(Ie(w,_,.63),_t,.114*c*T),.078*c,Mt,7);i(W(w,_t,.161*c),W(_,_t,.161*c),.133*c,.11*c,xn,.24*c),i(A,_,.282*c,.269*c,Mt,.185*c),i(W(A,_t,.141*c),W(Ie(A,_,.68),_t,.141*c),.264*c,.11*c,S>0?xn:Ae,.192*c),i(W(Ie(A,_,.27),_t,.21*c),W(Ie(A,_,.43),_t,.21*c),.241*c,.022*c,nn),m(w,.117,.38,Ae),m(_,.162,.37,S>0?Ae:xn),m(A,.141,.33,Pt);let E=re(A,W(A,[-.42,.03,-.09],c),W(_,[-.29,-.1,-.12],c),_);a(E,.036*c,fe,8,6)}o(p(0,1.391,0),.571*c,.293*c,.44*c,Pt),o(p(.023,1.42,.229),.431*c,.17*c,.043*c,en),s(p(0,1.48,0),p(.06,2.06,0),.156*c,Gt);for(let S of Vt){let w=p(.168*S,1.5,0),_=p(.27*S+.072,2.07,.044);s(w,_,.079*c,Mt),s(Ie(w,_,.21),Ie(w,_,.79),.093*c,Pn),a(re(p(.19*S,1.57,-.075),p(.44*S,1.73,-.24),p(.52*S,1.87,-.24),_),.042*c,fe,8)}o(p(-.159,2.12,-.288),.87*c,.92*c,.38*c,Pt),o(p(-.508,2.12,-.271),.27*c,.76*c,.41*c,nn),s(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*c,Mt,6),s(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*c,cn,6),a(re(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*c,fe,13),o(p(.028,2.18,0),.81*c,.657*c,.57*c,Pt,-.092),o(p(.072,2.22,.258),.702*c,.463*c,.19*c,xn,-.092),o(p(.014,2.26,.369),.436*c,.174*c,.079*c,An,-.092),o(p(.232,2.094,.387),.272*c,.093*c,.048*c,nn,-.092);for(let S=0;S<3;S++)e(...p(-.213+S*.074,2.11,.39),.043*c,.09*c,.026*c,S===2?cn:jh);s(p(.116,2.38,0),p(.174,2.87,.086),.141*c,fe),s(p(.139,2.512,0),p(.175,2.64,.064),.187*c,Gt),o(p(.185,2.831,.078),.706*c,.491*c,.532*c,Ae,-.09),o(p(.216,2.841,.319),.626*c,.341*c,.166*c,Mt,-.09),o(p(.2,3.073,.113),.763*c,.132*c,.592*c,xn,-.09);for(let[S,w,_,A]of[[.21,2.86,.132,bn],[-.004,2.862,.061,jh],[.42,2.837,.062,cn]])r(p(S,w,.403),_*c,.067*c,vc,14),r(p(S,w,.443),_*.75*c,.027*c,A,14),h||l(p(S,w,.436),_*.85*c,_*.088*c,Gt);for(let S of Vt)s(p(.21+S*.32,2.61,.431),p(.21+S*.32,2.98,.427),.021*c,Mt,6);s(p(-.11,2.61,.431),p(.53,2.61,.431),.028*c,Gt,6);let b=p(-.468,2.31,-.026),x=p(-.84,1.746,.059),g=p(-.692,1.254,.084);i(b,x,.241*c,.22*c,Mt),i(x,g,.199*c,.26*c,Ae,.16*c),s(W(x,_t,.14*c),W(g,_t,.14*c),.043*c,Gt),o(W(b,_t,.087*c),.412*c,.37*c,.33*c,Ae,-.36),m(b,.152,.57,xn),m(x,.13,.32,Pt),m(g,.124,.29,xn),l(p(-.72,.911,.077),.236*c,.062*c,Pn);for(let S of Vt)i(g,p(-.69+S*.087,1.104,.087),.071*c,.155*c,Mt),i(p(-.69+S*.087,1.104,.087),p(-.7+S*.04,1.053,.087),.071*c,.155*c,Pt);let y=p(.524,2.35,.152),v=p(1.353,1.78,.29),M=p(1.53,1.61,.29);i(y,d,.212*c,.274*c,Mt),s(W(y,_t,.133*c),W(d,_t,.133*c),.054*c,Pn),o(y,.403*c,.317*c,.376*c,Tn,-.12),m(y,.146,.42,Ae),i(d,v,.241*c,.234*c,Sc,.154*c),i(W(d,_t,.111*c),W(Ie(d,v,.74),_t,.111*c),.217*c,.135*c,Xp,.169*c),i(W(Ie(d,v,.31),_t,.194*c),W(Ie(d,v,.57),_t,.194*c),.152*c,.041*c,Yp),a(re(d,W(d,[.09,.31,0],c),W(v,[-.12,.31,0],c),v),.031*c,Zp,8,6),m(d,.157,.432,xn),r(v,.139*c,.26*c,Sc,12),r(W(v,_t,.144*c),.075*c,.059*c,jp,9),s(v,M,.082*c,Zh,8);for(let S of Vt){let w=W(M,[S*.176,-.171,0],c);i(M,w,.108*c,.143*c,Sc,.091*c),i(w,W(M,[S*.074,-.332,0],c),.082*c,.123*c,Zh,.031*c)}}function Kh(n,t,e){let{block:i,foot:r,beam:s,panel:a,rod:o,tube:l,preview:h}=n,{y:u,z:f}=yf(t),c=kt+e*ha(t),d=(m,b,x)=>[c+m*e,u+b,f+x];r(d(.15,-.23,-.19),.439,Pt);for(let m=0;m<3;m++){let b=-.31-m*.27;o(d(.15,b-.059,-.19),d(.15,b+.059,-.19),.464,m===1?Ae:Mt,14)}for(let m of Vt)s(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,Gt);i(...d(.21,-.221,-.17),1.62,.197,.98,Mt),i(...d(.21,-.217,.34),1.46,.132,.034,en),a(d(.21,-.091,-.21),1.38,.123,.81,Tn),i(...d(.29,-.023,.013),.56,.048,.063,cn);for(let m of Vt){let b=d(.24+m*.54,.003,-.19);o(W(b,Zt,-.17),W(b,Zt,.087),.057,Pt,7),i(...b,.26,.111,.16,Pn)}if(t.machineArms<.5)s(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,Pt),s(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,Pt);else{let m=d(t.machineWidth-ha(t),1.52-u,.12);l(re(m,W(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,fe,13,7)}a(d(.034,.796,-.14),.288,.386,.387,Pt),l(re(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,fe,9,6),o(d(.061,.683,-.114),d(.026,.27,-.045),.119,Pn),o(d(.027,.31,-.052),d(0,.078,0),.076,Gt),o(d(0,.089,0),d(0,-.009,0),.078,qp,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let b=.033+.019*Math.sin(an*.29*m);o(d(0,-b,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),Jp+m/256,5)}}function r1(n,t){let{block:e,beam:i,rod:r,disc:s,torus:a,face:o,railing:l,panel:h,tube:u,preview:f}=n,c=t.machineHull,d=c+.07,p=kt+t.machineWidth+4.11,m=t.machineZ+6.37,b=T=>[p+3.12*(1-T),0,m-15.86*(1-T)],x=(T,R,C)=>W(b(T),[.981*C,R,.193*C]),g=T=>3.07*Math.sqrt(Math.max(0,1-T**5))+.021,y=(T,R,C,I=0)=>{let L=Math.max(.014,g(R)-I)*(.78+.22*C);return x(R,c*C,T*L)},v=16,M=6,S=t.machineBreach;for(let T of[.16,.32,.48,.64,.8,.91])n.foot(x(T,Math.min(.16,.34*c),0),.76*g(T),Mt);for(let T=0;T<v;T++){let R=T/v,C=(T+1)/v;o(y(-1,R,1),y(-1,C,1),y(1,C,1),y(1,R,1),Ai);for(let I of Vt){let L=(z,J,$=0)=>y(I,z,J,$),k=L(R,1),D=L(C,1),F=L(R,0),B=L(C,0),N=(z,J,$,nt,at)=>{I<0?o(z,J,$,nt,at):o(nt,$,J,z,at)};N(W(F,Zt,-3),W(B,Zt,-3),B,F,nn),N(L(R,0,.54),L(C,0,.54),L(C,1,.54),L(R,1,.54),Mt),T>0&&T<v-1&&(r(L(R,.04,.15),L(R,1,.15),.107,nn,7),r(L(R,.17,.13),L(C,.17,.13),.076,Pn,6));let U=.729+.027*Math.sin(T);for(let z=0;z<M;z++){let J=z/M,$=(z+1)/M,nt=Math.hypot(((R+C)*.5-U)*3.3,((J+$)*.5-.57)*1.37),at=I<0?S*(.71+.15*Math.sin(T*2.61+z*7.43))-nt:-1;if(at>.071)continue;let yt=at>0?-.43:0,bt=z===0?nn:z===M-1?xn:T%7===4&&z===1?Tn:Pt;N(L(R,J),L(C,J,yt),L(C,$),L(R,$),bt)}if(r(k,D,.103,Mt,7),I>0||R<.46||R>.79||S<.43?l(k,D,.81,Pt):r(k,W(k,[-S*.66,.64,S*.31]),.042,nn,6),T===v-1){r(D,B,.094,nn,8);for(let z=1;z<11;z++){let J=z*.061;r(L(.979,J,-.032),L(z%2?.994:.987,J,-.065),.036,xn,6)}}}}let w=y(-1,.947,.76,-.11);s(w,.416,.25,nn,16),s(W(w,_t,.13),.31,.061,fe,16),a(W(w,_t,.17),.35,.054,Pt);let _=re(W(w,_t,.21),W(w,[.24,-1.17,.54]),x(1.02,.17,-1.33),x(1.06,-.78,-1.22));if(u(_,.068,Mt,19,7),!f)for(let T=0;T<18;T+=2)r(_(T/18),_((T+1)/18),.09,Pn,6);let A=x(.27,d,0),P=(T,R,C)=>W(A,[T,R,C]);e(...P(0,1.01,0),4.13,2.02,3.97,xn),e(...P(0,2.11,0),4.37,.19,4.21,Pt),h(P(-.17,2.98,.32),4.61,1.61,3.47,xn);for(let T=0;T<6;T++)e(...P(-2+T*.72,3.08,2.082),.605,.81,.143,es),e(...P(-2+T*.72,1.06,2.007),.603,.73,.12,An);e(...P(-.19,3.24,2.17),4.33,.06,.061,Pt);for(let T of Vt){let R=x(.84,d,T*1.09);r(R,W(R,Zt,.57),.084,Pt,8),r(W(R,[0,.56,-.2]),W(R,[0,.56,.2]),.071,Gt,7)}for(let T=0;T<4;T++)e(...P(-2.481,3.08,-.86+T*.79),.18,.81,.63,es);e(...P(-.12,3.86,.31),4.99,.21,3.81,Pt),l(P(-2.29,4,2),P(2.13,4,2),.83);for(let T of Vt){let R=x(.56,d,1.79*T);r(R,W(R,Zt,1.03),.284,nn,10),r(W(R,Zt,.94),W(R,Zt,1.16),.328,Pt,10),e(...x(.76,d+.26,T*.81),.33,.52,.46,Mt);let C=P(1.21*T,4.17,0),I=P(.21,7.87,.53);r(C,I,.032,fe,6)}r(P(.21,3.81,.53),P(.21,8.41,.53),.093,Pt),e(...P(.21,7.14,.53),2.43,.106,.16,nn),e(...P(.21,8.52,.53),.18,.25,.18,cn);let E=x(.68,d,0);r(E,W(E,Zt,3.67),.117,Mt),r(W(E,Zt,3.49),W(E,Zt,3.76),.156,bn);for(let T of Vt){let R=x(.41,d+3.91,T*1.67);u(re(R,W(R,Zt,-1.62),W(E,Zt,1.49),W(E,Zt,3.41)),.033,fe,10,6)}i(x(.59,d,1.47),x(.64,d+2.93,.84),.31,.41,Tn),i(x(.64,d+2.93,.84),x(.81,d+1.36,1.63),.264,.43,nn)}function eM(n,t,e,i){let{block:r,beam:s,rod:a,panel:o,railing:l,tube:h,disc:u}=n,f=(g,y,v=0)=>W(t,[g*e,y,v]);r(...f(0,-1.86),7.31,5.39,5.47,Bi);for(let g of Vt){let y=f(g*2.8,.73),v=f(g*1.41,i*.59);s(y,v,1.48,1.86,Pt,.91),s(W(y,_t,1.06),W(v,_t,1.06),.33,.31,nn),a(f(g*2.91,.73,-1.81),v,.31,Pt,7)}let c=i*.59;r(...f(0,c),5.73,.77,4.21,Pt),r(...f(0,c-.28,2.17),5.61,.36,.19,en),l(f(-2.76,c+.36,2.01),f(2.76,c+.36,2.01),.93,Pt),a(f(0,c+.24),f(0,c+1.43),1.69,Mt,12),o(f(-1.09,c+2.43),4.51,2.46,3.62,Tn),r(...f(-3.26,c+1.76),2.22,1.68,3.95,Bi),r(...f(1.31,c+1.59,1.63),1.68,2.23,2.05,xn),r(...f(1.31,c+1.79,2.69),1.44,1.43,.12,es);let d=f(.63,c+2.83,1.46),p=f(8.81,i+3.27,1.46),m=f(-1.01,i+.43);for(let g of Vt)s(f(-.93+g*1.81,c+2.81),m,.32,.37,Pt);for(let g of[-.65,.65])a(W(m,[0,0,g]),W(p,[0,0,g]),.058,fe,6);a(m,f(-3.36,c+1.46),.084,fe,6);let b=(g,y)=>W(Ie(d,p,g),[e*y*(.86-.34*g),0,0]);for(let g of Vt)s(b(0,g),b(1,g),.23,.49,nn,.17);for(let g=0;g<11;g++){let y=g%2?1:-1;s(b(g/11,y),b((g+1)/11,-y),.107,.18,Pt)}u(d,.91,1.11,Pt,12),u(p,.48,.74,Mt,10),r(...W(m,Zt,.19),.26,.47,.27,cn);let x=W(p,Zt,-i*.42);for(let g of Vt)a(W(p,[g*.22,0,0]),W(x,[g*.22,0,0]),.043,fe,6);o(x,.77,.86,.59,en),h(re(W(x,Zt,-.35),W(x,Zt,-1.62),W(x,[.82,-1.38,0]),W(x,[.52,-.79,0])),.091,Mt,8,7)}function s1(n,t){let e=Math.round(t.machineCranes);for(let i=0;i<e;i++){let r=i%2?1:-1,s=Math.floor(i/2),a=kt+r*(t.machineWidth+5.63+s*7.71),o=-14.42-s*4.42-i%2*6.37,l=11.93+1.91*Math.cos(7.21*i);eM(n,[a,0,o],-r,l),n.block(a,-1.66,o-1.21,12.63,4.75,6.71,Bi)}}var{sin:Me,cos:Ns,hypot:nM}=Math;function iM({tube:n,foot:t,disc:e,preview:i},r){let s=r.machineWidth,a=r.machineHeight,o=Math.round(r.machineRibs),l=r.machineRibStep,h=Math.round(r.machineJoints);for(let u=0;u<o;u++){let f=r.machineZ+u*l;for(let d of Vt){let p=x=>{let g=Me(x*Math.PI),y=s*(1-x*x*x-.165*g+.18*g*g*g);return[kt+d*y,a*x+.41*g,f-.69*g-.28*Me(x*an)]},m=p(0);t(W(m,Zt,.29),.69,wi),n(p,x=>.26+.29*(1-x)**6+.13*x**4,Mc,30,12,1.12);for(let x=0;x<h;x++){let g=(x+.5)/h,y=p(g),v=Me(Math.PI*g),M=.36+.33*(1-g)**7+.21*g**6,S=_=>p(g+(_-.5)*.87/h);n(S,_=>M*(.94+.15*Me(_*Math.PI)-.17*_),Jn,4,10,1.08);let w=W(y,_t,M*.97);if(r.machineNerves>=.5&&(x+u)%3)for(let _ of Vt){let A=re(W(S(.09),_t,.69*M),W(w,[.79*_,.38,.29],M),W(w,[.44*_,.67,.72],M),W(S(1),[.17*_,.04,1.21],M));n(A,P=>M*(.041+.234*Me(Math.PI*P)),_<0?Kn:fi,6,6,.71)}else e(w,M*.39,M*.42,wi,10),(!i||x%2===0)&&e(W(w,_t,M*.231),M*.19,M*.075,x%4===0?wr:fi,8);if(r.machineSweep>0){let _=r.machineNerves>=.5?1+.21*Me(g*an+u*1.19):1,A=(.52+.77*v)*r.machineSweep*_,P=re(y,W(y,[d*.74,.17,.31],A),W(y,[d*.97,.71,.38],A),W(y,[d*.83,1.17,.14],A));n(P,E=>.011+M*.57*(1-E)**1.35,fi,5,6,.72)}}for(let x of Vt)n(y=>W(p(y),[x*.26*d,.04*y,.37+.24*(1-y)**4+.15*y**7]),.066,x>0?Kn:fi,25,6);for(let x=0;x<Math.round(r.machineNerves);x++){let g=.22+.138*x,y=M=>W(p(M),[-d*(.439+.043*x-.17*(1-M)**14),-.11*M,.22+.073*x+.063*Me(14*M+x)]);n(M=>y(g*M),.021+x*.003,za,16,6);let v=y(g);if(e(v,.104,.11,wi,9),e(W(v,_t,.061),.061,.043,wr,8),u+1<o){let M=W(v,_t,l),S=re(v,W(v,[-d*.28,-.41,.34*l]),W(M,[-d*.17,-.84,-.33*l]),M);n(S,.038,x%2?za:Kn,13,6)}}if(r.machineNerves>=.5){for(let g=0;g<4;g++){let y=.625+g*.072,v=p(y),M=re(v,W(v,[-.37*d,.74,.49]),[kt+d*(.41+g*.16),a-.16,f-.61+g*.17],[kt+d*(.37+.15*g),a-.91-.13*g,f+.41]);n(M,S=>.024+.152*(1-S)+.049*Me(S*Math.PI),g%2?Kn:fi,12,8,.87),!i&&g===1&&n(S=>W(M(S),_t,.12*(1-S)+.034),.024,za,12,6)}let x=p(.05);n(re(x,W(x,[d*.19,.47,.81]),W(x,[-d*.71,.97,.72]),W(x,[-d*.72,1.41,.19])),g=>.019+.174*(1-g),fi,9,8)}let b=W(m,[-.46*d,1.16,.42]);if(e(b,.144,.19,Kn,14),e(W(b,_t,.097),.102,.023,wr,12),u+1<o)for(let x=0;x<4;x++){let g=.52+.13*x,y=p(g),v=W(y,[0,0,l]),M=re(y,W(y,[-.52*d,-.53,.93]),W(v,[-.45*d,-.96,-1.1]),v);n(M,S=>.074+.13*(1-Me(Math.PI*S)),x%2?Jn:Kn,9)}}let c=[kt,a-.23,f];if(r.machineNerves>=.5)for(let d of Vt){let p=re(W(c,[d*.23,.05,.22]),W(c,[d*1.46,.25,.34]),W(c,[d*1.13,-.71,1.21]),W(c,[d*.22,-1.03,.87]));n(p,m=>.03+.19*(1-m)+.071*Me(m*Math.PI),fi,11,8,.76),n(m=>W(p(m),_t,.161-.12*m),.038,za,11,6)}n(d=>W(c,[0,-.67*Ns(d*Math.PI),.74*Me(d*Math.PI)]),d=>.02+.65*Me(d*Math.PI),wi,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=W(c,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?wr:Kn,12)}}o>1&&n(u=>[kt,a+.07,r.machineZ+l*(o-1)*u],.35,Jn,1,14,1,!0,Zt)}function rM({tube:n,foot:t,disc:e,torus:i,rod:r,beam:s,preview:a},o,l){let h=l%2?1:-1,u=Math.floor(l/2),f=o.machineZ+3.08*u,c=o.machineScale*(1-.13*u),d=[kt+o.machineWidth*h,0,f],p=(x,g,y)=>W(d,[h*x,g,y],c);t(W(d,Zt,.37),.74*c,wi);let m=re(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));n(m,x=>c*(.46-.2*Me(Math.PI*x)+.19*x**4),wi,22,18,1,!1,[1,0,0]);for(let x=0;x<12;x++){let g=(x+.5)/12;n(y=>m(g+(y-.5)*.047),y=>c*(.52-.19*Me(Math.PI*g)+.19*g**4+.031*Me(y*Math.PI)),x%3===2?Kn:Jn,2,12,1,!1,[1,0,0])}let b=p(-.61,3.29,.64);if(e(b,.49*c,.09*c,Mc),e(W(b,_t,.051*c),.23*c,.047*c,wr),e(W(b,_t,.085*c),.17*c,.048*c,wi),i(p(-.61,3.29,.81),.66*c,.069*c,fi),o.machineLab>=.5){let x=p(-.61,3.29,.79),g=(M,S,w)=>W(x,[Ns(M)*S,Me(M)*S,w],c);i(x,.731*c,.071*c,Pt);for(let M=0;M<10;M++){let S=an*M/10;e(g(S,.731,.062),.045*c,.057*c,M%5?Gt:en,6),M%5||s(g(S,.7,.052),g(S,.92,.045),.19*c,.14*c,Tn,.137*c)}let y=p(.71,2.96,-.24),v=p(.89,4.47,-.32);r(y,v,.127*c,Pt),r(v,W(v,Zt,.15),.143*c,cn),n(re(p(-.61,3.35,-.48),p(.43,3.61,-.72),y,v),.071*c,fe,11,7);for(let M of Vt){let S=p(.06,1.4+M*.31,.18);r(W(S,Zt,-.069),W(S,Zt,.069),.47*c,Pt,12),r(S,W(S,[1.78*h,0,0]),.084*c,Gt)}}for(let x=0;x<8;x++){let g=x/7,y=re(p(.05+.51*g,.09,.19),p(1.5+g,.75,-.47*g),p(1.53+g,4.4+g,-.83),p(.32+.84*g,5.58+.25*Me(an*g)-2.11*g,-.86));if(n(y,M=>c*(.035+.139*Me(M*Math.PI)),x%2?Jn:wi,12,7),x%2||a&&x%4)continue;let v=re(p(-.15,.09,.12),p(-1.5-.6*g,.81,-1.1*g),p(.15-.55*g,1.39,.74),p(-.52+.23*g,3.07,.28));n(v,(.061+.017*g)*c,x%2?Kn:fi,12,7)}for(let x of Vt){let g=re(p(-.61,3.82,-.68),p(-.61+x*1.54,4.17,.77),p(-.61+x*.85,2.83,1.16),p(-.61+x*.32,1.92,1.31));n(g,y=>c*(.008+.211*(1-y)),Jn,13,8)}}function sM(n,t){let{disc:e,torus:i,tube:r,foot:s,preview:a}=n,o=t.machineIris,{y:l,z:h}=bf(t),u=[kt,l,h],f=(d,p,m)=>W(u,[d*Ns(p),d*Me(p),m],o);e(u,.93*o,.17*o,wi,56);for(let[d,p,m,b]of[[.98,0,.073,Jn],[.84,.09,.034,fi],[.47,.153,.025,wr],[.37,.22,.074,Jn],[.262,.244,.025,Kn]])i(W(u,_t,p*o),d*o,m*o,b);let c=36;for(let d=0;d<c;d++){let p=d*an/c;r(x=>f(.39+.58*x,p-.29+.52*x**.78,.119+.084*Me(x*Math.PI)),x=>o*(.022+.055*Me(x*Math.PI)),d%4?Jn:fi,7,8,.75);let b=re(f(.83,p,.08),f(1.09,p+.08,.13),f(1.25,p+.22,-.02),f(1.29+.17*Ns(4*p),p+.37,-.03));t.machineArmor<.5&&r(b,x=>o*(.004+.073*(1-x)),d%2?Kn:Jn,6,7,.74),(!a||d%2===0)&&e(f(.72,p+.06,.241),.022*o,.043*o,d%3?wi:wr,7)}t.machineArmor>=.5&&Qp(n,t,u),e(W(u,_t,.189*o),.28*o,.12*o,wr,40),r(d=>W(u,_t,o*(.246+.138*d)),d=>o*(.005+.197*Math.sqrt(1-d*d)),Gp,10,28,1,!0,Zt);for(let d of Vt){let p=[kt+d*(.72+o),.32,h+.61];s(p,.52,Jn);for(let m=0;m<6;m++){let b=W(p,[d*(m-2.5)*.16,0,.11*Me(m)]),x=re(b,W(b,[d*2,.34*l,-.13*m]),W(b,[-d*1.26,.51*l,.27*m]),W(u,[d*(.83+.017*m)*o,-.14*o,-.11*m]));r(x,.086+m*.013,m%2?Kn:Jn,17,7)}if(t.machineArmor>=.5){let m=W(u,[d*.84,-.37,.098],o),b=W(p,[d*.4,2.62,.96]);n.beam(p,b,.93,.81,Pt,.69),n.beam(b,m,.74,.76,Tn,.57),n.rod(W(m,_t,.47),W(b,_t,.47),.123,Gt),Vo(n,m,.51,.97),Vo(n,b,.61,1.07)}}}function oM({block:n,tube:t,rod:e,panel:i},r){if(!fr(r)||r.riverEnabled)return;let s=r.machineBays+r.machineArms+r.machineHoist+r.machineCrew+r.machineLab+r.machinePylons+r.machineHull+r.machineRobot+r.machineWeld+r.machineCranes>0,a=Math.max(5.23,r.machineWidth+1.2);n(kt,1.17,-4.71,2*a,10.31,2.66,s?Mt:Mc,!0),n(kt,6.34,-3.42,2*a,.135,.32,s?Gt:fi);for(let o of Vt){if(s){n(kt+o*(a+.17),2.83,-4.25,.87,7.15,2.86,Bi,!0);for(let l=0;l<3;l++){let h=kt+o*(1.43+(a-1.44)*(l+.5)/3);i([h,5.66,-3.02],(a-1.51)*.311,.94,.28,l===1?Tn:Pt),i([h,1.07,-3.02],(a-1.51)*.311,1.82,.25,Pt)}}for(let l=0;l<11;l++){let h=kt+o*((l+1)*a/11-.21);if(s)n(h,2.69,-3.26,a*.079,7.14,.25,l%4?An:Ae),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,Gt,6);else{let u=re([h,-.67,-3.3],[h-o*1.26,1.95,-2.93],[h+o*.91,4.12,-3.51],[h,6.24,-3.29]),f=r.machineNerves>=.5&&l<3?wi:l%3?Jn:Kn;t(u,c=>a*(.035+.014*Ns(an*3*c)),f,18)}}}}function Vo({disc:n,preview:t},e,i,r){n(e,i,r,Mt);for(let s of Vt){let a=o=>W(e,_t,s*(r*.5+o*i));if(n(a(.063),i*.916,i*.14,Ae),n(a(.15),i*.56,.096*i,fe),n(a(.21),i*.394,.097*i,Gt,12),n(a(.27),i*.262,.081*i,Mt,6),!(t||s<0))for(let o=0;o<8;o++){let l=an*o/8;n(W(a(.146),[Ns(l),Me(l),0],i*.726),i*.063,.079*i,Gt,6)}}}function aM(n,t,e){let{rod:i,block:r,beam:s,foot:a,tube:o,disc:l}=n,h=t.machineZ,u=kt+e*t.machineWidth,f=[u,1.92,h],c=[kt+e*ha(t),t.machineLift,h],d=W(c,f,-1),p=nM(...d)*.5,m=Math.sqrt(3.75**2-p*p),b=W(Ie(f,c,.5),_i($i(d,_t)),e*m);a([u,.49,h],1.3,Mt);for(let[y,v,M,S]of[[.55,.17,1.34,en],[.71,.23,1.21,fe],[.93,.24,1.14,Ae],[1.13,.17,.98,Gt]])i([u,y-v/2,h],[u,y+v/2,h],M,S,22);r(u,1.43,h,1.52,.61,1.28,Ae);for(let y of Vt)r(u+y*.64,1.6,h,.21,.72,1.35,Mt);r(u,1.44,h+.651,.84,.16,.063,An);function x(y,v,M){let S=W(v,y,-1),w=_i($i(S,_t)),_=(A,P,E)=>W(W(Ie(y,v,A),w,M*P),_t,E);s(y,v,M,.79,Mt,M*.7);for(let A of Vt){let P=(R,C,I)=>_(R,C,A*I);s(P(.03,0,.46),P(.74,.03,.46),M*.93,.187,Ae,M*.71),s(P(.19,.16,.56),P(.51,.15,.56),M*.31,.041,An),s(P(.22,-.17,.56),P(.62,-.11,.56),M*.12,.022,$n),s(P(.64,0,.56),P(.83,0,.54),M*.68,.079,en,M*.53);let E=_(.062,A*.6,0),T=_(.87,A*.53,0);s(_(.064,A*.31,0),E,.33,.54,Ae),s(_(.87,A*.24,0),T,.26,.46,Ae),i(E,Ie(E,T,.56),.146,Mt),i(Ie(E,T,.49),Ie(E,T,.58),.163,$n),i(Ie(E,T,.58),T,.087,Gt);for(let R=0;R<3;R++){let C=A*(.29-.11*R),I=re(_(.026,.16,C),_(.06,1.81+R*.19,C),_(.74,.85+.21*R,C),_(.92,.25,C));o(I,R===0?.064:.042,R===2?Gt:fe,14,6)}}}x(f,b,1.21),x(b,c,.91),Vo(n,f,.82,1.55),Vo(n,b,.72,1.29),Vo(n,c,.49,1.09);let g=W(c,Zt,-.58);r(g[0],g[1],h,.81,.39,.79,Mt),r(g[0],g[1],h+.41,.73,.23,.053,Ae),r(g[0],g[1],h+.46,.43,.092,.043,bn),i(W(c,Zt,-.74),W(c,Zt,-.81),.25,bn);for(let y of Vt){let v=W(c,[y*.327,-.68,0]),M=W(c,[y*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),S=W(c,[y*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);s(v,M,.23,.48,Ae,.19),s(M,S,.193,.44,Gt,.047),l(v,.143,.58,Mt,12),l(M,.12,.55,Mt,12),l(W(M,_t,.28),.068,.034,$n,6)}}function cM(n,t){let{block:e,disc:i,rod:r,torus:s,beam:a,tube:o,preview:l}=n,h=Math.round(t.machineBays),u=4.3;for(let f of Vt){let c=kt+f*(t.machineWidth+1.78),d=kt+f*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*u,b=8.7+(f===1?1.71:0)+p%2*1.34,x=m-u*.5,g=c+f*2.09;e(d,-1.65,x,4.18,4.23,u,Mt,!0),e(d,.51,x,4.31,.21,u,Ai),e(g,(b+.36)/2,x,4.15,b-.36,u,Mt),e(g,3.1,m,4.07,4.71,.073,Ae),e(g,b-.61,m,3.97,1.16,.12,An),e(c,b*.51,x,.34,b,u*.89,An),e(c,.51*b,m,.43,b,.41,Ae),e(g,b+.1,x,4.42,.21,u,Gt),e(g,b+.73,x,2.73,1.13,2.61,An);for(let M of[1.81,5.31,7.74]){let S=c-.47*f;e(S,M,x,1.28,.17,u,Mt),e(S-.71*f,M-.12,x,.071,.19,u,en),e(S-.65*f,M+.91,x,.07,.064,u,$n),e(S-.65*f,M+.51,x,.046,.042,u,Gt);for(let w=0;w<4;w++){let _=m-w*u/4;e(S-.65*f,M+.47,_,.067,.9,.067,$n),e(c-.21*f,M+.94,_-.57,.04,1.1,.91,Yh)}e(S-.76*f,M-.19,x,.051,.033,1.57,bn)}e(c-f*1.3,2.72,m+.57,.18,.23,.41,bn),e(c-f*.61,2.89,m+.38,1.74,.11,.176,Mt);for(let M=0;M<4;M++){let S=g+(M-1.5)*.95,w=b+1.6+1.41*Me(M+p+f);r([S,b,x+.91],[S,w,x+.91],.189,Gt),r([S,w-.14,x+.91],[S,w,x+.91],.233,Ae),e(S,2.97,m+.12,.74,4.07,.14,An)}let y=[g,6.31,m+.27];i(y,1.92,.62,$n,32),i(W(y,_t,.35),1.63,.14,fe,32),s(W(y,_t,.47),1.75,.14,Mt);let v=(M,S,w)=>W(y,[Ns(M)*S,Me(M)*S,w]);for(let M=0;M<12;M++){let S=M*an/12;a(v(S,.29,.55),v(S+.42,1.55,.51),.25,.11,M%3?Mt:Gt,.51),i(v(S+.14,1.89,.32),.052,.091,Gt,6),M%2===0&&r(v(S,.27,.69),v(S,1.76,.69),.038,Mt,5)}i(W(y,_t,.63),.41,.37,Ae),i(W(y,_t,.83),.23,.074,Gt),l||s(W(y,_t,.69),1.17,.024,Gt);for(let M=0;M<3;M++){let S=g+(M-1)*.56;o(re([S,4.51,m+.31],[S,.97,m+.31],[S,1.76,m+1.17],[S,-.04,m+1.17]),.207,M===0?Ae:Gt,9),r([S,3.14,m+.371],[S,3.44,m+.371],.247,Mt)}}}}function lM({block:n,beam:t},e,i,r){n(e,i,r,2.34,1.02,.081,Va);let s=(a,o,l,h)=>{t([e+a,i+o,r+.048],[e+l,i+h,r+.048],.067,.023,$n)};s(-.47,.39,-.47,-.36),s(-.47,-.35,-.61,-.3),s(-.83,.12,-.59,.12),s(-.59,.12,-.68,-.091),s(-.68,-.091,-.88,-.26),s(-.19,.237,-.394,.034),s(-.45,.11,-.33,-.135),s(-.33,-.135,-.11,-.28),s(.2,.31,.89,.31),s(.23,.31,.21,-.12),s(.21,-.12,.091,-.36)}function hM(n,t){let{block:e,beam:i,tube:r,rod:s,foot:a}=n,o=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,u=kt+l*.31;for(let c of Vt){let d=kt+c*l;a([d,.41,h],.67,Mt),e(d,o/2,h,.62,o,.77,Ae),e(d,o/2,h+.41,.33,o,.074,An),e(d,o+.49,h,.87,.84,.92,Mt);let p=2.25;for(let m=0;m<2;m++){let b=c<0?1:-1,x=h+.28*m;r(re([d,o,x],[d,o-p-.25*m,x+.47],[d+b*l*.62,o-p,x+.51],[kt,o,x]),.039,fe,17,5)}i([d,o*.69,h],[d-c*1.73,o,h],.24,.39,Mt),e(d,o+1.37,h,.13,.93,.13,Mt),e(d,o+1.91,h,.21,.27,.21,cn)}for(let c of[0,1.04])e(kt,o+c,h,l*2+.83,.23,.81,Ae),e(kt,o+c,h+.41,l*2+.83,.093,.051,en);for(let c=0;c<16;c++){let d=kt-l+c*l/8,p=o+c%2*1.04,m=o+(c+1)%2*1.04;i([d,p,h],[d+l/8,m,h],.117,.24,Mt)}if(t.machineHull||t.machineWeld>=.5){n.railing([kt-l,o+1.15,h+.39],[kt+l,o+1.15,h+.39],.91,Pt);for(let c of Vt){let d=kt+c*(l-.39);for(let p=0;p<Math.floor(o/.37);p++)e(d,.32+.37*p,h+.58,.52,.047,.08,Gt);e(d-.27,o*.5,h+.58,.055,o,.08,Pt),e(d+.27,o*.5,h+.58,.055,o,.08,Pt),e(d-.68*c,o-.15,h+.33,.85,.12,.52,Mt),e(d-.68*c,o-.24,h+.38,.71,.087,.18,bn)}}lM(n,kt,o+.51,h+.46),e(kt,o-.32,h,1.47,.36,.69,Mt),e(kt,o-.55,h,1.15,.14,.49,bn),e(u,o+.23,h,1.53,1.22,1.31,Ae),e(u,o+.27,h+.69,1.29,.63,.11,Yh);let f=[u,Math.max(.14,o-2.71),h+.78];for(let c of Vt){let d=u+c*.22;s([d,o+.11,h+.78],[d,f[1],h+.78],.043,fe,6)}Vo(n,f,.35,.53),r(c=>W(f,[.21*Me(4.6*c),-.24-.5*c+.088*Me(6.9*c),0]),.067,Gt,11,7)}function uM({block:n,foot:t,rod:e,tube:i,disc:r,railing:s},a,o){let l=kt+o*(a.machineWidth*.61+.27),h=a.machineZ+2.08,u=(c,d,p)=>[l-o*c,d+.33,h+p];for(let c of Vt)t(u(.63*c,-.094,.01),.28,Mt),n(l,.216,h+.49*c,2.1,.19,.096,en);if(n(l,.22,h,2.13,.22,.96,Ai),a.machineHull&&a.machineHoist){let c=kt+o*(a.machineWidth+1.5),d=l+o*1.04;n((d+c)/2,.24,h,Math.abs(c-d),.18,.92,Ai),n(c,.24,h-1.02,.96,.18,2.98,Pt),s([d,.33,h-.41],[c,.33,h-.41],.84,Tn),s([c+.41*o,.33,h+.41],[c+.41*o,.33,a.machineZ],.84,Tn),e([c,.19,h],[c,-3.3,h],.23,Mt)}n(l-o*.56,.78,h,.22,.93,.42,Mt),n(l-o*.55,1.26,h,.39,.25,.56,Ae),n(l-o*.56,1.39,h,.32,.022,.42,fe);for(let c of Vt){n(l-o*(.56+.093*c),1.407,h,.066,.019,.26,c===1?cn:bn);let d=u(c*.18,.117,c*.083),p=u(.076+c*.105,.491,c*.114);n(d[0]-.041*o,.412,d[2],.31,.15,.168,fe),e(d,p,.105,zo),e(p,u(c*.067,.86,c*.102),.119,zo),e(Ie(d,p,.49),Ie(d,p,.65),.11,$n),r(p,.079,.18,Mt,9);let m=u(.13,1.258,c*.206),b=u(.212,1.037,c*.292),x=u(.445,1.132,c*.134);e(m,b,.091,zo),e(b,x,.081,zo),e(Ie(b,x,.59),Ie(b,x,.8),.086,$n),e(Ie(b,x,.83),x,.086,fe),e(u(-.189,.866,.09*c),u(-.112,1.382,.09*c),.087,Mt)}let f=c=>u(c*.132,.79+c*.591,0);i(f,c=>.147+.053*Me(Math.PI*c),zo,5,10,1.25),e(f(.19),f(.32),.218,Mt),e(f(.94),f(1.1),.142,fe),i(c=>u(.189,1.365+.375*c,0),c=>.046+.151*Me(Math.PI*c)**.66,$n,8,12),i(c=>u(.287,1.488+.156*c,0),c=>.091+.055*Me(Math.PI*c),vc,5,10),r(u(.141,1.557,0),.073,.419,Mt,9),i(re(u(-.107,1.24,.13),u(-.224,1.28,.32),u(.117,1.01,.34),u(.195,1.53,.193)),.027,fe,11,6),n(l+.63*o,.606,h,.46,.56,.74,Mt),n(l+.63*o,.617,h+.38,.36,.32,.03,An),n(l+.63*o,.93,h,.34,.091,.53,en),e(u(-.81,.64,-.18),u(-.81,1.42,-.18),.028,Gt,6),e(u(-.81,1.43,-.18),u(-.81,1.54,-.18),.045,cn,7)}function o1(n,t,e=!1){if(!B0(n))return;let i=Kp(t,e);oM(i,n),n.machineRibs>=.5&&iM(i,n);for(let r=0;r<Math.round(n.machinePods);r++)rM(i,n,r);n.machineIris&&sM(i,n),n.machinePylons&&t1(i,n),n.machineLab>=.5&&e1(i,n),n.machineCables>=.5&&n1(i,n),n.machineBays>=.5&&cM(i,n);for(let r=0;r<Math.round(n.machineArms);r++)aM(i,n,r?1:-1);n.machineRobot&&i1(i,n),n.machineWeld>=.5&&(Kh(i,n,-1),n.machineArms>=1.5&&Kh(i,n,1)),n.machineHoist&&hM(i,n),n.machineHull&&r1(i,n),n.machineCranes>=.5&&s1(i,n);for(let r=0;r<Math.round(n.machineCrew);r++)uM(i,n,r?1:-1)}var fM=2*Math.PI,At=n=>Math.exp(-n*n),Ar=(n,t)=>Math.sign(n)*Math.abs(n)**t;function Te(n,t,e){let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)}var Us=220;function $h(n){let t=n.maskScale,e=t*n.maskWidth,i=t*(.74+.26*n.maskCrane);return(r,s,a,o=Us)=>({p:[n.maskX+e*r,n.maskY+i*s,n.maskZ+t*a],n:[0,0,0],finish:o})}function Tr(n,t,e,i,r="vertical"){let s=Array.from({length:t},(u,f)=>{let c=fM*f/t;return r==="face"?c-.62*Math.sin(c):c}),a=Array.from({length:e+1},(u,f)=>{let c=i(f/e);if(f>0&&f<e)return s.map(c);let d=c(0);return d.n[1]=f===0?-1:1,Array(t).fill(d)});function o(u,f){let c=a[u]?.[f];if(!c)throw new RangeError("Spillway vertex outside the sampled rings");return c}for(let u=1;u<e;u++)for(let f=0;f<t;f++){let c=o(u,f),d=o(u,(f+t-1)%t).p,p=o(u,(f+1)%t).p,m=o(u-1,f).p,b=o(u+1,f).p,x=p[0]-d[0],g=p[1]-d[1],y=p[2]-d[2],v=b[0]-m[0],M=b[1]-m[1],S=b[2]-m[2],w=g*S-y*M,_=y*v-x*S,A=x*M-g*v,P=Math.sqrt(w*w+_*_+A*A);c.n[0]=w/P,c.n[1]=_/P,c.n[2]=A/P}if(r==="shaft")for(let u of[0,e]){let f=o(u,0),c=u?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=o(c,p);d[0]+=f.p[0]-m[0],d[1]+=f.p[1]-m[1],d[2]+=f.p[2]-m[2]}f.n=_i(d)}function l(u,f){return(u.p[0]-f.p[0])**2+(u.p[1]-f.p[1])**2+(u.p[2]-f.p[2])**2}function h(u,f,c){let d=u.finish===f.finish&&u.finish===c.finish?u.finish:[u.finish,f.finish,c.finish];n(u.p,f.p,c.p,5.125,d,u.n,f.n,c.n)}for(let u=0;u<e;u++)for(let f=0;f<t;f++){let c=(f+1)%t,d=o(u,f),p=o(u,c),m=o(u+1,c),b=o(u+1,f);u===0?h(p,m,b):u===e-1?h(d,p,b):l(d,m)<l(p,b)?(h(d,p,m),h(d,m,b)):(h(d,p,b),h(p,m,b))}}var dM=225,Qh=232,pM=233,{sin:Qn,cos:di,PI:Ga}=Math,mM=.442;function a1(n,t,e,i,r,s,a,o){Tr(n,o?10:18,o?14:28,l=>{let h=e(l),u=_i(W(e(l+.002),e(l-.002),-1)),f=_i($i(u,i)),c=$i(f,u),d=r(l)*Qn(Ga*l)**.24,p=a===Qh?.743+.119*di(6.3*l):.21+.29*di(5*l),m=.73*p+.176*Qn(11*l),b=a===Qh?.62*Te(0,.24,l)*(1-Te(.57,.88,l)):0;return x=>{let g=Ar(Qn(x),.79),y=Ar(di(x),.79),v=At((y-p)/.193)*At((l-.49)/.43)+b*At((y+m)/.183),[M,S,w]=W(W(h,f,s*d*g*(1-.23*v)),c,d*y);return t(M,S,w,a+.36*v+.089*(1-Te(0,.21,l)))}},"shaft")}function c1(n,t,e,i,r){let s=n.maskCheeks-.45,a=1.946+.16*s,o=re([i*1.16,1.19,.52],[i*(a+.32),1.44,.884],[i*(a+.29),1.049,-.91],[i*1.49,1.29,-1.82]);if(a1(t,e,o,Zt,u=>.147+.221*At((u-.109)/.197)+.106*At((u-.82)/.147)+.058*s,1.084,Us,r),!n.maskJaw)return;let l=n.maskJaw;if(Tr(t,r?20:40,r?18:34,u=>{let f=1.365*u-2.19*l*(1-u),c=At((u-.19)/.215),d=1.731-.086*c+.213*At((u-.61)/.341),p=Qn(Ga*u)**.32,m=(.302+.193*c+.038*di(u*6)+.066*At((u-.82)/.112)+.059*s)*p,b=p*(1.215+.946*c+.064*u);return x=>{let g=Ar(Qn(x),.79),y=Ar(di(x),.69),v=At((u-.61)/.24)*At((y-.47*u+.17)/.46),M=At((u-.244)/.132)*At((y-.742)/.183),S=At((y+.45-.461*u)/.139)*At((u-.63)/.249),w=At((u-.782-.073*y)/.044),_=At((u-.227)/.041)*At((y-.606)/.081)*Te(.21,.63,i*g),A=-.641+b*y+.191*c-.332*u;return e(i*(d-.363*c*y)+m*g*(1-.38*v-.227*M+.183*S-.114*w-.313*_),f+l*(.21*c*y+.111*c*i*g+.109*c*y*y),A,Us+.323*v+.26*M+.201*w+.311*_+.231*(1-Te(0,.21,u)))}}),!n.maskTusks)return;let h=Math.min(1,1.19*l)*n.maskTusks;for(let u=0;u<3;++u){let f=u===0,c=1.046-.346*u,d=1.367+u*.061,p=.264-l*(1.524-.036*u),m=.218+h*(f?1.096+.057*n.maskOdd*i:.813-.069*u);Tr(t,r?10:16,r?8:14,b=>{let x=Qn(b*Ga)**(f?.503:.226),g=(f?.243*(1-.711*b):.132)*x,y=h*b*(f?.056+.342*b:.178),v=h*b*(1-.96*b)*(f?.52:.134);return M=>{let S=Ar(Qn(M),.73),w=Ar(di(M),.764),_=At((S+.083*w)/.26)*(f?.24:1);return e(i*(d-y)+g*S,p+m*b-.071*_*b*x,c+1.227*g*w*(1-.18*_)+v,pM+Math.min(.477,.431*(1-Te(.136,.568,b))+.109*_))}})}}function l1(n,t,e,i,r){let s=Math.round(n.maskRibs);for(let a=0;a<s;++a){let o=.085*n.maskOdd*i*di(1.8*a),l=n.maskRibSpan*(1.91+1.01*a+o),h=re([i*1.47,.41-.279*a,-1.36],[i*(2.61+l),.221-.142*a,.36+.61*a],[i*(2.34+.63*l),-2.73-.79*a+o,2.738+.76*a],[i*(1.24+.53*a),-3.06-.91*a,.86+.21*a]);a1(t,e,h,[0,0,1],u=>(.172+.29*(1-u)**5+.085*At((u-.23)/.116)+.059*At((u-.391)/.058)-.032*At((u-.46)/.053)-.081*u**4)/(1+.086*a),1.32,Qh,r)}}function gM(n,t,e,i){let r=(2*i+1)/e-1,s=Math.abs(r),a=n.maskOdd*Qn(i*8.17+.52),o=n.maskOdd*di(i*3.713-.32),l=At((s-mM)/.084),h=At(s/.228),u=Te(.51,.76,s),f=At((s-.62)/.114),c=r*1.172,d=.182+.019*s*s,p=(.114*a-.131*o)/(1+.52*n.maskOdd**2),m=n.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*f-.082*u),b=Math.min(.32,(1.383+.142*h-.114*l)/e),x=1.402*Qn(c),g=1.199-1.569*(1-di(c))-.466*s**6;return y=>{let v=Qn(Ga*y)**(.211+.26*l+.056*u),M=At((y-.63)/.156),S=b*v*(1.013+.113*M-(.616*l+.125*u)*(1-y)),w=(.181+.048*u-.076*h*(1-y)**2)*v,_=.5-.5*di(Ga*y),A=_+(y-_)*(.31+.69*l),P=d-m+(m+.332)*A,E=b*(1-y)*(.481*a+.191*r+(.31*a+.096*o)*y),T=c+(1-y)*.157*a,R=n.maskBite*(1-y)*(.132+.081*a+.025*o+.112*h+.404*l*(y-.223));return C=>{let I=Ar(Qn(C),.685),L=Ar(di(C),.788),k=At((I+.113*o)/.279)*u,D=At((I+.618*o)/.296)*Math.max(0,a),F=At((I-.279+.046*o)/.151)*(1-l),B=At((I+.51*o+.122*Qn(y*16))/.122)*At((y-.123)/.22),N=E+S*I*(1+.074*o*I-.112*D*At(y/.22)),U=w*L*(1-.113*F-.069*B)+R,z=.423*Math.abs(I)**6+.127*F*v+.39*B+.511*Te(.417,.811,y);return t(x+N*di(T)+U*Qn(T),P+v*(.058*a*I+(.098*k+.115*D)*At(y/.168)),g-N*Qn(T)+U*di(T),dM+Math.min(.477,z))}}}function h1(n,t,e,i){let r=Math.round(n.maskFangs);for(let s=0;s<r;s++)Tr(t,i?12:24,i?10:16,gM(n,e,r,s))}var F9=new Array(16).fill(0);function u1(n,t,e){let i=n.maskRegalia;if(!i)return;let r=n.maskScale,s=r*(.74+.26*n.maskCrane);function a(f,c,d){return[n.maskX+f*r*n.maskWidth,n.maskY+s*(c+Math.max(0,c-2.67)*(n.maskCrane-1)*.68),n.maskZ+d*r]}function o(f,c,d,p,m=.18,b=0){let x=0,g=0,y=0,v=f.at(-1);if(!v)return;for(let A of f)x+=A[0],g+=A[1],y+=v[0]*A[1]-v[1]*A[0],v=A;x/=f.length,g/=f.length,y<0&&f.reverse();let M=f.map(([A,P])=>{let E=c-b*(A-x);return{back:a(A,P,E-d),bevel:a(A,P,E-Math.min(.11,d*.56)),face:a(A+(x-A)*m,P+(g-P)*m,E+b*(A-x)*m)}});function S(A,P,E){let T=P[0]-A[0],R=P[1]-A[1],C=P[2]-A[2],I=E[0]-A[0],L=E[1]-A[1],k=E[2]-A[2],D=R*k-C*L,F=C*I-T*k,B=T*L-R*I,N=Math.hypot(D,F,B),U=[D/N,F/N,B/N];t(A,P,E,5.125,p,U,U,U)}let w=M[0],_=M.at(-1);if(!(!_||!w))for(let A of M)S(_.back,A.back,A.bevel),S(_.back,A.bevel,_.bevel),S(_.bevel,A.bevel,A.face),S(_.bevel,A.face,_.face),_!==w&&A!==w&&(S(w.face,_.face,A.face),S(w.back,A.back,_.back)),_=A}function l(f,c,d,p,m,b=e?10:18){let x=[];for(let g=0;g<b;++g){let y=g*2*Math.PI/b;x.push([f+Math.sin(y)*p,c+Math.cos(y)*p])}o(x,d,.22,m,.15)}for(let f=-5;f<=5;f++){let p=function(b,x){return[b*Math.sin(c+x),1.99+b*Math.cos(c+x)]};var h=p;let c=(.18+.051*i)*f,d=2.65+.76*i-.057*Math.abs(f)-.18*Math.abs(f%2),m=.084+.025*i;o([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),o([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(f)%2?228:229,.26)}for(let f of[-1,1]){let c=function(m,b,x,g,y=.24,v=.17){o(m.map(([M,S])=>[M*f,S]),b,x,g,v,y*f)};var u=c;let d=-.13-2.34*n.maskJaw;c([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let b=1.67+.4*m;c([[b,d],[b+.365,d],[b+.4,1.55],[b,1.51]],1.11-.13*m,1.08,227),c([[b+.116,d+.33],[b+.254,d+.33],[b+.266,1.47],[b+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}c([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),c([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),c([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*f*n.maskOdd;c([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),c([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),c([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),c([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),c([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),c([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(f*2.53,1.87,1.33,.72,227),l(f*2.53,1.87,1.47,.53,228),l(f*2.53,1.87,1.58,.4,229,8),l(f*2.53,1.87,1.7,.26,230,4),c([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),c([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}o([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),o([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),o([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var bM=222,xM=226,Bs=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function yM(n){let t=n*(Bs.length-1),e=Math.min(Math.floor(t),Bs.length-2),i=t-e,r=Bs[Math.max(0,e-1)],s=Bs[e],a=Bs[e+1],o=Bs[Math.min(e+2,Bs.length-1)];if(!r||!s||!a||!o)throw new RangeError("Height outside the skull profile");let l=h=>{let u=a[h]-s[h],f=(a[h]-r[h])*.5,c=(o[h]-s[h])*.5;return s[h]+i*(f+i*(3*u-2*f-c+i*(f+c-2*u)))};return[l(0),l(1),l(2),l(3)]}function f1(n,t,e=!1){if(!n.maskScale)return;let i=n.maskOdd,r=n.maskCheeks-.45,s=n.maskRegalia>0?1:0,a=Math.round(n.maskFangs),o=$h(n);function l(f){let c=nd(n,f);return{x:.996+.05*i*f,y:2.04+.178*i*f,rx:.743*c,ry:.668*c}}let h=l(-1),u=l(1);Tr(t,e?94:176,e?54:99,f=>{let[c,d,p,m]=yM(f),b=.5*(p+m),x=d+.24*r*At((c-1.24)/.42)*Te(0,.9,c),g=i*.056*Te(2.67,3.88,c),y=c+Math.max(0,c-2.67)*(n.maskCrane-1)*.68,v=Te(0,.126,f)*(1-Te(.814,1,f));return M=>{let S=Math.cos(M),w=Math.sin(M)*x,_=Math.abs(w),A=y+w*g,P=b+(p-b)*S;if(!f||f===1)return o(w,A,P);let E=w,T=0;if(_>1.09&&P<.08&&c<3.72){let mt=Te(1.09,1.62,_)*(1-Te(-.49,.08,P)),vt=Math.hypot((P+.919+.219*(c-2.22))/1.118,(c-2.087+.106*P)/.89),ct=1-Te(.436,1.136,vt),Rt=At((vt-1.136)/.174)*Te(1.49,2.07,c),Tt=Math.hypot((P+2.093+.27*(c-1.45))/.167,(c-1.45)/.205),gt=1-Te(.237,1.148,Tt),Nt=At((Tt-1.189)/.416),Jt=At((c-1.057)/.288)*At((P+2.242)/.267);E+=Math.sign(w)*mt*(.103*Rt-.36*ct+.086*Nt-.196*gt+.189*Jt),A-=mt*.165*Jt,T=mt*Math.max(.23*ct,.509*gt)}if(S<=0)return o(E,A,P,Us+T);let R=w<0?h:u,C=(_-R.x)/R.rx,I=(c-R.y-.096*(_-R.x))/R.ry,L=C-.094*I+.106*I*I,k=(Math.abs(L)**2.42+Math.abs(I+.092*C*C)**2.5)**.406,D=(1-Te(.58,1.01,k))*(1+.22*At(k/.56)),F=At((k-1.098)/.171),B=At((_-1.766)/.261)*At((c-1.902)/.733),N=At((c-R.y-R.ry-.21*(_-R.x))/.216)*At((_-.86)/.77),U=At((_-.62)/.089)*At((c-R.y-R.ry+.06)/.21),z=(c-1.14)/.55,J=_/Math.max(.15,.331-.157*z),$=.545*At(_/.082)*(1-Te(-.69,-.21,z)),nt=(J**2.45+Math.abs(z-$)**2.71)**.395,at=1-Te(.59,1.015,nt),yt=At(_/.305)*At((c-1.57)/.604),bt=At(_/.183)*At((c-1.7)/.226),Qt=At((c-1.22-.21*(_-1.35))/.295)*At((_-1.57)/.57),ve=At((_-.878)/.088)*At((c-R.y+R.ry+.267)/.091),le=At((_-1.057+.23*(c-.93))/.3)*At((c-.82)/.33),O=At((_-.68-.09*Math.sin(5.1*c))/.19)*At((c-.65)/.406),H=At((_-.475)/.46)*At((c-3.49)/.641),j=At((_-.184-.32*(c-2.62))/.105)*At((c-2.84)/.453),Q=At((_-1.84+.416*(c-2.77))/.206)*At((c-3.14)/.74),G=At((c-.27)/.329)*(1-Te(1.14,1.36,_)),Y=.138*j+.192*Q+.164*U+.214*le+.221*ve,tt=Te(.095,.63,S)*v,K=Math.min(.56,.224*_*_)*(1-Te(2.52,3.58,c)),it=a?Math.cos(Math.PI*(a%2+a*.853*Math.asin(Math.min(1,_/1.402)))):0,V=At(_/.064)*At((c-1.065)/.246),X=Math.max(D,at-.612*V),q=.864*B+.171*F+.276*N-1.286*D,rt=.386*yt+.205*bt+.414*V+.113*At((nt-1.07)/.164)-1.116*at,ut=(.423+.25*r)*Qt+.135*O-.044*G*it,st=P+tt*(K+q+.12*H+rt+ut-Y);A+=tt*G*.028*it,s&&(st=Math.min(st,1.34-.19*_));let ht=.344*Math.sign(w)*tt*D*Te(.719,1.674,_),dt=tt*Math.min(1,Math.max(X,1.42*Y,.276*G*it));return o(E-ht,A,st,Us+Math.max(T,dt))}},"face");for(let f of[-1,1]){if(c1(n,t,o,f,e),l1(n,t,o,f,e),n.maskPop<=.015)continue;let c=f<0?h:u,d=.93*c.rx*Math.min(1,n.maskPop*1.68),p=(.968-.52*s)*d,m=(.9-.24*s)*d,b=c.x*f,x=.44+.568*n.maskPop,g=f*n.maskLook*.364,y=-.18-.059*i*f,v=f*s*.2*d;Tr(t,e?24:40,e?14:28,_=>{let A=Math.PI*(_-.5),P=Math.sin(A),E=Math.cos(A);return T=>{let R=Math.sin(T)*E,C=Math.cos(T)*E,I=Math.hypot(R-g,P-y),L=(C>0?2*(1-Te(.094,.587,I)):0)-.38*(1-Te(0,.42,C)),k=C<0?Math.max(m,x+.48):m;return o(b+d*R,c.y+p*P+v*R,x+k*C,bM+L)}},"face");let M=g-.105,S=y+.138,w=x+m*Math.sqrt(1-M*M-S*S);Tr(t,e?8:12,e?5:8,_=>A=>o(b+d*(M+.073*Math.sin(_*Math.PI)*Math.sin(A)),c.y+p*(S-.08*Math.cos(_*Math.PI))+v*M,w+m*.037*Math.sin(_*Math.PI)*Math.cos(A),xM))}u1(n,t,e),h1(n,t,o,e)}var wc=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],d1=(n,t)=>[n[0]+t[0],n[1]+t[1],n[2]+t[2]],tu=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],Wa=([n,t,e])=>{let i=1/(Math.hypot(n,t,e)||1);return[n*i,t*i,e*i]},qa=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e,n[2]+(t[2]-n[2])*e];function ns(n,[t,e,i],r=0,s=1){let a=Math.cos(r),o=Math.sin(r),l=([u,f,c])=>[a*u+o*c,f,a*c-o*u],h=u=>{let[f,c,d]=l(u);return[t+s*f,e+s*c,i+s*d]};return(u,f,c,d,p,m,b)=>n(h(u),h(f),h(c),d,p&&l(p),m&&l(m),b&&l(b))}function Ti(n,t,e,i=1){let r=(o,l)=>o[Math.max(0,Math.min(o.length-1,l))],s=(o,l)=>{let h=wc(r(t[o],l+1),r(t[o],l-1)),u=wc(r(t,o+1)[l],r(t,o-1)[l]),[f,c,d]=Wa(tu(h,u));return[f*i,c*i,d*i]},a=t[0].map((o,l)=>s(0,l));for(let o=1;o<t.length;o++){let l=t[o].map((d,p)=>s(o,p)),h=t[o-1],u=t[o],f=e[o-1],c=e[o];for(let d=1;d<h.length;d++)n(h[d-1],h[d],u[d],[f,f,c],a[d-1],a[d],l[d]),n(h[d-1],u[d],u[d-1],[f,c,c],a[d-1],l[d],l[d-1]);a=l}}function We(n,t,e,i,r=8,s=[0,0,1]){let a=e.map(l=>typeof l=="number"?[l,l]:l),o=t.map((l,h)=>{let u=Wa(wc(t[h+1]??l,t[h-1]??l)),f=Wa(tu(s,u)),c=tu(u,f),[d,p]=a[h],m=(b,x)=>[f[0]*b+c[0]*x,f[1]*b+c[1]*x,f[2]*b+c[2]*x];return Array.from({length:r+1},(b,x)=>{let g=Math.cos(lt*x/r),y=Math.sin(lt*x/r);return{p:d1(l,m(d*g,p*y)),n:Wa(m((p||1)*g,(d||1)*y))}})});for(let l=1;l<t.length;l++){let h=o[l-1],u=o[l],f=a[l-1],c=a[l],d=wc(t[l],t[l-1]),p=Math.hypot(...d),m=(f[0]+f[1]-c[0]-c[1])/(2*p),b=({n:x})=>Wa(d1(x,qa([0,0,0],d,m/p)));for(let x=1;x<=r;x++){let g=h[x-1],y=h[x],v=u[x-1],M=u[x];f[0]&&n(g.p,y.p,M.p,i,b(g),b(y),b(M)),c[0]&&n(g.p,M.p,v.p,i,b(g),b(M),b(v))}}}var MM=24,p1=25,Ho=31,vM=.3;function Ac(n,t,e=!1){let i=Ho+(e?.3:0),r=t?8:12,s=(f,c=0,d=0)=>[c,f-vM,d],a=(f,c,d=r)=>We(n,f.map(([p])=>s(p)),f.map(([,p])=>p),c,d);a([[0,0],[.001,.071],[.006,.075],[.032,.073],[.045,.055],[.051,.032],[.066,.03],[.067,.047],[.073,.047],[.074,0]],i),a([[.184,0],[.185,.043],[.192,.043],[.193,.031],[.209,.029],[.21,.05],[.217,.048],[.236,.026],[.243,0]],i),a([[.074,.038],[.09,.056],[.118,.064],[.15,.058],[.184,.038]],p1,r+2),a([[.074,.009],[.084,.008],[.085,0]],i,6),a([[.083,0],[.087,.006],[.097,.009],[.108,.006],[.125,0]],MM,6);for(let f of[-1,1]){let c=[[.063,.022],[.079,.05],[.081,.175],[.066,.205],[.036,.213]];We(n,c.map(([d,p])=>s(p,f*d)),c.map(()=>.0065),i,4)}let o=t?6:8,l=Array.from({length:o+1},(f,c)=>{let d=lt/2*(c/o);return s(.187+.113*Math.sin(d),.086*Math.cos(d))});if(We(n,l,l.map(()=>.0028),i,3),t)return;let h=p1+.3;for(let f of[.6,2.54,3.74,5.68]){let c=[[.073,.048],[.098,.068],[.135,.069],[.186,.044]];We(n,c.map(([d,p])=>s(d,p*Math.cos(f),p*Math.sin(f))),c.map(()=>.002),h,3)}let u=Array.from({length:13},(f,c)=>s(.118,.0695*Math.cos(lt*c/12),.0695*Math.sin(lt*c/12)));We(n,u,u.map(()=>.002),h,3,[0,1,0])}var eu=17,m1=21,nu=.79,ti=n=>{let t=Math.sin(n*127.1+3.7)*43758.5453;return t-Math.floor(t)-.5};function SM(n,t,e,i,r,s){let o=.34600000000000003,l=(u,f=.392)=>{let c=u%3?r:-i,[d,p]=u<2?e:t;return[c,f,d+p*c]},h=u=>[0,.98893,u<2?.14834:-.14834];for(let u=0;u<4;u++)Ye(n,l(u,o),l((u+1)%4,o),l((u+1)%4),l(u),s);Ye(n,l(3,o),l(2,o),l(1,o),l(0,o),s),n(l(0),l(1),l(2),s,h(0),h(1),h(2)),n(l(0),l(2),l(3),s,h(0),h(2),h(3))}function g1(n,t,e,i,r,s){let a=ns((c,d,p,m,b,x,g)=>n(c,d,p,5.125,m,b,x,g),t,e),o=ns((c,d,p,m,b,x,g)=>n(c,d,p,4,m,b,x,g),t,e),l=[0,0];for(let c=0;l[0]<i;c++){let d=l[0]+.19+.09*ti(c),p=d>i-.1?[i,0]:[d,.022*ti(c+280)];SM(a,l,p,.925+.07*ti(c+80),.925+.07*ti(c+160),eu+.85*ti(c+200)),l=p}let h=Math.max(1,Math.round(i/2.15)),u=i/h,f=s?8:12;for(let c of[-1,1]){ot(a,[.62*c,.25,i/2],.05,.094,i/2,m1-.2);let d=p=>m=>{let b=2*p+c,x=Math.max(0,m-.35);return[nu*c+.05*ti(b+19)*x,m,p*u+.05*ti(b+29)*x]};for(let p=0;p<=h;p++){let m=2*p+c,b=d(p),x=p%2===0;We(o,[b(r),b(.32),b(.321)],[.104,.104,0],Ni,8);let g=x?1.95+.06*ti(m+9):1.24+.16*ti(m+9),y=[[r,.122],[-.1,.12],[.35,.114],[.8,.107],[g-.02,.1],[g,.082],[g+.012,0]];We(a,y.map(([E])=>b(E)),y.map(([,E])=>E),m1+.7*ti(m+49),f);let v=s?[.1,.128]:[.1,.127,.127],M=Array.from({length:3*v.length+1},(E,T)=>T);if(We(a,M.map(E=>b(1+.04*E/v.length)),M.map(E=>v[E%v.length]),Da,f),x){let E=ns(a,b(1.84));We(E,[[.06*c,-.005,0],[.31*c,0,0],[.35*c,.015,0],[.37*c,.055,0],[.371*c,.057,0]],[.025,.023,.02,.012,0],Ho-.3,6),We(E,[[.08*c,-.24,0],[.12*c,-.12,0],[.2*c,-.01,0]],[.018,.018,.018],Ho-.3,6),Ac(ns(E,[.29*c,.024,0],lt/4+.6*c+.3*ti(m+69),1.85),s)}if(p===h)break;let S=s?6:10,w=.27+.12*ti(m+59),_=b(1.06),A=d(p+1)(1.06),P=Array.from({length:S+1},(E,T)=>{let R=T/S,[C,I,L]=qa(_,A,R);return[C,I-4*w*R*(1-R),L]});We(a,P,P.map(()=>.021),Da,s?5:7,[0,1,0])}}for(let c=0;c<=h;c++){let d=c*u;for(let p of[-1,1]){let m=d+.135*p;ot(a,[0,.21,m],.99+.05*ti(c+p),.062,.024,eu+.3+.2*ti(c+5)),ot(a,[0,-.2,m+.04*p],Math.hypot(nu,.36),.05,.018,eu+.2,p*Math.atan2(.36,nu))}}}var Pi=22,Os=23,Go=7,Tc=3.52,_M=.017,zs=-.013,wM=.297,AM=n=>n<.56?.018+.637*(1-(1-n/.56)**2.1):.655-.225*((n-.56)/.44)**2,iu=n=>.425+.26*(1-n)**2.5+.1*n**4,TM=n=>-.165+.07*(1-n)**5+.15*Math.max(0,(n-.45)/.55)**2.2;function ei(n,t,e,i=0){let r=t*lt/4,s=.13+.68*(1-n)**3+.2*n**3,a=(1-s)*Math.sin(r)**.85+s*t**.9,o=(1-s)*(1-Math.cos(r)**.85)+s*t**1.1,l=TM(n),h=AM(n),u=(.05*(1-t)+.36*(1-t)**3.2)*(1-n)**2.6-.13*(1-o)*n**4,f=Math.hypot(h,iu(n)-l),c=(iu(n)-l)*Math.sin(r)+.12,d=-h*Math.cos(r),p=i/Math.max(.3*f,Math.hypot(c,d));return[e*Math.max(.012,a*h+c*p),l+o*(iu(n)-l)+d*p,Tc*n-1.84+u]}function Xa(n,t,e=zs){let i=0,r=1;for(let s=0;s<18;s++){let a=(i+r)/2;ei(n,a,1,e)[1]<t?i=a:r=a}return r}var v1=[0,.69,-1.87],b1=(n,t)=>ei(n,Xa(n,t),1,zs)[0],x1=n=>(n+1.84)/Tc;function y1(n,t,e){let i=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),r=(s,a)=>We(n,s.map(([o])=>t.map((l,h)=>l+(e[h]-l)*o/i)),s.map(([,o])=>o),a,8,[0,1,0]);r([[0,0],[.003,.018],[.13,.017],[.135,.024],[1.2,.023],[1.64,.017],[1.75,[.032,.015]],[1.88,[.062,.011]],[2.06,[.07,.009]]],Pi+.3),r([[2.06,[.07,.009]],[2.22,[.071,.008]],[2.33,[.06,.007]],[2.35,0]],Ah),r([[.62,.023],[.625,.028],[.88,.028],[.885,.023]],Pi-.45)}function M1(n,[t,e,i,r],s,a){let o=[0,0,a?1:-1];n(t,e,i,s,o),n(t,i,r,s,o)}function S1(n,t,e,i){let r=e?12:26,s=Array.from({length:r+1},(g,y)=>y/r);for(let g of[-1,1]){let y=(E,T)=>s.map(R=>ei(R,E,g,T*Math.min(1,.25+8*R)));for(let E=0;E<Go;E++){let T=E===Go-1?Ah:Th,R=y(E/Go,E?_M:0);Ti(n,[R,y((E+1)/Go,.002)],[T-.4,T+.4],-g),E&&Ti(n,[y(E/Go,.002),R],[T-.45,T-.45],-g);let C=(I,L)=>ei(1,I/Go,g,L);M1(n,[R.at(-1),C(E+1,.002),C(E+1,zs),C(E,zs)],Pi,!0)}let v=[0,.25,.5,.75,1];Ti(n,v.map(E=>s.map(T=>{let R=Xa(T,.09);return ei(T,R+(1-R)*E,g,zs)})),v.map(E=>Pi-.35+.25*E),g);let M=[[-.034,-.032],[-.034,.012],[.032,.012],[.032,-.03],[-.034,-.032]].map(([E,T])=>s.map(R=>{let C=ei(Math.min(R,.9945),1,g);return[g*Math.max(.002,g*C[0]+E),C[1]+T,C[2]]}));for(let E=1;E<M.length;E++)Ti(n,[M[E-1],M[E]],[Pi+.42,Pi+.42],g);for(let E of[0,r])M1(n,M.map(T=>T[E]),Pi+.42,E>0);let S=e?7:15;for(let E=0;E<S;E++){let T=.1+.83*E/(S-1),R=Xa(T,.09),C=[0,.3,.65,1].map(I=>ei(T,R+(.985-R)*I,g,zs-.007));We(n,C,C.map(()=>[.012,.018]),Pi+.05,5)}let[w,_,A]=ei(x1(.2),1,g);ot(n,[w,_+.018,A],.027,.012,.1,Pi);let P=Array.from({length:8},(E,T)=>{let R=Math.PI*(1.08+.84*(1-T/7))+(T===0?.5:T===7?-.5:0);return[w,_+.092+.04*Math.sin(R),A+.042*Math.cos(R)]});We(n,P,P.map(()=>.008),Ft,6,[1,0,0]),We(n,[[w,_+.02,A],[w,_+.055,A]],[.013,.009],Ft,6)}let a=[-1,-.5,0,.5,1],o=Xa(1,.1,0),l=(g,y)=>y.map(v=>a.map(M=>{let[S,w,_]=ei(1,Math.min(1,v),1);return[S*M,w+(v>1?.02+.035*(1-M*M):0),_+g]})),h=l(.004,[0,.2,o]),u=l(.004,[o,.58,.79,1,1.01]),f=l(-.024,[0,.2,o,.58,.79,1,1.01]);Ti(n,h,h.map(()=>Th+.2)),Ti(n,u,u.map(()=>Os+.35)),Ti(n,f,f.map(()=>Os-.1),-1),Ti(n,[u.at(-1),f.at(-1)],[Os+.25,Os+.25]);let c=[.971,.97,.8,.62,.44,.27,.12,0].map(g=>{let[,y,v]=ei(g,0,1);return[0,y-.028,v]});for(let g of[.05,.1,.17,.26,.38,.55,.75,1]){let[,y,v]=ei(0,g,1);c.push([0,y-.028*(1-g)**6,v-.012])}let[,d,p]=c.at(-1);c.push([0,d+.07,p-.014],[0,d+.074,p-.014]);let m=c.map((g,y)=>y===0||y===c.length-1?0:y<8?[.043,.016]:[.036,.027]);We(n,c,m,Pi+.2,8,[1,0,0]),Ti(n,s.map(g=>[-1,1].map(y=>ei(g,Xa(g,.095),y,zs))),s.map(()=>Pi-.45),-1);for(let g=-2;g<=2;g++){let y=.155*g,v=Array.from({length:60},(w,_)=>.1+.0135*_).filter(w=>b1(w,.115)>Math.abs(y)+.085),M=Tc*v[0]-1.84,S=Tc*v.at(-1)-1.84;ot(n,[y,.114,(M+S)/2],.069,.009,(S-M)/2,Pi+.12*Math.sin(g*5))}let b=(g,y,v,M=wM)=>{let S=(_,A)=>{let P=b1(x1(_),M-.012);return[[-P,A,_],[P,A,_]]},w=[S(g-y,M-.026),S(g-y,M),S(g+y,M),S(g+y,M-.026),S(g-y,M-.026)];for(let _=1;_<w.length;_++)Ti(n,[w[_-1],w[_]],[Os+v,Os+v],-1)};b(-.93,.115,.1),b(-.1,.125,.25);for(let[g,y]of[1.1,1.215,1.33,1.445].entries())b(y,.052,.1*Math.sin(g*3));b(.62,.025,-.1,.17);let x=[.004,.04,.08,.11];if(Ti(n,x.map(g=>[-1,1].map(y=>{let[v,M,S]=ei(g,1,y);return[v,M+.008,S]})),x.map(()=>Os+.2),-1),y1(n,[.15,.324,-.32],[.29,.66,1.98]),y1(n,[-.26,.328,1.32],[-.17,.325,-1.03]),i>0){let[,g,y]=ei(.075,1,1),v=e?4:7,M=Array.from({length:v+1},(S,w)=>{let _=Math.min(3.6,3.9*w/v);return[0,w?.4+.12*Math.sin(_):0,.12-.12*Math.cos(_)]});We(ns(n,[0,g,y],0,i),M,M.map((S,w)=>w<v?.012:0),Ho+.3,e?5:7,[1,0,0]),Ac(ns(t,[0,g+.385*i,y+.236*i],.5,i),e,!0)}}var Pc=lt/4,pe=28,Wo=24,ru=[-1,1];function _1(n,t){let e=t?Wo:3*Wo;qt(n,[0,0,0],[[-.46,1.331,pe],[-.46,1.387,pe],[.46,1.387,pe],[.46,1.331,pe],[-.46,1.331,pe]],e,Pc),qt(n,[0,0,0],[[-1.04,0,Lt],[-1.04,.15,pe],[-.57,.15,Lt],[-.57,.391,pe],[-.53,.425,pe],[-.314,.425,Lt],[-.27,.22,pe],[.27,.22,Lt],[.314,.425,pe],[.53,.425,pe],[.57,.391,Lt],[.57,.15,pe],[1.05,.15,pe],[1.05,0,pe]],t?16:32,Pc);for(let i of ru){let r=i*.439;qt(n,[0,0,r],[[-.052,1.306,Lt],[-.052,1.64,pe],[-.026,1.665,pe],[.037,1.665,Lt],[.069,1.637,pe],[.069,1.585,Lt],[.046,1.569,pe],[.046,1.388,Lt],[.077,1.371,pe],[.077,1.313,Lt],[.045,1.286,pe],[-.052,1.306,pe]],e,i*Pc),qt(n,[0,0,r],[[-.052,.646,pe],[-.052,.711,Lt],[.058,.711,pe],[.077,.689,Lt],[.077,.646,pe],[-.052,.646,pe]],e,i*Pc);for(let s=0;s<Wo;s++){let a=s*lt/Wo;if(ot(n,De(a,1.483,i*.493),.105,.071,.013,pe,a),ot(n,De(a,1.483,i*.517),.046,.046,.013,Lt,a+lt/8),!(s%2)){ot(n,De(a,.858,r),.061,.489,.053,pe,a),ot(n,De(a,.837,r+.056*i),.019,.461,.009,Lt,a);for(let o of ru){let l=De(a+o*.181,1.323,r),h=De(a+o*.061,.865,r);ie(n,h,l,.038,pe,5),ot(n,h,.043,.043,.049,pe,a)}if(ot(n,De(a,.39,r),.083,.088,.093,pe,a),ot(n,De(a,.383,i*.556),.037,.037,.02,Ft,a+lt/8),!t)for(let o of[.678,1.34])ot(n,De(a,o,i*.517),.028,.028,.016,Ft,a+lt/8)}}}for(let i=0;i<Wo;i++){let r=i*lt/Wo,s=(a,o,l)=>De(r+o,a,.401*l);Ye(n,s(1.346,-.08,1),s(1.62,-.042,1),s(1.62,-.042,-1),s(1.346,-.08,-1),pe),Ye(n,s(1.62,-.042,1),s(1.773,.034,1),s(1.773,.034,-1),s(1.62,-.042,-1),pe);for(let a of ru)ot(n,s(1.66,-.019,a),.041,.132,.018,pe,r+.71);ot(n,De(r+.034,1.754,0),.043,.015,.414,Lt,r+.54)}}var w1=26,Ec=27,Vs=28,su=29,A1=30,Rc=24,qo=lt/4;function PM(n,t,e,i){let r=(s,a,o)=>[s*Math.sin(t)+a*Math.cos(t),s*Math.cos(t)-a*Math.sin(t),e+o];for(let s of[-1,1]){let a=.059*s;Ye(n,r(.3,-.078*s,a),r(.3,.078*s,a),r(1.419,.05*s,a),r(1.419,-.05*s,a),Ec),Ye(n,r(.3,.078*s,a),r(.3,.078*s,-a),r(1.419,.05*s,-a),r(1.419,.05*s,a),Ec)}ot(n,r(.398,0,0),.087,.073,.072,Lt,t),ot(n,r(.86,0,0),.078,.066,.063,Vs,t),ot(n,r(.86,0,i*.064),.034,.034,.011,Ft,t+lt/8),ot(n,r(1.331,0,0),.068,.056,.065,Lt,t),ie(n,r(.866,.054,0),De(t+lt/12,1.39,e),.017,Ft,5)}function EM(n,t,e){let i=t*.43,r=e?24:72;qt(n,[0,0,i],[[-.052,1.35,Ft],[-.08,1.375,Ec],[-.08,1.523,Ft],[-.065,1.55,Vs],[.065,1.55,Ft],[.08,1.523,Ec],[.08,1.375,Ft],[.052,1.35,Mi],[-.052,1.35,Mi]],r,qo),qt(n,[0,0,i],[[-.035,.823,Ft],[-.035,.897,Lt],[.035,.897,Ft],[.035,.823,Lt],[-.035,.823,Lt]],r,qo);for(let s=0;s<Rc;s++){let a=lt*s/Rc;s%2===0&&PM(n,a,i,t),ot(n,De(a,1.45,t*.517),.036,.091,.013,Lt,a),e||qt(n,De(a,1.45,t*.529),[[0,.041,ui],[.018,.041,Ft],[.026,.033,Ft],[.026,0,Ft]],6,t*qo)}}function RM(n){for(let t=0;t<Rc;t++){let e=lt*t/Rc;ot(n,De(e,1.52,0),.04,.136,.402,w1,e),ot(n,De(e+.018,1.702,0),.036,.082,.395,w1,e+.44),ot(n,De(e+.034,1.753,0),.044,.021,.408,Lt,e+.44);for(let i of[-1,1])ot(n,De(e+.013,1.649,i*.387),.054,.112,.018,Vs,e+.31)}}function CM(n,t,e,i){let r=.81*t;for(let s of[-1,1]){let a=s*.73;qt(n,[a,0,r],[[e,.274,Ni],[-1.225,.247,Ni],[-1.225,0,Ni]],8),qt(n,[a,0,r],[[i-.09,.277,je],[i+.055,.268,Lt],[i+.079,.272,je],[-1.236,.253,je],[-1.124,.256,Lt],[-1.115,.285,je],[-1.041,.283,je],[-1.013,.25,je],[-1.013,0,je]],8);let o=-.602*s;ot(n,[a/2,-.52,r],.109,.678,.109,Mi,o),ot(n,[a*.914,-.95,r],.127,.066,.124,Vs,o),ot(n,[a*.39,-.405,r],.115,.055,.116,Lt,o),ot(n,[a*.71,-.742,r],.106,.089,.131,Lt);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])qt(n,[a*l,h,r+t*.111],[[0,.047,ui],[.037,.047,Ft],[.037,0,Ft]],6,t*qo)}ot(n,[0,-.742,r],.69,.078,.118,Mi),ot(n,[0,-.81,r],.698,.013,.125,Vs),ot(n,[0,-.205,r],.36,.064,.161,Vs),qt(n,[0,0,r],[[-.14,0,ui],[-.14,.283,Lt],[.14,.283,Ft],[.14,.218,Yi],[.14,0,ui]],16,qo)}function IM(n){qt(n,ka,[[-1.08,0,Ft],[-1.08,.165,ui],[-.59,.165,Ft],[-.57,.36,Lt],[-.38,.36,Mi],[-.31,.22,Mi],[.31,.22,Mi],[.38,.36,Lt],[.57,.36,Ft],[.59,.165,ui],[1.01,.165,Lt],[1.019,.35,Ft],[1.079,.36,Ft],[1.09,.326,Vs],[1.09,.178,Ft],[1.146,.143,su],[1.182,.09,su],[1.194,0,su]],32,qo);for(let t=0;t<16;t++){let e=lt*t/16;ot(n,De(e,.38,1.052),.037,.051,.033,Lt,e);let i=t%4===0?.322:.266,r=De(e,.17,1.128),s=De(e,i,1.097);n(De(e-.154,.174,1.089),r,s,Ft),n(r,De(e+.154,.174,1.089),s,Lt)}}function LM(n,t,e){let i=Math.ceil(t*(e?.8:2.4));for(let r=0;r<i;r++){let s=.011+.016*(r*.618%1),a=[r,s*1.6,0],o=[r,-s*1.6,0],l=[r+s,0,0],h=[[r,0,-s],[r-s,0,0],[r,0,s],l],u=l;for(let f of h)n(u,f,a,A1),n(f,u,o,A1),u=f}}function T1(n,t,e){let i=t.tideWheel,r=xa(t),s=To(n,r,ba(t),i),a=Yr(n,5.25);if(t.oreForge)_1(a,e);else{let o=(-t.depth-.28-r[1])/i;for(let l of[-1,1])EM(a,l,e),CM(s,l,o,-r[1]/i);RM(a),IM(a)}t.tideSpray>0&&LM(Yr(n,5.265625),t.tideSpray,e)}function kM(n,t,e){let i=e?24:48;qt(n,ka,[[t,2.06,Ni],[1.43,1.87,Ni],[1.43,0,Ni]],16),qt(n,ka,[[-.15,2.06,je],[.45,2.02,je],[.5,2.08,je],[.63,2.08,Lt],[.68,1.98,je],[1.36,1.88,je],[2.48,1.74,je],[2.6,1.51,Lt],[2.75,1.5,Ft],[2.78,1.43,je],[5.56,1.24,je],[5.74,1.73,Lt],[5.96,1.74,Ft],[6.02,1.74,je],[6.07,1.09,je],[9.66,.96,Lt],[9.94,1.44,Yi],[10.06,1.93,Lt],[10.23,1.94,Ft],[10.28,1.94,je],[10.31,1.28,Yi],[10.68,1.26,Ft],[10.74,1.26,Lt],[10.81,1.15,Ao],[12.47,1.15,Lt],[12.51,1.34,Yi],[12.64,1.37,Ft],[12.7,1.72,Lt],[12.78,1.73,Lt],[12.88,1.43,Lt],[13.29,1.23,Lt],[13.74,.9,Lt],[14.12,.42,Ft],[14.19,.51,Ft],[14.27,.51,Yi],[14.31,.3,Ao],[14.8,.3,Ft],[14.91,.44,Lt],[15.16,.14,Ft],[16.27,0,Ft]],i),ot(n,[0,1.709,1.88],.51,.73,.12,Yi);for(let r of[-1,1])ot(n,[.218*r,1.72,2.006],.21,.643,.029,Mi),ot(n,[.45*r,1.72,2.013],.018,.67,.021,Ft),ot(n,[.23*r,1.822,2.041],.19,.026,.009,Lt),ie(n,[r*.608,.48,1.86],[r*.608,.986,2.506],.061,Lt);qt(n,[0,2.094,2.034],[[0,.218,Ft],[.039,.216,Ft],[.047,.163,Ao],[.053,0,Ao]],16,lt/4),ot(n,[0,1.013,2.219],.723,.055,.418,Mi),ot(n,[0,1.01,2.642],.73,.058,.027,Lt);for(let r=0;r<12;r++){let s=lt*r/12,a=lt*(r+1)/12;ot(n,he(s,1.16,11.62),.062,.88,.073,Yi,0,s),ie(n,he(s,1.225,10.79),he(s,1.225,12.5),.032,Ft);for(let o of[10.82,11.65])ie(n,he(s,1.21,o),he(a,1.21,o+.82),.016,ui,4),ie(n,he(a,1.21,o),he(s,1.21,o+.82),.016,ui,4);ie(n,he(s,1.47,12.85),he(s,1.25,13.31),.035,Ft),ie(n,he(s,1.25,13.31),he(s,.92,13.76),.033,Ft),ie(n,he(s,.92,13.76),he(s,.42,14.16),.03,Ft),ie(n,he(s,.96,8.96),he(s,1.77,10.05),.069,Lt),ie(n,he(s,1.84,10.29),he(s,1.84,10.97),.037,ui);for(let o of[10.6,10.95,11.66])ie(n,he(s,o>11?1.21:1.84,o),he(a,o>11?1.21:1.84,o),.027,Ft);if(r%2===0)for(let[o,l]of[[1.4,3.99],[1.07,7.97]])ot(n,he(s,o,l),.197,.51,.081,Yi,0,s),ot(n,he(s,o+.081,l),.134,.43,.008,Ao,0,s),ot(n,he(s,o+.1,l),.143,.023,.017,Ft,0,s),ot(n,he(s,o+.053,l-.5),.237,.05,.11,Lt,0,s),ot(n,he(s,o+.045,l+.501),.219,.04,.095,je,0,s)}for(let r=0;r<22;r++){let s=1.99+r*lt/24;if(ie(n,he(s,1.683,6),he(s,1.683,6.73),.022,ui,4),r<21)for(let a of[6.41,6.725])ie(n,he(s,1.683,a),he(s+lt/24,1.683,a),.023,Ft,4)}for(let r=0;r<28;r++){let s=1.9-.153*r,a=6.05+.153*r;ot(n,he(s,1.37,a),.154,.081,.424,Mi,0,s),ot(n,he(s,1.792,a),.144,.054,.018,Lt,0,s),ie(n,he(s,1.73,a),he(s,1.73,a+.76),.022,ui),ie(n,he(s,1.73,a+.76),he(s-.153,1.73,a+.913),.037,Ft)}Fa(n,[0,15.37,0],.15,Ft)}function P1(n,t,e=!1,i=e){let r=-n.depth-.28;n.signalTower>0&&kM(To(t,[n.towerX,0,n.towerZ],0,n.signalTower),r/n.signalTower,e),n.tideWheel>0&&T1(t,n,e);let s=a=>(o,l,h,u,f,c,d)=>t(o,l,h,a,u,f,c,d);if(n.skiff>0&&S1(s(5.9375),s(5.90625),i,n.skiffLamp),n.jetty>0&&(g1(t,[n.jettyX,0,n.jettyZ],n.jettyYaw*lt/360,n.jetty,r,i),n.skiff>0)){let[a,o]=id(n),l=[(.79-a)/n.skiff,1.06/n.skiff,-o/n.skiff],h=Array.from({length:13},(u,f)=>{let c=f/12,[d,p,m]=qa(l,v1,c);return[d,p-1.7*c*(1-c),m]});We(s(5.28125),h,h.map(()=>.018/n.skiff),Da+.4,6,[0,1,0])}}var is=240,Pr=241,Un=242,E1=243,ou=244,au=245,Cc=246,{sin:Ei,cos:Oi,PI:Ya}=Math,Xo=Ya*2;function R1(n,t,e){let i=n.palaceHeight;if(!i)return;let{block:r,face:s}=Yn(t),a=n.palaceBulb,o=-.72,l=-3.84,h=n.palaceSpan/2,u=Math.round(n.palaceBays);function f(S,w,_,A){let P=Xo/_,E=(R,C)=>Array.from({length:_},(I,L)=>[S+C*Ei((L-.5)*P),R,w+C*Oi((L-.5)*P)]),T=[];for(let[R,C,I]of A){let L=E(R,C);if(I!==void 0)for(let k=0;k<_;k++){let D=(k+1)%_,F=T[k],B=T[D],N=L[D],U=L[k];if(!F||!B||!N||!U)throw new Error("A palace finish needs two complete rings");C===0?t(F,B,U,5.125,I):s(F,B,N,U,I)}T=L}}function c(S,w,_,A,P,E){let T=(C,I,L)=>[S+P*C*Oi(A)+L*Ei(A),w+E*I,_-P*C*Ei(A)+L*Oi(A)];function R(C,I,L,k){let D=T(-C,.71,L),F=T(C,.71,L);s(T(-C,I,L),T(C,I,L),F,D,k),t(D,F,T(0,.71+C*.56,L),5.125,k)}R(.5,0,.008,au),R(.39,.07,.015,Un),R(.314,.11,.021,ou),e||(s(T(-.04,.1,.025),T(.04,.1,.025),T(.04,.9,.025),T(-.04,.9,.025),au),s(T(-.315,.59,.025),T(.315,.59,.025),T(.315,.63,.025),T(-.315,.63,.025),au))}function d(S,w,_,A,P,E){for(let T=0;T<_;T++){let R=T*Xo/_,C=A*Oi(Ya/_);c(S+Ei(R)*C,P,w+Oi(R)*C,R,1.36*A*Ei(Ya/_),E)}}function p(S,w,_,A,P,E){let T=[[_-.18*A,.91*A],[_-.045*A,1.02*A,Pr],[_,1.025*A,Un],[_+.05*A,.9*A,E1]],R=e?7:14;for(let I=1;I<=R;I++){let L=I/R,k=.87*(1-L)**1.5+.039+a*.41*Ei(Ya*L**.82)**2;T.push([_+.05*A+L*P,k*A,E1])}let C=_+.05*A+P;T.push([C+A*.045,A*.081,Un],[C+A*.13,A*.085,Cc],[C+A*.19,A*.032,Un],[C+A*.58,0,Un]),f(S,w,E,T)}function m(S,w,_,A,P,E,T,R=-3.5){let C=A-1.64*_,I=[[R,_],[C-.37*_,_,is],[C-.19*_,1.14*_,Pr],[C-.12*_,1.14*_,Un],[C,1.08*_,is],[C+.08*_,.91*_,Pr],[A-.34*_,.91*_,is],[A-.29*_,_,Un],[A-.15*_,1.08*_,is]];if(f(S,w,E,I),d(S,w,E,.91*_,C+.134*_,1.09*_),T){for(let L=0;L<E;L++){let k=D=>[S+1.07*_*Ei(D),.316,w+1.07*_*Oi(D)];t([S,.316,w],k((L-.5)*Xo/E),k((L+.5)*Xo/E),4,.74)}f(S,w,E,[[-.24,1.08*_],[.33,1.08*_,Pr],[.43,_,Un]]),C>2.4&&(d(S,w,E,_,.96,Math.min(C-1.72,2.26)),f(S,w,E,[[.51,_*1.008],[.655,_*1.022,is],[.71,_*1.022,Un],[.813,_,Pr]]))}p(S,w,A,1.22*_,P,E)}function b(S,w,_,A,P,E,T){let R=e?12:24,C=(D,F,B)=>_?[S-_*B,F,w+_*D]:[S+D,F,w+B],I=P+E+.39,L=(D,F,B)=>{let N=Ya*D/R,U=Ei(N);return C(-Oi(N)*(A*.5+F),P+(E+F)*U*(.72+.28*U**7),B)};for(let D=0;D<R;D++){s(L(D,0,-T),L(D+1,0,-T),L(D+1,0,T),L(D,0,T),Pr);for(let F of[-T,T]){let B=F>0?D:D+1,N=F>0?D+1:D,U=L(B,0,F),z=L(N,0,F),J=nt=>[nt[0],I,nt[2]];s(U,z,J(z),J(U),is);let $=F*1.034;s(L(B,-.013,$),L(N,-.013,$),L(N,.175,$),L(B,.175,$),D%3===1?Un:Pr),s(L(B,.174,$),L(N,.174,$),L(N,.224,$),L(B,.224,$),Un)}}let k=(D,F,B,N)=>r(S,D,w,_?B:A+.08,F,_?A+.08:B,N);k(I+.045,.1,2.22*T,Un),k(I+.184,.18,2.16*T,Pr)}let x=7.1+2.6*i,g=Math.min(.79,.287*(x-6.52)),y=x-g*1.29,v=l+.19;function M(S,w,_,A){let P=(T,R)=>{let C=Oi(T)*(_+R*A),I=Ei(T)*(_+R*A),L=C*Oi(S);return[o+L*Oi(w)+I*Ei(w),y+I*Oi(w)-L*Ei(w),v+C*Ei(S)]},E=e?18:40;for(let T=0;T<E;T++){let R=Xo*T/E,C=Xo*(T+1)/E;s(P(R,-1),P(R,1),P(C,1),P(C,-1),Cc)}}r(o,x-.1*g,v,.084,.52*g,.081,Un),M(0,0,g,.055),M(1.12,.54,g*.82,.043),M(-1.15,-.54,g*.66,.032),f(o,v,10,[[y-g,.025],[y-g*.24,.029,Un],[y-g*.19,g*.176,Cc],[y,g*.257,ou],[y+g*.19,g*.176,ou],[y+g*.24,.029,Cc],[y+g,.025,Un]]),b(o,l-1.08,0,h*2+.44,6.58,x-6.58,1.64);for(let S of[-1,1]){let w=o+S*(h+.86);m(w,l,1.18,x+1.46,3.4*i,12,!0);let _=o+S*(h+4.04);m(_,l-2.4,1.44,7.42+1.48*i,2.67*i,12,!1),r((w+_)/2,5.82,l-1.67,3.6,4.56,2.5,is),p((w+_)/2,l-1.42,8.12,.86,1.51*i,10);for(let A=0;A<u;A++){let P=l+3*A,E=P+3,T=4.2+.6*i;if(A+1===u)m(w,E,.79,T+.56,1.83*i,10,!0);else{r(w,(T-3.5)/2,E,.67,T+3.5,.66,is,!0);for(let R of[.28,2.59,T-.11])r(w,R,E,.86,.18,.85,Pr);p(w,E,T,.56,1.33*i,8)}b(w,P+1.5,S,3,2.56,T-3.21,.32)}}m(o,l-1.08,1.55,x+3.48,3.89*i,16,!1,x+.25);for(let S of[-1,1])m(o+S*1.78,l-2.03,.47,x+2.08,1.9*i,8,!1,x+.28)}function DM(n,t,e){return n<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(n+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(n-1.63-.19*(1-t/6.32))<.69/2+.08}function L1(n,t,e,i){let r=[],s=i&&mr(i),a=i&&!i.riverEnabled&&i.region!=="Power station",o=0,l=0,h=0;for(let u of t){let f=Math.floor(n[u.start+6]),c=f===10?"hemp":f===11?"bamboo":"grass",d=c==="grass"?vs(e,u.x,u.z,c,i,1,void 0,s):vs(e,u.x,u.z,c,i,25,r,s);if(o&&n.copyWithin(h-o,h,d?u.end:u.start),h=u.end,!d){o+=u.end-u.start;continue}u.start-=o,u.end-=o,t[l++]=u;let p=d.x-u.x,m=d.z-u.z,b=d.y-.074,x=b-u.y;u.x+=p,u.z+=m;let g=a&&f===8&&DM(u.x,d.y,u.z);c!=="grass"&&r.push(u);for(let y=u.start;y<u.end;y+=8){let v=n[y+1]-u.y,M=f===8?Math.max(0,1-v*2.4):1;if(f===8&&v<1e-5?(n[y]=u.x+(n[y]+p-u.x)*.32,n[y+1]=d.y-.01,n[y+2]=u.z+(n[y+2]+m-u.z)*.32):(n[y]=n[y]+p*M,n[y+1]=n[y+1]+x,n[y+2]=n[y+2]+m*M),f===10||f===11)n[y+3]=u.x,n[y+4]=b,n[y+5]=u.z;else{g&&(n[y+7]=n[y+7]+8388608);let S=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let w=3;w<=5;w++)n[y+w]=n[y+w]*S}}u.y=b}return o&&n.copyWithin(h-o,h),t.length=l,n.subarray(0,n.length-o)}var Hs=2*Math.PI,C1=[0,1,0],cu=(n,t)=>Math.sign(n)*Math.abs(n)**t;function FM(n){let t=new ia(1,n).getAttribute("position"),e=[],i=new Uint16Array(t.count),r=new Map;for(let a=0;a<t.count;a++){let o=[t.getX(a),t.getY(a),t.getZ(a)],l=o.join(","),h=r.get(l);h===void 0&&(h=e.push(o)-1,r.set(l,h)),i[a]=h}let s=e.map(([a,o,l])=>{let h=5*a+3*o,u=4*l,f=9*o+8*l+5*a,c=20*a-12*o;return[.04*Math.sin(h-u),.05*Math.sin(f)+.025*Math.cos(c),.05*Math.cos(f)-.025*Math.sin(c),.04*Math.sin(h+u),.04*Math.cos(h+u)]});return{points:e,indices:i,waves:s,shapes:new Map}}function NM(n,t,e,i){let r=1/(Math.abs(n)+Math.abs(t)+Math.abs(e)),s=e>=0?n*r:(1-Math.abs(t)*r)*(n<0?-1:1),a=e>=0?t*r:(1-Math.abs(n)*r)*(t<0?-1:1);return Math.round((1+a)*31.5)<<18|Math.round((1+s)*31.5)<<12|i}var I1=new Map;function k1(n,t=!1,e,i=!1){let r=n.space==="Gorge",s=nc.indexOf(n.region),a=[],o=s===10&&n.flow===0,l=s>=6||s===1||s===3||s===4,h=Math.round(n.terrainSeed),u=736+s*16493+Math.imul(h,2654435761);function f(){return u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296}let c=n.cityBasin>0||n.citySluice>0,d=t||i,p=c&&!n.foliage?1:d?n.foliage?6:4:n.foliage?19:14,m=e??new Float32Array(p*1024*1024),b=0,x=!1,g=mr(n),y=g?.pool,v=c||fr(n),M=bs(n)&&!v,S=M,w=V=>mo(n.opening,n.bankStart,V),_=n.oreForge,A=t?[0,1,2,3]:i?[0,1,2,4]:[1,2,4,7],P=[],E=[],T=[0,0,0];function R(V){if(b+V<=m.length)return;let X=new Float32Array(Math.max(b+V,m.length*2));X.set(m),m=X}function C(V,X,q,et,rt,ut){m[b++]=V[0],m[b++]=V[1],m[b++]=V[2],m[b++]=X,m[b++]=q,m[b++]=et,m[b++]=rt,m[b++]=ut}function I(V,X,q,et,rt,ut,st){let ht=X[0]-V[0],dt=X[1]-V[1],mt=X[2]-V[2],vt=q[0]-V[0],ct=q[1]-V[1],Rt=q[2]-V[2],Tt=dt*Rt-mt*ct,gt=mt*vt-ht*Rt,Nt=ht*ct-dt*vt,Jt=1/(Math.sqrt(Tt*Tt+gt*gt+Nt*Nt)||1);C(V,Tt*Jt,gt*Jt,Nt*Jt,et,rt),C(X,Tt*Jt,gt*Jt,Nt*Jt,et,ut),C(q,Tt*Jt,gt*Jt,Nt*Jt,et,st)}function L(V,X,q,et,rt,ut,st,ht){R(24);let dt=typeof et=="number"?et:et[0];x&&dt===0&&(dt=.01);let mt=x?-1:1,vt=mt*(typeof rt=="number"?rt:rt[0]),ct=mt*(typeof rt=="number"?rt:rt[1]),Rt=mt*(typeof rt=="number"?rt:rt[2]);if(dt>=10&&dt<11&&(ut=T),!ut)return I(V,X,q,dt,vt,ct,Rt);st??=ut,ht??=st,C(V,ut[0],ut[1],ut[2],dt,vt),C(X,st[0],st[1],st[2],typeof et=="number"?dt:et[1],ct),C(q,ht[0],ht[1],ht[2],typeof et=="number"?dt:et[2],Rt)}function k(V,X,q,et,rt,ut,st=.55,ht=0,dt=(f()-.5)*.6,mt,vt){if(o&&X>1.4&&q<0||S&&!x||ht===4||ht===5&&r||!mt&&ht===0&&Math.abs(V)>3.1&&q>-2&&q<10.5&&X>.8&&X<4&&et<2.1||ht===0&&q>2&&Math.abs(V)<4.15&&X<.32&&X>=-.12)return;let ct=f()*9,Rt=(.56+.72*f())*(mt==="sill"||mt==="abutment"?-1:1);if(v&&!x)return;let Tt=g&&!x;if(Tt&&zf(g,V,q,et,rt,ut,dt,w)||_&&!x&&K0(_,V,q))return;if(s===4&&st===.28){let xe=Od(V,X,q,et,rt,ut,dt,ct,Rt,w,d);if(Tt&&!eh(g,xe.points,xe.points.length,w))return;for(let[Bn,yn,zi,Vi]of xe.faces)L(Bn,yn,zi,0,Vi);return}let gt=Math.cbrt(et*rt*ut),Nt=A[gt<.19?0:gt<.6?1:gt<1.4?2:3],Jt=I1.get(Nt);Jt||(Jt=FM(Nt),I1.set(Nt,Jt));let{points:se,indices:Kt,shapes:be,waves:Je}=Jt,Bt=be.get(st);Bt||(Bt=se.map(([xe,Bn,yn])=>[cu(xe,st),cu(Bn,st),cu(yn,st)]),be.set(st,Bt));let Ut=Math.cos(dt),Ue=Math.sin(dt),Pe=ht===0&&!x&&!mt&&Nt>=2,ln=Math.round(Rt*2048),ni=Math.cos(ct),ii=Math.sin(ct),En=Math.cos(2*ct),Qi=Math.sin(2*ct);for(let xe=0;xe<se.length;xe++){let[Bn,yn,zi]=se[xe],Vi=Je[xe],rs=Vi[0]+Vi[1]*ni+Vi[2]*ii+Vi[3]*En+Vi[4]*Qi,Ws=1+rs,tr=et*Bt[xe][0]*Ws,ss=rt*Bt[xe][1]*Ws,Cr=ut*Bt[xe][2]*Ws;P[xe]??=[0,0,0];let Ee=P[xe];if(Ee[0]=V+Ut*tr+Ue*ss,Ee[1]=X+Ut*ss-Ue*tr,Ee[2]=q+Cr+tr*.09,vt!==void 0&&Ee[1]<-.1){let Hi=Math.min(1,(-.1-Ee[1])*1.95);Ee[1]+=Hi*Math.min(0,vt-Ee[1]),Ee[0]+=.27*Hi*tr,Ee[2]+=.15*Hi*Cr}if(Pe){let Hi=Cr?zi*zi/Cr:0,jo=(tr?Bn*Bn/tr:0)-.09*Hi,ja=ss?yn*yn/ss:0;E[xe]=NM(Ut*jo+Ue*ja,Ut*ja-Ue*jo,Hi,ln)}if(mt==="sill"){let Hi=Math.max(0,Math.min(1,(yn+.14)/.55)),jo=Hi*Hi*(3-2*Hi),ja=.017*Math.sin(8*V+6*Ee[2])+.011*Math.sin(5*Ee[0]-2.1*Ee[2]),du=Math.max(0,Math.min(1,Math.abs(Ee[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*Ee[0]+ct)+rs),pu=q+1.82*Bt[xe][2]+.03*tr+.046*Math.sin(5*Ee[0]+ct)+.67*du,Y1=-pu-3.91+.287*Math.sin(2.86*Ee[0])+.172*Math.cos(4.8*Ee[0]+ct)+.173*Math.min(1,Math.abs(Ee[0]+.72)),Lc=Math.max(0,Math.min(1,Y1/.97)),j1=.283+.09*Math.sin(3*V+Ee[2])+.164*Math.cos(1.97*Ee[0]+ct)+.63*rs,Z1=Lc*Lc*(3-2*Lc)*Math.max(.103,j1),J1=_o+ja+.025*(yn-1)+du+Z1;Ee[1]+=(J1-Ee[1])*jo,Ee[2]+=(pu-Ee[2])*jo}}if(Tt&&!eh(g,P,se.length,w))return;R(Kt.length*8);let Rr=x&&ht===0?.01:ht,Gs=x?-Rt:Rt;for(let xe=0;xe<Kt.length;xe+=3){let Bn=Kt[xe],yn=Kt[xe+1],zi=Kt[xe+2];I(P[Bn],P[yn],P[zi],Rr,Pe?E[Bn]:Gs,Pe?E[yn]:Gs,Pe?E[zi]:Gs)}}L([-40,-n.depth,-40],[-40,-n.depth,54],[40,-n.depth,54],0,1,C1),L([-40,-n.depth,-40],[40,-n.depth,54],[40,-n.depth,-40],0,1,C1),M&&jf(n,L,d);let D=Ud(n),F=d?156:336,B=V=>Array.from({length:Nd},(X,q)=>D(Hs*V/F,q));if(!c&&!M){let V=B(0);for(let X=1;X<=F;X++){let q=B(X);for(let et=1;et<q.length;et++)L(V[et-1],V[et],q[et],0,.8),L(q[et],q[et-1],V[et-1],0,.8);V=q}}y&&!y.indoor&&!c&&n.region==="Power station"&&wh(n,L);let N=n.cityBasin>0?0:b;for(let V=0;V<10;V++){let X=-6.4+V*1.17,q=n.riverEnabled?.96:0,et=n.region==="Power station"?2:0,rt=!n.riverEnabled&&!et;k(X,2.45-q,-5.7-et,1.35,3.26+f()*.38,2.25,.31,0,.04,rt?"abutment":void 0,-n.depth-.18),k(X,_o-.75-q-f()*.23,-4.86-et,1.05,.75,1.62,.44,0,.07,rt?"sill":void 0)}for(let V=0;V<28;V++){let X=f()*12-6.8,q=-2.95-f()*.65;k(X,f()*1.1-.3,q,.55+f(),.55+f()*1.25,.35+f()*.65)}for(let V of[-1,1]){for(let X=0;X<54;X++){let q=f()*25-12,et=V*(6.4+f()*4.5+Math.sin(q*.56)*1.1)-.6,rt=(q<0?6.2:2.2)+f()*5+Math.max(0,-q*.37),ut=l?Math.max(.12,.45-.04*q):s===5?.6:1,st=n.rockHeight*(s>=6?1.4+2.1*f():s===4?2+f()*12:ut*rt),ht=n.rockWidth*(s===4?.56:1+f()*1.8),dt=et*(l?1.2:1)+(n.riverEnabled&&q<-2?3.2*V:0);k(dt,st/2-1,q,ht,st/2+1,s===4?.72:1.2+f(),s===4?.28:.42,0,(f()-.5)*.28+n.rockTilt*V*.45)}for(let X=0;X<78;X++){let q=f()*15-4,et=V*(4.8+f()*2.4+Math.sin(q*.67)*.8)-.55,rt=f()*1.6+.22,ut=f()*rt*1.35;k(et,ut*.34-.13,q,rt,ut,rt*.86)}for(let X=0;X<95;X++){let q=f()*12-2,et=V*(3+f()*2+Math.sin(q*.7))-.6,rt=f()**3*.56+.06;k(et,-.08,q,rt,rt*.72,rt*.87,.69)}}for(let V=0;V<280;V++){let X=.1+f()**2*.58,q=f()*13-7,et=-n.depth+X*(.07+f()*.32);k(q,et,f()*15-3,X,X*.85,X,.78)}k(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),k(2.15,.32,-1.72,.96,1.07,1.12,.62),k(-3.8,.05,6.7,1.44,.76,1.32),k(3.35,.02,5.95,1.64,.91,1.42),k(-2.72,-.1,6.32,.65,.47,.65),k(n.region==="Cavern"?3.62:1.6,n.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let V=0;V<50;V++){let X=Hs*V/50,q=32+f()*24,et=8+f()*12+Math.sin(X*6)*6;k(Math.cos(X)*q,et*.23,Math.sin(X)*q,9,et*.8,10,.83,4)}for(let V=0;V<25;V++){let X=f()*1.3+.2;k(f()*25-12,7+f()*6,f()*18-12,X,X*.83,X,.6,5)}for(let V of[-1,1])for(let X=0;X<60;X++){let q=f()*9.2-7.5,et=V*(4.83+f()*1.86)-.77,rt=.35+f()*1.14,ut=f()*(l?2.4:6.95);k(et,ut,q,rt,.48+f(),rt*1.17,.5,0,V*(f()-.22))}let U=h&&n.riverEnabled?.95:0,z=n.region==="Power station"?1.24:0,J=!n.riverEnabled&&!z?"abutment":void 0;if(k(1.08,4.86-U-z,-3.34-z,.65,1.55,.54,.47,0,void 0,J),k(-1.64,5.99-U-z,-3.46-z,.42,.53,.49,.58,0,void 0,J),k(-3.84,.96,-3.03,.74,1.93,.81,.48),n.region==="Redwall canyon")for(let V of[-1,1])for(let X=0;X<12;X++){let q=-13+X*2.57,et=V*(7.12+1.26*Math.sin(X*1.75+V)+Math.max(q,0)*.49),rt=Math.max(2,Math.round(n.rockHeight*(7+Math.sin(3.5+V*X*1.09)*2-Math.max(q,0)*.36)));for(let ut=0;ut<rt;ut++){let st=(2.26-1.12*ut/rt)*n.rockWidth;k(et+V*(.18*ut+n.rockTilt),ut*1.28-.34,q,st,1.11,2.27,.42,0,.037*V,"foundation")}}if(!g&&!v&&(Rd(n,L,t),td(n,L,t),Vd(n,L,t)),s===3)for(let V=0;V<95;V++){let X=V/94*Math.PI,q=8,et=f()*2-2;k(-.78+Math.cos(X)*6.8,Math.sin(X)*q+1.35,et,.8+f()*1.8,.68+f()*1.35,1+f(),.48,6)}for(let V=10.7;V<n.basin-10;V+=1.36)for(let X of[-1,1]){let q=4.7+.75*Math.sin(V*.78);k(X*q,-.27,V,1.45,.66+f()*.8,1.62,.58),k(X*(q+2.2),.01,V,2.6,1.44+f()*1.3,2.55,.59)}for(let V=-5;V<=5;V++)k(V*1.25,-.35,n.basin-12.5+f(),1.7,1.16+f()*.82,1.5,.59);let $=b;if(S=!1,n.altar){let V=u,X=-.52,q=3.14;k(X,-.42,q,1.59,.67,1.25,.36,0,-.024);for(let et=0;et<17;et++){let rt=Hs*(et+f()*.5)/17,ut=.23+f()*.37,st=X+Math.cos(rt)*1.46,ht=q+Math.sin(rt)*1.21;k(st,-.23,ht,ut,.31+f()*.23,ut*.86,.42),k(st+.24*Math.cos(rt),-.17,ht+.24*Math.sin(rt),.19,.22,.26)}u=V,gd(n,L)}let nt=u;if(n.fire){k(dn.x,-.24,dn.z,1.12,.69,1,.38,0,0);for(let V=0;V<13;V++){let X=Hs*V/13;k(dn.x+Math.cos(X)*.65,.49,dn.z+Math.sin(X)*.65,.23,.17,.2,.68)}}if(u=nt,!y&&n.region==="Power station"){wh(n,L);for(let V of[-1,1])k(-.72+V*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,V*.15),k(-.72+V*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,V*.11);u=nt}if(n.region==="Pyramids"&&Mp(n,L,t),n.region==="Ancient ruins"){tp(n,L);for(let V=0;V<4923;V++)f()}g&&(b=$);let at=b;v&&(b=n.cityBasin>0?0:N);let yt=_o+.08,bt=-.72,Et=-3.26;if(n.riverEnabled&&!n.cityBasin){x=!0;let V=d?66:126,X=d?36:72,q=M?X/2:X,et=st=>{let ht=26*st/V,dt=M?1+.4*Math.min(1,Math.max(0,(ht-1)/4)):1,mt=[];for(let vt=-q;vt<=q;vt++){let ct=Math.abs(vt)/X,Rt=ct<.5?ct*10:5+(ct-.5)*32,Tt=bt+Math.sign(vt)*Rt*dt,gt=Et-ht,Nt=fa(Tt,gt);mt.push([Tt,Nt,gt])}return mt},rt=et(M?.1*V/26:0),ut=([st,,ht])=>[st,-n.depth-4,ht-.56];for(let st=1;st<rt.length&&!M;st++){let ht=rt[st-1],dt=rt[st];L(ht,ut(ht),dt,0,.68),L(dt,ut(ht),ut(dt),0,.68)}for(let st=1;st<=V;st++){let ht=et(st);for(let dt=1;dt<ht.length;dt++){let mt=rt[dt-1],vt=rt[dt],ct=ht[dt-1],Rt=ht[dt];L(mt,vt,ct,0,.84),L(ct,vt,Rt,0,.84)}rt=ht}if(!M)for(let st of[-1,1]){for(let ht=0;ht<11;ht++){let dt=bt+st*(3.83+.81*ht),mt=2.1+1.34*f();k(dt,yt-mt-f()*1.5,Et,.72+f(),mt,.69+f(),.42)}for(let ht=0;ht<(t?54:146);ht++){let dt=.09+f()**2*.72,mt=bt+st*(2.86+f()**2*2.36);k(mt,yt-dt*.39,Et-f()*23,dt,dt*.85,dt*1.22,.57)}for(let ht=0;ht<16;ht++){let dt=.65+f()*1.1,mt=bt+st*(4.4+f()*3.14);k(mt,yt-dt*.92,Et-f()*24,dt,dt*1.43,dt*1.24,.46)}}x=!1}let Qt=b;Np(n,L,t);let ve=b;Hp(n,L,t),o1(n,L,t),f1(n,L,t),P1(n,L,t,d),R1(n,L,t);let le=b;dp(n,L,t);let O=gp(n,L,t),H=b/8;function j(){let{opening:V,bankStart:X}=n;for(let q=N;V!==1&&q<b&&(!v&&q===$&&(q=at),q===Qt&&(q=H*8),!(q>=b));q+=8){let et=m[q],rt=m[q+2];if(Math.abs(et)>35)continue;let ut=mo(V,X,rt);m[q]=et*ut,Math.floor(m[q+6])===10&&(m[q+3]=m[q+3]*ut)}}let Q,G=()=>({vertices:m.subarray(0,b),solidCount:H,roots:a,branches:Q,architecture:{start:Qt/8,end:le/8},buildings:[[$/8,v?$/8:at/8],[ve/8,H]]});if(M)return n.foliage&&Jf(n,L,d),G();if(!n.foliage)return j(),G();let{blade:Y,stem:tt}=_d(L,t),K=d?2:3,it=(V,X,q,et,rt,ut,st)=>{Y(V,X,q,et,rt,ut,st,.3*et,K),Y(V,X+2.1,.12+.32*et+q,.48*et,rt,ut,st*.92,1.6*et,K+1)};if(n.riverEnabled&&!n.cityBasin){x=!0;let V=d?Y:it;for(let X of[-1,1])for(let q=0;q<(t?58:142);q++){let et=bt+X*(3.08+f()*1.4),rt=Et-f()*23,ut=8+f()*.98;for(let st=0;st<13;st++){let ht=et+f()*.22,dt=rt+f()*.22,mt=[ht,fa(ht,dt)-.114,dt],vt=b;V(mt,f()*Hs,.12+f()*.24,.16+f()*.64,.008,ut,.81);for(let ct=vt;ct<b;ct+=8){let Rt=m[ct+1]-mt[1],Tt=1+Math.max(0,Rt-.085);for(let gt=3;gt<=5;gt++)m[ct+gt]=m[ct+gt]*Tt}}}x=!1}u=318271+s*8071+Math.imul(h,2654435761);for(let V=0;V<145;V++){let X=V%2===0?-1:1,q=f()*11.6-3.3,et=X*(3.76+f()*1.35+Math.sin(q*.65)*.53)-.57;if(n.fire&&Math.hypot(dn.x-et,dn.z-q)<1.65)continue;let rt=f()*.62-.06,ut=.45+f(),st=ga(f()*.95,et,q,n.plantLayout);for(let ht=0;ht<23;ht++){let dt=.38+f()*.87,mt=f()*Hs,vt=b,ct=[et+f()*.4,rt,q+f()*.4],Rt=.095+f()*.23,Tt=.0045+f()*.0045,gt=go(n,ct[0],ct[2]);if(g&&Math.abs(gt-xt)<g.width&&ct[2]>g.start&&ct[2]<g.end){if(ht%8===0)for(let Nt=0;Nt<21;Nt++)f();continue}if(it(ct,mt,Rt,dt,Tt,8+st,ut),ht%8===0){let Jt=dt+.24,se=ht%16===0;se&&Y(ct,mt,.27,Jt,.0028,8+st,ut,0,3);for(let Kt=0;Kt<7;Kt++){let be=f()-.5,Je=.12+f()*.15,Bt=.14+f()*.27,Ut=1-.3*(1-Kt/7)/Jt,Ue=.27*Ut*(.39+.61*Ut),Pe=[ct[0]+Ue*Math.cos(mt),rt+Jt*Ut,ct[2]+Ue*Math.sin(mt)];if(se)for(let ln of[0,1])Y(Pe,mt+Kt*2.4+ln*2.8+be,Je*.38,Bt*.46,.003,9+st,ut,.06,K)}}a.push({x:gt,y:rt,z:ct[2],start:vt,end:b})}}if(j(),s===5)for(let V of[-1,1])for(let X=0;X<20;X++){let q=f()*7-4.2,et=go(n,V*(3.71+f()*1.58)-.73,q),rt=f()*4.65+6.13,ut=b;Ad(L,[et,0,q],rt,w(q),40*V+X,d),a.push({start:ut,end:b,x:et,y:0,z:q});for(let st=0;st<312;st++)f()}for(let V=0;V<(t?11:38);V++){u=1288+s*1237+Math.imul(h,2654435761)+Math.imul(V+1,2246822507);let X=V%2===0?-1:1,q=n.plantLayout==="Cultivated",et=q?7.83-Math.floor(V/2)*.55+.062*f():V<4?6.32+V*.27:f()*9-2,rt=q?X*(3.73+.08*f())-.52:V<4?(X<0?-3.92:2.85)+.25*f():X*(3.27+f()*.92)-.51,ut=go(n,rt,et);if(n.fire&&Math.hypot(ut-dn.x,et-dn.z)<2)continue;let st=Math.max(.16,n.basin/256)*4.23;if(g&&Math.abs(ut-xt)<g.width-st&&et>g.start+st&&et<g.end-st)continue;let ht=V<4?.43:.04+f()*.51,dt=10+(V<4?V*.11+.02:ga(f(),ut,et,n.plantLayout)),mt=V<4?1.55+f()*.35:.92+f()*.89,vt=b;if(T=[ut,ht,et],n.hempForm!=="Classic fans"){Ed(n.hempForm,T,dt,mt,f,L,Y,t),a.push({x:ut,y:ht,z:et,start:vt,end:b});continue}let ct=t?16:28;tt(T,mt,.013,dt,ct,.19);let Rt=f()*Hs;for(let Tt=0;Tt<ct;Tt++){let gt=Tt/ct,Nt=Rt+Tt*2.4,Jt=[ut,ht+mt*(.19+gt*.81),et],se=.13+(1-gt)*.31,Kt=.05+f()*.14;Y(Jt,Nt,se,Kt,.005,dt,.6,.06);let be=[ut+se*Math.cos(Nt),Jt[1]+Kt,et+se*Math.sin(Nt)],Je=(.25+f()*.22)*(1.3-.48*gt);for(let Bt=-3;Bt<=3;Bt++){let Ut=1-Math.abs(Bt)*.192;Y(be,Nt+Bt*.41,Je*Ut,Je*Ut*(gt*.54-.47),.029*Ut,dt,.54+f()*.53,.25+.2*Ut*Je,t?4:8)}}a.push({x:ut,y:ht,z:et,start:vt,end:b})}if(Kl(n)){$l(m.subarray(0,Qt),n,t,L);let V=(H-O)*8;le<V&&$l(m.subarray(le,V),n,t,L)}if(th(n)){let V=yd(m.subarray(0,H*8),n,t);Q=Sd(V,t,L)}return G()}function D1(n,t,e){let i=[],r=lh(ch());for(let{x:a,z:o,start:l,end:h}of t){let u=n[l+6],f=Math.floor(u);if(f<8||f>10)continue;let c=-1/0,d=0;for(let p=l;p<h;p+=24)c=Math.max(c,n[p+1]),d=Math.max(d,Math.hypot(n[p]-a,n[p+2]-o));i.push({x:a,z:o,top:c,wide:d,kind:f===10?"hemp":"grass",from:u-f})}let{values:s}=e;for(let{plant:a,start:o,first:l,instances:h}of e.draws)if(a){let{min:u,max:f}=r.get(o),c=.25*(f.x-u.x+f.z-u.z);for(let d=16*l;d<16*(l+h);d+=16){let p=Math.hypot(s[d],s[d+4],s[d+8]),m=s[d+13];i.push({x:s[d+3],z:s[d+11],top:s[d+7]+p*f.y,wide:p*c,kind:m<0?"foreground":"shrubs",from:Math.abs(m)})}}return i}function F1(n,t=!1,e,i=!1){let{vertices:r,solidCount:s,roots:a,architecture:o,buildings:l,branches:h}=k1(n,t,e,i),u=!t&&n.space==="Gorge"&&!n.riverEnabled&&n.region!=="Power station",f=new Q0(r,s,n.basin,n.depth,u);f.branches=h;let c=ud(n,f);f.solid=dd(f,r,s),f.built=fd(f,r,l);let d=L1(r,a,f,n);f.plants=D1(d,a,c);let p=d.length/8,m=[];for(let x=a.length-1;x>=0;x--){let g=a[x],y=d[g.start+6];if(Math.floor(y)!==10)break;let v=g.start/8,M=g.end/8;M===p&&(p=v),m.push({first:v,end:M,threshold:y-10})}let b=md(d,o.start);return{vertices:d,solidCount:s,withoutHemp:p,hemp:m.reverse(),architecture:{...o,bounds:b},terrain:f,field:c}}var ce=(n,t,e)=>n+(t-n)*e,Er=(n,t=0,e=1)=>n<t?t:n>e?e:n;function Yo(n){let t=n,e=()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296);return{rnd:e,rand:(i,r)=>i+(r-i)*e(),choose:i=>i[Math.floor(e()*i.length)],reseed:i=>{t=i}}}var UM=(({rnd:n})=>Float32Array.from({length:4096},()=>n()*2-1))(Yo(76));function N1(n,t){let e=Math.floor(n),i=Math.floor(t),r=e+i*97,s=n-e,a=t-i;s=s*s*(3-2*s),a=a*a*(3-2*a);let o=l=>UM[l&4095];return ce(ce(o(r),o(r+1),s),ce(o(r+97),o(r+98),s),a)}var Ic=(n,t=1)=>`rgb(${n.map(e=>Math.round(Er(e*t,0,255))).join()})`,U1=(n,t,e)=>[ce(n[0],t[0],e),ce(n[1],t[1],e),ce(n[2],t[2],e)],lu=(n,t)=>.5+.5*N1(n,t),B1=[148,132,118],BM=[178,84,56],OM=[38,16,11],zM=[84,104,46],VM={"Coast redwood":[[118,134,82],[70,92,56],[42,62,42],[24,38,30]],"Giant sequoia":[[134,150,96],[84,110,72],[48,72,54],[26,42,36]]},z1=({girth:n,flare:t})=>n/2*(.92+.64*t);function V1({kind:n,height:t,girth:e,lean:i,flare:r}){let s=n==="Giant sequoia";return{axis:a=>{let o=a/t;return .07*i*t*o**1.5+.35*Math.sin(5*o)*o},radius:a=>{let o=Er(1-a/t);return e/2*((s?.8*o**.52:.86*o**.8)+.06*o**.3+r*(.52*Math.exp(-a/2.2)+.12*Math.exp(-a/9)))}}}var HM={"Coast redwood":n=>1.12*Er(n/.16)**.7*(1-n)**.62+.07,"Giant sequoia":n=>1.1*Er(n/.2)**.6*(1-n**4)**.7+.05};function GM({kind:n,height:t,limbs:e,crown:i},r,{rnd:s},a){let o=t*e,l=r*(t/100)**.8,h=[];for(let u=Math.round(230*Math.sqrt(t/100)*(.55+.45*i));u>0;u--){let f=s()**.9,c=ce(o,t,f),d=2*Math.PI*s();h.push({z:c,right:Math.cos(d),near:Math.sin(d),length:Math.max(.5,l*HM[n](f)*(.4+.9*lu(c*.16,a))*ce(.55,1.25,s())),rise:ce(-.42,.1,s())+.8*f**3})}return h.sort((u,f)=>u.near-f.near)}function O1({c:n,x:t,y:e,scale:i},r,s,{rnd:a}){let{axis:o,radius:l}=V1(s),{z:h,length:u,right:f,near:c,rise:d}=r,p=.5+.5*c,m=f<0?-1:1,b=o(h)+.8*f*l(h),x=s.kind==="Giant sequoia",g=v=>[t+i*(b+f*u*v),e-i*(h+Math.sin(d)*u*v-.13*u*v*v+(x?.16:.09)*u*v**3)];n.lineCap="round",n.strokeStyle=Ic(x?[104,58,40]:[74,48,36],ce(.55,1,p)),n.lineWidth=Math.max(.5,i*(.03+(x?.028:.018)*u)),n.beginPath();for(let v=0;v<1.01;v+=.2)n.lineTo(...g(v));n.stroke();let y=VM[s.kind];for(let v=Math.round((10+13*u)*(.35+.65*s.crown)*ce(1,1.5,p)*Er(i/6,.5,2.2));v>0;v--){let M=x?ce(.4,1.04,a()**.7):ce(.12,1.04,a()**.8),[S,w]=g(M),_=.3+.2*u*(1-.6*M),A=a()**1.3*_*1.15,P=S+i*(.8*_*(2*a()-1)+.4*f*a()),E=w+i*(A-(x?.35*_:.1)),T=Er(.62-.58*A/_-.22*f+.5*(a()-.5))*ce(.45,1,p),R=i*ce(.28,.72,a()),C=x?ce(-2.2,2.2,a()):ce(.2,1.25,a())*m;n.strokeStyle=Ic(T>.55?y[0]:T>.3?y[1]:T>.14?y[2]:y[3],ce(.85,1.15,a())),n.lineWidth=Math.max(.55,i*ce(.07,.14,a())),n.beginPath(),n.moveTo(P,E),n.quadraticCurveTo(P+.6*Math.sin(C)*R,E+.1*R,P+Math.sin(C)*R,E+.8*Math.cos(C)*R),n.stroke()}}function*H1({c:n,x:t,y:e,scale:i},r,{rnd:s},a,{fine:o=1,alone:l=!1}={}){let{axis:h,radius:u}=V1(r),{height:f,girth:c,color:d,moss:p,bark:m,hollow:b}=r,x=(M,S)=>t+i*(h(M)+u(M)*S),g=M=>e-i*M,y=()=>{n.beginPath();for(let M of[-1,1])for(let S=0;S<=140;S++){let w=f*(M<0?S:140-S)/140;n.lineTo(x(w,M),g(w))}n.closePath()};n.save(),y(),l||n.clip();let v=U1(B1,BM,d);n.fillStyle=Ic(v,.66),n.fillRect(t-40*i,g(f),80*i,f*i+4);for(let M=Math.round(30*c*i*o);M>0;M--){let S=2*s()-1,w=f*s()**1.5,_=ce(1.5,9,s()),A=Er(.95-.78*(S+.35)**2-(S>.3?.18:0)),P=.7*Er(1.6*lu(w*.06,2*S+a)-.72),E=s()<.12+.25*m,T=!E&&s()<.8*p*Math.exp(-w/9);n.globalAlpha=E?.75:.8,n.strokeStyle=Ic(E?OM:T?zM:U1(v,B1,P),ce(.32,1.12,A)*ce(.85,1.15,s())),n.lineWidth=i*c*ce(.012,.034,s())/o+.2,n.beginPath();for(let R=0;R<=5;R++){let C=w+_*R/5;n.lineTo(x(C,S+.03*Math.sin(1.3*C+M)),g(C))}n.stroke(),M%80===0&&(yield)}if(n.globalAlpha=1,b){let M=i*ce(1.5,7,b),S=i*c*ce(.1,.21,b),w=t+.1*i*c;n.fillStyle="#0b0a09",n.beginPath(),n.moveTo(w-S,e+4),n.bezierCurveTo(w-.9*S,e-.5*M,w-.35*S,e-.8*M,w+.1*S,e-M),n.bezierCurveTo(w+.35*S,e-.6*M,w+.8*S,e-.4*M,w+S,e+4),n.fill()}l&&(n.globalCompositeOperation="destination-in",y(),n.fill()),n.restore()}function*hu(n,t,{seed:e=5,spread:i=8.4}={}){let r=Yo(e*7919),s=GM(t,i,r,e),a=s.findIndex(o=>o.near>-.05);for(let o of s.slice(0,a))O1(n,o,t,r),yield;yield*H1(n,t,r,e);for(let o of s.slice(a))O1(n,o,t,r),yield}var G1=(n,t,e)=>H1(n,{...t,height:1.45*e,moss:.3*t.moss},Yo(5*7919),5,{fine:3,alone:!0});function*W1({c:n,x:t,y:e,scale:i}){let{rnd:r}=Yo(4),s=6,a=4.2,o=c=>t+i*c,l=c=>e-i*c,h=(c,d)=>{n.fillStyle=d,n.beginPath();for(let[p,m]of c)n.lineTo(o(p),l(m));n.fill()},u=(c,d,p,m,b)=>{let x=()=>.75*(r()-.5),g=ce(.16,.36,r()),y=[c+x(),m+x()],v=[d+x(),m+x()],M=[c+x(),p],S=[d+x(),p];h([y,v,S,M],b?"#4a5550":"#69756d"),h([y,v,[v[0],v[1]-g],[y[0],y[1]-g]],b?"#6b7a56":"#8d9b70"),h([[ce(y[0],v[0],.72),y[1]-g],[v[0],v[1]-g],S,[ce(M[0],S[0],.72),p]],"#0d15124d")};for(let c of[-1,1])for(let d=s*1.02;d>0;){let p=Math.min(d,ce(1.3,2.9,r())),m=a*(.82+.34*(1.25-d/s)+.3*r());for(let b=.43*a;b<m;){let x=b+ce(1.1,2.4,r()),g=Math.min(m,x);u(c<0?-g:b,c<0?-b:g,Math.max(0,d-p-.5),d,c>0),b=x}d-=p,yield}let f=.98*s;h([[-.46*a,f],[.46*a,f],[.56*a,0],[-.56*a,0]],"#c9d6d6"),n.lineCap="round",n.lineWidth=Math.max(.35,.11*i);for(let c=0;c<170;c++){let d=.46*a*(2*r()-1),p=r(),m=s*(.98-p);n.strokeStyle=r()<.7?"#ffffff":"#93a9ab",n.beginPath(),n.moveTo(o(d*(1+.2*p)),l(m)),n.lineTo(o(d*(1.03+.2*p)),l(Math.max(0,m-ce(.5,1.8,r())))),n.stroke()}n.fillStyle="#ffffff8c";for(let c=0;c<40;c++)n.beginPath(),n.arc(o(.72*a*(r()+r()-1)),l(1.1*r()**2),i*ce(.12,.38,r()),0,7),n.fill()}function*uu({c:n,x:t,y:e,scale:i},r,s){let{rnd:a}=Yo(12);n.lineCap="round",n.lineWidth=Math.max(.6,.1*i);for(let o=Math.round(.9*r*s);o>0;o--){let l=t+r*a(),h=5+5*a(),u=ce(.5,1.5,a())*i*(.5+.7*lu(l*.03,8));for(let f=0;f<h;f++){let c=ce(-1.25,1.25,f/h+.1*a()),d=u*ce(.7,1.1,a()),p=a();n.strokeStyle=p<.3?"#26352a":p<.7?"#3f5a38":"#6c8550",n.beginPath(),n.moveTo(l,e+1),n.quadraticCurveTo(l+.5*Math.sin(c)*d,e-.9*d,l+1.1*Math.sin(c)*d,e-.75*Math.cos(c)*d),n.stroke()}o%10===0&&(yield)}}function*q1({width:n,height:t,density:e,subject:i}){let r=new OffscreenCanvas(Math.round(n*e),Math.round(t*e)),s=r.getContext("2d",{willReadFrequently:!0});if(!s)throw Error("No canvas");s.scale(e,e);for(let a of WM(s,n,t,i))yield s.getImageData(0,0,1,1);return s.getImageData(0,0,1,1),r}function*WM(n,t,e,i){if(i.of==="foot"){let{look:s,ferns:a}=i,o=.93*e,l=Math.min(.47*t/z1(s),.1*e);yield*G1({c:n,x:.5*t,y:o,scale:l},s,o/l),fu(n,t,o,[[0,"#c3cbc6e0"],[.7,"#a9b5af30"],[1,"#a9b5af00"]]),n.globalCompositeOperation="source-over",n.fillStyle="#26352a",n.fillRect(0,o-2,t,e);for(let h of[.02,.35,.68,1])yield*uu({c:n,x:-9*h,y:o+h*(e-o),scale:(.35+.3*h)*l},t+18,.16*a);return}let r={c:n,x:0,y:e,scale:i.scale};i.of==="falls"?yield*W1({...r,x:t/2}):i.of==="ferns"?yield*uu(r,t,i.amount):i.of==="tree"?(yield*hu({...r,x:i.at},i.look,{spread:Math.min(8.4,Math.max(4,i.room/1.9))}),fu(n,t,.42*e,[[0,"#e4e9e6c0"],[1,"#d3dad600"]])):(yield*hu({...r,x:i.at},i.look,{seed:i.seed}),n.globalAlpha=i.fog,fu(n,t,e,[[0,"#cdd5d1"]]))}function fu(n,t,e,i){let r=n.createLinearGradient(0,0,0,e);for(let s of i)r.addColorStop(...s);n.globalCompositeOperation="source-atop",n.fillStyle=r,n.fillRect(0,0,t,e)}var X1;self.onmessage=({data:n})=>{if("leave"in n)return self.close();if("scans"in n)return hd(n.scans);if("deer"in n){let h=gf(n.deer);self.postMessage({key:n.key,skin:h},{transfer:[h.vertices,h.indices.buffer,...h.hairs?[h.hairs]:[]]});return}if("drawing"in n){let h=q1(n.drawing),u=h.next();for(;!u.done;)u=h.next();let f=u.value.transferToImageBitmap();self.postMessage(f,{transfer:[f]});return}let{vertices:t,solidCount:e,withoutHemp:i,hemp:r,architecture:s,terrain:a,field:o}=F1(n.settings,n.miniature,X1,n.compact);X1=n.compact?void 0:new Float32Array(t.buffer);let l=n.compact?t:t.slice();self.postMessage({id:n.id,vertices:l,solidCount:e,withoutHemp:i,hemp:r,architecture:s,heights:a.heights,face:a.face,solid:a.solid,built:a.built,plants:a.plants,branches:a.branches,field:o},{transfer:[l.buffer,s.bounds.buffer,a.heights.buffer,o.values.buffer,...[a.face,a.solid,a.built].flatMap(h=>h?[h.buffer]:[])]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
