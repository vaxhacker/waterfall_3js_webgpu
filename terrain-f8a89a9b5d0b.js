"use strict";(()=>{var yg=Object.create;var id=Object.defineProperty;var xg=Object.getOwnPropertyDescriptor;var Mg=Object.getOwnPropertyNames;var Sg=Object.getPrototypeOf,vg=Object.prototype.hasOwnProperty;var _g=(n,t)=>()=>{try{return t||n((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var wg=(n,t,e,i)=>{if(t&&typeof t=="object"||typeof t=="function")for(let r of Mg(t))!vg.call(n,r)&&r!==e&&id(n,r,{get:()=>t[r],enumerable:!(i=xg(t,r))||i.enumerable});return n};var Ag=(n,t,e)=>(e=n!=null?yg(Sg(n)):{},wg(t||!n||!n.__esModule?id(e,"default",{value:n,enumerable:!0}):e,n));var c1=_g(()=>{"use strict"});var Sd=1;var vd=3;var rh=0,oh=1,sh=2,ah=3,ch=4,lh=5,hh=6,uh=7,_d=0,wd=1,Ad=2;var _h=1,wh=2,Ah=3,Th=4,Ph=5,Eh=6,Ch=7;var Rh=300;var Td=302;var fh=1e3,Pa=1001,dh=1002;var Pd=1006;var Ed=1008;var Cd=1009;var Rd=1015;var Ld=1023;var Ca=2300,Jc=2301,jc=2302,ph=2303,mh=2400,gh=2401,bh=2402;var Lh="",Ai="srgb",yh="srgb-linear",xh="linear",Yc="srgb";var kd=35044;var Ea=2e3,Kc=2001;function Tg(n){for(let t=n.length-1;t>=0;--t)if(n[t]>=65535)return!0;return!1}function Pg(n){return ArrayBuffer.isView(n)&&!(n instanceof DataView)}function Mh(n){return document.createElementNS("http://www.w3.org/1999/xhtml",n)}var rd={},$c=null;function Id(n){let t=n[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=n[1];e&&e.isStackTrace?n[0]+=" "+e.getLocation():n[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return n}function hn(...n){n=Id(n);let t="THREE."+n.shift();if($c)$c("warn",t,...n);else{let e=n[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...n)}}function qe(...n){n=Id(n);let t="THREE."+n.shift();if($c)$c("error",t,...n);else{let e=n[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...n)}}function Zc(...n){let t=n.join(" ");t in rd||(rd[t]=!0,hn(...n))}var Eg={[rh]:rh,[sh]:hh,[ch]:ch,[ah]:lh,[oh]:oh,[hh]:sh,[uh]:uh,[lh]:ah},Co=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[t]===void 0&&(i[t]=[]),i[t].indexOf(e)===-1&&i[t].push(e)}hasEventListener(t,e){let i=this._listeners;return i===void 0?!1:i[t]!==void 0&&i[t].indexOf(e)!==-1}removeEventListener(t,e){let i=this._listeners;if(i===void 0)return;let r=i[t];if(r!==void 0){let o=r.indexOf(e);o!==-1&&r.splice(o,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let i=e[t.type];if(i!==void 0){t.target=this;let r=i.slice(0);for(let o=0,s=r.length;o<s;o++)r[o].call(this,t);t.target=null}}},Ln=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var FS=Math.PI/180,Cg=180/Math.PI;function y0(){let n=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(Ln[n&255]+Ln[n>>8&255]+Ln[n>>16&255]+Ln[n>>24&255]+"-"+Ln[t&255]+Ln[t>>8&255]+"-"+Ln[t>>16&15|64]+Ln[t>>24&255]+"-"+Ln[e&63|128]+Ln[e>>8&255]+"-"+Ln[e>>16&255]+Ln[e>>24&255]+Ln[i&255]+Ln[i>>8&255]+Ln[i>>16&255]+Ln[i>>24&255]).toLowerCase()}function de(n,t,e){return Math.max(t,Math.min(e,n))}function Rg(n,t){return(n%t+t)%t}function Ul(n,t,e){return(1-e)*n+e*t}function kh(n){switch(n.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function Lg(n,t){if(t.constructor===Float32Array)return n;let e=kh(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(n/e,-1)}function kg(n,t){if(t.constructor===Float32Array)return n;let e=kh(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(n*e)}var un=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,i=this.y,r=t.elements;return this.x=r[0]*e+r[3]*i+r[6],this.y=r[1]*e+r[4]*i+r[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(de(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y;return e*e+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let i=Math.cos(e),r=Math.sin(e),o=this.x-t.x,s=this.y-t.y;return this.x=o*i-s*r+t.x,this.y=o*r+s*i+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},br=class{constructor(t=0,e=0,i=0,r=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=i,this._w=r}static slerpFlat(t,e,i,r,o,s,a){let c=i[r+0],u=i[r+1],f=i[r+2],h=i[r+3],l=o[s+0],d=o[s+1],p=o[s+2],m=o[s+3];if(h!==m||c!==l||u!==d||f!==p){let b=c*l+u*d+f*p+h*m;b<0&&(l=-l,d=-d,p=-p,m=-m,b=-b);let y=1-a;if(b<.9995){let g=Math.acos(b),x=Math.sin(g);y=Math.sin(y*g)/x,a=Math.sin(a*g)/x,c=c*y+l*a,u=u*y+d*a,f=f*y+p*a,h=h*y+m*a}else{c=c*y+l*a,u=u*y+d*a,f=f*y+p*a,h=h*y+m*a;let g=1/Math.sqrt(c*c+u*u+f*f+h*h);c*=g,u*=g,f*=g,h*=g}}t[e]=c,t[e+1]=u,t[e+2]=f,t[e+3]=h}static multiplyQuaternionsFlat(t,e,i,r,o,s){let a=i[r],c=i[r+1],u=i[r+2],f=i[r+3],h=o[s],l=o[s+1],d=o[s+2],p=o[s+3];return t[e]=a*p+f*h+c*d-u*l,t[e+1]=c*p+f*l+u*h-a*d,t[e+2]=u*p+f*d+a*l-c*h,t[e+3]=f*p-a*h-c*l-u*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,i,r){return this._x=t,this._y=e,this._z=i,this._w=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let i=t._x,r=t._y,o=t._z,s=t._order,a=Math.cos,c=Math.sin,u=a(i/2),f=a(r/2),h=a(o/2),l=c(i/2),d=c(r/2),p=c(o/2);switch(s){case"XYZ":this._x=l*f*h+u*d*p,this._y=u*d*h-l*f*p,this._z=u*f*p+l*d*h,this._w=u*f*h-l*d*p;break;case"YXZ":this._x=l*f*h+u*d*p,this._y=u*d*h-l*f*p,this._z=u*f*p-l*d*h,this._w=u*f*h+l*d*p;break;case"ZXY":this._x=l*f*h-u*d*p,this._y=u*d*h+l*f*p,this._z=u*f*p+l*d*h,this._w=u*f*h-l*d*p;break;case"ZYX":this._x=l*f*h-u*d*p,this._y=u*d*h+l*f*p,this._z=u*f*p-l*d*h,this._w=u*f*h+l*d*p;break;case"YZX":this._x=l*f*h+u*d*p,this._y=u*d*h+l*f*p,this._z=u*f*p-l*d*h,this._w=u*f*h-l*d*p;break;case"XZY":this._x=l*f*h-u*d*p,this._y=u*d*h-l*f*p,this._z=u*f*p+l*d*h,this._w=u*f*h+l*d*p;break;default:hn("Quaternion: .setFromEuler() encountered an unknown order: "+s)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let i=e/2,r=Math.sin(i);return this._x=t.x*r,this._y=t.y*r,this._z=t.z*r,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,i=e[0],r=e[4],o=e[8],s=e[1],a=e[5],c=e[9],u=e[2],f=e[6],h=e[10],l=i+a+h;if(l>0){let d=.5/Math.sqrt(l+1);this._w=.25/d,this._x=(f-c)*d,this._y=(o-u)*d,this._z=(s-r)*d}else if(i>a&&i>h){let d=2*Math.sqrt(1+i-a-h);this._w=(f-c)/d,this._x=.25*d,this._y=(r+s)/d,this._z=(o+u)/d}else if(a>h){let d=2*Math.sqrt(1+a-i-h);this._w=(o-u)/d,this._x=(r+s)/d,this._y=.25*d,this._z=(c+f)/d}else{let d=2*Math.sqrt(1+h-i-a);this._w=(s-r)/d,this._x=(o+u)/d,this._y=(c+f)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let i=t.dot(e)+1;return i<1e-8?(i=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=i):(this._x=0,this._y=-t.z,this._z=t.y,this._w=i)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=i),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(de(this.dot(t),-1,1)))}rotateTowards(t,e){let i=this.angleTo(t);if(i===0)return this;let r=Math.min(1,e/i);return this.slerp(t,r),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let i=t._x,r=t._y,o=t._z,s=t._w,a=e._x,c=e._y,u=e._z,f=e._w;return this._x=i*f+s*a+r*u-o*c,this._y=r*f+s*c+o*a-i*u,this._z=o*f+s*u+i*c-r*a,this._w=s*f-i*a-r*c-o*u,this._onChangeCallback(),this}slerp(t,e){let i=t._x,r=t._y,o=t._z,s=t._w,a=this.dot(t);a<0&&(i=-i,r=-r,o=-o,s=-s,a=-a);let c=1-e;if(a<.9995){let u=Math.acos(a),f=Math.sin(u);c=Math.sin(c*u)/f,e=Math.sin(e*u)/f,this._x=this._x*c+i*e,this._y=this._y*c+r*e,this._z=this._z*c+o*e,this._w=this._w*c+s*e,this._onChangeCallback()}else this._x=this._x*c+i*e,this._y=this._y*c+r*e,this._z=this._z*c+o*e,this._w=this._w*c+s*e,this.normalize();return this}slerpQuaternions(t,e,i){return this.copy(t).slerp(e,i)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),i=Math.random(),r=Math.sqrt(1-i),o=Math.sqrt(i);return this.set(r*Math.sin(t),r*Math.cos(t),o*Math.sin(e),o*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},K=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,i=0){this.x=t,this.y=e,this.z=i}set(t,e,i){return i===void 0&&(i=this.z),this.x=t,this.y=e,this.z=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(od.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(od.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[3]*i+o[6]*r,this.y=o[1]*e+o[4]*i+o[7]*r,this.z=o[2]*e+o[5]*i+o[8]*r,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=t.elements,s=1/(o[3]*e+o[7]*i+o[11]*r+o[15]);return this.x=(o[0]*e+o[4]*i+o[8]*r+o[12])*s,this.y=(o[1]*e+o[5]*i+o[9]*r+o[13])*s,this.z=(o[2]*e+o[6]*i+o[10]*r+o[14])*s,this}applyQuaternion(t){let e=this.x,i=this.y,r=this.z,o=t.x,s=t.y,a=t.z,c=t.w,u=2*(s*r-a*i),f=2*(a*e-o*r),h=2*(o*i-s*e);return this.x=e+c*u+s*h-a*f,this.y=i+c*f+a*u-o*h,this.z=r+c*h+o*f-s*u,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,i=this.y,r=this.z,o=t.elements;return this.x=o[0]*e+o[4]*i+o[8]*r,this.y=o[1]*e+o[5]*i+o[9]*r,this.z=o[2]*e+o[6]*i+o[10]*r,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this.z=de(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this.z=de(this.z,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let i=t.x,r=t.y,o=t.z,s=e.x,a=e.y,c=e.z;return this.x=r*c-o*a,this.y=o*s-i*c,this.z=i*a-r*s,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let i=t.dot(this)/e;return this.copy(t).multiplyScalar(i)}projectOnPlane(t){return Ol.copy(this).projectOnVector(t),this.sub(Ol)}reflect(t){return this.sub(Ol.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let i=this.dot(t)/e;return Math.acos(de(i,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,i=this.y-t.y,r=this.z-t.z;return e*e+i*i+r*r}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,i){let r=Math.sin(e)*t;return this.x=r*Math.sin(i),this.y=Math.cos(e)*t,this.z=r*Math.cos(i),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,i){return this.x=t*Math.sin(e),this.y=i,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),i=this.setFromMatrixColumn(t,1).length(),r=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=i,this.z=r,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,i=Math.sqrt(1-e*e);return this.x=i*Math.cos(t),this.y=e,this.z=i*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ol=new K,od=new br,re=class{static{this.prototype.isMatrix3=!0}constructor(t,e,i,r,o,s,a,c,u){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,s,a,c,u)}set(t,e,i,r,o,s,a,c,u){let f=this.elements;return f[0]=t,f[1]=r,f[2]=a,f[3]=e,f[4]=o,f[5]=c,f[6]=i,f[7]=s,f[8]=u,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],this}extractBasis(t,e,i){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,s=i[0],a=i[3],c=i[6],u=i[1],f=i[4],h=i[7],l=i[2],d=i[5],p=i[8],m=r[0],b=r[3],y=r[6],g=r[1],x=r[4],S=r[7],v=r[2],M=r[5],_=r[8];return o[0]=s*m+a*g+c*v,o[3]=s*b+a*x+c*M,o[6]=s*y+a*S+c*_,o[1]=u*m+f*g+h*v,o[4]=u*b+f*x+h*M,o[7]=u*y+f*S+h*_,o[2]=l*m+d*g+p*v,o[5]=l*b+d*x+p*M,o[8]=l*y+d*S+p*_,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],s=t[4],a=t[5],c=t[6],u=t[7],f=t[8];return e*s*f-e*a*u-i*o*f+i*a*c+r*o*u-r*s*c}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],s=t[4],a=t[5],c=t[6],u=t[7],f=t[8],h=f*s-a*u,l=a*c-f*o,d=u*o-s*c,p=e*h+i*l+r*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=h*m,t[1]=(r*u-f*i)*m,t[2]=(a*i-r*s)*m,t[3]=l*m,t[4]=(f*e-r*c)*m,t[5]=(r*o-a*e)*m,t[6]=d*m,t[7]=(i*c-u*e)*m,t[8]=(s*e-i*o)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,i,r,o,s,a){let c=Math.cos(o),u=Math.sin(o);return this.set(i*c,i*u,-i*(c*s+u*a)+s+t,-r*u,r*c,-r*(-u*s+c*a)+a+e,0,0,1),this}scale(t,e){return Zc("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(zl.makeScale(t,e)),this}rotate(t){return Zc("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(zl.makeRotation(-t)),this}translate(t,e){return Zc("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(zl.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,i,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<9;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<9;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t}clone(){return new this.constructor().fromArray(this.elements)}},zl=new re,sd=new re().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),ad=new re().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Ig(){let n={enabled:!0,workingColorSpace:yh,spaces:{},convert:function(r,o,s){return this.enabled===!1||o===s||!o||!s||(this.spaces[o].transfer===Yc&&(r.r=mr(r.r),r.g=mr(r.g),r.b=mr(r.b)),this.spaces[o].primaries!==this.spaces[s].primaries&&(r.applyMatrix3(this.spaces[o].toXYZ),r.applyMatrix3(this.spaces[s].fromXYZ)),this.spaces[s].transfer===Yc&&(r.r=_s(r.r),r.g=_s(r.g),r.b=_s(r.b))),r},workingToColorSpace:function(r,o){return this.convert(r,this.workingColorSpace,o)},colorSpaceToWorking:function(r,o){return this.convert(r,o,this.workingColorSpace)},getPrimaries:function(r){return this.spaces[r].primaries},getTransfer:function(r){return r===Lh?xh:this.spaces[r].transfer},getToneMappingMode:function(r){return this.spaces[r].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(r,o=this.workingColorSpace){return r.fromArray(this.spaces[o].luminanceCoefficients)},define:function(r){Object.assign(this.spaces,r)},_getMatrix:function(r,o,s){return r.copy(this.spaces[s].fromXYZ).multiply(this.spaces[o].toXYZ)},_getDrawingBufferColorSpace:function(r){return this.spaces[r].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(r=this.workingColorSpace){return this.spaces[r].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],i=[.3127,.329];return n.define({[yh]:{primaries:t,whitePoint:i,transfer:xh,toXYZ:sd,fromXYZ:ad,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:Ai},outputColorSpaceConfig:{drawingBufferColorSpace:Ai}},[Ai]:{primaries:t,whitePoint:i,transfer:Yc,toXYZ:sd,fromXYZ:ad,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:Ai}}}),n}var wi=Ig();function mr(n){return n<.04045?n*.0773993808:Math.pow(n*.9478672986+.0521327014,2.4)}function _s(n){return n<.0031308?n*12.92:1.055*Math.pow(n,.41666)-.055}var fs,Qc=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let i;if(t instanceof HTMLCanvasElement)i=t;else{fs===void 0&&(fs=Mh("canvas")),fs.width=t.width,fs.height=t.height;let r=fs.getContext("2d");t instanceof ImageData?r.putImageData(t,0,0):r.drawImage(t,0,0,t.width,t.height),i=fs}return i.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=Mh("canvas");e.width=t.width,e.height=t.height;let i=e.getContext("2d");i.drawImage(t,0,0,t.width,t.height);let r=i.getImageData(0,0,t.width,t.height),o=r.data;for(let s=0;s<o.length;s++)o[s]=mr(o[s]/255)*255;return i.putImageData(r,0,0),e}else if(t.data){let e=t.data.slice(0);for(let i=0;i<e.length;i++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[i]=Math.floor(mr(e[i]/255)*255):e[i]=mr(e[i]);return{data:e,width:t.width,height:t.height}}else return hn("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},Dg=0,t0=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:Dg++}),this.uuid=y0(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let i={uuid:this.uuid,url:""},r=this.data;if(r!==null){let o;if(Array.isArray(r)){o=[];for(let s=0,a=r.length;s<a;s++)r[s].isDataTexture?o.push(Vl(r[s].image)):o.push(Vl(r[s]))}else o=Vl(r);i.url=o}return e||(t.images[this.uuid]=i),i}};function Vl(n){return typeof HTMLImageElement<"u"&&n instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&n instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&n instanceof ImageBitmap?Qc.getDataURL(n):n.data?{data:Array.from(n.data),width:n.width,height:n.height,type:n.data.constructor.name}:(hn("Texture: Unable to serialize Texture."),{})}var Fg=0,Gl=new K,ws=class n extends Co{constructor(t=n.DEFAULT_IMAGE,e=n.DEFAULT_MAPPING,i=Pa,r=Pa,o=Pd,s=Ed,a=Ld,c=Cd,u=n.DEFAULT_ANISOTROPY,f=Lh){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Fg++}),this.uuid=y0(),this.name="",this.source=new t0(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=i,this.wrapT=r,this.magFilter=o,this.minFilter=s,this.anisotropy=u,this.format=a,this.internalFormat=null,this.type=c,this.offset=new un(0,0),this.repeat=new un(1,1),this.center=new un(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new re,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=f,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Gl).x}get height(){return this.source.getSize(Gl).y}get depth(){return this.source.getSize(Gl).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let i=t[e];if(i===void 0){hn(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let r=this[e];if(r===void 0){hn(`Texture.setValues(): property '${e}' does not exist.`);continue}r&&i&&r.isVector2&&i.isVector2||r&&i&&r.isVector3&&i.isVector3||r&&i&&r.isMatrix3&&i.isMatrix3?r.copy(i):this[e]=i}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),e||(t.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==Rh)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case fh:t.x=t.x-Math.floor(t.x);break;case Pa:t.x=t.x<0?0:1;break;case dh:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case fh:t.y=t.y-Math.floor(t.y);break;case Pa:t.y=t.y<0?0:1;break;case dh:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};ws.DEFAULT_IMAGE=null;ws.DEFAULT_MAPPING=Rh;ws.DEFAULT_ANISOTROPY=1;var As=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,i=0,r=1){this.x=t,this.y=e,this.z=i,this.w=r}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,i,r){return this.x=t,this.y=e,this.z=i,this.w=r,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,i=this.y,r=this.z,o=this.w,s=t.elements;return this.x=s[0]*e+s[4]*i+s[8]*r+s[12]*o,this.y=s[1]*e+s[5]*i+s[9]*r+s[13]*o,this.z=s[2]*e+s[6]*i+s[10]*r+s[14]*o,this.w=s[3]*e+s[7]*i+s[11]*r+s[15]*o,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,i,r,o,c=t.elements,u=c[0],f=c[4],h=c[8],l=c[1],d=c[5],p=c[9],m=c[2],b=c[6],y=c[10];if(Math.abs(f-l)<.01&&Math.abs(h-m)<.01&&Math.abs(p-b)<.01){if(Math.abs(f+l)<.1&&Math.abs(h+m)<.1&&Math.abs(p+b)<.1&&Math.abs(u+d+y-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let x=(u+1)/2,S=(d+1)/2,v=(y+1)/2,M=(f+l)/4,_=(h+m)/4,w=(p+b)/4;return x>S&&x>v?x<.01?(i=0,r=.707106781,o=.707106781):(i=Math.sqrt(x),r=M/i,o=_/i):S>v?S<.01?(i=.707106781,r=0,o=.707106781):(r=Math.sqrt(S),i=M/r,o=w/r):v<.01?(i=.707106781,r=.707106781,o=0):(o=Math.sqrt(v),i=_/o,r=w/o),this.set(i,r,o,e),this}let g=Math.sqrt((b-p)*(b-p)+(h-m)*(h-m)+(l-f)*(l-f));return Math.abs(g)<.001&&(g=1),this.x=(b-p)/g,this.y=(h-m)/g,this.z=(l-f)/g,this.w=Math.acos((u+d+y-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=de(this.x,t.x,e.x),this.y=de(this.y,t.y,e.y),this.z=de(this.z,t.z,e.z),this.w=de(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=de(this.x,t,e),this.y=de(this.y,t,e),this.z=de(this.z,t,e),this.w=de(this.w,t,e),this}clampLength(t,e){let i=this.length();return this.divideScalar(i||1).multiplyScalar(de(i,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,i){return this.x=t.x+(e.x-t.x)*i,this.y=t.y+(e.y-t.y)*i,this.z=t.z+(e.z-t.z)*i,this.w=t.w+(e.w-t.w)*i,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Zn=class n{static{this.prototype.isMatrix4=!0}constructor(t,e,i,r,o,s,a,c,u,f,h,l,d,p,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,i,r,o,s,a,c,u,f,h,l,d,p,m,b)}set(t,e,i,r,o,s,a,c,u,f,h,l,d,p,m,b){let y=this.elements;return y[0]=t,y[4]=e,y[8]=i,y[12]=r,y[1]=o,y[5]=s,y[9]=a,y[13]=c,y[2]=u,y[6]=f,y[10]=h,y[14]=l,y[3]=d,y[7]=p,y[11]=m,y[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new n().fromArray(this.elements)}copy(t){let e=this.elements,i=t.elements;return e[0]=i[0],e[1]=i[1],e[2]=i[2],e[3]=i[3],e[4]=i[4],e[5]=i[5],e[6]=i[6],e[7]=i[7],e[8]=i[8],e[9]=i[9],e[10]=i[10],e[11]=i[11],e[12]=i[12],e[13]=i[13],e[14]=i[14],e[15]=i[15],this}copyPosition(t){let e=this.elements,i=t.elements;return e[12]=i[12],e[13]=i[13],e[14]=i[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,i){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),i.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(t,e,i){return this.set(t.x,e.x,i.x,0,t.y,e.y,i.y,0,t.z,e.z,i.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,i=t.elements,r=1/ds.setFromMatrixColumn(t,0).length(),o=1/ds.setFromMatrixColumn(t,1).length(),s=1/ds.setFromMatrixColumn(t,2).length();return e[0]=i[0]*r,e[1]=i[1]*r,e[2]=i[2]*r,e[3]=0,e[4]=i[4]*o,e[5]=i[5]*o,e[6]=i[6]*o,e[7]=0,e[8]=i[8]*s,e[9]=i[9]*s,e[10]=i[10]*s,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,i=t.x,r=t.y,o=t.z,s=Math.cos(i),a=Math.sin(i),c=Math.cos(r),u=Math.sin(r),f=Math.cos(o),h=Math.sin(o);if(t.order==="XYZ"){let l=s*f,d=s*h,p=a*f,m=a*h;e[0]=c*f,e[4]=-c*h,e[8]=u,e[1]=d+p*u,e[5]=l-m*u,e[9]=-a*c,e[2]=m-l*u,e[6]=p+d*u,e[10]=s*c}else if(t.order==="YXZ"){let l=c*f,d=c*h,p=u*f,m=u*h;e[0]=l+m*a,e[4]=p*a-d,e[8]=s*u,e[1]=s*h,e[5]=s*f,e[9]=-a,e[2]=d*a-p,e[6]=m+l*a,e[10]=s*c}else if(t.order==="ZXY"){let l=c*f,d=c*h,p=u*f,m=u*h;e[0]=l-m*a,e[4]=-s*h,e[8]=p+d*a,e[1]=d+p*a,e[5]=s*f,e[9]=m-l*a,e[2]=-s*u,e[6]=a,e[10]=s*c}else if(t.order==="ZYX"){let l=s*f,d=s*h,p=a*f,m=a*h;e[0]=c*f,e[4]=p*u-d,e[8]=l*u+m,e[1]=c*h,e[5]=m*u+l,e[9]=d*u-p,e[2]=-u,e[6]=a*c,e[10]=s*c}else if(t.order==="YZX"){let l=s*c,d=s*u,p=a*c,m=a*u;e[0]=c*f,e[4]=m-l*h,e[8]=p*h+d,e[1]=h,e[5]=s*f,e[9]=-a*f,e[2]=-u*f,e[6]=d*h+p,e[10]=l-m*h}else if(t.order==="XZY"){let l=s*c,d=s*u,p=a*c,m=a*u;e[0]=c*f,e[4]=-h,e[8]=u*f,e[1]=l*h+m,e[5]=s*f,e[9]=d*h-p,e[2]=p*h-d,e[6]=a*f,e[10]=m*h+l}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Ng,t,Bg)}lookAt(t,e,i){let r=this.elements;return di.subVectors(t,e),di.lengthSq()===0&&(di.z=1),di.normalize(),Xr.crossVectors(i,di),Xr.lengthSq()===0&&(Math.abs(i.z)===1?di.x+=1e-4:di.z+=1e-4,di.normalize(),Xr.crossVectors(i,di)),Xr.normalize(),Oc.crossVectors(di,Xr),r[0]=Xr.x,r[4]=Oc.x,r[8]=di.x,r[1]=Xr.y,r[5]=Oc.y,r[9]=di.y,r[2]=Xr.z,r[6]=Oc.z,r[10]=di.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let i=t.elements,r=e.elements,o=this.elements,s=i[0],a=i[4],c=i[8],u=i[12],f=i[1],h=i[5],l=i[9],d=i[13],p=i[2],m=i[6],b=i[10],y=i[14],g=i[3],x=i[7],S=i[11],v=i[15],M=r[0],_=r[4],w=r[8],A=r[12],P=r[1],E=r[5],T=r[9],C=r[13],R=r[2],L=r[6],k=r[10],I=r[14],D=r[3],N=r[7],B=r[11],F=r[15];return o[0]=s*M+a*P+c*R+u*D,o[4]=s*_+a*E+c*L+u*N,o[8]=s*w+a*T+c*k+u*B,o[12]=s*A+a*C+c*I+u*F,o[1]=f*M+h*P+l*R+d*D,o[5]=f*_+h*E+l*L+d*N,o[9]=f*w+h*T+l*k+d*B,o[13]=f*A+h*C+l*I+d*F,o[2]=p*M+m*P+b*R+y*D,o[6]=p*_+m*E+b*L+y*N,o[10]=p*w+m*T+b*k+y*B,o[14]=p*A+m*C+b*I+y*F,o[3]=g*M+x*P+S*R+v*D,o[7]=g*_+x*E+S*L+v*N,o[11]=g*w+x*T+S*k+v*B,o[15]=g*A+x*C+S*I+v*F,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[12],s=t[1],a=t[5],c=t[9],u=t[13],f=t[2],h=t[6],l=t[10],d=t[14],p=t[3],m=t[7],b=t[11],y=t[15],g=c*d-u*l,x=a*d-u*h,S=a*l-c*h,v=s*d-u*f,M=s*l-c*f,_=s*h-a*f;return e*(m*g-b*x+y*S)-i*(p*g-b*v+y*M)+r*(p*x-m*v+y*_)-o*(p*S-m*M+b*_)}determinantAffine(){let t=this.elements,e=t[0],i=t[4],r=t[8],o=t[1],s=t[5],a=t[9],c=t[2],u=t[6],f=t[10];return e*(s*f-a*u)-i*(o*f-a*c)+r*(o*u-s*c)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,i){let r=this.elements;return t.isVector3?(r[12]=t.x,r[13]=t.y,r[14]=t.z):(r[12]=t,r[13]=e,r[14]=i),this}invert(){let t=this.elements,e=t[0],i=t[1],r=t[2],o=t[3],s=t[4],a=t[5],c=t[6],u=t[7],f=t[8],h=t[9],l=t[10],d=t[11],p=t[12],m=t[13],b=t[14],y=t[15],g=e*a-i*s,x=e*c-r*s,S=e*u-o*s,v=i*c-r*a,M=i*u-o*a,_=r*u-o*c,w=f*m-h*p,A=f*b-l*p,P=f*y-d*p,E=h*b-l*m,T=h*y-d*m,C=l*y-d*b,R=g*C-x*T+S*E+v*P-M*A+_*w;if(R===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let L=1/R;return t[0]=(a*C-c*T+u*E)*L,t[1]=(r*T-i*C-o*E)*L,t[2]=(m*_-b*M+y*v)*L,t[3]=(l*M-h*_-d*v)*L,t[4]=(c*P-s*C-u*A)*L,t[5]=(e*C-r*P+o*A)*L,t[6]=(b*S-p*_-y*x)*L,t[7]=(f*_-l*S+d*x)*L,t[8]=(s*T-a*P+u*w)*L,t[9]=(i*P-e*T-o*w)*L,t[10]=(p*M-m*S+y*g)*L,t[11]=(h*S-f*M-d*g)*L,t[12]=(a*A-s*E-c*w)*L,t[13]=(e*E-i*A+r*w)*L,t[14]=(m*x-p*v-b*g)*L,t[15]=(f*v-h*x+l*g)*L,this}scale(t){let e=this.elements,i=t.x,r=t.y,o=t.z;return e[0]*=i,e[4]*=r,e[8]*=o,e[1]*=i,e[5]*=r,e[9]*=o,e[2]*=i,e[6]*=r,e[10]*=o,e[3]*=i,e[7]*=r,e[11]*=o,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],i=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],r=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,i,r))}makeTranslation(t,e,i){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,i,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),i=Math.sin(t);return this.set(1,0,0,0,0,e,-i,0,0,i,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,0,i,0,0,1,0,0,-i,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),i=Math.sin(t);return this.set(e,-i,0,0,i,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let i=Math.cos(e),r=Math.sin(e),o=1-i,s=t.x,a=t.y,c=t.z,u=o*s,f=o*a;return this.set(u*s+i,u*a-r*c,u*c+r*a,0,u*a+r*c,f*a+i,f*c-r*s,0,u*c-r*a,f*c+r*s,o*c*c+i,0,0,0,0,1),this}makeScale(t,e,i){return this.set(t,0,0,0,0,e,0,0,0,0,i,0,0,0,0,1),this}makeShear(t,e,i,r,o,s){return this.set(1,i,o,0,t,1,s,0,e,r,1,0,0,0,0,1),this}compose(t,e,i){let r=this.elements,o=e._x,s=e._y,a=e._z,c=e._w,u=o+o,f=s+s,h=a+a,l=o*u,d=o*f,p=o*h,m=s*f,b=s*h,y=a*h,g=c*u,x=c*f,S=c*h,v=i.x,M=i.y,_=i.z;return r[0]=(1-(m+y))*v,r[1]=(d+S)*v,r[2]=(p-x)*v,r[3]=0,r[4]=(d-S)*M,r[5]=(1-(l+y))*M,r[6]=(b+g)*M,r[7]=0,r[8]=(p+x)*_,r[9]=(b-g)*_,r[10]=(1-(l+m))*_,r[11]=0,r[12]=t.x,r[13]=t.y,r[14]=t.z,r[15]=1,this}decompose(t,e,i){let r=this.elements;t.x=r[12],t.y=r[13],t.z=r[14];let o=this.determinantAffine();if(o===0)return i.set(1,1,1),e.identity(),this;let s=ds.set(r[0],r[1],r[2]).length(),a=ds.set(r[4],r[5],r[6]).length(),c=ds.set(r[8],r[9],r[10]).length();o<0&&(s=-s),Ui.copy(this);let u=1/s,f=1/a,h=1/c;return Ui.elements[0]*=u,Ui.elements[1]*=u,Ui.elements[2]*=u,Ui.elements[4]*=f,Ui.elements[5]*=f,Ui.elements[6]*=f,Ui.elements[8]*=h,Ui.elements[9]*=h,Ui.elements[10]*=h,e.setFromRotationMatrix(Ui),i.x=s,i.y=a,i.z=c,this}makePerspective(t,e,i,r,o,s,a=Ea,c=!1){let u=this.elements,f=2*o/(e-t),h=2*o/(i-r),l=(e+t)/(e-t),d=(i+r)/(i-r),p,m;if(c)p=o/(s-o),m=s*o/(s-o);else if(a===Ea)p=-(s+o)/(s-o),m=-2*s*o/(s-o);else if(a===Kc)p=-s/(s-o),m=-s*o/(s-o);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return u[0]=f,u[4]=0,u[8]=l,u[12]=0,u[1]=0,u[5]=h,u[9]=d,u[13]=0,u[2]=0,u[6]=0,u[10]=p,u[14]=m,u[3]=0,u[7]=0,u[11]=-1,u[15]=0,this}makeOrthographic(t,e,i,r,o,s,a=Ea,c=!1){let u=this.elements,f=2/(e-t),h=2/(i-r),l=-(e+t)/(e-t),d=-(i+r)/(i-r),p,m;if(c)p=1/(s-o),m=s/(s-o);else if(a===Ea)p=-2/(s-o),m=-(s+o)/(s-o);else if(a===Kc)p=-1/(s-o),m=-o/(s-o);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return u[0]=f,u[4]=0,u[8]=0,u[12]=l,u[1]=0,u[5]=h,u[9]=0,u[13]=d,u[2]=0,u[6]=0,u[10]=p,u[14]=m,u[3]=0,u[7]=0,u[11]=0,u[15]=1,this}equals(t){let e=this.elements,i=t.elements;for(let r=0;r<16;r++)if(e[r]!==i[r])return!1;return!0}fromArray(t,e=0){for(let i=0;i<16;i++)this.elements[i]=t[i+e];return this}toArray(t=[],e=0){let i=this.elements;return t[e]=i[0],t[e+1]=i[1],t[e+2]=i[2],t[e+3]=i[3],t[e+4]=i[4],t[e+5]=i[5],t[e+6]=i[6],t[e+7]=i[7],t[e+8]=i[8],t[e+9]=i[9],t[e+10]=i[10],t[e+11]=i[11],t[e+12]=i[12],t[e+13]=i[13],t[e+14]=i[14],t[e+15]=i[15],t}},ds=new K,Ui=new Zn,Ng=new K(0,0,0),Bg=new K(1,1,1),Xr=new K,Oc=new K,di=new K,cd=new Zn,ld=new br,Ro=class n{constructor(t=0,e=0,i=0,r=n.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=i,this._order=r}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,i,r=this._order){return this._x=t,this._y=e,this._z=i,this._order=r,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,i=!0){let r=t.elements,o=r[0],s=r[4],a=r[8],c=r[1],u=r[5],f=r[9],h=r[2],l=r[6],d=r[10];switch(e){case"XYZ":this._y=Math.asin(de(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-f,d),this._z=Math.atan2(-s,o)):(this._x=Math.atan2(l,u),this._z=0);break;case"YXZ":this._x=Math.asin(-de(f,-1,1)),Math.abs(f)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(c,u)):(this._y=Math.atan2(-h,o),this._z=0);break;case"ZXY":this._x=Math.asin(de(l,-1,1)),Math.abs(l)<.9999999?(this._y=Math.atan2(-h,d),this._z=Math.atan2(-s,u)):(this._y=0,this._z=Math.atan2(c,o));break;case"ZYX":this._y=Math.asin(-de(h,-1,1)),Math.abs(h)<.9999999?(this._x=Math.atan2(l,d),this._z=Math.atan2(c,o)):(this._x=0,this._z=Math.atan2(-s,u));break;case"YZX":this._z=Math.asin(de(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-f,u),this._y=Math.atan2(-h,o)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-de(s,-1,1)),Math.abs(s)<.9999999?(this._x=Math.atan2(l,u),this._y=Math.atan2(a,o)):(this._x=Math.atan2(-f,d),this._y=0);break;default:hn("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,i===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,i){return cd.makeRotationFromQuaternion(t),this.setFromRotationMatrix(cd,e,i)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return ld.setFromEuler(this),this.setFromQuaternion(ld,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Ro.DEFAULT_ORDER="XYZ";var e0=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Ug=0,hd=new K,ps=new br,ur=new Zn,zc=new K,_a=new K,Og=new K,zg=new br,ud=new K(1,0,0),fd=new K(0,1,0),dd=new K(0,0,1),pd={type:"added"},Vg={type:"removed"},ms={type:"childadded",child:null},Hl={type:"childremoved",child:null},Lo=class n extends Co{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Ug++}),this.uuid=y0(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=n.DEFAULT_UP.clone();let t=new K,e=new Ro,i=new br,r=new K(1,1,1);function o(){i.setFromEuler(e,!1)}function s(){e.setFromQuaternion(i,void 0,!1)}e._onChange(o),i._onChange(s),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:r},modelViewMatrix:{value:new Zn},normalMatrix:{value:new re}}),this.matrix=new Zn,this.matrixWorld=new Zn,this.matrixAutoUpdate=n.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=n.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new e0,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return ps.setFromAxisAngle(t,e),this.quaternion.multiply(ps),this}rotateOnWorldAxis(t,e){return ps.setFromAxisAngle(t,e),this.quaternion.premultiply(ps),this}rotateX(t){return this.rotateOnAxis(ud,t)}rotateY(t){return this.rotateOnAxis(fd,t)}rotateZ(t){return this.rotateOnAxis(dd,t)}translateOnAxis(t,e){return hd.copy(t).applyQuaternion(this.quaternion),this.position.add(hd.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(ud,t)}translateY(t){return this.translateOnAxis(fd,t)}translateZ(t){return this.translateOnAxis(dd,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(ur.copy(this.matrixWorld).invert())}lookAt(t,e,i){t.isVector3?zc.copy(t):zc.set(t,e,i);let r=this.parent;this.updateWorldMatrix(!0,!1),_a.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?ur.lookAt(_a,zc,this.up):ur.lookAt(zc,_a,this.up),this.quaternion.setFromRotationMatrix(ur),r&&(ur.extractRotation(r.matrixWorld),ps.setFromRotationMatrix(ur),this.quaternion.premultiply(ps.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(qe("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(pd),ms.child=t,this.dispatchEvent(ms),ms.child=null):qe("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(Vg),Hl.child=t,this.dispatchEvent(Hl),Hl.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),ur.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),ur.multiply(t.parent.matrixWorld)),t.applyMatrix4(ur),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(pd),ms.child=t,this.dispatchEvent(ms),ms.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let i=0,r=this.children.length;i<r;i++){let s=this.children[i].getObjectByProperty(t,e);if(s!==void 0)return s}}getObjectsByProperty(t,e,i=[]){this[t]===e&&i.push(this);let r=this.children;for(let o=0,s=r.length;o<s;o++)r[o].getObjectsByProperty(t,e,i);return i}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(_a,t,Og),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(_a,zg,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,i=t.y,r=t.z,o=this.matrix.elements;o[12]+=e-o[0]*e-o[4]*i-o[8]*r,o[13]+=i-o[1]*e-o[5]*i-o[9]*r,o[14]+=r-o[2]*e-o[6]*i-o[10]*r}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let i=0,r=e.length;i<r;i++)e[i].updateMatrixWorld(t)}updateWorldMatrix(t,e,i=!1){let r=this.parent;if(t===!0&&r!==null&&r.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),e===!0){let o=this.children;for(let s=0,a=o.length;s<a;s++)o[s].updateWorldMatrix(!1,!0,i)}}toJSON(t){let e=t===void 0||typeof t=="string",i={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let r={};r.uuid=this.uuid,r.type=this.type,r.name=this.name,r.castShadow=this.castShadow,r.receiveShadow=this.receiveShadow,r.visible=this.visible,r.frustumCulled=this.frustumCulled,r.renderOrder=this.renderOrder,r.static=this.static,r.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(r.userData=this.userData),r.layers=this.layers.mask,r.matrix=this.matrix.toArray(),r.up=this.up.toArray(),this.pivot!==null&&(r.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(r.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(r.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(r.type="InstancedMesh",r.count=this.count,r.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(r.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(r.type="BatchedMesh",r.perObjectFrustumCulled=this.perObjectFrustumCulled,r.sortObjects=this.sortObjects,r.drawRanges=this._drawRanges,r.reservedRanges=this._reservedRanges,r.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),r.instanceInfo=this._instanceInfo.map(a=>({...a})),r.availableInstanceIds=this._availableInstanceIds.slice(),r.availableGeometryIds=this._availableGeometryIds.slice(),r.nextIndexStart=this._nextIndexStart,r.nextVertexStart=this._nextVertexStart,r.geometryCount=this._geometryCount,r.maxInstanceCount=this._maxInstanceCount,r.maxVertexCount=this._maxVertexCount,r.maxIndexCount=this._maxIndexCount,r.geometryInitialized=this._geometryInitialized,r.matricesTexture=this._matricesTexture.toJSON(t),r.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(r.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(r.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(r.boundingBox=this.boundingBox.toJSON()));function o(a,c){return a[c.uuid]===void 0&&(a[c.uuid]=c.toJSON(t)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?r.background=this.background.toJSON():this.background.isTexture&&(r.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(r.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){r.geometry=o(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let c=a.shapes;if(Array.isArray(c))for(let u=0,f=c.length;u<f;u++){let h=c[u];o(t.shapes,h)}else o(t.shapes,c)}}if(this.isSkinnedMesh&&(r.bindMode=this.bindMode,r.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(o(t.skeletons,this.skeleton),r.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let c=0,u=this.material.length;c<u;c++)a.push(o(t.materials,this.material[c]));r.material=a}else r.material=o(t.materials,this.material);if(this.children.length>0){r.children=[];for(let a=0;a<this.children.length;a++)r.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){r.animations=[];for(let a=0;a<this.animations.length;a++){let c=this.animations[a];r.animations.push(o(t.animations,c))}}if(e){let a=s(t.geometries),c=s(t.materials),u=s(t.textures),f=s(t.images),h=s(t.shapes),l=s(t.skeletons),d=s(t.animations),p=s(t.nodes);a.length>0&&(i.geometries=a),c.length>0&&(i.materials=c),u.length>0&&(i.textures=u),f.length>0&&(i.images=f),h.length>0&&(i.shapes=h),l.length>0&&(i.skeletons=l),d.length>0&&(i.animations=d),p.length>0&&(i.nodes=p)}return i.object=r,i;function s(a){let c=[];for(let u in a){let f=a[u];delete f.metadata,c.push(f)}return c}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let i=0;i<t.children.length;i++){let r=t.children[i];this.add(r.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};Lo.DEFAULT_UP=new K(0,1,0);Lo.DEFAULT_MATRIX_AUTO_UPDATE=!0;Lo.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Dd={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},jr={h:0,s:0,l:0},Vc={h:0,s:0,l:0};function Wl(n,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?n+(t-n)*6*e:e<1/2?t:e<2/3?n+(t-n)*6*(2/3-e):n}var gn=class{constructor(t,e,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,i)}set(t,e,i){if(e===void 0&&i===void 0){let r=t;r&&r.isColor?this.copy(r):typeof r=="number"?this.setHex(r):typeof r=="string"&&this.setStyle(r)}else this.setRGB(t,e,i);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=Ai){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,wi.colorSpaceToWorking(this,e),this}setRGB(t,e,i,r=wi.workingColorSpace){return this.r=t,this.g=e,this.b=i,wi.colorSpaceToWorking(this,r),this}setHSL(t,e,i,r=wi.workingColorSpace){if(t=Rg(t,1),e=de(e,0,1),i=de(i,0,1),e===0)this.r=this.g=this.b=i;else{let o=i<=.5?i*(1+e):i+e-i*e,s=2*i-o;this.r=Wl(s,o,t+1/3),this.g=Wl(s,o,t),this.b=Wl(s,o,t-1/3)}return wi.colorSpaceToWorking(this,r),this}setStyle(t,e=Ai){function i(o){o!==void 0&&parseFloat(o)<1&&hn("Color: Alpha component of "+t+" will be ignored.")}let r;if(r=/^(\w+)\(([^\)]*)\)/.exec(t)){let o,s=r[1],a=r[2];switch(s){case"rgb":case"rgba":if(o=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setRGB(Math.min(255,parseInt(o[1],10))/255,Math.min(255,parseInt(o[2],10))/255,Math.min(255,parseInt(o[3],10))/255,e);if(o=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setRGB(Math.min(100,parseFloat(o[1]))/100,Math.min(100,parseFloat(o[2]))/100,Math.min(100,parseFloat(o[3]))/100,e);break;case"hsl":case"hsla":if(o=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return i(o[4]),this.setHSL(parseFloat(o[1])/360,parseFloat(o[2])/100,parseFloat(o[3])/100,e);break;default:hn("Color: Unknown color model "+t)}}else if(r=/^\#([A-Fa-f\d]+)$/.exec(t)){let o=r[1],s=o.length;if(s===3)return this.setRGB(parseInt(o.charAt(0),16)/15,parseInt(o.charAt(1),16)/15,parseInt(o.charAt(2),16)/15,e);if(s===6)return this.setHex(parseInt(o,16),e);hn("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=Ai){let i=Dd[t.toLowerCase()];return i!==void 0?this.setHex(i,e):hn("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=mr(t.r),this.g=mr(t.g),this.b=mr(t.b),this}copyLinearToSRGB(t){return this.r=_s(t.r),this.g=_s(t.g),this.b=_s(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=Ai){return wi.workingToColorSpace(kn.copy(this),t),Math.round(de(kn.r*255,0,255))*65536+Math.round(de(kn.g*255,0,255))*256+Math.round(de(kn.b*255,0,255))}getHexString(t=Ai){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=wi.workingColorSpace){wi.workingToColorSpace(kn.copy(this),e);let i=kn.r,r=kn.g,o=kn.b,s=Math.max(i,r,o),a=Math.min(i,r,o),c,u,f=(a+s)/2;if(a===s)c=0,u=0;else{let h=s-a;switch(u=f<=.5?h/(s+a):h/(2-s-a),s){case i:c=(r-o)/h+(r<o?6:0);break;case r:c=(o-i)/h+2;break;case o:c=(i-r)/h+4;break}c/=6}return t.h=c,t.s=u,t.l=f,t}getRGB(t,e=wi.workingColorSpace){return wi.workingToColorSpace(kn.copy(this),e),t.r=kn.r,t.g=kn.g,t.b=kn.b,t}getStyle(t=Ai){wi.workingToColorSpace(kn.copy(this),t);let e=kn.r,i=kn.g,r=kn.b;return t!==Ai?`color(${t} ${e.toFixed(3)} ${i.toFixed(3)} ${r.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(i*255)},${Math.round(r*255)})`}offsetHSL(t,e,i){return this.getHSL(jr),this.setHSL(jr.h+t,jr.s+e,jr.l+i)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,i){return this.r=t.r+(e.r-t.r)*i,this.g=t.g+(e.g-t.g)*i,this.b=t.b+(e.b-t.b)*i,this}lerpHSL(t,e){this.getHSL(jr),t.getHSL(Vc);let i=Ul(jr.h,Vc.h,e),r=Ul(jr.s,Vc.s,e),o=Ul(jr.l,Vc.l,e);return this.setHSL(i,r,o),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,i=this.g,r=this.b,o=t.elements;return this.r=o[0]*e+o[3]*i+o[6]*r,this.g=o[1]*e+o[4]*i+o[7]*r,this.b=o[2]*e+o[5]*i+o[8]*r,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},kn=new gn;gn.NAMES=Dd;var Oi=new K,fr=new K,ql=new K,dr=new K,gs=new K,bs=new K,md=new K,Xl=new K,jl=new K,Yl=new K,Zl=new As,Jl=new As,Kl=new As,Ra=class n{constructor(t=new K,e=new K,i=new K){this.a=t,this.b=e,this.c=i}static getNormal(t,e,i,r){r.subVectors(i,e),Oi.subVectors(t,e),r.cross(Oi);let o=r.lengthSq();return o>0?r.multiplyScalar(1/Math.sqrt(o)):r.set(0,0,0)}static getBarycoord(t,e,i,r,o){Oi.subVectors(r,e),fr.subVectors(i,e),ql.subVectors(t,e);let s=Oi.dot(Oi),a=Oi.dot(fr),c=Oi.dot(ql),u=fr.dot(fr),f=fr.dot(ql),h=s*u-a*a;if(h===0)return o.set(0,0,0),null;let l=1/h,d=(u*c-a*f)*l,p=(s*f-a*c)*l;return o.set(1-d-p,p,d)}static containsPoint(t,e,i,r){return this.getBarycoord(t,e,i,r,dr)===null?!1:dr.x>=0&&dr.y>=0&&dr.x+dr.y<=1}static getInterpolation(t,e,i,r,o,s,a,c){return this.getBarycoord(t,e,i,r,dr)===null?(c.x=0,c.y=0,"z"in c&&(c.z=0),"w"in c&&(c.w=0),null):(c.setScalar(0),c.addScaledVector(o,dr.x),c.addScaledVector(s,dr.y),c.addScaledVector(a,dr.z),c)}static getInterpolatedAttribute(t,e,i,r,o,s){return Zl.setScalar(0),Jl.setScalar(0),Kl.setScalar(0),Zl.fromBufferAttribute(t,e),Jl.fromBufferAttribute(t,i),Kl.fromBufferAttribute(t,r),s.setScalar(0),s.addScaledVector(Zl,o.x),s.addScaledVector(Jl,o.y),s.addScaledVector(Kl,o.z),s}static isFrontFacing(t,e,i,r){return Oi.subVectors(i,e),fr.subVectors(t,e),Oi.cross(fr).dot(r)<0}set(t,e,i){return this.a.copy(t),this.b.copy(e),this.c.copy(i),this}setFromPointsAndIndices(t,e,i,r){return this.a.copy(t[e]),this.b.copy(t[i]),this.c.copy(t[r]),this}setFromAttributeAndIndices(t,e,i,r){return this.a.fromBufferAttribute(t,e),this.b.fromBufferAttribute(t,i),this.c.fromBufferAttribute(t,r),this}clone(){return new this.constructor().copy(this)}copy(t){return this.a.copy(t.a),this.b.copy(t.b),this.c.copy(t.c),this}getArea(){return Oi.subVectors(this.c,this.b),fr.subVectors(this.a,this.b),Oi.cross(fr).length()*.5}getMidpoint(t){return t.addVectors(this.a,this.b).add(this.c).multiplyScalar(1/3)}getNormal(t){return n.getNormal(this.a,this.b,this.c,t)}getPlane(t){return t.setFromCoplanarPoints(this.a,this.b,this.c)}getBarycoord(t,e){return n.getBarycoord(t,this.a,this.b,this.c,e)}getInterpolation(t,e,i,r,o){return n.getInterpolation(t,this.a,this.b,this.c,e,i,r,o)}containsPoint(t){return n.containsPoint(t,this.a,this.b,this.c)}isFrontFacing(t){return n.isFrontFacing(this.a,this.b,this.c,t)}intersectsBox(t){return t.intersectsTriangle(this)}closestPointToPoint(t,e){let i=this.a,r=this.b,o=this.c,s,a;gs.subVectors(r,i),bs.subVectors(o,i),Xl.subVectors(t,i);let c=gs.dot(Xl),u=bs.dot(Xl);if(c<=0&&u<=0)return e.copy(i);jl.subVectors(t,r);let f=gs.dot(jl),h=bs.dot(jl);if(f>=0&&h<=f)return e.copy(r);let l=c*h-f*u;if(l<=0&&c>=0&&f<=0&&c-f>0)return s=c/(c-f),e.copy(i).addScaledVector(gs,s);Yl.subVectors(t,o);let d=gs.dot(Yl),p=bs.dot(Yl);if(p>=0&&d<=p)return e.copy(o);let m=d*u-c*p;if(m<=0&&u>=0&&p<=0)return a=u/(u-p),e.copy(i).addScaledVector(bs,a);let b=f*p-d*h;if(b<=0&&h-f>=0&&d-p>=0)return md.subVectors(o,r),a=(h-f)/(h-f+(d-p)),e.copy(r).addScaledVector(md,a);let y=1/(b+m+l);return s=m*y,a=l*y,e.copy(i).addScaledVector(gs,s).addScaledVector(bs,a)}equals(t){return t.a.equals(this.a)&&t.b.equals(this.b)&&t.c.equals(this.c)}},Ji=class{constructor(t=new K(1/0,1/0,1/0),e=new K(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e+=3)this.expandByPoint(zi.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,i=t.count;e<i;e++)this.expandByPoint(zi.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,i=t.length;e<i;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let i=zi.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(i),this.max.copy(t).add(i),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let i=t.geometry;if(i!==void 0){let o=i.getAttribute("position");if(e===!0&&o!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let s=0,a=o.count;s<a;s++)t.isMesh===!0?t.getVertexPosition(s,zi):zi.fromBufferAttribute(o,s),zi.applyMatrix4(t.matrixWorld),this.expandByPoint(zi);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),Gc.copy(t.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),Gc.copy(i.boundingBox)),Gc.applyMatrix4(t.matrixWorld),this.union(Gc)}let r=t.children;for(let o=0,s=r.length;o<s;o++)this.expandByObject(r[o],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,zi),zi.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,i;return t.normal.x>0?(e=t.normal.x*this.min.x,i=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,i=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,i+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,i+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,i+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,i+=t.normal.z*this.min.z),e<=-t.constant&&i>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(wa),Hc.subVectors(this.max,wa),ys.subVectors(t.a,wa),xs.subVectors(t.b,wa),Ms.subVectors(t.c,wa),Yr.subVectors(xs,ys),Zr.subVectors(Ms,xs),To.subVectors(ys,Ms);let e=[0,-Yr.z,Yr.y,0,-Zr.z,Zr.y,0,-To.z,To.y,Yr.z,0,-Yr.x,Zr.z,0,-Zr.x,To.z,0,-To.x,-Yr.y,Yr.x,0,-Zr.y,Zr.x,0,-To.y,To.x,0];return!$l(e,ys,xs,Ms,Hc)||(e=[1,0,0,0,1,0,0,0,1],!$l(e,ys,xs,Ms,Hc))?!1:(Wc.crossVectors(Yr,Zr),e=[Wc.x,Wc.y,Wc.z],$l(e,ys,xs,Ms,Hc))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,zi).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(zi).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(pr[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),pr[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),pr[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),pr[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),pr[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),pr[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),pr[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),pr[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(pr),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},pr=[new K,new K,new K,new K,new K,new K,new K,new K],zi=new K,Gc=new Ji,ys=new K,xs=new K,Ms=new K,Yr=new K,Zr=new K,To=new K,wa=new K,Hc=new K,Wc=new K,Po=new K;function $l(n,t,e,i,r){for(let o=0,s=n.length-3;o<=s;o+=3){Po.fromArray(n,o);let a=r.x*Math.abs(Po.x)+r.y*Math.abs(Po.y)+r.z*Math.abs(Po.z),c=t.dot(Po),u=e.dot(Po),f=i.dot(Po);if(Math.max(-Math.max(c,u,f),Math.min(c,u,f))>a)return!1}return!0}var sn=new K,qc=new un,Gg=0,gr=class extends Co{constructor(t,e,i=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:Gg++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=i,this.usage=kd,this.updateRanges=[],this.gpuType=Rd,this.version=0,this._normalizationScale=t!==void 0?kh(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,i){t*=this.itemSize,i*=e.itemSize;for(let r=0,o=this.itemSize;r<o;r++)this.array[t+r]=e.array[i+r];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,i=this.count;e<i;e++)qc.fromBufferAttribute(this,e),qc.applyMatrix3(t),this.setXY(e,qc.x,qc.y);else if(this.itemSize===3)for(let e=0,i=this.count;e<i;e++)sn.fromBufferAttribute(this,e),sn.applyMatrix3(t),this.setXYZ(e,sn.x,sn.y,sn.z);return this}applyMatrix4(t){for(let e=0,i=this.count;e<i;e++)sn.fromBufferAttribute(this,e),sn.applyMatrix4(t),this.setXYZ(e,sn.x,sn.y,sn.z);return this}applyNormalMatrix(t){for(let e=0,i=this.count;e<i;e++)sn.fromBufferAttribute(this,e),sn.applyNormalMatrix(t),this.setXYZ(e,sn.x,sn.y,sn.z);return this}transformDirection(t){for(let e=0,i=this.count;e<i;e++)sn.fromBufferAttribute(this,e),sn.transformDirection(t),this.setXYZ(e,sn.x,sn.y,sn.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let i=this.array[t*this.itemSize+e];return this.normalized&&(i=this._denormalize(i)),i}setComponent(t,e,i){return this.normalized&&(i=this._normalize(i)),this.array[t*this.itemSize+e]=i,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=i,this}setXYZ(t,e,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this}setXYZW(t,e,i,r,o){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),i=this._normalize(i),r=this._normalize(r),o=this._normalize(o)),this.array[t+0]=e,this.array[t+1]=i,this.array[t+2]=r,this.array[t+3]=o,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):Lg(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):kg(t,this.array)}};var n0=class extends gr{constructor(t,e,i){super(new Uint16Array(t),e,i)}};var i0=class extends gr{constructor(t,e,i){super(new Uint32Array(t),e,i)}};var Eo=class extends gr{constructor(t,e,i){super(new Float32Array(t),e,i)}},Hg=new Ji,Aa=new K,Ql=new K,r0=class{constructor(t=new K,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let i=this.center;e!==void 0?i.copy(e):Hg.setFromPoints(t).getCenter(i);let r=0;for(let o=0,s=t.length;o<s;o++)r=Math.max(r,i.distanceToSquared(t[o]));return this.radius=Math.sqrt(r),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let i=this.center.distanceToSquared(t);return e.copy(t),i>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;Aa.subVectors(t,this.center);let e=Aa.lengthSq();if(e>this.radius*this.radius){let i=Math.sqrt(e),r=(i-this.radius)*.5;this.center.addScaledVector(Aa,r/i),this.radius+=r}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ql.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(Aa.copy(t.center).add(Ql)),this.expandByPoint(Aa.copy(t.center).sub(Ql))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},Wg=0,_i=new Zn,th=new Lo,Ss=new K,pi=new Ji,Ta=new Ji,mn=new K,o0=class n extends Co{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Wg++}),this.uuid=y0(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Tg(t)?i0:n0)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,i=0){this.groups.push({start:t,count:e,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let o=new re().getNormalMatrix(t);i.applyNormalMatrix(o),i.needsUpdate=!0}let r=this.attributes.tangent;return r!==void 0&&(r.transformDirection(t),r.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return _i.makeRotationFromQuaternion(t),this.applyMatrix4(_i),this}rotateX(t){return _i.makeRotationX(t),this.applyMatrix4(_i),this}rotateY(t){return _i.makeRotationY(t),this.applyMatrix4(_i),this}rotateZ(t){return _i.makeRotationZ(t),this.applyMatrix4(_i),this}translate(t,e,i){return _i.makeTranslation(t,e,i),this.applyMatrix4(_i),this}scale(t,e,i){return _i.makeScale(t,e,i),this.applyMatrix4(_i),this}lookAt(t){return th.lookAt(t),th.updateMatrix(),this.applyMatrix4(th.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Ss).negate(),this.translate(Ss.x,Ss.y,Ss.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let i=[];for(let r=0,o=t.length;r<o;r++){let s=t[r];i.push(s.x,s.y,s.z||0)}this.setAttribute("position",new Eo(i,3))}else{let i=Math.min(t.length,e.count);for(let r=0;r<i;r++){let o=t[r];e.setXYZ(r,o.x,o.y,o.z||0)}t.length>e.count&&hn("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Ji);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){qe("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new K(-1/0,-1/0,-1/0),new K(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let i=0,r=e.length;i<r;i++){let o=e[i];pi.setFromBufferAttribute(o),this.morphTargetsRelative?(mn.addVectors(this.boundingBox.min,pi.min),this.boundingBox.expandByPoint(mn),mn.addVectors(this.boundingBox.max,pi.max),this.boundingBox.expandByPoint(mn)):(this.boundingBox.expandByPoint(pi.min),this.boundingBox.expandByPoint(pi.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&qe('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new r0);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){qe("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new K,1/0);return}if(t){let i=this.boundingSphere.center;if(pi.setFromBufferAttribute(t),e)for(let o=0,s=e.length;o<s;o++){let a=e[o];Ta.setFromBufferAttribute(a),this.morphTargetsRelative?(mn.addVectors(pi.min,Ta.min),pi.expandByPoint(mn),mn.addVectors(pi.max,Ta.max),pi.expandByPoint(mn)):(pi.expandByPoint(Ta.min),pi.expandByPoint(Ta.max))}pi.getCenter(i);let r=0;for(let o=0,s=t.count;o<s;o++)mn.fromBufferAttribute(t,o),r=Math.max(r,i.distanceToSquared(mn));if(e)for(let o=0,s=e.length;o<s;o++){let a=e[o],c=this.morphTargetsRelative;for(let u=0,f=a.count;u<f;u++)mn.fromBufferAttribute(a,u),c&&(Ss.fromBufferAttribute(t,u),mn.add(Ss)),r=Math.max(r,i.distanceToSquared(mn))}this.boundingSphere.radius=Math.sqrt(r),isNaN(this.boundingSphere.radius)&&qe('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){qe("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=e.position,r=e.normal,o=e.uv,s=this.getAttribute("tangent");(s===void 0||s.count!==i.count)&&(s=new gr(new Float32Array(4*i.count),4),this.setAttribute("tangent",s));let a=[],c=[],u=new Uint8Array(i.count);for(let A=0;A<i.count;A++)a[A]=new K,c[A]=new K;let f=new K,h=new K,l=new K,d=new un,p=new un,m=new un,b=new K,y=new K;function g(A,P,E){u[A]=u[P]=u[E]=1,f.fromBufferAttribute(i,A),h.fromBufferAttribute(i,P),l.fromBufferAttribute(i,E),d.fromBufferAttribute(o,A),p.fromBufferAttribute(o,P),m.fromBufferAttribute(o,E),h.sub(f),l.sub(f),p.sub(d),m.sub(d);let T=1/(p.x*m.y-m.x*p.y);isFinite(T)&&(b.copy(h).multiplyScalar(m.y).addScaledVector(l,-p.y).multiplyScalar(T),y.copy(l).multiplyScalar(p.x).addScaledVector(h,-m.x).multiplyScalar(T),a[A].add(b),a[P].add(b),a[E].add(b),c[A].add(y),c[P].add(y),c[E].add(y))}let x=this.groups;x.length===0&&(x=[{start:0,count:t.count}]);for(let A=0,P=x.length;A<P;++A){let E=x[A],T=E.start,C=E.count;for(let R=T,L=T+C;R<L;R+=3)g(t.getX(R+0),t.getX(R+1),t.getX(R+2))}let S=new K,v=new K,M=new K,_=new K;function w(A){M.fromBufferAttribute(r,A),_.copy(M);let P=a[A];S.copy(P),S.sub(M.multiplyScalar(M.dot(P))).normalize(),v.crossVectors(_,P);let T=v.dot(c[A])<0?-1:1;s.setXYZW(A,S.x,S.y,S.z,T)}for(let A=0,P=i.count;A<P;++A)u[A]&&w(A);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==e.count)i=new gr(new Float32Array(e.count*3),3),this.setAttribute("normal",i);else for(let l=0,d=i.count;l<d;l++)i.setXYZ(l,0,0,0);let r=new K,o=new K,s=new K,a=new K,c=new K,u=new K,f=new K,h=new K;if(t)for(let l=0,d=t.count;l<d;l+=3){let p=t.getX(l+0),m=t.getX(l+1),b=t.getX(l+2);r.fromBufferAttribute(e,p),o.fromBufferAttribute(e,m),s.fromBufferAttribute(e,b),f.subVectors(s,o),h.subVectors(r,o),f.cross(h),a.fromBufferAttribute(i,p),c.fromBufferAttribute(i,m),u.fromBufferAttribute(i,b),a.add(f),c.add(f),u.add(f),i.setXYZ(p,a.x,a.y,a.z),i.setXYZ(m,c.x,c.y,c.z),i.setXYZ(b,u.x,u.y,u.z)}else for(let l=0,d=e.count;l<d;l+=3)r.fromBufferAttribute(e,l+0),o.fromBufferAttribute(e,l+1),s.fromBufferAttribute(e,l+2),f.subVectors(s,o),h.subVectors(r,o),f.cross(h),i.setXYZ(l+0,f.x,f.y,f.z),i.setXYZ(l+1,f.x,f.y,f.z),i.setXYZ(l+2,f.x,f.y,f.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,i=t.count;e<i;e++)mn.fromBufferAttribute(t,e),mn.normalize(),t.setXYZ(e,mn.x,mn.y,mn.z)}toNonIndexed(){function t(a,c){let u=a.array,f=a.itemSize,h=a.normalized,l=new u.constructor(c.length*f),d=0,p=0;for(let m=0,b=c.length;m<b;m++){a.isInterleavedBufferAttribute?d=c[m]*a.data.stride+a.offset:d=c[m]*f;for(let y=0;y<f;y++)l[p++]=u[d++]}return new gr(l,f,h)}if(this.index===null)return hn("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new n,i=this.index.array,r=this.attributes;for(let a in r){let c=r[a],u=t(c,i);e.setAttribute(a,u)}let o=this.morphAttributes;for(let a in o){let c=[],u=o[a];for(let f=0,h=u.length;f<h;f++){let l=u[f],d=t(l,i);c.push(d)}e.morphAttributes[a]=c}e.morphTargetsRelative=this.morphTargetsRelative;let s=this.groups;for(let a=0,c=s.length;a<c;a++){let u=s[a];e.addGroup(u.start,u.count,u.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let u in c)c[u]!==void 0&&(t[u]=c[u]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let i=this.attributes;for(let c in i){let u=i[c];t.data.attributes[c]=u.toJSON(t.data)}let r={},o=!1;for(let c in this.morphAttributes){let u=this.morphAttributes[c],f=[];for(let h=0,l=u.length;h<l;h++){let d=u[h];f.push(d.toJSON(t.data))}f.length>0&&(r[c]=f,o=!0)}o&&(t.data.morphAttributes=r,t.data.morphTargetsRelative=this.morphTargetsRelative);let s=this.groups;s.length>0&&(t.data.groups=JSON.parse(JSON.stringify(s)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let i=t.index;i!==null&&this.setIndex(i.clone());let r=t.attributes;for(let u in r){let f=r[u];this.setAttribute(u,f.clone(e))}let o=t.morphAttributes;for(let u in o){let f=[],h=o[u];for(let l=0,d=h.length;l<d;l++)f.push(h[l].clone(e));this.morphAttributes[u]=f}this.morphTargetsRelative=t.morphTargetsRelative;let s=t.groups;for(let u=0,f=s.length;u<f;u++){let h=s[u];this.addGroup(h.start,h.count,h.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let c=t.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var s0=class n extends o0{constructor(t=[],e=[],i=1,r=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:i,detail:r};let o=[],s=[];a(r),u(i),f(),this.setAttribute("position",new Eo(o,3)),this.setAttribute("normal",new Eo(o.slice(),3)),this.setAttribute("uv",new Eo(s,2)),r===0?this.computeVertexNormals():this.normalizeNormals();function a(g){let x=new K,S=new K,v=new K;for(let M=0;M<e.length;M+=3)d(e[M+0],x),d(e[M+1],S),d(e[M+2],v),c(x,S,v,g)}function c(g,x,S,v){let M=v+1,_=[];for(let w=0;w<=M;w++){_[w]=[];let A=g.clone().lerp(S,w/M),P=x.clone().lerp(S,w/M),E=M-w;for(let T=0;T<=E;T++)T===0&&w===M?_[w][T]=A:_[w][T]=A.clone().lerp(P,T/E)}for(let w=0;w<M;w++)for(let A=0;A<2*(M-w)-1;A++){let P=Math.floor(A/2);A%2===0?(l(_[w][P+1]),l(_[w+1][P]),l(_[w][P])):(l(_[w][P+1]),l(_[w+1][P+1]),l(_[w+1][P]))}}function u(g){let x=new K;for(let S=0;S<o.length;S+=3)x.x=o[S+0],x.y=o[S+1],x.z=o[S+2],x.normalize().multiplyScalar(g),o[S+0]=x.x,o[S+1]=x.y,o[S+2]=x.z}function f(){let g=new K;for(let x=0;x<o.length;x+=3){g.x=o[x+0],g.y=o[x+1],g.z=o[x+2];let S=b(g)/2/Math.PI+.5,v=y(g)/Math.PI+.5;s.push(S,1-v)}p(),h()}function h(){for(let g=0;g<s.length;g+=6){let x=s[g+0],S=s[g+2],v=s[g+4],M=Math.max(x,S,v),_=Math.min(x,S,v);M>.9&&_<.1&&(x<.2&&(s[g+0]+=1),S<.2&&(s[g+2]+=1),v<.2&&(s[g+4]+=1))}}function l(g){o.push(g.x,g.y,g.z)}function d(g,x){let S=g*3;x.x=t[S+0],x.y=t[S+1],x.z=t[S+2]}function p(){let g=new K,x=new K,S=new K,v=new K,M=new un,_=new un,w=new un;for(let A=0,P=0;A<o.length;A+=9,P+=6){g.set(o[A+0],o[A+1],o[A+2]),x.set(o[A+3],o[A+4],o[A+5]),S.set(o[A+6],o[A+7],o[A+8]),M.set(s[P+0],s[P+1]),_.set(s[P+2],s[P+3]),w.set(s[P+4],s[P+5]),v.copy(g).add(x).add(S).divideScalar(3);let E=b(v);m(M,P+0,g,E),m(_,P+2,x,E),m(w,P+4,S,E)}}function m(g,x,S,v){v<0&&g.x===1&&(s[x]=g.x-1),S.x===0&&S.z===0&&(s[x]=v/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function y(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new n(t.vertices,t.indices,t.radius,t.detail)}};var a0=class{constructor(){this.type="Curve",this.arcLengthDivisions=200,this.needsUpdate=!1,this.cacheArcLengths=null}getPoint(){hn("Curve: .getPoint() not implemented.")}getPointAt(t,e){let i=this.getUtoTmapping(t);return this.getPoint(i,e)}getPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPoint(i/t));return e}getSpacedPoints(t=5){let e=[];for(let i=0;i<=t;i++)e.push(this.getPointAt(i/t));return e}getLength(){let t=this.getLengths();return t[t.length-1]}getLengths(t=this.arcLengthDivisions){if(this.cacheArcLengths&&this.cacheArcLengths.length===t+1&&!this.needsUpdate)return this.cacheArcLengths;this.needsUpdate=!1;let e=[],i,r=this.getPoint(0),o=0;e.push(0);for(let s=1;s<=t;s++)i=this.getPoint(s/t),o+=i.distanceTo(r),e.push(o),r=i;return this.cacheArcLengths=e,e}updateArcLengths(){this.needsUpdate=!0,this.getLengths()}getUtoTmapping(t,e=null){let i=this.getLengths(),r=0,o=i.length,s;e?s=e:s=t*i[o-1];let a=0,c=o-1,u;for(;a<=c;)if(r=Math.floor(a+(c-a)/2),u=i[r]-s,u<0)a=r+1;else if(u>0)c=r-1;else{c=r;break}if(r=c,i[r]===s)return r/(o-1);let f=i[r],l=i[r+1]-f,d=(s-f)/l;return(r+d)/(o-1)}getTangent(t,e){let r=t-1e-4,o=t+1e-4;r<0&&(r=0),o>1&&(o=1);let s=this.getPoint(r),a=this.getPoint(o),c=e||(s.isVector2?new un:new K);return c.copy(a).sub(s).normalize(),c}getTangentAt(t,e){let i=this.getUtoTmapping(t);return this.getTangent(i,e)}computeFrenetFrames(t,e=!1){let i=new K,r=[],o=[],s=[],a=new K,c=new Zn;for(let d=0;d<=t;d++){let p=d/t;r[d]=this.getTangentAt(p,new K)}o[0]=new K,s[0]=new K;let u=Number.MAX_VALUE,f=Math.abs(r[0].x),h=Math.abs(r[0].y),l=Math.abs(r[0].z);f<=u&&(u=f,i.set(1,0,0)),h<=u&&(u=h,i.set(0,1,0)),l<=u&&i.set(0,0,1),a.crossVectors(r[0],i).normalize(),o[0].crossVectors(r[0],a),s[0].crossVectors(r[0],o[0]);for(let d=1;d<=t;d++){if(o[d]=o[d-1].clone(),s[d]=s[d-1].clone(),a.crossVectors(r[d-1],r[d]),a.length()>Number.EPSILON){a.normalize();let p=Math.acos(de(r[d-1].dot(r[d]),-1,1));o[d].applyMatrix4(c.makeRotationAxis(a,p))}s[d].crossVectors(r[d],o[d])}if(e===!0){let d=Math.acos(de(o[0].dot(o[t]),-1,1));d/=t,r[0].dot(a.crossVectors(o[0],o[t]))>0&&(d=-d);for(let p=1;p<=t;p++)o[p].applyMatrix4(c.makeRotationAxis(r[p],d*p)),s[p].crossVectors(r[p],o[p])}return{tangents:r,normals:o,binormals:s}}clone(){return new this.constructor().copy(this)}copy(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}toJSON(){let t={metadata:{version:4.7,type:"Curve",generator:"Curve.toJSON"}};return t.arcLengthDivisions=this.arcLengthDivisions,t.type=this.type,t}fromJSON(t){return this.arcLengthDivisions=t.arcLengthDivisions,this.cacheArcLengths=null,this}};function Ih(){let n=0,t=0,e=0,i=0;function r(o,s,a,c){n=o,t=a,e=-3*o+3*s-2*a-c,i=2*o-2*s+a+c}return{initCatmullRom:function(o,s,a,c,u){r(s,a,u*(a-o),u*(c-s))},initNonuniformCatmullRom:function(o,s,a,c,u,f,h){let l=(s-o)/u-(a-o)/(u+f)+(a-s)/f,d=(a-s)/f-(c-s)/(f+h)+(c-a)/h;l*=f,d*=f,r(s,a,l,d)},calc:function(o){let s=o*o,a=s*o;return n+t*o+e*s+i*a}}}var gd=new K,bd=new K,eh=new Ih,nh=new Ih,ih=new Ih,La=class extends a0{constructor(t=[],e=!1,i="centripetal",r=.5){super(),this.isCatmullRomCurve3=!0,this.type="CatmullRomCurve3",this.points=t,this.closed=e,this.curveType=i,this.tension=r}getPoint(t,e=new K){let i=e,r=this.points,o=r.length,s=(o-(this.closed?0:1))*t,a=Math.floor(s),c=s-a;this.closed?a+=a>0?0:(Math.floor(Math.abs(a)/o)+1)*o:c===0&&a===o-1&&(a=o-2,c=1);let u,f;this.closed||a>0?u=r[(a-1)%o]:(bd.subVectors(r[0],r[1]).add(r[0]),u=bd);let h=r[a%o],l=r[(a+1)%o];if(this.closed||a+2<o?f=r[(a+2)%o]:(gd.subVectors(r[o-1],r[o-2]).add(r[o-1]),f=gd),this.curveType==="centripetal"||this.curveType==="chordal"){let d=this.curveType==="chordal"?.5:.25,p=Math.pow(u.distanceToSquared(h),d),m=Math.pow(h.distanceToSquared(l),d),b=Math.pow(l.distanceToSquared(f),d);m<1e-4&&(m=1),p<1e-4&&(p=m),b<1e-4&&(b=m),eh.initNonuniformCatmullRom(u.x,h.x,l.x,f.x,p,m,b),nh.initNonuniformCatmullRom(u.y,h.y,l.y,f.y,p,m,b),ih.initNonuniformCatmullRom(u.z,h.z,l.z,f.z,p,m,b)}else this.curveType==="catmullrom"&&(eh.initCatmullRom(u.x,h.x,l.x,f.x,this.tension),nh.initCatmullRom(u.y,h.y,l.y,f.y,this.tension),ih.initCatmullRom(u.z,h.z,l.z,f.z,this.tension));return i.set(eh.calc(c),nh.calc(c),ih.calc(c)),i}copy(t){super.copy(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(r.clone())}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}toJSON(){let t=super.toJSON();t.points=[];for(let e=0,i=this.points.length;e<i;e++){let r=this.points[e];t.points.push(r.toArray())}return t.closed=this.closed,t.curveType=this.curveType,t.tension=this.tension,t}fromJSON(t){super.fromJSON(t),this.points=[];for(let e=0,i=t.points.length;e<i;e++){let r=t.points[e];this.points.push(new K().fromArray(r))}return this.closed=t.closed,this.curveType=t.curveType,this.tension=t.tension,this}};var ka=class n extends s0{constructor(t=1,e=0){let i=(1+Math.sqrt(5))/2,r=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],o=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(r,o,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new n(t.radius,t.detail)}};function Fd(n){let t={};for(let e in n){t[e]={};for(let i in n[e]){let r=n[e][i];if(yd(r))r.isRenderTargetTexture?(hn("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][i]=null):t[e][i]=r.clone();else if(Array.isArray(r))if(yd(r[0])){let o=[];for(let s=0,a=r.length;s<a;s++)o[s]=r[s].clone();t[e][i]=o}else t[e][i]=r.slice();else t[e][i]=r}}return t}function zn(n){let t={};for(let e=0;e<n.length;e++){let i=Fd(n[e]);for(let r in i)t[r]=i[r]}return t}function yd(n){return n&&(n.isColor||n.isMatrix3||n.isMatrix4||n.isVector2||n.isVector3||n.isVector4||n.isTexture||n.isQuaternion)}function vs(n,t){return!n||n.constructor===t?n:typeof t.BYTES_PER_ELEMENT=="number"?new t(n):Array.prototype.slice.call(n)}function Xc(n){return n!==void 0&&n.inTangents!==void 0&&n.outTangents!==void 0}var Jr=class{constructor(t,e,i,r){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=r!==void 0?r:new e.constructor(i),this.sampleValues=e,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,i=this._cachedIndex,r=e[i],o=e[i-1];n:{t:{let s;e:{i:if(!(t<r)){for(let a=i+2;;){if(r===void 0){if(t<o)break i;return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===a)break;if(o=r,r=e[++i],t<r)break t}s=e.length;break e}if(!(t>=o)){let a=e[1];t<a&&(i=2,o=a);for(let c=i-2;;){if(o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(r=o,o=e[--i-1],t>=o)break t}s=i,i=0;break e}break n}for(;i<s;){let a=i+s>>>1;t<e[a]?s=a:i=a+1}if(r=e[i],o=e[i-1],o===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(r===void 0)return i=e.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,o,r)}return this.interpolate_(i,o,t,r)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,i=this.sampleValues,r=this.valueSize,o=t*r;for(let s=0;s!==r;++s)e[s]=i[o+s];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},c0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:mh,endingEnd:mh}}intervalChanged_(t,e,i){let r=this.parameterPositions,o=t-2,s=t+1,a=r[o],c=r[s];if(a===void 0)switch(this.getSettings_().endingStart){case gh:o=t,a=2*e-i;break;case bh:o=r.length-2,a=e+r[o]-r[o+1];break;default:o=t,a=i}if(c===void 0)switch(this.getSettings_().endingEnd){case gh:s=t,c=2*i-e;break;case bh:s=1,c=i+r[1]-r[0];break;default:s=t-1,c=e}let u=(i-e)*.5,f=this.valueSize;this._weightPrev=u/(e-a),this._weightNext=u/(c-i),this._offsetPrev=o*f,this._offsetNext=s*f}interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,c=t*a,u=c-a,f=this._offsetPrev,h=this._offsetNext,l=this._weightPrev,d=this._weightNext,p=(i-e)/(r-e),m=p*p,b=m*p,y=-l*b+2*l*m-l*p,g=(1+l)*b+(-1.5-2*l)*m+(-.5+l)*p+1,x=(-1-d)*b+(1.5+d)*m+.5*p,S=d*b-d*m;for(let v=0;v!==a;++v)o[v]=y*s[f+v]+g*s[u+v]+x*s[c+v]+S*s[h+v];return o}},l0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,c=t*a,u=c-a,f=(i-e)/(r-e),h=1-f;for(let l=0;l!==a;++l)o[l]=s[u+l]*h+s[c+l]*f;return o}},h0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t){return this.copySampleValue_(t-1)}},u0=class extends Jr{interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,c=t*a,u=c-a,f=this.inTangents,h=this.outTangents;if(!f||!h){let p=(i-e)/(r-e),m=1-p;for(let b=0;b!==a;++b)o[b]=s[u+b]*m+s[c+b]*p;return o}let l=a*2,d=t-1;for(let p=0;p!==a;++p){let m=s[u+p],b=s[c+p],y=d*l+p*2,g=h[y],x=h[y+1],S=t*l+p*2,v=f[S],M=f[S+1],_=Xg(i,e,g,v,r);o[p]=Nd(_,m,x,M,b)}return o}};function Nd(n,t,e,i,r){let o=1-n;return o*o*o*t+3*o*o*n*e+3*o*n*n*i+n*n*n*r}function qg(n,t,e,i,r){let o=1-n;return 3*o*o*(e-t)+6*o*n*(i-e)+3*n*n*(r-i)}function Xg(n,t,e,i,r){let o=(n-t)/(r-t);for(let s=0;s<8;s++){let a=Nd(o,t,e,i,r)-n;if(Math.abs(a)<1e-10)break;let c=qg(o,t,e,i,r);if(Math.abs(c)<1e-10)break;o=Math.max(0,Math.min(1,o-a/c))}return o}var mi=class{constructor(t,e,i,r){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=vs(e,this.TimeBufferType),this.values=vs(i,this.ValueBufferType),this.setInterpolation(r||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,i;if(e.toJSON!==this.toJSON)i=e.toJSON(t);else{i={name:t.name,times:vs(t.times,Array),values:vs(t.values,Array)};let r=t.getInterpolation();r!==t.DefaultInterpolation&&(i.interpolation=r),Xc(t.settings)&&(i.settings={inTangents:vs(t.settings.inTangents,Array),outTangents:vs(t.settings.outTangents,Array)})}return i.type=t.ValueTypeName,i}InterpolantFactoryMethodDiscrete(t){return new h0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new l0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new c0(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new u0(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Ca:e=this.InterpolantFactoryMethodDiscrete;break;case Jc:e=this.InterpolantFactoryMethodLinear;break;case jc:e=this.InterpolantFactoryMethodSmooth;break;case ph:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return hn("KeyframeTrack:",i),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Ca;case this.InterpolantFactoryMethodLinear:return Jc;case this.InterpolantFactoryMethodSmooth:return jc;case this.InterpolantFactoryMethodBezier:return ph}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]+=t;Xc(this.settings)&&(xd(this.settings.inTangents,t),xd(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let i=0,r=e.length;i!==r;++i)e[i]*=t;Xc(this.settings)&&(Md(this.settings.inTangents,t),Md(this.settings.outTangents,t))}return this}trim(t,e){let i=this.times,r=i.length,o=0,s=r-1;for(;o!==r&&i[o]<t;)++o;for(;s!==-1&&i[s]>e;)--s;if(++s,o!==0||s!==r){o>=s&&(s=Math.max(s,1),o=s-1);let a=this.getValueSize();this.times=i.slice(o,s),this.values=this.values.slice(o*a,s*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(qe("KeyframeTrack: Invalid value size in track.",this),t=!1);let i=this.times,r=this.values,o=i.length;o===0&&(qe("KeyframeTrack: Track is empty.",this),t=!1);let s=null;for(let a=0;a!==o;a++){let c=i[a];if(typeof c=="number"&&isNaN(c)){qe("KeyframeTrack: Time is not a valid number.",this,a,c),t=!1;break}if(s!==null&&s>c){qe("KeyframeTrack: Out of order keys.",this,a,c,s),t=!1;break}s=c}if(r!==void 0&&Pg(r))for(let a=0,c=r.length;a!==c;++a){let u=r[a];if(isNaN(u)){qe("KeyframeTrack: Value is not a valid number.",this,a,u),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),i=this.getValueSize(),r=this.getInterpolation()===jc,o=t.length-1,s=1;for(let a=1;a<o;++a){let c=!1,u=t[a],f=t[a+1];if(u!==f&&(a!==1||u!==t[0]))if(r)c=!0;else{let h=a*i,l=h-i,d=h+i;for(let p=0;p!==i;++p){let m=e[h+p];if(m!==e[l+p]||m!==e[d+p]){c=!0;break}}}if(c){if(a!==s){t[s]=t[a];let h=a*i,l=s*i;for(let d=0;d!==i;++d)e[l+d]=e[h+d]}++s}}if(o>0){t[s]=t[o];for(let a=o*i,c=s*i,u=0;u!==i;++u)e[c+u]=e[a+u];++s}return s!==t.length?(this.times=t.slice(0,s),this.values=e.slice(0,s*i)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),i=this.constructor,r=new i(this.name,t,e);return r.createInterpolant=this.createInterpolant,Xc(this.settings)&&(r.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),r}};function xd(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]+=t}function Md(n,t){for(let e=0,i=n.length;e!==i;e+=2)n[e]*=t}mi.prototype.ValueTypeName="";mi.prototype.TimeBufferType=Float32Array;mi.prototype.ValueBufferType=Float32Array;mi.prototype.DefaultInterpolation=Jc;var Kr=class extends mi{constructor(t,e,i){super(t,e,i)}};Kr.prototype.ValueTypeName="bool";Kr.prototype.ValueBufferType=Array;Kr.prototype.DefaultInterpolation=Ca;Kr.prototype.InterpolantFactoryMethodLinear=void 0;Kr.prototype.InterpolantFactoryMethodSmooth=void 0;var f0=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}};f0.prototype.ValueTypeName="color";var d0=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}};d0.prototype.ValueTypeName="number";var p0=class extends Jr{constructor(t,e,i,r){super(t,e,i,r)}interpolate_(t,e,i,r){let o=this.resultBuffer,s=this.sampleValues,a=this.valueSize,c=(i-e)/(r-e),u=t*a;for(let f=u+a;u!==f;u+=4)br.slerpFlat(o,0,s,u-a,s,u,c);return o}},Ia=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}InterpolantFactoryMethodLinear(t){return new p0(this.times,this.values,this.getValueSize(),t)}};Ia.prototype.ValueTypeName="quaternion";Ia.prototype.InterpolantFactoryMethodSmooth=void 0;var $r=class extends mi{constructor(t,e,i){super(t,e,i)}};$r.prototype.ValueTypeName="string";$r.prototype.ValueBufferType=Array;$r.prototype.DefaultInterpolation=Ca;$r.prototype.InterpolantFactoryMethodLinear=void 0;$r.prototype.InterpolantFactoryMethodSmooth=void 0;var m0=class extends mi{constructor(t,e,i,r){super(t,e,i,r)}};m0.prototype.ValueTypeName="vector";var g0=class{constructor(t,e,i){let r=this,o=!1,s=0,a=0,c,u=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=i,this._abortController=null,this.itemStart=function(f){a++,o===!1&&r.onStart!==void 0&&r.onStart(f,s,a),o=!0},this.itemEnd=function(f){s++,r.onProgress!==void 0&&r.onProgress(f,s,a),s===a&&(o=!1,r.onLoad!==void 0&&r.onLoad())},this.itemError=function(f){r.onError!==void 0&&r.onError(f)},this.resolveURL=function(f){return f=f.normalize("NFC"),c?c(f):f},this.setURLModifier=function(f){return c=f,this},this.addHandler=function(f,h){return u.push(f,h),this},this.removeHandler=function(f){let h=u.indexOf(f);return h!==-1&&u.splice(h,2),this},this.getHandler=function(f){for(let h=0,l=u.length;h<l;h+=2){let d=u[h],p=u[h+1];if(d.global&&(d.lastIndex=0),d.test(f))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Bd=new g0,b0=class{constructor(t){this.manager=t!==void 0?t:Bd,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let i=this;return new Promise(function(r,o){i.load(t,r,e,o)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};b0.DEFAULT_MATERIAL_NAME="__DEFAULT";var Dh="\\[\\]\\.:\\/",jg=new RegExp("["+Dh+"]","g"),Fh="[^"+Dh+"]",Yg="[^"+Dh.replace("\\.","")+"]",Zg=/((?:WC+[\/:])*)/.source.replace("WC",Fh),Jg=/(WCOD+)?/.source.replace("WCOD",Yg),Kg=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",Fh),$g=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",Fh),Qg=new RegExp("^"+Zg+Jg+Kg+$g+"$"),tb=["material","materials","bones","map"],Sh=class{constructor(t,e,i){let r=i||Ue.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,r)}getValue(t,e){this.bind();let i=this._targetGroup.nCachedObjects_,r=this._bindings[i];r!==void 0&&r.getValue(t,e)}setValue(t,e){let i=this._bindings;for(let r=this._targetGroup.nCachedObjects_,o=i.length;r!==o;++r)i[r].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,i=t.length;e!==i;++e)t[e].unbind()}},Ue=class n{constructor(t,e,i){this.path=e,this.parsedPath=i||n.parseTrackName(e),this.node=n.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,i){return t&&t.isAnimationObjectGroup?new n.Composite(t,e,i):new n(t,e,i)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(jg,"")}static parseTrackName(t){let e=Qg.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let i={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},r=i.nodeName&&i.nodeName.lastIndexOf(".");if(r!==void 0&&r!==-1){let o=i.nodeName.substring(r+1);tb.indexOf(o)!==-1&&(i.nodeName=i.nodeName.substring(0,r),i.objectName=o)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return i}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let i=t.skeleton.getBoneByName(e);if(i!==void 0)return i}if(t.children){let i=function(o){for(let s=0;s<o.length;s++){let a=o[s];if(a.name===e||a.uuid===e)return a;let c=i(a.children);if(c)return c}return null},r=i(t.children);if(r)return r}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)t[e++]=i[r]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let i=this.resolvedProperty;for(let r=0,o=i.length;r!==o;++r)i[r]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,i=e.objectName,r=e.propertyName,o=e.propertyIndex;if(t||(t=n.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){hn("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let u=e.objectIndex;switch(i){case"materials":if(!t.material){qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){qe("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){qe("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let f=0;f<t.length;f++)if(t[f].name===u){u=f;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){qe("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){qe("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[i]===void 0){qe("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[i]}if(u!==void 0){if(t[u]===void 0){qe("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[u]}}let s=t[r];if(s===void 0){let u=e.nodeName;qe("PropertyBinding: Trying to update property for track: "+u+"."+r+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(o!==void 0){if(r==="morphTargetInfluences"){if(!t.geometry){qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){qe("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[o]!==void 0&&(o=t.morphTargetDictionary[o])}c=this.BindingType.ArrayElement,this.resolvedProperty=s,this.propertyIndex=o}else s.fromArray!==void 0&&s.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=s):Array.isArray(s)?(c=this.BindingType.EntireArray,this.resolvedProperty=s):this.propertyName=r;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};Ue.Composite=Sh;Ue.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};Ue.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};Ue.prototype.GetterByBindingType=[Ue.prototype._getValue_direct,Ue.prototype._getValue_array,Ue.prototype._getValue_arrayElement,Ue.prototype._getValue_toArray];Ue.prototype.SetterByBindingTypeAndVersioning=[[Ue.prototype._setValue_direct,Ue.prototype._setValue_direct_setNeedsUpdate,Ue.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_array,Ue.prototype._setValue_array_setNeedsUpdate,Ue.prototype._setValue_array_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_arrayElement,Ue.prototype._setValue_arrayElement_setNeedsUpdate,Ue.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[Ue.prototype._setValue_fromArray,Ue.prototype._setValue_fromArray_setNeedsUpdate,Ue.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var NS=new Float32Array(1);var vh=class{static{this.prototype.isMatrix2=!0}constructor(t,e,i,r){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,i,r)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let i=0;i<4;i++)this.elements[i]=t[i+e];return this}set(t,e,i,r){let o=this.elements;return o[0]=t,o[2]=e,o[1]=i,o[3]=r,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?hn("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var nb=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,ib=`#ifdef USE_ALPHAHASH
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
#endif`,rb=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,ob=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,sb=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,ab=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,cb=`#ifdef USE_AOMAP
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
#endif`,lb=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,hb=`#ifdef USE_BATCHING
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
#endif`,ub=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,fb=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,db=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,pb=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,mb=`#ifdef USE_IRIDESCENCE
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
#endif`,gb=`#ifdef USE_BUMPMAP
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
#endif`,bb=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,yb=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,xb=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,Mb=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Sb=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,vb=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,_b=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,wb=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Ab=`#define PI 3.141592653589793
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
} // validated`,Tb=`vec3 transformedNormal = objectNormal;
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
#endif`,Pb=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Eb=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Cb=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,Rb=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Lb="gl_FragColor = linearToOutputTexel( gl_FragColor );",kb=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,Ib=`#ifdef USE_ENVMAP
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
#endif`,Db=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Fb=`#ifdef USE_ENVMAP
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
#endif`,Nb=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Bb=`#ifdef USE_ENVMAP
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
#endif`,Ub=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Ob=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,zb=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Vb=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,Gb=`#ifdef USE_GRADIENTMAP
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
}`,Hb=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Wb=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,qb=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Xb=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,jb=`#ifdef USE_ENVMAP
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
#endif`,Yb=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Zb=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Jb=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,Kb=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,$b=`PhysicalMaterial material;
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
#endif`,Qb=`uniform sampler2D dfgLUT;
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
}`,t3=`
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
#endif`,e3=`#if defined( RE_IndirectDiffuse )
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
#endif`,n3=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,i3=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,r3=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,o3=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,s3=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,a3=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,c3=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,l3=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,h3=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,u3=`#if defined( USE_POINTS_UV )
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
#endif`,f3=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,d3=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,p3=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,m3=`#if defined( USE_MORPHCOLORS )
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
#endif`,g3=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,b3=`#ifdef USE_MORPHTARGETS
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
#endif`,y3=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,x3=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,M3=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,S3=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,v3=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,_3=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,w3=`#ifdef USE_NORMALMAP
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
#endif`,A3=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,T3=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,P3=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,E3=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,C3=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,R3=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,L3=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,k3=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,I3=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,D3=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,F3=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,N3=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,B3=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,U3=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,O3=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,z3=`float getShadowMask() {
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
}`,V3=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,G3=`#ifdef USE_SKINNING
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
#endif`,H3=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,W3=`#ifdef USE_SKINNING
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
#endif`,q3=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,X3=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,j3=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Y3=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Z3=`#ifdef USE_TRANSMISSION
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
#endif`,J3=`#ifdef USE_TRANSMISSION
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
#endif`,K3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,$3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Q3=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,ty=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,ey=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,ny=`uniform sampler2D t2D;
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
}`,iy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,ry=`uniform float backgroundBlurriness;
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
}`,oy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,sy=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ay=`#include <common>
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
}`,cy=`#if DEPTH_PACKING == 3200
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
}`,ly=`#define DISTANCE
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
}`,hy=`#define DISTANCE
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
}`,uy=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,fy=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,dy=`uniform float scale;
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
}`,py=`uniform vec3 diffuse;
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
}`,my=`#include <common>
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
}`,gy=`uniform vec3 diffuse;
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
}`,by=`#define LAMBERT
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
}`,yy=`#define LAMBERT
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
}`,xy=`#define MATCAP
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
}`,My=`#define MATCAP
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
}`,Sy=`#define NORMAL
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
}`,vy=`#define NORMAL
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
}`,_y=`#define PHONG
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
}`,wy=`#define PHONG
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
}`,Ay=`#define STANDARD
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
}`,Ty=`#define STANDARD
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
}`,Py=`#define TOON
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
}`,Ey=`#define TOON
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
}`,Cy=`uniform float size;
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
}`,Ry=`uniform vec3 diffuse;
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
}`,Ly=`#include <common>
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
}`,ky=`uniform vec3 color;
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
}`,Iy=`uniform float rotation;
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
}`,Dy=`uniform vec3 diffuse;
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
}`,pe={alphahash_fragment:nb,alphahash_pars_fragment:ib,alphamap_fragment:rb,alphamap_pars_fragment:ob,alphatest_fragment:sb,alphatest_pars_fragment:ab,aomap_fragment:cb,aomap_pars_fragment:lb,batching_pars_vertex:hb,batching_vertex:ub,begin_vertex:fb,beginnormal_vertex:db,bsdfs:pb,iridescence_fragment:mb,bumpmap_pars_fragment:gb,clipping_planes_fragment:bb,clipping_planes_pars_fragment:yb,clipping_planes_pars_vertex:xb,clipping_planes_vertex:Mb,color_fragment:Sb,color_pars_fragment:vb,color_pars_vertex:_b,color_vertex:wb,common:Ab,defaultnormal_vertex:Tb,displacementmap_pars_vertex:Pb,displacementmap_vertex:Eb,emissivemap_fragment:Cb,emissivemap_pars_fragment:Rb,colorspace_fragment:Lb,colorspace_pars_fragment:kb,envmap_fragment:Ib,envmap_common_pars_fragment:Db,envmap_pars_fragment:Fb,envmap_pars_vertex:Nb,envmap_physical_pars_fragment:jb,envmap_vertex:Bb,fog_vertex:Ub,fog_pars_vertex:Ob,fog_fragment:zb,fog_pars_fragment:Vb,gradientmap_pars_fragment:Gb,lightmap_pars_fragment:Hb,lights_lambert_fragment:Wb,lights_lambert_pars_fragment:qb,lights_pars_begin:Xb,lights_toon_fragment:Yb,lights_toon_pars_fragment:Zb,lights_phong_fragment:Jb,lights_phong_pars_fragment:Kb,lights_physical_fragment:$b,lights_physical_pars_fragment:Qb,lights_fragment_begin:t3,lights_fragment_maps:e3,lights_fragment_end:n3,lightprobes_pars_fragment:i3,logdepthbuf_fragment:r3,logdepthbuf_pars_fragment:o3,logdepthbuf_pars_vertex:s3,logdepthbuf_vertex:a3,map_fragment:c3,map_pars_fragment:l3,map_particle_fragment:h3,map_particle_pars_fragment:u3,metalnessmap_fragment:f3,metalnessmap_pars_fragment:d3,morphinstance_vertex:p3,morphcolor_vertex:m3,morphnormal_vertex:g3,morphtarget_pars_vertex:b3,morphtarget_vertex:y3,normal_fragment_begin:x3,normal_fragment_maps:M3,normal_pars_fragment:S3,normal_pars_vertex:v3,normal_vertex:_3,normalmap_pars_fragment:w3,clearcoat_normal_fragment_begin:A3,clearcoat_normal_fragment_maps:T3,clearcoat_pars_fragment:P3,iridescence_pars_fragment:E3,opaque_fragment:C3,packing:R3,premultiplied_alpha_fragment:L3,project_vertex:k3,dithering_fragment:I3,dithering_pars_fragment:D3,roughnessmap_fragment:F3,roughnessmap_pars_fragment:N3,shadowmap_pars_fragment:B3,shadowmap_pars_vertex:U3,shadowmap_vertex:O3,shadowmask_pars_fragment:z3,skinbase_vertex:V3,skinning_pars_vertex:G3,skinning_vertex:H3,skinnormal_vertex:W3,specularmap_fragment:q3,specularmap_pars_fragment:X3,tonemapping_fragment:j3,tonemapping_pars_fragment:Y3,transmission_fragment:Z3,transmission_pars_fragment:J3,uv_pars_fragment:K3,uv_pars_vertex:$3,uv_vertex:Q3,worldpos_vertex:ty,background_vert:ey,background_frag:ny,backgroundCube_vert:iy,backgroundCube_frag:ry,cube_vert:oy,cube_frag:sy,depth_vert:ay,depth_frag:cy,distance_vert:ly,distance_frag:hy,equirect_vert:uy,equirect_frag:fy,linedashed_vert:dy,linedashed_frag:py,meshbasic_vert:my,meshbasic_frag:gy,meshlambert_vert:by,meshlambert_frag:yy,meshmatcap_vert:xy,meshmatcap_frag:My,meshnormal_vert:Sy,meshnormal_frag:vy,meshphong_vert:_y,meshphong_frag:wy,meshphysical_vert:Ay,meshphysical_frag:Ty,meshtoon_vert:Py,meshtoon_frag:Ey,points_vert:Cy,points_frag:Ry,shadow_vert:Ly,shadow_frag:ky,sprite_vert:Iy,sprite_frag:Dy},It={common:{diffuse:{value:new gn(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new re},alphaMap:{value:null},alphaMapTransform:{value:new re},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new re}},envmap:{envMap:{value:null},envMapRotation:{value:new re},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new re}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new re}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new re},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new re},normalScale:{value:new un(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new re},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new re}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new re}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new re}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new gn(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new gn(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new re},alphaTest:{value:0},uvTransform:{value:new re}},sprite:{diffuse:{value:new gn(16777215)},opacity:{value:1},center:{value:new un(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new re},alphaMap:{value:null},alphaMapTransform:{value:new re},alphaTest:{value:0}}},Ud={basic:{uniforms:zn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.fog]),vertexShader:pe.meshbasic_vert,fragmentShader:pe.meshbasic_frag},lambert:{uniforms:zn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.fog,It.lights,{emissive:{value:new gn(0)},envMapIntensity:{value:1}}]),vertexShader:pe.meshlambert_vert,fragmentShader:pe.meshlambert_frag},phong:{uniforms:zn([It.common,It.specularmap,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.fog,It.lights,{emissive:{value:new gn(0)},specular:{value:new gn(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:pe.meshphong_vert,fragmentShader:pe.meshphong_frag},standard:{uniforms:zn([It.common,It.envmap,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.roughnessmap,It.metalnessmap,It.fog,It.lights,{emissive:{value:new gn(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:pe.meshphysical_vert,fragmentShader:pe.meshphysical_frag},toon:{uniforms:zn([It.common,It.aomap,It.lightmap,It.emissivemap,It.bumpmap,It.normalmap,It.displacementmap,It.gradientmap,It.fog,It.lights,{emissive:{value:new gn(0)}}]),vertexShader:pe.meshtoon_vert,fragmentShader:pe.meshtoon_frag},matcap:{uniforms:zn([It.common,It.bumpmap,It.normalmap,It.displacementmap,It.fog,{matcap:{value:null}}]),vertexShader:pe.meshmatcap_vert,fragmentShader:pe.meshmatcap_frag},points:{uniforms:zn([It.points,It.fog]),vertexShader:pe.points_vert,fragmentShader:pe.points_frag},dashed:{uniforms:zn([It.common,It.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:pe.linedashed_vert,fragmentShader:pe.linedashed_frag},depth:{uniforms:zn([It.common,It.displacementmap]),vertexShader:pe.depth_vert,fragmentShader:pe.depth_frag},normal:{uniforms:zn([It.common,It.bumpmap,It.normalmap,It.displacementmap,{opacity:{value:1}}]),vertexShader:pe.meshnormal_vert,fragmentShader:pe.meshnormal_frag},sprite:{uniforms:zn([It.sprite,It.fog]),vertexShader:pe.sprite_vert,fragmentShader:pe.sprite_frag},background:{uniforms:{uvTransform:{value:new re},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:pe.background_vert,fragmentShader:pe.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new re}},vertexShader:pe.backgroundCube_vert,fragmentShader:pe.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:pe.cube_vert,fragmentShader:pe.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:pe.equirect_vert,fragmentShader:pe.equirect_frag},distance:{uniforms:zn([It.common,It.displacementmap,{referencePosition:{value:new K},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:pe.distance_vert,fragmentShader:pe.distance_frag},shadow:{uniforms:zn([It.lights,It.fog,{color:{value:new gn(0)},opacity:{value:1}}]),vertexShader:pe.shadow_vert,fragmentShader:pe.shadow_frag}};Ud.physical={uniforms:zn([Ud.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new re},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new re},clearcoatNormalScale:{value:new un(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new re},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new re},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new re},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new re},sheen:{value:0},sheenColor:{value:new gn(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new re},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new re},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new re},transmissionSamplerSize:{value:new un},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new re},attenuationDistance:{value:0},attenuationColor:{value:new gn(0)},specularColor:{value:new gn(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new re},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new re},anisotropyVector:{value:new un},anisotropyMap:{value:null},anisotropyMapTransform:{value:new re}}]),vertexShader:pe.meshphysical_vert,fragmentShader:pe.meshphysical_frag};var Fy=new re;Fy.set(-1,0,0,0,1,0,0,0,1);var a7={[_h]:"LINEAR_TONE_MAPPING",[wh]:"REINHARD_TONE_MAPPING",[Ah]:"CINEON_TONE_MAPPING",[Th]:"ACES_FILMIC_TONE_MAPPING",[Eh]:"AGX_TONE_MAPPING",[Ch]:"NEUTRAL_TONE_MAPPING",[Ph]:"CUSTOM_TONE_MAPPING"};var c7=new Float32Array(16),l7=new Float32Array(9),h7=new Float32Array(4);var u7={[_h]:"Linear",[wh]:"Reinhard",[Ah]:"Cineon",[Th]:"ACESFilmic",[Eh]:"AgX",[Ch]:"Neutral",[Ph]:"Custom"};var f7={[Sd]:"SHADOWMAP_TYPE_PCF",[vd]:"SHADOWMAP_TYPE_VSM"};var d7={[Td]:"ENVMAP_MODE_REFRACTION"};var p7={[_d]:"ENVMAP_BLENDING_MULTIPLY",[wd]:"ENVMAP_BLENDING_MIX",[Ad]:"ENVMAP_BLENDING_ADD"};var Ny=new re;Ny.set(-1,0,0,0,1,0,0,0,1);var m7=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var Nh=32;var Bh={arrayStride:48,attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm16x4"},{shaderLocation:2,offset:20,format:"snorm16x4"},{shaderLocation:3,offset:28,format:"uint8x4"},{shaderLocation:4,offset:32,format:"float32x2"},{shaderLocation:5,offset:40,format:"unorm8x4"},{shaderLocation:6,offset:44,format:"unorm8x4"}]},Uh={arrayStride:32,stepMode:"instance",attributes:[{shaderLocation:0,offset:0,format:"float32x3"},{shaderLocation:1,offset:12,format:"snorm8x4"},{shaderLocation:2,offset:16,format:"snorm8x4"},{shaderLocation:3,offset:20,format:"uint8x4"},{shaderLocation:4,offset:24,format:"unorm8x4"},{shaderLocation:5,offset:28,format:"unorm8x4"}]};var x0=["pelvis","loin","chest","neck1","neck2","neck3","head","tail1","tail2","bladeL","armL","forearmL","cannonL","pasternL","hoofL","bladeR","armR","forearmR","cannonR","pasternR","hoofR","thighL","gaskinL","shankL","fetlockL","clawL","thighR","gaskinR","shankR","fetlockR","clawR"],yr=Object.fromEntries(x0.map((n,t)=>[n,t])),In={spine:[[0,.83,-.3],[0,.83,-.08],[0,.8,.16],[0,.755,.375],[0,.87,.5],[0,.995,.58],[0,1.11,.635]],tail:[[0,.835,-.465],[0,.735,-.505]],switch:1,fore:[[.055,.865,.25],[.096,.655,.41],[.092,.555,.255],[.083,.315,.272],[.082,.092,.268],[.082,.036,.296]],hind:[[.085,.785,-.325],[.112,.575,-.212],[.085,.368,-.398],[.083,.1,-.388],[.083,.036,-.358]],skull:.3,ring:[.054,.062,.088],trunk:[[-.485,.765,.035,.045,.06],[-.42,.765,.088,.098,.12],[-.3,.755,.122,.143,.165],[-.14,.735,.13,.16,.172],[.03,.72,.142,.157,.19],[.17,.71,.138,.172,.202],[.29,.705,.112,.186,.192],[.385,.7,.08,.145,.152],[.45,.7,.042,.08,.09]],neck:[[.072,.095,.125],[.057,.073,.097],[.052,.064,.088]],bone:1,muscle:1,mane:.013,upper:[1,1,1],lower:[1,1,1]},Oh=In.fore[2][1];function Qr({leg:n,deep:t,long:e,wide:i,neck:r,skull:o,bone:s,muscle:a,mane:c=In.mane,tail:u=1}){let f=_=>_<Oh?_*n:Oh*n+(_-Oh)*t,h=([_,w,A])=>[_*i,f(w),A*e],l=_=>_.map(h),[d,p,m,...b]=In.spine,[,y,g]=In.spine[3],[,x,S]=h(In.spine[3]),v=b.map(([,_,w])=>{let A=r.long*(_-y),P=r.long*(w-g),E=Math.sin(r.up),T=Math.cos(r.up);return[0,x+A*T+P*E,S+P*T-A*E]}),M=o/In.skull;return{spine:[...l([d,p,m]),...v],tail:[h(In.tail[0]),h(In.tail[1].map((_,w)=>In.tail[0][w]+u*(_-In.tail[0][w])))],switch:u,fore:l(In.fore),hind:l(In.hind),skull:o,ring:In.ring.map(_=>_*M*(1+.3*(r.girth[2]/M-1))),trunk:In.trunk.map(([_,w,A,P,E])=>[_*e,f(w),A*i,P*t,E*t]),neck:In.neck.map((_,w)=>_.map(A=>A*r.girth[w])),bone:s,muscle:a,mane:c,upper:[i,t,e],lower:[s,n,s]}}var By={"White-tailed deer":{male:Qr({leg:1.1,deep:1.14,long:1.12,wide:1.14,neck:{long:1.05,up:-.1,girth:[1.35,1.5,1.35]},skull:.325,bone:1.12,muscle:1.16}),female:In,fawn:Qr({leg:.66,deep:.47,long:.5,wide:.52,neck:{long:.52,up:.05,girth:[.5,.52,.56]},skull:.19,bone:.62,muscle:.5})},"Red deer":{male:Qr({leg:1.34,deep:1.42,long:1.36,wide:1.38,neck:{long:1.26,up:-.06,girth:[2.1,2.45,2.1]},skull:.45,bone:1.36,muscle:1.42,mane:.085,tail:.6}),female:Qr({leg:1.24,deep:1.22,long:1.22,wide:1.15,neck:{long:1.28,up:.04,girth:[1.12,1.15,1.15]},skull:.39,bone:1.2,muscle:1.14,tail:.6}),fawn:Qr({leg:.9,deep:.66,long:.68,wide:.66,neck:{long:.72,up:.04,girth:[.68,.7,.74]},skull:.25,bone:.8,muscle:.66,tail:.6})},"Fallow deer":{male:Qr({leg:.96,deep:1.06,long:1.02,wide:1.08,neck:{long:.95,up:-.06,girth:[1.25,1.35,1.2]},skull:.285,bone:.98,muscle:1.1}),female:Qr({leg:.86,deep:.92,long:.9,wide:.92,neck:{long:.92,up:0,girth:[.9,.92,.92]},skull:.255,bone:.86,muscle:.92}),fawn:Qr({leg:.58,deep:.43,long:.46,wide:.46,neck:{long:.48,up:.05,girth:[.46,.48,.5]},skull:.17,bone:.54,muscle:.45})}},Od=new Map;function Jn(n){let t=`${n.kind} ${n.role}`,e=Od.get(t);return e||(e=Uy(n,By[n.kind][n.role]),Od.set(t,e)),e}function Uy(n,t){let e={},[i,r,o,s,a,c,u]=t.spine;Object.assign(e,{pelvis:i,loin:r,chest:o,neck1:s,neck2:a,neck3:c,head:u,tail1:t.tail[0],tail2:t.tail[1]});for(let[p,m]of[["L",1],["R",-1]]){let b=(y,g)=>y.forEach((x,S)=>{let[v,M,_]=g[S];e[x+p]=[m*v,M,_]});b(["blade","arm","forearm","cannon","pastern","hoof"],t.fore),b(["thigh","gaskin","shank","fetlock","claw"],t.hind)}let[f,h,l]=t.ring,d=t.skull;return{animal:n,build:t,at:e,skull:d,ring:{middle:[0,-.09*d,-.06*d],axis:[0,.78,.626],wide:f,nape:h,throat:l}}}var eo={fur:0,horn:1,antler:2,gland:3},to=(n,t=0,e=1)=>Math.min(e,Math.max(t,n)),Oy=(n,t,e,i,r)=>t+.5*r*(e-n+r*(2*n-5*t+4*e-i+r*(3*(t-e)+i-n))),M0=31,Ts=class{data;limbs=[];owner;reach;constructor(t,e=3){let i=[],r=[],o=t.flatMap(s=>s.pair?[s,zy(s)]:[s]);for(let s of[...o.filter(a=>!a.carve),...o.filter(a=>a.carve)]){let a=s.stations,c=a.length-1,u=r.length,f=typeof s.joint=="string"?[s.joint]:s.joint,h=p=>{let m=Math.min(c-1,Math.floor(p)),b=p-m,y=g=>a[to(m+g,0,c)];return y(0).map((g,x)=>{let S=Oy(y(-1)[x],y(0)[x],y(1)[x],y(2)[x],b);return x<3?S:Math.max(5e-4,S)})},l=c*(c>1?e*(s.swept?2:1):1),d=p=>{let m=h(Math.max(0,p-1)*c/l),b=h(Math.min(l,p+1)*c/l),y=[0,1,2].map(x=>b[x]-m[x]),g=Math.hypot(...y)||1e-6;return y.map(x=>x/g)};for(let p=0;p<l;p++){let m=h(p*c/l),b=h((p+1)*c/l),y=[b[0]-m[0],b[1]-m[1],b[2]-m[2]],g=Math.hypot(...y)||1e-6,x=y.map(P=>P/g),S=s.side??[1,0,0],v=S[0]*x[0]+S[1]*x[1]+S[2]*x[2],M=S.map((P,E)=>P-v*x[E]),_=Math.hypot(...M),w=M.map(P=>P/_),A=[x[1]*w[2]-x[2]*w[1],x[2]*w[0]-x[0]*w[2],x[0]*w[1]-x[1]*w[0]];i.push(m[0],m[1],m[2],y[0],y[1],y[2],...w,...A,...x,m[3],m[4],m[5],b[3],b[4],b[5],p*c/l,(p+1)*c/l,1/(g*g),s.swept?1+(p===0?1:0)+(p===l-1?2:0):0,...d(p),...d(p+1)),r.push(this.limbs.length)}this.limbs.push({tube:s,first:u,last:r.length,blend:s.blend??.02,soft:s.soft??.015,joints:a.map((p,m)=>yr[f[Math.min(m,f.length-1)]])})}this.data=new Float32Array(i),this.owner=new Int32Array(r),this.reach=new Float32Array(r.length);for(let s=0;s<r.length;s++){let a=s*M0,c=this.data;this.reach[s]=.5/Math.sqrt(c[a+23])+Math.max(c[a+15],c[a+16],c[a+17],c[a+18],c[a+19],c[a+20])}}near(t,e,i,r){let{data:o,reach:s,limbs:a}=this,c=[];for(let u of a)for(let f=u.first;f<u.last;f++){let h=f*M0,l=t-o[h]-.5*o[h+3],d=e-o[h+1]-.5*o[h+4],p=i-o[h+2]-.5*o[h+5],m=r+u.blend+s[f];l*l+d*d+p*p<m*m&&c.push(f)}return c}along=0;elsewhere=!1;piece(t,e,i,r,o=!1){let s=this.data,a=t*M0,c=e-s[a],u=i-s[a+1],f=r-s[a+2],h=(c*s[a+3]+u*s[a+4]+f*s[a+5])*s[a+23],l=!1;this.elsewhere=!1;let d=s[a+24];if(d){let L=c*s[a+25]+u*s[a+26]+f*s[a+27],k=(s[a+3]-c)*s[a+28]+(s[a+4]-u)*s[a+29]+(s[a+5]-f)*s[a+30];if(l=L>=0&&k>=0,l?h=L/(L+k||1):this.elsewhere=L<0?!(d-1&1):!(d-1&2),o&&this.elsewhere)return 9}h=to(h);let p=c-h*s[a+3],m=u-h*s[a+4],b=f-h*s[a+5],y=p*s[a+6]+m*s[a+7]+b*s[a+8],g=p*s[a+9]+m*s[a+10]+b*s[a+11],x=l?0:p*s[a+12]+m*s[a+13]+b*s[a+14],S=s[a+15]+h*(s[a+18]-s[a+15]),v=g>0?16:17,M=s[a+v]+h*(s[a+v+3]-s[a+v]),_=Math.min(S,.5*(s[a+16]+s[a+17]+h*(s[a+19]+s[a+20]-s[a+16]-s[a+17])));this.along=s[a+21]+h*(s[a+22]-s[a+21]);let w=y/S,A=g/M,P=x/_,E=Math.sqrt(w*w+A*A+P*P);if(E<1e-4)return-Math.min(S,M);let T=w/S,C=A/M,R=P/_;return E*(E-1)/Math.sqrt(T*T+C*C+R*R)}tube={d:9,u:0,piece:0,next:0};nearest(t,e,i,r,o){let{owner:s,tube:a}=this,c=s[t[e]],u=!1;for(a.d=9,a.u=0,a.piece=t[e];e<t.length&&s[t[e]]===c;e++){let f=this.piece(t[e],i,r,o,u),h=!this.elsewhere;(h===u?f>=a.d:u)||(u=h,a.d=f,a.u=this.along,a.piece=t[e])}return a.next=e,a}distance(t,e,i,r){let o=9;for(let s=0;s<r.length;){let a=this.limbs[this.owner[r[s]]],{d:c,next:u}=this.nearest(r,s,t,e,i);s=u;let f=a.blend,h=a.tube.carve?o+c:o-c,l=Math.max(0,f-Math.abs(h))/f,d=l*l*f*.25;o=a.tube.carve?Math.max(o,-c)+d:Math.min(o,c)-d}return o}owners(t,e,i,r){let{data:o}=this,s=[];for(let b=0;b<r.length;){let y=this.limbs[this.owner[r[b]]],{d:g,u:x,piece:S,next:v}=this.nearest(r,b,t,e,i);b=v,!y.tube.carve&&!y.tube.relief&&s.push({d:g,u:x,limb:y,piece:S})}let a=Math.min(...s.map(({d:b})=>b)),c=new Float32Array(x0.length),u=[0,0,0],f=0,h=0,l=0,d=s[0];for(let b of s){let{limb:y,d:g,u:x,piece:S}=b,{tube:v}=y;g===a&&(d=b);let M=Math.exp((a-g)/.06);if(M>.004)for(let E=0;E<3;E++)u[E]+=M*(v.flow?.[E]??(v.lay??1)*o[S*M0+12+E]);let _=Math.exp((a-g)/y.soft);if(_<.004)continue;let w=Math.min(y.joints.length-2,Math.floor(x)),A=x-w,P=A*A*(3-2*A);c[y.joints[w]]+=_*(1-P),c[y.joints[w+1]]+=_*P,f+=_*(v.fur??.012),h+=_*(v.breath??0),l+=_}let p=[...c.keys()].sort((b,y)=>c[y]-c[b]).slice(0,4),m=p.reduce((b,y)=>b+c[y],0);return{joints:p,weights:p.map(b=>c[b]/m),lay:u,fur:f/l,breath:h/l,skin:eo[d.limb.tube.skin??"fur"]}}},zh=n=>n.replace(/[LR]$/,t=>t==="L"?"R":"L"),zy=n=>({...n,joint:typeof n.joint=="string"?zh(n.joint):n.joint.map(zh),stations:n.stations.map(([t,...e])=>[-t,...e]),...n.side?{side:[n.side[0],-n.side[1],-n.side[2]]}:{},...n.flow?{flow:[-n.flow[0],n.flow[1],n.flow[2]]}:{}}),Vh=x0.map(n=>yr[zh(n)]),Vy=.16,Da=class{room=4096;view=new DataView(new ArrayBuffer(this.room*40));indices=[];count=0;add(t){if(this.count===this.room){let c=new Uint8Array(this.view.buffer);this.room*=2;let u=new Uint8Array(this.room*40);u.set(c),this.view=new DataView(u.buffer)}let{view:e}=this,i=this.count*40,r=(c,u)=>e.setInt16(c,Math.round(32767*to(u,-1)),!0),o=(c,u)=>e.setInt8(c,Math.round(127*to(u,-1))),s=(c,u)=>e.setUint8(c,Math.round(255*to(u)));for(let[c,u]of t.p.entries())e.setFloat32(i+4*c,u,!0);for(let[c,u]of t.n.entries())r(i+12+2*c,u);r(i+18,t.breath??0);for(let[c,u]of(t.lay??[0,-1,0]).entries())o(i+20+c,u);o(i+23,(t.fur??0)/Vy);let a=255;for(let c=0;c<4;c++){e.setUint8(i+24+c,t.joints[c]??0);let u=c===0?0:Math.round(255*(t.weights[c]??0));a-=u,c&&e.setUint8(i+28+c,u)}return e.setUint8(i+28,a),e.setUint8(i+32,t.skin),s(i+33,t.shade??1),s(i+34,t.thin??0),s(i+35,t.spare??0),e.setFloat32(i+36,t.own??0,!0),this.count++}face(...t){this.indices.push(...t)}done(){return{vertices:this.view.buffer.slice(0,this.count*40),indices:new Uint32Array(this.indices)}}};function Gh(n,t,e,i){let[r,o,s]=t.cell,a=t.min[0]<=0,c=a?-.5*r:t.min[0],[,u,f]=t.min,h=Math.ceil((t.max[0]-c)/r)+1,l=Math.ceil((t.max[1]-u)/o)+1,d=Math.ceil((t.max[2]-f)/s)+1,p=.4*Math.min(r,s),m=new Float32Array(h*l*d).fill(1),b=(E,T,C)=>E+h*(T+l*C),y=6,g=Math.ceil((h-1)/y),x=Math.ceil((l-1)/y),S=Math.ceil((d-1)/y),v=[],M=.5*y*Math.hypot(r,o,s);for(let E=0;E<S;E++)for(let T=0;T<x;T++)for(let C=0;C<g;C++){let R=c+(C+.5)*y*r,L=u+(T+.5)*y*o,k=f+(E+.5)*y*s,I=n.near(R,L,k,M+.03),D=I.length?n.distance(R,L,k,I):9,N=Math.abs(D)>2.2*M+.01;if(v.push(N?void 0:I),!(N&&D>0))for(let B=E*y;B<=Math.min(d-1,(E+1)*y);B++)for(let F=T*y;F<=Math.min(l-1,(T+1)*y);F++)for(let O=C*y;O<=Math.min(h-1,(C+1)*y);O++){let V=b(O,F,B);N?m[V]=-1:m[V]===1&&(m[V]=n.distance(c+O*r,u+F*o,f+B*s,I)-p)}}let _=(E,T,C,R,L)=>{let I=(B,F,O)=>n.distance(B-.01*L[0],F-.01*L[1],O-.01*L[2],R),D=[I(E+.03,T,C)-I(E-.03,T,C),I(E,T+.03,C)-I(E,T-.03,C),I(E,T,C+.03)-I(E,T,C-.03)],N=Math.hypot(...D)||1;return[D[0]/N,D[1]/N,D[2]/N]},w=new Map,A=(E,T,C)=>{let R=b(E,T,C),L=w.get(R);if(L)return L;let k=v[Math.floor(E/y)+g*(Math.floor(T/y)+x*Math.floor(C/y))]??[],I=0,D=0,N=0,B=0;for(let H=0;H<12;H++){let X=H>>2,tt=H&1,Q=H>>1&1,ot=X===0?[0,tt,Q]:X===1?[tt,0,Q]:[tt,Q,0],_t=m[b(E+ot[0],T+ot[1],C+ot[2])],bt=m[b(E+ot[0]+ +(X===0),T+ot[1]+ +(X===1),C+ot[2]+ +(X===2))];if(_t<0==bt<0)continue;let St=_t/(_t-bt);I+=ot[0]+(X===0?St:0),D+=ot[1]+(X===1?St:0),N+=ot[2]+(X===2?St:0),B++}I=c+(E+I/B)*r,D=u+(T+D/B)*o,N=f+(C+N/B)*s;let F=a&&E===0;F&&(I=0);let O=[0,1,0];for(let H=0;H<2;H++){let tt=n.distance(I,D,N,k),Q=F?0:n.distance(I+8e-4,D,N,k)-n.distance(I-8e-4,D,N,k),ot=n.distance(I,D+8e-4,N,k)-n.distance(I,D-8e-4,N,k),_t=n.distance(I,D,N+8e-4,k)-n.distance(I,D,N-8e-4,k),bt=Math.hypot(Q,ot,_t)||1;if(O=[Q/bt,ot/bt,_t/bt],H)break;let St=to(tt*2*8e-4/bt,-.7*o,.7*o);F||(I-=St*O[0]),D-=St*O[1],N-=St*O[2]}let V=n.owners(I,D,N,k),Y=H=>to(n.distance(I+H*O[0],D+H*O[1],N+H*O[2],k)/H),$=to(.35*Y(.012)+.35*Y(.03)+.3*Y(.06)),J=V.lay[0]*O[0]+V.lay[1]*O[1]+V.lay[2]*O[2],ct=V.lay.map((H,X)=>H-J*O[X]),yt=Math.hypot(...ct)||1,xt=ct.map(H=>H/yt),Ct=[I,D,N],{skin:zt,fur:nt,breath:gt}=V,U={shade:$,skin:zt,fur:nt,breath:gt,...i?.(Ct,_(I,D,N,k,O),nt)},G=e.add({...U,p:Ct,n:O,lay:xt,joints:V.joints,weights:V.weights}),W=F?G:e.add({...U,p:[-I,D,N],n:[-O[0],O[1],O[2]],lay:[-xt[0],xt[1],xt[2]],joints:V.joints.map(H=>Vh[H]),weights:V.weights}),et={left:G,right:W,p:Ct};return w.set(R,et),et},P=E=>t.keep?.(...E)??1;for(let E=0;E<d-1;E++)for(let T=0;T<l-1;T++)for(let C=0;C<h-1;C++){let R=m[b(C,T,E)]<0;for(let L=0;L<3;L++){let k=m[b(C+ +(L===0),T+ +(L===1),E+ +(L===2))]<0;if(R===k)continue;let[I,D]=L===0?[[0,1,0],[0,0,1]]:L===1?[[0,0,1],[1,0,0]]:[[1,0,0],[0,1,0]];if(C<I[0]+D[0]||T<I[1]+D[1]||E<I[2]+D[2])continue;let N=[[0,0],[1,0],[1,1],[0,1]].map(([J,ct])=>A(C-J*I[0]-ct*D[0],T-J*I[1]-ct*D[1],E-J*I[2]-ct*D[2]));if(N.every(({p:J})=>P(J)<=0))continue;R||N.reverse();let[B,F,O,V]=N,Y=(J,ct)=>(J[0]-ct[0])**2+(J[1]-ct[1])**2+(J[2]-ct[2])**2,$=Y(B.p,O.p)<Y(F.p,V.p)?[B,F,O,B,O,V]:[F,O,V,F,V,B];e.face(...$.map(J=>J.left)),e.face(...$.reverse().map(J=>J.right))}}}function zd(n,t,e){let i=t[0].length,r=(c,u)=>[c[0]-u[0],c[1]-u[1],c[2]-u[2]],o=c=>{let u=Math.hypot(...c);return u>1e-12?[c[0]/u,c[1]/u,c[2]/u]:void 0},s=[0,-1,0],a=t.map((c,u)=>{let f=c.map((h,l)=>{let d=r(c[(l+1)%i],c[(l+i-1)%i]),p=r(t[Math.min(t.length-1,u+1)][l],t[Math.max(0,u-1)][l]);return o([d[1]*p[2]-d[2]*p[1],d[2]*p[0]-d[0]*p[2],d[0]*p[1]-d[1]*p[0]])});return s=o(f.reduce((h,l)=>l?[h[0]+l[0],h[1]+l[1],h[2]+l[2]]:h,[0,0,0]))??s,c.map((h,l)=>n.add({...e(u,l),p:h,n:f[l]??s}))});for(let c=0;c+1<t.length;c++)for(let u=0;u<i;u++){let f=(u+1)%i,[h,l,d,p]=[a[c][u],a[c][f],a[c+1][f],a[c+1][u]];n.face(h,l,d,h,d,p)}}var Gy={"White-tailed deer":{beam:[[0,0,0],[1.6,4,-2.6],[6,8.6,-6],[12.5,12.6,-7],[18.3,16,-3],[21.4,18.6,4],[20.8,20.6,11.5],[17,22,18],[12,23.2,22.5]],radius:[[0,1.95],[.06,1.75],[.3,1.6],[.6,1.3],[.85,.85],[1,.16]],plane:[0,1,.2],tines:[{at:.38,to:[-1.5,21,-1.5],bow:[.8,0,-1.6],from:.18,thick:.62},{at:.075,to:[-.6,10,2.6],bow:[.5,0,.9],from:.3,thick:.5},{at:.58,to:[-2.6,18,.5],bow:[1,0,-1.3],from:.42,thick:.62},{at:.77,to:[-3,10.5,1.5],bow:[.8,0,-.6],from:.68,thick:.62}],pitch:.4,foot:[.025,.058,.046]},"Red deer":{beam:[[0,0,0],[3,6.5,-5],[9,17,-13],[17,30,-19],[25,44,-21],[31,58,-18.5],[34,70,-14],[34.5,81,-10]],radius:[[0,3.3],[.05,2.8],[.35,2.25],[.7,1.95],[.84,2.1],[.93,1.2],[1,.2]],plane:[0,0,1],tines:[{at:.03,to:[5,9,29],bow:[2.5,-5.5,0],from:.18,thick:.56},{at:.46,to:[6,9,24],bow:[2,-4,0],from:.3,thick:.5},{at:.83,to:[-9,17,-7],bow:[1,0,-3],from:.42,thick:.62},{at:.13,to:[6.5,9.5,23],bow:[2.5,-4.5,0],from:.55,thick:.46},{at:.85,to:[6,15,10],bow:[2,-1.5,1],from:.66,thick:.6},{at:.88,to:[8,13,-8],bow:[2,-2,-1],from:.78,thick:.56},{at:.9,to:[-8,13,6],bow:[-1,-1.5,1],from:.9,thick:.52}],pitch:.33,foot:[.026,.056,.048]},"Fallow deer":{beam:[[0,0,0],[2.2,4.5,-4.6],[6.8,11.5,-10.8],[12.6,20,-15.2],[17.6,28.5,-16.4],[20.8,37,-14.6],[22.4,45,-10.8],[22.6,52,-6]],radius:[[0,2.1],[.06,1.75],[.35,1.45],[.55,1.05],[.9,.7],[1,.3]],palm:[[0,0],[.42,0],[.58,2.8],[.75,5],[.87,5.3],[.94,4.6],[.98,3],[1,.8]],plane:[.25,0,1],tines:[{at:.035,to:[2,6,15],bow:[1,-3,0],from:.18,thick:.55},{at:.4,to:[3,6.5,12.5],bow:[1,-2.5,0],from:.32,thick:.52},{at:.55,to:[.4,-3.2,-8],bow:[0,1.2,0],from:.5,thick:.62,flat:1.7},{at:.66,to:[.5,-.4,-7.5],bow:[0,-.7,0],from:.58,thick:.66,flat:2.1},{at:.75,to:[.3,1.8,-7.4],bow:[0,-.8,0],from:.66,thick:.7,flat:2.2},{at:.83,to:[.2,3.8,-7],bow:[0,-.7,0],from:.74,thick:.74,flat:2.2},{at:.9,to:[0,5.8,-5.5],bow:[0,-.5,-.3],from:.8,thick:.9,flat:2.1},{at:.95,to:[-.2,7,-1.5],bow:[0,0,.4],from:.86,thick:.9,flat:2},{at:.93,to:[-.4,5.5,4.2],bow:[0,0,.5],from:.92,thick:.9,flat:1.9}],pitch:.34,foot:[.0235,.058,.055]}},{PI:Vd,abs:Hy,cos:Hh,exp:Fa,max:Sr,min:S0,sin:Mr}=Math,Na=(n,t,e)=>n+(t-n)*e,Ki=(n,t,e)=>{let i=S0(1,Sr(0,(e-n)/(t-n)));return i*i*(3-2*i)},Ba=([n,t,e])=>new K(n,t,e),v0=n=>new La(n,!1,"centripetal");function Gd(n,t){let e=n.findIndex(([c])=>c>=t),i=e<0?n.length-1:Sr(1,e),[r,o]=n[i-1],[s,a]=n[i];return Na(o,a,S0(1,Sr(0,(t-r)/(s-r))))}function Ua(n,t,e){let i=Mr(n*127.1+t*311.7+e*74.7)*43758.5453;return i-Math.floor(i)}var Hd=(n,t,e,i)=>1+i*(2*Ua(n,t,e)-1),Wy=n=>Ki(.08,.4,n);function qy({beam:n},t,e,i){let r=Na(.2,1,Ki(.02,.95,t)),o=1.5*r*(Ua(e,i,20)-.5),s=v0(n.map(Ba)).getLength(),a=1-Wy(t);return v0(n.map((c,u)=>{let f=u/(n.length-1),h=o*f**2,l=new K(.3,.92,.24*f).multiplyScalar(.8*s*f);return Ba(c).lerp(l,a).multiplyScalar(r*Hd(e,i,0,.05)).add(new K(h,0,-h))}))}var Xy=({from:n},t,e,i,r)=>Ki(n-.04,n+.3,e)*Hd(i,r,t+1,.16);function jy(n,t,e,i){let{radius:r,palm:o,plane:s,tines:a}=n,c=Na(.42,1,Ki(0,1,t)),u=Ki(.42,.95,t),f=qy(n,t,e,i),h=f.getLength(),l=x=>c*Gd(r,x),d=x=>o?u*Gd(o,x):0,p=l(.06),m=a.map((x,S)=>Xy(x,S,t,e,i)),b=x=>m[x]>=.06&&(x<=2||Ua(e,i,x+40)>=.12),y=x=>a.reduce((S,{at:v,flat:M},_)=>S+(b(_)&&!M?.2*m[_]*Fa(-(((x-v)*h/(1.6*p))**2)):0),1+.05*Mr(.8*x*h+40*Ua(e,i,30))*Ki(0,.1,x)),g=[{part:"stalk",start:-4,pale:0,plane:new K(0,0,1),curve:v0([new K(-.6,-3.4,1.4),new K(-.3,-1.6,.6),new K(0,.15,0)]),size:x=>[Na(1.02,.86,x)*p,Na(1.02,.86,x)*p]},{part:"beam",start:0,pale:0,plane:Ba(s),curve:f,size:x=>[l(x)*y(x)+d(x),l(x)*y(x)]}];return a.forEach(({at:x,to:S,bow:v,thick:M,flat:_=0},w)=>{if(!b(w))return;let A=m[w],P=Ba(S).multiplyScalar(A),E=Ba(v).multiplyScalar(A),T=l(x),C=f.getPointAt(x).addScaledVector(P.clone().normalize(),(_?.55:.72)*d(x)),R=(I,D)=>C.clone().addScaledVector(P,I).addScaledVector(E,D),L=Sr(.35,M*T*(.6+.4*A)),k=P.length();g.push({part:"tine",start:x*h,pale:Ki(.6,1,x),flat:_>0,curve:v0([C,R(.36,1),R(.72,.75),R(1,0)]),plane:_?f.getTangentAt(x):Hy(S[2])>S[1]?new K(1,0,0):new K(0,0,1),size:I=>{let D=_?1:1+.75*Fa(-Sr(0,I*k-.6*T)/(.55*T)),N=L*D*(.08+.92*(1-I)**.62);return[N+u*_*A*(1-Ki(0,.85,I)),N]}})}),g}function Yy(n,{pitch:t,foot:e},i){let{at:{head:r},skull:o}=Jn(n),s=o/.3,a=Hh(t),c=Mr(t),u=({x:h,y:l,z:d})=>[i*h,l*a+d*c,d*a-l*c];return{turn:u,place:h=>{let[l,d,p]=u(h);return[i*e[0]*s+l/100,r[1]+e[1]*s+d/100,r[2]+e[2]*s+p/100]}}}function Wd(n,t,e,i,r){if(t<=0)return;let o=Gy[n.kind],s=[24,14,7,5][i],a=[.55,1.1,2.4,5][i];for(let c of[1,-1]){let{turn:u,place:f}=Yy(n,o,c);for(let{part:h,curve:l,size:d,plane:p,start:m,pale:b,flat:y}of jy(o,t,e,c)){let g=l.getLength(),x=Sr(3,Math.round(g/a)),S=h==="stalk",v=h==="beam",M=Array.from({length:x+1},(k,I)=>I/x);v&&i<2&&M.splice(1,1,...[.15,.35,.6,.85,1.15].map(k=>k/g));let _=M.map(k=>{let I=l.getPointAt(k),D=l.getTangentAt(k),N=k*g,[B,F]=d(k),O=p.clone().addScaledVector(D,-p.dot(D)).normalize(),V=D.clone().cross(O),Y=Sr(0,k-.1/g),$=S0(1,k+.1/g),[J,ct]=d(Y),[yt,xt]=d($),Ct=($-Y)*g,zt=v?.24*Fa(-(((N-.6)/.45)**2)):0;return Array.from({length:s+1},(nt,gt)=>{let U=2*Vd*gt/s,G=Hh(U),W=Mr(U),et=zt*(.55+.9*Ua(e,3*c,gt%s)),H=S?0:.05*(1-Ki(.45,.85,k))*(Mr(5*U+2.4*Mr(.23*N+9*e))+.5*Mr(3*U-1.7*Mr(.31*N+4*e))),X=1+et+H*(B>2*F?.3:1),tt=(G*G*(yt-J)+W*W*(xt-ct))/Ct-2*F*et*(N-.6)/.45**2;return r.add({p:f(I.clone().addScaledVector(O,B*X*G).addScaledVector(V,F*X*W)),n:u(O.clone().multiplyScalar(G/B).addScaledVector(V,W/F).normalize().addScaledVector(D,-Sr(-1.5,S0(1.5,tt))).normalize()),lay:u(D),joints:[yr.head],weights:[1],fur:0,skin:eo.antler,shade:1-(v?.4*Fa(-2*N):S||y?0:.45*Fa(-N/1.6)),thin:gt/s,spare:Sr(b,Ki(v?.6:.35,1,k)),own:(m+N)/100})})}),w=(k,I,D)=>r.face(...c>0?[k,I,D]:[k,D,I]);for(let k=0;k+1<_.length;k++)for(let I=0;I<s;I++){let[D,N,B,F]=[_[k][I],_[k][I+1],_[k+1][I],_[k+1][I+1]];w(D,N,B),w(N,F,B)}let[A,...P]=_.at(-1);for(let k=0;k+2<s;k++)w(A,P[k],P[k+1]);if(!v)continue;let E=l.getTangentAt(0).negate(),[T]=d(0),C=p.clone().addScaledVector(E,-p.dot(E)).normalize(),R=C.clone().cross(E),L=Array.from({length:s},(k,I)=>{let D=2*Vd*I/s;return r.add({p:f(C.clone().multiplyScalar(1.1*T*Hh(D)).addScaledVector(R,1.1*T*Mr(D))),n:u(E),lay:u(C),joints:[yr.head],weights:[1],fur:0,skin:eo.antler,shade:.5,thin:I/s,spare:0,own:0})});for(let k=1;k+1<s;k++)w(L[0],L[k+1],L[k])}}}var Tn=(n,t,e)=>[n[0]+e*(t[0]-n[0]),n[1]+e*(t[1]-n[1]),n[2]+e*(t[2]-n[2])],$i=[0,-1,-.12],Zy=[0,-.12,-1];function Wh(n){let{build:{trunk:t}}=Jn(n);return e=>{let i=t.findIndex(([l])=>l>e),r=i<0?t.length-2:Math.max(0,i-1),o=t[r],s=t[r+1],a=Math.min(1,Math.max(0,(e-o[0])/(s[0]-o[0]))),[,c,u,f,h]=o.map((l,d)=>l+a*(s[d]-l));return{middle:c,half:u,above:f,below:h}}}function _0(n){let{at:t,ring:e,skull:i,build:{trunk:r,neck:o,bone:s,muscle:a,mane:c,switch:u,upper:f,lower:h}}=Jn(n),[l,d,p]=f,m=(I,D,N,B)=>{let F=t[I],O=/^(cannon|pastern|hoof|shank|fetlock|claw)/.test(I)?h:f;return[F[0]+O[0]*D,F[1]+O[1]*N,F[2]+O[2]*B]},b=([I,D,N],B,F=B,O=F)=>[I,D,N,a*B,a*F,a*O],y=([I,D,N],B,F=B,O=F)=>[I,D,N,s*B,s*F,s*O],g=([I,D,N],[B,F,O])=>[I,D,N,B,F,O],[x,S,v]=e.middle,M=[t.head[0]+x,t.head[1]+S,t.head[2]+v],_=[0,M[1]+i/6*e.axis[1],M[2]+i/6*e.axis[2]],w=.7,A=Wh(n),P=(I,D,N)=>{let{middle:B,half:F,above:O,below:V}=A(I),Y=D*Math.PI/2;return[(F-N)*Math.cos(Y),B+((D>0?O:V)-N)*Math.sin(Y),I]},E=[{joint:["pelvis","pelvis","pelvis","loin","loin","chest","chest","chest","chest"],lay:-1,soft:.05,breath:.5,fur:.014,stations:r.map(([I,D,N,B,F])=>[0,D,I,N,B,F])},{joint:["chest","neck1","neck2","neck3","head","head"],lay:-1,blend:.08,soft:.05,fur:c,swept:!0,stations:[g(Tn(t.chest,t.neck1,.55),[1.02*o[0][0],1.05*o[0][1],o[0][2]]),g(t.neck1,o[0]),g(t.neck2,o[1]),g(Tn(t.neck2,M,.55),o[2]),g(M,[e.wide,e.nape,e.throat]),g(_,[w*e.wide,w*e.nape,w*e.throat])]},{joint:["tail1","tail1","tail2","tail2","tail2"],blend:.035,fur:.07*u,stations:[b(m("tail1",0,.005,.03),.032,.024,.022),b(Tn(t.tail1,t.tail2,.5),.034,.015,.017),b(t.tail2,.042,.013,.016),b(m("tail2",0,-.085*u,-.012),.042,.012,.014),b(m("tail2",0,-.165*u,-.016),.013,.007,.007)]},{joint:["pelvis","loin","loin","chest","chest"],relief:!0,blend:.04,stations:[-.32,-.18,0,.16,.29].map(I=>{let[,D]=P(p*I,1,.012*s);return y([0,D,p*I],.012)})}],T=Array.from({length:9},(I,D)=>{let N=(.205-.036*D)*p;return{pair:!0,joint:"chest",relief:!0,blend:.012,stations:[.62,.3,-.05,-.38+.03*D].map((B,F)=>y(P(N-(.0066*F+.00165*D)*F*p,B,.0105*s),.0052,.0068))}}),C=[{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.45,-.9],stations:[b(m("bladeL",.006,-.005,.012),.022,.03,.03),b(Tn(m("bladeL",.034,0,.028),t.armL,.5),.028,.034,.03),b(m("armL",.002,.018,.008),.026,.03,.03)]},{pair:!0,joint:["bladeL","bladeL","armL"],blend:.04,soft:.035,flow:[0,-.5,-.87],stations:[b(m("bladeL",.01,-.015,-.045),.02,.04,.035),b(Tn(m("bladeL",.036,0,-.05),t.armL,.45),.03,.045,.045),b(m("armL",.004,.03,-.03),.028,.03,.035)]},{pair:!0,joint:["bladeL","bladeL","armL"],relief:!0,blend:.014,stations:[y(m("bladeL",.032,-.02,0),.006),y(Tn(m("bladeL",.072,0,.006),t.armL,.5),.0075),y(m("armL",.03,.032,-.006),.008)]},{pair:!0,joint:["armL","armL","forearmL"],blend:.045,soft:.03,flow:[0,-.75,-.6],stations:[b(m("armL",0,.012,0),.032,.034,.04),b(Tn(t.armL,t.forearmL,.5),.038,.034,.044),b(m("forearmL",.004,.01,.008),.032,.032,.034)]},{pair:!0,joint:["bladeL","armL","forearmL"],blend:.045,soft:.035,flow:[0,-.7,-.7],stations:[b(m("bladeL",.036,-.105,-.035),.026,.05,.045),b(m("forearmL",.008,.12,.015),.036,.055,.052),b(m("forearmL",.004,.025,-.022),.026,.032,.026)]},{pair:!0,joint:"forearmL",blend:.012,soft:.02,flow:$i,stations:[y(m("forearmL",-.002,.032,-.034),.0125,.013,.012),y(m("forearmL",-.004,.004,-.03),.012,.012,.011)]},{pair:!0,joint:["chest","chest","chest"],blend:.06,flow:$i,stations:[b([.03*l,t.armL[1]+.02*d,t.armL[2]+.018*p],.03,.034,.034),b([.038*l,t.armL[1]-.065*d,t.armL[2]-.02*p],.034,.036,.034),b([.04*l,t.forearmL[1]-.008*d,t.forearmL[2]+.02*p],.028,.03,.03)]}],R=[{pair:!0,joint:"pelvis",relief:!0,blend:.035,stations:[y(m("thighL",.018,.062,.135),.014),y(m("thighL",.004,.078,.085),.012)]},{pair:!0,joint:["pelvis","pelvis","thighL","pelvis"],blend:.06,soft:.05,flow:Zy,stations:[b(m("thighL",-.012,.055,.12),.04,.042,.04),b(m("thighL",-.008,.035,.045),.052,.055,.06),b(m("thighL",-.01,.015,-.04),.05,.052,.06),b(m("thighL",-.03,-.015,-.128),.03,.034,.036)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.75,-.66],stations:[b(m("thighL",.01,.03,.105),.032,.03,.05),b(m("thighL",.022,-.07,.078),.04,.04,.07),b(m("thighL",.028,-.16,.075),.038,.032,.06),b(m("gaskinL",.002,.008,.012),.026,.022,.03)]},{pair:!0,joint:["pelvis","thighL","thighL","gaskinL"],blend:.05,soft:.04,flow:[0,-.8,-.6],stations:[b(m("thighL",-.028,0,-.128),.032,.05,.032),b(m("thighL",-.004,-.085,-.095),.046,.085,.04),b(m("thighL",.008,-.17,-.055),.042,.085,.034),b(m("thighL",.008,-.25,-.055),.026,.045,.02)]},{pair:!0,joint:["loin","pelvis","gaskinL"],blend:.05,soft:.05,flow:[0,-.7,-.7],stations:[b(m("gaskinL",-.012,.075,.125),.012,.03,.03),b(m("gaskinL",-.008,.05,.065),.012,.024,.03),b(m("gaskinL",-.004,.015,.02),.014,.016,.024)]}],L=(I,D,N,B)=>[{pair:!0,joint:[I,I,I,D],blend:.012,flow:$i,fur:.007,stations:[y(Tn(t[I],t[D],B),.0125,.0135,.0125),y(Tn(t[I],t[D],.45),.0105,.0112,.0095),y(Tn(t[I],t[D],.86),.0118,.0112,.0105),y(t[D],.0155,.0145,.0145)]},{pair:!0,joint:[I,I,D],blend:.005,flow:$i,fur:.009,stations:[y(m(I,0,-.035,-.0165),.0085,.006,.0075),y(Tn(m(I,0,0,-.0185),m(D,0,0,-.018),.5),.0068,.0055,.0062),y(m(D,0,.006,-.015),.0115,.008,.0085)]},...[-1,1].map(F=>({pair:!0,joint:[D,D,N],blend:.007,flow:$i,fur:.008,stations:[y(m(D,.0055*F,-.004,.001),.0092,.0125,.0125),y(Tn(m(D,.0078*F,0,.002),m(N,.0092*F,0,-.002),.55),.0088,.0112,.0112),y(m(N,.0098*F,.003,-.004),.0098,.0128,.0145)]}))],k=[{pair:!0,joint:["forearmL","forearmL","forearmL","cannonL"],blend:.03,soft:.02,flow:$i,fur:.009,stations:[y(m("forearmL",.002,0,.004),.032,.036,.036),y(Tn(t.forearmL,t.cannonL,.28),.0265,.031,.031),y(Tn(t.forearmL,t.cannonL,.62),.018,.0205,.0195),y(Tn(t.forearmL,t.cannonL,.9),.0165,.0175,.0165)]},{pair:!0,joint:"cannonL",blend:.012,soft:.012,flow:$i,fur:.007,stations:[y(m("cannonL",0,.018,.003),.0182,.0165,.0155),y(m("cannonL",0,-.016,.001),.0162,.0145,.0145)]},{pair:!0,joint:"forearmL",blend:.012,soft:.012,flow:$i,stations:[y(m("cannonL",-.002,.018,-.014),.008,.008,.0095),y(m("cannonL",-.002,0,-.0145),.0075,.007,.0085)]},...L("cannonL","pasternL","hoofL",.06),{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.035,soft:.025,flow:[0,-.9,-.4],fur:.01,stations:[y(m("gaskinL",-.002,-.004,-.008),.034,.034,.05),y(Tn(t.gaskinL,t.shankL,.32),.0315,.031,.04),y(Tn(t.gaskinL,t.shankL,.66),.0205,.0205,.0215),y(m("shankL",0,.012,.008),.0165,.0165,.015)]},{pair:!0,joint:["gaskinL","gaskinL","gaskinL","shankL"],blend:.03,soft:.02,flow:[0,-.9,-.4],fur:.012,stations:[b(m("gaskinL",0,-.03,-.125),.028,.06,.04),y(m("gaskinL",-.005,-.095,-.135),.0145,.05,.028),y(m("shankL",-.001,.082,-.012),.0095,.042,.014),y(m("shankL",0,.046,-.03),.0095,.03,.011)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:$i,fur:.01,stations:[y(m("shankL",0,.046,-.032),.0098,.0085,.0085),y(m("shankL",0,.006,-.022),.0125,.017,.0125),y(m("shankL",0,-.032,-.0145),.0118,.015,.0105)]},{pair:!0,joint:"shankL",blend:.012,soft:.012,flow:$i,fur:.008,stations:[y(m("shankL",0,.012,.004),.0178,.0165,.016),y(m("shankL",0,-.026,.001),.0145,.014,.013)]},...L("shankL","fetlockL","clawL",.1)];return[...E,...R,...C,...k,...T].map(I=>({...I,blend:a*(I.blend??.02),soft:a*(I.soft??.015)}))}function w0(n){let{at:t,ring:{middle:[e,i,r],axis:o}}=Jn(n);return(s,a,c)=>(s-t.head[0]-e)*o[0]+(a-t.head[1]-i)*o[1]+(c-t.head[2]-r)*o[2]}function qd({vertices:n,indices:t},e){let i=new DataView(n),r=new DataView(new ArrayBuffer(e*Nh)),o=new Float64Array(t.length/3),s=(h,l)=>i.getFloat32(h*40+4*l,!0),a=(h,l)=>i.getInt8(h*40+l),c=0;for(let h=0;h<o.length;h++){let[l,d,p]=[t[3*h],t[3*h+1],t[3*h+2]];if(i.getUint8(l*40+32)===eo.fur){let m=[0,1,2].map(y=>s(d,y)-s(l,y)),b=[0,1,2].map(y=>s(p,y)-s(l,y));c+=Math.hypot(m[1]*b[2]-m[2]*b[1],m[2]*b[0]-m[0]*b[2],m[0]*b[1]-m[1]*b[0])}o[h]=c}let u=7,f=()=>(u=Math.imul(u^u>>>15,739982445)+1831565813|0,((u^u>>>13)>>>0)/2**32);for(let h=0,l=0;h<e;h++){let d=c*(h+f())/e;for(;l<o.length-1&&o[l]<d;)l++;let p=[t[3*l],t[3*l+1],t[3*l+2]],m=Math.sqrt(f()),b=f(),y=[1-m,m*(1-b),m*b],g=p[y.indexOf(Math.max(...y))],x=h*Nh,S=g*40;for(let v=0;v<3;v++)r.setFloat32(x+4*v,p.reduce((M,_,w)=>M+y[w]*s(_,v),0),!0),r.setInt8(x+12+v,Math.round(i.getInt16(S+12+2*v,!0)/258)),r.setInt8(x+16+v,a(g,20+v));r.setInt8(x+15,Math.round(254*f()-127)),r.setInt8(x+19,Math.min(127,Math.round(a(g,23)*(.7+.5*f()+.35*f()**6))));for(let v=0;v<8;v++)r.setUint8(x+20+v,i.getUint8(S+24+v));for(let v=0;v<3;v++)r.setUint8(x+28+v,i.getUint8(S+33+v));r.setUint8(x+31,Math.round(255*Math.min(1,Math.max(0,i.getFloat32(S+36,!0)/.64))))}return r.buffer}var{max:Ps,min:Yh}=Math;function Kn(n,t){let e=n.findIndex(([l])=>l>=t),i=e<0?n.length-1:Ps(1,e),r=l=>{let[d,p]=[n[l-1],n[l]];return d&&p?(p[1]-d[1])/(p[0]-d[0]):void 0},o=l=>{let d=r(l)??r(l+1),p=r(l+1)??d;return d*p<=0?0:2*d*p/(d+p)},[s,a]=n[i-1],[c,u]=n[i],f=c-s,h=Yh(1,Ps(0,(t-s)/f));return a+h*(f*o(i-1)+h*(3*(u-a)-f*(2*o(i-1)+o(i))+h*(f*(o(i-1)+o(i))-2*(u-a))))}var Xd={net:[[[0,9.5,276],[0,8.5,286],[0,1,293],[0,-11,295.5],[0,-22,292.5],[0,-32,284.5],[0,-39,273],[0,-46.5,266],[0,-51.5,255],[0,-52.5,241]],[[0,10.5,270],[8.5,9.5,281],[12,1.5,290.5],[13,-11,292.5],[12.5,-22,290],[11,-32,283],[9.5,-39.5,272],[9,-47.5,264],[7.5,-52.5,252.5],[0,-54,234]],[[0,11.5,257],[14.5,10.5,266],[23.5,4,275],[27,-8,278],[25.5,-20,276.5],[21.5,-32,271],[18.5,-40,262],[16.5,-47.5,254],[12,-52.5,243],[0,-54.5,224]],[[0,16,239],[13.5,14,245],[22.5,6.5,250],[26,-5.5,252],[27.5,-18.5,252],[25,-31.5,249],[22.5,-41,244],[19.5,-49.5,237],[13,-55,229],[0,-56.5,209]],[[0,24.5,217],[13.5,23,220],[22.5,14.5,223],[27.5,-.5,225],[29,-15.5,225],[28,-29.5,223],[25.5,-41,219],[20.5,-51.5,213.5],[13.5,-57,206],[0,-58.5,193]],[[0,33.5,192],[14,32,194],[24.5,22,196],[30,6,197],[33.5,-11.5,197],[33,-27.5,196],[29,-41,194],[22.5,-53,190],[14.5,-58.5,185],[0,-59.5,175]],[[0,42.5,167],[16,41,169],[27.5,30.5,170.5],[34.5,13,171.5],[38.5,-6.5,171.5],[38,-25.5,171],[33.5,-41.5,169],[25.5,-54.5,166],[16,-60.5,162],[0,-60.5,155]],[[0,51,144],[19,50,145],[33,40.5,146],[40,22.5,147],[45,-.5,147],[44,-23,146.5],[38,-42.5,145],[28.5,-57.5,142.5],[17.5,-63.5,139],[0,-62,134]],[[0,58.5,120],[23.5,58.5,120.5],[42,50,121],[48,28.5,121.5],[50.5,4.5,122],[47.5,-21,122],[41.5,-43.5,121],[31,-60.5,119.5],[18.5,-66,117],[0,-62.5,114]],[[0,62.5,97],[25.5,62.5,97],[46.5,53.5,97.5],[52.5,30,98],[54,5.5,98.5],[50,-20.5,98.5],[44,-44.5,98],[32.5,-62.5,97],[19.5,-68.5,95],[0,-62.5,93]],[[0,63,73],[24,62.5,73],[43.5,52.5,73],[48.5,31.5,73],[51,8,73.5],[50,-19,74],[45.5,-44.5,74],[34.5,-63.5,74],[21,-69.5,73],[0,-61.5,72]],[[0,60.5,47],[22.5,59,47],[40,49.5,47],[46,32.5,47],[48.5,8.5,47.5],[49.5,-18.5,48],[46,-43,49],[36,-61.5,51],[23,-68,58],[0,-65,60]],[[0,56,20],[21.5,53.5,20],[39,44.5,19],[46.5,29.5,18],[48.5,7,18],[48.5,-19,24],[45,-42,32],[36,-59,41],[22.5,-68,49],[0,-70,53]],[[0,40,-28],[21,37,-28],[38,26,-24],[48,8,-14],[51,-12,-2],[51,-32,12],[47,-50,26],[37,-65,38],[22,-74,47],[0,-77,51]],[[0,12,-66.5],[18.5,9.5,-63.5],[34.5,2.5,-55],[47,-7.5,-42],[53,-20.5,-26.5],[53,-36.5,-6],[47,-54.5,16.5],[34.5,-69,34.5],[18.5,-79,46.5],[0,-82,50.5]]],relief:[[44,14,139,9,4.5,6,-3.2],[41,8.5,146,9,4,6,-2],[48,5,128,9,5,16,1.9],[38,-7,163,9,5,18,1.9],[31,-13,192,8,4,14,.9],[37,-20,158,14,12,20,-1.3],[47,-26,78,12,22,24,2.2],[50,34,70,10,12,11,-2.6],[48,40,92,10,5,12,1.4],[22,11,205,9,5,26,-1.2],[22,-18,256,9,8,12,1.3],[33,-2,188,8,3,16,.5],[37,3,166,8,3,12,.4],[0,-20,288,1.7,9,8,-1.3],[0,57,104,9,14,20,-1.2]],mouth:4.7,eye:{at:[36.5,24,107],axis:[.87,.13,.47],tilt:.24,radius:17.5,width:16.6,upper:10.8,lower:8.4,iris:.15},nose:{at:[15,-7.5,288],axis:[.56,.02,.83],length:8.2,height:3.9,back:275,pad:[[-36,9],[-30,14],[-24,13.5],[-16,11.5],[-10,12.5],[-4,17],[1,18],[6,17],[14,14]]},ear:{at:[38,46,12],axis:[.7,.68,-.2],face:[.35,.05,.93],length:160,width:42,base:19},tear:[[45,16,129],[40,6,152]],jaw:[0,14,52],coat:{cheek:[7758161,6839377],forehead:[7753785,5852223],bridge:[5919051,5458757],crown:[5652272,4602674],throat:[13156531,12893619],chin:[13486271,13288893],eyeRing:[12299931,11840157],earBack:[7494729,6576463],earRim:[3024416,2762274],earInside:[12827567,12696498],noseRing:[4931898,4603705],band:1,lipSpot:1}},qh=[44,36,0],Xh={cheek:[6639935,5786946],forehead:[6307627,4997175],bridge:[5194555,4603705],crown:[5059620,3879466],throat:[8745824,7892321],chin:[11116434,10722192],eyeRing:[8548445,7826527],earBack:[8020816,6971479],band:.12,lipSpot:.35},jh={cheek:[8546639,7168341],forehead:[6242862,4997432],bridge:[7166022,5919049],crown:[4534049,3682346],eyeRing:[12035727,11247762],earBack:[8086349,6905427],earRim:[4864558,4471346],band:.3,lipSpot:.25},Jy={"White-tailed deer":{male:{along:[[0,0],[107,117],[215,235],[295,320]],above:[[0,1.12],[107,1.1],[165,1.1],[225,1.15],[290,1.14]],below:[[0,1.12],[75,1.18],[165,1.15],[225,1.14],[290,1.14]],wide:[[0,1.1],[60,1.17],[107,1.17],[165,1.16],[225,1.17],[290,1.17]],eye:1.04,iris:.15,ear:{length:165,width:44,base:20,axis:[.93,.2,-.3],at:qh},coat:{}},female:void 0,fawn:{along:[[0,0],[107,73],[215,131],[295,180]],above:[[0,.66],[50,.84],[107,.8],[165,.62],[225,.56],[290,.56]],below:[[0,.62],[75,.64],[165,.56],[225,.52],[290,.54]],wide:[[0,.64],[50,.76],[107,.77],[165,.63],[225,.55],[290,.55]],eye:.8,iris:.05,ear:{length:112,width:32,base:13},coat:{cheek:[8282960,7233104],forehead:[8146227,6048316]}}},"Red deer":{male:{along:[[0,0],[107,153],[215,326],[295,446]],above:[[0,1.48],[50,1.5],[107,1.46],[165,1.42],[225,1.52],[290,1.62]],below:[[0,1.5],[75,1.54],[165,1.44],[225,1.42],[290,1.55]],wide:[[0,1.48],[60,1.52],[107,1.5],[165,1.4],[225,1.46],[290,1.66]],eye:1.18,iris:.75,ear:{length:205,width:52,base:26,axis:[.93,.24,-.3],at:qh},coat:Xh},female:{along:[[0,0],[107,133],[215,283],[295,386]],above:[[0,1.25],[50,1.22],[107,1.18],[165,1.2],[225,1.28],[290,1.36]],below:[[0,1.27],[75,1.24],[165,1.2],[225,1.22],[290,1.32]],wide:[[0,1.26],[60,1.22],[107,1.21],[165,1.17],[225,1.22],[290,1.36]],eye:1.12,iris:.55,ear:{length:208,width:50,base:25,axis:[.66,.72,-.22]},coat:Xh},fawn:{along:[[0,0],[107,94],[215,174],[295,236]],above:[[0,.84],[50,1.02],[107,.96],[165,.8],[225,.77],[290,.8]],below:[[0,.8],[75,.82],[165,.74],[225,.71],[290,.76]],wide:[[0,.81],[50,.93],[107,.92],[165,.79],[225,.74],[290,.8]],eye:.93,iris:.2,ear:{length:142,width:38,base:17},coat:{...Xh,cheek:[7690820,6510668],forehead:[7029805,5457467]}}},"Fallow deer":{male:{along:[[0,0],[107,109],[215,211],[295,291]],above:[[0,1],[50,1.07],[107,1.07],[165,.99],[225,.93],[290,.92]],below:[[0,1],[75,1.06],[165,.98],[225,.9],[290,.92]],wide:[[0,1],[60,1.09],[107,1.09],[165,.98],[225,.9],[290,.92]],eye:1,iris:.35,ear:{length:132,width:39,base:18,axis:[.94,.16,-.3],at:qh},coat:jh},female:{along:[[0,0],[107,98],[215,189],[295,261]],above:[[0,.88],[50,.95],[107,.94],[165,.85],[225,.8],[290,.8]],below:[[0,.88],[75,.9],[165,.84],[225,.78],[290,.8]],wide:[[0,.88],[60,.92],[107,.92],[165,.84],[225,.78],[290,.8]],eye:.95,iris:.3,ear:{length:126,width:37,base:17},coat:jh},fawn:{along:[[0,0],[107,70],[215,124],[295,170]],above:[[0,.62],[50,.84],[107,.8],[165,.6],[225,.52],[290,.51]],below:[[0,.58],[75,.61],[165,.54],[225,.48],[290,.5]],wide:[[0,.6],[50,.75],[107,.77],[165,.6],[225,.51],[290,.51]],eye:.77,iris:.15,ear:{length:84,width:29,base:12},coat:{...jh,cheek:[8940624,7431255]}}}};function Ky({along:n,above:t,below:e,wide:i,eye:r,iris:o,ear:s,coat:a},c){let u=985*c/n.at(-1)[1],f=h=>h.map(([l,d])=>[l,d*u]);return{along:f(n),above:f(t),below:f(e),wide:f(i),eye:r*u,iris:o,coat:a,ear:{...s,length:s.length*u,width:s.width*u,base:s.base*u}}}function $y(n,{along:t,above:e,below:i,wide:r,eye:o,iris:s,ear:a,coat:c}){let u=t.map(([P,E])=>[E,P]),f=t.at(-1)[1]/t.at(-1)[0],h=(P,E)=>E<0?E*f:Kn(P,E),l=([P,E,T])=>[P*Kn(r,T),E*Kn(E>0?e:i,T),h(t,T)],{at:d,axis:p,radius:m,width:b,upper:y,lower:g,tilt:x}=n.eye,S=n.nose,v=S.at[2],M=Kn(r,v),_=l(d),w=o,A=m*(w-Kn(r,d[2]));return{net:n.net.map(P=>P.map(l)),relief:n.relief.map(([P,E,T,C,R,L,k])=>{let I=Kn(r,T);return[...l([P,E,T]),C*I,R*I,L*f,k*Math.sqrt(f)]}),mouth:n.mouth,jaw:l(n.jaw),tear:[l(n.tear[0]),l(n.tear[1])],eye:{at:[_[0]-.8*A,_[1],_[2]-.3*A],axis:p,tilt:x,radius:m*w,width:b*w,upper:y*w,lower:g*w,iris:s},nose:{at:l(S.at),axis:S.axis,length:S.length*M,height:S.height*M,back:h(t,S.back),pad:S.pad.map(([P,E])=>[P*Kn(P>0?e:i,v),E*M])},ear:{at:l(a.at??n.ear.at),axis:a.axis??n.ear.axis,face:n.ear.face,length:a.length,width:a.width,base:a.base},coat:{...n.coat,...c},from:{plain:n,home:({x:P,y:E,z:T})=>{let C=T<0?T/f:Kn(u,T);return new K(P/Kn(r,C),E/Kn(E>0?e:i,C),C)}}}}function Qy(n,{ring:t,skull:e,at:i},r){let s=new K(...t.middle).multiplyScalar(1e3),a=new K(...t.axis).normalize(),c=new K(0,a.z,-a.y),u=e/.3,f=n[0].length-1,h=(g,x,S)=>{let v=1e3*(1-g/(700*u)),M=Math.cos(x);return s.clone().addScaledVector(a,g).addScaledVector(c,(v*(M>0?t.nape:t.throat)+S)*M).add(new K((v*t.wide+S)*Math.sin(x),0,0))},l=g=>{let x=g.clone().sub(s).addScaledVector(a,-d(g)).normalize();for(let S=0;S<6;S++){let[v,M,_]=[g.x,g.y,g.z].map((w,A)=>w/1e3+i.head[A]);g.addScaledVector(x,-1e3*r.distance(v,M,_,r.near(v,M,_,.05))-.8)}return g},d=g=>g.clone().sub(s).dot(a),p=n.slice(0,-1).map((g,x)=>g.map(S=>{let v=new K(...S),M=d(v);if(x<n.length-6||M>60*u)return v;let _=v.clone().sub(s).addScaledVector(a,-M),w=_.dot(c),A=h(Ps(0,M),Math.atan2(_.x/t.wide,w/(w>0?t.nape:t.throat)),2),P=_.length()<A.clone().sub(s).addScaledVector(a,-Ps(0,M)).length(),E=Yh(1,Ps(0,P?(60*u-M)/(36*u):(34*u-M)/(26*u)));return v.lerp(A,P?E:E*E*(3-2*E))})),m=p.at(-1),b=m.map((g,x)=>l(h(-6*u,x*Math.PI/f,0))),y=m.map((g,x)=>h(Yh(14*u,.5*Ps(0,d(g))),x*Math.PI/f,1));return[...p,y,b].map(g=>g.map(({x,y:S,z:v},M)=>[M%f?x:0,S,v]))}var jd=new Map;function Yd(n){let t=`${n.kind} ${n.role}`,e=jd.get(t);if(e)return e;let i=Jy[n.kind][n.role],r=Jn(n),o=i?$y(Xd,Ky(i,r.skull)):Xd,{middle:[s,a,c],axis:u}=r.ring,f={...o,net:Qy(o.net,r,new Ts(_0(n))),neck:{at:[1e3*s,1e3*a,1e3*c],axis:u}};return jd.set(t,f),f}var $e={skull:0,ear:1,upperLid:2,lowerLid:3,jaw:4,nostril:5,eye:6},He={fur:0,leather:1,rim:2,ear:3,eye:4,dark:5,mouth:6};function tx({ear:{at:n,axis:t,face:e,length:i,width:r,base:o}}){let s=yn(n),a=yn(t).normalize(),c=yn(e).addScaledVector(a,-yn(e).dot(a)).normalize(),u=c.clone().cross(a),f=[[0,_r],[.05,_r],[.14,2.5],[.28,1.7],[.5,1.24],[.8,1.05],[1,.9]],h=[[0,o],[.06,o*1.08],[.17,r*.7],[.32,r*.93],[.52,r],[.68,r*.9],[.82,r*.67],[.92,r*.4],[.975,r*.19],[1,.6]],l=i/160;function d(p,m,b){let y=Kn(f,Xe(0,p)),x=Kn(h,Xe(0,p))*(1+.09*Rt(.1,.4,p)*m*m*(m>0?-1:1))/(y>_r/2?1:Pn(y)),S=m*y,v=c.clone().multiplyScalar(Vi(S)).addScaledVector(u,-Pn(S));return s.clone().addScaledVector(a,p*i).addScaledVector(c,-.5*x*(1-Vi(y))+x-9*l*p*p).addScaledVector(u,l*(5*Pn(_r*p)-6*p*p)).addScaledVector(v,b*l-x)}return{shell:d,root:s,out:a,front:c,across:u}}var{PI:_r,abs:En,atan2:Zh,cos:Vi,exp:$n,hypot:Jh,max:Xe,min:vr,sin:Pn,sqrt:Kh}=Math,gi=(n,t=0,e=1)=>vr(e,Xe(t,n)),Pe=(n,t,e)=>n+(t-n)*e,Rt=(n,t,e)=>{let i=gi((e-n)/(t-n));return i*i*(3-2*i)},yn=([n,t,e])=>new K(n,t,e);function ex({net:n,relief:t,mouth:e}){let i=n.length,r=n[0].length,o=r-1,s=r/2,a=n.map(m=>m.map(yn)),c=a.map(m=>m.map(b=>b.clone())),u=r+4,f=new Float64Array(3*u*(i+4));function h(m,b){if(m<0||b<0||b>o){let[x,S,v]=h(En(m),b<0?-b:b>o?2*o-b:b);return[m<0!=(b<0||b>o)?-x:x,S,v]}if(m<i)return c[m][b].toArray();let y=h(i-1,b),g=h(2*i-2-m,b);return[2*y[0]-g[0],2*y[1]-g[1],2*y[2]-g[2]]}let l=()=>{for(let m=-2;m<i+2;m++)for(let b=-2;b<r+2;b++)f.set(h(m,b),3*((m+2)*u+b+2))},d=m=>[(1-m)**3/6,(3*m**3-6*m*m+4)/6,(3*(m+m*m-m**3)+1)/6,m**3/6];function p(m,b){let y=gi(Math.floor(m),-1,i-1),g=gi(Math.floor(b),-1,o),x=d(m-y),S=d(b-g),v=0,M=0,_=0;for(let w=0;w<4;w++)for(let A=0;A<4;A++){let P=x[w]*S[A],E=3*((y+w+1)*u+g+A+1);v+=P*f[E],M+=P*f[E+1],_+=P*f[E+2]}return new K(v,M,_)}l();for(let m=0;m<4;m++)c=c.map((b,y)=>b.map((g,x)=>g.clone().add(a[y][x]).sub(p(y,x)))),l();return(m,b)=>{let y=p(m,b),g=.02,x=0;for(let[S,v,M,_,w,A,P]of t){let E=((En(y.x)-S)/_)**2+((y.y-v)/w)**2+((y.z-M)/A)**2;E<9&&(x+=P*$n(-E))}if(x-=(1-Rt(e-.4,e+.5,m))*2.6*$n(-(((b-s)/.17)**2)),En(x)>.001){let S=p(m+g,b).sub(p(m-g,b));y.addScaledVector(p(m,b+g).sub(p(m,b-g)).cross(S).normalize(),x)}return(b===0||b===o||m===0)&&(y.x=0),y}}var Es=n=>[(n>>16)/255,(n>>8&255)/255,(n&255)/255],bn=(n,t,e)=>[Pe(n[0],t[0],e),Pe(n[1],t[1],e),Pe(n[2],t[2],e)];function Zd(n,t){let e=Object.fromEntries(Object.entries(n.coat).map(([p,m])=>[p,Es(typeof m=="number"?0:m[t])])),{band:i,lipSpot:r}=n.coat,{plain:o,home:s}=n.from??{plain:n,home:p=>p},{eye:a,nose:c,ear:u}=o,f=yn(a.at).addScaledVector(yn(a.axis).normalize(),a.radius*.9),h=c.at[2],l=yn(u.at),d={from:yn(o.tear[0]),to:yn(o.tear[1])};return(p,m)=>{let b=s(p),y=En(b.x),g=h-b.z,x=Rt(.2,.85,m.y),S=bn(e.cheek,e.bridge,Xe(x,1-Rt(42,122,g-.8*Xe(0,b.y+8))));S=bn(S,e.forehead,x*Rt(120,170,g)),S=bn(S,e.crown,Rt(.5,.95,m.y)*Rt(195,235,g)*(1-Rt(14,40,y)));let v=Rt(.35,.8,-m.y);S=bn(S,e.throat,v*Rt(70,130,g)*(1-Rt(205,245,g)));let M=Rt(25.5,30,-b.y)*(1-Rt(45,80,g));S=bn(S,e.chin,M);let _=Rt(3,12,y-.4*Xe(0,b.y)),w=g-16-.3*Xe(0,b.y+6);S=bn(S,e.noseRing,(1-Rt(6,12,w))*(1-M)),S=bn(S,e.chin,i*_*(.32+.34*Rt(-14,2,b.y))*Rt(4,13,w)*(1-Rt(14,30,w)));let A=$n(-(((b.y+23-.13*(g-50))/8)**2)-((g-53)/27)**2),P=$n(-(((b.y+5-.31*(g-130))/9)**2)-((g-140)/46)**2);S=bn(S,e.chin,(.24*A+.16*P)*Rt(10,22,y));let E=$n(-(((g-41)/9)**2)-((b.y+34)/5)**2)*Rt(8,16,y);S=bn(S,[.13,.1,.085],r*gi(1.25*E));let T=new K(y,b.y,b.z).sub(f),C=T.y+.23*T.z,R=Jh(T.z*.73,C*1.05,T.x*.5),L=$n(-(((C-13)/5)**2)-((T.z+1)/22)**2),k=.19+.61*Rt(0,14,-C)+.44*Rt(8,19,C);S=bn(S,e.eyeRing,k*$n(-(((R-19)/6.8)**2))),S=bn(S,e.noseRing,.84*Xe(Rt(16,10,R),.72*L));let I=gi((b.z-d.from.z)/(d.to.z-d.from.z)),D=d.from.clone().lerp(d.to,I);S=bn(S,e.noseRing,.85*(1-.55*I)*$n(-D.sub(T.add(f)).lengthSq()/19));let N=new K(y,b.y,b.z).distanceTo(l);return bn(S,e.earInside,.6*$n(-((N/15)**2))*Rt(0,8,b.z-l.z))}}function Jd(n,t=2,e=t<2?0:11e4){let i=[.34,.62,1][t],r=U=>Xe(2,Math.round(U*i)),o=ex(n),s=n.net.length-1,a=n.net[0].length-1,c=(a+1)/2,u=[],f=[],h=new K(0,0,-1);function l({p:U,flow:G=h,part:W=$e.skull,stuff:et=He.fur,share:H=0,sky:X=1,cover:tt=1,uv:Q=[0,0],dye:ot}){return u.push({p:U,flow:G,part:W,stuff:et,share:H,sky:X,cover:tt,uv:Q,dye:ot}),u.length-1}let d=(U,G,W,et)=>f.push(U,G,W,G,et,W),p={u:[7.05,10.1],v:[1.8,4.2]},m={u:[10.4,13.8],v:[.4,3.5]},b={u:[.4,2.45],v:[1.35,3.8]};function y(U){let G=[0],W=0;for(let[et,H]of U){let X=r(H);for(let tt=1;tt<=X;tt++)G.push(tt===X?et:Pe(W,et,tt/X));W=et}return G}let g=y([[b.u[0],5],[b.u[1],18],[n.mouth,14],[p.u[0],18],[p.u[1],22],[m.u[0],3],[m.u[1],20],[s,9]]),x=y([[m.v[0],4],[b.v[0],7],[p.v[0],4],[m.v[1],12],[b.v[1],4],[p.v[1],4],[c,8],[a,26]]),S=n.nose.length/8.2,[v,M]=[0,n.mouth].map(U=>o(U,c).z),_=n.jaw[2],w=U=>{let{z:G}=o(vr(U,n.mouth),c);return gi((G-M)/(v-M)*(v-_)/(G-_))},A=(U,G)=>Pe(w(U),1,Rt(c,c+2.2,G))*(1-Rt(8.6,11.4,U));function P(U,G,W){let et=En(U.x),H=Rt(-1.4,1.4,(Kn(n.nose.pad,U.y)-et)/S)*Rt(-1.6,1.6,(U.z-n.nose.back)/S-.012*(et/S)**2+8*Rt(-6,-20,U.y/S)),X=Pe(1,.4,Rt(n.mouth-3,n.mouth,G)),tt=(1-Rt(n.mouth-.3,n.mouth+.15,G))*(1-Rt(.07*X,.26*X,En(W-c)));return Xe(H,tt)}function E(U,G){let W=o(U,G),et=.03,H=o(vr(s,U+et),G).sub(o(Xe(0,U-et),G));if(H.normalize(),n.neck){let{at:Q,axis:ot}=n.neck,_t=yn(ot).normalize().negate(),bt=-W.clone().sub(yn(Q)).dot(_t);H.lerp(_t,1-Rt(12,45,bt)).normalize()}let X=P(W,U,G),tt=G>c||G===c&&U>n.mouth;return{p:W,flow:H,part:tt?$e.jaw:$e.skull,stuff:X>.5?He.leather:He.fur,share:tt?A(U,G):0,sky:1-.45*$n(-(((G-c)/.12)**2))*(1-Rt(n.mouth-.2,n.mouth+.4,U))-.3*Rt(6.6,9,G),cover:1-X,uv:[300-W.z+.3*W.y,12*S*G],dye:void 0}}let T=(U,G,W)=>G>U.u[0]&&G<U.u[1]&&W>U.v[0]&&W<U.v[1],C=[p,m,b],R=g.map(U=>x.map(G=>C.some(W=>T(W,U,G))?-1:l(E(U,G)))),L=x.indexOf(c),k=g.indexOf(n.mouth),I=g.slice(0,k).map(U=>l({...E(U,c),part:$e.jaw,share:A(U,c)})),D=(U,G,W)=>W&&G===L&&U<k?I[U]:R[U][G];for(let U=0;U+1<g.length;U++)for(let G=0;G+1<x.length;G++){let W=(g[U]+g[U+1])/2,et=(x[G]+x[G+1])/2;if(C.some(X=>T(X,W,et)))continue;let H=G>=L;d(D(U,G,H),D(U,G+1,H),D(U+1,G,H),D(U+1,G+1,H))}function N(U){let[G,W]=U.u.map(Q=>g.indexOf(Q)),[et,H]=U.v.map(Q=>x.indexOf(Q)),X=[],tt=(Q,ot)=>X.push({id:R[Q][ot],u:g[Q],v:x[ot]});for(let Q=et;Q<H;Q++)tt(G,Q);for(let Q=G;Q<W;Q++)tt(Q,H);for(let Q=H;Q>et;Q--)tt(W,Q);for(let Q=W;Q>G;Q--)tt(Q,et);return X}function B(U,G,W){let et=U;for(let H=1;H<=G;H++){let X=U.map((tt,Q)=>l(W(H/G,Q)));X.forEach((tt,Q)=>{let ot=(Q+1)%X.length;d(et[Q],et[ot],tt,X[ot])}),et=X}return et}function F(U,G,W){let et=1/0,H=[0,0],X=new K;for(let tt=1,[Q,ot]=[Pe(U.u[0],U.u[1],.5),Pe(U.v[0],U.v[1],.5)];tt>.004;tt*=.35){for(let _t=-4;_t<=4;_t++)for(let bt=-4;bt<=4;bt++){let St=Q+_t/8*tt*(U.u[1]-U.u[0]),Bt=ot+bt/8*tt*(U.v[1]-U.v[0]),Lt=X.copy(o(St,Bt)).sub(G).cross(W).lengthSq();Lt<et&&(et=Lt,H=[St,Bt])}[Q,ot]=H}return H}function O(U,G,W,et,H,X,tt){let Q=(Gt,Et)=>{let Ft=o(Gt,Et).sub(G);return[Ft.dot(et),Ft.dot(H),Ft.dot(W)]},ot=U.dot(et),_t=U.dot(H),bt=.04,[St,Bt,Lt]=Q(X,tt);for(let Gt=0;Gt<4&&Jh(ot-St,_t-Bt)>.02;Gt++){let[Et,Ft]=Q(X+bt,tt),[it,at]=Q(X,tt+bt),ft=(Et-St)/bt,z=(it-St)/bt,q=(Ft-Bt)/bt,j=(at-Bt)/bt,Z=ft*j-z*q;if(En(Z)<.001)break;X+=gi((j*(ot-St)-z*(_t-Bt))/Z,-.4,.4),tt+=gi((ft*(_t-Bt)-q*(ot-St))/Z,-.4,.4),[St,Bt,Lt]=Q(X,tt)}return{u:X,v:tt,height:Lt}}function V(){let{at:U,axis:G,tilt:W,radius:et,width:H,upper:X,lower:tt}=n.eye,Q=yn(U),ot=yn(G).normalize(),_t=new K(0,0,1).addScaledVector(ot,-ot.z).normalize(),bt=_t.clone().multiplyScalar(Vi(W)).addScaledVector(ot.clone().cross(_t),Pn(W)*(ot.clone().cross(_t).y>0?-1:1)),St=ot.clone().cross(bt);St.y<0&&St.negate();let Bt=N(p),Lt=Bt.map(({u:At,v:vt})=>{let Nt=o(At,vt).sub(Q),kt=Nt.dot(St),Ut=Zh(kt/(kt>0?X:tt),Nt.dot(bt)/H),Jt=Xe(0,Vi(Ut))**8,Wt=kt>0?.88*X*En(Pn(Ut))**1.1:-tt*En(Pn(Ut))**1.32;return{a:Ut,x:H*Vi(Ut)*(1+.16*Jt),y:Wt-1.8*Jt}}),Gt=(At,vt,Nt)=>{let{x:kt,y:Ut}=Lt[At],Jt=Jh(kt,Ut),Wt=(Jt+vt)/et;return Q.clone().addScaledVector(ot,Nt*Vi(Wt)).addScaledVector(bt,Nt*Pn(Wt)*kt/Jt).addScaledVector(St,Nt*Pn(Wt)*Ut/Jt)},Et=At=>At.clone().sub(Q).addScaledVector(ot,-At.clone().sub(Q).dot(ot)),Ft=[[5,2,1],[3.5,2.1,.85],[2.2,1.9,.5],[1.15,1.5,.15],[.4,.95,0],[-.1,.3,0],[-.1,-.4,0]],it=r(14),at=it+Ft.length,ft=et+Ft[0][1],z=Bt.map(({u:At,v:vt})=>Et(o(At,vt))),q=Bt.map((At,vt)=>Et(Gt(vt,Ft[0][0],ft))),j=q.map(At=>At.clone().multiplyScalar(1.5)),Z=(At,vt)=>vt<.45?z[At].clone().lerp(j[At],.5*Rt(0,.45,vt)+.5*vt/.45):j[At].clone().lerp(q[At],(vt-.45)/.55),rt=Bt.map(({u:At,v:vt})=>({u:At,v:vt,height:0})),dt=u.length;B(Bt.map(({id:At})=>At),at,(At,vt)=>{let Nt=Math.round(At*at),kt=Lt[vt].y>0,Ut=En(Pn(Lt[vt].a)),Jt=kt?$e.upperLid:$e.lowerLid,Wt=(.9*X+.55*tt)/et/(_r/2)*Ut*(kt?.86:.2),ce=Nt-it-1,[he,Ne,Be]=Ft[Xe(0,ce)],Le=vr(1,Nt/(it+1)),Ze=ce<0?Z(vt,Le):Et(Gt(vt,he,et+Ne));Be>0&&(rt[vt]=O(Ze,Q,ot,bt,St,rt[vt].u,rt[vt].v));let An=rt[vt],We=Kh(Xe(0,(et+Ne)**2-Ze.lengthSq())),Rn=1.6,dn=(We-An.height)/Rn,Ni=An.height+Rn*(dn>30?dn:Math.log1p($n(dn))),_o=ce<0?Pe(An.height,Ni,Rt(0,.4,Le)):Pe(We,Ni,Be),lr=ce<0?(kt?1.2:.4)*Ut*$n(-(((Le-.88)/.08)**2)):0,pn=E(An.u,An.v),On=ce<0?0:Rt(1.5,3,ce);return pn.p.copy(Q).add(Ze).addScaledVector(ot,_o-lr),pn.flow.addScaledVector(Ze.clone().normalize(),.9*Rt(.2,.9,Le)).normalize(),{...pn,part:Jt,share:Wt*(ce<0?.6*Rt(.6,1,Le):Pe(.6,1,Rt(0,3,ce))),stuff:On>.5?He.rim:He.fur,cover:1-On,sky:1-.22*Rt(.3,1,Le)-.25*lr}});let ht=r(44),lt=r(18),pt=[l({p:Q.clone().addScaledVector(ot,et+1.9),part:$e.eye,stuff:He.eye,cover:0,flow:ot})];for(let At=1;At<=lt;At++){let vt=At/lt*1.45,Nt=et+1.9*(1-Rt(0,.72,vt)),kt=Array.from({length:ht},(Jt,Wt)=>{let ce=2*_r*Wt/ht,he=Q.clone().addScaledVector(ot,Nt*Vi(vt)).addScaledVector(bt,Nt*Pn(vt)*Vi(ce)).addScaledVector(St,Nt*Pn(vt)*Pn(ce));return l({p:he,part:$e.eye,stuff:He.eye,cover:0,flow:ot})}),Ut=bt.clone().cross(St).dot(ot)>0;kt.forEach((Jt,Wt)=>{let ce=(Wt+1)%ht,[he,Ne]=Ut?[Wt,ce]:[ce,Wt];pt.length===1?f.push(pt[0],kt[he],kt[Ne]):d(pt[he],kt[he],pt[Ne],kt[Ne])}),pt=kt}let Tt=dt+(it+3)*Bt.length;return Bt.map((At,vt)=>Tt+vt)}function Y(){let{shell:U,root:G,out:W,front:et,across:H}=tx(n),X=N(m),tt=X.map(({u:z,v:q})=>{let j=o(z,q).sub(G);return Zh(j.dot(H),-j.dot(et))/_r}),Q=tt.indexOf(vr(...tt)),ot=z=>[...z.slice(Q),...z.slice(0,Q)],_t=ot(X),bt=ot(tt),[St,Bt]=F(m,G,W),Lt=B(_t.map(({id:z})=>z),r(14),(z,q)=>{let{u:j,v:Z}=_t[q],rt=E(Pe(j,St,.62*z),Pe(Z,Bt,.62*z)),dt=z**2.4,ht=rt.flow.clone().lerp(W,dt).normalize();return rt.p.lerp(U(-.16*(1-z),bt[q],0),dt),{...rt,flow:ht,part:$e.ear,share:.3*dt,sky:1-.3*dt,stuff:He.fur,cover:1}}),Gt=[...bt,1],Et=r(46),Ft=z=>Pe(.3,1,Rt(0,.16,z));function it(z){let q=[];for(let j=0;j<=Et;j++){let Z=z&&j===0?-.1:1-(1-j/Et)**1.25;q.push(Gt.map((rt,dt)=>{if(!z&&j===0)return Lt[dt%Lt.length];let ht=dt===0?-1:rt,lt=Xe(Rt(.75,1,En(ht))*Rt(.12,.3,Z),Rt(.9,1,Z)),pt=z?Pe(Pe(3.4,1.8,Rt(0,.4,Z)),.7,lt):0,Tt=U(Z,ht,pt),At=U(vr(1,Z+.01),ht,pt).sub(U(Z-.01,ht,pt)).normalize(),vt=z?At.addScaledVector(H,-.9*ht).addScaledVector(et,.5).normalize():At.addScaledVector(H,.25*ht).normalize();return l({p:Tt,flow:vt,part:$e.ear,share:Ft(Z),stuff:He.ear,uv:[Z,ht],cover:z?.999:1,sky:z?Pe(.105,.95,Rt(-.08,.53,Z)*(.6+.4*En(ht))):1})}))}for(let j=0;j<Et;j++)for(let Z=0;Z<Gt.length-1;Z++){let[rt,dt,ht,lt]=[q[j][Z],q[j][Z+1],q[j+1][Z],q[j+1][Z+1]];z?d(dt,rt,lt,ht):d(rt,dt,ht,lt)}if(z){let j=l({p:U(-.2,0,0).lerp(U(-.2,1,0),.5),part:$e.ear,stuff:He.dark,cover:0,sky:0});for(let Z=0;Z<Gt.length-1;Z++)f.push(j,q[0][Z],q[0][Z+1])}return q}let at=it(!1),ft=it(!0);for(let z=0;z<Et;z++){let q=Gt.length-1;d(at[z][q],ft[z][q],at[z+1][q],ft[z+1][q]),d(ft[z][0],at[z][0],ft[z+1][0],at[z+1][0])}for(let z=0;z<Gt.length-1;z++)d(at[Et][z],at[Et][z+1],ft[Et][z],ft[Et][z+1])}function $(){let{at:U,axis:G,length:W,height:et}=n.nose,H=yn(G).normalize(),[X,tt]=F(b,yn(U),H),Q=o(X,tt),ot=new K(.86,.35,-.5).addScaledVector(H,-H.dot(new K(.86,.35,-.5))).normalize(),_t=H.clone().cross(ot);_t.y<0&&_t.negate();let bt=N(b),St=bt.map(({u:at,v:ft})=>{let z=o(at,ft).sub(Q),q=Zh(z.dot(_t)/et,z.dot(ot)/W),j=W*Vi(q),Z=et*Pn(q)*(1-.45*Vi(q));return{x:j,y:Z+.045*Xe(0,j+3)**2-1.2}}),Bt=(at,ft)=>{let{x:z,y:q}=St[at];return Q.clone().addScaledVector(ot,z*ft).addScaledVector(_t,q*ft)},Lt=r(12),Gt=[[1,-.3],[.95,.5],[.87,2],[.76,5],[.6,9.5],[.32,14],[0,16]],Et=Lt+Gt.length,Ft=bt.map(({u:at,v:ft})=>{let z=o(at,ft).sub(Q);return z.addScaledVector(H,-z.dot(H))}),it=bt.map(({u:at,v:ft})=>({u:at,v:ft,height:0}));B(bt.map(({id:at})=>at),Et,(at,ft)=>{let z=Math.round(at*Et),{x:q,y:j}=St[ft],Z=ot.clone().multiplyScalar(q).addScaledVector(_t,1.6*j).normalize(),rt=Rt(-4,5,q);if(z>Lt){let vt=z-Lt-1,[Nt,kt]=Gt[vt];return{p:Bt(ft,Nt).addScaledVector(H,.8*rt-kt).addScaledVector(new K(-.35,.1,0),kt),flow:Z,part:$e.nostril,share:1-.1*vt,stuff:He.leather,cover:0,sky:[.85,.6,.34,.14,.05,.02,.02][vt]}}let dt=z/(Lt+1),ht=Ft[ft].clone().lerp(Bt(ft,1).sub(Q),dt),lt=O(ht,Q,H,ot,_t,it[ft].u,it[ft].v),pt=E(lt.u,lt.v);it[ft]=lt;let Tt=(.7+1.3*rt)*$n(-(((dt-.8)/.24)**2));pt.p.copy(Q).add(ht).addScaledVector(H,Pe(lt.height,.8*rt+.3,Rt(.45,1,dt))+Tt);let At=pt.cover*(1-Rt(.7,.92,dt));return{...pt,cover:At,stuff:At<.5?He.leather:He.fur,flow:At>.5?pt.flow:Z,part:$e.nostril,share:Rt(.2,1,dt)}})}function J(){let U=S,G=r(7),W=[.4,.24,.22],et=[.1,.075,.075],H=[.74,.69,.57],X=g.slice(0,k+1).map(Et=>({u:Et,p:o(Et,c)})),tt=Et=>{let Ft=Et?$e.jaw:$e.skull,it=[...X,{u:n.mouth,p:X.at(-1).p.clone().add(new K(-6*U,0,-26*U))}].map(({u:at,p:ft})=>Array.from({length:G+1},(z,q)=>{let j=q/G,Z=Rt(n.mouth-2.5,n.mouth,at),rt=Et?0:.5*Pn(ft.z/U*1.3)*Rt(.3,.7,j);return l({p:new K(ft.x*(1-j),ft.y+(Et?-5:7)*U*Pn(j*_r/2)+rt*U,ft.z-9*U*j),part:Ft,stuff:He.mouth,share:Et?A(at,c):0,cover:0,sky:.75*(1-.85*Z)*(1-.5*j),dye:bn(et,W,Rt(.12,.45,j))})}));for(let at=0;at+1<it.length;at++)for(let ft=0;ft<G;ft++){let[z,q,j,Z]=[it[at][ft],it[at+1][ft],it[at][ft+1],it[at+1][ft+1]];Et?d(z,q,j,Z):d(q,z,Z,j)}return it.at(-1)},[Q,ot]=[tt(!1),tt(!0)];for(let Et=0;Et<G;Et++)d(Q[Et],Q[Et+1],ot[Et],ot[Et+1]);let _t=X[0].p,bt=X.at(-1).p,St=_t.z-bt.z-8*U,Bt=r(8),Lt=r(14),Gt=Array.from({length:Lt+1},(Et,Ft)=>{let it=Ft/Lt,at=9.5*U*Kh(Xe(0,1-(1-vr(1,it/.35))**2))+.05,ft=_t.z-11*U-St*it,z=o(n.mouth*vr(1,.45+.6*it),c).y-2*U;return Array.from({length:Bt+1},(q,j)=>{let Z=_r*j/Bt;return l({p:new K(Xe(0,at*Pn(Z)),z+.36*at*Vi(Z)-.5*U*$n(-((at*Pn(Z)/(1.5*U))**2)),ft),part:$e.jaw,share:1,stuff:He.mouth,cover:0,sky:.75*(1-.8*it),dye:[.47,.3,.29]})})});for(let Et=0;Et<Lt;Et++)for(let Ft=0;Ft<Bt;Ft++)d(Gt[Et][Ft],Gt[Et][Ft+1],Gt[Et+1][Ft],Gt[Et+1][Ft+1]);for(let Et=0;Et<4;Et++){let Ft=.25+.42*Et,it=o(Ft,c),at=o(Ft+.2,c).sub(o(Xe(0,Ft-.2),c)).normalize(),ft=(2.5-.35*Et)*U,z=new K(-at.z,0,at.x).normalize().multiplyScalar(it.x>0?1:-1);z.z>0&&z.negate();let q=it.clone().addScaledVector(z,4.5*U),j=[[-.6,-5],[.6,-5],[1,1.5],[.8,3.4-.3*Et],[-.8,3.4-.3*Et],[-1,1.5]],[Z,rt]=[0,1.6].map(lt=>j.map(([pt,Tt])=>l({p:q.clone().addScaledVector(at,pt*ft).addScaledVector(z,lt*U*(1-.12*(Tt+5))).add(new K(0,Tt*U,0)),part:$e.jaw,share:1,stuff:He.mouth,cover:0,sky:.8,dye:bn(et,H,Rt(-4,-1,Tt))}))),dt=new K().crossVectors(u[Z[1]].p.clone().sub(u[Z[0]].p),u[Z[2]].p.clone().sub(u[Z[0]].p)).dot(z)<0,ht=(lt,pt,Tt)=>dt?f.push(lt,pt,Tt):f.push(lt,Tt,pt);for(let lt=1;lt<5;lt++)ht(Z[0],Z[lt],Z[lt+1]),ht(rt[0],rt[lt+1],rt[lt]);for(let lt=0;lt<6;lt++){let pt=(lt+1)%6;ht(Z[lt],rt[lt],Z[pt]),ht(Z[pt],rt[lt],rt[pt])}}}let ct=[[.09,.075,.07],[.09,.075,.07]],yt=[[.3,.27,.24],[.3,.27,.24]],xt=Kd(907),Ct=[];function zt(U){let{at:G,axis:W}=n.eye,et=yn(G),H=yn(W).normalize();U.forEach((X,tt)=>{let{p:Q,part:ot,share:_t}=u[X],bt=u[U[(tt+1)%U.length]].p,St=ot===$e.upperLid,Bt=Q.clone().sub(et),Lt=Bt.addScaledVector(H,-Bt.dot(H)).normalize(),Gt=bt.clone().sub(Q).normalize(),Et=gi(En(Lt.y)*1.25-.18)*(Lt.z>0?1-.45*Lt.z:1);for(let Ft=0;Ft<(St?2:1);Ft++){let it=.5*(xt()-.5)-.25*Lt.z;Ct.push({p:Q.clone().lerp(bt,xt()).addScaledVector(H,.15*Ft),n:Lt.clone().addScaledVector(H,.2).normalize(),flow:H.clone().addScaledVector(Lt,St?.25:.7).addScaledVector(Gt,it).normalize(),curl:.3*(xt()-.5),lift:St?.75:.2,joint:ot,share:_t,sky:.9,chance:0,length:Xe(1.5,(St?11:4.5)*Et*(.8+.35*xt())),width:St?.24:.16,dyes:ct})}})}function nt(){let U=[{u:[1.8,4.2],v:[3.5,4.7],rows:4,each:5,length:30,fall:.35},{u:[1.2,3.8],v:[5.5,7.6],rows:3,each:5,length:24,fall:.9},{u:[7,8],v:[1.6,2],rows:1,each:3,length:23,fall:-.6},{u:[7.2,9.2],v:[4.5,5.1],rows:2,each:3,length:30,fall:.6}];for(let{u:[G,W],v:[et,H],rows:X,each:tt,length:Q,fall:ot}of U)for(let _t=0;_t<X;_t++)for(let bt=0;bt<tt;bt++){let St=Pe(G,W,(bt+.25+.5*xt())/tt),Bt=Pe(et,H,(_t+.25+.5*xt())/X),Lt=.03,Gt=E(St,Bt),Et=o(St,Bt+Lt).sub(o(St,Bt-Lt)).cross(o(St+Lt,Bt).sub(o(St-Lt,Bt))).normalize();Ct.push({p:Gt.p,n:Et,flow:Gt.flow.clone().addScaledVector(Et,1.3).add(new K(0,-ot,.2)).normalize(),curl:.5*(xt()-.5),lift:-.15,joint:Gt.part,share:Gt.share,sky:1,chance:.02+.98*xt(),length:Q*(.6+.6*xt()),width:.135,dyes:xt()<.5?ct:yt})}}let gt=V();return Y(),$(),t&&(J(),zt(gt),nt()),nx(n,u,f,e,Ct)}function Kd(n){let t=n>>>0;return()=>{t=t+1831565813|0;let e=Math.imul(t^t>>>15,1|t);return e=e+Math.imul(e^e>>>7,61|e)^e,((e^e>>>14)>>>0)/4294967296}}function nx(n,t,e,i,r){let o=t.length,s=new Map,a=new Int32Array(o),c=[];t.forEach(({p:x,part:S,stuff:v},M)=>{let _=Math.round(x.x*64)*73856093^Math.round(x.y*64)*19349663^Math.round(x.z*64)*83492791,w=(v===He.mouth?3:0)+(S===$e.jaw?1:v===He.eye?2:0),A=_*6+w,P=s.get(A);P===void 0&&(P=c.length,s.set(A,P),c.push(new K)),a[M]=P});let u=new K,f=new K;for(let x=0;x<e.length;x+=3){let[S,v,M]=[e[x],e[x+1],e[x+2]];u.copy(t[v].p).sub(t[S].p).cross(f.copy(t[M].p).sub(t[S].p));for(let _ of[S,v,M])c[a[_]].add(u)}let h=t.map(({p:x},S)=>{let v=c[a[S]].clone();return En(x.x)<1e-4&&(v.x=0),v.lengthSq()>1e-12?v.normalize():v.set(0,0,1)}),l=new ArrayBuffer(2*o*Bh.arrayStride),d=new DataView(l),p=[Zd(n,0),Zd(n,1)],m=t.map((x,S)=>p.map((v,M)=>ix(n,x,h[S],v,M))),b=x=>Math.round(gi(x,-1,1)*32767),y=x=>Math.round(gi(x)*255);for(let x of[1,-1])t.forEach(({p:S,flow:v,part:M,stuff:_,share:w,sky:A,cover:P,uv:E},T)=>{let C=(x>0?T:o+T)*Bh.arrayStride,R=h[T];for(let L of[x*S.x,S.y,S.z])d.setFloat32(C,L/1e3,!0),C+=4;for(let L of[x*R.x,R.y,R.z,A,x*v.x,v.y,v.z,P])d.setInt16(C,b(L),!0),C+=2;for(let L of[M,_,y(w),x>0?0:1])d.setUint8(C++,L);for(let L of E)d.setFloat32(C,L,!0),C+=4;for(let L of m[T]){for(let k of L)d.setUint8(C++,y(k));d.setUint8(C++,255)}});let g=new Uint32Array(2*e.length);g.set(e);for(let x=0;x<e.length;x+=3)g[e.length+x]=e[x]+o,g[e.length+x+1]=e[x+2]+o,g[e.length+x+2]=e[x+1]+o;return{vertices:l,indices:g,hairs:sx(n,t,h,m,e,i,r)}}function ix(n,t,e,i,r){if(t.dye)return t.dye;if(t.stuff===He.leather||t.stuff===He.rim)return[.11,.095,.09];if(t.stuff!==He.ear)return i(t.p,e);let{earBack:o,earRim:s,earInside:a}=n.coat,[c,u]=t.uv,f=Xe(Rt(.8,1,En(u))*Rt(.2,.4,c),Rt(.86,1,c));if(t.cover<1)return bn(Es(a[r]),Es(s[r]),.75*Rt(.35,1,f));let h=bn(Es(o[r]),Es(s[r]),.85*f);return bn(i(t.p,e),h,Rt(0,.12,c))}function rx(n,{p:t,stuff:e,cover:i,uv:r,part:o},s){if(e===He.ear){let[h,l]=r;if(i<1){let d=Xe(Rt(.45,.9,En(l)),1-Rt(.12,.4,h));return{length:Pe(26,9,Xe(Rt(.6,1,En(l)),Rt(.7,1,h))),width:.2,lift:.55,dense:Pe(.14,.6,d)}}return{length:Pe(8,5,Rt(0,.3,h)),width:.24,lift:.22,dense:1}}let{plain:a,home:c}=n.from??{plain:n,home:h=>h},u=a.nose.at[2]-c(t).z,f=Pe(2.2,6.5,Rt(12,110,u));return f=Pe(f,9.5,Rt(.4,.95,s.y)*Rt(170,240,u)),f=Pe(f,15,Rt(.1,.8,-s.y)*Rt(130,230,u)),f=Pe(f,13,Rt(255,300,u)),(o===$e.upperLid||o===$e.lowerLid)&&(f=vr(f,3.4)),{length:f,width:Pe(.2,.3,Rt(2,9,f)),lift:.24,dense:Rt(.35,.9,i)}}function ox(n){let t=new ArrayBuffer(n*Uh.arrayStride),e=new DataView(t),i=s=>Math.round(gi(s,-1,1)*127),r=s=>Math.round(gi(s)*255);function o(s,{p:a,n:c,flow:u,curl:f,lift:h,joint:l,share:d,sky:p,chance:m,length:b,width:y,dyes:[g,x]},S){let v=s*Uh.arrayStride;for(let M of[S*a.x,a.y,a.z])e.setFloat32(v,M/1e3,!0),v+=4;for(let M of[S*c.x,c.y,c.z,f,S*u.x,u.y,u.z,h])e.setInt8(v++,i(M));for(let M of[l,r(d),r(p),r(m)])e.setUint8(v++,M);for(let M of[...g,Kh(b/100),...x,y])e.setUint8(v++,r(M))}return{buffer:t,put:o}}function sx(n,t,e,i,r,o,s){let a=2*s.length,{buffer:c,put:u}=ox(a+o);if(s.forEach((x,S)=>{u(2*S,x,1),u(2*S+1,x,-1)}),!o)return c;let f=t.map((x,S)=>x.cover>.3&&(x.stuff===He.fur||x.stuff===He.ear)?rx(n,x,e[S]):void 0),h=new Float64Array(r.length/3),l=new K,d=new K,p=0;for(let x=0;x<h.length;x++){let S=[r[3*x],r[3*x+1],r[3*x+2]],v=l.copy(t[S[1]].p).sub(t[S[0]].p).cross(d.copy(t[S[2]].p).sub(t[S[0]].p)).length()/2,M=0;for(let _ of S){let w=f[_];w&&(M+=w.dense/(w.length*w.width)/3)}p+=v*M,h[x]=p}let m=Kd(4117),b=Math.round(o*.618),y=(x,S)=>S?y(S,x%S):x;for(;y(b,o)>1;)b++;let g=0;for(let x=0;x<o;x++){let S=(x+m())/o*p;for(;g<h.length-1&&h[g]<S;)g++;let v=m(),M=m();v+M>1&&(v=1-v,M=1-M);let _=[[r[3*g],1-v-M],[r[3*g+1],v],[r[3*g+2],M]],w=new K,A=new K,P=new K,E=[0,0,0,0,0,0],T=0,C=0,R=0,L=0,k=0,I=0;for(let[O,V]of _){let Y=t[O],$=f[O];w.addScaledVector(Y.p,V),A.addScaledVector(e[O],V),P.addScaledVector(Y.flow,V),L+=V*Y.share,k+=V*Y.sky,i[O].flat().forEach((J,ct)=>{E[ct]+=V*J}),$&&(T+=V*$.length,C+=V*$.width,R+=V*$.lift,I+=V)}let D=m()<.5?1:-1,N=.8+.4*m();T*=N/I,C/=I,R/=I,A.normalize(),P.addScaledVector(A,-P.dot(A)).normalize().addScaledVector(l.copy(A).cross(P),.42*(m()-.5)).normalize();let B=.91+.18*m(),F=E.map(O=>O*B);u(a+x*b%o,{p:w,n:A,flow:P,curl:m()-.5,lift:R*(.7+.6*m()),joint:t[_[0][0]].part,share:L,sky:k,chance:0,length:T,width:C,dyes:[F.slice(0,3),F.slice(3)]},D)}return c}var $d=[[0,0,.93],[.08,.05,.98],[.3,.24,.97],[.62,.58,.98],[.93,.95,1],[1,1,.98]],ax=[18,12,8,6];function Qd(n,t,e){let{at:i,build:{bone:r}}=Jn(n),o=ax[t],s=Array.from({length:o},(u,f)=>2*Math.PI*f/o),a=t>1?$d.filter((u,f)=>f!==1&&f!==3):$d,c=(u,f,h=!1)=>{for(let l of[1,-1]){let d=l>0?f:f.map(m=>m.map(([b,y,g])=>[-b,y,g]).reverse()),p=[l>0?yr[u]:Vh[yr[u]]];zd(e,d,m=>({joints:p,weights:[1],skin:eo.horn,lay:[0,-1,0],shade:h?.3:.55+.45*Math.min(1,m/2)}))}};for(let[u,f,h]of[["hoofL","pasternL",1],["clawL","fetlockL",.94]]){let[l,d,p]=i[u],[m,b,y]=i[f],g=r*h;for(let x of[-1,1]){let S=(A,P,E)=>s.map(T=>{let C=Math.cos(T),R=-Math.sin(T),L=Math.max(0,C),k=.013+.029*P,I=.0225-.003*P,D=R*x>0?.0112:.0082,N=1-(.12+.4*P)*L*L;return[l+g*(.0108*x+D*E*R*N-.0034*x*P*L**2),A,p+g*(-.001+(C>0?k:-I)*Math.abs(C)**.86)]}),v=d-.001*g;c(u,a.map(([A,P,E])=>S(v*(1-A),P,E)));let M=S(0,1,.98),_=[l+.0108*g*x,.0025*g,p+.004*g];if(c(u,[M,M.map(A=>[0,1,2].map(P=>A[P]+.55*(_[P]-A[P]))),M.map(()=>_)],!0),t>2)continue;c(f,[[0,.0062],[.35,.0066],[.7,.0046],[.92,.0022],[1,3e-4]].map(([A,P])=>s.filter((E,T)=>t<1||T%2===0).map(E=>[m+g*(x*(.0105+.004*A)+P*-Math.sin(E)*.85),b+g*(.004-.021*A+.35*P*Math.cos(E)),y+g*(-.0195-.009*A+P*Math.cos(E))])))}}}var Qt=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},{max:Cs,min:tp,abs:$h,hypot:ep}=Math;function np(n){let{at:t,build:{upper:[e,i,r],trunk:o,switch:s,mane:a}}=Jn(n),c=Wh(n),u=w0(n),f=t.thighL,h=[f[0]-.03*e,f[1]-.01*i,f[2]-.13*r],l=t.forearmL,d=t.shankL,p=t.cannonL,m=n.kind==="Red deer",b=n.kind==="Fallow deer",y=o[0][0],[,g,x]=t.tail1,S=t.tail2[1]-.165*s*i;return([v,M,_],[w,A,P])=>{let E=$h(v),T=v<0?-w:w,{middle:C,half:R,above:L,below:k}=c(Cs(y,_)),I=(M-C)/(M>C?L:k),D=E/R,N=Math.atan2(I,D)/(Math.PI/2),B=C+L-M+.45*E,F=Qt(1.5,1.15,ep(I,D))*Qt(y-.06,y+.02,_),O=Qt(x+.015*e,x-.015*e,_)*Qt(g+.02,g-.02,M)*Qt(.075*e,.05*e,E)*Qt(h[1]-.27*i,h[1]-.2*i,M),V=Qt(.02*r,-.2*r,_),Y=F*Qt(.1,-.35,A)*Qt(-.4+.14*V,-.62+.14*V,N)*Qt(t.armL[2]+.03*r,l[2],_),$=Qt(.15,.75,-T)*Qt(.02*e,.05*e,E),J=$*Qt(0,-.12*r,_)*Qt(d[1]+.02*i,d[1]+.15*i,M)*Qt(f[1]-.05,f[1]-.16*i,M),ct=$*Qt(.05*r,.12*r,_)*Qt(p[1]-.02,p[1]+.12*i,M)*Qt(l[1]+.1*i,l[1]-.02,M),yt=ep(E/(m?.115*e:.095*e),(M-h[1]+(m?.02:.055)*i)/((m?.15:.13)*i)),xt=Qt(1.15,.85,yt)*Qt(.15,.6,-P),Ct=Qt(.85,.98,-P)*Qt(f[1]-.3*i,f[1]-.2*i,M)*Qt(h[1]+.03,h[1]-.03,M)*Qt(.09*e,.05*e,E),zt=O*Cs(Qt(-.1,.5,P),Qt(.018*e,.028*e,E),b?0:Qt(S+.07*i,S+.03*i,M)),nt=b?.9*F*Qt(.075,.04,$h(N+.3+.05*Math.sin(41*_)))*Qt(l[2]+.01,l[2]-.06,_)*Qt(f[2]+.02*r,f[2]+.1*r,_):0,gt=m||b?Cs(nt,.8*Y,.55*J,.4*ct,xt*(1-O),b?zt:0):Cs(Y,J,.8*ct,Ct,zt),U=F*Qt(.86,.98,N),G=F*Qt(.3,.98,N),W=Qt(t.neck1[1],t.neck2[1],M)*Qt(-.2,-.8,P)*Qt(0,.1,-u(v,M,_)),et=Qt(.5,0,$h(yt-1.12)/.3)*Qt(.1,.5,-P)*(1-O)*Qt(.25,.6,E/(.1*e)),H=m&&a>.03?.5*Qt(t.neck1[2]-.16*r,t.neck1[2]+.06*r,_)*Qt(l[1],l[1]+.15*i,M)*Qt(0,-.12,u(v,M,_)):0,X=b?Cs(.85*U,.16*G,.9*et,O*(1-zt)):Cs(.62*U,.42*G,.42*W,m?.55*et:0,H,.25*O*(1-zt)),tt=Qt(t.neck1[2]-.1*r,t.neck1[2],_)*Qt(.2,-.5,A)*Qt(0,-.1,u(v,M,_)),Q=Qt(.1,.7,-P)*Qt(1.9,1,yt);return{longer:1+.9*tt+.8*Q*(1-O)+.5*Y,white:tp(1,gt),dark:tp(1,X)*(1-.8*gt),down:B}}}var A0=[{trunk:.009,leg:[.0045,.011],head:2,hairs:6e4},{trunk:.016,leg:[.007,.02],head:1,hairs:18e3},{trunk:.03,leg:[.0105,.036],head:0,hairs:0},{trunk:.05,leg:[.015,.06],head:0,hairs:0}],nT=A0.length;function cx(n,t){let{at:e,skull:i,build:{upper:[r,o,s],bone:a}}=Jn(n),c=new Ts(_0(n)),{trunk:u,leg:f}=A0[t],[h,l]=f.map(M=>M*Math.min(1,a)),d=w0(n),p=.3*u,m=e.forearmL[1]-.07*o,b=-.72*s,y=new Da,g=np(n),x=(M,_,w)=>{let{white:A,dark:P,down:E,longer:T}=g(M,_);return{thin:P,spare:A,own:E,fur:w*T}};Gh(c,{min:[0,m-.08,b],max:[.34*r,e.head[1]+.3*i,e.head[2]+.7*i],cell:[u,u,u],keep:(M,_,w)=>Math.min(_-m+p,.04*i-d(M,_,w))},y,x);let S=Math.max(e.pasternL[1],e.fetlockL[1])+.03*a,v=.3*h;for(let[M,_,w]of[[S-v,m+p,l],[-1,S+v,h]])Gh(c,{min:[.02*r,Math.max(-.01,M-2*w),b],max:[.2*r,_+.05,.5*s],cell:[h,w,h],keep:(A,P)=>Math.min(P-M,_-P)},y,x);return Qd(n,t,y),y.done()}function ip({part:n,animal:t,level:e,age:i=0,seed:r=0}){if(n==="body"){let s=cx(t,e),{hairs:a}=A0[e];return a?{...s,hairs:qd(s,a)}:s}if(n==="head")return Jd(Yd(t),A0[e].head);let o=new Da;return Wd(t,i,r,e,o),o.done()}function Oa(n){return!n.hallBypass&&n.hallBays>0}function Dn(n,t=n.resortEnabled){return Oa(n)?n.hallCut>=2?"gallery":"landscape":t&&n.resortReplace?"pool":"landscape"}function qt(n){let t={},e={},i={};for(let r of Object.keys(n)){let[o,s,a,c,u,f,h]=n[r];t[r]=o,e[r]=[s,a,c,u,f],i[r]=h}return{controls:e,defaults:t,advice:i}}function Qe({dials:n,choices:t,texts:e,...i}){let r=Object.entries(t??{}),o=Object.entries(e??{}),s=Object.fromEntries(r.map(([a,[c]])=>[a,c]));return{...i,controls:n?.controls??{},starts:s,defaults:{...Object.fromEntries(o.map(([a,[c]])=>[a,c])),...n?.defaults,...s},readers:Object.fromEntries(o.map(([a,[,,c]])=>[a,c])),advice:{...n?.advice,...Object.fromEntries([...r.map(([a,[,,,c]])=>[a,c]),...o.map(([a,[,c]])=>[a,c])])},choices:Object.fromEntries(r.map(([a,[,c,u]])=>[a,[c,u]]))}}var Qh=qt({slabHeight:[3.6,"Height",1,7,.05,"m","Distance from the foot of the slab to the top."],slabWidth:[1.6,"Width",.35,2.6,.01,"m","Width of the broad face."],slabDepth:[.4,"Thickness",.08,1.4,.01,"m","Distance between front and back."],slabBevel:[.008,"Bevel",.002,.035,.001,"m","Cut a narrow facet along each edge."],slabYaw:[0,"Turn",-180,180,1,"\xB0","Rotate around the vertical axis in the pool."],slabLift:[0,"Lift",0,2,.01,"m","Suspend the slab above its outcrop."],slabValue:[1,"Brightness",0,100,1,"%","Set how much light the dark stone returns."],slabTint:[215,"Stone hue",0,360,1,"\xB0","Colour the body of the slab. Raise brightness and saturation to see it."],slabChroma:[8,"Saturation",0,100,1,"%","Move from neutral black and grey toward coloured stone."],slabPolish:[12,"Polish",0,100,1,"%","Bring reflections into focus."],slabMetal:[0,"Metal",0,100,1,"%","Shift the finish from stone to metal."],slabGrain:[0,"Grain",0,100,1,"%","Reveal pores in the finish."],slabHue:[198,"Light hue",0,360,1,"\xB0","Colour the edge, seams and moving light."],slabEdge:[0,"Rim light",0,4,.01,"\xD7","Light the edges of the slab."],slabReach:[18,"Rim width",1,100,1,"mm","Spread the rim inward over each plane."],slabLines:[1,"Seams",1,16,1,"","Repeat the illuminated channels across the face."],slabSlit:[0,"Seam light",0,4,.01,"\xD7","Light narrow vertical channels."],slabCut:[8,"Seam width",1,60,1,"mm","Set the width of each channel."],slabSweep:[0,"Scan light",0,4,.01,"\xD7","Send a band of light around all four walls."],slabSpeed:[.18,"Travel speed",-1,1,.01,"Hz","Set cycles per second. Negative values move downward."],slabBands:[1,"Scan bands",1,12,1,"","Repeat the moving band up the monolith."],slabSoft:[4,"Band width",1,40,1,"%","Broaden each moving band."],slabBeat:[0,"Light pulse",0,100,1,"%","Breathe the brightness of all three light sources."],slabRate:[.32,"Pulse rate",.02,2,.01,"Hz","Set the number of light pulses per second."]}),lx=Object.keys(Qh.controls),hT=Qh.defaults,rp=lx.slice(0,6),uT=Qe({lock:"Landscape",dials:Qh,ground:rp,words:"altar monolith slab 2001"});var mT=qt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The weir stays at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the pace of each welding pass. Zero holds the sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps and the veins under each arch."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function T0(n){return n.machineHoist>0||n.machinePylons>0||n.machineHull>0||Math.max(n.machineRibs,n.machineArms,n.machineBays,n.machineCrew,n.machineLab,n.machineCables,n.machineWeld,n.machineCranes)>=.5}function wr(n){return n.machineCut>0&&T0(n)}function za(n){let t=Math.min(5.35,n.machineWidth-1.1);return n.machineWidth-1.2-(t-1.2)*(n.machineReach-.1)/.9}function op(n){return{y:Math.max(.34,n.machineLift-1.72),z:n.machineZ+.19}}var P0=(n,t,e)=>{let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)},no=(n,t,e)=>n+(t-n)*e;function Rs(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1442695041)|0;return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)&16777215)/16777216}function tn(n,t,e){let i=Math.floor(n),r=Math.floor(t),o=P0(0,1,n-i),s=P0(0,1,t-r);return no(no(Rs(i,r,e),Rs(i+1,r,e),o),no(Rs(i,r+1,e),Rs(i+1,r+1,e),o),s)}var sp=(n,t,e)=>t?n.wander*(2*tn(.83*e+3.7*t,1.5+t,n.seed)-1):0,hx=(n,t)=>1-(1-Math.min(1,Math.max(0,t/n.nose)))**n.curve;function ux({across:n,y:t,size:e},i,r,o){let s=(i-n)/e,a=(r-t)/e,c=s*s+(a>0?4:.6)*a*a+.5*(tn(2.1*i/e+50,2.3*r/e,o)-.5);return c<1?.95*e*Math.min(1,1-c)**.6:0}function io(n,t,e){let i=t-n.x,{steps:r}=n,o=Math.min(n.top-n.foot,Math.max(0,n.top-e))/n.top,s=n.run*o+4*n.bulge*o*Math.max(0,1-o),a=r[0].middle,c=r[0].half;for(let p=0;p<r.length;p++){let m=r[p],b=m.y+sp(n,p,i)-e;if(b<=0)break;let y=hx(m,b);s+=m.depth*(p?1+(.4+2*n.wander)*(tn(1.17*i,9.5+p,n.seed)-.5):1)*y;let g=(b-m.nose)/Math.max(.05,m.y-m.nose-(r[p+1]?.y??n.foot));a=no(a,m.middle,y),c=no(c,m.half*no(1,m.flare,Math.min(1,Math.max(0,g))),y),g>0&&g<1&&(s-=m.cut*Math.sin(Math.PI*g**.6))}let u=Math.max(0,Math.abs(i-a)-c);s+=n.notch*(1-Math.exp(-u*u/.2));let f=(e+.5*n.bed*tn(.6*i,21.5,n.seed))/n.bed,h=Math.floor(f),l=no(Rs(h,5,n.seed),Rs(h+1,5,n.seed),P0(.72,1,f-h))-.5;s+=n.beds*l*(.3+1.4*tn(.9*i,.7*h,n.seed)),s+=n.lumps*(tn(.71*i+40,.93*e,n.seed)+.4*tn(2.3*i,2.9*e+20,n.seed)-.7);let d=Math.min(1,Math.abs(i)/n.half);return s+=n.bow*(1-d*d),n.boss&&(s+=ux(n.boss,i,e,n.seed)),n.z-r[0].depth+no(s,r[0].depth-n.back,P0(n.half,n.half+n.fade,Math.abs(i)))}function Va(n,t){return n.steps.map((e,i)=>{let r=e.y+sp(n,i,t-n.x),o=r-e.nose;return{y:r,back:io(n,t,r),nose:o,brink:io(n,t,o)}})}var tu=n=>Math.min(1,Math.max(0,n)),bi=n=>{let t=tu(n);return t*t*(3-2*t)},ap=(n,t,e)=>n+e*(t-n);function cp(n,t){let e=tu(t/n.riverLength),i=bi((e-.71)/.29);return-.72+n.meander*Math.min(1,n.riverLength/12)*(Math.sin(5*e)*bi(e/.3)-.41*i)}function ko(n,t){let e=bi((t/n.riverLength-.71)/.29),i=bi(t/Math.min(4.5,n.riverLength*.51)),r=ap(3.9*n.lip,n.riverWidth*(1+.052*Math.sin(t*1.45)+.033*Math.sin(t*2.7)),i);return{x:cp(n,t),half:r*(.5-.21*e),y:6.48+(n.riverGrade*t+.11)*bi(t/1.35)}}function Io(n){return n.fallStrength>0&&(n.waterfallShape==="Horseshoe"||n.waterfallShape==="Victoria")}function eu(n,t,e,i=Math.min(5,n.riverLength)){let r=n.fallStrength*.01*(1-bi(t/i));return n.waterfallShape==="Victoria"?3.1*e*r:n.waterfallShape!=="Horseshoe"?0:3.7*r*(Math.sin(2.73*e)-1.75*e+17.6*e**5*(1-.7*bi(t/3)))}function fx(n,t,e,i){let r=n.fallStrength*.01*(1-bi(t/Math.min(5,n.riverLength)));if(n.waterfallShape==="Victoria")return e/(i+3.1*r);if(n.waterfallShape!=="Horseshoe"||!r)return e/i;let o=3.7*r,s=17.6*(1-.7*bi(t/3)),a=Math.max(-.5,Math.min(.5,e/(i+.98*o)));for(let c=0;c<5;c++){let u=s*a**4,f=i*a+o*(Math.sin(2.73*a)+a*(u-1.75))-e;if(Math.abs(f)<1e-10)break;let h=i+o*(2.73*Math.cos(2.73*a)-1.75+5*u);a=Math.max(-.5,Math.min(.5,a-f/h))}return a}function dx(n,t){return(n.waterfallShape==="Victoria"?.23*Math.sin(12*t)+.17*Math.sin(27*t):3.7*(1-Math.cos(2.73*t)))*n.fallStrength*.01}function px(n,t,e,i){if(n+e+i<-1e-8)return-1;let r=Math.max(0,n);for(let o=0;o<6;o++){let s=tu(r/1.45),a=r/t,c=n-r+e*(1-bi(s))+i*(1-bi(a));if(Math.abs(c)<1e-10)break;let u=1+6*e*s*(1-s)/1.45+6*i*a*(1-a)/t;r=Math.max(0,Math.min(t,r+c/u))}return r}function Ga(n,t){let e=-3.26-t,i=Math.abs(n+.72),r=Math.min(1,Math.max(0,(i-2.7)/2.2)+Math.max(0,(e-20)/3)),o=.64*Math.sin(n*.8+t*.74)+.52*Math.cos(t*.64-n*.23),s=Math.sin(n*4.35+t*2.17)*Math.cos(t*3.71-n)*.24;return 6.48+r*(.55+o+s)-Math.max(0,i-10,1.7*(e-22))**1.45}var Ls=(n,t)=>ko(n,t).half+(Io(n)?eu(n,t,.5):0),nu=(n,t)=>Io(n)?dx(n,Math.min(.5,Math.max(-.5,fx(n,0,t- -.72,3.9*n.lip)))):0;function iu(n,t,e){let i=n.riverEnabled?Math.min(5,n.riverLength):5;if(!Io(n)||-3.26-e>=i)return e;let r=nu(n,t),o=Math.max(0,-3.26-e);for(let s=0;s<4;s++){let a=Math.abs(t-cp(n,o))-Ls(n,o);if(o=px(-3.26-e,i,0,r*(1-bi((a-1.2)/3.8))),o<0)return e}return-3.26-o}function lp(n,t,e){let i=Math.max(0,-3.26-e),{x:r,y:o}=ko(n,i),s=Ls(n,i),a=Math.abs(t-r)-s,c=n.riverLength,u=-.72+(a>0?Math.sign(t-r)*(3+a):3*(t-r)/s),f=i+Math.min(1,.07*c)*(.55+.33*Math.sin(2.2*t)+.19*Math.sin(4.1*t)),h=.8+Math.sin(e*2.13+t)*.06+.065*Math.sin(t*1.74-e*.7),l=1.06+.29*Math.sin(1.74*t)+.44*Math.cos(e+.91*t);return o+ap(h,Math.max(h,l),bi((f-c+1.19)/1.03))+Ga(u,e)-6.48}var mx=qt({cliffBelly:[62,"Cliff face",-100,100,1,"%","Turn the face from an undercut bowl into a bulging slope. Zero stands it upright."],cliffShore:[-62,"Shoreline",-100,100,1,"%","Bend the cliff around the falls. Low values make a headland with open lake beside it. High values close it into a cove."],cliffCap:[.8,"Cap overhang",0,1.5,.01,"m","Let the hard gray beds at the top reach out over the softer stone below them."],cliffLedges:[50,"Ledges",0,100,1,"%","Wear the soft beds back so that the hard ones stand out as ledges. Zero leaves the face smooth."],cliffSeeps:[60,"Mineral stripes",0,100,1,"%","Stain the cliff with iron, manganese and algae where water seeps out between the beds."],cliffCaves:[50,"Shore caves",0,100,1,"%","Let the waves cut caves and a notch into the foot of the cliff."],cliffTrees:[60,"Trees on the edge",0,100,1,"%","Grow birch, maple and spruce along the top. Some lean out over the lake."],cliffShallows:[4,"Shallow water",0,14,.1,"m","Set how far the sandy shelf reaches out from the cliff before the lake turns deep and blue."]}),hp=["cliffBelly","cliffShore","cliffCap","cliffLedges","cliffCaves","cliffShallows"],AT=Qe({lock:"Landscape",dials:mx,ground:hp,words:"sandstone lake shore headland"}),No=n=>n.region==="Lake cliff";var Fo=(n,t,e)=>Math.min(e,Math.max(t,n)),Oe=(n,t,e)=>n+(t-n)*e,xe=(n,t,e)=>{let i=Fo((e-n)/(t-n),0,1);return i*i*(3-2*i)},Ar=-.72,Do=-3.26,ru=6.48,Vn=5.62,ou=1.12,Tr=.15,gx=n=>Math.round(n.terrainSeed)%997+11;function bx(n){let t=Math.max(0,n.cliffBelly/100),e=Math.max(0,-n.cliffBelly/100),i=n.cliffLedges/50;return{x:Ar,top:6.44,z:Do+.06,foot:-n.depth-.4,half:400,fade:1,back:0,run:.55+5.4*t-.2*e,bulge:-1.15*t-1.75*e,notch:0,beds:.03+(.085-.04*t)*i,bed:Tr,lumps:.1+.05*t,wander:.06,bow:0,seed:gx(n),steps:[{y:6.44,nose:.14,depth:2.4,curve:5,middle:0,half:400,cut:.2+.5*Math.min(1,n.cliffCap),flare:1},{y:ou,nose:.12,depth:.16+.12*i,curve:3,middle:0,half:400,cut:.95*t,flare:1}]}}function su(n){let t=bx(n),e={...t,beds:0},{seed:i}=t,r=Bo(n)?au(n):void 0,o=!r&&Io(n),s=1.95*n.lip+(o?eu(n,0,.5):0),a=r?r.half-.6:s+.5,c=r&&{...r,half:400,bow:0},u=(U,G)=>io(c,Ar+U,G)-Do+Oe(-.07,.04,xe(r.half-.7,r.half-.05,Math.abs(U)))+r.bow*(1-Math.min(1,Math.abs(U)/r.half)**2),f=(U,G,W=0)=>tn(U,W+100*G,i),h=(U,G)=>tn(U,100*G,i),l=n.cliffShore/100,d=Math.max(0,n.cliffBelly/100),p=n.cliffCaves/100,m=.25,b=110,y=b/m,g=.61*i,x=r?Math.max(0,r.half-2.6):o?Math.max(0,s-1.4):0,S=U=>{let G=Math.sign(U),W=Math.abs(U),et=Math.max(0,W-x),H=l<0?(G<0?1.75:.16)*-l*xe(3.6,9.2,et):.98*G*l*xe(2.6,8.2,et),X=xe(G<0?15:22,G<0?30:40,W),tt=.42*Math.sin(.113*W+.7*G+g)*xe(9,26,W)+.2*Math.sin(.31*W+2*g)*xe(6,14,W);return H*(1-(l<0&&G<0?.66:.86)*X)+tt-1.25*G*xe(82,102,W)},v=U=>U.map(G=>({...G,z:G.z+nu(n,G.x)*(1-xe(s+.8,s+8,Math.abs(G.x-Ar)))})),M=U=>{let G=[{x:Ar,z:0,nx:0,nz:1}],W=Ar,et=0;for(let H=1;H<=y;H++){let X=S(U*(H-.5)*m);W+=U*Math.cos(X)*m,et+=U*Math.sin(X)*m;let tt=S(U*H*m);G.push({x:W,z:et,nx:-Math.sin(tt),nz:Math.cos(tt)})}return o?v(G):G},_=M(-1),w=M(1),A=(U,G)=>G.some(({x:W,z:et})=>et>-1||et<-n.riverLength-2?!1:U*(W-ko(n,-et).x)<Ls(n,-et)+3.4);for(;n.riverEnabled&&x<14&&(A(-1,_)||A(1,w));)x++,_=M(-1),w=M(1);function P(U){let G=U<0?_:w,W=Math.min(y-1e-6,Math.abs(U)/m),et=Math.floor(W),H=W-et,X=G[et],tt=G[et+1],Q=Oe(X.nx,tt.nx,H),ot=Oe(X.nz,tt.nz,H),_t=Math.hypot(Q,ot);return{x:Oe(X.x,tt.x,H),z:Oe(X.z,tt.z,H)+Do,nx:Q/_t,nz:ot/_t}}let E=Array.from({length:34},(U,G)=>{let W=G%2?1:-1,et=h(G,33)<.4,H=(.4+.9*h(G,2)**2)*(et?1.8:1),X=(.45+.75*h(G,3))*(et?.45:1),tt=W*(4.1+2.9*Math.floor(G/2)+2.2*h(G,1));return[0,1,2].map(Q=>({at:tt+Q*(Q%2?1:-1)*H*(.45+.5*h(3*G+Q,34)),wide:H*(Q?.45+.6*h(3*G+Q,35):1),high:X*(Q?.35+.75*h(3*G+Q,36):1),deep:(.9+1.2*h(G,4))*(Q?.5+.5*h(3*G+Q,37):1),lean:1.5*(h(3*G+Q,42)-.5)}))}).flat(),T=U=>Math.floor(U*.43+.8*h(Math.floor(U/5),4));function C(U,G){let W=.55+.95*h(G,5),et=Q=>Q/W+2.7*f(Q*.21,6)+5*h(G,3),H=et(U),X=Math.abs(H-Math.round(H))*W,tt=X<.08?Math.abs(et(U+.02)-et(U-.02))*W/.04:1;return{crack:X/Math.min(1,Math.max(.01,tt)),id:Math.floor(H)+131*G}}let R=U=>.42*h(C(U,90).id,15)**2+.16*f(U*2.3,16),L=U=>1-xe(s+.1,s+.55,Math.abs(U)),k=U=>xe(a,a+2.8,Math.abs(U)),I=U=>1.95*n.lip+(s-1.95*n.lip)*(1-xe(0,5,U));function D(U,G){let W=o?iu(n,U,G):G,et=Math.max(0,Do-W),H=Math.abs(U-Ar),X=.5*Math.sin(.21*U+.13*W+g)+.32*Math.sin(.47*U-.3*W+1.3)+.09*Math.sin(1.9*U+1.1*W),tt=7.5+.034*Fo(U,-10,26)+.34*X+.05*Math.min(et,14);if(!n.riverEnabled){let Gt=I(et)+.12+.2*Math.sin(et);return Oe(tt,6.44+.3*xe(1.9,3.4,et),(1-xe(Gt,Gt+.45,H))*(1-xe(4,7,et)))}let Q=xe(.12,.6,et),{x:ot,y:_t}=ko(n,et),bt=Math.abs(U-ot)-Ls(n,et),St=Oe(lp(n,U,W)-.05,tt,Math.max(xe(3.8,9,bt),xe(18,21.5,et))),Bt=Oe(.12+.2*Math.sin(et),.9,Q),Lt=(1-xe(Bt,Bt+Oe(.45,.8,Q),bt))*(1-xe(n.riverLength,n.riverLength+2,et));return Oe(Oe(tt,St,Q),Oe(6.44,Math.min(ru-1.05,_t-n.riverDepth-.3),Q),Lt)}function N(U,G){let W=Math.max(0,Do-(o?iu(n,U,G):G));return n.riverEnabled?Math.abs(U-ko(n,W).x)-Ls(n,W):Math.abs(U-Ar)-I(W)}let B=n.riverEnabled?Math.min(ru-1.05,ko(n,0).y-n.riverDepth-.3):1/0,F=NaN,O=[];function V(U,G,W){let{x:et,z:H,nx:X,nz:tt}=P(U);U!==F&&(O=[]),F=U;let Q=W;for(let ot=.16,_t=0;-ot>Q-.1;ot+=.08,_t++){let bt=ot+.4,St=O[_t]??D(et-X*bt,H-tt*bt),Bt=St-.12-G;O[_t]=St,Q=Math.max(Q,.1-ot-2.5*Math.max(0,Bt))}return Q}let Y=(U,G)=>xe(.36,.5,tn(.13*G,6000.5+3.7*U,i));function $(U,G){let W=G/Tr+.5*tn(.6*U,21.5,i),et=Math.floor(W),H=xe(.72,1,W-et),X=ot=>{let _t=h(ot,61);return 1.5*(h(ot,60)-.5)+(_t>.8?2*xe(.4,.75,tn(.16*U,6200.5+2.9*ot,i)):0)},tt=ot=>Oe(X(ot),Oe(X(ot-1),Oe(X(ot-2),X(ot-3),Y(ot-2,U)),Y(ot-1,U)),Y(ot,U)),Q=H>0?Oe(tt(et),tt(et+1),H):tt(et);return t.beds*Q*Oe(1,.35,xe(Vn-1.3,Vn-.5,G))*(.2+1.5*tn(.9*U,.7*et+6400,i))}let J=ct();function ct(){let U=[],W=[];for(let H=Math.ceil(Vn/Tr);H<8.4/Tr;H++){let X=T(H),tt=W.at(-1);tt?.course===X?tt.high=H:W.push({course:X,low:H,high:H})}let et=(H,X)=>.34*h(C(X,H).id,7)+.13*h(H,9);for(let H=1;H<W.length-1;H++){let{course:X,low:tt,high:Q}=W[H],ot=W[H-1].course,_t=W[H+1].course;if(Q-tt>2)continue;let bt=C(-45,X).id;for(let St=-45;St<45;St+=.05){let Bt=C(St,X).id;if(Bt===bt)continue;bt=Bt;let Lt=[et(X,St-.1),et(X,St+.1),et(ot,St),et(_t,St)],Gt=1-xe(.08,.18,Math.max(...Lt)-Math.min(...Lt));Gt>0&&U.push({at:St,low:tt,high:Q,depth:1-.85*Gt})}}return U}function yt(U,G){for(let W of J)if(G>=W.low&&G<=W.high&&Math.abs(U-W.at)<.3)return W.depth;return 1}function xt(U,G){let W=L(U),et=k(U),H=io(et<1?t:e,Ar+U,G)-Do;if(et>0&&(H=et<1?Oe(H,io(e,Ar+U,G)-Do+$(U,G),et):H+$(U,G)),G>Vn-.25&&W<1){let X=G/Tr+.5*tn(.6*U,21.5,i),tt=Math.floor(X),Q=xe(.72,1,X-tt),ot=St=>{let Bt=T(St),{crack:Lt,id:Gt}=C(U,Bt);return .34*(h(Gt,7)-.55)-.13*(Lt<.08?(1-xe(0,.08,Lt))*yt(U,St):0)+.13*(h(Bt,9)-.5)+.07*(h(St,10)-.5)*(.3+1.4*f(U*1.4+7*St,10))},bt=n.cliffCap*(.5+.8*f(U*.33,8))+Oe(ot(tt),ot(tt+1),Q)-.25*xe(6.9,7.7,G)**2;H=Oe(H,r?Math.max(bt,u(U,G)+.2+.5*bt):bt,xe(Vn-.16,Vn+.02,G)*(1-W))}if(et>0&&G<2.1&&d>0){let X=G/.31+.8*tn(.35*U,41.5,i),tt=Math.floor(X),Q=xe(.66,1,X-tt),ot=Oe(h(tt,17),h(tt+1,17),Q)*(.35+f(U*.8+5*tt,18));H+=et*.42*(n.cliffLedges/50)*d*xe(2.1,1.1,G)*(ot-.3)}if(et>0&&G<Vn){let X=Fo((Vn-G)/Vn,0,1),tt=f(U*.13,11)-.45;H+=et*X*(3*d*tt+.8*(f(U*.42,12)-.5)+.3*(f(U*1.6,13,.3*G)-.5)),H+=et*X**1.4*2*d*Math.max(0,-l)*Math.exp(-(((U+4.6)/3.2)**2))}if(r){let X=xe(a,a+6.5,Math.abs(U));X<1&&(H=Oe(u(U,G),H,Oe(X,1,xe(Vn-.16,Vn+.02,G)*(1-W))))}else if(et<1&&G<6.2){let X=1.42*n.reach*Math.sqrt(1-Math.max(0,G)/ru)-.42,tt=Math.max(0,H-X+.12);H-=(1-et)*(tt*tt)/(tt+.24)}return H<0&&G<6.2&&G>B-.9?V(U,G,H):H}function Ct(U,G){let W=xt(U,G),et=k(U);if(et<=0||G>=1.7)return W;let H=(.1+.6*p*f(U*.38,14))*Math.exp(-(((Math.max(G,-.1)-.05)/.27)**2)),X=0;if(p>0){let tt=.62*(f(U*1.9,38,.8*G)-.5)+.34*(f(U*4.3,39,2.6*G)-.5)+.16*(f(U*9.7,40,6.5*G)-.5);for(let Q of E){let ot=(U-Q.at+.3*tt+Q.lean*Math.max(0,G))/(Q.wide*(.55+.75*p));if(Math.abs(ot)>=1.4)continue;let _t=Q.high*(.5+.8*p),bt=G>0?G/_t:0,St=ot*ot+bt*bt+.9*tt;St<1&&(X=Math.max(X,Q.deep*p*xe(0,Math.max(.3,.27/_t),1-St)*(.8+.4*f(U*2.7,41,2*G))))}}return W-=et*(H+X),W}let zt=(U,G)=>Tr*(G-.5*tn(.6*U,21.5,i)),nt=U=>r?xe(r.half-.6,r.half+2.5,Math.abs(U)):1,gt=p>0?E.flatMap(U=>[-1,1].map(G=>{let W=U.wide*(.55+.75*p);return{at:U.at+G*W,wide:.45*W+.2}})):[];return{seed:i,front:t,spot:P,notch:L,top:D,bankEdge:N,broken:R,mouths:gt,face:xt,out:Ct,veers:nt,bedLine:zt,chance:h,noise:f,reach:b-1}}function up({face:n,veers:t}){let s=Math.round(160)+1,a=new Float32Array(s*15),c=(u,f)=>{let h=Fo((f+60)/.75,0,s-1.001),l=Math.floor(h),d=h-l,p=u*s+l;return Oe(a[p],a[p+1],d)};for(let u=1;u<15;u++){let f=Vn-(u-.5)*.4;for(let h=0;h<s;h++){let l=h*.75-60,d=(n(l+.6,f)-n(l-.6,f))/1.2,p=(n(l,f-.45)-n(l,f+.3))/.75,m=l+.4*Fo(d*Math.max(0,p)/(1+d*d),-.9,.9);a[u*s+h]=Fo(c(u-1,m)+m-l,-2.9,2.9)}}return(u,f)=>{let h=Fo((Vn-f)/.4,0,13.999),l=Math.floor(h);return t(u)*Oe(c(l,u),c(l+1,u),h-l)}}var xx=qt({stainTannin:[0,"Tannin",0,1,.01,"\xD7","Stain the water like tea, as cedar bogs do. Deep, clear water turns amber, then root beer, then nearly black. Thin and bubbly water stays cream. Water tint paints over it."],stainSilt:[0,"Silt",0,1,.01,"\xD7","Cloud the water with clay, as after heavy rain. It hides the bottom and lightens deep water."],stainClay:[.5,"Clay color",0,1,.01,"","Go from gray through yellow to red clay. Needs Silt."],stainStreaks:[.5,"Clear streaks",0,1,.01,"\xD7","Let tongues of clear water run down from the lip, where the stain shows between the foam. Needs Tannin or Silt."]}),kT=Qe({lock:"Falls & river",dials:xx});var dp=qt({slideRun:[0,"Rock slope",0,8,.05,"m","Let the water run down rock instead of falling free. Set how far the rock reaches out from the lip to the pool. Zero is a free fall."],slideSteps:[3,"Steps",1,7,1,"","Break the rock into ledges. The water drops off each one and lands on the next. One is a single long slide. Needs Rock slope."],slideLedge:[.55,"Ledge depth",0,1,.01,"\xD7","Give more of the slope to level ledges and make the faces between them steeper. Needs two steps or more."],slideRound:[.5,"Rounded edges",0,1,.01,"\xD7","Wear the edges of the ledges round, so that water follows them. Sharp edges throw it clear."],slideBulge:[0,"Bulge",-1.5,2,.01,"m","Swell the middle of the rock outward, or hollow it into a bowl."],slideCut:[0,"Undercut",0,1,.01,"m","Hollow the rock below each edge. The water falls free in front of it."],slideGather:[.3,"Gather or spread",-1,1,.01,"\xD7","Draw the water into a narrow chute on its way down, or let it spread into a fan."],slideBeds:[.15,"Thin beds",0,1,.01,"\xD7","Roughen smooth stone with thin layers. The water turns white where it trips over them."]}),Mx=Object.keys(dp.defaults),GT=Qe({lock:"Falls & river",dials:dp,ground:Mx});function Sx(n){return n.space!=="Gorge"||n.pattern!=="None"?"This world has no gorge, so the falls have no rock to run down.":n.region==="Power station"?"The power station takes the place of the falls here.":n.riverEnabled?"Upstream river is on, and its falls don\u2019t run down rock yet.":n.hardFloor?"Hard floor is on, and falls onto it don\u2019t run down rock yet.":["Horseshoe","Victoria","Multnomah","Latourell"].includes(n.waterfallShape)?`${n.waterfallShape} falls take a path of their own that doesn\u2019t run down rock yet.`:""}var Bo=n=>n.slideRun>0&&!Sx(n);var pp=(n,t,e,i,r,o)=>{let s=Math.abs(n+.72);return t<1.4&&t+r>.4&&s>2.4&&s-i<3.9&&e+o>-2.4&&e-o<2.6};var Wa=6.43,fp=(n,t,e)=>n+(t-n)*e;function au(n){let t=Math.round(n.terrainSeed)+11,e=Math.round(n.slideSteps),i=(_,w)=>tn(5.5*_+.5,3.5*w+.5,t),r=(_,w,A)=>{let P=Array.from({length:e},(T,C)=>(w+i(C,_))**A),E=P.reduce((T,C)=>T+C,0);return P.map(T=>T/E)},o=r(1,.3,2.2),s=r(2,.4,1.4),a=e>1?n.slideRun*n.slideLedge:0,c=1.95*n.lip,u=n.slideGather,f=1-s[0],h=Wa,l=0,d=.6*Math.min(1,Math.max(0,c-1)),p=o.map((_,w)=>{let A=_*Wa,P=h,E=e>1?w/(e-1):0;h-=A,w&&(l+=(.35+.3*Math.max(0,u))*Math.min(1,1.2/c)*(2*i(w,3)-1)),w===e-1&&(l=.19);let T=u>0?fp(1,1-.78*u,E**1.3):fp(1,1-1.5*u,E),C=(u<0&&e===1?c:c*T*(w?.68+.62*i(w,4):1))+.06;return{y:P,middle:l,half:C,nose:Math.min(.72*A,.07+n.slideRound*(w?.5:.32)),depth:w?a*s[w]/f:2.55+d,curve:w?4:5,cut:n.slideCut*(w?.75:1),flare:e>1?1:u<0?1-u*(.5+1.8/Math.max(.3,n.lip)):1-.7*u}}),m=Math.max(...p.map(_=>Math.abs(_.middle)+_.half*Math.max(1,_.flare))),b={x:-.72,top:Wa,z:d-3.24,foot:-n.depth,half:Math.max(2.6,m+.9),fade:1.7,back:1.7,run:n.slideRun-a,bulge:n.slideBulge,notch:.16+.5*Math.max(0,u),beds:.02+.22*n.slideBeds,bed:.17+.16*i(0,5),lumps:.1+.08*n.slideBeds,wander:e>1?Math.min(.42,.45*Math.min(...p.map((_,w)=>o[w]*Wa-_.nose))):0,bow:.22,seed:t,steps:p},y=e>2?vx(b):b,g=p.map((_,w)=>({v:_,i:w,height:o[w]*Wa})).filter(({v:_,height:w},A)=>A&&w>1&&_.half>.8).sort((_,w)=>w.height-_.height)[0];if(!g)return y;let{v:x,i:S}=g,v=Math.min(.38,.14+.1*x.half),M=x.middle+(i(0,6)>.5?1:-1)*(.2+.4*i(1,6))*x.half;return{...y,boss:{across:M,y:Va(y,y.x+M)[S].nose-.3*v,size:v}}}function vx(n){let t=.7*Math.max(...n.steps.map(i=>i.half));return Array.from({length:8},(i,r)=>{let o={...n,seed:n.seed+r},s=Va(o,n.x-t),c=Va(o,n.x+t).map((u,f)=>u.y-s[f].y);return{front:o,least:Math.min(...c.slice(1).map((u,f)=>Math.abs(u-c[f])))}}).reduce((i,r)=>r.least>i.least?r:i).front}var _x=qt({boilAway:[0,"Boils away",0,1,.01,"\xD7","Let the falling water boil in mid-air. It froths, tears into threads and turns to a bank of fog. At 1 none of it lands."],boilLevel:[.5,"Boiled off by",.2,.95,.01,"","Set how far down the last of the water turns to fog, from 0 at the lip to 1 at the pool. Needs Boils away."],boilBank:[1,"Fog bank size",.3,2,.01,"\xD7","Set how far the fog billows out around the falls. Needs Boils away."]}),jT=Qe({lock:"Falls & river",dials:_x,words:"alien evaporate vaporize flash steam sublimate mid-air"});var cu=qt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),wx={...cu.defaults,worksEnabled:!1,worksDivider:!0},JT=["worksEnabled","worksDivider",...Object.keys(cu.controls)],E0=2.2;var qa=1.4,Is=24;function Xa(n){return n.worksEnabled&&n.fallDirection>0}function ks(n,t,e){return{name:n,description:t,patch:{...cu.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var KT=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...wx,worksEnabled:!0}},ks("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),ks("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),ks("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),ks("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),ks("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),ks("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var Ax=.08,$T=1+Ax,QT=1.5*Math.sqrt(3);var iP=qt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var mp=new WeakMap;function lu(n,t){if(n.worksEnabled){let e=mp.get(n);e&&mp.set(t,e)}}var Cx={time:1e9,gate:E0,head:E0,level:qa,supply:Is,sluice:Is,spill:Is,arrival:Is,outlet:500,bypass:1e6,overflow:1e6,storage:E0*650,basin:qa*950,initial:1e9,supplied:1e12,drained:1e12},xP=Object.keys(Cx);var Rx=qt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Where the pool stands between floods. Higher drowns more of the shore. The lunar tide adds to it."],floodPulse:[38,"Flood pulse",0,100,1,"%","How high each flood climbs above Pool rise. At 0% the pool stays still, at 100% it reaches 1.40 m."],floodPeriod:[38,"Flood period",4,300,.1,"s","Time from one flood to the next. Short floods come and go quickly, long ones creep up the rock."],floodHold:[18,"Crest hold",0,70,1,"%","How much of each cycle the water stays at its highest before it drains."],floodSoak:[.62,"Soak time",.05,20,.01,"s","How long rock must be under water to get dark. Turn it up and a short flood leaves only a faint mark."],floodDry:[11,"Drying time",.1,180,.1,"s","How long the dark wet band stays after the water drops. Turn it down and the rock turns pale again before the next flood."],floodPocket:[62,"Pocket retention",0,100,1,"%","How long cracks and ledges stay dark and shiny after open rock has dried."],floodStain:[84,"High-water stain",0,100,1,"%","How dark and glossy the rock gets where the flood has been. At 0% it leaves no mark."],floodMoss:[53,"Wet moss",0,100,1,"%","How much green moss shows on the damp rock. It fades as the rock dries."],floodLife:[0,"Shore life",0,100,1,"%","How many barnacles, mussels and snails hold on between Pool rise and the top of the flood, with lichen above. They stay when the rock is dry."]}),Ds={...Rx.defaults,floodEnabled:!1},AP={"Still pool":Ds,"Spring thaw":{...Ds,floodEnabled:!0},"Flash flood":{...Ds,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...Ds,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...Ds,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...Ds,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};function hu(n){return Xa(n)&&!n.hardFloor?qa:n.floodEnabled&&!n.hardFloor?n.floodBase+(1.4-n.floodBase)*(n.floodPulse/100):0}var Lx=36;var TP=2*Lx;function gp(n){let t=new Map,e=new K;for(let{start:i,base:r,count:o}of n.meshes){let s=new Ji;for(let a=r;a<r+o;a++)s.expandByPoint(e.fromArray(n.vertices,a*8));t.set(i,s)}return t}var bp=qt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[2,"Gallery landscape",0,2,1,"","2 replaces the landscape, 1 clears just the room and 0 shares the banks. The gallery also sets the surroundings for a pool inside it."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]}),uu=["hallBays","hallCut","hallWidth","hallLength","hallHeight","hallBeam","hallDeck","hallAisles","hallArch","hallCeiling","hallSlats","hallBack","hallPassages","hallStairs","hallStep","hallRails","hallSigns"];function C0(n){return!n.hallBypass&&n.hallBays>0&&n.hallCut>0}var Fs={"Pool rooms":{hallBays:8,hallAisles:3,hallArch:.97,hallRails:3,hallSigns:0,tileWidth:.17,tileHue:178,hallCeiling:.79,hallPassages:3},"Endless stairs":{hallBays:10,hallBack:0,hallArch:1.29,hallLength:5.47,hallStairs:7,hallStep:3.88,hallAisles:2,tileWidth:.43,tubeFault:.31,hallMist:.48},"Open baths":{hallBays:6,hallWidth:5.72,hallDeck:-.21,hallCeiling:.19,hallSlats:4,hallRails:5,hallSigns:0,tubePower:.36,tileHue:214,tileTint:.61},"Remove building":{}};var BP=qt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),kx={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},fu=Object.keys(kx);function yp(n){return fu[n]==="cornice"?2:1}var Ns=6+2/256,Bs=6+3/256;function xp(n,t,e,i){let r=fu.indexOf(t),o=r<<21,s=yp(r);function a(u,f,h,l){let d=Math.round(1023*(.5+s*(f/e-.5))),p=Math.round(1023*(.5+s*(h/i-.5)));return[u,o|+l<<20|p<<10|d]}function c(u,f,h){let l=[u[1],f[1],h[1]];u[2]&&f[2]&&h[2]?n(u[0],f[0],h[0],Bs,l,u[2],f[2],h[2]):n(u[0],f[0],h[0],Bs,l)}return{draw:c,vertex:a}}var Ix={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function Uo(n,t,e){let{image:i,bounds:r,size:o,outline:s}=Ix[t],{vertex:a,draw:c}=xp(n,t,...i),[u,f,h,l]=r,[d,p,m]=o,b=(u+h)/2,y=(f+l)/2,g=a(e(0,0,m),b,y,!0);if(t==="ship"){let v=s.map(([E,T],C)=>{let R=d*(E-b)/(h-u),L=p*(y-T)/(l-f),k=1/Math.max(Math.abs(R)/.74,Math.abs(L)/.56),I=Math.sin(4.78*C);return[e(R,L,.003),e(R*1.015,L*1.015,.004),e(R*1.027,L*1.027,.016+I*.002),e(R*1.043,L*1.043,.024),e(R*1.102,L*1.102,.021+I*.002),e(R*k*.9,L*k*.9,.003),e(R*k,L*k,-.003)]}),M=e(0,0,0)[2]-e(0,1,0)[2],_=1/Math.hypot(1,M),w=[0,M*_,_],A=[.39,.48,.81,.92,.94,.96,.96],P=v.at(-1);for(let E of v){for(let T=1;T<E.length;T++){let C=P?.[T-1],R=E[T-1],L=E[T],k=P?.[T],I=A[T-1],D=A[T];if(!C||!R||!L||!k||!I||!D)continue;let N=T>=4?w:void 0;n(C,R,L,Ns,[I,I,D],N),n(C,L,k,Ns,[I,D,D],N)}P=E}}let x=s.map(([v,M],_)=>{let w=d*(v-b)/(h-u),A=p*(y-M)/(l-f),P=Math.sin(7.51*_+.42),E=.971+.012*P;return[a(e(w*E,A*E,m),b+E*(v-b),y+E*(M-y),!0),a(e(w,A,m-Math.min(m*.63,.016-P*.006)),v,M,!1),a(e(1.013*w,1.013*A,-.007),v,M,!1)]}),S=x.at(-1);for(let v of x)S&&(c(g,v[0],S[0]),c(S[0],v[0],v[1]),c(S[0],v[1],S[1]),c(S[1],v[1],v[2]),c(S[1],v[2],S[2])),S=v}function Mp(n,t,e){let{vertex:i,draw:r}=xp(n,"column",397,624),o=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],s=e?8:14,a=[];for(let[c,[u,f,h,l]]of o.entries()){let d=1.734*(.5-(u-37)/551),p=c===0||c===o.length-1,m=i(t(0,d,0),(f+h)/2,u,!1),b=[];for(let y=0;y<=s;y++){let g=(y/s-.5)*Math.PI,x=Math.sin(g),S=f+(h-f)*(x+1)*.5,v=t(l*x,d,l*Math.cos(g)),M=i(v,S,u,!p&&y>0&&y<s),_=v[0]-m[0][0],w=v[2]-m[0][2],A=1/Math.hypot(_,w);M[2]=[_*A,0,w*A];let P=b[y-1],E=a[y],T=a[y-1];P&&E&&T&&(r(T,P,M),r(T,M,E)),P&&p&&(c===0?r(m,[P[0],P[1]],[M[0],M[1]]):r(m,[M[0],M[1]],[P[0],P[1]])),b.push(M)}a=b}}var vp=qt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],stormClouds:[80,"Storm clouds",0,100,1,"%","Let cloud banks soften the sunlight as precipitation builds. Lower this for a sunshower or set it to zero to keep the original sky and light."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),Dx=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],YP=["weatherCycle",...Dx,"stormClouds","snowCover"],Fx={weatherCycle:!1,...vp.defaults},ZP={...vp.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};var Sp=new WeakMap;function du(n,t){let e=Sp.get(n);e&&Sp.set(t,e)}function Qi(n,t,e,i,r,o,s,a,c,u,f,h={}){return{...Fx,weatherCycle:!0,weather:n,rain:t,wind:e,slant:i,mist:r,haze:o,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:s,stormHold:a,stormClear:c,stormBreak:u,stormPhase:f,...h}}var JP={"Passing shower":Qi("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),Sunshower:Qi("Rain",51,-.5,.7,42,.68,10,12,14,24,18,{flakes:.9,stormClouds:12,gust:.31,mistDrift:.56}),"Squall line":Qi("Sideways rain",96,-3.4,-11.8,105,1.55,14,24,31,51,14,{flakes:1.25,stormClouds:100,fallSpeed:1.3,gust:1.18,gustPeriod:5.5,mistDrift:1.8}),"Lake effect":Qi("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":Qi("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":Qi("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:Qi("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":Qi("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":Qi("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":Qi("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var Nx=["Carpet","Cushion","Feather","Peat","Curtain","Star","Wild mix"],Bx=["Stain","Map","Rosettes","Beards","Red cups","Sunburst","Wild mix"],_p=["Natural","Tideline","Spray zone","Ledges","Walls"],Ux=qt({mossDepth:[1,"Moss depth",0,3,.01,"\xD7","Let the moss swell further out from the stone. Zero leaves a thin film."],mossShoots:[1,"Shoot size",.5,2.5,.01,"\xD7","Grow finer or coarser shoots, stars and fronds."],mossHang:[.35,"Hanging length",0,1.5,.01,"m","Let moss and beard lichen hang below ledges and roots. Zero grows none."],mossHabitat:[.7,"Natural spots only",0,1,.01,"","Keep moss to wet, shaded and level stone and lichen to dry, bright, high stone. At zero both grow anywhere outside the falls."],mossStalks:[.25,"Spore stalks",0,1,.01,"","Raise thin stalks with a capsule at the tip above the moss."],mossBlush:[.5,"Red tips",0,1,.01,"","Turn the heads of peat moss and young spore stalks from green to wine red."],mossGlow:[1,"Backlight",0,3,.01,"\xD7","Let a low sun shine through the tips of the moss."],mossDrops:[.3,"Water drops",0,1,.01,"","Bead water on the tips and let drops fall from hanging moss."],mossDry:[0,"Dryness",0,1,.01,"","Dry the moss until it turns pale and crisp, then dies back to the wettest cracks. Lichen turns paler and stays."],mossSpread:[100,"Spread",0,100,1,"%","Set how far moss and lichen have come, from the first dots through islands to full cover."],mossSpeed:[0,"Growth speed",-10,10,.1,"%/s","Add this much cover each second, counted from Spread. Below zero it dies back. A new speed goes on from the cover reached, and zero holds it."],lichenCurl:[1,"Lichen relief",0,3,.01,"\xD7","Raise the crusts and curled edges of lichen from the stone."]}),wp=Qe({lock:"Plants",dials:Ux,choices:{mossKind:["Carpet","Kind of moss",Nx,"Choose the moss that grows here."],lichenKind:["Stain","Kind of lichen",Bx,"Choose the lichen that grows here. Raise Lichen cover to see it."]},words:"moss lichen peat feather cushion old man beard crust green damp stone growth"}),Ox=Qe({lock:"Plants",choices:{mossPlacement:["Natural","Moss and lichen placement",_p,"Natural uses the whole scene. Tideline follows the pool, Spray zone hugs the falls, Ledges keeps to shelves and Walls to steep faces."]},words:"moss lichen tideline spray zone ledges walls"}),t9=wp.defaults,e9={...wp.starts,...Ox.starts};var c9=qt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss cover",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss fuzz",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen cover",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Prefer damp spots",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Growth on buildings",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Ap=[{name:"Light",level:33,trigger:38,tip:"Brightness in the sample area."},{name:"Chroma",level:34,trigger:39,tip:"Color intensity. White, black and gray stay quiet."},{name:"Warmth",level:35,trigger:40,tip:"How far red exceeds blue. Cool and neutral colors rest."},{name:"Change",level:41,trigger:37,tip:"How much the pixels changed since the last picture."},{name:"Hue",level:42,trigger:43,tip:"Coverage of the hue chosen in Synesthesia, weighted by color intensity."}],zx=new Set(Ap.flatMap(n=>[n.level,n.trigger])),Tp=n=>zx.has(n),Vx=new Set(["audioResponse","audioField","audioRoar","audioSpray","audioDrops","audioSwell","audioCycle","audioEcho","audioSize","audioEarly","audioDiffusion","audioWidth","audioLowCut"]);function Pp(n){return n.startsWith("audio")?Vx.has(n):!/^(?:macro\d|tempo$|chain|scene|sense|picture|(?:rate|depth|phase|division|attack|decay|sustain|hold|release)[ABCD]$)/.test(n)}var Ep=[{name:"Crest",level:4,trigger:11,tip:"Water crossing the lip. Adjust At the lip to set its strength."},{name:"Impact",level:5,trigger:12,tip:"Plunge pressure and individual contacts. The contact sensitivities and pickup radius apply."},{name:"Spray",level:6,trigger:13,tip:"Airborne spray leaving the curtain and rising from the pool."},{name:"Rain",level:7,trigger:14,tip:"Follow precipitation or trigger from individual pool strikes. Snow produces softer impacts than rain and hail."},{name:"Wind",level:8,trigger:15,tip:"Crosswind strength shaped by the breeze and gusts at the scene origin."},{name:"Lightning",level:9,trigger:16,tip:"Follow the flash and afterglow, or catch each bolt as it strikes."},{name:"Fire",level:10,trigger:17,tip:"Follow the pit, hot stick and barrel fires. Water can cool and extinguish them."},{name:"Pattern",level:24,trigger:25,tip:"Follow wet pattern coverage or catch fresh growth on the rock. Enable Wet patterns in World."},{name:"Branching",level:26,trigger:27,tip:"Follow open forks or pluck a note when a side shoot opens. Try Rain bells in Growth & vines."},{name:"Pigment",level:28,trigger:29,tip:"Follow the concentration of dye reaching the pool. Each rising arrival can fire a trigger."},...Ap],h9=Ep[0].level,pu=new Map;for(let[n,t]of Ep.entries())pu.set(t.level,n),pu.set(t.trigger,n);var u9=[-1,0,1,2,3,...Array.from(pu.keys()).sort((n,t)=>n-t)];var Ti=n=>[50,`Macro ${n}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],Gx=qt({macro1:Ti(1),macro2:Ti(2),macro3:Ti(3),macro4:Ti(4),macro5:Ti(5),macro6:Ti(6),macro7:Ti(7),macro8:Ti(8),macro9:Ti(9),macro10:Ti(10),macro11:Ti(11),macro12:Ti(12)});var Hx=Object.keys(Gx.controls);function Wx(n,t){return!!n.px24?.on&&n.px24.lanes.some(e=>!e.muted&&t(e.key))}var Cp=n=>n.macroMap;function qx(n,t,e=31,i=Cp){let{routes:r,octopus:o}=n;if(!r)return!1;if(Wx(n,t))return!0;let s=o?.targets.some(({key:a})=>t(a));if(s){let{source:a,targets:c}=o,u=(r[a]??0)&e;if(u&&(u!==16||!Tp(n.chainLanes?.[a]??0)||c.some(({key:f})=>Pp(f)&&t(f))))return!0}return i(n)?.some(({targets:a},c)=>{let u=r[Hx[c]];return u&&(u&e)!==0&&a.some(({key:f})=>t(f)||s&&f===o.source)})??!1}var Us=(n,t,e=Cp)=>!!n.routes?.[t]||qx(n,i=>i===t,31,e);var Rp=128,mu=48;function L0(n){return n.branchCover>0||Us(n,"branchCover")}var R0=n=>Math.max(0,Math.min(1,n));function k0(n,t,e){let i=R0(1-t/3.1)*R0(1.8-Math.abs(n)/7.5),r=R0(1-((n+.72)**2+(e+2.64)**2)/61)*R0((8-t)/2);return Math.max(i,r)}var jx=new K(0,1,0),gu=-1,Lp=-2,Oo=10,I0=12,ja=12,bu=1.35,kp=2.2,yu=[[-1,-1],[1,-1],[1,1],[-1,1]],Ya=class{constructor(t,e,i){this.vertices=t;this.side=e;this.scale=i;this.width=2*Oo*i,this.near=e?-bu:kp,this.depth=new Float32Array(this.width*I0*i).fill(-ja),this.faces=new Int32Array(this.depth.length).fill(gu)}vertices;side;scale;width;depth;near;faces;add(t,e){let i=this.vertices,r=this.side?2:0,o=(i[t+r]+Oo)*this.scale,s=(i[t+r+8]+Oo)*this.scale,a=(i[t+r+16]+Oo)*this.scale,c=Math.max(0,Math.ceil(Math.min(o,s,a))),u=Math.min(this.width-1,Math.max(o,s,a));if(c>u)return;let f=i[t+1]*this.scale,h=i[t+9]*this.scale,l=i[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(f,h,l))),p=Math.min(I0*this.scale-1,Math.max(f,h,l));if(d>p)return;let m=this.side?-this.side:1,b=i[t+2-r]*m,y=i[t+10-r]*m,g=i[t+18-r]*m,x=(s-o)*(l-f)-(a-o)*(h-f);if(!(Math.abs(x)<1e-7))for(let S=d;S<=p;S++)for(let v=c;v<=u;v++){let M=((v-o)*(l-f)-(a-o)*(S-f))/x,_=((s-o)*(S-f)-(v-o)*(h-f))/x;if(M<0||_<0||M+_>1)continue;let w=b+M*(y-b)+_*(g-b),A=S*this.width+v;w>this.near||w<=this.depth[A]||(this.depth[A]=w,this.faces[A]=e?Lp:t)}}point(t,e){let i=t%this.width/this.scale-Oo,r=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],r,i):e.set(i,r,this.depth[t])}sample(t,e){let i=Math.floor((t+Oo)*this.scale),r=Math.floor(e*this.scale);if(i<0||r<1||i+1>=this.width||r+1>=I0*this.scale)return;let o=this.vertices,s=this.side?2:0,a=-ja,c=gu;for(let d=0;d<4;d++){let p=this.faces[(r+(d>>1))*this.width+i+(d&1)];if(p===Lp)return;if(p===gu||p===c)continue;let m=o[p+s],b=o[p+1],y=o[p+s+8]-m,g=o[p+9]-b,x=o[p+s+16]-m,S=o[p+17]-b,v=y*S-x*g,M=((t-m)*S-x*(e-b))/v,_=(y*(e-b)-(t-m)*g)/v;if(M<-1e-6||_<-1e-6||M+_>1.000001)continue;let w=o[p+2-s],A=w+M*(o[p+10-s]-w)+_*(o[p+18-s]-w),P=this.side?-this.side*A:A;P>a&&P<=this.near&&(a=P,c=p)}if(c<0)return;let u=this.side?new K(-this.side*a,e,t):new K(t,e,a),f=new K().fromArray(o,c),h=new K().fromArray(o,c+8).sub(f).cross(new K().fromArray(o,c+16).sub(f)).normalize(),l=this.side?-this.side*h.x:h.z;if(!(Math.abs(l)<.26))return l<0&&h.negate(),{p:u,n:h,face:c,lift:0,prop:o[c+6]!==0}}horizontal(t){return this.side?t.z:t.x}around({p:t,n:e,prop:i},r){let o=[];for(let[s,a]of yu){let c=this.sample(this.horizontal(t)+s*r,t.y+a*r);if(!c||c.prop!==i||Math.abs(c.p.clone().sub(t).dot(e))>.45*r)return;o.push(c.p.addScaledVector(c.n,.004))}return o}step(t,e,i){let r=this.horizontal(t.p),o=i*this.horizontal(e),s=i*e.y,a=this.sample(r+o,t.p.y+s);if(!a||a.prop!==t.prop||a.n.dot(t.n)<.36)return;let c=t.p.distanceToSquared(a.p);if(c<.45*i**2||c>2.25*i**2)return;let u=this.sample(r+.5*o,t.p.y+.5*s);if(!u||u.prop!==t.prop)return;let f=u.p.sub(t.p.clone().lerp(a.p,.5));if(!(f.lengthSq()>.026**2))return a.lift=1.1*Math.max(0,f.dot(u.n)),a}};function Yx(n,t,e,i,r){let o=e?-1:1,s=.118+.053*r(),a=(i?10:16)*s,c=.7*(r()-.5),u=.26+.23*r(),f=[];for(let y=0;y<(i?30:64);y++){let g=y===0?2*s:r()*a,x=c*g+(.24+u*g)*(r()*2-1),S=n.sample(n.horizontal(t.p)+x,t.p.y+o*g);if(!S||S.prop!==t.prop)continue;let{p:v}=S,M=.35+1.4*k0(v.x,v.y,v.z);f.push({p:v,weight:M,nearest:-1,d2:(s*5.6)**2})}let h=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],l=[],d=new K,p=i?16:32,m=0;for(let y=0;y<(i?11:19)&&h.length<p;y++){let g=h.length;for(let x of f){if(!x.d2)continue;for(let v=m;v<g;v++){let M=x.p.distanceToSquared(h[v].p);M<x.d2&&(x.nearest=v,x.d2=M)}if(x.d2<=(1.29*s)**2){x.d2=0;continue}let S=x.nearest;S<0||h[S].children.length===2||(l[S]??=new K,l[S].addScaledVector(d.subVectors(x.p,h[S].p),x.weight/Math.sqrt(x.d2)))}for(let x=0;x<g&&h.length<p;x++){let S=l[x];if(!S||S.lengthSq()<1e-10)continue;let v=h[x],M=v.children.length>0;S.normalize(),!M&&v.parent>=0&&S.addScaledVector(d.subVectors(v.p,h[v.parent].p).normalize(),.44),S.y+=e?-.29:.16,S.projectOnPlane(v.n).normalize();let _=n.step(v,S,s);if(S.set(0,0,0),!_||h.some(T=>_.p.distanceToSquared(T.p)<(.71*s)**2))continue;let{x:w,y:A,z:P}=_.p,E=M?1+Math.floor(61*r()**(.81+.47*k0(w,A,P))):0;v.lift=Math.max(v.lift,_.lift),v.children.push(h.length),h.push({..._,parent:x,depth:v.depth+1,children:[],gate:E,mass:1})}if(h.length===g)break;m=g}if(h.length<(i?4:6))return;let b=new Uint8Array(h.length);for(let y=h.length-1;y>0;y--){let g=h[y];h[g.parent].mass+=g.mass,b[g.parent]=Math.max(b[g.parent],1+b[y])}for(let y=1;y<h.length;y++){let g=h[y],x=h[g.parent];if(g.gate=Math.max(Math.min(g.gate,62-b[y]),x.gate?x.gate+1:0),!e||i||g.mass<3||y%2&&g.depth>2&&g.children.length===1)continue;let S=d.subVectors(g.p,x.p).normalize(),v=new K().crossVectors(g.n,S).multiplyScalar(y&2?1:-1);v.addScaledVector(S,.84+.57*Math.cos(y*13.41)).normalize();let M=n.step(g,v,Math.min(.2,s*(1.19+.32*Math.sin(y*5.13))));M&&!h.some(_=>_.p.distanceToSquared(M.p)<(.42*s)**2)&&(g.hold=M)}return h}var Ip=({x:n,y:t,z:e})=>Math.round(8*n)+1e3*Math.round(8*t)+1e6*Math.round(8*e);function Zx(n,{joints:t,root:e,phase:i},r,o){let s=t[0],a=[],c=new K,u=new K,f=e?1:-1,h=6.28*i,l=(o?4:e?5:7)+Math.floor(i*(o?3:10));c.subVectors(s.p,t[s.children[0]].p).setY(0).multiplyScalar(.6);let d=s;for(let p=0;p<l;p++){c.setY(0).multiplyScalar(.7).addScaledVector(jx,f*.17);let m=c.clone().cross(d.n).normalize().multiplyScalar(.1*Math.sin(.95*p+h));c.add(m).projectOnPlane(d.n).normalize();let b;for(let g of[0,.5,-.5,1,-1])if(b=n.step(d,u.copy(c).applyAxisAngle(d.n,g),.15),b)break;if(!b||b.p.y<.12)break;let{p:y}=b;if(t.some(g=>g!==s&&g.p.distanceToSquared(y)<.08**2)||(a.push(b),c.subVectors(y,d.p),d=b,(r.get(Ip(y))??t)!==t))break}return a}var Jx=[10,14,17,21,32,100,101,155,220],Kx=(n,t,e)=>{if(t<0||n===Bs||n===Ns)return;if(n===0)return"support";let i=Math.round(t);if(n===5.125)return i>=92&&i<=95||i>=164&&i<=170?void 0:Jx.includes(i)?"support":"mask";if(!(n!==4&&Math.floor(n)!==6)&&!(n>=6+17/256&&n<=6+19/256))return n===6.4375||e&&(i===4||i>=6)?"mask":"support"};function $x(n){if(n.length<=mu)return n;let t=mu/2,e=Array.from({length:4},()=>[]),i=r=>e[2*Number(r.prop)+Number(r.root)];for(let r of n.slice(t)){let{p:o,n:s}=r.joints[0],a=.05*(o.z+1)**2+.04*(o.y-3.72)**2+.09*(Math.abs(o.x+.72)-3.6)**2,c=.6+.4*Math.max(0,s.z),u=(.36+.014*r.joints.length)*c/(1+a);i(r).push({plant:r,score:u})}for(let r of e)r.sort((o,s)=>o.score-s.score);return n.map((r,o)=>o<t?r:i(r).pop().plant)}function Dp(n,t,e,i=Kx){let r=e?9:16,o=new Ya(n,0,r),s=new Ya(n,1,r),a=new Ya(n,-1,r),c=[o,s,a],u=t.region==="Power station";for(let M=0;M<n.length;M+=24){let _=i(n[M+6],n[M+7],u);if(!_)continue;let w=n[M+1],A=n[M+9],P=n[M+17];if(Math.max(w,A,P)<=0||Math.min(w,A,P)>=I0)continue;let E=Math.min(n[M],n[M+8],n[M+16]),T=Math.max(n[M],n[M+8],n[M+16]);if(T<-ja||E>ja)continue;let C=Math.min(n[M+2],n[M+10],n[M+18]);if(Math.max(n[M+2],n[M+10],n[M+18])<-ja||C>Oo)continue;let L=_==="mask";C<=kp&&o.add(M,L),T>=bu&&s.add(M,L),E<=-bu&&a.add(M,L)}let f=[],h=[],l=[],d=[],p=new K;for(let[M,_]of c.entries())for(let w=0;w<_.faces.length;w+=7){let A=_.faces[w];if(A<0)continue;let P=n[A+6]?h:f,E=w*3+M;P.push(E),_.point(w,p),P===h?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(E):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&l.push(E)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),b=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),y=[],g=[],x=e?32:Rp,S=[0,0];for(let M=0;M<x*8&&y.length<x;M++){let _=h.length&&(M%2||!f.length),w=_?d:l,A=w.length&&M%5?w:_?h:f;if(!A.length)break;let P=A[Math.floor(b()*A.length)],E=c[P%3];E.point(Math.floor(P/3),p);let T=E.sample(E.horizontal(p),p.y);if(!T||y.some(({joints:I})=>I[0].p.distanceToSquared(T.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&b()<.8||!T.prop&&b()>.24+1.1*k0(p.x,p.y,p.z))continue;let C=S[+T.prop],R=C%2===1,L=Yx(E,T,R,e,b);if(!L)continue;S[+T.prop]=C+1;let k=(.002+.61803398875*Math.floor(C/2))%1;y.push({joints:L,stem:[],prop:T.prop,root:R,priority:k,phase:b()}),g.push(E)}let v=new Map(y.flatMap(({joints:M})=>M.map(({p:_})=>[Ip(_),M])));for(let[M,_]of y.entries()){let w=g[M];if(_.stem=Zx(w,_,v,e),!e)for(let A of _.joints){let P=w.around(A,_.root?.12:.2);P&&(A.lee=P)}}return $x(y)}var zo=-.72,Fp=10.5,Za=12.3,Np=n=>7.6*n.stackHeight-.69,D0=n=>n?8.35:7.55,xu=n=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,D0(n)-.33,-3.49,.64]],F0=n=>[{pitch:2.4,bottom:n?8.6:7.92,top:11,z:-7.6,bays:5},{pitch:1.5,bottom:11.22,top:12.6,z:-9.9,bays:5},{pitch:.9,bottom:6.74,top:9.1,z:-7.74,bays:3}],Bp=n=>[D0(n),...F0(n).flatMap(({pitch:t,bottom:e,top:i,z:r})=>[t,e+.28,i-.26,r]),...xu(n).flat()],B9=Bp(!0),U9=Bp(!1);var z9={arrayStride:52,stepMode:"instance",attributes:[...[0,1,2,3].map(n=>({shaderLocation:n,offset:12*n,format:"float32x3"})),{shaderLocation:4,offset:48,format:"uint32"}]};var Mu=["wood","leaf","fill","bloom","shade"],Up=1<<21,B0=1<<22,Op=({priority:n,prop:t,hang:e})=>{let i=Math.round(n*524287);return 1<<31|(i&255)<<23|i>>8<<10|Number(e)<<9|Number(t)<<8};function Su({x:n,y:t,z:e}){let i=Math.abs(n)+Math.abs(t)+Math.abs(e)||1,r=n/i,o=t/i;return e>=0?[r,o]:[(1-Math.abs(o))*(n<0?-1:1),(1-Math.abs(r))*(t<0?-1:1)]}var N0=class{lists=Object.fromEntries(Mu.map(t=>[t,{room:0,count:0,words:new Float32Array(0),ends:[0]}]));bounds=[];low=[1/0,1/0,1/0];high=[-1/0,-1/0,-1/0];add(t,e,i){let r=this.lists[t];if(r.count===r.room){r.room=Math.max(256,2*r.room);let o=new Float32Array(r.room*13);o.set(r.words),r.words=o}for(let[o,s]of[i.x,i.y,i.z].entries())this.low[o]=Math.min(this.low[o],s-e),this.high[o]=Math.max(this.high[o],s+e);return{words:r.words,at:13*r.count++}}piece(t,e,i,r,o,s,a,c,u,f){let{words:h,at:l}=this.add(t,f,e);h.set([e.x,e.y,e.z,i,r.x,r.y,r.z,o],l);let d=4*(l+8);new Int16Array(h.buffer,d,4).set(s.flatMap(Su).map(p=>Math.round(32767*p))),new Uint8Array(h.buffer,d+8,8).set([...a,...c].map(p=>Math.round(255*Math.min(1,Math.max(0,p))))),new Uint32Array(h.buffer,d+16,1)[0]=u}wood(t,e,i,r,o,s,a,c,u,f){let[h,l]=Su(a),[d,p]=Su(c);this.piece("wood",t,i,e,r,[o,s],u,[.5+.5*h,.5+.5*l,.5+.5*d,.5+.5*p],f,.2)}leaf(t,e,i,r,o,s,a,c,u,f){this.piece(f?"fill":"leaf",t,e,i,r,[o,s.normalize()],a,c,u,2*(e+i.length()))}bloom(t,e,i,r,o,s,a){this.piece("bloom",t,e,i,r,[o,i],[0,0,s[0],0],s,a,2*(e+i.length()))}shade(t,e){let{words:i,at:r}=this.add("shade",0,t[0]);for(let[o,{x:s,y:a,z:c}]of t.entries())i.set([s,a,c],r+3*o);new Uint32Array(i.buffer,4*(r+12),1)[0]=e}close(){let{low:t,high:e}=this;for(let i of Object.values(this.lists))i.ends.push(i.count);this.bounds.push(...t.map((i,r)=>(i+e[r])/2),Math.hypot(...t.map((i,r)=>e[r]-i))/2),t.fill(1/0),e.fill(-1/0)}finish(t){let{bounds:e}=this,i=e.length/4-t.length,r=new Map;for(let[l,{prop:d,hang:p}]of t.entries()){let m=`${e.slice(4*(i+l),4*(i+l)+3).map(b=>Math.floor(b/4))} ${d} ${p}`;r.set(m,[...r.get(m)??[],l])}let o=[...Array(i).keys()],s=[],a=e.slice(0,4*i);for(let l of r.values()){l.sort((g,x)=>t[g].priority-t[x].priority);let{prop:d,hang:p}=t[l[0]];s.push({first:o.length,prop:d,hang:p,priorities:l.map(g=>t[g].priority)}),o.push(...l.map(g=>i+g));let m=(g,x)=>Math.max(...l.map(S=>x*e[4*(i+S)+g]+e[4*(i+S)+3])),b=[0,1,2].map(g=>-m(g,-1)),y=[0,1,2].map(g=>m(g,1));a.push(...b.map((g,x)=>(g+y[x])/2),Math.hypot(...b.map((g,x)=>y[x]-g))/2)}let c=Mu.reduce((l,d)=>l+this.lists[d].count,0),u=new Uint32Array(c*13),f={},h=0;for(let l of Mu){let{words:d,ends:p}=this.lists[l],m=new Uint32Array(d.buffer);f[l]=Uint32Array.of(h,...o.map(b=>(u.set(m.subarray(p[b]*13,p[b+1]*13),h*13),h+=p[b+1]-p[b],h)))}return{data:u.buffer,spans:f,clumps:s,bounds:Float32Array.from(a)}}};function U0(n){return n.vineDensity>0||n.vineDrop>0||Us(n,"vineDensity")||Us(n,"vineDrop")}function O0(n,t,e,i,r=!1){let o=[],s=307+Math.round(t.terrainSeed)*1664525,a=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296),c=[],u=[],f=24,h=[e?90:340,e?128:435],l=[0,0],d=new K,p=new K,m=new K,b=t.region==="Power station";for(let x=0;x<n.length;x+=f){let S=n[x+6];if(S!==0&&S!==4&&Math.floor(S)!==6)continue;let v=S!==0,M=n[x+7];if(M<0||S===6.4375||S===Bs||S===Ns||v&&b&&(Math.round(M)===4||Math.round(M)>=6)||n[x+5]<-.66||Math.abs(n[x+4])>.91||(d.fromArray(n,x),Math.abs(d.x)>18||d.z<-12||d.z>16||d.y>18))continue;p.fromArray(n,x+8),m.fromArray(n,x+16);let w=Math.min(d.y,p.y,m.y),A=Math.max(d.y,p.y,m.y);if(A<.47||A-w<(r?.05:.32))continue;let P=p.sub(d).cross(m.sub(d)).length()*.5;if(P<(r?.004:.036)||P>130)continue;let E=Math.min(46,Math.floor(P*(v?2.1:.91)+a())),T=v?1:0,C=v?c:u,R=h[T];for(let L=0;L<E;L++){let k=l[T]+1;l[T]=k;let I=k<=R?k-1:Math.floor(k*a());I<R&&(C[I]=x)}}let y=new K(0,1,0);for(let x of[c,u]){let S=x===c;for(let v of x){let $=function(nt){let gt=I?T.clone().addScaledVector(y,-nt*Math.min(D,T.y-.02)):T.clone().lerp(C,N+B*nt);return I?gt.addScaledVector(w,.082*Math.sin(D*nt*3.4+Y)*nt):gt.lerp(P,Math.min(.25,.13/Math.max(.2,D))*(.5+.48*Math.sin(Y+D*nt*5))),gt.addScaledVector(_,.021+.006*Math.cos(Y+13*nt)+(I?.14*nt:0))};var g=$;let M=[0,8,16].map(nt=>new K().fromArray(n,v+nt)).sort((nt,gt)=>nt.y-gt.y),_=new K().fromArray(n,v+3).normalize(),w=_.clone().cross(y).normalize(),A=M[0],P=M[1],E=M[2],T=A.clone().lerp(P,a()*.52),C=E.clone().lerp(P,a()*.44),R=T.z<-1.5||Math.max(...M.map(nt=>Math.abs(nt.x)))<2.6;if(b&&S&&R&&T.y<6.2&&Math.min(T.x,C.x)<zo+3.4&&Math.max(T.x,C.x)>zo-3.4)continue;let L=a(),k=.002+.996*a(),I=a()<.37||r;if(C.y<.32||C.y<=T.y+(r?0:.13))continue;T.y<.02&&T.lerp(C,(.02-T.y)/(C.y-T.y));let D=r?.3+1.1*a():Math.min(T.distanceTo(C),.66+3.56*a());if(D<.16)continue;I&&T.copy(C);let N=I?0:a()*(1-D/T.distanceTo(C)),B=D/Math.max(.051,T.distanceTo(C)),F=Math.min(23,Math.ceil(D*6)+1),O=.006+.012*a(),V=(.58+.82*a())*(S?1.04:1),Y=6.28*a(),J=[$(0)];for(;J.length<=F;){let nt=$(J.length/F);if(nt.y<0)break;J.push(nt)}if(J.length<2)continue;let ct={priority:k,prop:S,hang:I},yt=Op(ct),xt=J.map((nt,gt)=>J[gt+1]?.clone().sub(J[gt-1]??nt).normalize()??nt.clone().sub(J[gt-1]).normalize()),Ct=new Ra(A,P,E),zt=w.clone().cross(_);for(let nt=1;nt<J.length;nt++){let gt=nt/F,U=J[nt],G=xt[nt],W=yt|Math.round(255*.949*gt),et=X=>.6*O*(1-.7*X);if(i.wood(J[nt-1],U,et(gt-1/F),et(gt),xt[nt-1],G,_,_,[.75*(1-gt),0,L,0],W),!I&&!e){let X=U.clone().addScaledVector(_,-U.clone().sub(A).dot(_)),tt=yu.map(([Q,ot])=>X.clone().addScaledVector(w,.12*Q).addScaledVector(zt,.12*ot));tt.every(Q=>Ct.containsPoint(Q))&&i.shade(tt.map(Q=>Q.addScaledVector(_,.004)),W)}let H=gt**4;for(let X=0;X<(e?1:2);X++){let tt=(nt+X)%2===0?1:-1,[Q,ot,_t,bt]=[a(),a(),a(),a()],St=V*(.12+.14*_t)*(1-.5*gt),Bt=w.clone().multiplyScalar(tt).addScaledVector(_,.35+.5*Q).addScaledVector(y,.7*ot-.35).normalize().multiplyScalar(St*(.3+.4*bt)),Lt=w.clone().multiplyScalar(tt*(.25+.6*ot)).addScaledVector(y,.9*H-.95+.4*(bt-.5)).addScaledVector(_,.08+.25*Q).normalize(),Gt=_.clone().addScaledVector(y,.3+.5*bt).addScaledVector(w,tt*(.5*Q-.1));i.leaf(U,St,Bt,.86+.3*bt,Lt,Gt,[H,ot,13*Q%1,0],[_t,Q,bt,ot],W,!1)}if(!e&&nt%3===1&&L<.8){let[X,tt,Q]=[(nt*.618+L)%1,(nt*.382+k)%1,(nt*.755+Y)%1],ot=_.clone().addScaledVector(w,1.2*(X-.5)).addScaledVector(y,.3-.4*tt).normalize().multiplyScalar(.12+.05*Q),_t=_.clone().addScaledVector(w,1.2*(tt-.5)).addScaledVector(y,.8*Q-.45).normalize();i.bloom(U,.044+.016*tt,ot,Math.min(1,.25+1.3*(1-gt)*(.4+X)),_t,[X,tt,Q,0],W|B0)}}i.close(),o.push(ct)}}return o}var z0="ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_",Ja=n=>z0[n>>6]+z0[n&63],zs=(n,t)=>z0.indexOf(n[t]??"A")<<6|z0.indexOf(n[t+1]??"A");var zp=16;function Vp(n,t=.256){return Math.min(n.spread,Math.floor(t*1e3))|n.count<<9|n.kind<<12|n.scale<<16|n.glow<<20}function Qx(n){if(n.length>zp)throw Error("Too many patches");let t=i=>Ja(Math.round(i*100)+2048),e="";for(let i=0;i<n.length;i++){let r=n[i];if(r===void 0)continue;let o=r&&Vp(r);e+=Ja(i+1)+(r&&o?t(r.x)+t(r.z)+Ja(o>>12)+Ja(o&4095):"AAAAAAAA")}return e?"1"+e:""}function Gp(n){if(typeof n!="string"||n.length>161||/[^a-zA-Z0-9_-]/.test(n))throw Error("Invalid patches");let t=[];for(let e=1;e<n.length;e+=10){let i=zs(n,e)-1;if(i<0||i>=zp)throw Error("Invalid patch");let r=(zs(n,e+2)-2048)/100,o=(zs(n,e+4)-2048)/100,s=zs(n,e+6)<<12|zs(n,e+8),a=s&511,c=s>>9&7,u=s>>12&15,f=s>>16&15,h=s>>20;if(s&&(!c||c>5||u>9||f<1||a>256))throw Error("Invalid patch values");t[i]=s?{x:r,z:o,count:c,spread:a,kind:u,scale:f,glow:h}:null}if(Qx(t)!==n)throw Error("Invalid patches");return t}var tE=Qe({lock:"Plants",texts:{mushroomPatches:["","Move and shape individual mushroom patches in SHROOMZ.",Gp]},words:"mushroom patch roots plant position"});var xn=new K(-2.52,.68,4.32);var oE=qt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function Hp(n){return Array.from({length:Math.round(n.barrelCount)},(t,e)=>({x:n.barrelX+(e%2?1:-1)*n.barrelSpread,y:n.barrelDeck,z:n.barrelZ+Math.floor(e/2)*Math.max(n.barrelSpacing,1.06*n.barrelScale)}))}function V0(n){return!n.cityBasin&&n.citySluice>0}var tM=[0,0,0,0];function G0(n,t){if(!n.cityBasin)return tM;let e=Math.abs(n.cityMotion),i=6,r=i*2+e*n.cityStop,s=(t*n.cityMotion%r+r)%r,a=Math.min(1,s/i),c=Math.max(0,(s-i-e*n.cityStop)/i),u=a-c,f=u*u*(3-2*u);return[Math.max(2.4+n.cityBasin,Math.floor((n.outfallCount-1)/2)*2.18+1.15),f,0,0]}var Pt=-.72,Ot=-3.26,eM=qt({resortReplace:[1,"Replace landscape",0,1,1,"","Replace the landscape with the pool and terrace. At zero, fit the pool into the existing banks. An active gallery controls the surroundings."],resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. A gallery or a pool fitted to a station, channel or river keeps its existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),nM={resortEnabled:!1,...eM.defaults},hE=Object.keys(nM);function Ka(n){let t=Oa(n),e=Dn(n,!0)==="landscape",i=e&&n.cityBasin>0,r=e?n.stoneGateway:0,o=e&&(n.citySluice>0||i),s=i?G0(n,0)[0]:1/0,a=e&&!t&&!o&&n.region==="Power station",c=Math.min(n.resortWidth/2,t?n.hallWidth-Math.max(0,n.hallBeam*.5-.28):1/0,o?n.cityChannel-1.05:1/0,i?n.cityOpenSpan*.5-.39:1/0,a?3.56:1/0,r?Math.max(1.5,r*2.82):1/0),u=Math.max(a?1.68:0,i?2.84:0,r?1.87+r*1.57:0),f=Math.min(n.resortLength,n.basin-9.3,s-1.35-Ot,t?n.hallBays*n.hallLength:1/0),h=Ot+f,l=t?Math.max(n.hallDeck+.085,n.resortEdge):n.resortEdge,d=Math.min(n.resortDeck,t?n.hallWidth-c+.85:1/0,o?n.cityChannel-c-.2:1/0),p=Math.min(d,s-.7-h,t?n.hallBays*n.hallLength+.64-f:1/0),m=Math.min(n.resortRadius,f*.17,c*.57),b=Math.min(n.resortCoping,d-.04),y=Math.min(n.resortGrate,Math.max(0,d-b-.08)),g=t||d<2.8||n.resortRail>0?0:Math.min(Math.round(n.resortShades),Math.max(0,2*Math.floor((f-u)/3.55))),x=Math.min(n.depth-.35,n.depth*n.resortRise/100),S=Math.min(.355*n.resortSteps,f*.39);return{half:c,length:f,end:h,edge:l,deck:d,apron:p,radius:m,coping:b,grate:y,seats:g,rise:x,indoor:t,channel:o,service:u,stepRun:S}}function Wp(n,t,e){let i=Math.max(t.radius,t.service)+.46,r=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,o=[],s=n.hallBeam*.5+.5,a=t.indoor&&t.half+.45>n.hallWidth+.18-n.hallBeam*.5;function c(l){return l<i||l>r||a&&Math.abs(l-Math.round(l/n.hallLength)*n.hallLength)<s-1e-6?!1:o.every(d=>Math.abs(l-d)>=1.04-1e-6)}if(t.indoor)for(let l=e>0?1:0;l<n.hallRails;l+=2){let d=(Math.floor(l/2)+.5)*n.hallLength;c(d)&&o.push(d)}let u=o.length,f=u?o[u-1]+.52:i-.46,h=Math.min(e<0?Math.ceil(n.resortLadders/2):Math.floor(n.resortLadders/2),Math.max(0,Math.floor((r+.46-f)/1.04)));for(let l=0;l<h;l++){let d=f+(r+.46-f)*(l+.5)/h,p=a?Math.round(d/n.hallLength)*n.hallLength:d,m=Math.sign(d-p)||1,b=[d,p+m*s,p-m*s].find(c);b!==void 0&&o.push(b)}return{places:o,count:o.length-u}}var uE=new Array(32).fill(0);function Mn(n){function t(i,r,o,s,a){n(i,r,o,5.125,a),n(i,o,s,5.125,a)}function e(i,r,o,s,a,c,u,f=!1){if(s<=0||a<=0||c<=0)return;let h=i-s/2,l=i+s/2,d=r-a/2,p=r+a/2,m=o+c/2,b=o-c/2;if(t([h,d,m],[l,d,m],[l,p,m],[h,p,m],u),t([l,d,b],[h,d,b],[h,p,b],[l,p,b],u),t([h,d,b],[h,d,m],[h,p,m],[h,p,b],u),t([l,d,m],[l,d,b],[l,p,b],[l,p,m],u),t([h,p,m],[l,p,m],[l,p,b],[h,p,b],u),t([h,d,b],[l,d,b],[l,d,m],[h,d,m],u),f){let y=p-.014;n([h+.004,y,m-.004],[l-.004,y,m-.004],[l-.004,y,b+.004],4,.74),n([h+.004,y,m-.004],[l-.004,y,b+.004],[h+.004,y,b+.004],4,.74)}}return{face:t,block:e}}function Pr(n){let t=n.resortEnabled?Ka(n):void 0;if(C0(n)){let i=n.hallWidth+2.5+n.hallLength*n.hallAisles+.14,r=Ot-Math.max(3.2,n.hallPassages*n.hallLength+.14),o=Ot+n.hallLength*n.hallBays+.85;return{pool:t,width:i,start:r,end:o}}if(!t)return null;let e=n.riverEnabled||n.region==="Power station"||t.channel?.05:t.indoor||n.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:Ot-e,end:t.end+t.apron}}function qp(n,t,e,i,r,o,s,a){let c=1.24*(o+i*.09);if(e-c<n.start||e+c>n.end)return!1;let u=1.12*(i+Math.abs(s)*r),f=Math.max(a(e-c),a(e+c));return(t-u)*f>Pt-n.width&&(t+u)*f<Pt+n.width}function vu(n,t,e,i){let r=1/0,o=-1/0,s=1/0,a=-1/0;for(let g=0;g<e;g++){let x=t[g];if(!x)return!1;let S=x[0]*i(x[2])-Pt;r=Math.min(r,S),o=Math.max(o,S),s=Math.min(s,x[2]),a=Math.max(a,x[2])}if(r>=n.width||o<=-n.width||s>=n.end||a<=n.start)return!0;let c=Math.max(o,-r)-n.width,u=n.start-s,f=a-n.end,h=Math.max(c,u,f),l=h===c,d=l?o-r:a-s;if(h<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=l?o>-r?1:-1:h===u?-1:1,m=l?Pt+p*n.width:p<0?n.start:n.end,b=Math.min(h,2),y=b/(b+d-h);for(let g=0;g<e;g++){let x=t[g];if(!x)return!1;let S=l?i(x[2]):1,v=l?0:2,M=(x[v]*S-m)*p;M>=b||(x[v]=(m+p*(b+(M-b)*y))/S)}return!0}function Xp(n,t){let e=n.resortEnabled?Ka(n):void 0,i=2.5+n.hallAisles*n.hallLength,r=!e||e.indoor,o=r&&n.hallDeck<=0,s=e&&!o?e.half:n.hallWidth+i,a=e&&!o?e.end:Ot+n.hallBays*n.hallLength,c=Math.max(.02,r?n.hallDeck-.04:e.edge-.09),u=r?101:116,{block:f}=Mn(t),h=Math.max(64,n.basin+2,a+1),l=(b,y,g,x)=>f(b,(c-9)/2,y,g,c+9,x,u,!0),d=.005,p=Ot-d,m=a+d;l(Pt,(p-h)/2,h*2,h+p),l(Pt,(m+h)/2,h*2,h-m);for(let b of[-1,1])l(Pt+b*(h+s+d)/2,(m+p)/2,h-s-d,m-p+.04)}var $a=new WeakMap;function H0(n){for(;;){let t=$a.get(n)??Object.getPrototypeOf(n);if(!t||t.lip===void 0)return n;n=t}}var tr=.25,rM=n=>tr+.07*n,Jp=n=>n>.03&&n<.47,{sin:Gi,cos:Er,PI:Qa}=Math,jp=["lip","reach","riverWidth","riverDepth","riverLength","riverGrade","meander"],Yp=n=>Io(n)?n.waterfallShape+n.fallStrength:"";function W0(n){if(!No(n))return n;let t=H0(n);if(jp.every(i=>n[i]===t[i])&&Yp(n)===Yp(t))return n;let e={};for(let i in n)e[i]=n[i];for(let i of[...jp,"waterfallShape","fallStrength"])e[i]=t[i];return $a.set(e,t),e}var Vo=n=>1+n/128;function Kp(n,t,e,i){let r=e[0]-n[0],o=e[1]-n[1],s=e[2]-n[2],a=i[0]-t[0],c=i[1]-t[1],u=i[2]-t[2],f=o*u-s*c,h=s*a-r*u,l=r*c-o*a,d=Math.sqrt(f*f+h*h+l*l)||1;return[f/d,h/d,l/d]}function oM(n,t){let e=t?.2:.1,i=r=>{let o=[],s=0,a=e;for(;s<n.reach;){o.push(r*s),s>9&&(a=Math.min(t?4:2,a*(t?1.09:1.045)));let c=!t&&s<22&&n.mouths.some(u=>Math.abs(r*s-u.at)<u.wide);s+=c?Math.min(a,.034+.0016*s):a}return[...o,r*n.reach]};return[...i(-1).slice(1).reverse(),...i(1)]}function sM(n,t,e,i){let r=[-e-.3,-1.3,-.62,-.28,-.08,.02];for(let s of i?[6.3,6.42]:[6.3,6.34,6.375,6.4,6.42,6.434,6.44])r.push(s);if(!i){for(let s=-4;s<3;s++)r.push(ou+.03*s);for(let s=.06;s<1.4;s+=.04)r.push(s)}let o=Math.ceil(9.4/Tr);for(let s=1;s<o;s++){let a=n.bedLine(t,s);r.push(a+.72*Tr),i||r.push(a+.01)}return r.sort((s,a)=>s-a)}function $p(n,t,e=!1){let i=W0(n),r=su(i),o=up(r),s=oM(r,e),a=0,c=0,u=s.map(g=>{let{x,z:S,nx:v,nz:M}=r.spot(g),w=r.top(x+.4*v,S+.4*M)-r.broken(g)*(1-r.notch(g)),A=sM(r,g,i.depth,e).map(P=>{let E=Math.min(P,w),T=r.out(g,E);return E<Vn&&(c=Math.min(c,T)),[x+v*T,E,S+M*T]});return a=A.length-1,A}),f=Math.max(.7,.3-c),h=f-.7,l=7+h,d=[.08,.3,.7,1.4,2.5,4.2,...h?[4.2+h]:[],l],p=u.map((g,x)=>{let{nx:S,nz:v}=r.spot(s[x]),M=g[a],_=-.8*S,w=-.8*v-.35,A=Math.hypot(_,w);for(let E of d){let T=M[0]+_/A*E,C=M[2]+w/A*E;g.push([T,r.top(T,C)-(E===l?.15:0),C])}let P=g.at(-1);return g.push([P[0],-i.depth-.3,P[2]]),g}),m=p.map((g,x)=>{let S=p[Math.max(0,x-1)],v=p[Math.min(p.length-1,x+1)];return g.slice(1).map((M,_)=>_>=a&&_<a+d.length?Qp(r,M[0],M[2]):Kp(S[_],v[_],v[_+1],S[_+1]))}),b=(g,x)=>g[0]===x[0]&&g[1]===x[1]&&g[2]===x[2],y=[];for(let g=1;g<s.length;g++){let x=p[g-1],S=p[g],v=Vo(s[g-1]),M=Vo(s[g]),_=(P,E)=>P.map((T,C)=>C>a?tr:rM(o(E,T[1]))),w=g>1?y:_(x,s[0]),A=_(S,s[g]);y=A;for(let P=1;P<x.length;P++){let E=x[P-1],T=S[P-1],C=S[P],R=x[P],L=m[g-1][P-1],k=m[g][P-1];b(T,C)||t(E,T,C,[w[P-1],A[P-1],A[P]],[v,M,M],L,k,k),b(E,R)||t(E,C,R,[w[P-1],A[P],w[P]],[v,M,v],L,k,L)}}for(let g of[0,s.length-1]){let x=p[g],S=x[a+d.length],v=Vo(s[g]),M=[S[0],-i.depth-.3,S[2]];for(let _=1;_<x.length;_++){let w=x[_-1],A=x[_];g?t(M,A,w,tr,v):t(M,w,A,tr,v)}}aM(i,r,t,e,f),cM(i,r,t),hM(i,r,t,e),uM(i,r,t,e)}function Qp(n,t,e){let r=n.top(t-.12,e)-n.top(t+.12,e),o=n.top(t,e-.12)-n.top(t,e+.12),s=Math.hypot(r,2*.12,o);return[r/s,2*.12/s,o/s]}function aM(n,t,e,i,r){let s=[];for(let g=-t.reach;g<=t.reach;g+=1)s.push(t.spot(g));let a=[...s,{x:s.at(-1).x,z:-118},{x:s[0].x,z:-118}],c=(g,x)=>{let S=!1,v=1/0;for(let M=0,_=a.length-1;M<a.length;_=M++){let w=a[_],A=a[M];if(w.z>x!=A.z>x&&g<w.x+(x-w.z)/(A.z-w.z)*(A.x-w.x)&&(S=!S),M&&M<s.length){let P=A.x-w.x,E=A.z-w.z,T=Math.min(1,Math.max(0,((g-w.x)*P+(x-w.z)*E)/(P*P+E*E)));v=Math.min(v,(g-w.x-T*P)**2+(x-w.z-T*E)**2)}}return S?Math.sqrt(v):-1},u=(g,x,S,v)=>{let M=[g],_=Math.sign(x-g),w=i?2:1;for(;(x-M.at(-1))*_>0;){let A=M.at(-1),P=Math.max(0,Math.abs(A-g)-S);M.push(A+_*Math.min(4,w*(.8+v*P)))}return M},f=u(-.72,112,13,.07),h=u(-.72,-112,13,.07),l=[...h.slice(1).reverse(),...f],d=u(16,-118,40,.09).reverse(),p=d.map(g=>l.map(x=>{let S=c(x,g);if(S<r)return;let v=.07*(1-Math.min(1,Math.max(0,(S-r-3.5)/1.6)))+.35*Math.max(0,2.6-S);return{point:[x,t.top(x,g)-v,g],normal:Qp(t,x,g)}})),m=(g,x)=>{let S=p[x]?.[g],v=p[x]?.[g+1],M=p[x+1]?.[g+1],_=p[x+1]?.[g];return S&&v&&M&&_&&[S,v,M,_]},b=([g,,x])=>[g,-n.depth-.3,x],y=g=>Vo(Math.max(-109,Math.min(109,g[0]+.72)));for(let g=0;g<d.length-1;g++)for(let x=0;x<l.length-1;x++){let S=m(x,g);if(!S)continue;let[v,M,_,w]=S,A=S.map(({point:P})=>y(P));e(v.point,w.point,_.point,tr,[A[0],A[3],A[2]],v.normal,w.normal,_.normal),e(v.point,_.point,M.point,tr,[A[0],A[2],A[1]],v.normal,_.normal,M.normal);for(let[P,E,T]of[[v,M,m(x,g-1)],[M,_,m(x+1,g)],[_,w,m(x,g+1)],[w,v,m(x-1,g)]])T||(e(P.point,E.point,b(E.point),tr,[y(P.point),y(E.point),y(E.point)]),e(P.point,b(E.point),b(P.point),tr,[y(P.point),y(E.point),y(P.point)]))}}function cM(n,t,e){let i=[-n.depth-.2,-.12,.15,.4,.7,1.05,1.4,1.9,2.5,3.1,3.7,4.3,4.9,5.4],r=Math.max(.16,n.basin/256),o=.75*n.basin+4,s,a=0,c=h=>i.map((l,d)=>{let p=i[d-1]??l,m=i[d+1]??l,b=Math.ceil((m-p)/.1),y=t.out(h,l);if(d)for(let g=0;g<=b;g++)y=Math.min(y,t.out(h,p+(m-p)*g/b));return y-.09}),u=c(-o-r),f=c(-o);for(let h=-o;h<=o;h+=r){let{x:l,z:d,nx:p,nz:m}=t.spot(h),b=u;u=f,f=c(h+r);let y=1/0,g=i.map((S,v)=>{let M=Math.min(b[v],u[v],f[v]);return S>-.2&&(y=Math.min(y,M)),[l+p*(S>-.2?y:M),S,d+m*(S>-.2?y:M)]}),x=g.at(-1);for(let S of[0,.6,2,5,10,20]){let v=x[0]-.4*p*S,M=x[2]-S;g.push([v,t.top(v,M)-.08,M])}if(s)for(let S=1;S<g.length;S++){let v=Vo(a),M=Vo(h);e(s[S-1],g[S-1],g[S],0,[v,M,M]),e(s[S-1],g[S],s[S],0,[v,M,v])}s=g,a=h}}function lM(n,t){let e=[];for(let i=-1.6*t;i<=1.6*t;i+=.5){let{x:r,z:o,nx:s,nz:a}=n.spot(i),c=n.face(i,0);e.push({x:r+s*c,z:o+a*c,nx:s,nz:a})}return(i,r)=>{let o=1/0,s=1;for(let a of e){let c=i-a.x,u=r-a.z,f=c*c+u*u;f>=o||(o=f,s=c*a.nx+u*a.nz<0?-1:1)}return s*Math.sqrt(o)}}function wu(n,t,e,i){let r=1+.32*Gi(.41*e+.17*i+1.1)+.2*Gi(.93*e-.52*i),o=Math.max(.2,n.cliffShallows),s=Math.max(0,t)/o*r,a=.12*Gi(.9*e+.5*i)+.09*Er(1.3*i-.7*e),c=Math.min(1,Math.max(0,(i-n.basin+19)/6))**2,u=1.15*Math.exp(-(((e+.72)/2.6)**2)-((i+.9)/1.7)**2);return Math.max(-n.depth,-2.6*c-.42-a*Math.min(1,s+.4)-2.35*(1-Math.exp(-.62*s))-.1*Math.max(0,t-o)-u)}function hM(n,t,e,i){let r=lM(t,.5*n.basin+6),o=Math.ceil(n.basin/(i?1.2:.6)),s=(d,p)=>{let m=n.basin*(d/o-.5),b=-12+n.basin*p/o;return[m,wu(n,r(m,b),m,b),b]},a=Array.from({length:o+1},(d,p)=>s(p,0));for(let d=1;d<=o;d++){let p=a.map((m,b)=>s(b,d));for(let m=1;m<=o;m++){let b=a[m-1],y=a[m],g=p[m],x=p[m-1];Math.max(b[1],y[1],g[1],x[1])<=-n.depth+.001||(e(b,x,g,0,1),e(b,g,y,0,1))}a=p}let c=Math.min(30,3.4*n.cliffShallows)+2,u=.5*n.basin,f=i?40:70,h=d=>{let{x:p,z:m,nx:b,nz:y}=t.spot(d),g=t.face(d,0)-.6;return Array.from({length:11},(x,S)=>{let v=c*(S/10)**1.4,M=p+b*(g+v),_=m+y*(g+v);return[M,wu(n,v-.6,M,_),_]})},l=d=>Math.abs(d[0])<u-1.5&&d[2]>-10.5&&d[2]<n.basin-13.5;for(let d of[-1,1]){let p=h(d*8);for(let m=9;m<=f;m+=1){let b=h(d*m),y=d<0?b:p,g=d<0?p:b;for(let x=1;x<b.length;x++){let S=y[x-1],v=g[x-1],M=g[x],_=y[x];[S,v,M,_].every(l)||(e(S,_,M,tr,1),e(S,M,v,tr,1))}p=b}}}function uM(n,t,e,i){let r=i?3:5;for(let o=0;o<74;o++){let s=k=>t.chance(o,20+k),a=Math.floor(o/7),u=(a%2?1:-1)*(3.4+3.1*Math.floor(a/2)+2.4*t.chance(a,19))+(s(1)-.5)*3.2,{x:f,z:h,nx:l,nz:d}=t.spot(u),p=t.face(u,0),m=p+.1+2.3*s(2)**1.7,b=f+l*m,y=h+d*m;if(Math.abs(b+.72)<2.3&&y<4)continue;let g=.12+.46*s(3)**2.6,x=g*(.8+.7*s(4)),S=g*(.35+.45*s(5)),v=g*(.7+.5*s(6)),M=wu(n,m-p,b,y)+S*.55,_=s(7)*Qa,w=(s(8)-.5)*.7,A=(s(9)-.5)*.7,P=Er(_),E=Gi(_),T=(k,I,D)=>{let N=(Math.abs(k)**9+Math.abs(I)**9+Math.abs(D)**9)**-.1111111111111111,B=1+.22*(t.noise(3*(k+2*D)+9*o,30)-.5)+.12*(t.chance(Math.floor(I*2.4+9)+20*o,31)-.5)*(1-Math.abs(I)),F=k*N*x*B,O=I*N*S,V=D*N*v*B,Y=F-O*A,$=V-O*w;return[b+Y*P+$*E,M+O+F*A+V*w,y-Y*E+$*P]},C=[(k,I)=>T(k,I,1),(k,I)=>T(-k,I,-1),(k,I)=>T(1,I,-k),(k,I)=>T(-1,I,k),(k,I)=>T(k,1,-I),(k,I)=>T(k,-1,I)],R=k=>Vo(u+2*(s(10)-.5)+k[0]-b+.7*(k[2]-y)),L=k=>2*k/r-1;for(let k of C)for(let I=0;I<r;I++)for(let D=0;D<r;D++){let N=k(L(I),L(D)),B=k(L(I+1),L(D)),F=k(L(I+1),L(D+1)),O=k(L(I),L(D+1)),V=Kp(N,B,F,O);e(N,B,F,0,[R(N),R(B),R(F)],V),e(N,F,O,0,[R(N),R(F),R(O)],V)}}}var fM=1,Zp=2,dM={maple:0,birch:1,spruce:2,bush:3,dead:4},_u=(n,t,e=2)=>Math.round(Math.max(.1,n)*32)/32+(dM[t]+5*e)/1024,pM=n=>(t,e)=>{let{x:i,z:r,nx:o,nz:s}=n.spot(t),a=n.out(t,n.top(i,r)-.1);return{x:i+o*(a-.45*e),z:r+s*a-(.45*s+.9)*e,nx:o,nz:s}};function t1(n,t,e=!1){if(n.cliffTrees<=0)return;let i=W0(n),r=su(i),o=i.cliffTrees/100,s=e?.3:1,a=1,c=s,u=2,f=()=>(a=Math.imul(a,1664525)+1013904223>>>0,a/4294967296),h=g=>{a=Math.imul(g+1,2246822507)+Math.imul(r.seed,2654435761)>>>0,f()};function l(g,x,S,v,M){let _=f()*2*Qa,w=(f()-.5)*1.5,A=S*(.5+.5*f()),P=Er(_)*S,E=w*S*.6,T=Gi(_)*S,C=Math.hypot(...x)||1,[R,L,k]=g;t([R-P,L-E,k-T],[R+P,L+E,k+T],[R-T*.8,L+A,k+P*.8],fM,_u(v,M,u),[x[0]/C,x[1]/C,x[2]/C])}function d(g,x,S,v,M){let _=S<.02?3:5,w=x[0]-g[0],A=x[1]-g[1],P=x[2]-g[2],E=Math.hypot(w,A,P)||1,T=Math.abs(A/E)>.9,C=T?0:-P,R=T?P:0,L=T?-A:w,k=Math.hypot(C,R,L)||1;C/=k,R/=k,L/=k;let I=(A*L-P*R)/E,D=(P*C-w*L)/E,N=(w*R-A*C)/E,B=(F,O,V)=>{let Y=2*Qa*V/_,$=Er(Y),J=Gi(Y),ct=[$*C+J*I,$*R+J*D,$*L+J*N];return[[F[0]+O*ct[0],F[1]+O*ct[1],F[2]+O*ct[2]],ct]};for(let F=0;F<_;F++){let[O,V]=B(g,S,F),[Y,$]=B(g,S,F+1),[J,ct]=B(x,v,F+1),[yt,xt]=B(x,v,F);t(O,Y,J,Zp,_u(1,M),V,$,ct),t(O,J,yt,Zp,_u(1,M),V,ct,xt)}}function p(g,x,S,v=r.top(g,x)-.05){u=Math.floor(6*f());for(let M=0;M<46*c;M++){let _=f()*2*Qa,w=f(),A=Math.sqrt(1-w*w),P=S*(.55+.45*f()),E=[Er(_)*A,w,Gi(_)*A];l([g+E[0]*P*1.3,v+E[1]*P,x+E[2]*P*1.3],E,S*.17/Math.sqrt(c),.5+.55*w,"bush")}}function m(g,x,S,v,M,_){let w=r.top(g,x)-.05,A=S*(v==="birch"?.013:.017),P=L=>{let k=S*L*(1.4-.4*L);return[g+M*k,w+S*L*(1-.22*Math.hypot(M,_)),x+_*k]},E=e?2:4;for(let L=0;L<E;L++)d(P(L/E),P((L+1)/E),A*(1-L/E)+.004,A*(1-(L+1)/E)+.004,v);if(v==="spruce"){let L=210*c;for(let k=0;k<L;k++){let I=.1+.9*(k/L),D=Math.abs(I*11%1-.5),N=k*2.4+f(),B=S*.17*(1-I)**.8*(.62+.75*D)+.015,F=P(I),O=B*(.45+.55*f());l([F[0]+Er(N)*O,F[1]-O*.5,F[2]+Gi(N)*O],[Er(N),.45,Gi(N)],(.015+.046*(1-I))*S/Math.sqrt(c),.42+.6*(O/(B+.01))*(.5+.5*I),v)}return}let T=v==="birch",C=T?9:8,R=P(.62);for(let L=0;L<C;L++){let k=(T?.4:.34)+.6*((L+f()*.8)/C),I=L*2.4+f()*.9,D=P(k),N=S*(T?.2:.26)*Math.sqrt(1.12-k)*(.7+.6*f()),B=N*(.55+.5*f()),F=[D[0]+Er(I)*N,D[1]+B,D[2]+Gi(I)*N];if(e||d(D,F,A*.42*(1.1-k)+.003,.0025,v),v==="dead")continue;let O=S*(T?.115:.155)*(.8+.5*f()),V=(T?44:64)*c;for(let Y=0;Y<V;Y++){let $=2*f()-1,J=f()*2*Qa,ct=Math.sqrt(1-$*$),yt=O*(.5+.5*Math.cbrt(f())),xt=[Er(J)*ct,$,Gi(J)*ct],Ct=[F[0]+xt[0]*yt*1.15,F[1]+$*yt*.8,F[2]+xt[2]*yt*1.15],zt=[xt[0]+3.6*(Ct[0]-R[0])/S,$+.35+2*(Ct[1]-R[1])/S,xt[2]+3.6*(Ct[2]-R[2])/S];l(Ct,zt,S*(T?.03:.037)/Math.sqrt(c),.5+.34*($+1)*(yt/O),v)}}}let b=pM(r),y=(g,x,S)=>i.riverEnabled?r.bankEdge(g,x)<(x<-3.6?.9:0)+S&&x>-i.riverLength-4:r.bankEdge(g,x)<S&&x>-8;for(let g=0;g<760;g++){h(g);let x=g%2?1:-1,S=g%5<2,v=x*(1.5+58*f()**1.5),M=f(),_=f(),w=f(),A=f(),P=r.noise(.19*v,50+(S?1:0)),E=Math.min(1,Math.max(0,2.2*P-.6));if(M>o*(S?.35+.8*E:.75+.45*E))continue;let T=b(v,S?.12+.6*A:.7+12*A**1.3);if(y(T.x,T.z,.5))continue;let C=_<.36||_>.93?"maple":_<.7?"birch":_<.86?"spruce":"dead",R=(.25+.75*E)*(.3+.7*w),L=(C==="spruce"?1.1:C==="birch"?1.25:.95)+(C==="spruce"?3.3:2.4)*R*(S?.72:1),k=S?.32*f()**2:.05*(f()-.5);c=s*Math.max(.3,Math.min(1,1.15-Math.abs(v)/45))*(S||A<.25?1:.6);let I=S&&g%45===5?.75:k;if(u=Math.min(5,Math.floor(6*(.55*f()+.5*r.noise(.31*v+9,52)))),m(T.x,T.z,L,C,T.nx*I+.06*(f()-.5),T.nz*I+.06*(f()-.5)),!S||A>.7||e)continue;let D=r.top(T.x,T.z),N=L*.009;for(let B=0;B<4;B++){let F=v+(B-1.5)*.16*(.6+f()),{x:O,z:V,nx:Y,nz:$}=r.spot(F),J=r.top(O,V)-.02,ct=r.out(F,J-.1)+.03,yt=.12+.4*f()**2,xt=.12*(f()-.5),Ct=[O+Y*ct,J-.04,V+$*ct],zt=[Ct[0]+$*xt,J-yt,Ct[2]-Y*xt];d([T.x,D+.03,T.z],Ct,N,N*.7,C),d(Ct,zt,N*.7,.004,C)}}for(let g=0;g<300;g++){h(3e4+g);let x=g%2?1:-1,S=x*(1.5+62*f()**1.3),v=f(),M=f(),_=f(),w=f();if(v>1.4*o)continue;let A=b(S,.9+4.2*w);if(y(A.x,A.z,.7))continue;let P=M<.5?"maple":M<.75?"birch":"spruce";c=(Math.abs(S)<9?1:Math.abs(S)<18?.6:.3)*s,u=Math.min(5,Math.floor(6*(.55*f()+.5*r.noise(.31*S+9,52)))),m(A.x,A.z,1.5+1.1*_+1.1*w+(P==="spruce"?.5:0),P,.05*(f()-.5),.05*(f()-.5))}c=s;for(let g=0;g<620;g++){h(1e4+g);let x=g%2?1:-1,S=x*(1+42*f()**1.4),v=f(),M=f(),_=f();if(v>.35+.65*o)continue;let w=b(S,-.02+1.5*M**1.6);y(w.x,w.z,.25)||p(w.x,w.z,.12+.24*_)}for(let g=0;g<26;g++){h(2e4+g);let x=(g%2?1:-1)*(4.5+26*f()),S=1.2+2.2*f()**2,{x:v,z:M,nx:_,nz:w}=r.spot(x),A=r.out(x,S);r.out(x,S-.2)-A>.16&&f()<o&&p(v+_*A,M+w*A,.14+.2*f(),S-.03)}}var mM={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18,poppy:.09},gM={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3,poppy:3.4},e1={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93,poppy:1.2},i1=.054,n1=[0,1,2,3,4,5,6,7].map(n=>[Math.cos(n*.25*Math.PI),Math.sin(n*.25*Math.PI)]);function er(n,t,e){return 1+(n-1)*Math.min(1,Math.max(0,(e-t)/6))}function Go(n,t,e){return t*er(n.opening,n.bankStart,e)}function ro(n,t,e,i,r,o=1,s,a=r&&Pr(r),c=gM[i]){let u=Math.max(n.spacing,mM[i]),f=i==="fungus"&&r?bM(r):i1,h=i==="fern"||i==="fungus"||i==="grass",l=i==="palm"?.73:i==="bamboo"?.16:i==="hemp"?.08:i==="poppy"?.055:.31,d,p=-1/0;for(let m=0;m<o;m++){let b=n1[m*3%8],y=m===0?0:Math.max(.16,u)*(.84+Math.floor((m-1)/8)*1.69),g=t+b[0]*y,x=e+b[1]*y,S=n.at(g,x);if(S<f||S>c||i==="fungus"&&n.solid?.[n.cell(g,x)])continue;let v=n.samplePosition(g,x);if(a&&v.z>a.start-u&&v.z<a.end+u&&Math.abs(v.x-Pt)<a.width+u){let R=a.pool;if(i!=="palm"||!R||R.indoor||R.deck<2.8||r?.resortRail||v.z<Ot+R.service+.5||v.z>R.end-.5||Math.abs(v.x-Pt)<R.half+R.deck*.7)continue;let L=v.x>Pt?Math.floor(R.seats/2):Math.ceil(R.seats/2);if(L){let k=(R.length-R.service)/L;if(Math.abs((v.z-Ot-R.service)/k%1-.5)*k<1.56)continue}}if(r?.fire&&Math.hypot(v.x-xn.x,v.z-xn.z)<(i==="palm"?2.9:1.84)||r?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||s?.some(R=>(R.x-v.x)**2+(R.z-v.z)**2<l**2))continue;let M=0,_=0,w=0,A=0;for(let[R,L]of n1){let k=n.at(g+R*u,x+L*u),I=(k-S)/u;k<-.05||Math.abs(I)>e1[i]+.51||(M++,w+=I*R,A+=I*L,_+=Math.abs(I))}if(M<(h?5:6))continue;w*=2/M,A*=2/M;let P=Math.hypot(w,A);if(P>e1[i])continue;let E=Math.exp(-S*(r?.plantLayout==="Waterside"?2.3:1.23)),T=h||r?.plantLayout==="Waterside"?E:.68-.74*Math.abs(.4-E),C=.22*M+.48*T-.4*P-.073*_-.86*y;if(C>p&&(p=C,d={x:v.x,y:S,z:v.z,dx:w,dz:A},m===0&&M===8&&P<.43))break}return d}function r1(n,t,e,i,r,o,s,a){let c=ro(t,e,i,r,o,25,s,a);if(!c||t===n)return c;let u=n.at(c.x,c.z);return u>=i1&&Math.abs(u-c.y)<.2?{...c,y:u}:ro(n,c.x,c.z,r,o,25,s,a)}function o1(n,t,e,i){let r=(a,c)=>n.add(t.subarray(a,c),(c-a)/8),o=n.copy();for(let{start:a,end:c}of i.light)r(a,c);i.addFull(o),n.twin=o;let s=0;for(let{start:a,end:c}of i.light)r(s,a),s=c;return r(s,8*e),o}function tc(n,t,e,i){if(i==="Cultivated")return n*.9;let r=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,n+(i==="Grove"?.74:.35)*r*(1-Math.abs(2*n-1))))}var bM=n=>.054+hu(n)+(n.orreryEnabled&&!n.hardFloor?n.orreryTide:0);function s1(n){if(!Math.round(n.terrainSeed))return"";if(n.region==="Open highlands"){if(n.bed==="Slate"&&n.riverEnabled&&n.waterfallShape==="Split fan")return"stack";if(n.bed==="Marble")return"granite";if(n.bed==="Copper"||n.bed==="Jade")return"terraces";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}if(n.region==="Redwall canyon"){if(n.bed==="Marble")return"salt";if(n.bed==="Sandstone"||n.bed==="Clay")return"mesa"}return n.bed==="Glacial ice"&&(n.region==="Open highlands"||n.region==="Frozen moon")?"ice":""}function a1(n,t,e){let i=s1(n);if(!i)return;let{sin:r,cos:o,PI:s}=Math,a=-.72,c=Math.round(n.terrainSeed)*s*(3-Math.sqrt(5)),u=e?16:40;function f(h,l,d,p,m,b=0){let y=c+3.7*h+1.9*l,g=m.at(-1)?.[0];if(!g)return;let x=Math.min(i==="mesa"?.21:.084,g*.13),S=[[-n.depth-.2,1],...m],v=[];for(let[M,_]of S){let w=b*Math.max(0,M)/g,A=[];for(let E=0;E<u;E++){let T=2*s*E/u,C=r(3*T+y+.17*M)+.67*o(7*T-y),R=.086*C+.029*o(13*T+M*3.4),L=i==="mesa"?.071*r(4*T+2.2*M+y):0,k=_*(1+R+L);A.push([h+w+d*k*o(T),M+x*(r(T+y)+.28*C+.6*o(2*T+.47*M)),l+p*k*r(T)])}let P=.86+.11*o(M*2.1+y);for(let[E,T]of A.entries()){let C=(E+1)%u,R=A[C],L=v[E],k=v[C];R&&(L&&k&&(t(L,T,R,0,P),t(L,R,k,0,P)),M===g&&t([h+w,g,l],R,T,0,1.09))}v=A}}if(i==="stack"){f(a+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let h of[-1,1]){if(i==="ice"||i==="salt"||i==="terraces"){for(let l=0;l<6;l++){let d=c+2.36*l+h,p=.25+l*1.29+.36*o(d),m=a+h*(3.94+.53*r(d)),b=1.99+.29*o(d),y=(i==="ice"?.47:i==="salt"?.12:.27)*(1+.46*r(d));f(m,p,b,b*.69,[[-.15,.84],[y*.57,1.05],[y,1],[y+.24,.69],[y+.28,.54]])}if(i!=="ice")continue}for(let l=0;l<5;l++){let d=c+l*2.31+h,p=a+h*(5.37+l*1.83+.43*r(d)),m=-5.18+1.34*o(d),b=(6.92+1.76*r(d)+.89*o(2*d))*n.rockHeight,y=(2.73+.31*o(d))*n.rockWidth;if(i==="granite")f(p,m,y,y*1.08,[[.1,1.12],[b*.35,1.03],[b*.65,.92],[b*.81,.87],[b*.94,.62],[b,.27]],h*(.36+n.rockTilt));else if(i==="ice")f(p,m,y*.86,y,[[.8,1.15],[b*.67,1],[b*.91,.86],[b,.53]],.79*r(d));else{let g=[[.06,1.11]],x=5+Math.round(1.4*r(d));for(let S=1;S<=x;S++){let v=S===x?1:(S+.21*r(3.83*S+d))/x,M=1.1-v*.31+.067*r(2.9*S+d),_=.051+.027*r(d*2.4+S);g.push([b*(v-.2/x),M-_],[b*v,M])}f(p,m,y,y,g,h*(.5+n.rockTilt))}}}}var Pu=Ag(c1(),1);var UE=qt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[0,"Jaw length",0,1.5,.01,"\xD7","Hang two carved jawbones beside the water, or lengthen the pillars under a fluted crown. At zero a skull has no lower jaw."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function l1(n,t){return(n.maskEyes-.62*Math.max(0,n.maskEyes-1))*(1+.106*n.maskOdd*t)}var VE=qt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."]});var{defaults:WE,controls:qE,advice:XE}=qt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[0,"Bow lantern",0,1.2,.01,"\xD7","Hang a storm lantern over the skiff\u2019s bow seat and set its size. Zero leaves it off. The jetty keeps its own lights."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var yM=Math.PI/180,ec=n=>n.tideYaw*yM,nc=n=>[n.tideX,(1.79-n.tideDraft)*n.tideWheel,n.tideZ];function h1(n){return n.jetty?[1.1+.72*n.skiff,.34+1.78*n.skiff]:[0,0]}var u1={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},Au={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},f1=.47,d1=n=>[-.72-4.31*n,3.21*n],q0=(n,t,e)=>e>-3.26&&Math.abs(t+.72)<8*n,Hi={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},ZE=2*Math.PI/Hi.cams,p1=Hi.roller+Hi.half;var JE=Math.PI/30;var KE=-Math.acos((-Hi.y-p1)/Hi.radius),xM=Math.hypot(Hi.x,Hi.y+Hi.radius),m1=Math.sqrt(xM**2-p1**2);var $E=new Float32Array(28);var nC=qt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],...u1,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var iC=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...Au}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...Au,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var sC=qt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});var MM=qt({frontHeight:[0,"Ice front",0,800,1,"m","Raise a wall of ice behind the falls that runs from horizon to horizon, with a sea at its foot. Zero is off."],frontDistance:[900,"Front distance",80,4e3,10,"m","Set how far away the wall of ice stands. Needs Ice front."],frontFalls:[48,"Falls off the ice",0,160,1,"","Set how many falls pour off the wall, from one horizon to the other. They fall with Gravity."],frontFlow:[1,"Meltwater",0,3,.01,"\xD7","Give the far falls more or less water. Little water leaves thin threads, much water makes wide curtains."],frontJagged:[.6,"Broken ice",0,1,.01,"\xD7","Break the wall into pillars, cracks and teeth, or leave it smooth and worn."],frontMist:[.5,"Mist at the foot",0,1,.01,"\xD7","Let the spray of the far falls gather in banks along the foot of the wall."]}),uC=Qe({lock:"Landscape",dials:MM,words:"glacier ice sheet shelf wall melt horizon planet"}),SM=n=>n.frontHeight>0,Tu=n=>SM(n)&&n.space==="Gorge";function wM(n){let t=new DataView(n.buffer,n.byteOffset,n.byteLength),e=[],i=0,r=0,o=0;for(;i<n.byteLength;){let c=t.getUint32(i,!0),u=t.getUint32(i+4,!0);e.push({base:r,count:c,start:o,length:u}),r+=c,o+=u,i+=8+c*16+u*2,i+=i%4}let s=new Float32Array(r*8),a=new Uint32Array(o);i=0;for(let{base:c,count:u,start:f,length:h}of e){i+=8;for(let l=0;l<u;l++)for(let d=0;d<8;d++)s[(c+l)*8+d]=t.getInt16(i,!0)/(d<3?8192:d<6?32767:16384),i+=2;for(let l=0;l<h;l++,i+=2)a[f+l]=c+t.getUint16(i,!0);i+=i%4}return AM(s,e[2]),{meshes:e,vertices:s,indices:a}}function AM(n,{base:t,count:e}){let i=(r,o,s)=>{let a=Math.min(1,Math.max(0,(-.62-r)/.36));return a*a*(3-2*a)*(.3*(o-.05)+.085*Math.sin(5.2*o+2.1*s+.6)+.075*Math.sin(3.1*s-1.7*o+2)+.04*Math.sin(11*o-6*s)+.03*Math.sin(13*s+4*o))};for(let r=t*8;r<(t+e)*8;r+=8){let[o,s,a,c,u,f]=n.subarray(r,r+6);if(o>=-.62)continue;let h=i(o,s,a),l=.001,d=[i(o+l,s,a),i(o,s+l,a),i(o,s,a+l)].map(y=>(y-h)/l),p=c/(1+d[0]),m=[c-p*d[0],u-p*d[1],f-p*d[2]],b=Math.hypot(...m);n[r]=o+h;for(let y=0;y<3;y++)n[r+3+y]=m[y]/b}}var Eu=Pu.default instanceof Uint8Array?wM(Pu.default):void 0;function b1(n){Eu=n}function Cu(){if(!Eu)throw Error("Landscape scans have not loaded.");return Eu}var ic=n=>[n,n,n],g1=new WeakMap;function Ru(n){let t=g1.get(n);return t||(t=gp(n),g1.set(n,t)),t}function y1(n,t){if(Dn(n)!=="landscape")return{draws:[],values:new Float32Array};let e=Cu(),{meshes:i,vertices:r,indices:o}=e,s=Pr(n),a=n.cityBasin>0||n.citySluice>0||wr(n),c=s&&!a&&Ru(e),u=i.map(()=>[]);if(No(n)&&!a)return{draws:[],values:new Float32Array};let f=n.region==="Cavern",h=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(n.region),l=Math.round(n.terrainSeed),d=68072+Math.imul(l,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new Zn,b=new K,y=new Float32Array(Math.max(...i.map(A=>A.count))*3),g=!0,x=Bo(n);function S(A,P,E,T,C=0,R=0,L=!0,k=0){if(a&&A<5)return;if(s&&!n.foliage&&A>=5){p(),p();return}if(n.oreForge&&A<5&&q0(n.oreForge,P[0],P[2]))return;g&&A<5&&P[2]>-3.8&&n.region!=="Cavern"&&(E=[E[0]*n.rockWidth,E[1]*n.rockHeight,E[2]*n.rockWidth],R+=Math.sign(P[0])*n.rockTilt*.5);let I=x&&L&&A>0&&A<5&&typeof P[1]=="number"&&pp(P[0],P[1],P[2],...E);I&&(C*=.2,R*=.2);let D=i[A];if(m.makeRotationFromEuler(new Ro(C,T,R,"YXZ")).scale(b.fromArray(E)).setPosition(P[0],typeof P[1]=="number"?P[1]:0,P[2]),I||typeof P[1]!="number"){let V=m.elements,Y=1/0,$=-1/0;for(let J=0;J<D.count;J++){let ct=(D.base+J)*8,yt=V[1]*r[ct]+V[5]*r[ct+1]+V[9]*r[ct+2];Y=Math.min(Y,yt),$=Math.max($,yt)}V[13]=typeof P[1]=="number"?Math.min(P[1],-Y-.34*($-Y)):-n.depth-$+Math.min(n.depth*.74,($-Y)*(1-P[1].embed))}let N=.74+p()*.45,B=p()*6.28;if(A<5&&s&&c){let V=c.get(D.start).clone().applyMatrix4(m);if(V.max.x>Pt-s.width&&V.min.x<Pt+s.width&&V.max.z>s.start&&V.min.z<s.end)return}let F=m.elements,O=A===0?3:A<5?5:A<7?7:A<9?8:9;if(u[A].push(F[0],F[4],F[8],F[12],F[1],F[5],F[9],F[13],F[2],F[6],F[10],F[14],O,k,N,B),!(O>5||!L)){for(let V=0;V<D.count;V++)b.fromArray(r,(D.base+V)*8).applyMatrix4(m).toArray(y,V*3);t.addIndexed(y,o,D.base,D.start,D.length)}}let v=(A,P)=>Go(n,A,P);{for(let A of[-1,1]){for(let P=0;P<4;P++){let E=P===0&&n.region==="Power station"?-6.6:-4.65+P*3.64,T=h?1.4:3.3+p()*1.85;S(0,[v(A*(5.95+p()*.56)-.64,E),T*.57-.65,E],[2.25,T*.76,1.68],-A*1.56+p()*.3,0,A*.14)}for(let P=0;P<22;P++){let E=P*.56-3.6,T=v(A*(4.02+p()*.94+Math.sin(E)*.4)-.56,E);if(n.fire&&Math.hypot(xn.x-T,xn.z-E)<2.6)continue;let C=.52+p()**2*1.16;S(1+P%4,[T,C*.24-.13,E],[C,C*.74,C],p()*6.28,p()*.45)}}if(n.region!=="Mud flats"||n.flow>0){let A=n.region==="Power station"?-6.62:-4.62;for(let P=0;P<4;P++)S(0,[-4.9+P*2.84,2.55,A],[1.43,2.74,1.27],.04*P)}if((n.region!=="Mud flats"||n.flow>0)&&S(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),l)for(let A of[-1,1]){let P=2.6+p()*4.6,E=2.8+p()*1.1;for(let T=0;T<4;T++){let C=P+(p()-.5)*3.6,R=v(-.6+A*(E+p()-.5),C),L=(T===0?1.25:.3+p()*.55)*(.6+p()*.6);S(T+1,[R,-L*p()*.8,C],[L,L*.72,L*1.16],p()*6.28)}}else{S(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),S(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),S(1,[f?3.64:1.88,f?-.65:-.16,3.33],[.68,.55,.61],1.9),S(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),S(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let A of[-1,1])S(2,[A<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],A*2.43)}for(let A=0;A<45;A++){let P=p()*7-4,E=1+p()*10,T=.12+p()*.31;S(2,[P,{embed:.27+p()*.29},E],ic(T),A*3.8)}}g=!1;let M=n.shelter==="Deep cave"||n.shelter==="Landscape"&&f;if(n.fire||M||n.shelter==="Rock shelter"){let{x:A,y:P,z:E}=xn;S(3,[A-.75,P-1.14,E-.04],[2.22,.99,1.96],1.67),(M||n.shelter==="Rock shelter")&&(S(0,[A-1.15,P+1.06,E-2.4],[1.62,1.64,.88],.42),S(0,[A-2.6,P+1.08,E-.1],[2.11,1.8,.86],1.55),M&&S(2,[A-2.61,P-.26,E+.45],[1.28,.57,.91],1.8))}{for(let A of[-1,1])for(let P=0;P<4;P++){let E=7.85+P*.43,T=A*(2.98+P*.23)-.6,C=v(T,E);S(2,[C,-.24,E],ic(.94),P*2.21);let R=ro(t,C,E,"fern",n,17,void 0,s);R&&S(5,[R.x,R.y-.11,R.z],ic(1.47+P*.25),P*1.61,.26,A*.28,!1,-.14-.23*P)}for(let A=0;A<235;A++){let P=A%2===0?-1:1,E=p()*13-3.86,T=n.plantLayout==="Waterside"?2.44:2.91,C=n.plantLayout==="Waterside"?1.6:2.11,R=v(-.61+P*(T+p()*C),E),L=A%5===0,k=ro(t,R,E,L?"shrub":"fern",n,5,void 0,s);if(!k)continue;let I=L?7+A%2:A%4===0?9:5+Math.floor(p()*2),D=(L?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*k.y)),N=tc(p()*.97,k.x,k.z,n.plantLayout);S(I,[k.x,k.y-.094*D,k.z],ic(D),A*2.4,-.16*k.dz,.12*P+.18*k.dx,!1,N)}for(let A of[-1,1])for(let P=0;P<15;P++){let E=p()*9-5.3,T=v(A*(4.62+p()*1.32)-.75,E),C=ro(t,T,E,"shrub",n,9,void 0,s);C&&S(7+P%2,[C.x,C.y-.17,C.z],ic(.9+p()*1.04),p()*6.28,.06,A*.3,!1,p()*.85)}}let _=[],w=[];for(let[A,P]of u.entries())P.length&&(_.push({...i[A],first:w.length/16,instances:P.length/16,plant:A>=5}),w.push(...P));return{draws:_,values:new Float32Array(w)}}var QC=64*512;var rc=24,Y0=n=>n!==0&&n!==4&&n!==5.15625&&n!==5.1875,ue=256,Lu=160,Vs=.05,X0=-5,ku=-7,oo=80,Wi=.125,Gs=-6,Ho=-4;var j0=class n{branches;vines;face;footing;behind;bare;rocks;trunks;heights=new Float32Array(ue*ue);solid;buildings;twin;plants;dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,i=rc,r=2.4,o=!1){this.dx=i/ue,this.origin=rc/2/this.dx,this.heights.fill(-r),o&&(this.face=new Float32Array(Lu*Lu).fill(-1),this.footing=new Float32Array(oo*oo).fill(-1)),this.add(t,e)}copy(){let t=new n(new Float32Array,0,this.dx*ue,0);return t.heights.set(this.heights),t.footing=this.footing?.slice(),t.branches=this.branches,t.vines=this.vines,t.solid=this.solid,t.buildings=this.buildings,t.plants=this.plants,t.trunks=this.trunks,t}add(t,e){this.ridges=void 0,this.bed=void 0;for(let i=0;i<e*8;i+=24){let r=t[i+6];r!==0&&r!==4||this.triangle(t,i,i+8,i+16)}}addIndexed(t,e,i,r,o){this.ridges=void 0,this.bed=void 0;for(let s=r;s<r+o;s+=3)this.triangle(t,(e[s]-i)*3,(e[s+1]-i)*3,(e[s+2]-i)*3)}triangle(t,e,i,r){let o=t[e],s=t[e+1],a=t[e+2],c=t[i],u=t[i+1],f=t[i+2],h=t[r],l=t[r+1],d=t[r+2];this.face&&Math.min(o,c,h)<3&&Math.max(o,c,h)>X0&&Math.min(a,f,d)<1&&Math.max(a,f,d)>-3.2&&Math.max(s,u,l)<4&&Math.max(s,u,l)>0&&this.raster(this.face,Lu,(o-X0)/Vs,s,(a-s-ku)/Vs,(c-X0)/Vs,u,(f-u-ku)/Vs,(h-X0)/Vs,l,(d-l-ku)/Vs),this.footing&&Math.max(s,u,l)>0&&Math.min(o,c,h)<Gs+oo*Wi&&Math.max(o,c,h)>Gs&&Math.min(a,f,d)<Ho+oo*Wi&&Math.max(a,f,d)>Ho&&this.raster(this.footing,oo,(o-Gs)/Wi,s,(a-Ho)/Wi,(c-Gs)/Wi,u,(f-Ho)/Wi,(h-Gs)/Wi,l,(d-Ho)/Wi),this.raster(this.heights,ue,o/this.dx+ue/2,s,a/this.dx+this.origin,c/this.dx+ue/2,u,f/this.dx+this.origin,h/this.dx+ue/2,l,d/this.dx+this.origin,this.twin?.heights)}raster(t,e,i,r,o,s,a,c,u,f,h,l){let d=Math.max(0,Math.ceil(Math.min(i,s,u))),p=Math.min(e-1,Math.max(i,s,u));if(d>p)return;let m=Math.max(0,Math.ceil(Math.min(o,c,h))),b=Math.min(e-1,Math.max(o,c,h));if(m>b)return;let y=(s-i)*(h-o)-(c-o)*(u-i);if(!(Math.abs(y)<1e-8))for(let g=m;g<=b;g++)for(let x=d;x<=p;x++){let S=((x-i)*(h-o)-(g-o)*(u-i))/y,v=((s-i)*(g-o)-(c-o)*(x-i))/y;if(S<0||v<0||S+v>1)continue;let M=g*e+x,_=r+S*(a-r)+v*(f-r);t[M]=Math.max(t[M],_),l&&(l[M]=Math.max(l[M],_))}}cell(t,e){let i=Math.round(t/this.dx)+ue/2,r=Math.round(e/this.dx+this.origin);return i<0||r<0||i>=ue||r>=ue?-1:i+r*ue}at(t,e){let i=this.cell(t,e);return i<0?-2.4:this.heights[i]}footprint(t,e,i,r,o=!1){if(o&&!this.solid)return-1/0;let s=Math.max(0,Math.round((t-i)/this.dx)+ue/2),a=Math.min(ue-1,Math.round((t+i)/this.dx)+ue/2),c=Math.max(0,Math.round((e-r)/this.dx+this.origin)),u=Math.min(ue-1,Math.round((e+r)/this.dx+this.origin)),{heights:f,solid:h}=this,l=-1/0;for(let d=c;d<=u;d++)for(let p=d*ue+s,m=d*ue+a;p<=m;p++){if(h?.[p])return 1/0;!o&&f[p]>l&&(l=f[p])}return l}onBank(t,e){if(!this.footing)return!1;let i=Math.floor((t-Gs)/Wi),r=Math.floor((e-Ho)/Wi),o=Math.floor((e+.07-Ho)/Wi)+1;if(i<0||i+1>=oo||r<0||o>=oo)return!0;for(let s=r;s<=o;s++){let a=i+s*oo;if(this.footing[a]>0||this.footing[a+1]>0)return!0}return!1}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let r=this.heights;for(let o=0;o<r.length;o++){let s=o%ue<ue-1?o+1:o,a=o<r.length-ue?ue:0;e[o]=Math.min(0,Math.max(r[o]??0,r[s]??0,r[o+a]??0,r[s+a]??0))}}let i=this.dx*(t?1.8:2.4);for(let r=0;r<ue;r++){let o=ue*r;for(let s=o+1;s<o+ue;s++)e[s]=Math.max(e[s],e[s-1]-i);for(let s=o+ue-2;s>=o;s--)e[s]=Math.max(e[s],e[s+1]-i)}for(let r=ue;r<e.length;r++)e[r]=Math.max(e[r],e[r-ue]-i);for(let r=e.length-ue-1;r>=0;r--)e[r]=Math.max(e[r],e[r+ue]-i);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,i,r){let o=e/this.dx+ue/2-r,s=i/this.dx+this.origin-r,a=Math.max(0,Math.min(ue-1,o)),c=Math.max(0,Math.min(ue-1,s)),u=Math.min(ue-2,Math.floor(a)),f=Math.min(ue-2,Math.floor(c)),h=a-u,l=c-f,d=u+f*ue,p=t[d]*(1-h)+t[d+1]*h,m=t[d+ue]*(1-h)+t[d+ue+1]*h;return p*(1-l)+m*l-(Math.abs(o-a)+Math.abs(s-c))*2.4*this.dx}normal(t,e){return new K(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var Iu=-1.2,Z0=.4;var J0=14.5,Du=(n,t,e,i,r)=>Math.max(n,t,e)<i||Math.min(n,t,e)>r;function K0(n,t,{parts:e}){let i=new Uint32Array(n.heights.length),r=.9*n.spacing,o=(u,f,h)=>Math.max(Math.sqrt(u*u+h*h)/r,Math.abs(f)/(.9*Z0)),s=!1,a=(u,f,h)=>{let l=n.cell(u,h),d=Math.floor((f-Iu)/Z0);l<0||d<0||d>31||(i[l]|=1<<d,s=!0)},c=(u,f,h,l,d,p,m,b,y)=>{if(Du(u,l,m,-J0,J0)||Du(h,p,y,-J0,J0)||Du(f,d,b,Iu,Iu+32*Z0))return;let g=Math.max(u,l,m)-Math.min(u,l,m),x=Math.max(h,p,y)-Math.min(h,p,y);if(g*g+x*x<r*r&&Math.max(f,d,b)-Math.min(f,d,b)<.9*Z0)return a(u,f,h),a(l,d,p),a(m,b,y);let S=o(l-u,d-f,p-h),v=o(m-l,b-d,y-p),M=o(u-m,f-b,h-y);if(S>v||M>v)return c(l,d,p,m,b,y,u,f,h);if(v>24){let A=(l+m)/2,P=(d+b)/2,E=(p+y)/2;c(u,f,h,l,d,p,A,P,E),c(u,f,h,A,P,E,m,b,y);return}let _=Math.ceil(S)||1,w=Math.ceil(M)||1;for(let A=0;A<=_;A++)for(let P=0;P<=w*(1-A/_);P++){let E=A/_,T=P/w;a(u+E*(l-u)+T*(m-u),f+E*(d-f)+T*(b-f),h+E*(p-h)+T*(y-h))}};for(let[u,f]of e)for(let h=8*u;h<8*f;h+=24)Y0(t[h+6])&&c(t[h],t[h+1],t[h+2],t[h+8],t[h+9],t[h+10],t[h+16],t[h+17],t[h+18]);return s?i:void 0}var Wo=class{constructor(t,e){this.parts=t;this.known=e}parts;known;get city(){return this.parts.city}get close(){return this.parts.close}get space(){return typeof this.known=="function"&&(this.known={cells:this.known()}),this.known.cells}};var S1=qt({iceColumn:[0,"Ice column",0,1,.01,"\xD7","Build a hollow column of joined icicles around the falls. The water keeps running inside. It grows with Frozen fraction and Cold exposure."],iceCone:[0,"Frozen spray",0,1,.01,"\xD7","Pile up the spray that freezes under the falls. At full height the cone reaches most of the way to the lip. It grows with Frozen fraction and Cold exposure."],iceConeWidth:[1,"Cone width",.5,2,.01,"\xD7","Spread the cone of frozen spray, or keep it steep and narrow. Needs Frozen spray."],iceSeeps:[0,"Rock icicles",0,1,.01,"\xD7","Hang rows of thick icicles where water seeps out of the rock beside the falls."]}),cR=Qe({lock:"Liquid",dials:S1});var x1=new WeakMap,lR=["freeze","airTemp","iceHours","iceGrowth","iceGlaze","iceRidge","icicles","frost","wind",...Object.keys(S1.defaults)];var M1=new WeakMap;function Fu(n,t){let e=M1.get(n),i=x1.get(n);e&&M1.set(t,e),i&&x1.set(t,i)}var _1=new WeakSet;function w1(n){if(Object.isFrozen(n))return Nu(n);let t=Object.create(n);return _1.add(t),du(n,t),lu(n,t),Fu(n,t),t}var v1;function TM(n){let t={},e=n;for(;!v1&&_1.has(e);)e=Object.getPrototypeOf(e);for(let i of v1??Object.keys(e)){let r=n[i];(r!==void 0||i in n)&&(t[i]=r)}return t}function Nu(n){let t=TM(n);return du(n,t),lu(n,t),Fu(n,t),$a.set(t,H0(n)),t}var PM=.1,EM=2.4,CM=.5;function A1(n,t,e){let{heights:i,spacing:r}=n,o=new Uint8Array(i.length),s=new Int16Array(i.length),a=r*Math.sqrt(i.length),c=!1,u=(f,h)=>{let l=f<0?0:h-i[f];l>PM&&l<EM&&(o[f]=1,c=!0)};for(let f=0;f<8*e;f+=24){let h=t[f+6];if(!Y0(h))continue;let l=t[f],d=t[f+1],p=t[f+2],m=t[f+8]-l,b=t[f+9]-d,y=t[f+10]-p,g=t[f+16]-l,x=t[f+17]-d,S=t[f+18]-p,v=Math.max(-rc/2,p+Math.min(0,y,S)),M=Math.min(a-rc/2,p+Math.max(0,y,S));if(v>M)continue;let _=y*g-m*S,w=Math.max(Math.abs(m),Math.abs(b),Math.abs(y)),A=Math.max(Math.abs(g),Math.abs(x),Math.abs(S));if(h>1&&Math.abs(_)<r*Math.max(w,A)){let C=Math.ceil(w/(.6*r)),R=Math.ceil(A/(.6*r));for(let L=0;L<=C;L++)for(let k=0;k<=R*(1-L/C);k++){let I=L/C,D=k/R;u(n.cell(l+I*m+D*g,p+I*y+D*S),d+I*b+D*x)}}if(Math.abs(_)<1e-9)continue;let P=Math.sign(t[f+4]+t[f+12]+t[f+20]),E=n.samplePosition(Math.max(-a/2,l+Math.min(0,m,g)),v),T=Math.min(a/2,l+Math.max(0,m,g));for(let C=E.z;C<=M;C+=r)for(let R=E.x;R<=T;R+=r){let L=R+.0137*r-l,k=C+.0071*r-p,I=(k*g-L*S)/_,D=(L*y-k*m)/_;if(I<0||D<0||I+D>1)continue;let N=n.cell(R,C),B=d+I*b+D*x;u(N,B),N>=0&&B>i[N]+CM&&(s[N]+=P)}}if(c){for(let[f,h]of s.entries())h>0&&(o[f]=1);return o}}var Ws=384,T1=6,Hs=.025;var vR=20*Ws,_R=10*Ws,wR=12*Ws;function P1(n,t){let e=Math.floor(t/Ws),i=new Float32Array(e*T1);for(let r=0;r<e;r++){let o=r*Ws*8,s=1/0,a=1/0,c=1/0,u=-1/0,f=-1/0,h=-1/0;for(let d=o;d<o+Ws*8;d+=8){if(n[d+6]!==0&&!Jp(n[d+6])||n[d+7]<0){s=1/0;break}let p=n[d],m=n[d+1],b=n[d+2];s=Math.min(s,p),a=Math.min(a,m),c=Math.min(c,b),u=Math.max(u,p),f=Math.max(f,m),h=Math.max(h,b)}if(s>u)continue;let l=r*T1;i[l]=s-Hs,i[l+1]=a-Hs,i[l+2]=c-Hs,i[l+3]=u+Hs,i[l+4]=f+Hs,i[l+5]=h+Hs}return i}var RM=[...uu,"tileWidth","tileGrout","tileHue","tileTint","tileWear","tileGlaze","tileStripe","tubePower","tubeHue","tubeTint","tubeFault","tubeKelvin","tubeGreen","tubeSides","tubeVariance","tubeWear","hallMist","exitGlow","tubeThrow","tubeBounce","tubeSpec","tubeSoft","tubeBridge","hallBypass"],Cr=Object.fromEntries(RM.map(n=>[n,n==="hallBypass"?!1:bp.defaults[n]])),Bu={Municipal:{tubePower:1.58,tubeKelvin:4180,tubeGreen:.17,tubeVariance:730,tubeSides:400,tubeWear:.26,tubeFault:.08,tubeHue:152,tubeTint:.12,tubeBridge:.8},"Last shift":{tubePower:1.14,tubeKelvin:3280,tubeGreen:-.1,tubeVariance:1280,tubeSides:-730,tubeWear:.85,tubeFault:.34,tubeHue:17,tubeTint:.36,tubeBridge:.26},"Two banks":{tubePower:1.84,tubeKelvin:5310,tubeGreen:0,tubeVariance:140,tubeSides:4980,tubeWear:.06,tubeFault:0,tubeHue:230,tubeTint:.08,tubeBridge:.59}},E1=Fs["Pool rooms"].hallBays;var PR={"Intake hall":{...Cr,hallBays:E1},"Pool rooms":{...Cr,...Fs["Pool rooms"]},"Endless stairs":{...Cr,...Fs["Endless stairs"]},"Open baths":{...Cr,...Fs["Open baths"]},"Night attendant":{...Cr,...Bu.Municipal,hallBays:9,hallAisles:2,hallLength:5.75,hallWidth:3.25,hallHeight:6.73,hallArch:1.34,hallBeam:.92,hallRails:4,hallSigns:5,hallPassages:3,tileWidth:.28,tileHue:161,tileWear:.66,tileStripe:.96,tubeFault:.28,tubeSpec:1.46,hallMist:.41,exitGlow:3.47},"Flooded lobby":{...Cr,...Bu["Two banks"],hallBays:5,hallWidth:3.14,hallLength:6.95,hallAisles:3,hallBeam:1.27,hallDeck:-.46,hallArch:0,hallStairs:4,hallStep:2.23,hallRails:0,hallSigns:4,hallPassages:5,tileWidth:.4,tileGlaze:.95,tileTint:.49,tileHue:215,tileGrout:.012,tubePower:2.45,tubeSpec:1.81,hallMist:.14},"Service tunnel":{...Cr,...Bu["Last shift"],hallBays:12,hallWidth:3.78,hallLength:3.24,hallHeight:7.91,hallArch:0,hallAisles:0,hallRails:2,hallPassages:4,hallSigns:7,hallDeck:.44,tileHue:24,tileTint:.35,tileWear:.77,tubeHue:7,tubeTint:.88,tubeBounce:.67,tubePower:2.16,hallMist:.56,exitGlow:2.1},"Winter atrium":{...Cr,hallBays:7,hallWidth:5.15,hallLength:6.78,hallCeiling:.83,hallSlats:6,hallHeight:10.4,hallRails:6,hallArch:1.45,hallBeam:1.07,hallPassages:2,hallSigns:0,hallStairs:3,hallStep:4.17,tileWidth:.18,tileHue:212,tileTint:.42,tubeKelvin:9420,tubeHue:218,tubeTint:.58,tubeSoft:.75,hallMist:.34},"Remove building":{...Cr,...Fs["Remove building"],hallBypass:!0}};var LM=["Forest river","Tiled canal","Industrial canal","Underground river","Aqueduct","Liminal corridor"],kM=["Rock ledge","Concrete spillway","Steel floodgate","Round tunnel","Roman arch","Drain pipes","Infinity edge","Open air"];var kR=Qe({lock:"Falls & river",words:"waterway headworks source entrance match river canal",choices:{waterwaySource:["Match","Upstream style",["Match",...LM],"Match the surroundings or keep a channel style. Direct feed stores your choice without starting a river."],waterwayEntry:["Match","Waterfall entrance",["Match",...kM],"Match the intake or choose a structure at the lip. Works with or without a river."]}}),C1={Gorge:["Forest river","Rock ledge"],Riveria:["Tiled canal","Infinity edge"],"Liminal Spaces":["Liminal corridor","Concrete spillway"],Lake:["Forest river","Open air"],"Industrial basin":["Industrial canal","Steel floodgate"],"Flooded ruins":["Aqueduct","Roman arch"],Cavern:["Underground river","Round tunnel"]};function IM(n){return Oa(n)?"Liminal Spaces":n.resortEnabled?n.resortRail>0&&!n.resortShades?"Industrial basin":"Riveria":n.region==="Lake cliff"?"Lake":n.region==="Ancient ruins"?"Flooded ruins":n.region==="Cavern"?"Cavern":"Gorge"}function Uu(n){let t=IM(n),e={source:n.riverEnabled?n.waterwaySource:"Hidden",entry:n.waterwayEntry,destination:t};return Dn(n)==="landscape"&&(t==="Liminal Spaces"||n.resortEnabled)&&(e.fit=t==="Liminal Spaces"&&n.hallCut===1?"room":"banks"),e}function Ou(n){let[t,e]=n.fit?C1.Gorge:C1[n.destination];return{source:n.source==="Match"?t:n.source,entry:n.entry==="Match"?e:n.entry,destination:n.destination}}function R1(n,t){return Mn((e,i,r,o,s)=>n(e,i,r,t,s))}var oc=1,DM=2,FM=3,NM=100,Rr=101,qs=102,zu=103,Vu=104,$0=106,Gu=114,sc=115;function ac(n){return n.riverEnabled&&Ou(Uu(n)).source==="Forest river"&&Dn(n)==="landscape"}function Hu(n,t){let{source:e,entry:i}=Ou(Uu(n)),r=Dn(n)!=="landscape",o=e!=="Hidden";if(!o&&n.waterwayEntry==="Match"||ac(n)&&i==="Rock ledge")return;let{block:s,face:a}=R1(t,5.1875),c=[-1,1];if(o&&!ac(n)){let{block:p,face:m}=R1(t,5.15625),b=e==="Liminal corridor",y=e==="Industrial canal",g=e==="Forest river",x=e==="Underground river",S=e==="Aqueduct",v=b?NM:y||S?Rr:x||g?oc:Gu;for(let M=0;M<60;M++){let _=-(M+.5)/60,w=1/60;p(0,-1.42,_,2.15,.48,w,v),(b||x)&&p(0,x?2.9+.18*Math.sin(M):2.6,_,3.4,.42,w,v);for(let A of c){let P=Math.sin(M*8.31+A*3.9),E=b||x?2.9:g?.42+P*.23:y?.72:.39;if(p(A*1.32,(E-1.65)/2,_,.66,E+1.65,w,v),b)p(A*.98,.49,_,.05,.14,w,$0),M%10<6&&p(A*.87,2.35,_,.07,.08,w,Vu);else if(x)p(A*1.06,1.4+P,_,.23+P*.18,1.92,w,oc);else if(g){if(p(A*2,-.11,_,1.6,.8+.3*P,w,oc),M%5===A+1){let T=A*(1.95+.35*P);p(T,.76,_,.1,1.24,.008,FM);for(let C=0;C<7;C++){let R=.74+(.37+P*.12)*C,L=(k,I)=>{let D=k*Math.PI/8+C+P,N=(.72-C*.073)*I*(k%2?1:.65);return[T+N*Math.cos(D),R+.86*(1-I)-N*.17,_+N*Math.sin(D)/15]};for(let k=0;k<16;k++)m(L(k,1),L(k,.04),L(k+1,.04),L(k+1,1),DM)}}}else p(A*1.32,E+.055,_,.74,.11,w,y?qs:S?Rr:sc),S&&!(M%6)&&(p(A*1.35,.79,_,.39,.71,.026,Rr),p(A*1.35,1.16,_,.47,.11,.034,sc)),y&&(p(A*1.23,1.48,_,.07,.064,w,$0),M%4||p(A*1.23,1.15,_,.07,.72,.006,qs))}if(r&&!S&&M%12===8)for(let A of c)p(A*1.28,-4.9,_,.49,9.8,.055,v);if(S){let A=Math.PI*((M%12+.5)/12),P=Math.sin(A)**.5*5;p(0,-4.25-P/2,_,3.15,8.5-P,w,Rr)}}p(0,-.4,-1,3.3,1.8,.012,v)}let u=i==="Infinity edge",f=i==="Rock ledge",h=i==="Steel floodgate",l=f?oc:h?zu:u?Gu:Rr;if(i==="Open air")return;function d(p,m,b,y,g,x){let S=p-y/2,v=p+y/2,M=m+g/2,_=m-g/2,w=P=>[[P,S,M],[P,v,M],[P,v,_],[P,S,_]],A=w(-b/2);a(...A,x);for(let P=-20;P<=21;P++){let E=w(P===21?b/2:P/20);for(let T=0;T<4;T++){let C=(T+1)%4;a(A[T],E[T],E[C],A[C],x)}A=E}a(A[3],A[2],A[1],A[0],x)}if(r&&(d(-3.91,-.71,3.4,7.26,1.33,l),n.resortEnabled))for(let p of c)for(let m=0;m<3;m++){let b=5.9-m*1.55,y=p*(2.26+m*1.12);s(y,b/2-6.6,-1.23,1.12,b+.4,2.18,Gu),s(y,b-6.33,-1.23,1.15,.14,2.24,sc)}if(d(-.23,-.23,2.86,.31,.56,l),u)d(-.089,-.04,3.1,.067,.25,sc),d(-.158,.066,3,.046,.06,Vu);else if(f)for(let p=0;p<15;p++){let m=.76+.54*Math.sin(p*23);s((p-7)/5,-.13-m/2,-.11,.23,m,.42,oc)}else if(h||i==="Concrete spillway"){for(let p of c)s(p*1.28,.12,-.48,.56,h?3.86:1.69,1.1,l),s(p*1.28,.12,.08,.18,h?3.76:1.63,.052,h?$0:qs);if(h){d(1.96,-.38,3.31,.28,1.04,qs),d(1.19,-.22,2.12,1.28,.23,zu);for(let p=-4;p<=4;p++)s(p/5,1.22,-.07,.045,1.23,.17,qs);d(.58,-.04,2.2,.13,.15,$0)}else for(let p=0;p<5;p++)d(-.46-p*.34,.02+p*.07,3,.16,.3,Rr)}else{let p=i==="Drain pipes",m=i==="Roman arch",b=p?3:1,y=p?.66:m?1.42:1.86,g=m?.9:.03;if(m)for(let x of c)s(x*1.15,0,-.34,.3,1.9,.8,Rr),s(x*1.15,g,-.34,.48,.19,.94,sc);for(let x=0;x<b;x++){let S=(x*2+1)/b-1,v=p?20:32,M=(_,w,A)=>{let P=_*Math.PI*(m?1:2)/v;return[S+w/b*Math.cos(P),g+w*y*Math.sin(P),A]};for(let _=0;_<v;_++){let w=m&&_%2?1.15:1.19,A=p?.21:.09,P=m?Rr:qs;a(M(_,1,A),M(_,w,A),M(_+1,w,A),M(_+1,1,A),P);for(let E of[1,w]){let T=E===1?_+1:_,C=_+_+1-T;a(M(T,E,A),M(T,E,-1.4),M(C,E,-1.4),M(C,E,A),m?Rr:zu)}m||a(M(_,1,-.25),M(_+1,1,-.25),M(_+1,1,-.31),M(_,1,-.31),Vu)}}}}var BM={region:"Open highlands",shelter:"Open bank",sideJets:0,slideRun:0,frontHeight:0,mangroves:0,mossCover:0,lichen:0,vineDrop:0,foliage:!1,palms:0,redwoods:0,poppies:0,fungi:0,tendrils:0,spores:0,rocks:"",deer:"",xmasTrees:"",fire:!1,altar:!1,cityBasin:0,citySluice:0,cityTowers:0,cityWorks:0,citySigns:0,cityPipes:0,outfallCount:0,barrelCount:0,oreForge:0,maskScale:0,palaceHeight:0,signalTower:0,tideWheel:0,jetty:0,skiff:0,rainTemple:0,twinShrines:0,roundLookout:0,stoneGateway:0,courtWalls:0,courtRing:0,causeway:0,chacMool:0,relicGate:0,relicBays:0,relicIbis:0,relicSteps:0,relicGauge:0,relicDial:0,machineHoist:0,machinePylons:0,machineHull:0,machineRibs:0,machineArms:0,machineBays:0,machineCrew:0,machineLab:0,machineCables:0,machineWeld:0,machineCranes:0},L1=new WeakSet;function Q0(n){if(Dn(n)==="landscape"||L1.has(n))return n;let t=Object.assign(w1(n),BM);return L1.add(t),t}var tl=2*Math.PI,Wu=([n,t,e],[i,r,o])=>[t*o-e*r,e*i-n*o,n*r-t*i],qu=([n,t,e])=>{let i=Math.hypot(n,t,e)||1;return[n/i,t/i,e/i]},Xu=([n,t,e])=>[n-.52,t,e+3.14];function ju(n){let t=(c,u,f,h,l,d,p)=>n(Xu(c),Xu(u),Xu(f),4,2+h,l,d,p),e=(c,u,f,h,l)=>{t(c,u,f,l),t(c,f,h,l)};function i(c,u,f){let h=Math.max(c.length,u.length);for(let l=0;l<h;++l){let d=(l+1)%h,p=c[l%c.length],m=c[d%c.length],b=u[d%u.length],y=u[l%u.length];!p||!m||!b||!y||(c.length>1&&t(p,m,b,f),u.length>1&&t(p,b,y,f))}}function r(c,u,f,h,l=0){let d=h[0];if(!d)return;let p=[[c,d[0],u]];for(let[m,[b,y,g,x]]of h.entries()){let S=(M,_)=>[c+M,b+(m>=h.length-2?M*l:0),u+_],v=[S(-y+f,g),S(y-f,g),S(y,g-f),S(y,-g+f),S(y-f,-g),S(-y+f,-g),S(-y,-g+f),S(-y,g-f)];i(p,v,x),m===h.length-1&&i(v,[[c,b,u]],.76),p=v}}let o=(c,u,f,h,l,d)=>Array.from({length:d},(p,m)=>[c+h*Math.sin(m*tl/d),u,f+l*Math.cos(m*tl/d)]);function s(c,u,f,h=12){let l=f.at(-1);if(!f[0]||!l)return;let d=[[c,f[0][0],u]];for(let[b,y,g]of f){let x=o(c,b,u,y,y,h);i(d,x,g),d=x}let[p,,m]=l;i(d,[[c,p,u]],m)}function a(c,u,f,h=8){let l=c.at(-1);if(!c[0]||!l||c.length<2)return;let d=[c[0]],p;for(let[m,[b,y,g]]of c.entries()){let x=c[Math.max(m-1,0)],S=c[Math.min(m+1,c.length-1)];if(!x||!S)continue;let v=qu([S[0]-x[0],S[1]-x[1],S[2]-x[2]]),M=Math.abs(v[2])<.9?[0,0,1]:[1,0,0],_=Wu(v,p??M);Math.hypot(..._)<.001&&(_=Wu(v,M)),_=qu(_);let w=qu(Wu(_,v));p=w;let A=typeof u=="number"?u:u[m];if(!A)throw Error("Missing radius in altar carving");let P=Array.from({length:h},(E,T)=>{let C=A*Math.cos(tl*T/h),R=A*Math.sin(tl*T/h);return[b+C*w[0]+R*_[0],y+C*w[1]+R*_[1],g+C*w[2]+R*_[2]]});i(d,P,f),d=P}i(d,[l],f)}return{tri:t,quad:e,tube:a,lathe:s,pier:r}}var ut=2*Math.PI,D1=[0,0,0],Lr=.82,Pi=10,be=11,oe=12,qo=13,nr=14,Ei=15,cc=16,lc=18,Yu=19,Zu=20;function el(n,[t,e,i],r,o){let s=Math.cos(r)*o,a=Math.sin(r)*o,c=([u,f,h])=>[t+s*u+a*h,e+o*f,i-a*u+s*h];return(u,f,h,l)=>n(c(u),c(f),c(h),l===Lr?4:5.125,l)}function so(n,t){return(e,i,r,o)=>n(e,i,r,t,o)}function en(n,t,e,i,r,o){n(t,e,i,o),n(t,i,r,o)}var ze=(n,t,e)=>[Math.sin(n)*t,Math.cos(n)*t,e];function se(n,[t,e,i],r,o,s=0){let a=Math.cos(s),c=Math.sin(s);function u(f,[h,l]){let d=f*ut/o,p=l*Math.cos(d);return[t+l*Math.sin(d),e+h*a-p*c,i+h*c+p*a]}for(let[f,h]of r.entries()){let l=r[f+1];if(!l)break;let d=u(0,h),p=u(0,l);for(let m=1;m<=o;m++){let b=u(m,l),y=u(m,h);h[1]&&n(d,y,b,h[2]),l[1]&&n(d,b,p,h[2]),d=y,p=b}}}function Ju(n,t,e,i,r=12){let o=Array.from({length:r/2+1},(s,a)=>[-e*Math.cos(ut*a/r),a===0||a===r/2?0:e*Math.sin(ut*a/r),i]);se(n,t,o,r)}function mt(n,[t,e,i],r,o,s,a,c=0,u=0){let f=Math.cos(c),h=Math.sin(c),l=Math.cos(u),d=Math.sin(u);function p(m,b){let y=m===0||m===3?-r:r,g=m<2?s:-s,x=f*y+h*b;return[t+l*x+d*g,e+f*b-h*y,i-d*x+l*g]}for(let m=0;m<4;m++){let b=(m+1)%4;en(n,p(m,-o),p(b,-o),p(b,o),p(m,o),a)}en(n,p(0,o),p(1,o),p(2,o),p(3,o),a),en(n,p(3,-o),p(2,-o),p(1,-o),p(0,-o),a)}function k1(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function I1([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function ke(n,t,e,i,r,o=6){let s=I1([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),a=I1(k1(s,Math.abs(s[2])>.95?[1,0,0]:[0,0,1])),c=k1(a,s);function u(f,h){let l=i*Math.cos(ut*h/o),d=i*Math.sin(ut*h/o);return[f[0]+l*a[0]+d*c[0],f[1]+l*a[1]+d*c[1],f[2]+l*a[2]+d*c[2]]}for(let f=0;f<o;f++)en(n,u(t,f),u(e,f),u(e,f+1),u(t,f+1),r)}var Fn=0,Ie=6+9/256,wt=6+10/256,ie=6+11/256,js=6+13/256,B1=6+14/256,UM=6+15/256,Qn=6+17/256,kr=6+18/256,OM=6+19/256,Xs=6+20/256,F1=6+21/256,U1=6+22/256,N1=6+23/256,Ir=6+25/256,Sn=[-1,1];function Ku({face:n},t,e,i,r,o,s,a){let c=(f,h,l)=>[Math.sin(f)*h,t+Math.cos(f)*h,e+l],u=Math.PI/s;for(let f=0;f<s;f++){let h=f*2===s-1,l=f*u-ut/4,d=l+u,p=r*(h?.94:1),m=o*(h?1.052:1),b=i+(h?.138:.034*Math.sin(3*f)),y=.84+.11*Math.cos(f*3.62),g=[c(l,p,b),c(d,p,b),c(d,m,b),c(l,m,b)],x=[c(l,p,-i),c(d,p,-i),c(d,m,-i),c(l,m,-i)];n(...g,Ir,y),n(x[3],x[2],x[1],x[0],Ie,y);for(let[A,P]of[[0,1],[1,2],[2,3],[3,0]])n(x[A],x[P],g[P],g[A],Ie,y*.76);let S=l+u*.076,v=d-u*.076,M=p+.067,_=m-.067,w=b+.054;n(c(S,M,w),c(v,M,w),c(v,_,w),c(S,_,w),h?ie:a,y),n(c(S,M,b),c(v,M,b),c(v,M,w),c(S,M,w),wt),n(c(S,_,w),c(v,_,w),c(v,_,b),c(S,_,b),wt),n(c(S,M,b),c(S,M,w),c(S,_,w),c(S,_,b),wt),n(c(v,M,w),c(v,M,b),c(v,_,b),c(v,_,w),wt)}}function O1({face:n},t,e,i,r){for(let o=0;o<r;o++){let s=e-.172*(o+.5),a=.52+o%2*ut/4,c=(u,f)=>{let h=u*ut/8,l=(.081+f)*Math.sin(h);return[t+Math.cos(a)*l,s+(.129+f)*Math.cos(h),i+Math.sin(a)*l]};for(let u=0;u<8;u++)n(c(u,-.024),c(u+1,-.024),c(u+1,.024),c(u,.024),wt)}return e-.172*r}function z1(n,t,e,i,r,o,s){for(let a=0;a<18;a++){let c=a*2.39996,u=Math.sqrt((a+.5)/18),f=t+r*Math.sin(c)*u,h=i+o*Math.cos(c)*u,l=.085+.035*Math.sin(a*8.31),d=s&&a%3===0?B1:a%4===0?wt:Xs;mt(n,[f,e+.062*(1-u),h],l,l*.78,l,d,c,c*3.1)}}function Ys({block:n,plaque:t,face:e},i,r,o,s,a){n(i,o,s+.096,.062,r-.09,r+a+.07,Xs);let c=o+.079;e([i-s,r,c],[i+s,r,c],[i+s,r+a,c],[i-s,r+a,c],U1);for(let u of Sn){n(i+u*s,o+.087,.044,.079,r,r+a,wt);let f=r+(u>0?a:0);n(i,o+.088,s+.074,.123,f-.054,f+.061,wt),t(i,f,o+.207,.076,.071,.029,ie,ut/8)}for(let u=-1;u<=1;u++){let f=i+s*u*.48;for(let h of Sn){let l=f+h*.024,d=o+.138;e([f,r,d],[l,r,c],[l,r+a,c],[f,r+a,d],wt)}}for(let u of[.17,.76])n(i,o+.124,s,.033,r+u*a,r+u*a+.048,wt)}function zM({block:n,plaque:t},e,i,r){n(0,i-.52,r,.601,e-.273,e,Ie),n(0,i+.093,r,.081,e-.207,e-.057,wt);let o=Math.ceil(r);for(let s=-o;s<=o;s++){let a=(r-.091)*s/o;n(a,i,.035,.042,e,e+.818,wt),n(a,i,.059,.057,e-.247,e+.145,wt),t(a,e-.126,i+.159,.054,.05,.047,ie,ut/8)}for(let s of[.341,.804])n(0,i,r,.045,e+s-.041,e+s+.039,wt)}function VM(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:s}=n;for(let f of Sn){let h=7.632*f;for(let l of[2.122,5.363]){i(h,l,.621,.744,e,.73,Fn),i(h,l,.493,.522,.71,4.69,Fn),i(h,l,.698,.791,-.306,.608,Ie),i(h,l,.729,.834,.603,.794,Ir),i(h,l,.644,.781,.793,4.169,Ie,.87,.521,.569),i(h,l,.644,.668,4.162,4.322,wt),i(h,l,.633,.689,4.31,4.72,Ie,1,.717,.981);for(let d of Sn){i(h+d*.394,l+.623,.052,.073,.793,4.164,wt,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])o(h+d*.394,p,l+.699,.049,.055,.036,ie)}Ys(n,h,2.046,l+.71,.216,1.694)}i(h,3.51,.701,3.039,4.716,5.051,Ie),i(h,3.539,.771,3.073,4.834,4.944,wt),i(h,3.501,.632,2.719,5.049,9.27,Ie),i(h,3.57,.741,2.981,8.176,8.467,Ir),i(h,3.534,.768,3.083,8.179,8.292,wt),Ys(n,h,5.801,6.23,.332,1.991);for(let l=0;l<=3;l++)i(h+(l-1.5)*.442,6.512,.031,.035,5.04,5.82,wt);i(h,6.514,.724,.046,5.766,5.841,wt),i(f*7.828,2.667,.418,3.736,e,9.33,Fn),i(f*7.828,2.667,.447,3.767,-.148,9.38,Ie,.67)}let a=-6.327,c=6.014;i(-6.984,c,1.07,.14,6.98,7.262,js),i(-7.273,c,.102,.115,5.992,7.004,wt,1,.102,.115,.863);for(let f of[a-.366,a+.254])i(f,c,.052,.182,6.912,7.308,wt),o(f,7.136,c+.176,.043,.061,.047,ie);se(r,[a,6.907,c],[[-.167,0,wt],[-.167,.227,ie],[.165,.226,wt],[.165,.198,ie],[.182,.179,wt],[.182,0,wt]],12,ut/4);let u=3.961;t?ke(r,[a,6.908,c],[a,u,c],.057,wt):O1(n,a,6.866,c,17);for(let f of Sn)ke(r,[a,u+.051,c],[a+f*.382,u-.736,c],.031,wt);s(a,c,[[u-1.091,0,wt],[u-1.091,.239,wt],[u-.942,.338,ie],[u-.856,.359,wt],[u-.741,.415,ie],[u-.68,.419,wt],[u-.687,0,wt]],t?10:18),z1(r,a,u-.635,c,.282,.297,!0)}function GM({face:n,plaque:t},e,i){let{die:r,z:o}=Hi;function s(f,h,l,d){return[[r-h+d,f,o+l],[r+h-d,f,o+l],[r+h,f,o+l-d],[r+h,f,o-l+d],[r+h-d,f,o-l],[r-h+d,f,o-l],[r-h,f,o-l+d],[r-h,f,o+l-d]]}let a=s(i,.191,.204,.036),c=s(e+.302,.237,.193,.061),u=a;for(let f of[s(i+.048,.203,.211,.036),s(i+.136,.286,.249,.061),s(e+.229,.286,.249,.061),c]){for(let[h,l]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])n(u[h],u[l],f[l],f[h],kr,h%2?1.34:.86);u=f}for(let[f,h,l]of[[1,2,3],[3,4,5],[5,6,7]])n(a[l],a[h],a[f],a[0],kr),n(c[0],c[f],c[h],c[l],kr);for(let f of Sn){let h=o+f*.247;for(let l of[e+.19,e-.241])t(r,l,h,.224,.024,f*.029,kr,0,.11);t(r,e,h,.142,.141,f*.036,kr,ut/8),t(r,e,h+f*.034,.087,.088,f*.024,kr,ut/8);for(let l of Sn)t(r+l*.187,e,h,.027,.029,f*.022,kr,ut/8)}}function V1(n,t){let{bed:e,block:i,draw:r,plaque:o}=n;VM(n,t);let s=4.72;Ku(n,s,-1.04,.45,2.751,3.633,17,wt),Ku(n,s,0,.594,2.69,3.617,19,Ir);for(let a of Sn){let c=a*3.396;i(c,-.452,.673,1.013,e,s-.047,Fn),i(c,-.452,.78,1.158,-.255,.678,Ie),i(c,-.452,.711,1.041,.678,s,Ie),i(c,-.456,.787,1.129,.678,.912,Ir),i(c,-.416,.794,1.104,4.321,s,Ir),i(c,-.414,.803,1.113,4.322,4.391,ie);for(let l of Sn)i(c+l*.526,.621,.067,.046,.912,4.327,wt);Ys(n,c,1.939,.613,.251,1.401),i(c+a*.078,-.591,.832,.809,s,9.76,Ie),i(a*5.978,-.902,1.929,1.631,e,10.89,Fn),i(a*5.978,-.902,1.982,1.659,-.291,10.92,Ie,.76);for(let l=0;l<3;l++){let d=a*(4.478+1.211*l);for(let p of[1.18,4.651,8.21])Ys(n,d,p,.78,.303,1.862);i(d+.57*a,.668,.16,.31,.179,10.83,Ir)}for(let l of[.694,3.61,7.177])i(a*5.994,.739,2.021,.372,l,l+.372,Ie),i(a*5.994,1.081,2.057,.071,l+.21,l+.285,ie);let u=a*2.476;i(u,.903,.149,.73,7.787,8.211,wt),i(u,1.477,.176,.179,7.721,8.349,js),o(u,7.963,1.656,.112,.111,.043,ie,ut/8);let f=O1(n,u,7.854,1.463,t?10:17),h=4.201;t&&ke(r,[u,f,1.463],[u,4.942,1.463],.042,wt),i(u,1.463,.136,.128,h,t?4.98:f,wt);for(let l of[h+.109,h+.529])i(u,1.463,.151,.146,l,l+.074,ie)}for(let a=-8;a<=8;a++){let c=a*.262,u=7.148-.203*c*c;i(c,-.71,.048,.062,u,8.605,wt),i(c,-.71,.012,.019,u-.16,u,ie,1,.048,.062)}i(0,-.649,2.801,.091,7.644,7.842,wt),i(0,-1.389,2.816,.093,6.524,8.409,js),i(0,-1.286,2.817,.071,6.532,6.748,wt);for(let a=-4;a<=4;a++){let c=a*.468;i(c,-1.248,.039,.051,6.715,8.241,wt),o(c,6.638,-1.22,.044,.043,.027,ie,ut/8)}o(0,6.827,-1.194,.191,.191,.056,wt,ut/8),o(0,6.827,-1.143,.127,.127,.033,ie,ut/8),i(0,-.863,3.92,.762,8.209,11.673,Ie),zM(n,8.523,.993,7.89)}function G1(n,t){let{bed:e,block:i,draw:r,plaque:o,turn:s}=n;i(0,.491,1.956,2.16,e,.629,Fn),i(0,-.082,1.57,1.36,.618,1.43,Fn),i(0,-.666,1.551,.779,1.415,3.784,Fn),i(0,0,.91,.708,3.813,9.825,Fn),i(0,.491,2.032,2.202,-.216,.461,Ie,.83),i(0,.491,2.065,2.229,.46,.569,wt);for(let a=-4;a<=4;a++)i(a*.447,.491,.222,2.186,.569,.649,Ir,.78+Math.sin(a*3.2)*.15),o(a*.447,.512,2.697,.06,.055,.04,ie);i(0,-.072,1.62,1.419,.648,1.332,Ie),i(0,-.052,1.73,1.519,1.332,1.512,wt),i(0,-.648,1.607,.861,1.509,3.829,Xs);for(let a of Sn){i(a*1.285,.581,.311,.69,1.492,2.419,Ie),i(a*1.389,.511,.199,.511,2.419,3.853,Ie),i(a*1.662,.19,.254,1.04,.643,3.723,Ie,.83,.132,.971,-.177*a,-.138),i(a*1.372,1.327,.272,.094,1.579,2.361,wt),o(a*1.365,2.011,1.417,.139,.144,.075,ie,ut/8),ke(r,[a*1.782,.981,.728],[a*.815,1.873,.742],.121,wt,8),i(a*1.748,1.024,.138,.196,.636,3.87,wt);for(let c of[.853,1.463,2.468,3.489])i(a*1.748,1.024,.178,.217,c,c+.137,ie),o(a*1.748,c+.061,1.237,.061,.062,.041,wt,ut/8);Ys(n,a*1.273,.854,1.354,.197,.354)}Ku(n,2.419,1.109,.334,.976,1.522,13,Ir);for(let a=0;a<16;a++){let c=(u,f)=>{let h=(u-8)*.128;return[h,1.49+f*(.969+Math.sqrt(1.073-h*h)),.292+.53*h*h]};n.face(c(a,0),c(a+1,0),c(a+1,1),c(a,1),UM,1,.01)}i(0,.819,1.024,.549,1.507,1.611,B1);for(let a=0;a<4;a++)z1(r,(a-1.5)*.456,1.633,1.086,.253,.281,!0);for(let a=-4;a<=4;a++){let c=a*.216;i(c,1.387,.023,.032,1.49,1.863,wt),i(c,1.387,.029,.036,1.862,1.989,ie,1,.003,.006)}i(0,1.415,1.114,.038,1.711,1.776,wt),i(0,0,1.873,1.541,3.79,4.109,wt),i(0,0,1.774,1.454,4.109,5.951,Ie,.89,.977,.765),i(0,0,.977,.765,5.95,9.847,Ie);for(let a of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let c=Math.min(1,Math.max(0,(5.951-a)/1.842)),u=1.021+.881*c,f=.811+.75*c;i(0,0,u,f,a,a+.114,wt);for(let h=-2;h<=2;h++)o(u*h*.418,a+.056,f-.002,.053,.049,.026,ie)}for(let a of Sn)i(a*1.58,1.491,.086,.123,4.106,5.951,wt,1,.086,.114,-a*.712,-.681),i(a*1.099,1.484,.048,.084,4.106,5.951,ie,1,.048,.093,-a*.484,-.682),Ys(n,a*.347,6.88,.786,.232,1.361);se(r,[0,4.137,1.619],[[-.29,0,wt],[-.29,.428,wt],[-.046,.448,ie],[.032,.388,wt],[.032,.284,ie],[.025,0,Xs]],t?10:20,ut/4),o(0,4.137,1.641,.161,.161,.049,ie,ut/8),o(0,4.137,1.682,.091,.091,.029,U1,ut/8),i(0,1.605,.218,.328,1.295,1.432,wt);for(let a of Sn)i(a*.158,1.672,.068,.274,1.359,1.553,ie),i(a*.527,2.121,.104,.124,.64,1.133,wt),ke(r,[a*.39,1.018,2.122],[a*.62,1.018,2.122],.068,wt),o(a*.527,1.024,2.235,.059,.06,.046,ie,ut/8);i(0,2.121,.243,.216,.81,1.106,Fn),s(0,2.121,[[.648,.314,wt],[.772,.361,wt],[.866,.422,ie],[.921,.421,wt],[1.118,.493,ie],[1.177,.495,wt],[1.177,.413,Xs],[1.134,.403,N1],[1.134,0,N1]],t?12:24);for(let a=0;a<4;a++){let c=-1.692+a*.312;i(c,2.114,.139,.313,.643,.813,wt,.78,.106,.302),a<3&&i(c+.146,2.113,.139,.313,.812,.985,wt,.819,.106,.302)}for(let a=0;a<6;a++){let c=.533-a*.156,u=2.861+a*.299;i(-.631,u,1.005,.143,e,c-.017,Fn),i(-.631,u,1.053,.151,c-.196,c,Ie),i(-.631,u+.149,1.054,.023,c-.061,c+.003,wt)}for(let a of[-1.709,.447]){for(let c of[0,2,5]){let u=2.863+c*.291,f=.535-c*.156;i(a,u,.032,.035,f-.143,f+.641,wt),i(a,u,.049,.051,f+.492,f+.55,ie)}ke(r,[a,1.193,2.836],[a,.361,4.383],.042,wt)}}function HM({block:n,plaque:t,bed:e},i){let r=i+2.417;n(2.844,0,.504,.694,e,r+.391,Fn),n(2.844,0,.543,.728,-.178,r+.427,Ie),n(2.844,0,.637,.779,.337,.447,wt);for(let o of[1.238,r-.932,r+.179]){n(2.844,0,.59,.776,o,o+.147,wt);for(let s of Sn)t(2.844+.406*s,o+.072,.767,.058,.054,.027,ie,ut/8)}n(1.057,0,1.267,.486,r-.11,r,wt),n(1.053,0,1.27,.503,r-.17,r-.104,js);for(let o of Sn){n(1.052,o*.431,1.271,.061,r,r+.231,js),n(1.052,o*.431,1.271,.073,r+.211,r+.263,ie);for(let s of[-.134,.509,1.142,1.766,2.191])n(s,o*.435,.039,.086,r-.173,r+.271,wt),t(s,r+.112,o*.519,.028,.028,o*.021,ie);n(2.361,o*.411,.112,.062,r-1.269,r-.133,wt,1,.113,.062,-1.111)}n(2.294,0,.102,.368,r-.014,r+.356,Xs)}function WM({bed:n,block:t,draw:e,plaque:i},r){for(let o of Sn){let s=o*.866;t(0,s,.347,.169,n,.435,Fn),t(0,s,.196,.129,.417,r-.169,Fn),t(0,s,.38,.193,-.133,.381,Ie),t(0,s,.392,.196,.377,.458,wt),t(0,s,.351,.189,.458,r-.16,Ie,.91,.214,.15),t(0,s,.334,.187,r-.29,r-.143,wt);for(let a of Sn)i(a*.253,r-.217,s+.182,.048,.041,.028,ie);se(e,[0,r,s],[[-.16,.15,wt],[-.16,.236,ie],[-.136,.262,wt],[.136,.262,ie],[.16,.236,wt],[.16,.15,wt]],16,ut/4)}}function H1(n,t){let{bed:e,block:i,draw:r,plaque:o}=n,{x:s,y:a,z:c,die:u,radius:f,roller:h,half:l,depth:d,cams:p}=Hi,m=1.79-t,b=m+a,y=b-d,g=y-.389;HM(n,m),WM(n,m),se(r,[0,m,0],[[1.041,.15,Qn],[1.309,.15,Qn],[1.352,.212,Qn],[1.709,.212,Qn],[1.756,.169,Qn],[1.788,.173,Qn],[1.806,.123,Qn],[1.806,0,Qn]],16,ut/4);for(let S=0;S<p;S++){let v=S*ut/p,M=_=>[_*Math.sin(v),m-_*Math.cos(v),c];mt(r,M(.302),.057,.164,.152,Qn,-v),se(r,M(f),[[-.194,0,Qn],[-.194,h,Qn],[.183,h,Qn],[.201,h*.8,Qn],[.201,0,Qn]],12,ut/4)}i(-1.236,c,1.625,.504,e,g-.018,Fn),i(u,c,.229,.131,g-.031,y-.013,Fn),i(-1.236,c,1.657,.521,-.317,g-.073,Ie),i(-1.236,c,1.674,.538,g-.073,g,wt);for(let S=0;S<9;S++){let v=-2.778+S*.387;i(v,c+.512,.038,.043,g-.261,g+.017,wt),o(v,g-.071,c+.548,.029,.029,.024,ie)}for(let S of Sn){let v=c+S*.24;i(s,v,.18,.068,g,b+.054,js),i(s,v,.208,.083,b-.168,b+.111,wt),i(s,v,.226,.094,g,g+.132,ie);for(let M of Sn)i(s+.429*M,v,.07,.067,g,b-.116,wt,1,.061,.068,-.315*M)}se(r,[s,b,c],[[-.35,0,ie],[-.35,.099,ie],[.36,.098,ie],[.361,.147,wt],[.411,.143,ie],[.431,.111,ie],[.431,0,ie]],16,ut/4);let x=s+m1;mt(r,[(x+u)/2,b,c],(x-u)/2,l,.119,OM);for(let S of[s-.28,s+.278,u+.43,u+.546])mt(r,[S,b,c],.039,.129,.128,kr),o(S,b,c+.124,.03,.031,.021,kr,ut/8);GM(n,b,y),i(u,c,.425,.389,g,y-.286,wt,1,.32,.24),i(u,c,.32,.24,y-.286,y-.187,wt,1,.268,.221),i(u,c,.27,.222,y-.187,y-.144,wt,1,.423,.301),i(u,c,.423,.301,y-.144,y-.074,wt),i(u,c,.467,.161,y-.074,y-.016,F1),i(u,c,.467,.161,y-.016,y,F1,1,.443,.143)}var je=[-1,1],Xo=0,De=6+4/256,Mt=6+5/256,W1=6+6/256,$u=6+7/256,ee=6+8/256,Kt=6+12/256,Yt=6+16/256,ir=6+20/256,te=6+24/256;function qi(n,t,e,i,r,o=0){let s=Math.cos(o),a=Math.sin(o),c=([x,S,v])=>[e+r*(s*x+a*v),r*S,i+r*(s*v-a*x)],u=(-t.depth-.12)/r,f=(x,S,v,M)=>n(c(x),c(S),c(v),M,1);function h(x,S,v,M,_,w=1,A=w){let P=c(x),E=c(S),T=c(v),C=c(M);n(P,E,T,_,w===A?w:[w,w,A]),n(P,T,C,_,w===A?w:[w,A,A])}function l(x,S,v,M,_,w,A=De,P=1,E=v,T=M,C=0,R=0,L=P){let k=[x-v,_,S+M],I=[x+v,_,S+M],D=[x+v,_,S-M],N=[x-v,_,S-M],B=[x+C-E,w,S+R+T],F=[x+C+E,w,S+R+T],O=[x+C+E,w,S+R-T],V=[x+C-E,w,S+R-T];h(k,I,F,B,A,P),h(I,D,O,F,A,P),h(D,N,V,O,A,P),h(N,k,B,V,A,P),h(B,F,O,V,A,L),_!==u&&h(N,D,I,k,A,P*.67)}function d(x,S,v,M,_=1){se((w,A,P,E)=>n(c(w),c(A),c(P),E,_),[x,0,S],v,M)}function p(x,S,v,M,_,w,A,P=0,E=.25){let T=Math.cos(P),C=Math.sin(P);function R(k,I,D){let N=(k===0||k===3?-M:M)*I*Math.sign(w),B=(k<2?-_:_)*I;return[x+T*N-C*B,S+C*N+T*B,v+D]}let L=k=>R(k,1-E,w);for(let k=0;k<4;k++){let I=(k+1)%4;h(R(k,1,0),R(I,1,0),L(I),L(k),A)}h(L(0),L(1),L(2),L(3),A)}function m(x,S,v,M,_,w,A){let P=Math.ceil((w-_)/.21),E=(v-M)/P,T=(w-_)/P;l(x,(v+M)/2,S+.21,(v-M)/2,u,_-.22,Xo);for(let C=0;C<P;C++){let R=v-C*E,L=_+C*T;l(x,R-.5*E,S,E*.51,_-.25,L+T,te,.56+.08*Math.sin(C*3.79),S,E*.51,0,0,1.19),l(x,R,S,.037,L+T-.036,L+T+.004,te,1.15)}for(let C of je){let R=x+C*(S+.12);l(R,v-.17,.18,.31,_-.29,w+.18,De,.94,.18,.31,0,M-v),l(R,v+.03,.16,.12,_+.06,w+.24,A,.94,.16,.12,0,M-v),l(R,v+.127,.057,.047,_+.117,w+.28,Mt,.92,.057,.047,0,M-v),l(R,M,.229,.251,w-.12,w+.29,Mt),l(R,M,.264,.273,w+.29,w+.367,A),l(R,v,.36,.432,_-.39,_+.53,De,.94,.29,.37),l(R,v,.31,.39,_+.34,_+.46,A),l(R,v,.33,.407,_+.481,_+.573,te),p(R,_+.104,v+.395,.196,.196,.091,A,ut/8),p(R,_+.104,v+.483,.102,.102,.051,Mt,ut/8)}}function b(x,S,v,M,_,w,A,P){l(0,0,S+.06,v+.06,u,w-.18,Xo),l(0,0,S+.18,v+.18,w-.26,w,te,.77);let E=(S-M)/x,T=(v-_)/x,C=(A-w)/x;for(let R=0;R<x;R++){let L=w+R*C,k=S-R*E,I=v-R*T,D=k-E*.46,N=I-T*.46;l(0,0,k,I,L,L+C*.78,De,.85,D,N),l(0,0,D+.06,N+.06,L+C*.78,L+C*.91,R%2?P:te),l(0,0,D+.086,N+.086,L+C*.91,L+C*.963,Mt,.72,D+.144,N+.144),l(0,0,D+.144,N+.144,L+C*.963,L+C,te,1.04);for(let B of je){let F=Math.min(.287,C*.287);l(B*(k-F),I-F+.043,F,F,L,L+C*.778,Mt,.84,F,F,B*(D-k),N-I)}}}function y(x,S){let v=t.terraceRelief*1.91;if(!v)return;let M=v/3,_=S/4.5;for(let w of je)for(let A=0;A<3;A++){let P=x+A*M,E=4-A,T=w*(.428-.105*A),C=_*(E+.489);l(0,T,C,.168,P,P+.193*M,A===1?ee:Mt);for(let R=-E;R<=E;R++){let L=_*(R===0?.512:.244);l(R*_,T,L,.132,P+.193*M,P+M,Mt,.921,L*.94,.127,0,-w*.106)}w===1&&(p(0,P+M*.597,T+.121,_*.473,M*.401,.079,A===1?Kt:ee),p(0,P+M*.597,T+.196,_*.217,M*.227,.049,te))}l(0,0,_*2.46,.362,x+v,x+v+.23*M,Mt),l(0,0,_*1.48,.317,x+v+.23*M,x+v+.43*M,ee)}function g(x,S,v,M,_,w,A,P=!1){let E=v/w;for(let T=-w+1;T<w;T+=2){let C=x+T*E,R=P&&T===0?.25/256:0;l(C,S-.035,.939*E,.107,M,M+_,A,.74);for(let L of je){let k=M+_*(L>0?.651:.055);p(C+L*.412*E,k+_*.14,S+.062,.521*E,_*.146,.071,Mt+R,0,.119),p(C+L*.672*E,M+_*.496,S+.063,.214*E,_*.17,.069,Mt+R,0,.119)}p(C,M+_*.493,S+.071,Math.min(.295*E,.186*_),.178*_,.062,Kt+R,ut/8)}}return{bed:u,draw:f,block:l,face:h,turn:d,stairs:m,platform:b,comb:y,frieze:g,plaque:p,world:c}}function qM({block:n,stairs:t,platform:e,comb:i,frieze:r,plaque:o},s){e(s,5.18,4.28,2.62,1.65,.81,7.09,ee),t(0,1.12,5.32,1.76,.6,7.1,ee),n(0,-1.05,2.32,.43,7.09,9.19,De,.35);for(let a of je){n(a*2.04,.16,.3,1.22,7.09,9.19,De),n(a*.64,1.1,.18,.28,7.09,9.19,te),n(a*1.77,1.1,.24,.29,7.09,9.19,te),n(a*2.04,1.36,.29,.1,7.18,9.1,ee);for(let c of[a*.64,a*1.77]){n(c,1.104,.257,.332,7.09,7.35,Mt),n(c,1.104,.26,.333,8.916,9.102,Yt),n(c,1.104,.289,.374,9.102,9.19,Mt),o(c,8.135,1.39,.156,.695,.072,ee,0,.121);for(let u of[7.802,8.147,8.492])o(c,u,1.459,.093,.102,.018,Mt,ut/8)}n(a*.853,-.562,.283,.223,7.09,8.704,ee,.61)}n(0,-.503,.59,.141,8.532,8.791,Mt,.61),n(0,0,2.422,1.516,9.154,9.27,Kt),n(0,0,2.52,1.6,9.19,9.4,te),n(0,0,2.47,1.54,9.4,10.12,ee,.9,2.1,1.24),r(0,1.5,2.29,9.45,.39,9,te),n(0,0,2.23,1.34,10.12,10.24,te),i(10.24,2.14)}function XM({block:n,stairs:t,platform:e,frieze:i,plaque:r,draw:o},s){e(s,9.7,4.92,5.35,2.18,4.76,10.62,ee);for(let a of je){let c=a*2.68,u=a>0?ee:Kt;t(c,1.67,6.07,2.35,6.43,10.62,u),n(c,0,2.18,1.84,10.62,10.98,te),n(c,0,2.07,1.73,10.98,11.08,u),n(c,-.68,1.9,.75,11.08,12.96,ir,.65);for(let f of je){n(c+f*1.38,.08,.58,1.56,11.08,12.96,te),n(c+f*1.38,1.65,.47,.055,11.13,12.96,u);let h=c+f*1.38;n(h,1.719,.349,.038,11.416,12.619,Mt,.87),r(h,12.016,1.756,.293,.491,.065,u),se(o,[h,12.016,1.797],[[0,.249,Mt],[.084,.238,Yt],[.114,.196,Mt],[.114,.127,Kt],[.093,.078,u],[.093,0,u]],10,ut/4);for(let d of[11.123,12.816])n(h,1.68,.549,.134,d,d+.096,Yt);let l=c+f*1.824;n(l,5.899,.393,.419,6.425,7.183,De,.86,.266,.286),n(l,5.899,.297,.312,7.183,7.312,u),r(l,6.814,6.21,.213,.232,.13,u,ut/8)}n(c,0,2.16,1.83,12.96,13.16,Yt),n(c,0,2.24,1.89,13.16,14.02,u,1.2,1.92,1.6),i(c,1.82,2.07,13.22,.44,7,te),n(c,0,2.04,1.7,14.02,14.17,te),n(c,0,1.922,1.509,14.17,14.458,u,1.11,1.726,1.323);for(let f=-2;f<=2;f++){let h=c+f*.719,l=14.859+(f===0?.317:Math.abs(f)===2?.167:0);n(h,.553,.183,.393,14.458,l,u,1.13,.244,.411),n(h,.553,.253,.438,l,l+.115,te),r(h,(14.458+l)*.5,.948,.134,.173,.083,Yt,ut/8)}}}function jM({bed:n,block:t,comb:e,frieze:i,turn:r,draw:o,plaque:s}){for(let a of je){let c=a*4.28;t(c,0,1.26,1.27,n,1.12,Xo),t(c,0,1.43,1.42,.84,1.31,te),t(c,0,1.21,1.14,1.31,5.49,De),t(c,1.112,1.19,.113,1.348,1.562,Kt),t(c,1.124,1.213,.144,1.562,1.712,Mt),t(c,1.138,.758,.086,1.715,5.431,ee,.78);for(let f of je){let h=c+f*.972;r(h,1.133,[[1.711,.224,Mt],[1.927,.231,Yt],[2.032,.171,Mt],[4.989,.171,Kt],[5.056,.193,Mt],[5.208,.231,Mt]],8),t(h,1.167,.234,.229,5.183,5.486,Mt)}for(let f=0;f<3;f++){let h=2.362+f*1.183;s(c,h,1.224,.537,.537,.087,Mt,ut/8,.078),s(c,h,1.302,.389,.389,.082,Kt,ut/8,.094),se(o,[c,h,1.384],[[-.031,.34,Mt],[.051,.321,Yt],[.076,.289,Mt],[.076,.189,ee],[.114,.151,Kt],[.118,0,Kt]],12,ut/4)}t(c,0,1.34,1.29,5.49,5.78,te),t(c,0,1.31,1.25,5.78,5.91,Kt);for(let f=0;f<7;f++){let h=5.91+f*.354,l=2.79-.298*f,d=5.49-.045*f;t(a*(l+d)*.5,0,(d-l)*.5,1.13,h,h+.354,De,.83+.04*f),t(a*(l+.21),0,.21,1.27,h,h+.354,te),t(a*(l+.491),1.19,.077,.099,h,h+.354,Kt),t(a*(l+.179),1.25,.117,.052,h+.057,h+.297,Yt,.89),t(a*(d-.201),1.152,.217,.077,h,h+.354,Mt)}let u=a*3.829;s(u,7.255,1.117,.931,.888,.086,ee,0,.074);for(let f of je){let h=u+f*.601;t(h,1.231,.182,.089,6.838,7.672,Mt);for(let l of je){let d=7.255+l*.592;t(u+f*.211,1.231,.207,.089,d-.168,d+.168,Mt),s(h,d,1.196,.132,.121,.074,Yt,ut/8)}}s(u,7.255,1.194,.273,.273,.129,Kt,ut/8),s(u,7.255,1.323,.152,.152,.078,Mt,ut/8)}t(0,0,5.27,1.29,8.388,8.62,te),t(0,0,5.16,1.17,8.62,9.13,ee),i(0,1.17,5.1,8.67,.4,17,te),t(0,0,5.31,1.32,9.13,9.31,te),e(9.31,3.76)}function YM({bed:n,block:t,plaque:e},i,r){let o=Math.ceil(i/.74),s=Math.min(.215,i*.1),a=(i-4*s)/o;for(let c=0;c<o+4;c++){let u=c<o?a:s,f=c<o?(c+.5)*a:o*a+(c-o+.5)*s,h=c<o?.68+(r-.68)*Math.max(0,1-c/Math.min(7,o)):.68-(c-o+1)*.18;t(0,f,.95,u*.5,n,h-.055,Xo),t(0,f,1.01,u*.5,h-.18,h-.035,De,.61);for(let l=-1;l<=1;l++){let d=Math.cos(c*31+l*7.79);t(l*.68,f,.335,u*.487,h-.04,h+.015*d,te,.94+.063*d)}if(!(c>=o))for(let l of je){if(t(l*.97,f,.12,u*.496,h-.09,h+.14,te),c%4)continue;let d=l*.952;t(d,f,.237,.246,h,h+.579,De,.93,.19,.207),t(d,f,.244,.254,h+.467,h+.54,Kt),t(d,f,.269,.274,h+.579,h+.663,te),t(d,f,.221,.232,h+.663,h+.758,Mt,1,.124,.138),e(d,h+.287,f+.212,.101,.104,.058,ee,ut/8)}}}function ZM({block:n,stairs:t,platform:e,turn:i,draw:r,face:o},s,a){e(s,4.51,3.89,2.68,2.6,.84,4.93,Kt),t(0,1.28,5.56,2.66,.64,4.93,Yt);let c=a?24:48;i(0,0,[[4.93,2.58,te],[5.19,2.46,ee],[5.29,2.45,Mt],[5.29,0,Mt]],c);let u=5.29,f=6.934;function h(d){let p=(d+.5+c)%c*48/c;return p<2||p>46?u:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:f}function l(d,p,m){let b=ut*d/c,y=m?2.45-(p-u)*.135:1.763;return[y*Math.sin(b),p,y*Math.cos(b)]}for(let d=0;d<c;d++){let p=h(d);p>u&&(o(l(d,u,!0),l(d+1,u,!0),l(d+1,p,!0),l(d,p,!0),De),o(l(d+1,u,!1),l(d,u,!1),l(d,p,!1),l(d+1,p,!1),De,.62)),p<f&&(p!==u&&o(l(d,p,!0),l(d+1,p,!0),l(d+1,p,!1),l(d,p,!1),Mt),h(d-1)===f&&o(l(d,p,!0),l(d,p,!1),l(d,f,!1),l(d,f,!0),Yt),h(d+1)===f&&o(l(d+1,p,!1),l(d+1,p,!0),l(d+1,f,!0),l(d+1,f,!1),Yt))}n(0,2.535,.804,.172,4.93,5.104,Mt),n(0,2.362,.721,.148,5.104,5.294,Mt),n(0,2.132,.957,.238,6.932,7.21,Yt),i(0,0,[[5.28,.767,De],[6.94,.767,De]],c,.51);for(let d=0;d<7;d++){let p=.343*d;mt(r,[1.197*Math.sin(p),u+.181*d,1.197*Math.cos(p)],.273,.102,.493,Mt,0,p)}i(0,0,[[f,0,Mt],[f,2.228,De],[7.2,2.19,te],[7.21,2.39,te],[7.4,2.39,Kt],[7.54,2.26,te],[7.59,0,te]],c);for(let d=0;d<12;d++){let p=(d+.5)*ut/12,m=Math.sin(p),b=Math.cos(p);if(i(1.78*m,1.78*b,[[7.52,.37,te],[7.78,.37,ee],[7.95,.33,De],[9.21,.29,Yt],[9.34,.36,te],[9.49,.38,te]],8),mt(r,[1.837*m,9.309,1.837*b],.404,.143,.331,Mt,0,p),mt(r,[1.842*m,7.765,1.842*b],.391,.189,.356,ee,0,p),d<=1||d>=10)continue;let y=2.333*m,g=2.333*b;n(y,g,.162,.162,5.297,7.217,ee,.92,.114,.114,-.14*m,-.14*b),mt(r,[y,5.448,g],.2,.105,.238,Yt,0,p)}i(0,0,[[7.56,.75,De],[9.44,.75,De]],c,.57),i(0,0,[[9.45,0,te],[9.45,2.29,te],[9.58,2.38,ee],[9.84,2.38,Yt],[9.96,2.29,Mt],[10.118,2.247,Mt],[10.118,1.791,De],[10.624,1.73,Kt],[10.708,1.814,Mt],[10.82,1.782,te],[10.82,0,te]],c);for(let d=0;d<24;d++){let p=d*ut/24,m=2.373*Math.sin(p),b=2.373*Math.cos(p);if(mt(r,[m,9.725,b],.181,.147,.064,Mt,ut/8,p),mt(r,[m*1.023,9.725,b*1.023],.107,.091,.039,Kt,ut/8,p),d%6===0)continue;let y=.152+.092*(1+Math.cos(p*3));mt(r,[1.536*Math.sin(p),10.812+y,1.536*Math.cos(p)],.209,y,.202,De,0,p)}}function JM({draw:n,block:t},e,i){let o=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,Mt,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,ee,.87);let s=[[-.171,.386,ir],[-.192,.424,Mt],[-.201,.47,Yt],[-.185,.497,Mt],[-.185,.848,Yt],[-.207,.874,Mt],[-.194,.914,Mt],[-.13,.958,ee],[.13,.958,Mt],[.194,.914,Mt],[.207,.874,Yt],[.185,.848,Mt],[.185,.497,Yt],[.201,.47,Mt],[.192,.424,ir],[.171,.386,Mt],[-.171,.386,Mt]],a=i?24:48,c=(f,h,l,d)=>{let p=([m,b,y])=>[y*e,3.24+b*e,o-m*e];n(p(f),p(h),p(l),d)};se(c,[0,0,0],s,a,ut/4);for(let f of je){let h=(l,d,p,m)=>{let b=([y,g,x])=>[y*f,g,x*f];c(b(l),b(d),b(p),m)};for(let l of je){let d=function(m,b,y){let g=ut*m/a,x=.673+.111*l*Math.sin(3*g)+b*(y?.034:.061),S=y?.235+.028*l*Math.cos(3*g):.181;return[x*Math.sin(g),x*Math.cos(g),S]};var u=d;let p=l>0?Kt:ee;for(let m=0;m<a;m++){let b=d(m,-1,!0),y=d(m,1,!0),g=d(m+1,1,!0),x=d(m+1,-1,!0);h(b,x,g,p),h(b,g,y,p);for(let S of je){let v=d(m,S,!1),M=d(m+1,S,!1);S>0?(h(v,y,g,Mt),h(v,g,M,Mt)):(h(v,M,x,Mt),h(v,x,b,Mt))}}}for(let l=0;l<6;l++){let d=(l+.5)*ut/6;se(h,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,ee],[.224,.068,Yt],[.242,.054,Mt],[.242,.031,Kt],[.239,0,Kt]],i?6:10,ut/4)}}}function KM(n){let t=(e,i,r,o)=>{let s=([a,c,u])=>[a,.947+.746*c+.666*u,.963-.666*c+.746*u];n(s(e),s(i),s(r),o)};for(let e=-5;e<=5;e++){let i=1.202*e;mt(t,[i,0,-.026],.583,.557,.054,Mt),mt(t,[i,0,.034],.247,.247,.031,ee,ut/8),mt(t,[i,0,.067],.157,.157,.028,Kt,ut/8),mt(t,[i,0,.102],.087,.087,.024,Yt,ut/8);for(let r of je)mt(t,[i+r*.271,-r*.428,.046],.259,.049,.047,te),mt(t,[i+r*.477,-r*.087,.044],.052,.299,.048,te),mt(t,[i+r*.407,r*.242,.047],.122,.058,.043,te)}}function $M(n,t,e,i){let{block:r,bed:o,draw:s,plaque:a,frieze:c}=n;r(0,-.28,6.77,1.78,o,.259,Xo),r(0,-.26,6.81,1.85,-.176,.332,De,.71),r(0,-.26,6.84,1.88,.332,.426,Mt),r(0,-.304,6.72,1.733,.426,1.47,De,.73,6.72,1.267,0,-.466),KM(s),r(0,-.71,6.797,1.284,1.47,1.56,ee),r(0,-.71,6.837,1.307,1.56,1.68,Mt),r(0,-.954,6.698,.913,1.68,4.962,De,.78),r(0,-.885,6.747,1.023,1.68,1.84,Mt,.69,6.7,.984),r(0,-.906,6.712,.935,1.84,1.91,Kt);for(let h of je){let l=h*6.354;r(l,-.7,.381,1.014,1.624,4.89,De);for(let p of[1.91,4.499])r(l,-.703,.416,1.046,p,p+.128,ee),r(l,-.703,.448,1.088,p+.128,p+.203,te);let d=h*.68;r(d,.012,.049,.053,1.91,4.664,ee);for(let p of[2.043,4.403])a(d,p,.054,.116,.116,.096,Kt,ut/8)}for(let h of[1.918,4.635])r(0,.006,.68,.056,h,h+.063,ee);r(0,-.946,6.77,1.04,4.73,4.828,Mt),r(0,-.946,6.823,1.097,4.828,4.91,Kt),r(0,-.955,6.788,1.022,4.91,5.26,ee,.71),c(0,.078,6.694,4.936,.291,19,Mt),r(0,-.955,6.826,1.09,5.26,5.331,Yt),r(0,-.955,6.89,1.134,5.331,5.45,te),JM(n,i,t);let u=-e*4.51,f=e>0?6.88:6.4;r(u,-.994,1.993,1.107,5.45,5.562,ee);for(let h=-2;h<=2;h++){let l=u+h*.837;if(!(e>0&&h===0))for(let d of[-1.58,-.36])r(l,d,.182,.229,5.562,5.73,te),r(l,d,.141,.18,5.73,f-.139,Mt,.77),r(l,d,.179,.221,f-.139,f,Yt)}if(e>0&&r(u,-1.697,1.817,.212,5.561,f,De,.55),r(u,-.972,2.022,1.102,f,f+.159,Mt),r(u,-.972,1.973,1.048,f+.159,f+.477,ee,.9,1.817,.94),r(u,-.972,1.864,.987,f+.477,f+.561,Mt),c(u,.08,1.903,f+.203,.223,9,Yt,e===1),e>0)for(let h=-3;h<=3;h++){let l=.112*(4-Math.abs(h));r(u+h*.49,-1.155,.189,.274,f+.561,f+.56+l,Mt)}}function QM(n,t,e,i){let{block:r,bed:o,draw:s}=n;r(0,0,1.77,.79,o,.08,Xo),r(0,0,1.53,.59,.08,.615,Xo),r(0,0,1.83,.85,-.22,.112,De,.68,1.79,.81),r(0,0,1.78,.81,.112,.17,te,.82,1.68,.71),r(0,0,1.67,.7,.17,.408,ee,.42);for(let a of je){for(let c=-5;c<=5;c++){let u=c*.297;r(u,a*.712,.133,.019,.182,.392,Mt,.86),mt(s,[u,.287,a*.741],.073,.073,.014,Kt,ut/8),mt(s,[u,.287,a*.756],.039,.039,.014,Yt,ut/8)}for(let c=-2;c<=2;c++)r(a*1.68,c*.268,.019,.118,.182,.392,Mt,.86),mt(s,[a*1.704,.287,c*.268],.06,.06,.014,Kt,ut/8,ut/4)}r(0,0,1.69,.71,.398,.442,Kt),r(0,0,1.7,.72,.442,.491,te,.86,1.75,.772),r(0,0,1.75,.772,.491,.543,Mt,.94),r(0,0,1.62,.643,.543,.62,Mt,.73,1.599,.622),j1(n,t,e,i)}var q1={carved:Mt,shell:W1,rain:$u,red:ee,jade:Kt,ochre:Yt,dark:ir};function X1(n,t){j1(qi(n,{depth:0,terraceRelief:0},0,0,1),n,!0,t)}function j1({turn:n,world:t,draw:e,plaque:i},r,o,s){let a=d=>Math.sign(d)*Math.abs(d)**.72;function c(d,p,m=1,b=o?10:20,y){let g=[];for(let[x,S]of p.entries()){let[v,M,_,w]=S,A=p[x-1]??S,P=p[x+1]??S,E=Math.atan2(P[1]-A[1],P[0]-A[0]),T=[];for(let C=0;C<b;C++){let R=C*ut/b,L=_*a(Math.cos(R)),k=v-L*Math.sin(E);T.push(t([k,M+.6+L*Math.cos(E),d+w*a(Math.sin(R))+(y?.(k)??0)]))}if(x){let C=A[4]??Mt,R=T.map((L,k)=>{let I=_?T:g,D=I[(k+b-1)%b],N=I[(k+1)%b],B=g[k];if(!D||!N||!B)throw new Error("Missing contour point");let F=N[0]-D[0],O=N[1]-D[1],V=N[2]-D[2],Y=L[0]-B[0],$=L[1]-B[1],J=L[2]-B[2],ct=O*J-V*$,yt=V*Y-F*J,xt=F*$-O*Y,Ct=Math.max(1e-9,Math.hypot(ct,yt,xt));return[ct/Ct,yt/Ct,xt/Ct]});for(let L=0;L<b;L++){let k=(L+1)%b,I=g[L],D=g[k],N=T[k],B=T[L];if(!I||!D||!N||!B)throw new Error("Incomplete carving");A[2]&&r(I,D,N,C,m,R[L],R[k],R[k]),_&&r(I,N,B,C,m,R[L],R[k],R[L])}}g=T}}function u(d,p,m,b,y,g,x=Mt,S=1){c(m,[[d,p-y,0,0,x],[d,p-y*.65,b*.81,g*.81,x],[d,p,b,g,x],[d,p+y*.65,b*.81,g*.81,x],[d,p+y,0,0]],S,o?8:12)}c(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,ee],[.132,.225,.26,.441,Yt],[.098,.23,.278,.464,Kt],[-.022,.235,.281,.462,Yt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,Kt],[-.848,.97,.212,.313,Yt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let f=(d,p,m,b)=>{let y=([g,x,S])=>[-.525-.661*x+.75*S,1.514+.75*x+.661*S,-g];e(y(d),y(p),y(m),b)};for(let d of je){mt(f,[d*.169,.024,-.036],.137,.093,.063,Kt,-d*.17),mt(f,[d*.259,.042,-.034],.062,.124,.069,Yt,-d*.17),mt(f,[d*.198,.022,.036],.069,.058,.015,ee,-d*.17);for(let p=0;p<3;p++)mt(f,[d*(.115+.041*p),-.086,.009],.018,.069-p*.011,.027,Mt,d*(.11+p*.17))}se(f,[0,0,0],[[-.09,.118,ee],[.041,.117,Yt],[.057,.103,Kt],[.057,.077,Mt],[.077,.046,Mt],[.077,0,Mt]],16,ut/4);for(let d of je){let p=d*.228;c(p,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,ee],[.643,.848,.2,.212,Yt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,Yt],[1.079,.338,.15,.166,Kt],[1.102,.248,.143,.16,Yt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),u(1.245,.059,p,.287,.058,.185,ee,.7),u(1.211,.144,p,.225,.106,.166),u(1.285,.174,p,.076,.087,.175,Kt);for(let m=0;m<5;m++){let b=p+d*(.063*m-.132),y=1-m*.084;u(1.419-m*.01,.139,b,.105*y,.063*y,.041*y)}i(1.089,.892,d*.354,.08,.066,.051*d,Yt,.197),c(d*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,Yt],[-.899,.557,.176,.152,Kt],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,Yt],[-.42,.447,.155,.139,Kt],[-.332,.516,.154,.135,Yt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),u(-.124,.636,d*.416,.148,.117,.096);for(let m=0;m<4;m++){let b=.574+.05*m,y=.108+.014*m;c(d*(.414+.017*m),[[-.201,b-.044,0,0],[-.137,b-.018,.039,.05],[-.063,b,.033,.05],[.013,b+.004,.033,.045],[y-.039,b+.008,.03,.041],[y-.011,b+.009,.025,.033],[y,b+.008,0,0]],1,o?8:12,g=>-d*1.69*(g-.016)**2)}c(d*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),se(e,[-.378,1.076,d*.521],[[-.026,.074,ee],[.026,.07,Yt],[.036,.048,Kt],[.036,0,Kt]],10,d*ut/4),se(e,[.04,.853,d*.453],[[-.016,.099,ee],[.026,.103,Yt],[.038,.078,Kt],[.05,.049,Mt],[.05,0,Mt]],12,d*ut/4)}if(n(.021,0,[[1.069,0,Mt],[1.069,.214,Mt],[1.117,.248,ee],[1.154,.278,Mt],[1.246,.393,Yt],[1.267,.414,ee],[1.31,.443,Kt],[1.337,.458,Mt],[1.386,.467,Yt],[1.404,.451,Mt],[1.404,.392,Mt],[1.37,.37,Mt],[1.267,.196,Mt],[1.267,0,Mt]],o?24:48,.91),s>0){let d=1.267+.128*s/100,p=d<1.37?.196+(d-1.267)*.174/.103:.37+(d-1.37)*.022/.034;n(.021,0,[[d,p+.001,$u],[d,0,$u]],o?24:48)}let h=-.906;c(0,[[h,.985,0,0],[h,1.028,.166,.243],[h,1.106,.235,.269],[h,1.232,.269,.274],[h,1.304,.284,.279],[h,1.397,.281,.281],[h,1.508,.283,.287],[h,1.593,.253,.25],[h,1.653,0,0]],1,o?16:32);for(let d of je){let y=function(g,x,S,v,M,_,w,A=1){let P=[];for(let E of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let T=1-Math.abs(E)**2;P.push([m+x*E,g+.013*E*d+_*T,S*T**.58,M*T**.49,w])}c(v,P,A,o?8:12,b)};var l=y;u(h+d*.276,1.274,.037,.085,.153,.095);let p=h+d*.307;i(p,1.823,.078,.084,.155,.046,ee,0,.09),se(e,[p,1.83,.113],[[-.047,.118,Mt],[.041,.118,Yt],[.063,.109,Kt],[.077,.085,Kt],[.077,.063,Mt],[.068,.054,ir],[.048,.046,ir],[.048,.023,Yt],[.061,.018,Yt],[.061,0,Yt]],o?12:24,ut/4);let m=h+d*.122,b=g=>-1.04*(g-h)**2;y(1.264,.118,.069,.236,.066,.002,Mt),y(1.334,.111,.043,.275,.025,.001,ir,.65),y(1.334,.094,.029,.283,.022,.001,W1,.68),y(1.334,.036,.027,.303,.006,0,ir,.97),y(1.349,.128,.039,.274,.053,.037,Mt),y(1.327,.115,.022,.272,.036,-.025,Mt),u(h+d*.053,1.233,.296,.045,.038,.046),u(h+d*.047,1.215,.327,.024,.012,.019,ir,.66)}c(.282,[[h,1.195,0,0],[h,1.226,.061,.094],[h,1.265,.044,.093],[h,1.392,.035,.047],[h,1.431,0,0]]),u(h,1.133,.277,.113,.019,.024,ir,.76),c(.277,[[h-.119,1.127,0,0],[h-.087,1.118,.015,.024],[h-.043,1.111,.023,.039],[h,1.111,.024,.042],[h+.043,1.111,.023,.039],[h+.087,1.118,.015,.024],[h+.119,1.127,0,0]],.96),c(.277,[[h-.128,1.126,0,0],[h-.088,1.144,.017,.028],[h-.04,1.156,.021,.046],[h,1.151,.018,.043],[h+.04,1.156,.021,.046],[h+.088,1.144,.017,.028],[h+.128,1.126,0,0]]),c(0,[[h,1.423,0,0],[h,1.423,.308,.31,Yt],[h,1.456,.322,.326,ee],[h,1.597,.321,.327,Kt],[h,1.629,.328,.329],[h,1.722,.257,.278],[h,1.743,.178,.203],[h,1.747,0,0]],1,o?16:32);for(let d=-2;d<=2;d++){let p=h+d*.116,m=.321-.013*d*d,b=d===0?.092:.062;se(e,[p,2.127,m],[[-.029,b,Yt],[.029,b,Mt],[.041,b*.82,Kt],[.041,b*.52,Kt],[.035,0,Kt]],6,ut/4)}for(let d of je)for(let p=-2;p<=2;p++)u(h+d*(.316-.009*p*p),1.52,.108*p,.027,.062,.039,Mt)}function Y1(n,t,e){let i=Math.round(n.terraceLevels);if(n.oreForge){let s=n.oreForge;if(V1(qi(t,n,-.72,-.92,s),e),G1(qi(t,n,...d1(s),s,f1),e),n.tideWheel){let[a,,c]=nc(n);H1(qi(t,n,a,c,n.tideWheel,ec(n)),n.tideDraft)}}let r=-.72-7.65*n.terraceSpread*Math.max(.8,n.rainTemple),o=.398;if(n.rainTemple){let s=qi(t,n,r,-4.32,n.rainTemple,o);qM(s,i),Uo(t,"lintel",(a,c,u)=>s.world([a,9.154-u,.981+c]))}if(n.twinShrines){let s=n.riverEnabled?23.5:2.2;XM(qi(t,n,-.72,-s-7.75*n.twinShrines,n.twinShrines),i)}if(n.stoneGateway){let s=qi(t,n,-.72,-1.39,n.stoneGateway);jM(s),Mp(t,(a,c,u)=>s.world([3.266+a,3.36+c,1.113+u]),e)}if(n.causeway){let s=4.42*n.rainTemple,a=s?r+Math.sin(o)*s:-6.28,c=s?-4.32+Math.cos(o)*s:.42;YM(qi(t,n,a,c,1,.57),n.causeway,Math.max(.84,2.24*n.rainTemple))}if(n.roundLookout){let s=-.72+7.05*n.terraceSpread*Math.max(.8,n.roundLookout);ZM(qi(t,n,s,-3.51,n.roundLookout,-.59),i,e)}if(n.courtWalls)for(let s of je){let a=-.72+s*4.75*n.terraceSpread,c=qi(t,n,a,5.03,n.courtWalls,-s*ut/4);$M(c,e,s,n.courtRing),s===1&&Uo(t,"brow",(u,f,h)=>c.world([-4.51+u,7.194+f,.086+h]))}n.chacMool&&QM(qi(t,n,-.72,3.31,n.chacMool,n.chacYaw*ut/360),t,e,n.chacWater)}var Qu=([n,t,e])=>[(n-.087)*.88,1.555+(t-.62)*.934,e*.93];function tf(n){if(!n)return;let t=n[0]/.88,e=n[1]/.934,i=n[2]/.93,r=Math.hypot(t,e,i);if(r>1e-6)return[t/r,e/r,i/r]}function Z1({tri:n}){let{rain:t,dark:e,jade:i,ochre:r}=q1;X1((o,s,a,c,u,f,h,l)=>{let d=typeof u=="number"?u:u[0],p=c===t?1.76:c===e?.18:c===i?.57:c===r?.69:.8*d;n(Qu(o),Qu(s),Qu(a),p,tf(f),tf(h),tf(l))},74)}function J1({pier:n}){n(-.721,-.11,.09,[[1.54,.378,.39,.55],[1.63,.372,.389,.72],[2.21,.34,.364,.78],[2.72,.283,.346,.7],[2.85,.281,.34,.59]]),n(.738,-.093,.082,[[1.54,.344,.397,.61],[1.76,.34,.39,.73],[2.61,.315,.312,.79],[2.85,.321,.32,.63]]),n(0,-.11,.094,[[2.831,1.195,.411,.49],[2.867,1.236,.437,.65],[3.169,1.19,.414,.81],[3.211,1.136,.361,.92]],-.052)}function K1({quad:n,lathe:t}){let e=o=>{let s=o*2.193,a=o*1.483,c=Math.sin(s)*1.023,u=2.559-Math.cos(s)*1.026,f=Math.sin(a)*.791,h=3.253-Math.cos(a)*.682,l=.395-.28*o*o,d=(p,m)=>[c+(f-c)*p,u+(h-u)*p,l*m-.086];return[d(0,.83),d(.091,1),d(.9,1),d(1,.77),d(1,-.77),d(.9,-1),d(.091,-1),d(0,-.83)]},i=[.93,.77,.88,.57,.79,.68,.79,.71],r=e(-1);for(let o=1;o<=80;o++){let s=e(o/40-1);for(let[a,c]of r.entries()){let u=(a+1)%r.length,f=s[a],h=s[u],l=r[u];f&&h&&l&&n(c,f,h,l,i[a]??.7)}r=s}for(let o of[-1,1]){let[s,a,c,u,f,h,l,d]=e(o);if(s&&a&&c&&u&&f&&h&&l&&d){let p=(m,b,y,g)=>o>0?n(m,b,y,g,.8):n(g,y,b,m,.8);p(s,a,l,d),p(a,c,h,l),p(c,u,f,h)}}t(0,-.086,[[2.528,.231,.61],[2.669,.367,.65],[2.711,.38,.88],[2.724,.339,.83],[2.681,.316,.49],[2.62,.24,.41]],48)}function $1({lathe:n,tube:t}){n(0,0,[[1.545,.431,.61],[1.616,.44,.76],[1.65,.4,.86],[1.67,.391,.51],[1.761,.585,.6],[1.86,.707,.71],[1.988,.806,.73],[2.13,.869,.744],[2.256,.889,.78],[2.382,.878,.76],[2.475,.833,.74],[2.502,.789,.89],[2.531,.778,.44],[2.558,.854,.55],[2.61,.854,.81],[2.654,.807,.89],[2.723,.773,.81],[2.822,.686,.78],[2.894,.554,.75],[2.946,.388,.78],[2.966,.224,.78],[3.012,.153,.5],[3.12,.173,.73],[3.16,.134,.9]],64);for(let e of[-1,1])t([[.766*e,2.101,0],[.972*e,2.117,0],[1.082*e,2.203,0],[1.125*e,2.341,0],[1.097*e,2.445,0],[1.007*e,2.497,0],[.81*e,2.456,0]],[.12,.088,.082,.082,.08,.085,.101],.71,16)}var t5={"Chac Mool":Z1,"Sacred grove":J1,"Moon chalice":K1,Sopera:$1};function Q1(n,t){function r(M,_,w,A,P){t(M,_,w,4,P),t(M,w,A,4,P)}function o(M,_,w,A){let P=[];for(let[E,[T,C,R,L]]of A.entries()){let k=Math.min(w,C*.52,R*.52),I=k?[[M-C+k,T,_+R],[M+C-k,T,_+R],[M+C,T,_+R-k],[M+C,T,_-R+k],[M+C-k,T,_-R],[M-C+k,T,_-R],[M-C,T,_-R+k],[M-C,T,_+R-k]]:[[M-C,T,_+R],[M+C,T,_+R],[M+C,T,_-R],[M-C,T,_-R]];for(let[D,N]of I.entries()){let B=(D+1)%I.length,F=I[B],O=P[D],V=P[B];F&&(O&&V?r(O,V,F,N,L):t([M,T,_],F,N,4,L),E===A.length-1&&t([M,T,_],N,F,4,.8))}P=I}}function s(M,_,w,A,P,E){t(M,_,P,4,E),t(_,w,P,4,E),t(w,A,P,4,E),t(A,M,P,4,E)}function a(M,_,w,A,P,E,T=0){let C=(O,V,Y)=>T?[M+T*Y*E,_+V*P,w-T*O*A]:[M+O*A,_+V*P,w+Y*E],R=C(0,1,0),L=C(-1,0,0),k=C(0,-1,0),I=C(1,0,0),D=C(0,.74,.55),N=C(-.74,0,.55),B=C(0,-.74,.55),F=C(.74,0,.55);r(R,L,N,D,.99),r(L,k,B,N,.99),r(k,I,F,B,.99),r(I,R,D,F,.99),s(D,N,B,F,C(0,0,1),.73)}function c(M,_,w,A,P){let E=(T,C,R)=>[_+T*P,A*C,A*C,R];o(M,w,A*.52,[E(0,.85,.55),E(.076,.85,.6),E(.12,.72,.94),E(.318,.56,.74),E(.393,.88,.55),E(.44,.88,.94),E(.496,.57,.81),E(.544,.57,.55),E(.663,.79,.97),E(.736,.69,.78),E(.91,.29,.72),E(1,.025,1)]),a(M,_+.22*P,w+A*.54,A*.367,P*.18,A*.62);for(let T=0;T<4;T++){let C=Math.sin(T*Math.PI/2),R=Math.cos(T*Math.PI/2),L=(B,F,O)=>[M+A*(B*C+F*R),_+O*P,w+A*(B*R-F*C)],k=L(.55,0,.33),I=L(.869,.299,.5),D=L(1.14,0,.699),N=L(.869,-.299,.5);s(k,I,D,N,L(1.085,0,.51),.95),s(k,N,D,I,L(.542,0,.51),.74)}}if(n.altarForm==="Monolith"){let M=n.slabYaw*Math.PI/180,_=Math.cos(M),w=Math.sin(M),A=([I,D,N])=>[-.52+(I- -.52)*_-(N-3.14)*w,D,3.14+(I- -.52)*w+(N-3.14)*_],P=n.slabWidth/2,E=n.slabDepth/2,T=n.slabBevel,C=.24+n.slabLift,R=C+n.slabHeight,L=ju((I,D,N,B,F)=>t(A(I),A(D),A(N),B,F)),k=Math.min(T,E*.35);L.pier(0,0,k,[[C,P-k,E-k,.94],[C+k,P,E,.9],[R-k,P,E,.65],[R,P-k,E-k,.94]]);return}let u=t5[n.altarForm];if(u||n.altarForm==="Black star"){let M=n.altarForm==="Chac Mool",_=n.altarForm==="Sacred grove",w=M?1.29:_?1.18:1.04,A=w-.12,P=ju(t);return P.pier(0,0,.115,[[-n.depth-.2,1.34,.94,.5],[.332,1.34,.94,.55],[.375,1.294,.9,.8]]),P.pier(0,0,.068,[[.37,A-.05,.53,.47],[.389,A-.05,.53,.49],[.408,A,.6,.66],[1.33,A,.6,.74],[1.36,A-.05,.54,.59],[1.41,A-.05,.54,.39]]),P.pier(0,0,.082,[[1.39,w-.05,.673,.46],[1.421,w,.72,.57],[1.52,w,.72,.72],[1.56,w-.043,.68,.91]]),u?.(P)}o(-.52,3.14,.12,[[-n.depth-.2,1.34,.94,.55],[.226,1.34,.94,.65],[.28,1.29,.89,.88],[.28,1.21,.81,.77],[.368,1.21,.81,.61],[.41,1.165,.765,.96],[.41,1.03,.6,.77],[1.33,1.03,.6,.69],[1.36,1.11,.66,.53],[1.4,1.11,.66,.91],[1.4,1.22,.74,.48],[1.505,1.22,.74,.67],[1.56,1.165,.685,.99]]);let f=n.altarForm==="Stepped",h=n.altarForm==="Twin spires",l=n.altarForm==="Moon arch";for(let M of[-1,1]){let _=-.52+M*.694;a(_,.87,3.737,.151,.344,.105),a(-.52+M*1.027,.87,3.14,.395,.404,.1,M);for(let A of[-1,1])for(let P of[-1,1]){let E=(k,I,D=0)=>[_+A*k,.87+P*I,3.737+D],T=E(.018,.392),C=E(.188,.307),R=E(.192,.045),L=E(.107,.24);s(T,A*P>0?L:C,R,A*P>0?C:L,E(.145,.298,.064),.81)}let w=-.52+M*1.106;if(f){o(w,2.59,0,[[.27,.187,.187,.6],[.458,.187,.187,.66],[.53,.125,.125,.95],[1.712,.125,.125,.71],[1.802,.186,.186,.5],[1.883,.186,.186,.91],[1.911,.136,.136,.76],[1.965,.136,.136,.61],[2.05,.064,.064,.99]]);continue}o(-.52+M*.94,3.715,.043,[[.41,.084,.117,.61],[.502,.084,.117,.93],[.567,.051,.078,.76],[1.166,.051,.078,.72],[1.242,.084,.117,.55],[1.405,.084,.117,.98]]),o(w,2.56,.083,[[.26,.241,.246,.53],[.468,.241,.246,.63],[.545,.188,.193,.96],[.627,.188,.193,.64],[.662,.15,.168,.93],[1.584,.15,.168,.76],[1.695,.234,.223,.53],[1.755,.234,.223,.96],[1.79,.22,.216,.81]]),h?(c(w,1.782,2.56,.216,1.368),c(-.52+M*.61,1.543,2.704,.161,.874)):l||(o(w,2.56,.088,[[1.785,.161,.165,.57],[1.841,.161,.165,.68],[1.9,.134,.143,.91],[2.462,.134,.143,.71],[2.574,.231,.207,.55],[2.671,.231,.207,.97]]),a(w,2.18,2.684,.079,.284,.074))}if(f||h)return;let d=l?1.782:2.119,p=l?.925:.291,m=l?1.268:.465,b=l?19:24,y=Math.PI*(l?1:2)/b,g=(M,_,w)=>[-.52+Math.cos(M)*_,d+Math.sin(M)*_,w];for(let M=0;M<b;M++){let _=y*(l?M:M+.5),w=_+y,A=g(_,p,2.71),P=g(_,m,2.71),E=g(w,m,2.71),T=g(w,p,2.71),C=g(_,p,2.391),R=g(_,m,2.391),L=g(w,m,2.391),k=g(w,p,2.391);r(C,k,L,R,.7),r(R,L,E,P,.8),r(k,C,A,T,.54);let I=l?.038:.024,D=_+y*.094,N=w-y*.094,B=g(D,p+I,2.748),F=g(D,m-I,2.748),O=g(N,m-I,2.748),V=g(N,p+I,2.748);if(r(A,P,F,B,.62),r(P,E,O,F,.99),r(E,T,V,O,.62),r(T,A,B,V,.93),M%2?s(B,F,O,V,g((_+w)/2,(p+m)/2,2.817),.81):r(B,F,O,V,.71),l){let Y=$=>g($,m-.018,2.778);r(g(_,m-.048,2.701),Y(_),Y(w),g(w,m-.048,2.701),.91),r(Y(_),g(_,m,2.705),g(w,m,2.705),Y(w),.94)}}if(!l){for(let M=0;M<16;M++){let _=M*Math.PI/8,w=M%2?.593:.848-.221*Math.sin(_)**2,A=g(_,.331,2.56),P=g(_-.148,.492,2.56),E=g(_,w,2.56),T=g(_+.148,.492,2.56);s(A,P,E,T,g(_,.472,2.859),.96),s(A,T,E,P,g(_,.472,2.323),.78)}o(-.52,2.56,.067,[[2.654,1.284,.204,.55],[2.706,1.368,.253,.5],[2.806,1.368,.253,.68],[2.863,1.304,.189,.96],[2.863,.815,.18,.78],[3.01,.405,.152,.69],[3.046,.371,.124,.97]]);for(let M=-6;M<=6;M++){let _=-.52+M*.196;M%2?a(_,2.755,2.81,.123,.049,.048):s([_,2.791,2.81],[_-.062,2.755,2.81],[_,2.719,2.81],[_+.062,2.755,2.81],[_,2.755,2.847],.91)}for(let M=-4;M<=4;M++){let _=[-.52+M*.131,2.867,2.736],w=[-.52+M*.105+.047,2.942,2.72],A=[-.52+M*.078,3.008,2.706],P=[-.52+M*.105-.047,2.942,2.72];s(_,w,A,P,[-.52+M*.105,2.938,2.767],M%2?.91:.79)}return}o(-.52,2.56,.048,[[2.643,.106,.239,.6],[3.034,.156,.239,.72],[3.074,.19,.264,.55],[3.133,.139,.207,.97]]),a(-.52,2.854,2.786,.094,.193,.088);function x(M){let _=(C,R,L)=>[-.52+R*Math.sin(M*C),L-R*Math.cos(M*C),2.624],w=_(2.348,.48,2.356),A=_(1.953,.328,2.563),P=[(w[0]+A[0])/2,(w[1]+A[1])/2,2.753-.09*M*M],E=[A[0],A[1],2.464],T=[w[0],w[1],2.464];return{a:w,ridge:P,b:A,hollow:E,back:T}}let S=x(-1);for(let M=1;M<=24;M++){let _=x(M/12-1);r(S.a,_.a,_.ridge,S.ridge,.97),r(S.ridge,_.ridge,_.b,S.b,.77),r(S.b,_.b,_.hollow,S.hollow,.82),r(S.hollow,_.hollow,_.back,S.back,.7),r(S.back,_.back,_.a,S.a,.57),S=_}let v=M=>{let _=M*Math.PI/8,w=M%2?.059:M%4?.126:.217;return[-.52+Math.cos(_)*w,2.466+Math.sin(_)*w,2.561]};for(let M=0;M<16;M++)t(v(M),v(M+1),[-.52,2.466,2.728],4,.99),t(v(M+1),v(M),[-.52,2.466,2.422],4,.82)}var hc=new K(0,1,0),jo=(n,t,e,i=0)=>Math.round(8*t)|Math.min(63,e)<<8|n<<14|i;function tm(n,t,e){let i=[];return n.map((r,o)=>{let{joints:s,prop:a,root:c,priority:u,phase:f}=r,h=Math.floor(f*4294967296),l=()=>(h=Math.imul(h,1664525)+1013904223>>>0,h/4294967296);new ef(e,o,l,t,i).grow(r),e.close();let{p,n:m}=s[0],b=s.flatMap(({depth:x,gate:S,mass:v,parent:M},_)=>_&&s[M].children[1]===_?[x-1|S<<5|v<<11]:[]),y=Math.max(...s.map(x=>x.depth));return{x:p.x,y:p.y,z:p.z,nx:m.x,ny:m.y,nz:m.z,prop:a,root:c,priority:u,phase:f,depth:y,forks:Uint16Array.from(b)}})}var ef=class{constructor(t,e,i,r,o){this.parts=t;this.id=e;this.rand=i;this.preview=r;this.flowers=o}parts;id;rand;preview;flowers;faces=[];grow({joints:t,stem:e,root:i,phase:r}){let{preview:o}=this,s=t[0],a=e.length>0,c=t.map((g,x)=>(i?.0088:.0036)*Math.sqrt(g.mass)*(.8+.36*r)*(!x&&!a?.34:g.children.length?1:.3)),u=(g,x)=>g.p.clone().addScaledVector(g.n,(i?.4:.7)*x+g.lift),f=t.map((g,x)=>x||a?u(g,c[x]):g.p.clone().addScaledVector(g.n,-1.13*c[0])),h=t.map(()=>0);for(let g=t.length-1;g>0;g--)h[t[g].parent]=Math.max(h[t[g].parent],1+h[g]);let l=e.map((g,x)=>({at:g,p:u(g,c[0]*(i?.7:1.1)),r:x+1===e.length?.3*c[0]:c[0]*(i?.75:1.1)})),d=l.at(-1);d&&d.p.addScaledVector(d.at.n,-1.6*d.r);let p=l[0]?.p??f[0].clone().addScaledVector(s.n,-.05),m=t.map((g,x)=>f[g.children[0]??x].clone().sub(g.parent<0?p:f[g.parent]).normalize()),b=h.map(g=>Math.exp(-.42*g)),y=t.map(({gate:g})=>g?g+1:0);if(!i)for(let[g,x]of t.entries())g&&this.bloom(f[g],m[g],x,h[g],1-.62*b[g],jo(this.id,x.depth,y[g],B0));for(let[g,x]of l.entries()){let S=l[g-1]??{at:s,p:f[0],r:c[0]},v=l[g+1]?.p??x.p,M=l[g-2]?.p??(g?f[0]:f[s.children[0]]),_=x.p.clone().sub(M).normalize(),w=v.clone().sub(S.p).normalize(),A=jo(this.id,g/10,0);this.wood(S.p,x.p,S.r,x.r,g?_:m[0].clone().negate(),w,S.at.n,x.at.n,1,A,i?2:1,i);let P=i?.4*(1-g/e.length):0;this.leaves(x.p,w.clone().negate(),x.at.n,g,i?.8:1.05,P,jo(this.id,1+g/10,0,i?Up:0),i?1:.6)}for(let g=1;g<t.length;g++){let x=t[g],S=x.parent,v=t[S],M=v.children[1]===g,_=f[S],w=f[g],A=w.clone().sub(_).normalize(),P=jo(this.id,x.depth-1,x.gate),E=M?Math.min(c[S],c[g]*1.13):c[S];this.wood(_,w,E,c[g],M?A.addScaledVector(m[S],.7).normalize():m[S],m[g],v.n,x.n,Math.min(1,(i?.5:0)+h[g]/9),P,i?x.mass>5?2:1:x.mass>6?1:0,i);let T=jo(this.id,x.depth,y[g]);if(x.hold&&this.holdfast(x,w,x.hold,c[g],T),!i){let C=b[g],R=1-.62*C;this.leaves(w,m[g],x.n,g,R,C,T,1),o||this.leaves(_.clone().lerp(w,.5).addScaledVector(x.n,.004),m[g],x.n,g+1,.82*R,C,jo(this.id,x.depth-.5,y[g]),.8,!0)}x.lee&&this.parts.shade(x.lee,T)}a&&s.lee&&this.parts.shade(s.lee,jo(this.id,0,0))}wood(t,e,i,r,o,s,a,c,u,f,h,l){for(let d=0;d<=(this.preview?0:h);d++){let p=d?.62-.14*d:1;this.parts.wood(t,e,i*p,r*p,o,s,a,c,[u,d/3,this.id*.618%1,+l],f)}}leaves(t,e,i,r,o,s,a,c,u=!1){let{rand:f}=this,h=e.clone().cross(i).normalize();for(let l of[1,-1]){let[d,p,m,b,y,g]=[f(),f(),f(),f(),f(),f()];if(y>c)continue;let x=(.12+.085*d)*o,S=x*(.45+.5*p),v=h.clone().multiplyScalar(l*(r%2?.55:.95)).addScaledVector(i,.32+.4*m).addScaledVector(hc,.3-.35*b+.4*s).addScaledVector(e,r%2?.45:.05).normalize().multiplyScalar(S),M=h.clone().multiplyScalar(l*(.3+.55*b)).addScaledVector(hc,1.15*s-.9+.35*(p-.5)).addScaledVector(i,.06+.24*g+.3*s).normalize();if(this.covers(t.clone().add(v),M,x))continue;let _=i.clone().addScaledVector(hc,.35+.5*d).addScaledVector(h,l*(.5*m-.1)+.5*(g-.5));this.parts.leaf(t,x,v,.86+.3*m,M,_,[s,b,y/c,0],[p,g,d,m],a,u)}}covers(t,e,i){let r=new K;return this.faces.some(({p:o,face:s,size:a})=>[0,.35,.7,1].some(c=>{let u=r.copy(t).addScaledVector(e,c*i).sub(o).dot(s);return u>-.02&&u<.2&&r.addScaledVector(s,-u).length()<a+.03}))}bloom(t,e,{n:i},r,o,s){let{rand:a,preview:c}=this,[u,f,h,l,d]=[a(),a(),a(),a(),a()];if(r?c||l>(r<7?.5:.22):l>.9)return;let p=Math.min(1,r?.55+.16*r+.4*(u-.4):.08+.5*u),m=e.clone().cross(i).normalize().multiplyScalar(f<.5?1:-1),b=(.16+.06*h)*Math.max(.6,o),y=i.clone().addScaledVector(m,.15+.45*f).addScaledVector(hc,.4-.55*u).normalize().multiplyScalar(b),g=i.clone().addScaledVector(m,1.1*(d-.4)).addScaledVector(hc,.95*h-.5).normalize(),x=t.clone().add(y),S=.05+.017*d;this.flowers.some(v=>v.distanceToSquared(x)<(2*S)**2)||(this.flowers.push(x),p>.4&&this.faces.push({p:x,face:g,size:S}),this.parts.bloom(t,S,y,p,g,[u,f,d,Math.max(0,p-.9)*10*h],s))}holdfast(t,e,i,r,o){let s=i.p.clone().addScaledVector(i.n,i.lift-.002),a=s.clone().sub(e).normalize(),c=a.clone().addScaledVector(t.n,.5).normalize(),u=a.clone().addScaledVector(i.n,-.4).normalize();this.parts.wood(e,s,Math.min(.011,r*.4),.002,c,u,t.n,i.n,[.8,0,this.rand(),1],o)}};var e5=[],n5=[],nf=1/Math.hypot(.45,.85);function i5(n,t){let e=t?n5:e5;return e[n]??=Array.from({length:n},(i,r)=>{let o=r+1===n,s=(r+1)/n,a=Math.round(24*s)<<18,c=t?1-.94*Math.max(0,(s-.35)/.65)**1.6:o?0:Math.sin(Math.PI*s)**.74*(n>4&&r%2?.78:1),u=o?0:Math.min(1,.092*(1-s)+1.07*Math.sin(Math.PI*s));return{breadth:c,envelope:u,left:a,right:a+((o&&!t?1:2)<<16)}}),e[n]}function em(n,t){let e=[0,0,0];function i(o,s,a,c,u,f,h,l=.2,d=3,p=!1){let m=Math.cos(s),b=Math.sin(s),y=f<10,g=f>=10&&f<11&&d===3,x=p?m*.38-b*.23:m*.56-b*.29,S=(C,R)=>{let L=a*C*(y?.39+.61*C:1),k=R*u+(p?.033*a*(m-b)*C*C:0);return[o[0]+L*m-b*k,o[1]+c*C+l*C*(1-C)+k*x*C,o[2]+L*b+m*k]},v=[m*.45*nf,.85*nf,b*.45*nf],M=p?((Math.round(s*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*c/a))):Math.round(h*32768),_=p?.092:g?.84:y?.8:.12,w=i5(d,y),A=S(0,-_),P=S(0,_),E=p?M+(Math.round(u*_*500)<<5):M,T=E+(2<<16);for(let C=0;C<d;C++){let R=(C+1)/d,{breadth:L,envelope:k,left:I,right:D}=w[C],N=p?k:L,B=S(R,N);if(y){let V=S(C/d,0),Y=S(R,0),$=1/Math.hypot(Y[0]-V[0],Y[1]-V[1],Y[2]-V[2]);for(let J of[0,1,2])v[J]=(Y[J]-V[J])*$}e[0]=E,e[1]=T;let F=p?M+(Math.round(u*N*500)<<5):M;if(e[2]=F+D,n(A,P,B,f,e,v),!N)break;let O=S(R,-N);e[1]=F+D,e[2]=F+I,n(A,B,O,f,e,v),A=O,P=B,E=F+I,T=F+D}}function r(o,s,a,c,u,f){let h=t?3:4,l=(3<<16)+Math.round(.87*32768),d=(24<<18)+l,p=[l,d,l],m=[d,d,l],b=g=>{let x=a*(1-.68*g);return Array.from({length:h},(S,v)=>{let M=2*Math.PI*v/h;return[o[0]+x*Math.cos(M),o[1]+s*g,o[2]+x*Math.sin(M)]})},y=b(0);for(let g=f>0?0:1;g<=u;g++){let x=b(f+g/u*(1-f));for(let S=0;S<h;S++){let v=(S+1)%h;n(y[S],x[S],y[v],c,p,o),n(x[S],x[v],y[v],c,m,o)}y=x}}return{blade:i,stem:r}}var{sin:Zs,cos:uc,min:nl,max:r5,round:ao,PI:co}=Math,nm=.14;function im(n,t,e,i,r,o){let s=(R,L=0,k=0)=>{let I=Zs(R*127.1+L*311.7+k*74.7+r*53.3)*43758.5453;return I-Math.floor(I)},a=(R,L,k)=>R|(ao(L*(32/co))&63)<<2|ao((k/co+.5)*31)<<8,c=(R,L,k,I)=>[R[0]+I*uc(L)*uc(k),R[1]+I*Zs(k),R[2]+I*Zs(L)*uc(k)],u=(R,L,k)=>[R[0]-k*Zs(L),R[1],R[2]+k*uc(L)];function f(R,L,k,I,D,N){let B=a(2,k,I),F=ct=>B|ao(ct*2e3)<<14,O=8192,[V,Y,$,J]=[u(R,k,-D),u(R,k,D),u(L,k,-N),u(L,k,N)];n(V,Y,$,11.01,[F(D),F(D)|O,F(N)],t),n(Y,J,$,11.01,[F(D)|O,F(N)|O,F(N)],t)}function h(R,L,k,I,D,N){let B=nl(15,ao(I*38)),F=B*.002,O=a(3,L,k)|B<<15|ao(D*15)<<19,V=c(R,L,k+N,I*.34),Y=c(R,L,k,I),$=u(V,L,-F),J=u(V,L,F),ct=O|8192,yt=O|16384,xt=O|24576;if(n(R,$,J,11.01,[O,ct,yt],t),o){n($,Y,J,11.01,[ct,xt,yt],t);return}let Ct=c(R,L,k+.48*N,I*.67),zt=u(Ct,L,-.72*F),nt=u(Ct,L,.72*F),gt=ct|1<<23,U=yt|1<<23;n($,zt,J,11.01,[ct,gt,yt],t),n(J,zt,nt,11.01,[yt,gt,U],t),n(zt,Y,nt,11.01,[gt,xt,U],t)}function l(R,L,k,I,D,N){let B=.09+.12*s(I,8),F=R,O=.0015,V=.21+.11*s(I,9),Y=s(I,10)<.5?1:-1,$=.21+.48*s(I,11);for(let J=0;J<D;J++){let ct=(J+1)/D,yt=c(R,L,k,B*ct),xt=J<D/2?.001:5e-4;f(F,yt,L,k,O,xt),F=yt,O=xt;let Ct=(J%2?Y:-Y)*(1.04-.73*ct)+.38*(s(I,J,1)-.5),zt=V*(.78+.38*s(I,J,2))*(J===D-1?.81:1),nt=r5(-1.47,k-$+.56*(s(I,J,3)-.5));h(yt,L+Ct,nt,zt,.46*N+.54*s(I,J,4),.12+.27*s(I,J,5))}}let d=ao(e/.3),p=Array.from({length:d},(R,L)=>(.35+Zs(co*((L+.5)/d)**.8))*(.9+.2*s(L,20))),m=e/p.reduce((R,L)=>R+L),b=2*co*s(1),y=.07*s(2),g=.7+.5*s(3),x=nl(nm/1.08,i*(.0072*e+.01)),S=[];for(let R=0,L=t,k=0;R<=d;R++){let I=co/2-y-g*k**3;S.push({p:L,t:k,r:x*(1-k**1.8*.95),pitch:I});let D=(p[R]??0)*m;L=c(L,b,I,D),k+=D/e}let v=o?4:8,M=ao(15*s(4))<<14,_=S.findIndex(({r:R})=>R<.014),w=R=>!o&&R>0&&R<_&&S[R].r>.032;function A(R,L=0){let{p:k,r:I}=S[R],D=S[R+L],N=L?.05:0,B=!L&&w(R)?I*(1.046+.034*s(R,21)):I+N*(D.r-I),F=ao(B*63/nm),O=1|L+1<<6|R<<8|M|(o?0:F<<18),V=k[0]+N*(D.p[0]-k[0]),Y=k[2]+N*(D.p[2]-k[2]),$=k[1]+N*(D.p[1]-k[1]);return Array.from({length:v+1},(J,ct)=>{let yt=8*ct/v,xt=yt%8*co/4;return[[V+B*uc(xt),$,Y+B*Zs(xt)],O|yt<<2]})}let P=A(0);function E(R){for(let L=0;L<v;L++){let[k,I,D,N]=[P[L],R[L],R[L+1],P[L+1]];n(k[0],I[0],N[0],11.01,[k[1],I[1],N[1]],t),n(I[0],D[0],N[0],11.01,[I[1],D[1],N[1]],t)}P=R}for(let R=0;R<_;){R=nl(_,R+(o?2:1));let L=w(R);L&&E(A(R,-1)),E(A(R)),L&&E(A(R,1))}for(let R=_;R<d;R++){let L=S[R],k=S[R+1];f(L.p,k.p,b,L.pitch,L.r,k.r)}let T=2*co*s(5),C=.24+.18*s(6);for(let R=1;R<=d;R++){let{p:L,t:k}=S[R];if(k<C)continue;let I=nl(1,(k-C)/(1-C));for(let D=0;D<(o||R%3===0?1:2);D++){let N=2*R+D+10,B=(.3+.95*(1-I)**.8)*(D?.62:1)*(.75+.5*s(N,1)),F=T+co*(R%2)+(D?.45:-.45)+.8*(s(N,2)-.5),O=L,V=D?2:3;for(let Y=0;Y<V;Y++){let $=.56+.28*s(N,3)-(.34+.23*s(N,4))*Y,J=c(O,F,$,B/V);f(O,J,F,$,.004-.001*Y,.003-.001*Y);let ct=(Y+R)%2?1:-1;Y<V-1&&(!o||Y===V-2)&&l(J,F+(.54+.52*s(N,Y,8))*ct,$-.25,4*N+Y,2+(R+Y)%2,Y/V),O=J,F+=.3*(s(N,Y,7)-.5)}l(O,F,.15-.48*s(N,5),4*N+3,3+R%2,1)}}}var o5={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var fc=Math.PI*2,rf=2.399963,rm=n=>Array.from({length:n},(t,e)=>{let i=fc*e/n;return{theta:i,c:Math.cos(i),s:Math.sin(i)}}),s5={3:rm(3),6:rm(6)},an=(n,t,e,i)=>[n[0]+Math.cos(t)*e,n[1]+i,n[2]+Math.sin(t)*e];function om(n,t,e,i,r,o,s,a){let c=[0,0,0],u=(v,M)=>1<<23|M<<21|64+Math.round((v[0]-n[0])*288)<<14|35+Math.round((v[1]-n[1])*240)<<7|64+Math.round((v[2]-n[2])*288);function f(v,M,_,w=0,A=w,P=A){c[0]=u(v,w),c[1]=u(M,A),c[2]=u(_,P),a(v,M,_,t,c)}let h=e*(.995+.063*Math.cos(3*r)),l=v=>an(n,r+.49*Math.sin(v*8.1+r),i*v*v*.31,v*h),d=s?o?6:4:o?12:6,p=s?5:o?15:8,m=[],b=[];for(let v=0;v<=p;v++){let M=v/p,_=l(M),w=i*Math.sin(Math.PI*M)**.51*(.91-.36*M+.055*Math.sin(18*M+r)+.033*Math.sin(32*M-r)),A=[],P=[];for(let E=0;E<d;E++){let T=r+fc*(E+.36*v+.136*Math.sin(v*4.72+E*1.92))/d,C=.093*Math.cos(1.98*T+8*M)+.062*Math.sin(T*3.34+v*1.13),R=(v+2*E)%3===0,L=(.24*Math.sin(7.1*T+v)+(R?.15:-.04))*h/p,k=v===0||v===p?_:an(_,T,w*((R?1.07:.9)+C),L);A.push(k),P.push(v===p?1:+(v>0&&(s&&R||C>.13)))}if(v)for(let E=0;E<d;E++){let T=(E+1)%d;if(!s&&v>1&&v<p&&(v+2*E)%3===0){let C=r+fc*(E+.36*v+.21*Math.sin(1.97*E+v))/d,R=an(A[E],C,i*(.117+.058*Math.cos(5*C)),h*.015);f(m[E],m[T],R,b[E],b[T],1),f(m[T],A[E],R,b[T],P[E],1),f(A[E],m[E],R,P[E],b[E],1);let L=(.012+.097*i)*(1.08-.2*M);x(R,C,L,v%2?-1:1),o&&E<3&&v%2===0&&x(R,C,L*.78,-1)}else v>1&&f(m[E],m[T],A[E],b[E],b[T],P[E]);v<p&&f(m[T],A[T],A[E],b[T],P[T],P[E])}m=A,b=P}function y(v,M,_){let w=(T,C)=>2*Math.round((T-C)*.5)+C,A=w(64+(v[0]-n[0])*288,_),P=w(35+(v[1]-n[1])*240,M>>1),E=w(64+(v[2]-n[2])*288,M&1);return 7<<21|A<<14|P<<7|E}function g(v,M,_){let w=(.143+.031*Math.sin(2.6*M))*(1-_*.48),A=.13+.32*Math.cos(2.45*M)+.73*_,P=.12*Math.sin(M*6.1),E=M+.3*Math.sin(4*M),T=F=>an(v,M+(E-M)*F,w*F,w*(A+.48*(1-F))*F),C=T(1),R=T(s?.5:1/3),L=an(R,M-1.57,.158*w,-w*P),k=an(R,M+1.57,.158*w,w*P),I=y(v,0,0),D=y(L,1,0),N=y(k,1,1),B=y(C,3,0);if(a(v,L,k,t,[I,D,N]),s)a(L,C,k,t,[D,B,N]);else{let F=T(.6666666666666666),O=an(F,E-1.57,.131*w,-.34*w*P),V=an(F,E+1.57,.131*w,.34*w*P),Y=y(O,2,0),$=y(V,2,1);a(L,O,k,t,[D,Y,N]),a(k,O,V,t,[N,Y,$]),a(O,C,V,t,[Y,B,$])}}function x(v,M,_,w){let A=M+w*(.64+.52*Math.sin(2.3*M)),P=_*(.84+.31*Math.sin(M*6.13+w)),E=.6*Math.cos(2.9*M),T=an(v,A,P*.56,P*.6),C=an(T,A+w*.91,P*.57,P*(.46+E)),R=A+Math.PI/2,L=an(v,R,.0023,0),k=an(T,R+w*.54,.00141,37e-5);f(v,L,k,2),f(v,k,T,2),f(T,k,C,2)}let S=s?3:o?22:7;for(let v=0;v<S;v++){let M=r+rf*v+.19*Math.sin(7.1*v+r),_=(v+.3)*.912/S;g(l(_),M,_)}}function sm(n,t,e,i,r,o,s,a){let c=o5[n],u=c.height+(i-1.42)*c.scatter,f=r()*fc,h=n==="Low screen of green",l=8;function d(g,x,S,v){let M=g[0]===t,_=v===void 0?.74:.36,w=[],A=[];for(let P=0;P<g.length;P++){let E=P/(g.length-1),T=g[Math.max(0,P-1)],C=g[Math.min(P+1,g.length-1)],R=C[0]-T[0],L=C[1]-T[1],k=C[2]-T[2],I=v===void 0?0:L/Math.hypot(R,k),D=M&&P===1,N=x*(M&&P===2?1.08:1-_*E),B=M&&P<2?16:21,F=Math.round(24*E)<<18|3<<16|B,O=[],V=s5[S].map(({theta:Y,c:$,s:J},ct)=>{if(v!==void 0){if(P)O.push(A[ct]|F);else{let Ct=v+Math.atan2($,-J*I),zt=16+Math.round(15*J/Math.sqrt(1+J*J*I*I));O.push(F|(Math.round(64*Ct/fc)&63)<<10|zt<<5)}return an(g[P],v+Math.PI/2,N*$,N*J)}let yt=D?.48:-($*R+J*k)/Math.max(1e-4,L),xt=16+Math.round(15*yt/Math.sqrt(1+yt*yt));if(O.push(F|Math.round(64*ct/S)<<10|xt<<5),D){let Ct=Math.cos(3*Y+f)+.37*Math.sin(Y+f);return an(g[P],Y,x*(1.86+.62*Ct),-.008*Ct)}return an(g[P],Y,N,0)});if(P)for(let Y=0;Y<S;Y++){let $=(Y+1)%S;o(w[Y],V[Y],w[$],e,[A[Y],O[Y],A[$]]),o(V[Y],V[$],w[$],e,[O[Y],O[$],A[$]])}w=V,A=O}}function p(g,x,S,v){let M=c.length*(1.21-.32*S)*(v?.91:S>.83?.83:1)*(1+.08*Math.sin(x*2.46)),_=M*(.57+.08*Math.cos(x*4.1)),w=(.16+.16*S+.18*Math.sin(x*3.21))*_,A=an(g,x,_,w),P=n==="Sativa"||n==="Tall stand",E=a&&S>=.6?1:a||v?2:P&&S<.67?4:3,T=(h?-.23:-.44)+.48*S+.16*Math.sin(9.5*x),C=.29*Math.sin(2*x),R=.402+1.51*c.width/c.length;d([g,A],.0049,3,x);for(let L=-E;L<=E;L++){let k=Math.abs(L)/E,I=(1-.63*k**1.49)*(1+.034*Math.sin(13*x+L*3.9)),D=M*I,N=L*(R+.051*k+.018*Math.sin(L+x)),B=a||v||k===1?4:L===0?8:6,F=T*Math.cos(N)+C*Math.sin(N)-.11*k,O=c.width*I**.79*(v||S>=.83?.82:1),V=x+N,Y=.6+.16*Math.sin(2*V);s(A,V,D,D*F,O,e,1,Y*D,B,!0)}}let m=[t];for(let g=0;g<l;g++){let x=g/(l-1),S=c.start+(1-c.start)*x,v=an(t,f+x*1.5,S*S*.057,S*u);m.push(v)}let b=[t[0],t[1]+.075,t[2]],y=[t[0],t[1]+Math.min(.124,u*c.start*.84),t[2]];d([t,b,y,...m.slice(1)],.016,a?3:6);for(let g=0;g<l;g++)p(m[g+1],f+rf*g,g/l,!1);p(m[l],f+.94,.76,!0),p(m[l-1],f-1.42,.69,!0),om(m[l],e,c.flower,c.radius,f,!0,a,o);for(let g=0;g<c.branches;g++){let x=g/c.branches,S=f+1.26+rf*g,v=m[1+Math.floor(x*5)],M=c.reach*(1+.18*Math.sin(S*2.72))*(h?1:1-.4*x),_=c.crown+(1-c.crown)*x+(r()-.5)*.09,w=t[1]+u*_-v[1],A=[v,an(v,S,M*.49,w*.21),an(v,S+.07,M*.85,w*.59),an(v,S+.12,M,w)];d(A,.008,3),!a&&(g%2===0||c.branches<6)&&p(A[1],S-.57,.44,!0),!a&&c.branches===4&&p(A[2],S+2.13,.64,!0),a||p(A[2],S+.49,.66,!0),p(A[3],S-.28,.86,!0);let P=h?.96:.7+.18*x;om(A[3],e,c.flower*P,c.radius*P,S,!1,a,o)}}function am(n,t,e){let i=n.waterfallShape==="Multnomah";if(!i&&n.waterfallShape!=="Latourell")return;let r=-.72,{cos:o,sin:s,PI:a}=Math;function c(l,d,p,m,b,y=0){t(l,d,p,y,b),t(l,p,m,y,b)}function u(l,d,p,m,b){let y=e?3:9,g=(x,S)=>{let v=x/y,M=S%6*a/3+.18*o(b),_=m*(1+.07*s(b+x*5)+.05*s(M*2+b));return[l+_*o(M)+.036*s(b+v*5)+.06*(l-r)*v,-.7+v*(p+.7)+.034*s(M+b),d+_*s(M)+.052*s(v*7+b)]};for(let x=0;x<6;x++){for(let S=0;S<y;S++)c(g(S,x),g(S+1,x),g(S+1,x+1),g(S,x+1),.84+.16*o(b+S*.8));t(g(y,x+1),g(y,x),[l+.06*(l-r),p,d],0,1.12)}}for(let l=-18;l<=18;l++){let d=l*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=s(l*52.8),b=6.1+.18*m+p*(1.16+.98*o(l*.93)),y=-3+.23*s(d*3.7);if(u(r+d,i&&p<.1?Math.min(y,-3.34):y,b,.21,l*11.4),!i){let g=.44+.23*m+p*(2.53+1.59*o(d*2.17));u(r+d,-2.58+.13*m,g,.22,l*3.47)}}if(!i)return;for(let l=-10;l<=10;l++){let d=l*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*o(l*2));for(let b=0;b<3;b++)u(r+d,-2.67+b*.48+p*.24,m,.36,l*7+b);p>.45&&u(r+d,-.78,m+.13,.45,l)}function f(l,d,p,m,b,y,g=0){let x=[r+l,p,b],S=[r+d,p+g,b],v=[r+d,m+g,b],M=[r+l,m,b],_=([w,A])=>[w,A,b-y];c(x,S,v,M,1.46,6),c(_(M),_(v),_(S),_(x),1.33,6);for(let[w,A]of[[x,M],[M,v],[v,S],[S,x]])c(w,A,_(A),_(w),1.33,6)}let h=l=>2.24-.26*l*l;for(let l=-20;l<20;l++){let d=l/10;f(d,d+.1,h(d),h(d)+.14,-.46,.38,h(d+.1)-h(d))}f(-2.92,2.92,2.38,2.48,-.44,.42);for(let l of[-.44,-.81]){f(-2.92,2.92,2.67,2.71,l,.05);for(let d=-13;d<=13;d++){let p=d*.216;f(p-.019,p+.019,2.48,2.68,l,.05),d%2===0&&Math.abs(d)<10&&f(p-.036,p+.036,h(p)+.09,2.39,l-.03,.06)}}}var mc=(n,t,e,i,r,o,s=!1)=>({group:n,glass:t,chrome:e,paper:i,bar:r,ink:o,stripes:s}),dc=mc.bind(null,"Early desktops"),nn=mc.bind(null,"Windows"),lo=mc.bind(null,"Macintosh"),Js=(n,t,e,i,r)=>mc("Workstations",n,t,e,i,r),yi="#000",Ee="#fff",il="#000080",pc=192/255*100,Ks=[220,240,0,0,100,100,0,0],cm=[210,215,0,0,100,100,0,0],lm="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",a5="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",hm="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",um={"Amiga Workbench":dc([210,33,100,0,100,100,0,0],"workbench",33,Ee,"#0055aa",!0),"Atari ST":dc([150,140,0,0,100,100,0,0],"gem",100,Ee,yi,!0),"GEOS 64":dc([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",yi,!0),"PC/GEOS":dc([185,187,7,0,100,100,0,0],"motif",78,"#00676b",Ee,!0),"Windows 1.0":nn([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",Ee),"Windows 2.0":nn([227,240,0,0,100,100,0,0],"win2",100,yi,Ee),"Windows 3.0":nn(Ks,"win3",76,"#000080",Ee),"Windows 3.1":nn(Ks,"win3",pc,il,Ee),"Windows 3.11":nn(Ks,"win3",pc,il,Ee),"Windows 3.11 Rainy Day":nn([204,215,24,0,100,100,0,0],"win3",75,"#40566d",Ee),"Windows 3.11 Hot Dog":nn([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":nn([180,189,31,0,100,100,0,0],"win3",76,"#005b61",Ee),"Windows NT 3.51":nn([182,186,11,0,100,100,0,0],"win3",76,"#004f58",Ee),"Windows 95":nn(Ks,"classic",pc,il,Ee),"Windows NT 4.0":nn(Ks,"classic",pc,il,Ee),"Windows 98":nn(Ks,"classic",pc,"linear-gradient(90deg,#000080,#1084d0)",Ee),"Windows 2000":nn([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",Ee),"Windows Me":nn([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",Ee),"Windows XP":nn([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",Ee),"Windows XP Olive":nn([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",Ee),"Windows Vista":nn([194,209,36,42,91,81,16,8],"aero",90,hm+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":nn([210,207,45,45,95,84,14,7],"aero",92,hm+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":nn([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",yi),"Windows 10":nn([213,207,0,0,25,100,0,0],"fluent",97,Ee,yi),"Windows 11":nn([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",Ee),"Mac System 1":lo(cm,"system",100,Ee,yi,!0),"Mac System 6":lo(cm,"system",100,Ee,yi,!0),"Mac System 7":lo([226,226,3,0,100,100,0,0],"system",92,"#ddd",yi,!0),"Mac OS 8":lo([235,240,0,0,100,100,0,0],"platinum",87,lm,yi,!0),"Mac OS 9 Platinum":lo([234,238,0,0,100,100,0,0],"platinum",87,lm,yi,!0),"Mac OS X Aqua":lo([215,213,12,12,95,98,5,10],"aqua",96,a5,"#121516",!0),"Mac OS X Brushed":lo([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":lo([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",Ee),"DOS ASCII":dc([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:Js([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",Ee),"Solaris OpenWindows":Js([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",yi),"Sun NeWS":Js([211,210,0,0,100,100,0,0],"news",96,Ee,yi),"OSF/Motif":Js([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",Ee),NeXTSTEP:Js([210,210,0,0,100,100,0,0],"nextstep",67,yi,Ee),"SGI IRIX":Js([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":mc("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",Ee)},c5=Object.keys(um);var fm=Object.fromEntries(c5.map(n=>[n,um[n].glass]));var of=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],yL=qt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var dm=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],SL=qt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var TL=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...dm,"Travertine","Rose granite","Malachite","Blue agate","Rippled sand"];var PL=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...of],EL=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...of,"Retro","Medieval","Film"],rl=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon","Lake cliff"];var l5=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],CL=["Stick",...l5];var h5=["A","B","C","D"],u5={rate:["Rate",.01,12,.01,"Hz"],depth:["Depth",0,100,.1,"%"],phase:["Phase",0,360,1,"\xB0"],division:["Beats per cycle",.25,32,.25,""],attack:["Attack",.01,8,.01,"s"],decay:["Decay",.01,8,.01,"s"],sustain:["Sustain",0,100,1,"%"],hold:["Sustain time",0,16,.01,"s"],release:["Release",.01,8,.01,"s"]},RL=new Set(["tempo",...h5.flatMap(n=>Object.keys(u5).map(t=>t+n))]);var f5={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...fm},LL=Object.keys(f5);var pm=27,d5=(n,t)=>n.basin*.5*(.73+t*.064)+Math.max(0,t-6)**1.34;function mm(n){let t=rl.indexOf(n.region),e=Pr(n),i=Tu(n),r=Math.round(n.terrainSeed)*Math.PI*(3-Math.sqrt(5));return function(s,a){let c=d5(n,a),u=Math.sin(s)*c,f=Math.cos(s)*c+(n.basin-24)*.5;if(e&&Math.abs(u-Pt)<e.width+1.2&&f>e.start-1.2&&f<e.end+1.2)return[u,-n.depth-.02,f];let h=Math.sin(.43*u+.19*f+r)+Math.cos(.52*f-.17*u)+Math.sin(.25*u+Math.cos(.78*f)),l=.24*Math.sin(2.56*u+.92*f)*Math.cos(f*2.45),d=.62*Math.sin(.16*u+Math.cos(.11*f)+r)+.36*Math.cos(.26*f+.2*u-r),p=Math.max(0,a-5)*(n.cityTowers>0?Math.max(0,1-n.cityLift/9):1),m=Math.min(1.2,(a-2.35)*.88)+h*.31+l,b=Math.abs(Math.sin(u*.54+f*.18+.69*h)),y=p*(.54+d*.35+.073*b),g=Math.sin(4.3*y+.49*h)*.14,x=p*(.29+d*.19)+.38*Math.sin(.59*u+.26*f+d),S=p*(.58+.21*d)+.43*h,v=2.6*Math.floor(S/2.6)+.24*(S%2.6),M=t===13?v+b*.22:t===11?x:y+g+(b-.5)*.83,_=a===0?-n.depth-.02:m+M*Math.min(1,p*.33);if(i&&a>4){let w=Math.max(0,-Math.cos(s)),A=Math.min(1,Math.max(0,(a-8-4*w)/5)),P=Math.min(_,1+.4*h+p*.55*w);return[u,P+(-1.6-P)*A*A*(3-2*A),f]}return[u,_,f]}}var sf=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]],gm=.035;function bm(n,t,e,i,r,o,s,a,c,u,f){let{floor:h,hypot:l,max:d,min:p,sin:m,cos:b}=Math,y=[],g=[],x=(B,F,O)=>{let V=m(B*127.1+F*311.7+O*74.7+a*53.3)*43758.5453;return V-h(V)},S=t-r,v=t+1.02*r*b(s),M=u(e),_=i*M,w=Math.tan(s)*M,A=1/l(1,w),P=w*A,E=.4+.12*x(0,0,1),T=Math.PI*x(0,0,2),C=_*(x(0,0,3)-.5),R=o*(x(0,0,4)-.5),L=.15+.6*x(0,0,5);function k(B,F,O){let V=1.04-.07*(O-S)/(v-S),Y=e+F*V,J=[(n*M+B*V*A+w*(O-t))/u(Y),O-B*V*P,Y];return y.push(J),J}function I(B,F){let O=E*(B+F/2+.52*(x(B,F,6)-.5)),V=E*(F*.866+.52*(x(B,F,7)-.5));return[O*b(T)-V*m(T),O*m(T)+V*b(T)]}let D=new Map,N=Math.ceil(1.6*(_+o)/E);for(let B=-N;B<=N;B++)for(let F=-N;F<=N;F++){let[O,V]=I(B,F),Y=d(Math.abs(O)/_,Math.abs(V)/o);if(Y>1)continue;let $=v-L*l(O-C,V-R)-.7*x(B,F,8)**2;Y>.6&&x(B,F,9)<.3&&($-=v*(.05+.4*x(B,F,10)**2));let J=x(B,F,11)<.2?1.2:.25;D.set(`${B},${F}`,{u:O,w:V,top:$,tu:J*(x(B,F,12)-.5),tw:J*(x(B,F,13)-.5),tone:c*(.86+.28*x(B,F,14))})}for(let[B,F]of D){let[O=0,V=0]=B.split(",").map(Number),{u:Y,w:$,top:J,tone:ct}=F,yt=sf.map(([H,X])=>D.get(`${O+H},${V+X}`)),xt=sf.map(([H,X],tt)=>{let[Q,ot]=sf[(tt+1)%6],_t=I(O+H,V+X),bt=I(O+Q,V+ot);return[(Y+_t[0]+bt[0])/3,($+_t[1]+bt[1])/3]}),Ct=(H,X)=>{let[tt,Q]=xt[X];return H?H.top+H.tu*(tt-H.u)+H.tw*(Q-H.w):S},zt=yt.map((H,X)=>[X,(X+5)%6].some(tt=>Ct(F,tt)>Ct(H,tt)-gm)),nt=(H,X,tt)=>{let[Q,ot]=xt[H];return k(Q+(Y-Q)*tt,ot+($-ot)*tt,X)},gt=f?0:gm,U=xt.map((H,X)=>nt(X,Ct(F,X),zt[X]&&zt[(X+1)%6]?2.4*gt/E:0)),G=k(Y,$,J),W=[],et=1+1.6*x(O,V,15);for(let H=J-et*(.4+x(O,V,16)),X=17;!f&&H>0;X++)W.unshift(H),H-=et*(.6+.8*x(O,V,X));for(let H=0;H<6;H++){let X=(H+5)%6,tt=ct*(zt[H]?1.1:.7);if(g.push([G,U[H],U[X],[ct*1.05,tt,tt]]),!zt[H])continue;let Q=yt[H],ot=Lt=>p(Ct(Q,Lt),Ct(F,Lt)-gt)-.15,_t=d(ot(H),ot(X)),bt=(Lt,Gt)=>{let Et=(Ft,it,at)=>{let ft=Ct(yt[Gt],Lt)>Ft,z=Q&&Ft<Ct(Q,Lt)+.1?.6:1;return{p:nt(Lt,Ft,ft?0:it),tone:ct*(ft?.5:1.08)*z*at}};return[Et(ot(Lt),0,1),...W.filter(Ft=>Ft>_t+.08).flatMap(Ft=>[Et(Ft-.07,0,1),Et(Ft,.07,.45),Et(Ft+.03,0,1)]),Et(Ct(F,Lt)-gt,0,1),...f?[]:[{p:U[Lt],tone:ct*1.2}]]},St=bt(X,X),Bt=bt(H,(H+1)%6);for(let Lt=1;Lt<St.length;Lt++){let Gt=St[Lt-1],Et=St[Lt],Ft=Bt[Lt],it=Bt[Lt-1];g.push([Gt.p,Et.p,Ft.p,[Gt.tone,Et.tone,Ft.tone]],[Gt.p,Ft.p,it.p,[Gt.tone,Ft.tone,it.tone]])}}}return{points:y,faces:g}}var{sin:ti,cos:xi,PI:ym}=Math;function xm(n,t,e){let i=n.region==="Cavern",r=n.shelter==="Deep cave"||i&&n.shelter==="Landscape",o=r||n.shelter==="Rock shelter";if(!i&&!o)return;function s(l,d,p,m){let b=Array.from({length:l+1},(y,g)=>p(g/l,0));for(let y=1;y<=d;y++){let g=b.map((x,S)=>p(S/l,y/d));for(let x=0;x<l;x++)t(b[x],g[x],b[x+1],6,m),t(b[x+1],g[x],g[x+1],6,m);b=g}}if(i){let l=e?54:104,d=e?42:82,p=(m,b,y)=>{let g=ym*m,x=-4.4+b*14.1+ti(g*5.4)*.51+xi(g*13+b*8)*.11,S=.42*xi(9*g+.21*x)+.19*ti(g*24+x*.77)+.09*xi(41*g-1.8*x),v=.43*ti(x*1.47+4*g)+.18*xi(x*2.62-11*g)+.09*ti(x*4.3+29*g),M=S+v,_=6.74+.45*ti(b*7)+M*.61+y*2.5,w=9.25*n.caveHeight+1.24+.49*xi(8*b)+M+.23*ti(13*b+6*g)+y*2.5;return[-.52+xi(g)*_+.21*ti(x),-1.55+ti(g)*w,x]};s(l,d,(m,b)=>p(m,b,0),.77),s(l,d,(m,b)=>p(1-m,b,1),.86),s(l,5,(m,b)=>p(1-m,0,b),.7),s(l,5,(m,b)=>p(m,1,b),.79)}if(!o)return;let{x:a,y:c,z:u}=xn,f=(l,d)=>{let p=2*d-1,m=ym*(l-.5),b=Math.sqrt(Math.max(0,1-p*p)),g=(r?2.36:2.03)*b*(1+.036*xi(18*d)+.033*ti(34*d)),x=a-2.94+.14*xi(9*d),S=.09*ti(21*d+4*m)+.065*xi(47*d-9*m)+.034*ti(67*d+3*m),v=1.59+g+S,M=3.77+.35*(n.caveHeight-1)+.18*xi(7*d)+S,_=ti(m)*(.65+.08*xi(d*33))-.63*Math.min(0,ti(m))**2*(1-b),w=1-xi(m);return[x+xi(m)*v,c+M+_+w*(ti(m)>0?2.65:-1.75),u-.45+p*(r?2.26:1.96)]},h=e?22:44;s(h,e?30:64,(l,d)=>f(1-l,d),.74);for(let l of[0,1]){let d=[a-2.94,c+3.28,u-.45+(2*l-1)*(r?2.26:1.96)];for(let p=0;p<h;p++)t(d,f((p+l)/h,l),f((p+1-l)/h,l),6,.73)}}function rr(n,t,e){let i=Math.imul(n,374761393)+Math.imul(t,668265263)+Math.imul(e,1440662683);return i=Math.imul(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}var gc=.132,bc=.06,ho=Math.cos(.31),uo=Math.sin(.31),Mm=5;function yc(n){let t=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2])||1;n[0]/=t,n[1]/=t,n[2]/=t}function af(n){let t=new Float32Array(1600),e=new Float32Array(1600);for(let r=0;r<1600;r++){let o=r/50-8,s=o/1.9+.3*Math.sin(1.7*o+n%7),a=Math.floor(s),c=s-a;t[r]=(.45+.75*rr(a,21,n))*(c<.9?(c/.9)**1.5:(1-c)*10)-.3,e[r]=.45+(a&1)*.85+.35*rr(a,22,n)}let i=r=>Math.max(0,Math.min(1599,Math.floor((r+8)*50)));return{out:r=>t[i(r)],pale:r=>e[i(r)]}}function Sm(n,t,e,i,r,o,s,a,c,u,f,h,l=m=>m,d=()=>0,p=e[1]){let m=(it,at,ft)=>{let z=(it*ho-ft*uo)*r,q=(it*uo+ft*ho)*r;return[z,at*r+gc*z+bc*q,q]},b=(it,at,ft)=>{let z=(it*ho-ft*uo)*r,q=(it*uo+ft*ho)*r;return t(z,at*r+gc*z+bc*q,q)},y=([it,at,ft])=>[(it*ho+ft*uo)/r,(at-gc*it-bc*ft)/r,(ft*ho-it*uo)/r],g=[1/0,1/0,1/0],x=[-1/0,-1/0,-1/0];for(let it=0;it<8;it++){let at=y([it&1?i[0]:e[0],it&2?i[1]:e[1],it&4?i[2]:e[2]]);for(let ft=0;ft<3;ft++)g[ft]=Math.min(g[ft],at[ft]),x[ft]=Math.max(x[ft],at[ft])}let[S,v,M]=g.map(it=>2*Math.floor(it/2)),_=Math.ceil((x[0]-S)/o)+1,w=Math.ceil((x[1]-v)/o)+1,A=Math.ceil((x[2]-M)/o)+1,P=it=>2*Math.max(1,Math.round(it/r/2)),E=[],T=-P(8);for(let it=T,at=0;it<v+w*o;at++){let ft=at%2&&rr(at,11,s)>.3?.19+.11*rr(at,13,s):0,z=P(at%2?.3:.3+.8*rr(at,12,s)),q={seam:ft,tone:(at%2?.84:.9)+.16*rr(at,16,s)};for(let j=0;j<z;j++)E.push(q);it+=z}let C=[a,.45*a,a],R=[S,v,M].map((it,at)=>Math.floor(it*r/C[at])-1),[L,k,I]=[_,w,A].map((it,at)=>Math.ceil(it*o*r/C[at])+4),D=new Float32Array(L*k*I*7),N=.2,B=(it,at,ft)=>b(it/r,at/r,ft/r),F=(it,at,ft)=>{let z=[B(it+N,at,ft)-B(it-N,at,ft),B(it,at+N,ft)-B(it,at-N,ft),B(it,at,ft+N)-B(it,at,ft-N)];return yc(z),z};for(let it=0,at=0;it<I;it++)for(let ft=0;ft<k;ft++)for(let z=0;z<L;z++,at+=7){let q=vt=>rr(z+R[0]+vt,ft+R[1],it+R[2]+s),j=(z+R[0]+.15+.7*q(0))*C[0],Z=(ft+R[1]+.15+.7*q(311))*C[1],rt=(it+R[2]+.15+.7*q(733))*C[2],dt=B(j,Z,rt);if(dt>-.19*a||dt<-1.2*a){D[at]=1/0;continue}let ht=F(j,Z,rt),lt=dt*ht[0],pt=dt*ht[1],Tt=dt*ht[2],At=F(j-lt,Z-pt,rt-Tt);At[0]+=.8*(q(1511)-.5),At[1]+=.8*(q(1789)-.5),At[2]+=.8*(q(1999)-.5),yc(At),D.set([j,Z,rt,At[0]*lt+At[1]*pt+At[2]*Tt+.38*q(1201)**3+.04,...At],at)}let O=.42,V=new Int32Array(_*w*A);function Y(it,at,ft,z){let q=S+(it+.5)*o,j=v+(at+.5)*o,Z=M+(ft+.5)*o,rt=b(q,j,Z);if(rt<-O||rt>u)return rt;let dt=q*r,ht=j*r,lt=Z*r,pt=Math.floor(dt/C[0])-R[0],Tt=Math.floor(ht/C[1])-R[1],At=Math.floor(lt/C[2])-R[2],vt=1/0,Nt=-1;for(let ce=At-1;ce<=At+1;ce++)for(let he=Tt-1;he<=Tt+1;he++)for(let Ne=pt-1;Ne<=pt+1;Ne++){let Be=7*(Ne+L*(he+k*ce)),Le=dt-D[Be],Ze=ht-D[Be+1],An=lt-D[Be+2],We=Le*Le+Mm*Ze*Ze+An*An;We<vt&&(vt=We,Nt=Be)}if(Nt<0)return rt;let kt=dt*ho-lt*uo,Ut=d(kt,ht+gc*kt+bc*(dt*uo+lt*ho)),Jt=D[Nt+3]+D[Nt+4]*(dt-D[Nt])+D[Nt+5]*(ht-D[Nt+1])+D[Nt+6]*(lt-D[Nt+2])+E[Math.floor(j)-T].seam*(1-Ut),Wt=(c+(O-c)*Math.max(0,D[Nt+6])**4)*(1-.5*Ut);return Jt<rt-u||Jt>rt+Wt?Jt<rt?rt-u:rt+Wt:(V[z]=Nt+1,Jt)}let $=new Float32Array(_*w*A),J=Math.max(2,Math.round(.6/r/o)),ct=.5+.87*J*o*r,yt=Math.ceil(_/J),xt=Math.ceil(w/J),Ct=Math.ceil(A/J),zt=new Float32Array(yt*xt*Ct),nt=it=>Math.abs(zt[it]+.25)>ct;for(let it=0,at=0;it<Ct;it++)for(let ft=0;ft<xt;ft++)for(let z=0;z<yt;z++,at++)zt[at]=b(S+(z+.5)*J*o,v+(ft+.5)*J*o,M+(it+.5)*J*o);let gt=[];for(let it=0,at=0;it<Ct;it++)for(let ft=0;ft<xt;ft++)for(let z=0;z<yt;z++,at++){let q=zt[at],j=(pt,Tt)=>pt&&zt[Tt]<0!=q<0&&nt(Tt),Z=nt(at)&&!j(z>0,at-1)&&!j(z<yt-1,at+1)&&!j(ft>0,at-yt)&&!j(ft<xt-1,at+yt)&&!j(it>0,at-yt*xt)&&!j(it<Ct-1,at+yt*xt),rt=z*J,dt=ft*J,ht=it*J,lt=Math.min(_,rt+J);Z||gt.push([rt,dt,ht]);for(let pt=ht;pt<Math.min(A,ht+J);pt++)for(let Tt=dt;Tt<Math.min(w,dt+J);Tt++){let At=_*(Tt+w*pt);if(Z)$.fill(q,At+rt,At+lt);else for(let vt=rt;vt<lt;vt++)$[At+vt]=Y(vt,Tt,pt,At+vt)}}let U=new Int32Array($.length),G=[1,_,_*w],W=o*r,et=[0,1,_,_+1,_*w,_*w+1,_*w+_,_*w+_+1],H=[],X=[],tt=new Float64Array(48),Q=(it,at,ft,z)=>{let q=E[Math.floor(v+(ft+.5)*o)-T]!==E[Math.floor(v+(ft+1.5)*o)-T],j=(S+(at+.5)*o)*r,Z=(v+(ft+.5)*o)*r,rt=(M+(z+.5)*o)*r,dt=0,ht=0,lt=0,pt=0,Tt=0;for(let Nt=0;Nt<8;Nt++)for(let kt=0;kt<3;kt++){let Ut=Nt|1<<kt;if(Ut===Nt)continue;let Jt=$[it+et[Nt]],Wt=$[it+et[Ut]];if(Jt<0==Wt<0)continue;let ce=[(Nt&1)*W,(Nt>>1&1)*W,(Nt>>2)*W],he=Wt<0,Ne=V[it+et[he?Ut:Nt]]-1,Be=V[it+et[he?Nt:Ut]]-1,Le=he?Wt:Jt,Ze=he?Jt:Wt,An=he?-W:W,We=Le/(Le-Ze);if(Ne>=0&&Be>=0){let Rn=1,dn=[0,0,0];if(Ne!==Be){let pn=0;for(let On=0;On<3;On++){let Nc=On===1?Mm:1,Ma=D[Ne+On],Sa=D[Be+On];dn[On]=Nc*(Sa-Ma),pn+=Nc*(Sa-Ma)*((On?On===1?Z:rt:j)+ce[On]+(On===kt&&he?W:0)-(Ma+Sa)/2)}Rn=Math.max(0,Math.min(1,-pn/(dn[kt]*An||1))),yc(dn)}else q&&kt===1&&(Rn=.5,dn[1]=1);let Ni=-Le/(D[Ne+4+kt]*An),_o=1+Ze/(D[Be+4+kt]*-An),lr=Ne;if(Ni>=0&&Ni<=Rn?We=Ni:_o>Rn&&_o<=1?(We=_o,lr=Be):(We=Rn,lr=-1),lr>=0)for(let pn=0;pn<3;pn++)dn[pn]=D[lr+4+pn];ce[kt]+=(he?1-We:We)*W;for(let pn=0;pn<3;pn++)tt[4*Tt+pn]=dn[pn];tt[4*Tt+++3]=dn[0]*ce[0]+dn[1]*ce[1]+dn[2]*ce[2]}else ce[kt]+=(he?1-We:We)*W;ht+=ce[0],lt+=ce[1],pt+=ce[2],dt++}ht/=dt,lt/=dt,pt/=dt;for(let Nt=0;Nt<6;Nt++)for(let kt=0;kt<4*Tt;kt+=4){let Ut=tt[kt+3]-tt[kt]*ht-tt[kt+1]*lt-tt[kt+2]*pt;ht+=Ut*tt[kt],lt+=Ut*tt[kt+1],pt+=Ut*tt[kt+2]}let At=(Nt,kt)=>(kt+Math.max(0,Math.min(W,Nt)))/r;U[it]=X.length/3+1,H.push(at&&ft&&z?it:-1);let vt=m(At(ht,j),At(lt,Z),At(pt,rt));X.push(vt[0],vt[1],vt[2])},ot=it=>{let at=$[it]<0;for(let ft=1;ft<8;ft++)if($[it+et[ft]]<0!==at)return!0;return!1};for(let[it,at,ft]of gt)for(let z=Math.max(0,ft-1);z<Math.min(A-1,ft+J);z++)for(let q=Math.max(0,at-1);q<Math.min(w-1,at+J);q++)for(let j=Math.max(0,it-1);j<Math.min(_-1,it+J);j++){let Z=j+_*(q+w*z);U[Z]||(ot(Z)?Q(Z,j,q,z):U[Z]=-1)}let _t=new Float64Array(X.length),bt=[],St=[];for(let it of H){if(it<0)continue;let at=$[it]<0;for(let ft=0;ft<3;ft++){if(at===$[it+G[ft]]<0)continue;let z=G[(ft+1)%3],q=G[(ft+2)%3],j=U[it]-1,Z=U[it-(at?z:q)]-1,rt=U[it-z-q]-1,dt=U[it-(at?q:z)]-1;if(Z<0||rt<0||dt<0)continue;let ht=3*j,lt=3*Z,pt=3*rt,Tt=3*dt,At=X[pt]-X[ht],vt=X[pt+1]-X[ht+1],Nt=X[pt+2]-X[ht+2],kt=X[Tt]-X[lt],Ut=X[Tt+1]-X[lt+1],Jt=X[Tt+2]-X[lt+2],Wt=[vt*Jt-Nt*Ut,Nt*kt-At*Jt,At*Ut-vt*kt];for(let ce of[ht,lt,pt,Tt])for(let he=0;he<3;he++)_t[ce+he]+=Wt[he];yc(Wt),bt.push(j,Z,rt,dt),St.push(Wt[0],Wt[1],Wt[2])}}let Bt=Int32Array.from({length:X.length/3},(it,at)=>at),Lt=new Int32Array(Bt.length),Gt=it=>{for(;Bt[it]!==it;)it=Bt[it]=Bt[Bt[it]];return it};for(let it=0;it<bt.length;it++)Bt[Gt(bt[it])]=Gt(bt[it-it%4]);for(let it=0;it<bt.length;it+=4)Lt[Gt(bt[it])]++;let{pale:Et}=af(s),Ft=[];for(let it=0;it<X.length;it+=3){let at=[X[it],X[it+1],X[it+2]],ft=at[1]<e[1],z=l(ft?[at[0],p,at[2]]:at);if(!z){Ft.push(void 0);continue}let q=[_t[it],_t[it+1],_t[it+2]];yc(q);let j=ht=>Math.max(0,Math.min(1,t(at[0]+ht*q[0],at[1]+ht*q[1],at[2]+ht*q[2])/(.85*ht))),Z=(at[1]-gc*at[0]-bc*at[2])/r,rt=E[Math.min(E.length-1,Math.floor(Z-.5*q[1])-T)],dt=Et(Z*r-.1*q[1])*(1+f*q[1])*rt.tone*(.2+.32*j(.4)+.58*j(1.2));Ft.push({at:z,n:q,shade:h+(1-h)*Math.max(.12,Math.min(2.6,dt)),low:ft})}for(let it=0;it<bt.length;it+=4){let at=Ft[bt[it]],ft=Ft[bt[it+1]],z=Ft[bt[it+2]],q=Ft[bt[it+3]];if(!at||!ft||!z||!q||at.low&&ft.low&&z.low&&q.low||Lt[Gt(bt[it])]<100)continue;let j=it/4*3,Z=[St[j],St[j+1],St[j+2]],rt=lt=>lt[0]*Z[0]+lt[1]*Z[1]+lt[2]*Z[2]>.95?lt:Z,dt=rt(at.n),ht=rt(z.n);n(at.at,ft.at,z.at,6,[at.shade,ft.shade,z.shade],dt,rt(ft.n),ht),n(at.at,z.at,q.at,6,[at.shade,z.shade,q.shade],dt,ht,rt(q.n))}}function vm(n,t,e,i,r,o){for(let C of[-1,1])t.push({x:-.78+7*C,y:1,rx:2,ry:2,tilt:0});let s=.3,a=-12,c=-1.5,u=76,f=50,h=C=>Float32Array.from({length:u*f},(R,L)=>C(a+L%u*s,c+Math.floor(L/u)*s)),l=C=>(R,L)=>{let k=Math.max(0,Math.min(u-1.01,(R-a)/s)),I=Math.max(0,Math.min(f-1.01,(L-c)/s)),D=Math.floor(k),N=Math.floor(I),B=k-D,F=I-N,O=D+u*N;return(C[O]*(1-B)+C[O+1]*B)*(1-F)+(C[O+u]*(1-B)+C[O+u+1]*B)*F},d=l(h((C,R)=>{let L=1/0;for(let k of t){let I=C-k.x,D=R-k.y,N=(I-k.tilt*D)/k.rx,B=(D+k.tilt*I)/k.ry,F=(Math.sqrt(Math.sqrt(N*N*N*N+B*B*B*B))-1)*Math.min(k.rx,k.ry);L=Math.min(L,F)}return L})),p=h((C,R)=>{let L=(C+.78)/6.8,k=Math.max(0,R-1.35)/8,I=Math.hypot(L,k),D=(I<1?-.25:.25)/(Math.hypot(L/6.8,k/8)||1),N=Math.abs(I-1)*7.3-1.4;for(let B=0;B<14;B++)N=Math.min(N,d(C+B*D*L/6.8,R+B*D*k/8));return N}),m=C=>{let R=[];return C.forEach((L,k)=>{let I=k%u,D=Math.floor(k/u),N=I+1<u?C[k+1]:L,B=D+1<f?C[k+u]:L;L<0!=N<0&&R.push(I+L/(L-N),D),L<0!=B<0&&R.push(I,D+L/(L-B))}),C.map((L,k)=>{let I=1/0;for(let D=0;D<R.length;D+=2)I=Math.min(I,(R[D]-k%u)**2+(R[D+1]-Math.floor(k/u))**2);return Math.sign(L)*s*Math.sqrt(I)})},b=.8,y=m(m(p).map(C=>C-b)),g=l(m(y.map(C=>C+2*b)).map(C=>C-b)),x=C=>er(n.opening,n.bankStart,C),S=Math.round(n.terrainSeed)*7919+5,v=af(S),M=new Float32Array(28).fill(3),_=x(2);for(let C=0;C<o.length;C+=24){if(Math.abs(o[C+2]-2)>.8||Math.abs(o[C])>12)continue;let R=Math.round(o[C])+13;for(let L=R-1;L<=R+1;L++)M[L]=Math.max(M[L],Math.min(4.6,o[C+1]+1))}let w=(C,R)=>{if(R>9)return-1;let L=Math.max(0,Math.min(26.9,C/_+13)),k=Math.floor(L);return M[k]+(M[k+1]-M[k])*(L-k)+.132*(C-(C<0?-6.5:6.5))-R},A=(C,R)=>Math.max(0,Math.min(1,4*w(C,R))),P=(C,R,L)=>{let k=C/x(L),I=(k+.78)/6.8,D=Math.max(0,R-1.35)/8,N=Math.sqrt(I*I+D*D),B=R-.132*C-.06*L,F=Math.floor(B/.8),O=rr(F,31,S),V=Math.max(0,Math.ceil((L+.5+1.2*O)/1.2))*(.55+.35*rr(F,32,S)),Y=g(k,Math.max(1.3,R))+.05+(N<1?V*Math.min(1,5-5*N,Math.max(0,R-2)/2.5):0),$=N<1?1:Math.max(0,Math.min(1,-Y/2)),J=w(C,R),ct=Math.max(0,Math.min(1,4*J)),yt=v.out(B)*(1-ct)+.5*ct,xt=L-1-(.45+yt+.15*Math.max(0,J))*$,Ct=-2.35-L,zt=Math.max(xt,Ct),nt=Math.max(0,Y+.5),gt=Math.max(0,zt+.5);return Math.sqrt(nt*nt+gt*gt)-.5+Math.min(0,Math.max(Y,zt)+.5)},E=(C,R)=>Math.min(R,1.15+3*Math.max(0,C[1]-3)),T=Math.max(1,x(2.6));Sm((C,R,L,k,I,...D)=>{e(C,R,L,k,[E(C,I[0]),E(R,I[1]),E(L,I[2])],...D)},P,[-11*T,-.5,-3],[9.4*T,12.6,2.8],r?.3:.22,i?2:1,S,1.5,.1,0,.75,.25,([C,R,L])=>[C/x(L),R,L],A,-n.depth-.6)}var _m=101325,p5=qt({gasPressure:[_m,"Air pressure",.01,_m,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),YL={"Sea level":p5.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var m5=2501e3,g5=333500;var ZL=m5/g5;var wm=49,y5=168,x5=4,M5=4*x5,S5=M5+84;var v5=S5+8*wm*y5;var _5=4*wm,ek=v5+4*_5,w5=9.81;var nk={slow:1,x:0,z:0,half:1,speed:Math.sqrt(2*6.4*w5)};var $s=6.4;var pk=qt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var Nn=1,ae=2,$t=3,cf=4,lf=5,xc=6,Am=7,Tm=8,Ci=9,hf=10,Mc=11,uf=12,Xi=13,A5=14,T5=15,P5=16,E5=17,Pm={core:-.5,pane:-.42,wall:.03,ring:.09},Cm=F0(!1)[2].top+.22;function Em(n,t){return{x:zo+n*10.62,post:zo+n*9.17,z:-9.23-t*.91,high:10.75+.08*t,low:Cm+1.16}}function ff(n,t){let e=-n.depth-.4,i=$s-(n.riverEnabled?.15:.01),r=zo,[o,s,a]=F0(n.riverEnabled);function c(M,_,w,A,P,E=6){t(M,_,w,E,P),t(M,w,A,E,P)}function u(M,_,w,A,P,E,T,C=A,R=T){let L=[M-_,P,C],k=[M+_,P,C],I=[M+_,P,w],D=[M-_,P,w],N=[M-_,E,A],B=[M+_,E,A],F=[M+_,E,w],O=[M-_,E,w],V=P===e?4:6;c(L,k,B,N,T,V),c(k,I,F,B,T,V),c(I,D,O,F,T,V),c(D,L,N,O,T,V),c(N,B,F,O,R,V),P!==e&&c(L,D,I,k,T)}function f(M,_,w,A,P){for(let E of[.18,.44])u(M,_,w-.02,w+.02,A+E,A+E+.04,$t);for(let E=0;E<=P;E++)u(M-_+2*_*E/P,.023,w-.025,w+.025,A,A+.48,$t)}function h(M,_,w,A,P=12,E="y"){function T(C,[R,L]){let k=2*C*Math.PI/P,I=L*Math.cos(k),D=L*Math.sin(k);return E==="y"?[M+I,_+R,w+D]:[M+R,_-I,w+D]}for(let[C,R]of A.entries()){let L=A[C+1];if(!L)break;let k=R[2],I=T(0,R),D=T(0,L);for(let N=1;N<=P;N++){let B=T(N,L),F=T(N,R);R[1]===0?t(I,D,B,6,k):L[1]===0?t(I,D,F,6,k):c(I,D,B,F,k),I=F,D=B}}}function l(M,_,w,A,P,E,T,C=12){let R=(L,k,I)=>[M+E*Math.cos(2*L*Math.PI/C),k,I+E*Math.sin(2*L*Math.PI/C)];for(let L=0;L<C;L++)c(R(L,_,A),R(L,w,P),R(L+1,w,P),R(L+1,_,A),T)}function d(M){let{x:_,post:w}=Em(M,0),A=Cm;u(_,.42,-11.6,-8.67,A,A+.07,ae),u(_,.27,-11.42,-8.85,A+.07,A+.42,$t),u(_,.31,-11.46,-8.81,A+.42,A+.46,$t);for(let E=0;E<17;E++){let T=-11.32+E*.149;for(let C of[-1,1])u(_+C*.335,.065,T-.02,T+.02,A+.1,A+.4,$t)}for(let E of[-1,1])u(_+E*.2,.025,-11.34,-11.26,A+.46,A+.7,$t);h(_,A+.78,-11.3,[[-.36,0,$t],[-.36,.13,$t],[.36,.13,$t],[.36,0,$t]],10,"x");let P=[];for(let E=0;E<7;E++)P.push([E*.075,.115,ae],[E*.075+.045,.058,ae]);for(let E=0;E<3;E++){let{z:T,high:C,low:R}=Em(M,E);u(w,.29,T-.087,T+.087,C-.13,C+.05,$t),h(_,A+.46,T,[[0,.1,$t],[.05,.1,$t],[.05,0,$t]],8),h(_,A+.52,T,[...P,[.53,.05,ae]],8),h(_,A+1.05,T,[[0,.05,Ci],[.09,.05,Ci],[.12,.075,Ci],[.16,.075,Ci],[.16,0,Ci]],8);for(let L=0;L<4;L++){let k=.05+L*.032,I=C+(R-C)*k-4*(.33+.09*E)*k*(1-k);h(w+(_-w)*k,I-.012,T,[[0,0,ae],[0,.062,ae],[.024,.062,ae],[.024,0,ae]],7)}}}u(r,4.08,-11,n.riverEnabled?-3.38:-3.26,e,i,ae);for(let M of[-1,1]){let _=r+M*4.17;u(_,.59,-9,-2.86,e,7.62,ae,-1.7),u(_,.7,-8.8,-2.74,7.62,7.86,ae),u(_,.5,-5.2,-2.94,7.86,8.26,ae),u(_,.36,-5,-3.1,8.26,8.62,ae),u(_,.44,-5.1,-3.02,8.62,8.72,Mc);let w=r+M*6.26;u(w,1.67,-12,-3.94,e,6.92,ae,-2.9),u(w,1.75,-9.8,-3.2,6.92,7.16,ae),f(w,1.63,-3.32,7.16,6);for(let A of[-1,0,1])u(w+A*1.5,.19,-4.1,-3.3,e,6.92,ae,-1.7);for(let A of[-1,1]){let P=w+A*.75,E=T=>-3.72+.82*(6.92-T)/(6.92-e);l(P,e,6.9,E(e),E(6.9),.36,E5,16);for(let T=.6;T<6.9;T+=1.05)h(P,T,E(T),[[-.07,.35,$t],[-.07,.43,$t],[.07,.43,$t],[.07,.35,$t]],16)}for(let[A,P,E,T]of xu(n.riverEnabled)){let C=r+M*A;u(C,.038,E-.76,E+.034,P+.14*T,P+.19*T,$t),h(C,P,E,[[-.08*T,0,Am],[-.06*T,.087*T,Am],[.04*T,.1*T,ae],[.04*T,.193*T,$t],[.077*T,.193*T,$t],[.16*T,.053*T,$t],[.16*T,0,$t]])}}let p=D0(n.riverEnabled);for(let M=-1;M<=1;M++){let _=r+M*2.4;u(_,1.18,-4.57,-4.15,p-.52,p,xc);for(let w of[-.52,-.063])u(_,1.19,-4.23,-3.87,p+w,p+w+.063,$t);for(let w=0;w<6;w++){let A=_-1.14+.38*(w+w%2),P=A+(w%2?-.38:.38),E=p-.46,T=p-.06;c([A-.04,E,-3.92],[A+.04,E,-3.92],[P+.04,T,-3.92],[P-.04,T,-3.92],Ci);for(let C of[-1,1]){let R=A+C*.04,L=P+C*.04,k=C===-1?-4.15:-3.92,I=C===-1?-3.92:-4.15;c([R,E,k],[R,E,I],[L,T,I],[L,T,k],$t)}(w%2===0||w===5)&&u(A,.072,-3.96,-3.88,E-.025,E+.051,$t),w%2===0&&u(P,.072,-3.96,-3.88,T-.051,T+.025,$t)}u(_,.518,-4.6,-3.9,p+.25,p+.343,$t);for(let w of[-.394,.394])u(_+w,.079,-4.396,-4.1,p+.343,p+.703,$t,-3.999),u(_+w,.088,-4.41,-4.091,p+.703,p+.735,Ci);h(_,p+.583,-4.25,[[-.534,0,Ci],[-.534,.072,$t],[-.301,.072,$t],[-.301,.223,Ci],[-.254,.223,$t],[-.254,.145,T5],[.254,.145,$t],[.254,.223,Ci],[.301,.223,$t],[.301,.072,$t],[.534,.072,Ci],[.534,0,Ci]],12,"x")}for(let M of[-1,1])u(r+M*1.2,.11,-8.8,-3.89,i,p,ae);u(r,4.59,-9,-3.55,p,p+.25,ae),f(r,3.62,-3.62,p+.25,13);function m(M,_,w,A){let P=(T,C,R)=>[M+A*T+w*R,C,_-w*T+A*R];function E(T,C,R,L,k,I,D){c(P(T-C,k,L),P(T+C,k,L),P(T+C,I,L),P(T-C,I,L),D),c(P(T+C,k,L),P(T+C,k,R),P(T+C,I,R),P(T+C,I,L),D),c(P(T-C,k,R),P(T-C,k,L),P(T-C,I,L),P(T-C,I,R),D),c(P(T-C,I,L),P(T+C,I,L),P(T+C,I,R),P(T-C,I,R),D),c(P(T-C,k,R),P(T+C,k,R),P(T+C,k,L),P(T-C,k,L),D)}return{at:P,slab:E}}function b(M,_,w,A,P,E,T=.16){let{pitch:C,bottom:R,top:L}=P,{core:k,pane:I,wall:D,ring:N}=Pm,{at:B,slab:F}=m(M,_,w,A),O=C*.37,V=R+.28,Y=L-.26,$=Math.min(.84*O,(Y-V)*.3),J=P===o?14:8,ct=(xt,Ct=0)=>Y-$*(1-Math.sqrt(1-xt*xt))+Ct,yt=P===o?.36:.17;for(let xt=0;xt<=E;xt++){if(P===s&&A>0&&xt>0&&xt<E-1)continue;let Ct=(xt-E/2)*C,zt=xt===0||xt===E,nt=zt?T:C*.09,gt=zt?Ct+Math.sign(Ct)*(T-.16):Ct,U=P===o?L+.56:L-.1;if(F(gt,nt,k,yt,R+.092,U,Nn),F(gt,nt+.05,k,yt+.05,U,U+.1,ae),xt===E)break;let G=Ct+C*.5,W=(Q,ot,_t)=>B(G+Q,ot,_t),et=Y-$,H=W(0,V,I);t(H,W(O,V,I),W(O,et,I),6,cf),t(H,W(-O,et,I),W(-O,V,I),6,cf);let X=(Q,ot,_t,bt,St,Bt,Lt)=>c(W(Q,_t,St),W(ot,_t,Bt),W(ot,bt,Bt),W(Q,bt,St),Lt);X(-O,O,R,V,D,D,Nn),X(-C*.5,-O,R,L,D,D,Nn),X(O,C*.5,R,L,D,D,Nn),X(-O,-O,V,et,D,I,Nn),X(O,O,V,et,I,D,Nn);let tt=C*.075;for(let Q=0;Q<J;Q++){let ot=-Math.cos(Math.PI*Q/J),_t=-Math.cos(Math.PI*(Q+1)/J),bt=O*ot,St=O*_t,Bt=(Lt,Gt,Et,Ft)=>c(W(bt,ct(ot,Lt),Et),W(St,ct(_t,Lt),Et),W(St,ct(_t,Gt),Et),W(bt,ct(ot,Gt),Et),Ft);t(H,W(St,ct(_t),I),W(bt,ct(ot),I),6,cf),Bt(0,tt,N,ae),c(W(bt,ct(ot),I),W(St,ct(_t),I),W(St,ct(_t),N),W(bt,ct(ot),N),ae),c(W(bt,ct(ot,tt),N),W(St,ct(_t,tt),N),W(St,ct(_t,tt),D),W(bt,ct(ot,tt),D),ae),c(W(bt,ct(ot,tt),D),W(St,ct(_t,tt),D),W(St,L,D),W(bt,L,D),Nn)}F(G,C*.045,I,.15,Y-.05,Math.min(L,Y+.24),ae),F(G,O+.06,I,.16,V-.12,V,ae)}}function y(M,_,w=0){let{bays:A,pitch:P,z:E,bottom:T,top:C}=_,R=A*P*.5,{core:L}=Pm,k=w?.32:0,I=(N,B,F,O)=>u(M+w*k,R+N+k,-18.6-N,E+N,B,F,O),D=w?.25:.2;u(M+w*(k-D),R+k-D,-18.6-L,E+L,T,C,Nn),I(.2,T,T+.126,ae),I(.24,C,C+.135,ae),I(.24,C+.135,C+.22,Mc),b(M,E,0,1,_,A),_===o?b(M,-18.6,0,-1,_,3,.4):b(M,-18.6,0,-1,_,A),w&&b(M+w*(R+.64),-13.16,w,0,_,11,.4)}function g(M,_,w,A){let P=A+.644,E=A+.162;u(M,w+.09,_-.878,_+.878,A,E,Mc);for(let T of[-1,1]){let C=M-w*T,R=M+w*T,L=_+T*.8;c([C,E,L],[R,E,L],[R,P,_],[C,P,_],A5),t([R,E,L],[R,E,_-T*.8],[R,P,_],6,$t)}u(M,w+.05,_-.065,_+.065,P-.039,P+.035,Mc)}function x(M,_,w,A){let P=_-(A?1.45:1.9),E=A?_+1.6:-7.2,T=A?11.38:7.16;A?u(M,1.6,P,E,e,11.2,Nn):(u(M,1.72,P-.05,E+.2,e,T+.3,ae,-5.6),u(M,1.32,P+.28,E-.28,T,11.2,Nn),C(M,E,0,1,T+.3),C(M+w*1.6,_,w,0,a.top+.22)),u(M,1.68,P-.08,E+.08,11.2,11.38,ae);for(let R of[-1,1])for(let L of[P+.26,E-.26])u(M+R*1.34,.26,L-.26,L+.26,T,11.72,Nn),u(M+R*1.34,.31,L-.31,L+.31,11.72,11.82,ae);u(M,1.3,P+.5,E-.45,11.38,11.9,Nn),u(M,1.37,P+.43,E-.38,11.9,12.02,ae),u(M,1.18,_-1.18,Math.max(_+1.18,E-.9),12.02,Za,ae);function C(R,L,k,I,D){let{at:N,slab:B}=m(R,L,k,I),F=1.08;c(N(-F,D,-.27),N(F,D,-.27),N(F,11.2,-.27),N(-F,11.2,-.27),uf);let O=F/2;for(let V=1;V<4;V++)B(V*O-F,.11,-.28,-.05,D,11.2,Nn);B(0,F,-.28,-.02,D-.02,D+.16,ae)}}function S(M){u(M,.44,-8.05-.5,-8.05+.7,e,a.bottom,ae,-5.9),u(M,.4,-8.05-.45,-8.05+.6,a.bottom,10.3,Nn),u(M,.46,-8.05-.51,-8.05+.66,10.3,10.42,ae),u(M,.29,-8.05-.34,-8.05+.45,10.42,10.8,Nn),u(M,.35,-8.05-.4,-8.05+.51,10.8,10.9,Mc),u(M,.09,-8.05+.59,-8.05+.615,a.bottom+.5,10.05,uf)}if(!n.riverEnabled){u(r,6,-18.6,-6.07,e,o.bottom,$t);for(let M=-1;M<=1;M++)u(r+2.76*M,1.353,-18.676,-18.562,-.25,o.bottom-.22,P5);for(let M of[-1.5,-.5,.5,1.5])u(r+2.76*M,.161,-19.065,-18.538,-.25,o.bottom-.22,ae);u(r,4.337,-19.119,-18.55,o.bottom-.22,o.bottom,ae)}if(!n.riverEnabled)for(let M of[-1,1])u(r+M*5.32,.71,-7.5,-6.03,6.9,o.bottom+.03,ae);y(r,o),y(r,s);let v=s.top+.22;for(let M=0;M<3;M++)g(r,-11.4-M*2.9,3.4,v);for(let M=0;M<3;M++){let _=2.3-M*.58,w=v+.36*M-.36;u(r,_,-10.5,-9.62+.03*M,M?w:s.bottom,w+.36,Nn),u(r,_+.06,-10.56,-9.56+.03*M,w+.36,w+.45,ae)}for(let M=-2;M<=2;M++)u(r+M*.42,.1,-9.6,-9.48,s.bottom+.3,v+.9,uf);for(let M of[-1,1]){let _=r+M*Fp;u(r+M*10.72,1.75,-18.6,-7.7,e,a.bottom,ae,-6.35);for(let w of[-.45,.45])u(_+M*w,.2,-8.1,-7.2,e,a.bottom,ae,-5.3);y(_,a,M),S(r+M*12.1);for(let w=0;w<3;w++)g(_+M*.2,-13.1-w*2.1,1.35,a.top+.22);d(M);for(let w of[!1,!0]){let A=r+M*(w?5.61:7.54),P=w?-17.32:-10.24;x(A,P,M,w);let E=Np(n),T=Za+E;h(A,Za,P,[[0,1.14,ae],[.16,1.14,Xi],[.22,1.05,Xi],[.4,1.05,lf],[.4,.8,lf]],32);let C=Za+.4,R=E-1.5,L=(D,N)=>{let B=D*Math.PI/32,F=.98-.4*N-.055*(1-Math.cos(16*B))*.5;return[A+F*Math.cos(B),C+R*N,P+F*Math.sin(B)]};for(let D=0;D<64;D++)c(L(D,0),L(D,1),L(D+1,1),L(D+1,0),lf);h(A,T,P,[[-1.16,.5,Xi],[-1.12,.63,Xi],[-1.02,.63,Xi],[-.92,.77,Xi],[-.8,.77,Xi],[-.8,.62,Xi],[-.34,.6,Xi],[-.26,.7,Xi],[-.05,.7,Xi],[0,.66,xc],[0,.5,xc],[-1,.5,xc],[-1,0,xc]],32);let k=Math.round(R/.31),I=D=>P+.98+.085-.4*D;for(let D of[-1,1])l(A+D*.16,C,C+R,I(0),I(1),.021,hf);for(let D=0;D<k;D++){let N=(D+.5)/k,B=C+R*N,F=I(N);if(u(A,.16,F-.015,F+.015,B-.014,B+.014,hf),D%4===0||D===k-1)for(let O of[-1,1])u(A+O*.16,.023,F-.16,F,B-.031,B+.031,hf)}for(let D of[.16,.34])h(A,T-.8+D,P,[[0,.72,$t],[0,.76,$t],[.04,.76,$t],[.04,.72,$t]],24);for(let D=0;D<12;D++){let N=D*Math.PI/6+.2,B=A+.74*Math.cos(N),F=P+.74*Math.sin(N);u(B,.02,F-.02,F+.02,T-.8,T-.42,$t)}for(let D of[-1,1]){let N=A+.33*M*D;u(N,.035,P+.64*D-.035,P+.64*D+.035,T-.8,T-.38,$t),h(N,T-.38,P+.64*D,[[0,.101,$t],[.037,.101,Tm],[.169,.086,Tm],[.19,.064,$t],[.19,.093,$t],[.222,0,$t]],8)}}}}var Yo=6,C5=6.125,Rm=6.1875,Lm=6.25,R5=6.375,{sin:Dr,cos:Qs,max:Sc,min:ol,hypot:km,PI:Dm}=Math,Im=2*Dm,vc=1.16,sl=.77,ei=vc+8*sl,L5=[[.61,.95],[.655,.99],[.64,1.04],[.565,1.06],[.565,1.085],[.6,1.115],[.58,1.15],[.505,1.165]],k5=[[.39,7.31],[.4,7.42],[.46,7.45],[.59,7.53],[.64,7.6],[.62,7.635]];function Fm(n,t){let e=90731,i=()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296),r=(h,l)=>{let d=2.48*(er(n.opening,Sc(.6,n.bankStart),l)-1),p=h<0&&n.fire?1.23*ol(1,Sc(0,(l-1.6)/1.43)):0;return h*ol(2.85,Sc(p,d))};function o(h,l=Yo,d=.016){let p=.84+.24*i(),m=[0,1,2].map(g=>h.reduce((x,S)=>x+S[g]/8,0)),b=(...g)=>{let x=g[0];for(let S=2;S<g.length;S++){let v=g[S-1],M=g[S],_=v.map((P,E)=>P-x[E]),w=M.map((P,E)=>P-x[E]);(_[1]*w[2]-_[2]*w[1])*(x[0]-m[0])+(_[2]*w[0]-_[0]*w[2])*(x[1]-m[1])+(_[0]*w[1]-_[1]*w[0])*(x[2]-m[2])>0?t(x,v,M,l,p):t(x,M,v,l,p)}},y=h.map((g,x)=>{let S=d*(.6+2*i()**3);return[1,2,4].map(v=>{let M=[...g];for(let _ of[1,2,4]){if(_===v)continue;let w=h[x^_],A=S/km(w[0]-g[0],w[1]-g[1],w[2]-g[2]);for(let P of[0,1,2])M[P]+=A*(w[P]-g[P])}return M})});for(let g=0;g<3;g++){let x=(g+1)%3,S=(g+2)%3,v=1<<g,M=1<<x,_=1<<S;for(let w of[0,v])b(y[w][g],y[w|M][g],y[w|M|_][g],y[w|_][g]);if(d)for(let w of[0,M,_,M|_])b(y[w][x],y[w|v][x],y[w|v][S],y[w][S])}if(d)for(let[g,x,S]of y)b(g,x,S)}function s(h,l,d,p,m,b,y,g){o(Array.from({length:8},(x,S)=>[h+(S&1?d:-d),S&2?b:m,l+(S&4?p:-p)]),y,g)}function a(h,l,d,p,m){let b=[h-d,m,l+p],y=[h+d,m,l-p];t(b,[h+d,m,l+p],y,4,.9),t(b,y,[h-d,m,l-p],4,.9)}function c(h,l,d){let m=Sc(...d.map(([y])=>y)),b=(y,g)=>{let[x,S]=d[y],[v,M]=d[Sc(0,y-1)],[_,w]=d[ol(d.length-1,y+1)],A=Im*g/24,P=km(_-v,w-M),E=[h+x*Dr(A),S,l+x*Qs(A)],T=[(w-M)/P*Dr(A),(v-_)/P,(w-M)/P*Qs(A)];return{p:E,n:T,shade:1-1.5*(m-x)}};for(let y=1;y<d.length;y++)for(let g=0;g<24;g++){let x=b(y-1,g),S=b(y-1,g+1),v=b(y,g),M=b(y,g+1);t(x.p,S.p,v.p,Yo,[x.shade,S.shade,v.shade],x.n,S.n,v.n),t(v.p,S.p,M.p,Yo,[v.shade,S.shade,M.shade],v.n,S.n,M.n)}}function u(h,l,...d){let p=Im/40,m=(y,[g,,x])=>{let S=p*y,v=(.507-.12*(g-vc)/(ei-vc))*(y%2?.957:1);return[h+v*Dr(S),g+(x?.(S)??0),l+v*Qs(S)]},b=d.at(-1);for(let y=0;y<40;y++){let g=p*y,x=g+p,S=[Dr(g),0,Qs(g)],v=[Dr(x),0,Qs(x)],[M,_]=y%2?[2,0]:[4,2];for(let w=1;w<d.length;w++){let A=d[w-1],P=d[w],E=m(y+1,A),T=m(y,P);t(m(y,A),E,T,Rm,[M+A[1],_+A[1],M+P[1]],S,v,S),t(T,E,m(y+1,P),Rm,[M+P[1],_+A[1],_+P[1]],S,v,v)}}for(let y=0;b[2]&&y<20;y++){let g=m(10+y,b),x=m(11+y,b),S=m(9-y,b),v=m(10-y,b);y>0&&t(g,x,v,Yo,b[1]),y<19&&t(v,x,S,Yo,b[1])}}for(let h of[-1,1]){for(let d=0;d<5;d++){let p=5.2-d*2.3,m=h*3.84-.68+r(h,p),b=d===0?h>0?2:4:d===1?6:8;s(m,p,.99,.99,-n.depth-.1,.7,C5),s(m,p,1.02,1.02,.7,.804),a(m,p,.966,.966,.79),s(m,p,.65,.65,.804,.95),c(m,p,L5);for(let y=0;y<b;y++){let g=vc+y*sl,x=.84+.2*i();u(m,p,[g,.4],[g+.03,x],[g+sl,x])}if(d<2){let y=vc+b*sl,g=x=>.3+(d?-h:h)*.2*Dr(x)+.04*Dr(3*x+p)+.02*Dr(8*x);u(m,p,[y,.4],[y+.03,.95],[y,1,g]);continue}c(m,p,k5),s(m,p,.655,.655,ei+.31,ei+.385,Lm),s(m,p,.69,.69,ei+.385,ei+.47)}let l=h*3.84-.68;for(let d of[-1,1])s(l,-1.7+d*1.4545,.54,1.4545,ei+.47,ei+.8);s(l,-1.7,.53,2.9,ei+.8,ei+.93,R5);for(let d=0;d<24;d++)for(let p of[-1,1])s(l+p*.57,1.1-d*.243,.045,.06,ei+.82,ei+.93,Yo,0);for(let d=0;d<5;d++)d!==(h>0?2:1)&&s(l,.66-d*1.18,.64,.59,ei+.93,ei+1.1);h>0&&Uo(t,"cornice",(d,p,m)=>[l+d,ei+.66+p,1.209+m]);for(let d=0;d<5;d++)for(let p=0;p<7;p++){let m=5.48-p*1.24,b=h*(2.36+d*.39)-.64+r(h,m),y=ol(.77,d*.18+.108+i()*.036);s(b,m,.222,.62,-n.depth-.08,y+.014,Yo,d<2?.011:0),a(b,m,.208,.6,y)}}function f(h,l,d,p,m){o(Array.from({length:8},(b,y)=>{let g=(h+(y&1))*Dm/23,x=y&2?d:l;return[-.68+(3.42+x)*Qs(g),8.275+(.81+x)*Dr(g),y&4?p:-4.56]}),m)}for(let h=0;h<23;h++){if(h===11){f(h,-.06,.94,-3.2,Lm);continue}f(h,0,.7,-3.39),f(h,.68,.82,-3.31)}}var Bm=[[0,1],[1,2],[2,3],[3,0]],pf=0,Zo=4,ni=5,I5=6,po=12,ji=25,we=26,mo=27,Se=126,Jo=127,cl=-.72,or=[-1,1];function Cn(n,[t,e,i],r=0,o=1){let s=Math.cos(r)*o,a=Math.sin(r)*o,c=([u,f,h])=>[t+s*u+a*h,e+o*f,i+s*h-a*u];return(u,f,h,l)=>n(c(u),c(f),c(h),l)}function vn(n,t,e,i,r,o){mt(n,[0,(r+i)/2,0],t,(r-i)/2,e,o);let s=r-.004;en(n,[-t,s,e],[t,s,e],[t,s,-e],[-t,s,-e],pf)}function fo(n,t,e,i,r,o,s){se(n,t,[[-r,e-i,o],[-r,e,o],[r,e,o],[r,e-i,o],[-r,e-i,o]],s,Math.PI/2)}function al(n,t,e,i,r,o,s,a){let c=(l,d,p)=>[Math.sin(l)*d,Math.cos(l)*d,o+p],u=l=>[c(t,i,l),c(e,i,l),c(e,r,l),c(t,r,l)],f=u(s),h=u(-s);en(n,f[0],f[1],f[2],f[3],a),en(n,h[3],h[2],h[1],h[0],a);for(let[l,d]of Bm)en(n,f[d],f[l],h[l],h[d],a)}function df(n,t,e,i,r){let o=Cn(n,t,0,e);if(se(o,[0,0,0],[[-.31,.93,we],[.04,1,Se],[.17,.91,we],[.17,.75,Se],[.21,.68,i],[.39,.47,i],[.45,0,i]],r?8:16,Math.PI/2),!r)for(let a=0;a<4;a++){let c=a*ut/4;mt(o,[.76*Math.sin(c),.76*Math.cos(c),.185],.062,.145,.062,Se,c)}}function mf(n,t,e,i){let r=Cn(n,t,0,e);if(se(r,[0,0,0],[[0,.34,ji],[.12,.33,Se],[.18,.23,Jo],[.52,.185,we],[.54,.26,Se],[.71,.11,we],[.91,0,we]],i?6:10),!i){for(let o=0;o<6;o++){let s=o*ut/6;mt(r,[.206*Math.sin(s),.35,.206*Math.cos(s)],.018,.187,.022,we,0,s)}se(r,[0,.27,0],[[0,.223,Se],[.032,.22,Se]],10)}}function D5(n,t,e,i){let r=e*4.37;for(let a of or){let c=Cn(n,[a*4.42,0,0]);vn(c,1.29,1.25,t,.36,ji),vn(c,1.19,1.17,.36,.66,ni),vn(c,.96,.89,.66,.66+r,Zo);let u=Cn(c,[0,.66+r,0]);for(let l of or)mt(c,[l*.805,.66+r/2,.937],.09,r/2,.117,po),mt(c,[l*.805,.66+r/2,1.06],.022,r/2,.014,Se),mt(u,[0,-.12,l*.957],1.09,.137,.097,we);mt(u,[0,0,0],1.17,.084,1.19,ni),mt(u,[0,.128,0],1.04,.047,1.13,Se);let f=Cn(u,[a*.765,.17,0]),h=a<0?2.85:1.73;mt(f,[0,.18,0],.71,.18,.82,ji);for(let l of or)mt(f,[l*.405,.33+h/2,0],.165,h/2,.66,Zo),mt(f,[l*.405,.33+h/2,.68],.084,h/2,.056,po),i||mt(f,[l*.405,.33+h/2,.743],.018,h/2,.012,Se);if(mt(f,[0,h+.44,0],.74,.125,.89,ni),mt(f,[0,h+.65,0],.58,.092,.68,we),mf(f,[0,h+.72,0],.98,i),!i)for(let l=0;l<9;l++){let d=l%4===1?mo:Se;mt(u,[(l-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let o=Cn(n,[0,.826+r,0]),s=Math.PI/35;for(let a=-17;a<=17;a++){let c=a*s,u=c-s*.5,f=c+s*.5,h=.83+(a%4===0?.068:.007*Math.sin(3*a)),l=a%4===0;al(o,u,f,3.49,l?4.52:4.28+.049*Math.sin(7*a),0,h,l?ni:Zo),al(o,u,f,3.54,3.82,h,.05,po),i||(al(o,u,f,3.79,3.86,h+.065,.034,Se),al(o,u+.006,f-.006,3.62,3.69,h+.057,.023,l?mo:we),l&&mt(o,[4.085*Math.sin(c),4.085*Math.cos(c),h+.03],.123,.123,.054,Se,c+Math.PI/4))}if(fo(o,[0,4.18,.978],.65,.21,.164,we,i?14:32),df(o,[0,4.18,1.134],.537,Jo,i),!i)for(let a=0;a<16;a++){let c=a*ut/16;mt(o,[.68*Math.sin(c),4.18+.68*Math.cos(c),1.097],.042,a%2?.102:.19,.047,Se,c)}}function F5(n,t,e,i){for(let r of or){let o=Cn(n,[cl+r*5.83,0,.29]),s=2.24,a=r>0||e>2;for(let c=0;c<=e;c++){let u=Cn(o,[0,0,c*s]),f=c===e&&a,h=f?1.14+.28*r:3.97+.44*r;if(vn(u,.72,.67,t,.26,ji),vn(u,.57,.57,.26,.54,ni),vn(u,.374,.38,.54,h,Zo),f){mt(u,[.04,h,.026],.335,.108,.351,ni,-.19);continue}if(mt(u,[0,h-.21,0],.452,.086,.45,we),mt(u,[0,h-.034,0],.527,.11,.534,ni),c===e||c===e-1&&a){mf(u,[0,h+.07,0],.84,i);continue}if(mt(u,[0,h+.238,s/2],.483,.171,s/2,Zo),mt(u,[0,h+.476,s/2],.555,.071,s/2,ji),mt(u,[-.49*r,h+.224,s/2],.051,.075,s/2,po),!i){for(let l of or)mt(u,[-.38*r,h/2+.21,.261*l],.048,(h-.71)/2,.059,ni);for(let l=0;l<6;l++)mt(u,[-.546*r,h+.224,(l+.5)*s/6],.016,.051,.051,l%3?Se:Jo)}}}}function N5(n,t,e,i,r){let o=Cn(n,[cl+e*4.28,0,1.31],-.67*e);vn(o,.88,.93,t,.45,ji),vn(o,.73,.8,.45,1.21,Zo),vn(o,.84,.89,1.21,1.36,we),vn(o,.78,.83,1.36,1.57,ni);let s=Cn(o,[0,1.57,0],0,i),a=(f,[h,l,d],p,m=0)=>{let b=Cn(s,f),y=([g,x,S])=>[g*h,x*l,S*d+x*m];Ju((g,x,S,v)=>b(y(g),y(x),y(S),v),[0,0,0],1,p,r?6:10)};a([0,.25,-.12],[.46,.286,.66],ji),a([0,.923,-.135],[.525,.744,.811],ni,.35),a([0,1.77,.335],[.215,.858,.254],I5,.132),a([0,2.504,.515],[.316,.289,.39],po,.054),se(s,[0,2.693,.538],[[0,.258,we],[.079,.284,Se],[.124,.176,we],[.39,0,we]],8);for(let f of or)if(a([f*.27,2.551,.672],[.061,.1,.103],Se),a([f*.301,2.552,.696],[.042,.064,.061],mo),a([f*.445,.848,-.237],[.181,.506,.769],po,.467),!r)for(let h=0;h<7;h++){let l=f*(.61-.009*(h-3)**2),d=.762+.077*h;ke(s,[l,d+.183,.256-.033*h],[l*.897,d-.39,-.587-.051*h],.041,h%3===0?Se:we)}se(s,[0,2.12,.381],[[-.134,.236,Se],[-.11,.246,we],[.048,.227,Se],[.073,.224,Se]],10);let c=r?4:9,u=(f,h)=>{let l=f/c,d=.128*(1-l),p=h*ut/8;return[d*Math.sin(p),2.484-.723*l*l+d*Math.cos(p),.798+1.12*l-.283*l*l]};for(let f=0;f<c;f++)for(let h=0;h<8;h++){let l=f===0||f===c-1?Se:we;s(u(f,h),u(f+1,h),u(f,h+1),l),f<c-1&&s(u(f,h+1),u(f+1,h),u(f+1,h+1),l)}}function B5(n,t,e,i){let r=Cn(n,[-4.935,0,2.454]);vn(r,.98,.56,t,1.523,Zo),vn(r,1.025,.56,1.523,1.662,ni);for(let c of or)mt(r,[c*.887,1.664,0],.038,.006,.56,Se),mt(r,[c*.755,1.664,0],.018,.006,.56,we);let o=Cn(n,[1.13,0,3.014]),s=(c,u,f)=>[-u*Math.cos(c*.059),f,u*Math.sin(c*.059)],a=(c,u,f,h,l,d)=>{let p=y=>[s(c,u,y),s(c+1,u,y),s(c+1,u+l,y),s(c,u+l,y)],m=p(f),b=p(h);en(o,m[3],m[2],m[1],m[0],d);for(let[y,g]of Bm)en(o,m[y],m[g],b[g],b[y],d);if(h===t){let y=p(f-.004);en(o,y[3],y[2],y[1],y[0],pf)}};for(let c=0;c<e;c++){let u=1.662-.152*c,f=c<3?2.05:1.75+.074*Math.cos(6*c);if(a(c,5.04,u,t,f,c%4?ni:ji),!i&&c%4===0){let h=(c+.5)*.059,l=5.04+.5*f;mt(o,s(c+.5,l,u+.003),.107,.006,.107,Se,0,Math.PI/4+h),mt(o,s(c+.5,l,u+.012),.071,.005,.071,po,0,Math.PI/4+h)}if(!i||c%4===0)for(let h of[5.14,4.864+f])a(c,h,u+.009,u-.025,.076,c%4?we:mo)}}function Nm(n,t,e,i){let r=Cn(n,[cl+1.92*e,0,4.86],-.29*e);vn(r,.425,.41,t,-.37,ji),vn(r,.268,.211,-.37,1.645,ni),vn(r,.31,.256,1.645,1.753,we),mt(r,[0,.691,.213],.198,.903,.031,we);for(let o of or)mt(r,[.19*o,.691,.249],.013,.91,.016,Se);for(let o=0;o<=14;o++){let s=o%5===0,a=s?.158:.082;mt(r,[a-.158,o/10,.248],a,s?.021:.012,.014,s?mo:Jo),!i&&o>0&&o%5===0&&mt(r,[0,o/10,.282],.044,.044,.022,Se,Math.PI/4)}mf(r,[0,1.752,0],.768,i)}function U5(n,t,e,i){let r=Cn(n,[3.026,0,3.923],-.481);vn(r,1.05,.7,t,.28,ji),vn(r,.886,.614,.28,.503,ni),vn(r,.566,.402,.503,.805,we);let o=Cn(r,[0,.804+1.37*e,0],0,e),s=[0,0,0],a=(u,f,h)=>[Math.sin(u)*f,Math.cos(u)*f,h],c=i?28:64;fo(o,s,1.51,.224,.118,we,c),fo(o,[0,0,.125],1.524,.048,.033,Se,c),fo(o,[0,0,.131],1.31,.039,.022,mo,c),fo(o,s,.972,.063,.062,Se,c),fo(o,s,.377,.076,.073,we,c/2),i||fo(o,[0,0,.077],.914,.026,.019,we,c);for(let u=0;u<48;u++){let f=u%6===0,h=u*ut/48;if((f||!i)&&mt(o,a(h,1.395,.138),f?.041:.017,f?.092:.043,.028,f?Jo:Se,h),!f)continue;let l=a(h,u%12===0?1.346:.968,.02),d=a(h,.28,.137),p=a(h-.371,.315,.019),m=a(h+.371,.315,.019);if(o(p,d,l,Se),o(d,m,l,we),o(m,p,l,ji),u%12===0&&df(o,a(h,.956,.107),.127,Jo,i),!i){let b=h+ut/16,y=a(b,1.122,.031);fo(o,y,.168,.034,.045,we,12),mt(o,a(b,1.122,.116),.115,.115,.029,Se,b+Math.PI/4),mt(o,a(b,1.122,.154),.07,.07,.019,po,b+Math.PI/4),mt(o,a(b,1.122,.182),.034,.034,.016,Jo,b+Math.PI/4)}}df(o,[0,0,.193],.374,mo,i);for(let u of or)ke(o,[u*.264,-1.433,0],[u*.943,-1.071,0],.071,we),i||Ju(o,[u*1.492,0,0],.134,Se,8)}function Um(n,t,e){if(!(n.relicGate||n.relicBays||n.relicIbis||n.relicSteps||n.relicGauge||n.relicDial))return 0;let i=(a,c,u,f)=>{f===pf?t(a,c,u,4,.72):t(a,c,u,6+f%100/256,f===we||f===mo?.38:1)},r=-n.depth-.23;if(n.relicGate&&D5(Cn(i,[cl,0,-1.034]),r,n.relicGate,e),n.relicBays&&F5(i,r,n.relicBays,e),n.relicIbis)for(let a of or)N5(i,r,a,n.relicIbis,e);let o=0,s=(a,c,u,f)=>{o+=3,i(a,c,u,f)};return n.relicSteps&&B5(s,r,n.relicSteps,e),n.relicGauge&&Nm(s,r,1,e),n.relicGauge>1&&Nm(s,r,-1,e),n.relicDial&&U5(s,r,n.relicDial,e),o}var gf=6,ta=6.125,Om=6.25,O5=6.375,z5=6.4375,{sin:V5,cos:G5,max:ll,min:zm,hypot:H5,floor:ul,round:Vm,imul:hl,PI:W5}=Math;function sr(n,t,e){let i=hl(n,374761393)^hl(t,668265263)^hl(e,1274126177);return i=hl(i^i>>>13,1274126177),((i^i>>>16)>>>0)/4294967296}function bf(n,t,e){let i=ul(n),r=ul(t),o=n-i,s=t-r,a=o*o*(3-2*o),c=s*s*(3-2*s);return(1-c)*((1-a)*sr(i,r,e)+a*sr(i+1,r,e))+c*((1-a)*sr(i,r+1,e)+a*sr(i+1,r+1,e))}function Gm(n,t,e){let i=(c,u,f,h,l,d,p=[1,1,1,1])=>{t(c,u,f,l,[p[0],p[1],p[2]],d),t(c,f,h,l,[p[0],p[2],p[3]],d)};function r(c,u,f,h){let l=h*n.monumentHeight,d=.78*h,p=l/n.tiers,m=d/n.tiers,b=zm(1,ll(.35,(28-n.tiers)/11)),y=n.tiers-ll(1,Vm(n.tiers*.069)),g=e||n.tiers<12?10:18,x=n.tiers<12?.07:0,S=b>.4?64:0,v=[[-n.depth-.2,d,0],[0,d,0]];for(let w=1;w<=y;w++){let A=p*w,P=d-m*(w-b);x&&v.push([A-x,P,128*w]),v.push([A,P-x,128*w+(x&&S)],[A,d-m*w,128*w+S])}let M=d-m*y,_=p*y;for(let w=0;w<4;w++){let A=.54+w*W5/2,P=V5(A),E=G5(A),T=(O,V,Y)=>[u+P*Y+E*O,V,f+E*Y-P*O];t([u,.05,f],T(-d,.05,d),T(d,.05,d),4,.8),t(T(-M,_,M),T(M,_,M),[u,l,f],Om,1);let C=(O,V,Y,$)=>{if($<=0||O===v.length-1)return 0;let J=V%g===0,ct=Vm($/p);if(J)return .1+.9*sr(ct,c+(w+V/g)%4,5)**3;let yt=c+w;return .07*sr(ct,V,yt)+.12*bf(Y*1.7,$*1.3,yt)+1.3*ll(0,bf(Y*.5,$*.36,yt+40)-.6)},R=[];if(v.forEach(([O,V,Y],$)=>{let J=Array.from({length:g+1},(ct,yt)=>{let xt=ll(.7*V,V-.45),Ct=yt===0?-V:yt===g?V:xt*(2*(yt-1)/(g-2)-1),zt=C($,yt,Ct,O);return{p:T(Ct,O,V),d:$?ul(512*zm(zt,R[yt].d+O-v[$-1][0]))/512:0}});for(let ct=0;$&&ct<g;ct++){let yt=[R[ct],R[ct+1],J[ct+1],J[ct]],[xt,Ct,zt,nt]=yt.map(({p:H,d:X})=>[H[0],H[1]-.5*X,H[2]]),gt=[zt[0]-xt[0],zt[1]-xt[1],zt[2]-xt[2]],U=[nt[0]-Ct[0],nt[1]-Ct[1],nt[2]-Ct[2]],G=!S&&O===v[$-1][0]?[P*l,d,E*l]:[gt[1]*U[2]-gt[2]*U[1],gt[2]*U[0]-gt[0]*U[2],gt[0]*U[1]-gt[1]*U[0]],W=H5(...G)||1,et=yt.map(({d:H},X)=>1+H+2*(Y+2*ct+(X>1?1:0)));i(yt[0].p,yt[1].p,yt[2].p,yt[3].p,z5,[G[0]/W,G[1]/W,G[2]/W],et)}R=J}),h<19||n.tiers<25)continue;let L=[.88,.88,.88,.88],k=26,I=.2,D=_+.03,N=M-.06,B=(O,V,Y=0)=>{let $=d*(1-V/l)+m*b+.04;return T(O*$,V,$-Y)},F=O=>l*.74+.17*ul(12*bf(O*.21,w,c)+2*sr(O,w,c));for(let O=0;O<k;O++){let V=2*O/k-1,Y=2*(O+1)/k-1,$=F(O);i(B(V,$),B(Y,$),B(Y,D),B(V,D),ta,void 0,L),i(B(V,D),B(Y,D),T(Y*N,D,N),T(V*N,D,N),ta,void 0,L),i(B(V,$,I),B(Y,$,I),B(Y,$),B(V,$),ta,[0,-1,0],L);let J=O?F(O-1):$,ct=J>$?-1:1;J!==$&&i(B(V,$),B(V,J),B(V,J,I),B(V,$,I),ta,[ct*E,0,-ct*P],L)}}}r(10,-8.8*n.monumentSpacing,-17.8,14.1),r(20,9.4*n.monumentSpacing,-14,11.25),r(30,1.1*n.monumentSpacing,-32,19.1);function o(c,u,f,...h){let l=([y,g,x])=>[[c-g,y,u+x],[c+g,y,u+x],[c+g,y,u-x],[c-g,y,u-x]];for(let y=1;y<h.length;y++){let g=l(h[y-1]),x=l(h[y]);for(let S=0;S<4;S++)i(g[S],g[(S+1)%4],x[(S+1)%4],x[S],f)}let[d,p,m,b]=l(h.at(-1));i(d,p,m,b,f)}function s(c,u,f,h,l){i([c-f,l,u+h],[c+f,l,u+h],[c+f,l,u-h],[c-f,l,u-h],4,void 0,[.9,.9,.9,.9])}let a=-n.depth-.1;for(let c of[-1,1]){let u=-.72+c*6.04,f=-4.15;o(u,f,ta,[a,1.06,1.12],[4.63,.933,.986]),s(u,f,.92,.97,4.62),c===1&&Uo(t,"ship",(h,l,d)=>{let p=4.04+l,m=1-.12*((p+n.depth+.1)/(4.73+n.depth));return[u+h,p,f+1.12*m+d]}),o(u,f,gf,[4.49,.93,.98],[4.54,.98,1.03],[4.6,.98,1.03],[4.65,.92,.97],[4.7,.935,.985],[4.78,.98,1.03],[4.83,1.06,1.11],[4.94,1.06,1.11]),o(u,f,gf,[4.94,.6,.6],[5.05,.59,.59],[5.07,.45,.45],[5.21,.43,.43]),o(u,f,O5,[5.21,.28,.28],[8.02,.185,.185]),o(u,f,Om,[8.02,.185,.185],[8.64,.002,.002]);for(let h=0;h<5;h++){let l=u+c*(1.68+h*1.43),d=4.18-h*.58+.22*sr(h,c,7);o(l,-4.4,ta,[a,.72,1.21],[d,.72,1.17]),s(l,-4.4,.69,1.16,d-.01);let p=d+.14+.05*sr(h,0,c),m=1.23+.05*sr(0,h,9);o(l,-4.4,gf,[d,.68,1.15],[d,.76,m],[p,.75,m-.02])}}}var Gn=[-1,1],fl=0,$o=32,_n=33,Qo=34,Xt=35,fn=36,ye=37,Ko=38,q5=39,xf=41,na=44,_c=45,dl=46,qm=47,X5=48,j5=49,Y5=50,ea=53,Fr=54,Hm=55,Z5=95,yf=96,Wm=97;function ts({box:n,preview:t},e,i,r,o,s){let a=Math.ceil(2*o/1.45);for(let c=0;c<=a;c++){let u=o*(c*2/a-1);n(e+(s?0:u),i+.5,r+(s?u:0),.026,.51,.026,Xt)}for(let c of[.51,1.02])t&&c<1||n(e,i+c,r,s?.025:o,.026,s?o:.025,c>1?ye:Xt)}function Mf({box:n,rod:t,preview:e},i,r,o,s){let a=(c,u,f=0)=>[i+s*c,r+u,o+f];for(let c of Gn){let u=a(.049*c,.094,.14*c);n(...u,.152,.09,.074,Fr);let f=a(-.053,.57,c*.097);t(u,f,.071,Xt,6),t(f,a(.042,.915,c*.09),.094,Xt,6);let h=a(.02,1.117,c*.229);t(a(.039,1.361,c*.186),h,.079,yf,6),e||t(a(.029,1.273,c*.202),a(.026,1.224,c*.211),.084,Wm,6),t(h,a(-.223,1.126,.093*c),.068,Xt,6,!0)}n(...a(.025,1.157),.139,.274,.174,yf,.112,.21),n(...a(.018,1.196),.14,.034,.202,Wm),n(...a(.19,1.17),.061,.196,.128,Xt),t(a(0,1.386),a(-.043,1.627),.117,Fr,8,!0),t(a(-.034,1.609),a(-.043,1.728),.148,yf,8,!0),t(a(-.061,1.589),a(-.061,1.621),.157,ye,8),e||n(...a(-.163,1.547),.023,.038,.096,na)}function J5(n,t){let{box:e,rod:i,light:r,preview:o}=n,s=6.48+t.citySluice,a=s+1.03,c=-t.depth-.3,u=t.cityChannel+2.42;if(e(-.72,(6.18+c)/2,-5.57,u,(6.18-c)/2,2.29,fl),e(-.72,3.1,-3.341,2.72,3.2,.105,_n),e(-.72,6.295,-3.63,2.72,.119,.39,Xt),e(-.72,6.417,-3.284,2.75,.024,.103,ye),e(-.72,6.156,-3.291,2.47,.042,.036,Hm),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,Xt),e(-.72,(a+6.09)/2,-5.73,2.86,(a-6.09)/2,.26,Fr),e(-.72,a-.14,-4.56,2.82,.13,1.19,Xt),e(-.72,6.57,-5.392,1.89,.061,.048,Hm);for(let f=-7;f<=7;f++)e(-.72+.259*f,(a+6.21)*.5,-5.239,.028,(a-6.21)*.5,.048,Xt)}for(let f=-3;f<=3;f++)e(-.72+f*.68,3.06,-3.239,.049,3.11,.051,Xt),o||e(-.72+f*.68,1.21,-3.163,.079,.058,.036,fn);for(let f of[.46,2.37,4.28])e(-.72,f,-3.196,2.33,.043,.031,Xt);e(-.72,s+.372,-3.98,2.53,.37,.135,_n),e(-.72,s+.078,-3.818,2.53,.08,.069,Xt),e(-.72,s+.647,-3.805,2.53,.069,.053,ye);for(let f=-3;f<=3;f++)e(-.72+f*.71,s+.355,-3.782,.028,.28,.064,Xt);for(let f of Gn){let h=w=>-.72+f*w,l=f<0?na:_c,d=h(2.56),p=h(t.cityChannel),m=(u-2.37)*.5,b=h(2.37+m);e(b,3,-3.44,m,3.34,.51,$o),e(b,(a+5.84)/2,-4.53,m,(a-5.84)/2,1.27,_n),e(1.18*f,.106,.49,.124,.312,.51,Z5),e(d,(a-.27)/2,-2.9,.429,(a+.27)/2,.419,$o,.342,.286),e(d,a-.048,-2.85,.455,.138,.451,Xt),e(d,3.24,-2.44,.284,2.93,.123,Xt),e(d,3.13,-2.28,.194,2.49,.057,Fr),r(d,3.15,-2.215,.053,2.39,l);for(let w of Gn)e(d+.235*w,3.21,-2.298,.033,2.83,.051,ye);for(let w=0;w<7;w++){let A=.54+w*.843;e(d,A,-2.199,.291,.046,.064,fn),o||(e(d+f*.233,A,-2.121,.042,.042,.018,ye),e(d-f*.229,A,-2.12,.041,.043,.017,ye))}e(d,6.869,-2.451,.312,.602,.127,_n),r(d,6.79,-2.27,.099,.241,qm);let y=h(1.57);i([y,s+.211,-3.643],[y,a+.13,-3.643],.081,ye,8),i([y,s+.436,-3.643],[y,a-.131,-3.643],.141,fn,10,!0),e(y,s+.28,-3.637,.123,.092,.148,Xt),r(h(.804),s+.053,-3.721,.594,.036,l),e(h(1.986),s+.075,-3.712,.411,.081,.054,Ko);let g=(t.cityChannel-2.65)*.5+.68;e(h(2.37+g),6.096,-2.477,g,.113,.659,Qo),ts(n,h(2.62+g),6.206,-1.892,g-.233,!1);let x=p+f*.37,S=s+2.2+f*.48,v=w=>[x,w,-4.41];i(v(a-.36),v(a+.216),.422,Xt,12,!0),i(v(a+.148),v(a+.204),.439,ye,12),i(v(a-.23),v(S-.06),.337,fn,o?9:15),i(v(S-.45),v(S-.248),.367,l,12),i(v(S-.245),v(S),.397,Xt,12,!0),i(v(S),v(S+.013),.304,Fr,12,!0),e(x+f*.59,a+.495,-4.51,.328,.497,.486,ea);let M=Math.ceil((a-6.21)/.31),_=h(3.203);for(let w of Gn)e(_+w*.231,(a+6.788)*.5,-2.666,.024,(a-5.622)*.5,.035,ye);for(let w=0;w<M;w++)e(_,6.307+w*(a-6.255)/M,-2.65,.243,.021,.031,ye)}e(-.72,a-.131,-3.314,u,.131,.779,Xt),e(-.72,a-.151,-2.523,2.23,.12,.057,_n),e(-.72,a-.261,-2.453,2.13,.032,.067,ye),ts(n,-.72,a,-2.609,2.886,!1),t.cityWorks>.82&&Mf(n,-.72+1.79,a,-3.015,1)}function K5({rod:n,box:t,preview:e},i,r){let o=Math.round(i.cityPipes);if(!o)return;let s=7.51+i.citySluice;for(let c=0;c<o;c++){let u=-.72+r*(3.227+c*.404),f=c%2?.117:.168,h=5.55-.283*c,l=(m,b=-2.044)=>[u,m,b];n(l(-.29),l(h-.34),f,fn,e?6:10);let d=m=>l(h-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)n(d(m/p),d((m+1)/p),f,fn,e?6:10);n(d(1),l(h,-3.04),f,fn,e?6:10);for(let m of[.45,1.86,3.36,h-.57])n(l(m-.06),l(m+.06),f+.034,ye,8,!0);if(c===0){let m=[u,2.51,-1.51];n(l(2.51),m,.079,ye,8,!0);let b=g=>[u+.312*Math.cos(g),2.51+.312*Math.sin(g),-1.507],y=e?8:16;for(let g=0;g<y;g++){let x=g*2*Math.PI/y,S=b(x);n(S,b((g+1)*2*Math.PI/y),.035,fn,5),g%(y/4)===0&&n(m,S,.024,ye,4)}}e||(n(l(h,-2.85),l(h,-2.742),f+.054,Ko,10,!0),n(l(.58),l(.78),f+.011,Xt,8))}for(let c of[.45,1.86,3.36]){let u=-.72+r*(3.228+(o-1)*.202);t(u,c,-1.813,o*.207,.054,.051,Xt);for(let f of Gn)t(u+f*(o*.206),c,-2.386,.042,.047,.566,Xt)}let a=-.72+r*(i.cityChannel+1.05);t(a,s+.041,-3.285,.96,.088,.521,Qo),t(a,s+.537,-3.061,.54,.41,.387,ea),t(a,s+.984,-3.061,.567,.059,.397,ye)}function $5(n,t,e,i,r){let{box:o,rod:s,preview:a}=n,c=-.72+e*t.cityChannel,u=T=>c+e*T,f=t.outfallHeight,h=.5*t.outfallWidth,l=f-h-.113,d=f-h>r+.28,p=e===-1?na:_c,m=u(2.49),b=T=>[m,T,i];o(u(.824),l,i,1.001,.098,h+.182,Xt),o(u(.791),l+.095,i,.925,.034,h+.162,_n),o(u(-.188),l,i,.041,.072,h+.169,Ko),o(u(-.183),f+h+.11,i,.091,.072,.131,qm),s([u(-.435),f,i],[u(-.368),f,i],h+.061,p,a?10:18,!0);let y=u(.258),g=f+h+.29;s([y,f+h,i],[y,g,i],.046,ye,6),s([y,g,i-.092],[y,g,i+.084],.167,Xt,12,!0),s([y,g,i+.085],[y,g,i+.091],.131,dl,12,!0),a||s([y,g,i+.102],[y+.055,g+.087,i+.102],.017,Fr,5,!0);for(let T of Gn){let C=i+T*(h+.13);l>.67&&s([u(-.07),l-.037,C],[u(1.16),Math.max(.32,l-.88),C],.058,ye,5),o(u(.59),l-.078,C,.752,.081,.051,fn)}if(!d){if(f+h+.091>r){let T=(f+h+.29-r)/2;o(m,r+T,i,.782,T,h+.178,_n),o(m,r+T*2,i,.842,.065,h+.216,Xt)}return}let x=Math.max(r+.16,f-h-1.31),S=f-r>2.4,v=f+h+(S?2.27:1.57),M=x-.167;if(M>r){let T=Math.max(1,Math.ceil((M-r)/2.42));for(let C of Gn){let R=i+.779*C;for(let L of[.264,1.73,3.27])o(u(L),(M+r)/2,R,.112,(M-r)/2,.102,Xt),o(u(L),r+.119,R,.204,.142,.2,ye);for(let L=0;L<T;L++){let k=r+(M-r)*L/T,I=r+(M-r)*(L+1)/T;o(u(1.774),k,R,1.638,.104,.125,Xt);for(let D of[0,1.49])s([u(.26+D),k,R],[u(1.744+D),I,R],.072,ye,4),a||s([u(.26+D),I,R],[u(1.744+D),k,R],.06,fn,4)}}s([u(1.11),r-.08,i],[u(1.11),l,i],.227,fn,10),s([u(1.11),l-.21,i],[u(1.11),l+.08,i],.276,ye,10,!0)}if(o(u(1.896),x-.116,i,1.918,.117,1.024,Xt),o(u(1.897),x-.132,i+1.022,1.851,.063,.029,ye),o(u(.633),x-.134,i+1.071,.373,.054,.028,p),o(u(1.31),l-.158,i,.894,.075,h+.15,Xt),l-x>.14)for(let T of Gn)o(u(.637),(x+l)/2,i+T*(h+.129),.084,(l-x)/2,.074,Xt);let _=a?12:20,w=S&&t.outfallCount<=2?1.254:.881,A=v-(S?.728:.461),P=(T,C,R)=>[m+Math.sin(R*2*Math.PI/_)*w*C,T,i+Math.cos(R*2*Math.PI/_)*w*C],E=[[x,.79,Xt],[x+.224,1,_n],[A,1,fn],[A+.158,.947,_n],[v-.091,.64,ye],[v,.43,Xt]];for(let[T,[C,R,L]]of E.entries()){let k=E[T+1];if(!k)break;let[I,D]=k;for(let N=0;N<_;N++)n.face(P(C,R,N),P(C,R,N+1),P(I,D,N+1),P(I,D,N),L),!a&&T===1&&s(P(C,1,N),P(I,1,N),.039,Xt,5)}s(b(v-.049),b(v+.024),.53*w,Xt,_,!0);for(let T of[x+.11,f+h+.202,A])s(b(T-.069),b(T+.069),w+.042,ye,_,!0);if(s(b(A-.255),b(A-.124),w+.022,p,_),s(b(v),b(v+.35),.217,Xt,_,!0),s(b(v+.34),b(v+.471),.178,X5,_,!0),S&&t.outfallCount<=2){o(u(1.934),x-.154,i,2.014,.121,w+.483,Qo),ts(n,u(1.92),x,i+w+.41,1.827,!1);let T=A-.5;for(let C=0;C<_;C++){let R=P(T,1.16,C),L=P(T,1.16,C+1),k=P(T+.576,1.16,C),I=P(T+.576,1.16,C+1);s(R,L,.056,Xt,5),s(k,I,.029,ye,5),C%2===0&&(s(R,k,.026,Xt,4),s(P(T,.976,C),R,.042,ye,5))}e===1&&Mf(n,u(.69),x,i+1.11,e)}}function Q5(n,t,e){let{box:i,rod:r,preview:o}=n,s=-.72+e*t.cityChannel,a=y=>s+e*y,c=e<0?na:_c,u=.465,f=u+6.09*t.cityWorks,h=-t.depth-.28,l=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,b=(p-d)/2;if(i(a(2.56),(h+.312)/2,m,2.53,(.312-h)/2,b,fl),i(a(2.555),-.013,m,2.578,.369,b+.016,$o),i(a(2.55),.389,m,2.625,.076,b+.048,Qo),t.cityWorks>0){i(a(3.243),(f+u)/2,m,1.981,(f-u)/2,b,$o),i(a(3.243),f-.074,m,2.119,.087,b+.065,_n);let y=Math.max(1,Math.floor((f-u)/2.64)),g=(f-u)/y;for(let x=-1;x<=4;x++){let S=-.27+2.18*x,v=x>=0&&x<l,M=S+.989;i(a(1.182),(u+f)/2,M,.146,(f-u)/2,.093,_n),x<4&&(i(a(-.081),.274,S,.044,.031,.84,c),i(a(-.114),.058,M,.099,.39,.135,Fr),i(a(-.116),.441,M,.107,.06,.148,Ko));for(let _=0;_<y;_++){let w=u+g*_,A=w+g,P=v&&Math.abs(A-t.outfallHeight)<.5*t.outfallWidth+.268,E=v&&t.outfallHeight+.5*t.outfallWidth>w&&t.outfallHeight-.5*t.outfallWidth<A,T=S-.994,C=S+.994;if(E)i(a(1.189),(A+w)/2,S,.121,g*.451,.898,Xt),i(a(1.065),(A+w)/2,S,.047,g*.411,.831,ea);else if(g>2.23&&(x===3||x===1&&_===0))i(a(1.198),w+1.061,S,.081,1.062,.57,Xt),i(a(1.093),w+1.03,S,.043,1.029,.451,_n),i(a(1.048),w+1.576,S,.014,.279,.366,Fr),i(a(1.027),w+1.572,S,.011,.223,.307,xf),i(a(1.012),w+1.054,S+.318,.046,.027,.101,ye),i(a(1.066),w+2.177,S,.18,.082,.428,Xt),i(a(1.042),w+2.117,S,.136,.037,.314,dl);else if(g>1.26){let R=(x+_+(e<0?0:1))%3,L=A-.875;if(i(a(1.231),L,S,.069,.491,.836,Xt),i(a(1.163),L,S,.027,.437,.743,R===1?ea:xf),!o){for(let k of Gn)i(a(1.089),L,S+.456*k,.054,.46,.032,ye);i(a(1.167),L-.484,S,.233,.052,.874,_n)}}if(P||(i(a(.744),A-.095,S,.593,.087,1.09,Qo),i(a(.152),A-.109,S,.087,.116,1.091,Xt),(x+2*_)%3!==1?i(a(.194),A-.192,S,.099,.041,.708,c):i(a(.051),A-.103,S,.031,.077,.516,Ko),g>1.08&&r([a(.274),A-.184,M],[a(1.196),A-.863,M],.078,Xt,4),(!v||t.outfallHeight+.5*t.outfallWidth<=A||t.outfallHeight-.5*t.outfallWidth>A+1.1)&&ts(n,a(.181),A,S,1.088,!0)),!o)for(let R of[T,C])i(a(1.063),(A+w)/2,R,.053,g*.499,.025,ye)}}if(f>2.92){let S=Math.ceil((f-u)/.302),v=a(.684);for(let M of Gn)i(v+.237*M,(f+u)/2+.446,6.184,.026,(f-u)/2+.45,.036,ye);for(let M=1;M<=S;M++)i(v,u+(f-u)*M/S,6.184,.251,.025,.033,Xt);i(v,f-.094,6.184,.367,.093,.197,Ko),l<2&&(i(a(2.35),f+.36,2.851,1.041,.356,.937,ea),i(a(2.35),f+.781,2.851,1.083,.071,.985,_n),e<0&&l===1&&t.outfallHeight<f-1.1&&Mf(n,a(.673),f,1.475,e))}}else l>0&&i(a(2.41),.321,-.27+1.09*(l-1),1.43,.149,1.09*l,$o);for(let y=0;y<l;y++)$5(n,t,e,-.27+y*2.18,f);if(t.cityWorks&&l>=2){let y=f+.74,g=Math.min(2,Math.max(1,Math.round(t.cityPipes)));i(a(4.38),f+.09,m,.746,.079,b,Qo),ts(n,a(5.02),f+.162,m,b,!0);for(let x=0;x<g;x++){let S=3.977+.61*x,v=_=>[a(S),y,_],M=x===0?.236:.169;r(v(-3.124),v(8.695),M,fn,10,!0),r(v(8.627),[a(S),f-.14,8.627],M,fn,8,!0);for(let _=0;_<6;_++){let w=-2.15+_*1.984;i(a(S),y-.337,w,.17,.29,.152,Xt),r(v(w-.069),v(w+.069),M+.065,_%2?ye:Ko,10,!0)}}for(let x=0;x<l;x++){let S=-.27+x*2.18,v=Math.min(y,t.outfallHeight);r([a(2.49),v,S],[a(3.98),v,S],.159,fn,8,!0),v<y&&r([a(3.98),v,S],[a(3.98),y,S],.157,fn,8,!0),v<t.outfallHeight&&r([a(2.49),v,S],[a(2.49),t.outfallHeight,S],.162,fn,8,!0)}}}function t4(n,t){let{box:e,rod:i,preview:r}=n,o=-t.depth-.32,s=t.basin-10,a=-16;e(-.72,(o+.11)*.5,-11.22,9,(.11-o)*.5,5.16,fl),e(-.72,.108,-11.23,9.01,.058,5.21,_n),e(-.72,-.048,-73.9,96,.111,58.07,_n);for(let c of Gn){let u=m=>-.72+c*(t.cityChannel+m),f=c<0?na:_c,h=s-a;e(u(15.08),(o+.11)*.5,a+h*.5,15,(.11-o)*.5,h*.5,fl),e(u(45.08),.092,a+h*.5,45.026,.071,h*.5,_n);let l=(9.76+s)*.5,d=(s-9.76)*.5;e(u(1.96),.12,l,1.989,.265,d,$o),e(u(1.96),.425,l,2.058,.04,d,Qo);for(let m=11.16;m<s-.9;m+=2.56)e(u(.03),.251,m,.079,.041,1.12,f),e(u(.69),.741,m,.107,.276,.106,Xt),e(u(.69),1.041,m,.089,.072,.091,dl);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let b=-3.68+6.39*m,y=1.84+1.37*t.cityWorks+.82*((m+(c>0?1:0))%3),g=u(9.29);e(g,y*.5,b,2.37,y*.5,2.87,_n),e(g,y+.06,b,2.469,.093,2.931,Xt),e(u(6.921),y-.763,b,.101,.458,2.49,xf),e(u(6.824),y-.185,b,.016,.041,2.619,f);for(let x of Gn){let S=M=>[g,M,b+1.344*x],v=y+.98+(m===0?2.18*x+2.49:.13*x);i(S(y),S(v),.551,fn,r?6:10,!0),i(S(v-.24),S(v-.11),.638,ye,r?6:10,!0),i(S(v),S(v+.012),.45,Fr,r?6:10,!0)}}let p=u(8.78);e(p,.272,-10.66,3.932,.134,3.82,$o);for(let m=-1;m<=1;m++){let b=p+m*2.47,y=2.24+.19*m;e(b,(y+.39)/2,-10.31,.875,(y-.39)/2,2.31,Xt),e(b,1.31,-7.972,.796,.628,.052,ea),e(b,y,-10.31,.914,.074,2.46,ye);for(let g of Gn){let x=b+.51*g;i([x,y,-9.31],[x,y+.732,-9.31],.097,fn,6,!0),e(x,y+.77,-9.31,.101,.045,.102,m?Xt:dl)}}ts(n,p,.405,-6.91,3.856,!1),ts(n,u(4.945),.405,-10.67,3.764,!0)}}function e4({box:n,rod:t,preview:e},i,r){let o=-.72+r*i.cityChannel,s=r<0?na:_c;for(let a=r<0?0:1;a<Math.round(i.citySigns);a+=2){let c=Math.floor(a/2),u=.82+2.18*c,f=o-r*(.504+.089*(c%2)),h=5.17+Math.sin(a*2.73)*.95+.58*c,l=.378+.083*(a%3),d=1.196+.183*(a%2),p=o+r*.362;n(p,h*.5+d*.51,u-.189,.069,h*.5+d*.51,.086,Xt);for(let m of Gn)n((f+p)*.5,h+m*d*.69,u-.119,.51,.05,.091,ye),n(f+m*l,h,u,.033,d,.087,m===r?s:ye);if(n(f,h,u,l+.063,d+.094,.094,Xt),n(f,h,u+.124,l,d,.023,a%3===0?Y5:j5),n(f+r*l,h,u+.158,.024,d,.038,s),n(f,h-d,u+.141,l,.023,.026,s),c===0){let m=o+r*.544,b=7.51+i.citySluice;for(let y=0;y<(e?1:3);y++){let g=x=>[p+(m-p+.146*y)*x,(h+d)*(1-x)+b*x-4*x*(1-x)*(.772+y*.238),u-.176-x*3.7];for(let x=0;x<9;x++)t(g(x/9),g((x+1)/9),.018,q5,4)}}}}function Xm(n,t){t4(n,t),J5(n,t);for(let e of Gn)Q5(n,t,e),K5(n,t,e),e4(n,t,e)}var Je=-.72,Ye=[-1,1],ia=2*Math.PI,vf=0,n4=32,i4=34,ii=35,wc=37,r4=39,o4=46,Ym=48,ml=53,ne=56,Ht=57,Ce=58,Nr=59,Ve=60,ra=61,_f=62,go=63,s4=92,Sf=93,a4=94,es=95,sa=96,jm=97,c4=98,pl=99;function oa(n,t,e,i,r,o){let s=(a,[c,u])=>[t+u*Math.sin(a*ia/r),e+c,i+u*Math.cos(a*ia/r)];for(let[a,c]of o.entries()){let u=o[a+1];if(!u)break;for(let f=0;f<r;f++)n.face(s(f,c),s(f+1,c),s(f+1,u),s(f,u),c[2])}}function l4(n,t){let{box:e,face:i,rod:r,preview:o}=n,s=G0(t,0)[0],a=-3.9,c=t.cityChannel+.63,u=2.35,f=-t.depth,h=o?6:12,l=(g,x,S)=>{let v=Math.floor(g/(h+1))%4,M=(v+g%(h+1)/h)*Math.PI*.5,_=Je+(v<2?1:-1)*(c-u),w=v===0||v===3?s-u:a+u;return[_+(u+S)*Math.sin(M),x,w+(u+S)*Math.cos(M)]},d=[[f,0,jm],[.18,0,Ht],[.24,-.046,ne],[.32,-.052,ne],[.32,.45,Ht],[.22,.53,Ce],[-.07,.52,Ht],[-.12,.53,ne],[-.26,.46,Ce],[f+.14,.04,Ht],[f-.22,-.88,Ce]];for(let g=0;g<(h+1)*4;g++){for(let[v,[M,_,w]]of d.entries()){let A=d[v+1];if(!A)break;let[P,E]=A;i(l(g,M,_),l(g,P,E),l(g+1,P,E),l(g+1,M,_),w)}i(l(g,.15,.02),l(g+1,.15,.02),l(g+1,.15,.41),l(g,.15,.41),vf);let x=[Je,f,0],S=[Je,f-.22,0];n.cap(x,l(g,f,0),l(g+1,f,0),jm),n.cap(S,l(g+1,f-.22,-.88),l(g,f-.22,-.88),Ce),g%(h+1)%(h/3)===0&&(r(l(g,-.07,.54),l(g,f+.12,.08),.1,ne,6),r(l(g,.32,.23),l(g,.43,.23),.083,sa,6,!0))}let m=(c-u)/3.5;for(let g=-3;g<=3;g++){let x=Je+g*m,S=g===2?Ve:ii;if(e(x,-.47,s+.467,m*.43,.179,.039,S),e(x,-.47,s+.514,m*.34,.064,.031,g===0?sa:ml),!o)for(let v of Ye)r([x+v*m*.433,-.14,s+.537],[x+v*m*.405,f+.11,s+.066],.046,Ht,5),e(x+v*m*.382,-.45,s+.54,.031,.039,.032,wc)}let b=Je+c-.13,y=s-2.7;e(b,.14,y,.18,.36,.92,Ce),e(b-.06,.52,y,.27,.039,.98,Ht);for(let g=-5;g<=5;g++)e(b-.197,.12,y+g*.157,.03,.23,.018,wc);for(let g of Ye){let x=Je+g*(c+.4),S=g===1?6:4,v=Math.min(3.36,s-.89);for(let M=0;M<S;M++){let _=-1.55+v*M/S;e(x,.27+M*.105,_,.53,.078,.5*v/S,ne),e(x+g*.45,.54+M*.105,_,.026,.27,.026,Ve),M&&r([x+g*.45,.698+M*.105,_-v/S],[x+g*.45,.803+M*.105,_],.035,Ht,5)}e(x,.23,-1.55+.5*v,.5,.23,.47*v,Ce);for(let M=0;M<3;M++){let _=-.94+M*(s-1.74)/2;e(x,.37,_,.15,.056,.23,Ht),e(x,.54,_,.075,.14,.085,Ce),e(x,.68,_,.14,.036,.14,Ht)}}}function Zm(n,t){let e=Math.imul(t+13,2654435761)^Math.imul(n+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function wf(n,t,e,i,r,o){oa(n,t,e,i,n.preview?10:18,[[0,r,ne],[.08*r,r,go],[.23*r,.92*r,Ht],[.29*r,1.06*r,o],[.55*r,.91*r,o],[.78*r,.63*r,o],[.92*r,.24*r,Ht],[.98*r,.17*r,Ht],[1.4*r,.02*r,Ht]]),n.box(t,e+1.42*r,i,.047,.069,.047,Ym)}function h4(n,t){let{box:e,rod:i,preview:r}=n;for(let o=0;o<Math.round(t.cityTowers);o++){let s=Zm(t.citySeed,o),a=Math.floor(o/8),c=Math.floor(o%8/2),u=o%2?1:-1,f=a===0,h=8.2*t.citySpread,l=f?.5*t.cityOpenSpan+5.1:(a%2?1.4:4.5)-(a>1?4:0),d=Je+u*(l+(c+.34*s())*h)*(1+.18*a),p=-11.5-t.citySetback-a*11.1-s()*5.4,m=(1.42+1.35*s())*Math.sqrt(t.citySpread),b=-.83+t.cityLift*(.46+.88*s())-.87*a,y=(6+s()*13+a*1.21)*t.cityHeight,g=m*(.67+.21*s()),x=f&&!r?20:a<2?12:7,S=o%3===1?Ht:Ve;if(oa(n,d,b,p,x,[[-1.38*m,.07*m,Ht],[-1.13*m,.23*m,Ce],[-.87*m,.34*m,sa],[-.82*m,.41*m,Ce],[-.42*m,m,ne],[-.18*m,1.29*m,Ht],[-.14*m,1.36*m,Ce],[0,1.36*m,ne],[.06*m,1.33*m,ne],[.06*m,.03,ne]]),f||!r&&a<3){for(let M=0;M<8;M++){let _=Math.sin(ia*M/8)*m,w=Math.cos(ia*M/8)*m;i([d+_*.24,b-1.13*m,p+w*.24],[d+_*1.28,b-.17*m,p+w*1.28],.08,ne,5)}let v=d+u*.83*m;e(v,b+y*.18,p,m*.29,y*.18,m*.32,pl),e(v,b+y*.36,p,m*.34,.12,m*.35,ne),e(v,b+y*.36+.39,p,m*.19,.32,m*.18,Ve,.04,.05)}if(o%4===3||o%5===2){e(d,b+y*.35,p,g,y*.35,g*.71,pl),e(d,b+y*.7,p,g+.17,.18,g*.74,ne),e(d,b+y*.845,p,g*.75,y*.155,g*.64,ra),e(d,b+y,p,g*.76,.13,g*.7,S),e(d,b+y+.67,p,.045,.67,.044,wc);for(let v of Ye)e(d+v*g*.85,b+y*.38,p+g*.71,.11,y*.38,.14,ne)}else{if(oa(n,d,b,p,x,[[0,g,ra],[.54*y,g*.88,ne],[.54*y+.22,g,Ce],[.54*y+.44,g*.94,ra],[y-.7,g*.66,ne],[y-.53,g*.82,go],[y-.19,g*.82,Ht],[y,g*.84,ne],[y,.03,ne]]),f||!r&&a<3)for(let v=0;v<7;v++){let M=Math.sin(ia*v/7)*g,_=Math.cos(ia*v/7)*g;i([d+M,b,p+_],[d+M*.69,b+y-.43,p+_*.69],.092,ne,5)}o%3!==0?wf(n,d,b+y,p,.68*g,S):(e(d,b+y+.54*g,p,.42*g,.54*g,.42*g,Ve,.14,.14),e(d,b+y+1.09*g+1,p,.043,1,.043,Ht))}if((f||a===1)&&o%3!==1)for(let v of Ye){let M=d+v*.81*m,_=p+.54*m,w=y*(.25+.34*s()),A=m*(.16+.18*s());oa(n,M,b,_,r?6:9,[[0,A,pl],[w*.77,A,ne],[w*.78+.09,A*1.15,ra],[w,A*.96,Ve],[w+A*.43,A*.84,Ht],[w+1.1*A,.034,Ht]]),r||(e(M,b+w+A+.61,_,.035,.64,.039,ii),e(M,b+w+A+1.31,_,.051,.069,.05,Ym))}if(!r&&f){let v=d-u*1.12*m;e(v,b-1.1,p,.096,1.11,.088,ii),e(v,b-2.26,p,.072,.108,.076,o4)}}}function u4(n,t,e,i,r,o){let{box:s,rod:a,face:c}=n;for(let u of Ye){let f=t+u*.39,h=t+u*r,l=(d,p,m=0)=>[f+(h-f)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),i+o*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,b=u>0?p:m,y=u>0?m:p;c(l(b,1),l(y,1),l(y,-1),l(b,-1),Ht),c(l(b,-1,-.12),l(y,-1,-.12),l(y,1,-.12),l(b,1,-.12),Ce);for(let g of Ye)c(l(p,g,-.13),l(m,g,-.13),l(m,g),l(p,g),ne),n.preview||a(l(p,g,-.14),l(m,g,-.14),.026,Ht,4);d%3===0&&a(l(p,1),l(p,-1),.047,Ve,5)}for(let d of Ye){let p=t+u*(r-.49),m=i+d*(o-.45);s(p,e-1.14,m,.075,1.29,.078,Ve),a([p,e-.62,m],[p-u*.81,e+.24,m],.057,Ht,5),a([p,e+.08,m],[f,e+.14,m],.07,ii,5),s(p,e-.76,m,.105,.18,.11,go)}}}function f4(n,t,e,i){let{box:r,rod:o}=n;for(let s of Ye)o([t+.16*s,e+.05,i+.08*s],[t+.089*s,e+.79,i],.079,Ce,5),o([t+.18*s,e+1.25,i],[t+.24*s,e+.88,i+.11],.063,Nr,5);r(t,e+1,i,.16,.31,.118,Nr,.205,.127),r(t,e+1.12,i,.205,.044,.133,ne),r(t,e+1.47,i,.123,.147,.11,Ht),r(t,e+1.62,i,.17,.054,.149,Nr,.117,.128)}function d4(n,t){let{box:e,rod:i,preview:r}=n,o=-4.12,s=Je-t-2.91,a=6.77;e(s,a-.28,o,3.15,.26,2.5,Ce),e(s,a-.09,o,3.23,.09,2.62,ne),e(s+2.03,a-.81,o,.89,.36,1.67,Ve,1.09,2.03);for(let p of Ye){let m=o+1.42*p;i([s+2.03,4.76,m],[s-1.81,a-.49,m],.13,Ht,7),e(s+.25,a-.56,m,2.56,.097,.14,ii)}e(s,a+1.13,o-1.46,3,1.14,.81,Ce,2.84,.76,.16);for(let p=0;p<3;p++){let m=s+(p-1)*1.9;if(e(m,a+1.03,o-.58,.84,1.04,.1,Ht),e(m,a+.95,o-.43,.74,.95,.07,p===2?go:ml),e(m,a+2.19,o-.41,.74,.081,.11,go),p!==2&&e(m,a+.26,o-.33,.27,.046,.038,ne),!r)for(let b of Ye)e(m+.74*b,a+1,o-.31,.045,1,.057,ii)}u4(n,s,a+2.46,o,3.66,2.63);let c=.143;for(let p=0;p<12;p++){let m=o+2.48+.21*p;if(e(s-1.63,a-.066-c*p,m,.663,.074,.126,ne),p%3===0)for(let b of Ye)e(s-1.63+b*.61,a+.27-c*p,m,.029,.31,.031,Ve)}for(let p of Ye){let m=s-1.63+p*.61;i([m,a+.58,o+2.48],[m,a+.58-c*11,o+4.79],.042,Ht,6),i([m,a-.18,o+2.44],[m,a-.18-c*11,o+4.79],.097,Ve,5)}let u=a-.27-11*c;e(s-1.63,u,o+5.03,1.23,.19,.54,Ce),e(s-2.63,u,o+3.47,.41,.19,1.62,Ce),e(s-2.63,u+.19,o+3.47,.42,.038,1.62,ne),e(s-2.63,u-.27,o+1.8,.47,.31,.39,Ve),e(s-2.97,u+.73,o+3.51,.037,.041,1.71,Ht);for(let p of[2.02,3.63,5.13])e(s-2.97,u+.45,o+p,.039,.29,.039,ii);e(s-1.67,u+.76,o+5.46,1.25,.041,.04,Ht);for(let p of Ye)e(s-1.67+p*1.22,u+.45,o+5.46,.045,.31,.043,ii);i([s-1.63,a-.55-11*c,o+5.02],[s-.7,a-2.51,o+1.24],.139,Ht),e(s-2.84,a+.37,o+2.57,.4,.034,.039,Ve),e(s-.19,a+.37,o+2.57,.81,.034,.039,Ve);for(let p of[-3.17,-2.48,-.96,.54])e(s+p,a+.186,o+2.57,.024,.184,.022,Ht);f4(n,s+2.03,a,o+1.63);let f=s+1.19,h=o+3.14;e(f,a+1.46,o+1.34,.105,1.47,.11,Ve),e(f,a+2.91,o+2.24,.12,.128,1.4,Nr),i([f,a+1.64,o+1.34],[f,a+2.91,o+3.23],.081,Ht),i([f-.18,a+2.76,h],[f+.18,a+2.76,h],.16,ii,10,!0);for(let p of Ye)e(f+.29*p,5.6,h,.03,3.97,.03,a4),e(f+.31*p,1.27,h,.054,.51,.544,Sf);e(f,1.27,h,.586,.47,.498,s4),e(f,1.27,h+.508,.16,.078,.015,Sf),e(f,1.74,h,.59,.059,.55,Sf),e(f,.62,h,.81,.14,.74,ne);let l=s+3.72;e(l,6.49,-7.7,.87,.2,3.48,Ce),e(l,6.675,-7.7,.72,.04,3.21,_f),e(l,6.76,-7.1,.49,.18,1.59,Ht,.55,1.25),e(l,7.06,-7.45,.44,.21,.7,Nr),e(l,7.31,-7.48,.46,.07,.74,ne),r||(e(l,7.86,-7.46,.022,.58,.031,wc),e(l+.26,8.25,-7.46,.23,.136,.026,Nr));let d=s-2.17;oa(n,d,a,-6.48,12,[[0,1.32,ne],[3.17,1.13,ra],[4.13,1.25,Ht],[4.31,1.25,Ht]]),wf(n,d,a+4.31,-6.48,1.27,Ve)}function p4(n,t){let{box:e,face:i}=n;e(Je,5.86,-6.92,t,.31,3.7,Ce),e(Je,6.22,-3.42,t+.06,.071,.31,Ht);for(let r of Ye){let o=(s,a,c)=>[r*(1+a),c,s/24];for(let s=0;s<24;s++)i(o(s,0,-.34),o(s+1,0,-.34),o(s+1,0,.21),o(s,0,.21),es),i(o(s,0,.21),o(s+1,0,.21),o(s+1,.31,.21),o(s,.31,.21),es),i(o(s,.31,.21),o(s+1,.31,.21),o(s+1,.31,-.42),o(s,.31,-.42),es),i(o(s,-1,-.32),o(s,0,-.32),o(s+1,0,-.32),o(s+1,-1,-.32),es);i(o(24,-1,-.42),o(24,.31,-.42),o(24,.31,.24),o(24,-1,.24),es),i(o(24,-1,.24),o(24,.31,.24),o(23.63,.31,.24),o(23.63,-1,.24),es),i(o(23.63,-1,.24),o(23.63,.31,.24),o(23.63,.31,-.42),o(23.63,-1,-.42),es)}}function m4(n,t){let{box:e,face:i,rod:r}=n,o=t.outfallHeight,s=t.outfallWidth*.84,a=t.cityChannel-.53,c=a+s+.32,u=o+.2*t.outfallWidth,f=(h,l,d)=>{let p=h/24-1;return[Je+p*c,l,-5.23+1.43*p*p-6.13*d]};for(let h=0;h<48;h++){i(f(h,u,0),f(h+1,u,0),f(h+1,u,1),f(h,u,1),_f),i(f(h,o-.85,1),f(h+1,o-.85,1),f(h+1,o-.85,0),f(h,o-.85,0),Ve);for(let l of[0,1]){let d=u+(l?.37:0);i(f(h,o-.85,l),f(h+1,o-.85,l),f(h+1,d,l),f(h,d,l),Ce),(l===1||Math.abs(h-23.5)*c/24<a-s)&&(r(f(h,d,l),f(h+1,d,l),l?.094:.061,Ht,5),l||r(f(h,o-.73,l),f(h+1,o-.73,l),.058,ne,5))}}for(let h of Ye){let l=Je+h*a;if(e(l,o-.49,-4.25,s+.17,.29,1.87,Ce),e(l,o-.21,-2.36,s+.15,.086,.081,Ht),h<0||t.outfallCount>1){let p=[l-s,u,-2.32],m=[l+s,u,-2.32];i(p,m,[l+s,u+.007,-5.5],[l-s,u+.007,-5.5],_f)}else e(l,u,-4.22,s,.049,1.88,i4);for(let p of Ye){let m=l+p*(s+.091);e(m,o-.16,-3.32,.105,.62,1.05,ne),e(m,o+.48,-3.32,.12,.067,1.14,Ht),e(m,o-.01,-2.23,.083,.31,.045,sa)}if(e(l+h*(s+.18),o-.12,-6.87,.13,.66,3.08,ne),e(l+h*(s+.18),o+.58,-6.87,.17,.058,3.14,Ht),e(l,o+.05,-9.99,s+.23,.68,.32,Ve),e(l,o+.64,-9.99,s+.31,.089,.43,Ht),e(l,u+.23,-9.64,.55,.153,.072,ml),!n.preview)for(let p of Ye)e(l+p*.72,u+.23,-9.61,.028,.159,.074,sa)}}function g4(n,t,e,i){let{box:r,face:o,rod:s,preview:a}=n,c=t.outfallCount>0,u=i-.51,f=e+.72,h=(d,p,m)=>{let b=d*Math.PI/36;return[Je+f*Math.cos(b),.16+Math.max(.15,u-.46)*Math.sin(b)+p,m]},l=c?-5.47:-3.85;for(let d=0;d<36;d++){let p=h(d,0,l),m=h(d+1,0,l);o(m,p,[p[0],u,l],[m[0],u,l],Ce),o(h(d,0,l-1.1),h(d+1,0,l-1.1),m,p,Ve);for(let b of[0,.31])s(h(d,b,l+.03),h(d+1,b,l+.03),b?.064:.148,b?Ht:ne,6);if(d%3===1){let b=h(d,.18,l+.08);r(...b,.065,.078,.036,go)}}if(r(Je,u-.08,l-.57,f,.096,.61,Ht),r(Je,u-.28,l-.57,f,.12,.6,Ce),!c){r(Je,u*.49,l-.84,f,u*.53,.31,Ce);for(let d=-5;d<=5;d++){let p=Je+d*f/5.6;r(p,u*.48,l-.5,.137,u*.52,.11,ii,.046,.054),a||r(p+.047,u*.41,l-.374,.018,u*.46,.021,Ht)}for(let d of Ye){let p=Je+d*f*.61;r(p,2.16,l-.48,.32,1.81,.059,Ve),r(p,2.57,l-.39,.047,1.22,.028,go),r(p,.91,l-.38,.38,.34,.084,Ht),r(p,.91,l-.282,.31,.23,.025,ml)}}}function b4(n,t,e,i){let{box:r,rod:o,face:s,preview:a}=n,c=Math.max(1.64,i-.79);for(let u of Ye){let f=Je+u*(e+.88);r(f,c*.5,-4.21,.77,c*.5+.29,1.39,n4),r(f,-.02,-3.82,1.02,.54,1.09,vf),r(f,.45,-3.65,1.16,.23,1.28,ne),r(f,c*.54,-2.8,.72,c*.48,.39,Ce,.86,.49);for(let S of Ye){let v=f+S*.74;r(v,c*.49,-2.53,.122,c*.5,.18,ne,.21,.23,.124*S),r(v,c-.57,-2.42,.218,.051,.26,Ht)}r(f,c-.69,-3.2,.86,.63,.78,Ve,1.66,1.08),r(f,c+.054,-3.22,1.72,.105,1.18,ne);let h=u>0?2:3,l=h*.9,d=f+u*(l+.77),p=c*(u>0?.31:.49),m=.51;r(d,m-.14,-4.14,l+.22,.18,1.62,Ce),r(d,m+.033,-4.14,l+.29,.069,1.73,ne),r(d,-.32,-4.14,l*.46,.46,.67,Ve,l+.15,1.51,-u*.03),r(d,-.83,-4.14,l*.47,.057,.69,Ht);for(let S of Ye){let v=d+S*(l-.19);o([v-S*l*.46,-.76,-3.45],[v,m,-2.58],.088,Ht,6),o([v-S*.76,-.42,-3.45],[v,m,-2.58],.048,ii,6)}r(d,p+1.1,-4.06,l+.33,.12,1.59,Ce),r(d,p+1.25,-4.06,l+.33,.039,1.59,Ht),oa(n,d+u*.45,p+1.22,-4.1,12,[[0,.99,ne],[.16,.96,ra],[.91,.96,ne],[1,.97,ne]]),wf(n,d+u*.45,p+2.2,-4.1,1.08,u<0?Ht:Ve);for(let S=0;S<h;S++){let v=f+u*(1.65+S*1.73),M=Zm(t.citySeed,100+u*7+S),_=p;if(r(v,(_+1.05+m)*.5,-4.32,.885,(_+1.05-m)*.5,1.07,Ve),r(v,(_+1+m)*.5,-3.24,.85,(_+1-m)*.5,.051,pl),r(v-u*.81,(_+1+m)*.5,-3.14,.07,(_+1-m)*.5,.11,ne),r(v,m+.39,-2.47,.84,.021,.032,Ht),r(v-u*.84,m+.21,-2.47,.024,.21,.025,ii),r(v,_-.57,-3.03,.9,.071,.57,ne),r(v,_+.98,-3.64,.887,.091,1.03,Ht),r(v,_+.84,-2.66,.26,.037,.048,go),r(v,_+.17,-2.53,.87,.036,.038,wc),r(v-.84*u,_-.19,-2.53,.04,.39,.04,ii),M()<.61){let w=M()<.47?Nr:Ve,A=[v-.82,_+.87,-3.19],P=[v+.82,_+.87,-3.19];s([v-.82,_+.54,-2.42],[v+.82,_+.54,-2.42],P,A,w),r(v,_+.49,-2.42,.82,.06,.047,w),a||r(v-.47,_+.46,-2.37,.13,.054,.03,ne)}else{o([v-.83,_+.73,-2.74],[v+.83,_+.73,-2.74],.019,r4,4);for(let w=0;w<4;w++){let A=.13+M()*.16;r(v-.58+.37*w,_+.73-A,-2.73,.13,A,.022,w===1?Nr:ne)}}}let b=Je+u*Math.min(e+.81,t.cityChannel-.01),y=Je+u*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),g=(S,v)=>[y,v,S];r(b,.06,-.98,.29,.18,.29,vf),o([b,-.41,-.98],[b,.77,-.98],.48,Ce,12,!0),o([b,.71,-.98],g(-1.84,1.27),.28,Ht,12,!0),o(g(-1.84,1.17),g(-1.84,c+.19),.247,Ht,12,!0),o(g(-1.84,c+.16),g(-2.23,c+.53),.251,Ht,12,!0),o(g(-2.23,c+.53),g(-4.61,c+.53),.251,Ht,12,!0);let x=t.outfallCount?t.cityChannel-.53:e-.55;o(g(-4.6,c+.53),[Je+u*x,c+.53,-4.6],.264,Ht,12,!0);for(let S=0;S<=5;S++){let v=1.16+(c-1.07)*S/5;o(g(-1.84,v-.067),g(-1.84,v+.068),.304,S===3?Nr:ne,10,!0),o(g(-1.84,v),[f,v,-2.74],.058,ii,5)}if(o([b,.52,-.98],[b,.64,-.98],.51,sa,12,!0),!a){let S=f+u*.6;for(let v of Ye)r(S+v*1.11,c-1.37,-5.31,.047,1.56,.048,Ht);r(S,c-1.29,-5.31,1.11,1.29,.024,c4),r(S,c-2.63,-5.31,1.27,.083,.16,ne)}}}function Jm(n,t){let e=.5*t.cityOpenSpan,i=t.outfallCount?t.outfallHeight:6.48;l4(n,t),h4(n,t),g4(n,t,e,Math.max(1.59,i)),b4(n,t,e,i),t.outfallCount&&m4(n,t),(!t.outfallCount||t.riverEnabled)&&p4(n,e),d4(n,e)}var Ac=2*Math.PI,bo=[-1,1],ar=-.72,bl=0,aa=32,ca=33,Af=34,Ke=35,gl=36,cn=37,ns=38,y4=39,Tf=40,t2=41,Km=42,x4=43,e2=44,n2=45,i2=46,Ef=47,Pf=48,M4=49,S4=50,yl=52,la=53,v4=54,_4=55,w4=64;function $m(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function Qm([n,t,e]){let i=1/Math.hypot(n,t,e);return[n*i,t*i,e*i]}function A4(n,t){function e(a,c,u,f,h){let l=h===bl?4:5.125,d=h===bl?.84:h;n(a,c,u,l,d),n(a,u,f,l,d)}function i(a,c,u,f,h,l,d,p=f,m=l,b=0){let y=(g,x)=>[a+(x?b:0)+(g===0||g===3?-1:1)*(x?p:f),c+(x?h:-h),u+(g<2?1:-1)*(x?m:l)];for(let g=0;g<4;g++){let x=(g+1)%4;e(y(g,!1),y(x,!1),y(x,!0),y(g,!0),d)}e(y(0,!0),y(1,!0),y(2,!0),y(3,!0),d),e(y(0,!1),y(3,!1),y(2,!1),y(1,!1),d)}function r(a,c,u,f,h=t?5:8,l=!1){let d=Qm([c[0]-a[0],c[1]-a[1],c[2]-a[2]]),p=Qm($m(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=$m(d,p);function b(y,g){let x=u*Math.cos(g*Ac/h),S=u*Math.sin(g*Ac/h);return[y[0]+p[0]*x+m[0]*S,y[1]+p[1]*x+m[1]*S,y[2]+p[2]*x+m[2]*S]}for(let y=0;y<h;y++){let g=b(a,y),x=b(a,y+1),S=b(c,y+1),v=b(c,y);e(g,x,S,v,f),l&&(n(a,x,g,5.125,f),n(c,v,S,5.125,f))}}function o(a,c,u,f,h,l){i(a,c,u,f+.048,h+.048,.061,Ke),i(a,c,u+.069,f,h,.014,l)}function s(a,c,u,f){n(a,c,u,5.125,f)}return{box:i,face:e,rod:r,light:o,cap:s,preview:t}}function T4({box:n,rod:t,light:e,preview:i},r){let o=V0(r),s=r.citySeed|0,a=()=>(s=Math.imul(s,1664525)+1013904223>>>0,s/4294967296);for(let c=0;c<Math.round(r.cityTowers);c++){let u=Math.floor(c/10),f=c%10,h=[1,2,0,3,4][Math.floor(f/2)]??0,l=f%2?1:-1,d=o?2.16:1,p=ar+((h+.5)*l+a()*.23-.115+.48*(u%2))*5.27*r.citySpread*d,m=(-12.8-u*6.3+a()*1.19)*d-r.citySetback,b=(1.46+a()*.82)*r.citySpread*d,y=(1.55+.85*a())*d,g=r.cityLift,x=-.4+g*(.84+.51*a()),S=(h===0&&u===0?.54:1)*r.cityHeight*(o?1.71:1),v=x+(8.7+u*3.2+a()*(11+u*3))*S,M=c%3===1?n2:e2,_=[Tf,t2,Km,x4][Math.floor(a()*4)]??Tf,w=m+y,A=v-(1.1+3.6*a())*S,P=(a()-.5)*b*.62;n(p,(x+A)/2,m,b,(A-x)/2,y,_);let E=_===Km?.27*l:0;if(n(p+P,(A+v)/2,m,b*.66,(v-A)/2,y*.88,_,b*(.66-Math.abs(E)),y*.88,E*b),n(p,A,m,b+.14,.11,y+.14,cn),n(p+P+E*b,v,m,(.71-Math.abs(E))*b,.146,y*.91,Ke),n(p-b*.76,(A+x)/2,w,.13,(A-x)/2,.14,Ke),c%3!==2&&e(p-b*.76,(A+x)/2,w+.13,.038,(A-x)*.43,M),c%4===0||u<2){let T=Math.max(1,Math.floor((A-x)/(o?8.2:4.8)));for(let C=1;C<T;C++){let R=x+(A-x)*C/T;n(p,R,m,b+.12,.079,y+.14,Ke),C%3===1&&n(p,R-.084,w+.11,b*.91,.027,.029,M)}if(n(p+.49*b,v+.34,m,.23*b,.34,.65*y,la),n(p+P,v+.77,m,.098,.77,.098,Ke),n(p+P,v+1.58,m,.09,.1,.09,Pf),!i&&(n(p+.14*b,v+.65,m-.41,.054,.65,.054,cn),n(p-.5*b,A+.57,m+.54*y,.32,.52,.31,ca),u<2&&c%3===1)){let C=p+P+E*b;t([C,v+.16,m],[C,v+3.06,m],.058,cn,5),n(C,v+2.13,m,.33,.46,.13,la),n(C,v+3.12,m,.085,.074,.09,Pf)}}if(g>0){n(p,x-.49,m,b*.48,.92,y*.48,ca,b+.28,y+.28),n(p,x+.41,m,b+.31,.13,y+.31,Ke),n(p,x+.54,m,b+.29,.061,y+.29,M),n(p,x-1.56,m,b*.42,.14,y*.41,Ke),n(p,x-1.7,m,b*.37,.034,y*.37,yl);for(let T of bo){let C=p+T*b*.77;if(n(C,x-.43,m,b*.21,.72,y*.53,Ke,b*.35,y*.62),n(C,x-1.16,m,b*.19,.048,y*.47,yl),!i&&u<3){n(C,x-1.81,m,.049,.63,.049,cn),n(C,x-2.43,m,.055,.073,.055,Ef);for(let R of bo)t([C,x-.97,m+R*y*.49],[p+T*b*1.03,x+.49,m+R*y],.076,cn,5),n(C,x-.51,m+R*y*.57,.21*b,.29,.081,la)}}}}}function P4({box:n,rod:t,light:e,preview:i},r,o){let s=ar+o*r.cityChannel,a=ar+o*3.23,c=6.12*r.cityWorks,u=-r.depth-.38,f=o===-1?e2:n2;if(r.cityWorks>0){let h=s+o*2.47;n(h,(u+.24)/2,2.44,2.36,(.24-u)/2,5.92,bl),n(h,.04,2.44,2.49,.36,6,aa),n(h,.41,2.44,2.57,.08,6.04,Af),n(s-o*.113,.28,2.44,.039,.032,6,f),n(s+o*3.48,c*.5,2.29,2.35,c*.5,5.67,aa),n(s+o*3.48,c,2.29,2.41,.16,5.77,ca);let l=Math.max(1,Math.floor(c/1.93));for(let y=0;y<l;y++){let g=.67+c*(y+.9)/l;n(s+o*1.37,g,2.31,1.13,.095,5.48,Ke),n(s+o*.19,g+.021,2.31,.08,.08,5.5,cn);for(let x=0;x<6;x++){let S=-2.04+1.82*x;n(s+o*1.1,g-.83,S,.063,.45,.64,x%3===0?la:t2),n(s+o*.21,g+.36,S,.042,.36,.04,Ke),(2*y+x+o)%4!==0&&n(s+o*.34,g-.097,S,.093,.021,.71,f),(y+x)%3===0&&n(s+o*.091,g+.021,S,.021,.081,.47,ns),i||t([s+o*.31,g-.11,S],[s+o*1.17,g-.72,S],.061,Ke,4)}n(s+o*.21,g+.69,2.24,.051,.042,5.44,cn)}let d=Math.max(.66,(r.cityChannel-2.64)*.53),p=ar+o*(2.63+d);n(p,3.22,-2.94,d,3.2,.29,aa),n(a,3.31,-2.41,.48,3.09,.31,ca),n(a,6.52,-2.48,.67,.21,.52,cn),e(a,3.59,-2.08,.091,2.13,f);for(let y of bo)n(a+y*.35,3.36,-2.07,.046,2.92,.094,Ke);for(let y=0;y<6;y++)n(a,1.14+.85*y,-2.07,.47,.043,.062,Ke),i||n(a+o*.39,1.14+.85*y,-1.97,.053,.068,.039,cn);let m=s+o*1.54,b=c*.51+5.56;n(m,6.45,-4.76,2.22,2.34,1.57,ca),n(m,b,-4.65,1.93,2.6,1.32,Tf),n(m,b+2.61,-4.65,2.09,.11,1.48,cn),n(m,b+2.52,-3.13,2.1,.06,.04,f),n(m,b+2.97,-4.38,.95,.37,.64,la),n(m-o*.86,b+3.76,-4.75,.48,1.04,.46,gl),n(m-o*.86,b+4.73,-4.75,.49,.071,.47,Pf);for(let y of bo)n(s+o*.61+.24*y,4.28,-1.86,.027,3.76,.047,cn);for(let y=0;y<25;y++)n(s+o*.61,.64+y*.307,-1.84,.26,.024,.04,ns);if(o===-1){n(ar,3.12,-3.31,2.74,3.21,.32,aa),n(ar,6.33,-3.25,2.78,.073,.17,ns),n(ar,6.06,-2.96,2.74,.065,.043,_4);for(let y=0;y<7;y++)n(ar-2.54+y*.845,3.29,-2.89,.048,2.67,.086,Ke)}}for(let h=0;h<Math.round(r.cityPipes);h++){let l=a+o*(.71+.36*h),d=6.8+(.77+.36*h)*r.cityWorks,p=h%2?.12:.19;t([l,.24,-1.82],[l,d,-1.82],p,gl,12,!0),t([l,d,-5.4],[l,d,-1.78],p,gl,12,!0);for(let m=0;m<=4;m++){let b=.52+(d-.52)*m/4;t([l,b-.057,-1.82],[l,b+.057,-1.82],p+.047,m===3?ns:cn,10,!0)}h%2===0&&n(l,d+.06,-1.68,.06,.091,.08,Ef)}for(let h=o<0?0:1;h<Math.round(r.citySigns);h+=2){let l=Math.floor(h/2),d=-1.02+2.24*l,p=s+o*(.23+.2*(l%2)),m=4.85+Math.sin(h*2.73)*1.4+l*.51,b=.41+.14*(h%3),y=1.34+.45*(h%2);n(p+o*.49,m*.5,d-.29,.082,m*.52,.094,Ke);for(let g of bo)n(p,m+y*.71*g,d-.22,b+.19,.054,.043,cn);n(p,m,d,b+.097,y+.124,.14,Ke),n(p,m,d+.16,b,y,.026,h%3===0?S4:M4),n(p+b*o,m,d+.211,.026,y,.027,f),n(p,m-y,d+.22,b,.031,.024,f);for(let g of bo)n(p+(b+.081)*g,m,d+.014,.031,y*.92,.16,cn);if(l===0)for(let g=0;g<3;g++){let x=a+o*(1.04+.37*g),S=v=>[p+v*(x-p),m+y+v*(7.5-m-y)-4*v*(1-v)*(1.2+g*.33),d-.28-v*1.86];for(let v=0;v<9;v++)t(S(v/9),S((v+1)/9),.022,y4,4)}}}function E4({box:n,rod:t,preview:e},i,r=0){let o=i.outfallWidth*.5,s=i.outfallHeight;for(let a=r;a<Math.round(i.outfallCount);a++){let c=a%2?1:-1,u=ar+c*(i.cityChannel-.53),f=-.27+Math.floor(a/2)*2.18,h=d=>[u+c*d,s,f],l=e?12:24;t(h(0),h(3.41),o+.045,gl,l,!0),t(h(-.025),h(.087),o+.093,cn,l,!0),t(h(-.027),h(-.026),o,v4,l,!0);for(let d of[.19,1.26,2.48,3.32])t(h(d),h(d+.089),o+.085,ns,l,!0);if(!e)for(let d=0;d<10;d++){let p=d*Ac/10,m=Math.sin(p)*(o+.054),b=Math.cos(p)*(o+.054);n(u-.032*c,s+m,f+b,.028,.024,.023,Ke)}if(!V0(i)){if(n(u+c*2.01,s-o-.15,f,1.42,.098,o+.25,ca),s<5.7)n(u+c*2.19,s*.5-.25,f,.36,s*.5+.25,.41,aa);else{n(u+c*2.07,s+1.57,f,1.43,.168,o+.27,Ke),n(u+c*2.07,s+1.73,f,1.51,.067,o+.31,cn),n(u+c*2.07,s-o-.31,f,1.07,.096,o+.13,Ke);for(let p of bo){n(u+c*1.4,s+.58,f+p*(o+.19),.061,1.04+o,.064,cn),n(u+c*2.72,s+.58,f+p*(o+.19),.061,1.04+o,.064,cn);let m=f+p*(o+.24);n(u+c*2.06,s+2.32,m,1.45,.038,.031,cn);for(let b of[.67,1.38,2.07,2.69,3.43])n(u+c*b,s+2.06,m,.029,.28,.031,Ke);n(u+c*2.04,s-o-.37,f+p*o,.86,.06,.058,yl),e||(t([u+c*1.39,s-o-.21,m],[u+c*2.73,s+1.56,m],.05,cn,5),t([u+c*2.73,s-o-.21,m],[u+c*1.39,s+1.56,m],.048,Ke,5),n(u+c*3.04,s+1.56,m,.32,.063,.039,ns),n(u+c*1.08,s+1.56,m,.43,.059,.039,i2))}let d=u+c*2.08;n(d,s+2.04,f,.59,.26,o+.04,la),n(d,s+2.34,f,.61,.055,o+.09,Ke),n(d,s-o-.42,f,.84,.035,.48*o,yl)}n(u+c*.58,s+o+.12,f,.122,.063,.082,Ef)}}}function C4({box:n,face:t,rod:e,preview:i},r){let o=r.barrelScale;for(let[a,{x:c,y:u,z:f}]of Hp(r).entries()){let y=function(g,x,S){return[c+o*S*Math.sin(Ac*g/m),u+o*x,f+o*S*Math.cos(Ac*g/m)]};var s=y;let h=a%2?1:-1,l=-r.depth-.3,d=Math.max(.04,u-.13*o);if(n(c,(l+d)/2,f,.54*o,(d-l)/2,.49*o,bl),n(c,d-.23*o,f,.567*o,.24*o,.516*o,aa),n(c,u-.098*o,f,.638*o,.058*o,.526*o,ns),n(c,u-.025*o,f,.65*o,.025*o,.528*o,Af),n(c,u-.077*o,f+.527*o,.09*o,.025*o,.015*o,i2),r.cityWorks>0){let g=ar+h*(r.cityChannel+.47),x=Math.abs(c-g)*.5;x>.65*o&&n((c+g)/2,u-.081*o,f,x,.078*o,.374*o,Af)}let p=w4+4*a,m=i?16:32,b=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[g,[x,S,v]]of b.entries()){let M=b[g+1];if(!M)break;let[_,w]=M;for(let A=0;A<m;A++)t(y(A,x,S),y(A+1,x,S),y(A+1,_,w),y(A,_,w),v)}if(e([c,u+.675*o,f],[c,u+.699*o,f],.286*o,p+3,m,!0),!i)for(let g=0;g<6;g++){let x=2.37*g+a;e([c+.09*o*Math.sin(x),u+.7*o,f+.08*o*Math.cos(x)],[c+.239*o*Math.cos(x),u+(.72+.14*(g%3)/2)*o,f+.22*o*Math.sin(x)],.045*o,p+2,6,!0)}}}function r2(n,t,e=!1){if(!n.cityBasin&&!n.citySluice&&!n.cityTowers&&!n.cityWorks&&!n.citySigns&&!n.cityPipes&&!n.outfallCount&&!n.barrelCount)return;let i=A4(t,e);if(n.cityBasin>0?Jm(i,n):T4(i,n),V0(n))Xm(i,n);else for(let r of bo)P4(i,n,r);E4(i,n,n.cityBasin>0?2:0),C4(i,n)}var is=114,o2=115,rs=116,ri=117,Cf=118,yo=119;function Rf(n,t,e,i,r,o,s,a=!1){let{block:c}=Mn(n),u=Pt+t*(i-.25),f=a?ri:102,h=Math.max(s+.084,Math.min(-.32,r-1.53));if(r-h<.23)return;let l=o?5:a?8:10,d=o?4:6;for(let y of[-1,1]){let x=function(v,M){let _=Math.cos(v),w=Math.sin(v),A=u+t*.313*(1-_);return Array.from({length:d},(P,E)=>{let T=E*ut/d,C=[_*Math.cos(T),-t*w*Math.cos(T),Math.sin(T)],R=[A+.034*C[0],M+.034*C[1],g+.034*C[2]];return{n:C,v:R}})};var b=x;let g=e+y*.334,S=x(0,h);for(let v=0;v<=l+1;v++){let M=Math.PI*Math.min(v,l)/l,_=x(M,v>l?r:r+.36+Math.sin(M)*.313);for(let w=0;w<d;w++){let A=(w+1)%d,P=S[w],E=_[w],T=_[A],C=S[A];n(P.v,E.v,T.v,5.125,f,P.n,E.n,T.n),n(P.v,T.v,C.v,5.125,f,P.n,T.n,C.n)}S=_}c(u+t*.376,r+.027,g,.14,.055,.14,a?Cf:103),c(u+t*.11,h,g,.3,.068,.071,f)}let p=Math.max(1,Math.round((r-h-.08)/.29)),m=(r-h-.08)/p;for(let y=0;y<p;y++)c(u,r-(y+.56)*m,e,.1,.048,.676,f)}function R4(n,t,e){for(let i=0;i<t.seats;i++){let r=i%2?1:-1,o=r>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),s=Ot+t.service+(t.length-t.service)*(Math.floor(i/2)+.5)/o,a=Pt+r*(t.half+t.deck*.59),c=el(n,[a,t.edge-.05,s],r>0?0:Math.PI,1),u=2.36+.12*Math.sin(i*17),f=Math.min(1.57,t.deck*.39);ke(c,[0,0,0],[0,u+.09,0],.033,ri),se(c,[0,0,0],[[0,.23,ri],[.12,.18,ri],[.19,0,ri]],8);let h=e?12:24,l=(d,p,m)=>{let b=d*ut/h+i*.54;return[f*p*Math.cos(b),u-m,f*p*Math.sin(b)]};for(let d=0;d<h;d++){let p=Math.floor(d/(h/12))%2?yo:rs,m=v=>!e&&v%2?.047:0,b=l(d,.48,.112+m(d)*.33),y=l(d+1,.48,.112+m(d+1)*.33),g=l(d+1,1,.52+m(d+1)),x=l(d,1,.52+m(d));c([0,u,0],y,b,p),c(b,y,g,p),c(b,g,x,p);let S=l(d,.99,.655+m(d)*1.62);c(x,g,S,p),c(g,l(d+1,.99,.655+m(d+1)*1.62),S,p)}for(let d of[-1,1]){let p=d*.63;mt(c,[-.37,.36,p],.64,.05,.322,rs),mt(c,[.54,.575,p],.36,.05,.322,yo,-.65),mt(c,[.7,.764,p],.107,.044,.257,rs,-.65),mt(c,[-.55,.418,p],.13,.014,.331,yo);for(let m of[-.76,.31])mt(c,[m,.178,p],.033,.186,.281,ri,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let b=p+m;ke(c,[-1.02,.36,b],[.26,.36,b],.027,ri),ke(c,[.26,.36,b],[.847,.8,b],.027,ri)}}}}function L4(n,t,e,i){let{block:r}=Mn(n),o=so(n,5.125),s=Ot+t.service,a=t.end-s;if(a<.4)return;let c=Math.ceil(a/2.33);for(let u of[-1,1]){let f=Pt+u*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),h=t.edge-.05+e;for(let l=0;l<=c;l++){let d=s+.08+(a-.16)*l/c;ke(o,[f,t.edge-.084,d],[f,h,d],.044,ri),i||r(f,t.edge-.035,d,.17,.058,.17,ri)}ke(o,[f,h,s],[f,h,t.end],.049,yo,8),e>.28&&ke(o,[f,h-e*.45,s],[f,h-e*.45,t.end],.033,ri),r(f,t.edge+.008,s+a*.5,.075,.133,a,yo)}}function k4(n,t,e,i){let{block:r}=Mn(n),o=so(n,5.125),s=t.stepRun/i,a=Math.min(.235,(t.edge+e-t.rise)/(i+1)),c=Math.min(2.68,t.half*.89),u=Pt+Math.max(0,t.half-t.radius-c*.5);for(let d=0;d<i;d++){let p=t.edge-(d+1)*a,m=t.end-(d+.5)*s;r(u,(p-e)*.5,m,c,p+e,s,is,!0),r(u,p-.015,m-s*.5+.021,c+.003,.039,.061,yo)}let f=u-c*.5+.118,h=[f,t.edge+.81,t.end+.106],l=[f,t.edge+.81-a*i,t.end-s*(i-.5)];for(let d of[h,l])ke(o,[d[0],d[1]-.836,d[2]],d,.034,ri);ke(o,h,l,.042,ri)}function I4(n,t,e){let{face:i}=Mn(n),{radius:r,half:o,edge:s,end:a,coping:c}=t,u=Math.min(c,t.apron),f=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function h(p,m,b,y){return f.map(([g,x])=>[p+b*(g===1?c:g),s+x,m+y*(g===1?u:g)])}function l(p,m){for(let y=1;y<p.length;y++)i(p[y-1],m[y-1],m[y],p[y],o2);let b=([y,,g])=>[y,s-.014,g];n(b(p[5]),b(m[5]),b(m[6]),4,.74),n(b(p[5]),b(m[6]),b(p[6]),4,.74)}for(let p of[-1,1]){let m=Pt+p*o,b=h(m,Ot+r,p,0),y=h(m,a-r,p,0);p>0?l(b,y):l(y,b)}if(l(h(Pt+o-r,a,0,1),h(Pt-o+r,a,0,1)),!r)return;let d=Math.max(3,Math.ceil(Math.sqrt(r)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let b=Pt+p*o,y=m>0?a:Ot,g=s-.047,x=([M,,_])=>[M,e,_],S=[0,0,0],v=[];for(let M=0;M<=d;M++){let w=(p===m?M:d-M)*Math.PI/(2*d),A=p*Math.cos(w),P=m*Math.sin(w),E=[b+r*(A-p),g,y+r*(P-m)],T=h(E[0],E[2],A,P);M&&(n([b,g,y],S,E,5.125,rs),n([b,g-.014,y],[S[0],g-.014,S[2]],[E[0],g-.014,E[2]],4,.74),i(S,x(S),x(E),E,is),l(v,T)),v=T,S=E}}}function D4(n,t,e){let{block:i}=Mn(e);if(n.riverEnabled||n.waterwayEntry!=="Match"||t.channel||t.indoor&&n.hallBack||n.region==="Power station")return;let r=t.half+t.deck;if(t.indoor||n.resortWeir<=t.edge){i(Pt,(t.edge-8)/2,Ot-.58,r*2,t.edge+8,1.16,is,!0);return}let o=Math.min(2.95,t.half),s=n.resortWeir;i(Pt,(s-8)/2,Ot-1.26,o*2,s+8,2.44,is,!0),i(Pt,s-.002,Ot-.67,o*2+.13,.111,1.63,ri),i(Pt,s-.139,Ot+.068,o*2+.13,.12,.15,yo),i(Pt,s*.5-.205,Ot-.005,o*2-.25,s-.03,.084,Cf);for(let a of[-1,1]){let c=r-o;for(let u=0;u<3;u++){let f=Pt+a*(o+(u+.5)*c/3),h=s*(1-u*.288);i(f,(h-8)/2,Ot-1.12,c/3,h+8,2.23,rs,!0),i(f,h+.057,Ot-1.12,c/3+.13,.143,2.35,o2),i(f,h-.106,Ot,c/3,.146,.047,yo)}}}function s2(n,t,e=!1){let i=Ka(n),{half:r,length:o,end:s,rise:a,edge:c,deck:u,apron:f}=i,{face:h,block:l}=Mn(t),d=Ot+o*.5,p=-n.depth,m=p-.04,b=Pt-r,y=Pt+r,g=A=>[[b,p+a+A,s],[y,p+a+A,s],[y,p+A,Ot],[b,p+A,Ot]];h(...g(.036),is);let[x,S,v,M]=g(0);t(x,S,v,4,.74),t(x,v,M,4,.74);let _=Dn(n)==="landscape"?c-.053:Math.max(.04,c-.053),w=r+u;D4(n,i,t);for(let A of[-1,1]){let P=Pt+A*r,E=P+A*u*.5;l(E,(_+m)*.5,d,u,_-m,o,is,!0),l(E,_-.029,d,u-.012,.07,o-.003,rs),i.grate>0&&l(P+A*(i.coping+i.grate*.5+.025),_,d,i.grate,.03,o,Cf)}l(Pt,(_+m)*.5,s+f*.5,w*2,_-m,f,is,!0),l(Pt,_-.026,s+f*.5,w*2-.013,.067,f-.003,rs),I4(t,i,p),n.resortSteps&&k4(t,i,n.depth,Math.round(n.resortSteps)),n.resortRail&&L4(t,i,n.resortRail,e),i.seats&&R4(t,i,e);for(let A of[-1,1])for(let P of Wp(n,i,A).places){let E=p+a*(P+.37)/o+.036;Rf(t,A,Ot+P,r,c,e,E,!0)}return i}var rn=100,Ri=101,oi=102,Li=103,Lf=104,F4=105,a2=106,xo=107,N4=108,Tc=109,c2=110,B4=111,l2=112,U4=113;function O4(n,t,e,i){let{block:r,face:o}=Mn(t),{hallHeight:s,hallDeck:a,hallWidth:c,hallLength:u}=n,f=u*n.hallPassages,h=Math.min(n.hallBeam,e*.36),l=Math.min(e-h*1.5,u-h),d=a+Math.min(s-a-.48,3.35+n.hallArch*1.62),p=Math.min(n.hallArch*l*.51,d-a-1.9),m=n.hallBack&&!n.riverEnabled&&n.waterwayEntry==="Match",b=Math.min(2.85,c-.1);if(m){r(Pt,-1.32,Ot-1.78,c*2,15.32,2.78,rn,!0),r(Pt,2.6,Ot-.335,c*2-.04,7.12,.14,N4),r(Pt,6.356,Ot-.93,b*2,.115,2.06,oi),r(Pt,6.216,Ot+.001,b*2+.08,.179,.16,Li),r(Pt,6.128,Ot+.025,b*2-.04,.036,.127,B4),r(Pt,6.84,Ot-2.22,c*2,1.17,.26,Tc),r(Pt,6.72,Ot-2.06,b*2-.21,.056,.07,c2);let y=Math.min(s,7.26);r(Pt,y+.19,Ot-1.31,c*2,.38,2.82,Ri),r(Pt,y+.02,Ot+.04,c*2+.03,.064,.16,xo),n.hallCeiling===1&&r(Pt,(s+y)/2,Ot-.64,c*2,s-y,1.31,rn);for(let g of[-1,1]){let x=Pt+g*c,S=c-b;r(x-g*S*.5,6.49,Ot-.87,S,.31,1.85,rn),r(x-g*.12,2.9,Ot-.19,.24,6.74,.38,xo),r(x-g*.12,2.9,Ot+.02,.05,6.67,.056,oi),S>.48&&r(x-g*S*.5,(y+6.4)*.5,Ot-.96,S,y-6.4,1.82,rn)}}for(let y of[-1,1]){let g=Pt+y*c,x=g+y*h*.5,S=x+y*l*.5,v=e-l-h*.5,M=Ot-f*.5,_=(s+a)*.5;r(g+y*e*.5,(a-9)/2,M,e,a+9,f,rn,!0),r(S,s-.11,M,l+.04,.24,f,Tc),r(g,(s-9)/2,M,h-.025,s+9,f,Tc),r(x+y*(l+v*.5),_,M,v,s-a,f,Tc),r(S,_,Ot-f,l+.18,s-a,.25,Li);for(let w=0;w<n.hallPassages;w++){let A=Ot-w*u+.018,P=A-.48,E=d-.002;if(r(S,(s+d)/2,(A+P)*.5,l+.02,s-d,.48,rn),p>.01){let C=i?6:14;for(let R=0;R<C;R++){let L=Math.PI*R/C,k=Math.PI*(R+1)/C,I=S-l*.5*Math.cos(L),D=S-l*.5*Math.cos(k),N=E-p*(1-Math.sin(L)),B=E-p*(1-Math.sin(k)),F=d+.008;o([I,N,A],[D,B,A],[D,F,A],[I,F,A],rn),o([I,N,P],[I,F,P],[D,F,P],[D,B,P],Tc),o([I,N,P],[D,B,P],[D,B,A],[I,N,A],xo)}}let T=A-.36*u;r(S,d+.1,T,l+.064,.25,.28,Li),r(S,d-.06,T,l*.56,.08,.152,c2);for(let C of[-1,1])r(S+C*(l*.5-.038),a+.15,A-u*.5,.095,.29,u-.035,xo),i||r(S+C*(l*.5-.025),a+1.09,A-u*.5,.084,.046,u-.022,oi)}}}function kf(n,t,e=!1){if(n=Q0(n),n.resortEnabled&&s2(n,t,e),n.hallBypass||!n.hallBays)return;let{face:i,block:r}=Mn(t),o=Math.round(n.hallBays),s=n.hallLength,a=n.hallHeight,c=n.hallDeck,u=n.hallWidth,f=n.hallBeam,h=Math.min((s-f)*.63*n.hallArch,a-c-.82),l=Math.round(n.hallAisles),d=2.5+l*s,p=Ot+o*s,m=(Ot+p)/2,b=u+d,y=o*s,g=s*.48,S=h*(1-Math.sqrt(1-Math.min(1,g/(s-f))**2))>.21,v=9;function M(A,P,E,T,C,R){r(A,(P-v)/2,E,T,P+v,C,R,!0)}if(M(Pt,-n.depth+.014,m,b*2+.2,y+.2,rn),n.hallPassages&&O4(n,t,d,e),n.hallBack&&!n.hallPassages){if(!n.riverEnabled&&n.waterwayEntry==="Match"){M(Pt,6.36,Ot-1.22,b*2,2.37,rn),r(Pt,6.354,Ot-.23,Math.min(u*2,8),.083,.65,oi),r(Pt,6.23,Ot-.004,Math.min(u*2,8),.17,.085,Li),r(Pt,a-.1,Ot-1.5,b*2,.23,3,Ri),r(Pt,(a+6.2)/2,Ot-2.71,b*2,a-6.17,.32,Li);for(let A of[-1,1])r(Pt+A*(u+d/2),6.46,Ot-.93,d,.24,1.8,Ri),r(Pt+A*(u+d/2),a-.28,Ot-2.34,d,.032,.1,Lf)}}else!n.hallBack&&!n.riverEnabled&&n.waterwayEntry==="Match"&&(r(Pt,6.63,Ot-.2,2*u,.23,.57,oi),r(Pt,(a+6.69)/2,Ot-.37,2*u,a-6.69,.15,Ri));r(Pt,(a-v)/2,p+.75,b*2,a+v,.2,Ri);let _=n.hallCeiling*b,w=b-_;if(n.hallSlats&&w>.12){let A=Math.min(1.31,w*.39),P=a+A;if(r(Pt,a+A*.5,Ot,w*2+.51,A,.79,rn),n.hallBack&&n.hallPassages&&!n.riverEnabled&&n.waterwayEntry==="Match"){let T=a-7.5;r(Pt,a-T*.5,Ot-.22,u*2,T,.61,rn)}for(let T of[-1,1])r(Pt+T*w,a+A*.5,m,.32,A,y+.45,rn);let E=Math.min(n.hallSlats,Math.ceil(w/.45));for(let T=1;T<E;T++){let C=Pt+w*(2*T/E-1);r(C,P-.123,m,.112,.23,y,oi),r(C,P-.268,m,.155,.061,y,Li)}for(let T=0;T<=o;T++){let C=Ot+T*s;r(Pt,P-.26,C,w*2+.36,.56,.22,Ri),r(Pt,P-.54,C,w*2+.28,.052,.31,xo)}}for(let A of[-1,1]){let P=Pt+A*(u+d/2);M(P,c,m,d,y,rn),r(Pt+A*(u+.018),c-.046,m,.097,.105,y,xo),n.hallPassages&&(r(Pt+A*(u+.14),c+.003,m,.083,.017,y-.06,Li),r(Pt+A*(u+.32),c+.004,m,.18,.016,y-.08,n.hallSigns?a2:xo)),r(Pt+A*b,(a-v)/2,m,.26,a+v,y+.71,rn),r(Pt+A*(b-_/2),a+.17,m,_,.34,y+.48,Ri);for(let E=0;E<=l;E++){let T=Pt+A*(u+.24+E*s);for(let C=0;C<=o;C++){let R=Ot+C*s;if(M(T,a+.03,R,f,f,rn),r(T,c+.13,R,f+.113,.27,f+.113,xo),r(T,a-.34,R,f+.21,.36,f+.18,Ri),C===o)continue;let L=R+s/2;if(r(T,a-.22,L,f,.44,s,Ri),h>0){let I=e?6:16,D=(s-f)/2,N=T-f/2,B=T+f/2,F=a-.431,O=F+.006;for(let V=0;V<I;V++){let Y=Math.PI*V/I,$=Math.PI*(V+1)/I,J=L-D*Math.cos(Y),ct=L-D*Math.cos($),yt=F-h*(1-Math.sin(Y)),xt=F-h*(1-Math.sin($));i([N,yt,J],[N,xt,ct],[N,O,ct],[N,O,J],rn),i([B,yt,J],[B,O,J],[B,O,ct],[B,xt,ct],rn),i([N,yt,J],[B,yt,J],[B,xt,ct],[N,xt,ct],rn)}}let k=T+A*(E===l?1.07:s*.5);if(Math.abs(k-Pt)>b-_||E===0){let I=E===0?T-A*(f*.5+.065):k,D=a-(E===0?.68:.132);r(I,D,L,.36,.13,g+.12,Li);for(let N of[-1,1]){r(I+N*.077,D-.072,L,.069,.047,g,Lf);let B=L+N*g*.37;E>0?r(I,a-.034,B,.21,.11,.074,oi):S||r(I+A*.102,a-.508,B,.17,.285,.071,oi)}}}}if(!n.resortEnabled)for(let E=0;E<n.hallRails;E++){if((E%2?1:-1)!==A)continue;let T=Ot+s*(.53+Math.floor(E/2));if(T>p-.56)break;Rf(t,A,T,u,c,e,-n.depth+.014)}}for(let A=0;A<=o;A++){let P=Ot+A*s;if(_<b&&n.hallPassages)for(let E of[-1,1]){let T=Math.max(_,d+.1);r(Pt+E*(b-T*.5),a-.15,P,T,.3,.27,Ri)}else r(Pt,a-.15,P,b*2,.3,.27,Ri);if(A<n.hallSigns){let E=Pt+(A%2?1:-1)*(u-1.12),T=a-1.24;r(E,T,P,1.29,.53,.137,Li),r(E,T,P,1.17,.434,.182,F4);for(let C of[-.48,.48])r(E+C,T+.61,P,.025,.83,.025,oi);if(n.hallPassages&&n.hallCeiling<1&&r(E,a-.16,P,2.92,.24,.19,Ri),!n.hallStairs&&A<o){let C=A%2?1:-1,R=Pt+C*(u+1.09),L=P+s*.5,k=Math.min(2.47,s-f-.24);for(let I of[-1,1])r(R,c+.198,L+I*k*.34,.44,.39,.087,Li),r(R,c+.019,L+I*k*.34,.57,.055,.14,oi),r(R+C*.207,c+.58,L+I*k*.34,.067,.51,.054,oi);for(let I=0;I<3;I++)r(R+C*(I-1)*.165,c+.419,L,.153,.061,k,l2);r(R+C*.193,c+.75,L,.076,.24,k,l2)}}}for(let A=0;A<Math.min(o*2,n.hallStairs);A++){let P=A%2?1:-1,E=Math.floor(A/2),T=Ot+(E+.16)*s,C=Math.min(s,d-.24),R=Pt+P*(u+.24+C*.5),L=Math.min(2.24,C*.68,C-f),k=Math.min(n.hallStep,a-c-2.32),I=Math.ceil(k/.179),D=s*.72/I;for(let B=0;B<I;B++){let F=c+k*(B+1)/I,O=T+(I-B-.5)*D;r(R,(c+F)/2,O,L,F-c,D,rn,!0),r(R,F-.016,O+D*.47,L,.033,.042,a2)}let N=c+k;r(R,c+k*.5,T-.37,L,k,.74,rn,!0),r(R,(a+c)*.5,T-.752,L+.14,a-c,.34,rn),r(R,N+.97,T-.541,L*.66,1.94,.092,Li);for(let B of[-1,1]){r(R+B*L*.149,N+.93,T-.489,L*.292,1.85,.017,U4);let F=R+B*(L*.5-.081),O=so(t,5.125),V=[F,N+.85,T+D*.47],Y=[F,c+.85+k/I,T+(I-.53)*D];ke(O,V,Y,.037,oi),ke(O,[F,V[1],T-.58],V,.037,oi);for(let $ of I===2?[0,1]:[0,Math.floor(I*.5),I-1]){let J=T+($+.47)*D,ct=N-k*$/I;ke(O,[F,ct,J],[F,ct+.85,J],.029,oi)}}r(R,N+1.984,T-.52,L*.7,.098,.23,Li),r(R,N+1.987,T-.391,L*.62,.06,.047,Lf)}}var Zt=-.72,Hn=Math.PI*2,me=[-1,1],Pc=120,If=121,ha=122,Br=123,Ec=124,Ur=126,Cc=127,Vt=140,on=141,_e=142,Fe=143,Wn=144,Ii=145,si=146,ai=147,qn=148,Df=149,Rc=150,Or=151,ua=152,h2=153,Mi=154,Yi=155,Si=156,u2=157,Mo=158,Xn=159;var jt=161,So=162,f2=163,d2=170,fe=[0,0,1],le=[0,1,0],{sin:xl,cos:Ml,hypot:Sl}=Math;function st(n,t,e=1){return[n[0]+t[0]*e,n[1]+t[1]*e,n[2]+t[2]*e]}function Bn(n,t,e){return st(n,st(t,n,-1),e)}function cr(n,t){return[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]]}function ki(n){let t=Sl(...n)||1;return[n[0]/t,n[1]/t,n[2]/t]}function Te(n,t,e,i){return r=>{let o=1-r,s=o*o*o,a=3*o*o*r,c=3*o*r*r,u=r*r*r;return[s*n[0]+a*t[0]+c*e[0]+u*i[0],s*n[1]+a*t[1]+c*e[1]+u*i[1],s*n[2]+a*t[2]+c*e[2]+u*i[2]]}}function p2(n,t){let{block:e,face:i}=Mn(n);function r(l,d,p,m,b=8,y=1,g=!0,x=fe){let S=t?Math.ceil(m*.58):m,v=t?Math.max(4,Math.ceil(b*.6)):b,M=P=>typeof d=="number"?d:d(P),_=[],w=[],A=x;for(let P=0;P<=S;P++){let E=P/S,T=l(E),C=Math.max(0,E-.001),R=Math.min(1,E+.001),L=st(l(R),l(C),-1),k=ki(L),I=cr(A,k),D=ki(Sl(...I)<.01?cr(Math.abs(k[2])>.94?le:fe,k):I);A=cr(k,D);let N=M(E),B=(M(R)-M(C))/Math.max(1e-6,Sl(...L)),F=[],O=[];for(let V=0;V<v;V++){let Y=Hn*V/v,$=Ml(Y),J=xl(Y);F.push(st(st(T,D,$*N),A,J*N*y)),O.push(ki(st(st(st([0,0,0],D,$),A,J/y),k,-B)))}for(let V=0;V<v;V++){let Y=(V+1)%v,$=F[V],J=F[Y],ct=_[V],yt=_[Y];!$||!J||(ct&&yt&&(n(ct,yt,J,5.125,p,w[V],w[Y],O[Y]),n(ct,J,$,5.125,p,w[V],O[Y],O[V])),g&&P===0&&n(T,J,$,5.125,p),g&&P===S&&n(T,$,J,5.125,p))}_=F,w=O}}function o(l,d,p,m,b=9){r(y=>Bn(l,d,y),p,m,1,b)}function s(l,d,p,m,b=20){o(st(l,fe,-p/2),st(l,fe,p/2),d,m,b)}function a(l,d,p,m){r(b=>st(l,[Ml(Hn*b)*d,xl(Hn*b)*d,0]),p,m,44,8,1,!1)}function c(l,d,p,m,b,y=0){let g=Ml(y),x=xl(y),S=(T,C,R)=>st(l,[T*g-C*x,T*x+C*g,R]),v=m/2,M=.16*Math.min(d,p),_=t?0:Math.min(.08,M*.31,.32*m),w=(T,C=0)=>{let R=d/2-C,L=p/2-C;return[S(-R+M,-L,T),S(R-M,-L,T),S(R,-L+M,T),S(R,L-M,T),S(R-M,L,T),S(-R+M,L,T),S(-R,L-M,T),S(-R,-L+M,T)]},A=w(-v),P=w(v-_),E=_?w(v,_):P;for(let T of[0,1,2,3,4,5,6,7]){let C=[1,2,3,4,5,6,7,0][T];i(A[T],A[C],P[C],P[T],b),_&&i(P[T],P[C],E[C],E[T],b),T&&T<7&&(n(E[0],E[T],E[C],5.125,b),n(A[0],A[C],A[T],5.125,b))}}function u(l,d,p=1,m=ai){let b=Math.max(1,Math.ceil(Sl(...st(d,l,-1))/1.25));for(let y=0;y<=b;y++){let g=Bn(l,d,y/b);e(g[0],g[1]+p/2,g[2],.055,p,.055,m)}o(st(l,le,p),st(d,le,p),.036,m,6),t||o(st(l,le,p*.49),st(d,le,p*.49),.023,m,5)}function f(l,d,p,m,b,y=p){let g=ki(cr(st(d,l,-1),fe));function x(M,_,w,A){return st(st(M,g,w*_*.5),fe,A*m*.5)}let S=[x(l,p,-1,-1),x(l,p,1,-1),x(l,p,1,1),x(l,p,-1,1)],v=[x(d,y,-1,-1),x(d,y,1,-1),x(d,y,1,1),x(d,y,-1,1)];for(let M of[0,1,2,3]){let _=[1,2,3,0][M];i(S[M],v[M],v[_],S[_],b)}i(S[0],S[1],S[2],S[3],b),i(v[3],v[2],v[1],v[0],b)}function h(l,d,p){o(st(l,le,-4),l,d,p,16);let m=b=>st(l,[d*.94*Ml(b*Hn/10),-.034,d*.94*xl(b*Hn/10)]);for(let b=0;b<10;b++)n(st(l,le,-.034),m(b+1),m(b),4,.74)}return{tube:r,rod:o,disc:s,torus:a,beam:f,block:e,face:i,panel:c,railing:u,foot:h,preview:t}}var{sin:Nf,cos:g2}=Math;function m2({rod:n,block:t},e,i){n(e,st(e,le,i),.052,Vt,6),n(e,st(e,le,i*.57),.096,jt,7),t(e[0],e[1]+i,e[2],.12,.22,.12,si)}function Ff({block:n,beam:t,railing:e},i,r,o,s){n(i,r,o,s,.18,1.32,Or),n(i,r-.13,o+.63,s,.16,.13,jt);for(let a of me){let c=i+a*(s/2-.53);t([c,r-.83,o-.55],[c-.37*a,r-.1,o+.37],.16,.27,Vt),n(c,r-.18,o+.68,1.05,.13,.14,Wn)}e([i-s/2,r+.08,o+.61],[i+s/2,r+.08,o+.61],.89,ai)}function b2(n,t){let{block:e,panel:i,beam:r,rod:o,disc:s,tube:a,preview:c}=n,u=t.machinePylons;for(let f of me){let h=u*(f===1?.87:1),l=Zt+f*(t.machineWidth+2.48),d=(b,y,g)=>[l+f*b,y,g];e(l,h*.5-1.8,-4.51,4.25,h+3.6,5.42,Yi,!0),e(l+f*2.1,h*.45-1.6,-6.9,2.74,h*.9+3.2,4.82,jt,!0),i(d(.3,h*.51,-1.87),3.58,h*.95,.53,Vt);let p=Math.max(1,Math.round(h/3.3)),m=h/p;for(let b=0;b<p;b++){let y=(b+.5)*m;i(d(.14,y,-1.34),3.48,m*.86,.62,b%2?jt:So),i(d(.64,y,-.99),1.94,m*.59,.22,qn);for(let g=0;g<4;g++)e(l+f*(.03+g*.36),y,-.863,.16,m*.48,.12,Vt);if(i(d(-1.16,y,-1.02),.72,m*.74,.31,b%2?Mi:jt),i(d(-1.16,y+.21*m,-.84),.34,.13*m,.09,b%2?si:Ii),!c)for(let g of me)s(d(1.49,y+g*m*.33,-.995),.076,.09,Vt,6)}for(let b of me){let y=d(b*2.39,-.56,-.89),g=d(b*1.41,h*.49,-1.11);r(y,g,.98,1.22,jt,.66),r(st(y,fe,.68),st(g,fe,.68),.58,.27,Mi,.41),r(st(y,fe,.86),st(g,fe,.86),.29,.17,Vt,.17);let x=l+f*(2.32+.32*b);o([x,-1,-.78],[x,h*.81,-.78],.121,Si,8);for(let S=0;S<p;S++){let v=(S+.21)*m*.83;o([x,v,-.78],[x,v+.123,-.78],.169,jt,8)}}i(d(0,h-.3,-3.49),4.81,1.17,4.43,jt),i(d(0,h-.13,-1.09),3.76,.61,.44,Mo),e(l,h+.23,-.86,4.88,.11,.49,_e),h>5&&Ff(n,l,h*.43,-.23,4.74),h>10&&Ff(n,l,h-.73,-.46,4.94);for(let b=0;b<3;b++){m2(n,d(1.51-b*1.15,h,-2.93),1.41+(b===0?2.19:.41*b));let y=d(1.01+b*.29,h*.83,-.72);a(Te(y,st(y,[0,-2.3,.17]),d(5.23,h*.37,.11*b),d(7.9,h*.76,-6)),.045+.016*b,Fe,13,6)}e(l+f*6.54,h*.54-1.8,-9.62,4.23,h*1.08+3.6,5.61,jt);for(let b=0;b<4;b++){let y=-10.2-b*.46,g=4.8+1.05*b,x=h*(1.02+.26*Nf(.73+3*b+f));e(l+f*g,x*.5-1.6,y,1.76,x+3.2,4.7,Yi),e(l+f*g,x-.51,y+2.37,1.42,.29,.14,Mo),b%2&&m2(n,d(g,x,y),1.93)}}}function z4({disc:n,torus:t,rod:e,tube:i,block:r},o,s,a){let c=(u,f,h)=>st(o,[s*u,f,h],a);i(Te(c(.91,4,-.54),c(.91,.29,-.54),c(0,1.7,.24),c(0,-.09,.24)),.218*a,Si,13,10),e(c(0,-.16,.24),c(0,-4.81,.24),.214*a,Si,9);for(let u of[-1.2,-.31,.3])e(c(0,u-.065,.24),c(0,u+.065,.24),.292*a,jt,10);r(...c(0,0,.19),.55*a,.43*a,.51*a,Vt),n(c(0,0,.47),.25*a,.24*a,_e,12),n(c(0,0,.64),.083*a,.37*a,jt,8),t(c(0,0,.83),.41*a,.053*a,Rc);for(let u=0;u<5;u++){let f=Hn*u/5;e(c(0,0,.83),c(.4*Nf(f),.4*g2(f),.83),.032*a,Rc,6)}}function y2(n,t){let{block:e,rod:i,beam:r,tube:o,panel:s,disc:a,railing:c}=n,u=Math.round(t.machineLab),f=Math.max(5.6,t.machineWidth+1.39),h=6.43+u*3.36;e(Zt,h/2-1.72,-6.86,2*f+3.8,h+3.44,1.55,Yi,!0);for(let l=0;l<u;l++){let d=6.41+3.36*l,p=Zt+(l%2?1.89:-1.89);e(Zt,d+2.86,-5.17,2*f+1,.48,1.88,jt),e(p,d+1.69,-5.69,6.8,1.99,.81,Vt);for(let m=0;m<9;m++){let b=p+(m-4)*.73;e(b,d+1.89,-5.21,.64,1.17,.15,m===2+l?Fe:Mo),e(b,d+1.12,-5.24,.64,.33,.14,qn)}Ff(n,Zt,d+.12,-4.42,f*2+.4);for(let m of me){let b=Zt+m*(f-.17);e(b,d+2.47,1.44,.56,1.51,14.76,jt);for(let y of[-3,1.21,5.42])r([b,d+.89,y],[b-1.47*m,d+2.66,y],.23,.23,jt),e(b-m*1.27,d+2.16,y,1.59,.21,.38,Fe),e(b-m*1.27,d+2.01,y,1.43,.087,.19,u2)}}for(let l of me){let d=Zt+l*f,p=(y,g,x)=>[d+y*l,g,x];e(d+l*1.08,h*.5-1.75,1.24,1.81,h+3.5,15.29,Yi,!0);for(let y=0;y<4;y++){let g=-3.86+y*3.88;e(d,h*.5,g,.68,h,1.1,jt),e(d-l*.2,1.12,g,.44,2.26,1.29,Xn),l===1&&e(Zt,h-.08,g,f*2,.52,.46,Vt),z4(n,p(-.59,3.29-y*.17,g+.9),l,1.24-y*.063);for(let x=0;x<3;x++){let S=5.54+.42*x,v=p(-.42,S,g),M=p(-.42,S,g+3.88);i(v,M,x===2?.132:.183,x===1?Xn:jt,9),i(v,st(v,fe,.15),.221,_e)}}e(d-.49*l,1.74,1.27,1.39,.18,14.45,Or),c(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,Si);let m=Zt+l*2.42,b=[m,5.27,-2.72];o(Te([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,jt,16,12);for(let y=0;y<3;y++){let g=m+l*(1.21+y*.56),x=6.63+y*.21;o(Te([g,3.47,-3.01],[g,7.62,-3.01],[g,x,-3.14],[g,x,-6.54]),.13,y===1?Si:Vt,11,8)}s(st(b,le,.18),1.02,.71,.2,Vt),e(Zt+l*2.64,5.59,-2.62,.43,.098,.11,si),a(st(b,fe,.13),.107,.08,_e,8),e(Zt+l*1.66,3.16,-2.982,.14,6.17,.15,Wn),e(d-l*.33,6.78,1.72,.56,.49,13.04,Vt)}}function x2({rod:n,tube:t,block:e,preview:i},r){let o=Math.round(r.machineCables),s=Math.max(4.75,r.machineWidth+.93),a=Math.max(7.92,r.machinePylons*.91,6.23+Math.round(r.machineLab)*2.84);for(let c=0;c<o;c++){let u=-2.85+c*1.48,f=a+.61*Nf(c*4.77),h=.83+1.69*(.5+.5*g2(c*13.79));for(let l of me){let d=Zt+l*s;n([d,-2,u],[d,f+.29,u],.157,jt,8),e(d,f,u,.73,.51,.46,Vt),e(d,f+.28,u,.43,.11,.28,si),c&&n([d,f-.23,u],[d,f-1.1,u-1.48],.093,jt,7)}for(let l=0;l<(i?2:4);l++){let d=[Zt-s,f,u+.087*l],p=[Zt+s,f-.13,u+.087*l],m=h*(1+l*.16),b=Te(d,st(d,[.29*s,-m,.57]),st(p,[-.44*s,-m+.22*l,.57]),p);if(t(b,l===0?.094:.049,l===3?Si:Fe,20,6),l===0)for(let y of[.14,.89])n(b(y-.008),b(y+.008),.138,_e,7)}}}function Bf(n,t,e){let{block:i,foot:r,beam:o,panel:s,rod:a,tube:c,preview:u}=n,{y:f,z:h}=op(t),l=Zt+e*za(t),d=(m,b,y)=>[l+m*e,f+b,h+y];r(d(.15,-.23,-.19),.439,jt);for(let m=0;m<3;m++){let b=-.31-m*.27;a(d(.15,b-.059,-.19),d(.15,b+.059,-.19),.464,m===1?on:Vt,14)}for(let m of me)o(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,_e);i(...d(.21,-.221,-.17),1.62,.197,.98,Vt),i(...d(.21,-.217,.34),1.46,.132,.034,Wn),s(d(.21,-.091,-.21),1.38,.123,.81,Mi),i(...d(.29,-.023,.013),.56,.048,.063,si);for(let m of me){let b=d(.24+m*.54,.003,-.19);a(st(b,le,-.17),st(b,le,.087),.057,jt,7),i(...b,.26,.111,.16,Si)}if(t.machineArms<.5)o(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,jt),o(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,jt);else{let m=d(t.machineWidth-za(t),1.52-f,.12);c(Te(m,st(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,Fe,13,7)}s(d(.034,.796,-.14),.288,.386,.387,jt),c(Te(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,Fe,9,6),a(d(.061,.683,-.114),d(.026,.27,-.045),.119,Si),a(d(.027,.31,-.052),d(0,.078,0),.076,_e),a(d(0,.089,0),d(0,-.009,0),.078,f2,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=u?2:1){let b=.033+.019*Math.sin(Hn*.29*m);a(d(0,-b,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),d2+m/256,5)}}function M2(n,t){let{block:e,beam:i,rod:r,disc:o,torus:s,face:a,railing:c,panel:u,tube:f,preview:h}=n,l=t.machineHull,d=l+.07,p=Zt+t.machineWidth+4.11,m=t.machineZ+6.37,b=T=>[p+3.12*(1-T),0,m-15.86*(1-T)],y=(T,C,R)=>st(b(T),[.981*R,C,.193*R]),g=T=>3.07*Math.sqrt(Math.max(0,1-T**5))+.021,x=(T,C,R,L=0)=>{let k=Math.max(.014,g(C)-L)*(.78+.22*R);return y(C,l*R,T*k)},S=16,v=6,M=t.machineBreach;for(let T of[.16,.32,.48,.64,.8,.91])n.foot(y(T,Math.min(.16,.34*l),0),.76*g(T),Vt);for(let T=0;T<S;T++){let C=T/S,R=(T+1)/S;a(x(-1,C,1),x(-1,R,1),x(1,R,1),x(1,C,1),Or);for(let L of me){let k=(V,Y,$=0)=>x(L,V,Y,$),I=k(C,1),D=k(R,1),N=k(C,0),B=k(R,0),F=(V,Y,$,J,ct)=>{L<0?a(V,Y,$,J,ct):a(J,$,Y,V,ct)};F(st(N,le,-3),st(B,le,-3),B,N,Xn),F(k(C,0,.54),k(R,0,.54),k(R,1,.54),k(C,1,.54),Vt),T>0&&T<S-1&&(r(k(C,.04,.15),k(C,1,.15),.107,Xn,7),r(k(C,.17,.13),k(R,.17,.13),.076,Si,6));let O=.729+.027*Math.sin(T);for(let V=0;V<v;V++){let Y=V/v,$=(V+1)/v,J=Math.hypot(((C+R)*.5-O)*3.3,((Y+$)*.5-.57)*1.37),ct=L<0?M*(.71+.15*Math.sin(T*2.61+V*7.43))-J:-1;if(ct>.071)continue;let yt=ct>0?-.43:0,xt=V===0?Xn:V===v-1?So:T%7===4&&V===1?Mi:jt;F(k(C,Y),k(R,Y,yt),k(R,$),k(C,$),xt)}if(r(I,D,.103,Vt,7),L>0||C<.46||C>.79||M<.43?c(I,D,.81,jt):r(I,st(I,[-M*.66,.64,M*.31]),.042,Xn,6),T===S-1){r(D,B,.094,Xn,8);for(let V=1;V<11;V++){let Y=V*.061;r(k(.979,Y,-.032),k(V%2?.994:.987,Y,-.065),.036,So,6)}}}}let _=x(-1,.947,.76,-.11);o(_,.416,.25,Xn,16),o(st(_,fe,.13),.31,.061,Fe,16),s(st(_,fe,.17),.35,.054,jt);let w=Te(st(_,fe,.21),st(_,[.24,-1.17,.54]),y(1.02,.17,-1.33),y(1.06,-.78,-1.22));if(f(w,.068,Vt,19,7),!h)for(let T=0;T<18;T+=2)r(w(T/18),w((T+1)/18),.09,Si,6);let A=y(.27,d,0),P=(T,C,R)=>st(A,[T,C,R]);e(...P(0,1.01,0),4.13,2.02,3.97,So),e(...P(0,2.11,0),4.37,.19,4.21,jt),u(P(-.17,2.98,.32),4.61,1.61,3.47,So);for(let T=0;T<6;T++)e(...P(-2+T*.72,3.08,2.082),.605,.81,.143,Mo),e(...P(-2+T*.72,1.06,2.007),.603,.73,.12,qn);e(...P(-.19,3.24,2.17),4.33,.06,.061,jt);for(let T of me){let C=y(.84,d,T*1.09);r(C,st(C,le,.57),.084,jt,8),r(st(C,[0,.56,-.2]),st(C,[0,.56,.2]),.071,_e,7)}for(let T=0;T<4;T++)e(...P(-2.481,3.08,-.86+T*.79),.18,.81,.63,Mo);e(...P(-.12,3.86,.31),4.99,.21,3.81,jt),c(P(-2.29,4,2),P(2.13,4,2),.83);for(let T of me){let C=y(.56,d,1.79*T);r(C,st(C,le,1.03),.284,Xn,10),r(st(C,le,.94),st(C,le,1.16),.328,jt,10),e(...y(.76,d+.26,T*.81),.33,.52,.46,Vt);let R=P(1.21*T,4.17,0),L=P(.21,7.87,.53);r(R,L,.032,Fe,6)}r(P(.21,3.81,.53),P(.21,8.41,.53),.093,jt),e(...P(.21,7.14,.53),2.43,.106,.16,Xn),e(...P(.21,8.52,.53),.18,.25,.18,si);let E=y(.68,d,0);r(E,st(E,le,3.67),.117,Vt),r(st(E,le,3.49),st(E,le,3.76),.156,Ii);for(let T of me){let C=y(.41,d+3.91,T*1.67);f(Te(C,st(C,le,-1.62),st(E,le,1.49),st(E,le,3.41)),.033,Fe,10,6)}i(y(.59,d,1.47),y(.64,d+2.93,.84),.31,.41,Mi),i(y(.64,d+2.93,.84),y(.81,d+1.36,1.63),.264,.43,Xn)}function V4(n,t,e,i){let{block:r,beam:o,rod:s,panel:a,railing:c,tube:u,disc:f}=n,h=(g,x,S=0)=>st(t,[g*e,x,S]);r(...h(0,-1.86),7.31,5.39,5.47,Yi);for(let g of me){let x=h(g*2.8,.73),S=h(g*1.41,i*.59);o(x,S,1.48,1.86,jt,.91),o(st(x,fe,1.06),st(S,fe,1.06),.33,.31,Xn),s(h(g*2.91,.73,-1.81),S,.31,jt,7)}let l=i*.59;r(...h(0,l),5.73,.77,4.21,jt),r(...h(0,l-.28,2.17),5.61,.36,.19,Wn),c(h(-2.76,l+.36,2.01),h(2.76,l+.36,2.01),.93,jt),s(h(0,l+.24),h(0,l+1.43),1.69,Vt,12),a(h(-1.09,l+2.43),4.51,2.46,3.62,Mi),r(...h(-3.26,l+1.76),2.22,1.68,3.95,Yi),r(...h(1.31,l+1.59,1.63),1.68,2.23,2.05,So),r(...h(1.31,l+1.79,2.69),1.44,1.43,.12,Mo);let d=h(.63,l+2.83,1.46),p=h(8.81,i+3.27,1.46),m=h(-1.01,i+.43);for(let g of me)o(h(-.93+g*1.81,l+2.81),m,.32,.37,jt);for(let g of[-.65,.65])s(st(m,[0,0,g]),st(p,[0,0,g]),.058,Fe,6);s(m,h(-3.36,l+1.46),.084,Fe,6);let b=(g,x)=>st(Bn(d,p,g),[e*x*(.86-.34*g),0,0]);for(let g of me)o(b(0,g),b(1,g),.23,.49,Xn,.17);for(let g=0;g<11;g++){let x=g%2?1:-1;o(b(g/11,x),b((g+1)/11,-x),.107,.18,jt)}f(d,.91,1.11,jt,12),f(p,.48,.74,Vt,10),r(...st(m,le,.19),.26,.47,.27,si);let y=st(p,le,-i*.42);for(let g of me)s(st(p,[g*.22,0,0]),st(y,[g*.22,0,0]),.043,Fe,6);a(y,.77,.86,.59,Wn),u(Te(st(y,le,-.35),st(y,le,-1.62),st(y,[.82,-1.38,0]),st(y,[.52,-.79,0])),.091,Vt,8,7)}function S2(n,t){let e=Math.round(t.machineCranes);for(let i=0;i<e;i++){let r=i%2?1:-1,o=Math.floor(i/2),s=Zt+r*(t.machineWidth+5.63+o*7.71),a=-14.42-o*4.42-i%2*6.37,c=11.93+1.91*Math.cos(7.21*i);V4(n,[s,0,a],-r,c),n.block(s,-1.66,a-1.21,12.63,4.75,6.71,Yi)}}var{sin:ln,cos:_l,hypot:G4}=Math;function H4({tube:n,foot:t,disc:e,preview:i},r){let o=r.machineWidth,s=r.machineHeight,a=Math.round(r.machineRibs),c=r.machineRibStep,u=Math.round(r.machineJoints);for(let f=0;f<a;f++){let h=r.machineZ+f*c;for(let d of me){let p=y=>{let g=ln(y*Math.PI),x=o*(1-y*y*y-.165*g+.18*g*g*g);return[Zt+d*x,s*y+.41*g,h-.69*g-.28*ln(y*Hn)]},m=p(0);t(st(m,le,.29),.69,ha),n(p,y=>.26+.29*(1-y)**6+.13*y**4,If,30,12,1.12);for(let y=0;y<u;y++){let g=(y+.5)/u,x=p(g),S=ln(Math.PI*g),v=.36+.33*(1-g)**7+.21*g**6,M=w=>p(g+(w-.5)*.87/u);n(M,w=>v*(.94+.15*ln(w*Math.PI)-.17*w),Pc,4,10,1.08);let _=st(x,fe,v*.97);if(r.machineNerves>=.5&&(y+f)%3)for(let w of me){let A=Te(st(M(.09),fe,.69*v),st(_,[.79*w,.38,.29],v),st(_,[.44*w,.67,.72],v),st(M(1),[.17*w,.04,1.21],v));n(A,P=>v*(.041+.234*ln(Math.PI*P)),w<0?Ur:Br,6,6,.71)}else e(_,v*.39,v*.42,ha,10),(!i||y%2===0)&&e(st(_,fe,v*.231),v*.19,v*.075,y%4===0?Ec:Br,8);if(r.machineSweep>0){let w=r.machineNerves>=.5?1+.21*ln(g*Hn+f*1.19):1,A=(.52+.77*S)*r.machineSweep*w,P=Te(x,st(x,[d*.74,.17,.31],A),st(x,[d*.97,.71,.38],A),st(x,[d*.83,1.17,.14],A));n(P,E=>.011+v*.57*(1-E)**1.35,Br,5,6,.72)}}for(let y of me)n(x=>st(p(x),[y*.26*d,.04*x,.37+.24*(1-x)**4+.15*x**7]),.066,y>0?Ur:Br,25,6);for(let y=0;y<Math.round(r.machineNerves);y++){let g=.22+.138*y,x=v=>st(p(v),[-d*(.439+.043*y-.17*(1-v)**14),-.11*v,.22+.073*y+.063*ln(14*v+y)]);n(v=>x(g*v),.021+y*.003,Cc,16,6);let S=x(g);if(e(S,.104,.11,ha,9),e(st(S,fe,.061),.061,.043,Ec,8),f+1<a){let v=st(S,fe,c),M=Te(S,st(S,[-d*.28,-.41,.34*c]),st(v,[-d*.17,-.84,-.33*c]),v);n(M,.038,y%2?Cc:Ur,13,6)}}if(r.machineNerves>=.5){for(let g=0;g<4;g++){let x=.625+g*.072,S=p(x),v=Te(S,st(S,[-.37*d,.74,.49]),[Zt+d*(.41+g*.16),s-.16,h-.61+g*.17],[Zt+d*(.37+.15*g),s-.91-.13*g,h+.41]);n(v,M=>.024+.152*(1-M)+.049*ln(M*Math.PI),g%2?Ur:Br,12,8,.87),!i&&g===1&&n(M=>st(v(M),fe,.12*(1-M)+.034),.024,Cc,12,6)}let y=p(.05);n(Te(y,st(y,[d*.19,.47,.81]),st(y,[-d*.71,.97,.72]),st(y,[-d*.72,1.41,.19])),g=>.019+.174*(1-g),Br,9,8)}let b=st(m,[-.46*d,1.16,.42]);if(e(b,.144,.19,Ur,14),e(st(b,fe,.097),.102,.023,Ec,12),f+1<a)for(let y=0;y<4;y++){let g=.52+.13*y,x=p(g),S=st(x,[0,0,c]),v=Te(x,st(x,[-.52*d,-.53,.93]),st(S,[-.45*d,-.96,-1.1]),S);n(v,M=>.074+.13*(1-ln(Math.PI*M)),y%2?Pc:Ur,9)}}let l=[Zt,s-.23,h];if(r.machineNerves>=.5)for(let d of me){let p=Te(st(l,[d*.23,.05,.22]),st(l,[d*1.46,.25,.34]),st(l,[d*1.13,-.71,1.21]),st(l,[d*.22,-1.03,.87]));n(p,m=>.03+.19*(1-m)+.071*ln(m*Math.PI),Br,11,8,.76),n(m=>st(p(m),fe,.161-.12*m),.038,Cc,11,6)}n(d=>st(l,[0,-.67*_l(d*Math.PI),.74*ln(d*Math.PI)]),d=>.02+.65*ln(d*Math.PI),ha,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=st(l,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?Ec:Ur,12)}}a>1&&n(f=>[Zt,s+.07,r.machineZ+c*(a-1)*f],.35,Pc,1,14,1,!0,le)}function W4({block:n,tube:t,rod:e,panel:i},r){if(!wr(r)||r.riverEnabled)return;let o=r.machineBays+r.machineArms+r.machineHoist+r.machineCrew+r.machineLab+r.machinePylons+r.machineHull+r.machineWeld+r.machineCranes>0,s=Math.max(5.23,r.machineWidth+1.2);n(Zt,1.17,-4.71,2*s,10.31,2.66,o?Vt:If,!0),n(Zt,6.34,-3.42,2*s,.135,.32,o?_e:Br);for(let a of me){if(o){n(Zt+a*(s+.17),2.83,-4.25,.87,7.15,2.86,Yi,!0);for(let c=0;c<3;c++){let u=Zt+a*(1.43+(s-1.44)*(c+.5)/3);i([u,5.66,-3.02],(s-1.51)*.311,.94,.28,c===1?Mi:jt),i([u,1.07,-3.02],(s-1.51)*.311,1.82,.25,jt)}}for(let c=0;c<11;c++){let u=Zt+a*((c+1)*s/11-.21);if(o)n(u,2.69,-3.26,s*.079,7.14,.25,c%4?qn:on),c>=2&&e([u,4.42+c%3*.22,-3.14],[u,6.22,-3.14],.057,_e,6);else{let f=Te([u,-.67,-3.3],[u-a*1.26,1.95,-2.93],[u+a*.91,4.12,-3.51],[u,6.24,-3.29]),h=r.machineNerves>=.5&&c<3?ha:c%3?Pc:Ur;t(f,l=>s*(.035+.014*_l(Hn*3*l)),h,18)}}}}function vl({disc:n,preview:t},e,i,r){n(e,i,r,Vt);for(let o of me){let s=a=>st(e,fe,o*(r*.5+a*i));if(n(s(.063),i*.916,i*.14,on),n(s(.15),i*.56,.096*i,Fe),n(s(.21),i*.394,.097*i,_e,12),n(s(.27),i*.262,.081*i,Vt,6),!(t||o<0))for(let a=0;a<8;a++){let c=Hn*a/8;n(st(s(.146),[_l(c),ln(c),0],i*.726),i*.063,.079*i,_e,6)}}}function q4(n,t,e){let{rod:i,block:r,beam:o,foot:s,tube:a,disc:c}=n,u=t.machineZ,f=Zt+e*t.machineWidth,h=[f,1.92,u],l=[Zt+e*za(t),t.machineLift,u],d=st(l,h,-1),p=G4(...d)*.5,m=Math.sqrt(3.75**2-p*p),b=st(Bn(h,l,.5),ki(cr(d,fe)),e*m);s([f,.49,u],1.3,Vt);for(let[x,S,v,M]of[[.55,.17,1.34,Wn],[.71,.23,1.21,Fe],[.93,.24,1.14,on],[1.13,.17,.98,_e]])i([f,x-S/2,u],[f,x+S/2,u],v,M,22);r(f,1.43,u,1.52,.61,1.28,on);for(let x of me)r(f+x*.64,1.6,u,.21,.72,1.35,Vt);r(f,1.44,u+.651,.84,.16,.063,qn);function y(x,S,v){let M=st(S,x,-1),_=ki(cr(M,fe)),w=(A,P,E)=>st(st(Bn(x,S,A),_,v*P),fe,E);o(x,S,v,.79,Vt,v*.7);for(let A of me){let P=(C,R,L)=>w(C,R,A*L);o(P(.03,0,.46),P(.74,.03,.46),v*.93,.187,on,v*.71),o(P(.19,.16,.56),P(.51,.15,.56),v*.31,.041,qn),o(P(.22,-.17,.56),P(.62,-.11,.56),v*.12,.022,ai),o(P(.64,0,.56),P(.83,0,.54),v*.68,.079,Wn,v*.53);let E=w(.062,A*.6,0),T=w(.87,A*.53,0);o(w(.064,A*.31,0),E,.33,.54,on),o(w(.87,A*.24,0),T,.26,.46,on),i(E,Bn(E,T,.56),.146,Vt),i(Bn(E,T,.49),Bn(E,T,.58),.163,ai),i(Bn(E,T,.58),T,.087,_e);for(let C=0;C<3;C++){let R=A*(.29-.11*C),L=Te(w(.026,.16,R),w(.06,1.81+C*.19,R),w(.74,.85+.21*C,R),w(.92,.25,R));a(L,C===0?.064:.042,C===2?_e:Fe,14,6)}}}y(h,b,1.21),y(b,l,.91),vl(n,h,.82,1.55),vl(n,b,.72,1.29),vl(n,l,.49,1.09);let g=st(l,le,-.58);r(g[0],g[1],u,.81,.39,.79,Vt),r(g[0],g[1],u+.41,.73,.23,.053,on),r(g[0],g[1],u+.46,.43,.092,.043,Ii),i(st(l,le,-.74),st(l,le,-.81),.25,Ii);for(let x of me){let S=st(l,[x*.327,-.68,0]),v=st(l,[x*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),M=st(l,[x*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);o(S,v,.23,.48,on,.19),o(v,M,.193,.44,_e,.047),c(S,.143,.58,Vt,12),c(v,.12,.55,Vt,12),c(st(v,fe,.28),.068,.034,ai,6)}}function X4(n,t){let{block:e,disc:i,rod:r,torus:o,beam:s,tube:a,preview:c}=n,u=Math.round(t.machineBays),f=4.3;for(let h of me){let l=Zt+h*(t.machineWidth+1.78),d=Zt+h*(t.machineWidth+2.67);for(let p=0;p<u;p++){let m=t.machineZ+p*f,b=8.7+(h===1?1.71:0)+p%2*1.34,y=m-f*.5,g=l+h*2.09;e(d,-1.65,y,4.18,4.23,f,Vt,!0),e(d,.51,y,4.31,.21,f,Or),e(g,(b+.36)/2,y,4.15,b-.36,f,Vt),e(g,3.1,m,4.07,4.71,.073,on),e(g,b-.61,m,3.97,1.16,.12,qn),e(l,b*.51,y,.34,b,f*.89,qn),e(l,.51*b,m,.43,b,.41,on),e(g,b+.1,y,4.42,.21,f,_e),e(g,b+.73,y,2.73,1.13,2.61,qn);for(let v of[1.81,5.31,7.74]){let M=l-.47*h;e(M,v,y,1.28,.17,f,Vt),e(M-.71*h,v-.12,y,.071,.19,f,Wn),e(M-.65*h,v+.91,y,.07,.064,f,ai),e(M-.65*h,v+.51,y,.046,.042,f,_e);for(let _=0;_<4;_++){let w=m-_*f/4;e(M-.65*h,v+.47,w,.067,.9,.067,ai),e(l-.21*h,v+.94,w-.57,.04,1.1,.91,Df)}e(M-.76*h,v-.19,y,.051,.033,1.57,Ii)}e(l-h*1.3,2.72,m+.57,.18,.23,.41,Ii),e(l-h*.61,2.89,m+.38,1.74,.11,.176,Vt);for(let v=0;v<4;v++){let M=g+(v-1.5)*.95,_=b+1.6+1.41*ln(v+p+h);r([M,b,y+.91],[M,_,y+.91],.189,_e),r([M,_-.14,y+.91],[M,_,y+.91],.233,on),e(M,2.97,m+.12,.74,4.07,.14,qn)}let x=[g,6.31,m+.27];i(x,1.92,.62,ai,32),i(st(x,fe,.35),1.63,.14,Fe,32),o(st(x,fe,.47),1.75,.14,Vt);let S=(v,M,_)=>st(x,[_l(v)*M,ln(v)*M,_]);for(let v=0;v<12;v++){let M=v*Hn/12;s(S(M,.29,.55),S(M+.42,1.55,.51),.25,.11,v%3?Vt:_e,.51),i(S(M+.14,1.89,.32),.052,.091,_e,6),v%2===0&&r(S(M,.27,.69),S(M,1.76,.69),.038,Vt,5)}i(st(x,fe,.63),.41,.37,on),i(st(x,fe,.83),.23,.074,_e),c||o(st(x,fe,.69),1.17,.024,_e);for(let v=0;v<3;v++){let M=g+(v-1)*.56;a(Te([M,4.51,m+.31],[M,.97,m+.31],[M,1.76,m+1.17],[M,-.04,m+1.17]),.207,v===0?on:_e,9),r([M,3.14,m+.371],[M,3.44,m+.371],.247,Vt)}}}}function j4({block:n,beam:t},e,i,r){n(e,i,r,2.34,1.02,.081,Rc);let o=(s,a,c,u)=>{t([e+s,i+a,r+.048],[e+c,i+u,r+.048],.067,.023,ai)};o(-.47,.39,-.47,-.36),o(-.47,-.35,-.61,-.3),o(-.83,.12,-.59,.12),o(-.59,.12,-.68,-.091),o(-.68,-.091,-.88,-.26),o(-.19,.237,-.394,.034),o(-.45,.11,-.33,-.135),o(-.33,-.135,-.11,-.28),o(.2,.31,.89,.31),o(.23,.31,.21,-.12),o(.21,-.12,.091,-.36)}function Y4(n,t){let{block:e,beam:i,tube:r,rod:o,foot:s}=n,a=t.machineHoist,c=t.machineWidth+1.5,u=t.machineZ,f=Zt+c*.31;for(let l of me){let d=Zt+l*c;s([d,.41,u],.67,Vt),e(d,a/2,u,.62,a,.77,on),e(d,a/2,u+.41,.33,a,.074,qn),e(d,a+.49,u,.87,.84,.92,Vt);let p=2.25;for(let m=0;m<2;m++){let b=l<0?1:-1,y=u+.28*m;r(Te([d,a,y],[d,a-p-.25*m,y+.47],[d+b*c*.62,a-p,y+.51],[Zt,a,y]),.039,Fe,17,5)}i([d,a*.69,u],[d-l*1.73,a,u],.24,.39,Vt),e(d,a+1.37,u,.13,.93,.13,Vt),e(d,a+1.91,u,.21,.27,.21,si)}for(let l of[0,1.04])e(Zt,a+l,u,c*2+.83,.23,.81,on),e(Zt,a+l,u+.41,c*2+.83,.093,.051,Wn);for(let l=0;l<16;l++){let d=Zt-c+l*c/8,p=a+l%2*1.04,m=a+(l+1)%2*1.04;i([d,p,u],[d+c/8,m,u],.117,.24,Vt)}if(t.machineHull||t.machineWeld>=.5){n.railing([Zt-c,a+1.15,u+.39],[Zt+c,a+1.15,u+.39],.91,jt);for(let l of me){let d=Zt+l*(c-.39);for(let p=0;p<Math.floor(a/.37);p++)e(d,.32+.37*p,u+.58,.52,.047,.08,_e);e(d-.27,a*.5,u+.58,.055,a,.08,jt),e(d+.27,a*.5,u+.58,.055,a,.08,jt),e(d-.68*l,a-.15,u+.33,.85,.12,.52,Vt),e(d-.68*l,a-.24,u+.38,.71,.087,.18,Ii)}}j4(n,Zt,a+.51,u+.46),e(Zt,a-.32,u,1.47,.36,.69,Vt),e(Zt,a-.55,u,1.15,.14,.49,Ii),e(f,a+.23,u,1.53,1.22,1.31,on),e(f,a+.27,u+.69,1.29,.63,.11,Df);let h=[f,Math.max(.14,a-2.71),u+.78];for(let l of me){let d=f+l*.22;o([d,a+.11,u+.78],[d,h[1],u+.78],.043,Fe,6)}vl(n,h,.35,.53),r(l=>st(h,[.21*ln(4.6*l),-.24-.5*l+.088*ln(6.9*l),0]),.067,_e,11,7)}function Z4({block:n,foot:t,rod:e,tube:i,disc:r,railing:o},s,a){let c=Zt+a*(s.machineWidth*.61+.27),u=s.machineZ+2.08,f=(l,d,p)=>[c-a*l,d+.33,u+p];for(let l of me)t(f(.63*l,-.094,.01),.28,Vt),n(c,.216,u+.49*l,2.1,.19,.096,Wn);if(n(c,.22,u,2.13,.22,.96,Or),s.machineHull&&s.machineHoist){let l=Zt+a*(s.machineWidth+1.5),d=c+a*1.04;n((d+l)/2,.24,u,Math.abs(l-d),.18,.92,Or),n(l,.24,u-1.02,.96,.18,2.98,jt),o([d,.33,u-.41],[l,.33,u-.41],.84,Mi),o([l+.41*a,.33,u+.41],[l+.41*a,.33,s.machineZ],.84,Mi),e([l,.19,u],[l,-3.3,u],.23,Vt)}n(c-a*.56,.78,u,.22,.93,.42,Vt),n(c-a*.55,1.26,u,.39,.25,.56,on),n(c-a*.56,1.39,u,.32,.022,.42,Fe);for(let l of me){n(c-a*(.56+.093*l),1.407,u,.066,.019,.26,l===1?si:Ii);let d=f(l*.18,.117,l*.083),p=f(.076+l*.105,.491,l*.114);n(d[0]-.041*a,.412,d[2],.31,.15,.168,Fe),e(d,p,.105,ua),e(p,f(l*.067,.86,l*.102),.119,ua),e(Bn(d,p,.49),Bn(d,p,.65),.11,ai),r(p,.079,.18,Vt,9);let m=f(.13,1.258,l*.206),b=f(.212,1.037,l*.292),y=f(.445,1.132,l*.134);e(m,b,.091,ua),e(b,y,.081,ua),e(Bn(b,y,.59),Bn(b,y,.8),.086,ai),e(Bn(b,y,.83),y,.086,Fe),e(f(-.189,.866,.09*l),f(-.112,1.382,.09*l),.087,Vt)}let h=l=>f(l*.132,.79+l*.591,0);i(h,l=>.147+.053*ln(Math.PI*l),ua,5,10,1.25),e(h(.19),h(.32),.218,Vt),e(h(.94),h(1.1),.142,Fe),i(l=>f(.189,1.365+.375*l,0),l=>.046+.151*ln(Math.PI*l)**.66,ai,8,12),i(l=>f(.287,1.488+.156*l,0),l=>.091+.055*ln(Math.PI*l),h2,5,10),r(f(.141,1.557,0),.073,.419,Vt,9),i(Te(f(-.107,1.24,.13),f(-.224,1.28,.32),f(.117,1.01,.34),f(.195,1.53,.193)),.027,Fe,11,6),n(c+.63*a,.606,u,.46,.56,.74,Vt),n(c+.63*a,.617,u+.38,.36,.32,.03,qn),n(c+.63*a,.93,u,.34,.091,.53,Wn),e(f(-.81,.64,-.18),f(-.81,1.42,-.18),.028,_e,6),e(f(-.81,1.43,-.18),f(-.81,1.54,-.18),.045,si,7)}function v2(n,t,e=!1){if(!T0(n))return;let i=p2(t,e);W4(i,n),n.machineRibs>=.5&&H4(i,n),n.machinePylons&&b2(i,n),n.machineLab>=.5&&y2(i,n),n.machineCables>=.5&&x2(i,n),n.machineBays>=.5&&X4(i,n);for(let r=0;r<Math.round(n.machineArms);r++)q4(i,n,r?1:-1);n.machineWeld>=.5&&(Bf(i,n,-1),n.machineArms>=1.5&&Bf(i,n,1)),n.machineHoist&&Y4(i,n),n.machineHull&&M2(i,n),n.machineCranes>=.5&&S2(i,n);for(let r=0;r<Math.round(n.machineCrew);r++)Z4(i,n,r?1:-1)}var J4=2*Math.PI,Dt=n=>Math.exp(-n*n),zr=(n,t)=>Math.sign(n)*Math.abs(n)**t;function Re(n,t,e){let i=Math.min(1,Math.max(0,(e-n)/(t-n)));return i*i*(3-2*i)}var os=220;function Uf(n){let t=n.maskScale,e=t*n.maskWidth,i=t*(.74+.26*n.maskCrane);return(r,o,s,a=os)=>({p:[n.maskX+e*r,n.maskY+i*o,n.maskZ+t*s],n:[0,0,0],finish:a})}function Vr(n,t,e,i,r="vertical"){let o=Array.from({length:t},(f,h)=>{let l=J4*h/t;return r==="face"?l-.62*Math.sin(l):l}),s=Array.from({length:e+1},(f,h)=>{let l=i(h/e);if(h>0&&h<e)return o.map(l);let d=l(0);return d.n[1]=h===0?-1:1,Array(t).fill(d)});function a(f,h){let l=s[f]?.[h];if(!l)throw new RangeError("Spillway vertex outside the sampled rings");return l}for(let f=1;f<e;f++)for(let h=0;h<t;h++){let l=a(f,h),d=a(f,(h+t-1)%t).p,p=a(f,(h+1)%t).p,m=a(f-1,h).p,b=a(f+1,h).p,y=p[0]-d[0],g=p[1]-d[1],x=p[2]-d[2],S=b[0]-m[0],v=b[1]-m[1],M=b[2]-m[2],_=g*M-x*v,w=x*S-y*M,A=y*v-g*S,P=Math.sqrt(_*_+w*w+A*A);l.n[0]=_/P,l.n[1]=w/P,l.n[2]=A/P}if(r==="shaft")for(let f of[0,e]){let h=a(f,0),l=f?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=a(l,p);d[0]+=h.p[0]-m[0],d[1]+=h.p[1]-m[1],d[2]+=h.p[2]-m[2]}h.n=ki(d)}function c(f,h){return(f.p[0]-h.p[0])**2+(f.p[1]-h.p[1])**2+(f.p[2]-h.p[2])**2}function u(f,h,l){let d=f.finish===h.finish&&f.finish===l.finish?f.finish:[f.finish,h.finish,l.finish];n(f.p,h.p,l.p,5.125,d,f.n,h.n,l.n)}for(let f=0;f<e;f++)for(let h=0;h<t;h++){let l=(h+1)%t,d=a(f,h),p=a(f,l),m=a(f+1,l),b=a(f+1,h);f===0?u(p,m,b):f===e-1?u(d,p,b):c(d,m)<c(p,b)?(u(d,p,m),u(d,m,b)):(u(d,p,b),u(p,m,b))}}var K4=225,Of=232,$4=233,{sin:ci,cos:vi,PI:Lc}=Math,Q4=.442;function _2(n,t,e,i,r,o,s,a){Vr(n,a?10:18,a?14:28,c=>{let u=e(c),f=ki(st(e(c+.002),e(c-.002),-1)),h=ki(cr(f,i)),l=cr(h,f),d=r(c)*ci(Lc*c)**.24,p=s===Of?.743+.119*vi(6.3*c):.21+.29*vi(5*c),m=.73*p+.176*ci(11*c),b=s===Of?.62*Re(0,.24,c)*(1-Re(.57,.88,c)):0;return y=>{let g=zr(ci(y),.79),x=zr(vi(y),.79),S=Dt((x-p)/.193)*Dt((c-.49)/.43)+b*Dt((x+m)/.183),[v,M,_]=st(st(u,h,o*d*g*(1-.23*S)),l,d*x);return t(v,M,_,s+.36*S+.089*(1-Re(0,.21,c)))}},"shaft")}function w2(n,t,e,i,r){let o=n.maskCheeks-.45,s=1.946+.16*o,a=Te([i*1.16,1.19,.52],[i*(s+.32),1.44,.884],[i*(s+.29),1.049,-.91],[i*1.49,1.29,-1.82]);if(_2(t,e,a,le,f=>.147+.221*Dt((f-.109)/.197)+.106*Dt((f-.82)/.147)+.058*o,1.084,os,r),!n.maskJaw)return;let c=n.maskJaw;if(Vr(t,r?20:40,r?18:34,f=>{let h=1.365*f-2.19*c*(1-f),l=Dt((f-.19)/.215),d=1.731-.086*l+.213*Dt((f-.61)/.341),p=ci(Lc*f)**.32,m=(.302+.193*l+.038*vi(f*6)+.066*Dt((f-.82)/.112)+.059*o)*p,b=p*(1.215+.946*l+.064*f);return y=>{let g=zr(ci(y),.79),x=zr(vi(y),.69),S=Dt((f-.61)/.24)*Dt((x-.47*f+.17)/.46),v=Dt((f-.244)/.132)*Dt((x-.742)/.183),M=Dt((x+.45-.461*f)/.139)*Dt((f-.63)/.249),_=Dt((f-.782-.073*x)/.044),w=Dt((f-.227)/.041)*Dt((x-.606)/.081)*Re(.21,.63,i*g),A=-.641+b*x+.191*l-.332*f;return e(i*(d-.363*l*x)+m*g*(1-.38*S-.227*v+.183*M-.114*_-.313*w),h+c*(.21*l*x+.111*l*i*g+.109*l*x*x),A,os+.323*S+.26*v+.201*_+.311*w+.231*(1-Re(0,.21,f)))}}),!n.maskTusks)return;let u=Math.min(1,1.19*c)*n.maskTusks;for(let f=0;f<3;++f){let h=f===0,l=1.046-.346*f,d=1.367+f*.061,p=.264-c*(1.524-.036*f),m=.218+u*(h?1.096+.057*n.maskOdd*i:.813-.069*f);Vr(t,r?10:16,r?8:14,b=>{let y=ci(b*Lc)**(h?.503:.226),g=(h?.243*(1-.711*b):.132)*y,x=u*b*(h?.056+.342*b:.178),S=u*b*(1-.96*b)*(h?.52:.134);return v=>{let M=zr(ci(v),.73),_=zr(vi(v),.764),w=Dt((M+.083*_)/.26)*(h?.24:1);return e(i*(d-x)+g*M,p+m*b-.071*w*b*y,l+1.227*g*_*(1-.18*w)+S,$4+Math.min(.477,.431*(1-Re(.136,.568,b))+.109*w))}})}}function A2(n,t,e,i,r){let o=Math.round(n.maskRibs);for(let s=0;s<o;++s){let a=.085*n.maskOdd*i*vi(1.8*s),c=n.maskRibSpan*(1.91+1.01*s+a),u=Te([i*1.47,.41-.279*s,-1.36],[i*(2.61+c),.221-.142*s,.36+.61*s],[i*(2.34+.63*c),-2.73-.79*s+a,2.738+.76*s],[i*(1.24+.53*s),-3.06-.91*s,.86+.21*s]);_2(t,e,u,[0,0,1],f=>(.172+.29*(1-f)**5+.085*Dt((f-.23)/.116)+.059*Dt((f-.391)/.058)-.032*Dt((f-.46)/.053)-.081*f**4)/(1+.086*s),1.32,Of,r)}}function tS(n,t,e,i){let r=(2*i+1)/e-1,o=Math.abs(r),s=n.maskOdd*ci(i*8.17+.52),a=n.maskOdd*vi(i*3.713-.32),c=Dt((o-Q4)/.084),u=Dt(o/.228),f=Re(.51,.76,o),h=Dt((o-.62)/.114),l=r*1.172,d=.182+.019*o*o,p=(.114*s-.131*a)/(1+.52*n.maskOdd**2),m=n.maskBite*Math.max(.17,.517+.481*c+p+.169*u-.126*h-.082*f),b=Math.min(.32,(1.383+.142*u-.114*c)/e),y=1.402*ci(l),g=1.199-1.569*(1-vi(l))-.466*o**6;return x=>{let S=ci(Lc*x)**(.211+.26*c+.056*f),v=Dt((x-.63)/.156),M=b*S*(1.013+.113*v-(.616*c+.125*f)*(1-x)),_=(.181+.048*f-.076*u*(1-x)**2)*S,w=.5-.5*vi(Lc*x),A=w+(x-w)*(.31+.69*c),P=d-m+(m+.332)*A,E=b*(1-x)*(.481*s+.191*r+(.31*s+.096*a)*x),T=l+(1-x)*.157*s,C=n.maskBite*(1-x)*(.132+.081*s+.025*a+.112*u+.404*c*(x-.223));return R=>{let L=zr(ci(R),.685),k=zr(vi(R),.788),I=Dt((L+.113*a)/.279)*f,D=Dt((L+.618*a)/.296)*Math.max(0,s),N=Dt((L-.279+.046*a)/.151)*(1-c),B=Dt((L+.51*a+.122*ci(x*16))/.122)*Dt((x-.123)/.22),F=E+M*L*(1+.074*a*L-.112*D*Dt(x/.22)),O=_*k*(1-.113*N-.069*B)+C,V=.423*Math.abs(L)**6+.127*N*S+.39*B+.511*Re(.417,.811,x);return t(y+F*vi(T)+O*ci(T),P+S*(.058*s*L+(.098*I+.115*D)*Dt(x/.168)),g-F*ci(T)+O*vi(T),K4+Math.min(.477,V))}}}function T2(n,t,e,i){let r=Math.round(n.maskFangs);for(let o=0;o<r;o++)Vr(t,i?12:24,i?10:16,tS(n,e,r,o))}var lI=new Array(16).fill(0);function P2(n,t,e){let i=n.maskRegalia;if(!i)return;let r=n.maskScale,o=r*(.74+.26*n.maskCrane);function s(h,l,d){return[n.maskX+h*r*n.maskWidth,n.maskY+o*(l+Math.max(0,l-2.67)*(n.maskCrane-1)*.68),n.maskZ+d*r]}function a(h,l,d,p,m=.18,b=0){let y=0,g=0,x=0,S=h.at(-1);if(!S)return;for(let A of h)y+=A[0],g+=A[1],x+=S[0]*A[1]-S[1]*A[0],S=A;y/=h.length,g/=h.length,x<0&&h.reverse();let v=h.map(([A,P])=>{let E=l-b*(A-y);return{back:s(A,P,E-d),bevel:s(A,P,E-Math.min(.11,d*.56)),face:s(A+(y-A)*m,P+(g-P)*m,E+b*(A-y)*m)}});function M(A,P,E){let T=P[0]-A[0],C=P[1]-A[1],R=P[2]-A[2],L=E[0]-A[0],k=E[1]-A[1],I=E[2]-A[2],D=C*I-R*k,N=R*L-T*I,B=T*k-C*L,F=Math.hypot(D,N,B),O=[D/F,N/F,B/F];t(A,P,E,5.125,p,O,O,O)}let _=v[0],w=v.at(-1);if(!(!w||!_))for(let A of v)M(w.back,A.back,A.bevel),M(w.back,A.bevel,w.bevel),M(w.bevel,A.bevel,A.face),M(w.bevel,A.face,w.face),w!==_&&A!==_&&(M(_.face,w.face,A.face),M(_.back,A.back,w.back)),w=A}function c(h,l,d,p,m,b=e?10:18){let y=[];for(let g=0;g<b;++g){let x=g*2*Math.PI/b;y.push([h+Math.sin(x)*p,l+Math.cos(x)*p])}a(y,d,.22,m,.15)}for(let h=-5;h<=5;h++){let p=function(b,y){return[b*Math.sin(l+y),1.99+b*Math.cos(l+y)]};var u=p;let l=(.18+.051*i)*h,d=2.65+.76*i-.057*Math.abs(h)-.18*Math.abs(h%2),m=.084+.025*i;a([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),a([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(h)%2?228:229,.26)}for(let h of[-1,1]){let l=function(m,b,y,g,x=.24,S=.17){a(m.map(([v,M])=>[v*h,M]),b,y,g,S,x*h)};var f=l;let d=-.13-2.34*n.maskJaw;l([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let b=1.67+.4*m;l([[b,d],[b+.365,d],[b+.4,1.55],[b,1.51]],1.11-.13*m,1.08,227),l([[b+.116,d+.33],[b+.254,d+.33],[b+.266,1.47],[b+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}l([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),l([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),l([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*h*n.maskOdd;l([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),l([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),l([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),l([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),l([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),l([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),c(h*2.53,1.87,1.33,.72,227),c(h*2.53,1.87,1.47,.53,228),c(h*2.53,1.87,1.58,.4,229,8),c(h*2.53,1.87,1.7,.26,230,4),l([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),l([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}a([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),a([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),a([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),c(0,3.19,1.68,.75,228),c(0,3.19,1.81,.61,229),c(0,3.19,1.92,.47,230,8),c(0,3.19,2.04,.29,231,4)}var eS=222,nS=226,ss=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function iS(n){let t=n*(ss.length-1),e=Math.min(Math.floor(t),ss.length-2),i=t-e,r=ss[Math.max(0,e-1)],o=ss[e],s=ss[e+1],a=ss[Math.min(e+2,ss.length-1)];if(!r||!o||!s||!a)throw new RangeError("Height outside the skull profile");let c=u=>{let f=s[u]-o[u],h=(s[u]-r[u])*.5,l=(a[u]-o[u])*.5;return o[u]+i*(h+i*(3*f-2*h-l+i*(h+l-2*f)))};return[c(0),c(1),c(2),c(3)]}function E2(n,t){let e=l1(n,t);return{x:.996+.05*n.maskOdd*t,y:2.04+.178*n.maskOdd*t,rx:.743*e,ry:.668*e}}function C2(n,t,e=!1){if(!n.maskScale)return;let i=n.maskOdd,r=n.maskCheeks-.45,o=n.maskRegalia>0?1:0,s=Math.round(n.maskFangs),a=Uf(n),c=E2(n,-1),u=E2(n,1);Vr(t,e?94:176,e?54:99,f=>{let[h,l,d,p]=iS(f),m=.5*(d+p),b=l+.24*r*Dt((h-1.24)/.42)*Re(0,.9,h),y=i*.056*Re(2.67,3.88,h),g=h+Math.max(0,h-2.67)*(n.maskCrane-1)*.68,x=Re(0,.126,f)*(1-Re(.814,1,f));return S=>{let v=Math.cos(S),M=Math.sin(S)*b,_=Math.abs(M),w=g+M*y,A=m+(d-m)*v;if(!f||f===1)return a(M,w,A);let P=M,E=0;if(_>1.09&&A<.08&&h<3.72){let it=Re(1.09,1.62,_)*(1-Re(-.49,.08,A)),at=Math.hypot((A+.919+.219*(h-2.22))/1.118,(h-2.087+.106*A)/.89),ft=1-Re(.436,1.136,at),z=Dt((at-1.136)/.174)*Re(1.49,2.07,h),q=Math.hypot((A+2.093+.27*(h-1.45))/.167,(h-1.45)/.205),j=1-Re(.237,1.148,q),Z=Dt((q-1.189)/.416),rt=Dt((h-1.057)/.288)*Dt((A+2.242)/.267);P+=Math.sign(M)*it*(.103*z-.36*ft+.086*Z-.196*j+.189*rt),w-=it*.165*rt,E=it*Math.max(.23*ft,.509*j)}if(v<=0)return a(P,w,A,os+E);let T=M<0?c:u,C=(_-T.x)/T.rx,R=(h-T.y-.096*(_-T.x))/T.ry,L=C-.094*R+.106*R*R,k=(Math.abs(L)**2.42+Math.abs(R+.092*C*C)**2.5)**.406,I=(1-Re(.58,1.01,k))*(1+.22*Dt(k/.56)),D=Dt((k-1.098)/.171),N=Dt((_-1.766)/.261)*Dt((h-1.902)/.733),B=Dt((h-T.y-T.ry-.21*(_-T.x))/.216)*Dt((_-.86)/.77),F=Dt((_-.62)/.089)*Dt((h-T.y-T.ry+.06)/.21),O=(h-1.14)/.55,V=_/Math.max(.15,.331-.157*O),Y=.545*Dt(_/.082)*(1-Re(-.69,-.21,O)),$=(V**2.45+Math.abs(O-Y)**2.71)**.395,J=1-Re(.59,1.015,$),ct=Dt(_/.305)*Dt((h-1.57)/.604),yt=Dt(_/.183)*Dt((h-1.7)/.226),Ct=Dt((h-1.22-.21*(_-1.35))/.295)*Dt((_-1.57)/.57),zt=Dt((_-.878)/.088)*Dt((h-T.y+T.ry+.267)/.091),nt=Dt((_-1.057+.23*(h-.93))/.3)*Dt((h-.82)/.33),gt=Dt((_-.68-.09*Math.sin(5.1*h))/.19)*Dt((h-.65)/.406),U=Dt((_-.475)/.46)*Dt((h-3.49)/.641),G=Dt((_-.184-.32*(h-2.62))/.105)*Dt((h-2.84)/.453),W=Dt((_-1.84+.416*(h-2.77))/.206)*Dt((h-3.14)/.74),et=Dt((h-.27)/.329)*(1-Re(1.14,1.36,_)),H=.138*G+.192*W+.164*F+.214*nt+.221*zt,X=Re(.095,.63,v)*x,tt=Math.min(.56,.224*_*_)*(1-Re(2.52,3.58,h)),Q=s?Math.cos(Math.PI*(s%2+s*.853*Math.asin(Math.min(1,_/1.402)))):0,ot=Dt(_/.064)*Dt((h-1.065)/.246),_t=Math.max(I,J-.612*ot),bt=.864*N+.171*D+.276*B-1.286*I,Bt=.386*ct+.205*yt+.414*ot+.113*Dt(($-1.07)/.164)-1.116*J,Lt=(.423+.25*r)*Ct+.135*gt-.044*et*Q,Gt=A+X*(tt+bt+.12*U+Bt+Lt-H);w+=X*et*.028*Q,o&&(Gt=Math.min(Gt,1.34-.19*_));let Et=.344*Math.sign(M)*X*I*Re(.719,1.674,_),Ft=X*Math.min(1,Math.max(_t,1.42*H,.276*et*Q));return a(P-Et,w,Gt,os+Math.max(E,Ft))}},"face");for(let f of[-1,1]){if(w2(n,t,a,f,e),A2(n,t,a,f,e),n.maskPop<=.015)continue;let h=f<0?c:u,l=.93*h.rx*Math.min(1,n.maskPop*1.68),d=(.968-.52*o)*l,p=(.9-.24*o)*l,m=h.x*f,b=.44+.568*n.maskPop,y=f*n.maskLook*.364,g=-.18-.059*i*f,x=f*o*.2*l;Vr(t,e?24:40,e?14:28,_=>{let w=Math.PI*(_-.5),A=Math.sin(w),P=Math.cos(w);return E=>{let T=Math.sin(E)*P,C=Math.cos(E)*P,R=Math.hypot(T-y,A-g),L=(C>0?2*(1-Re(.094,.587,R)):0)-.38*(1-Re(0,.42,C)),k=C<0?Math.max(p,b+.48):p;return a(m+l*T,h.y+d*A+x*T,b+k*C,eS+L)}},"face");let S=y-.105,v=g+.138,M=b+p*Math.sqrt(1-S*S-v*v);Vr(t,e?8:12,e?5:8,_=>w=>a(m+l*(S+.073*Math.sin(_*Math.PI)*Math.sin(w)),h.y+d*(v-.08*Math.cos(_*Math.PI))+x*S,M+p*.037*Math.sin(_*Math.PI)*Math.cos(w),nS))}P2(n,t,e),T2(n,t,a,e)}var wl=(n,t)=>[n[0]-t[0],n[1]-t[1],n[2]-t[2]],R2=(n,t)=>[n[0]+t[0],n[1]+t[1],n[2]+t[2]],zf=(n,t)=>[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]],kc=([n,t,e])=>{let i=1/(Math.hypot(n,t,e)||1);return[n*i,t*i,e*i]},Ic=(n,t,e)=>[n[0]+(t[0]-n[0])*e,n[1]+(t[1]-n[1])*e,n[2]+(t[2]-n[2])*e];function Un(n,[t,e,i],r=0,o=1){let s=Math.cos(r),a=Math.sin(r),c=([f,h,l])=>[s*f+a*l,h,s*l-a*f],u=f=>{let[h,l,d]=c(f);return[t+o*h,e+o*l,i+o*d]};return(f,h,l,d,p,m,b)=>n(u(f),u(h),u(l),d,p&&c(p),m&&c(m),b&&c(b))}function wn(n,t,e,i=1){let r=(a,c)=>a[Math.max(0,Math.min(a.length-1,c))],o=(a,c)=>{let u=wl(r(t[a],c+1),r(t[a],c-1)),f=wl(r(t,a+1)[c],r(t,a-1)[c]),[h,l,d]=kc(zf(u,f));return[h*i,l*i,d*i]},s=t[0].map((a,c)=>o(0,c));for(let a=1;a<t.length;a++){let c=t[a].map((d,p)=>o(a,p)),u=t[a-1],f=t[a],h=e[a-1],l=e[a];for(let d=1;d<u.length;d++)n(u[d-1],u[d],f[d],[h,h,l],s[d-1],s[d],c[d]),n(u[d-1],f[d],f[d-1],[h,l,l],s[d-1],c[d],c[d-1]);s=c}}function Ae(n,t,e,i,r=8,o=[0,0,1]){let s=e.map(c=>typeof c=="number"?[c,c]:c),a=t.map((c,u)=>{let f=kc(wl(t[u+1]??c,t[u-1]??c)),h=kc(zf(o,f)),l=zf(f,h),[d,p]=s[u],m=(b,y)=>[h[0]*b+l[0]*y,h[1]*b+l[1]*y,h[2]*b+l[2]*y];return Array.from({length:r+1},(b,y)=>{let g=Math.cos(ut*y/r),x=Math.sin(ut*y/r);return{p:R2(c,m(d*g,p*x)),n:kc(m((p||1)*g,(d||1)*x))}})});for(let c=1;c<t.length;c++){let u=a[c-1],f=a[c],h=s[c-1],l=s[c],d=wl(t[c],t[c-1]),p=Math.hypot(...d),m=(h[0]+h[1]-l[0]-l[1])/(2*p),b=({n:y})=>kc(R2(y,Ic([0,0,0],d,m/p)));for(let y=1;y<=r;y++){let g=u[y-1],x=u[y],S=f[y-1],v=f[y];h[0]&&n(g.p,x.p,v.p,i,b(g),b(x),b(v)),l[0]&&n(g.p,v.p,S.p,i,b(g),b(v),b(S))}}}var rS=24,L2=25,fa=31,oS=.3;function Al(n,t,e=!1){let i=fa+(e?.3:0),r=t?8:12,o=(h,l=0,d=0)=>[l,h-oS,d],s=(h,l,d=r)=>Ae(n,h.map(([p])=>o(p)),h.map(([,p])=>p),l,d);s([[0,0],[.001,.071],[.006,.075],[.032,.073],[.045,.055],[.051,.032],[.066,.03],[.067,.047],[.073,.047],[.074,0]],i),s([[.184,0],[.185,.043],[.192,.043],[.193,.031],[.209,.029],[.21,.05],[.217,.048],[.236,.026],[.243,0]],i),s([[.074,.038],[.09,.056],[.118,.064],[.15,.058],[.184,.038]],L2,r+2),s([[.074,.009],[.084,.008],[.085,0]],i,6),s([[.083,0],[.087,.006],[.097,.009],[.108,.006],[.125,0]],rS,6);for(let h of[-1,1]){let l=[[.063,.022],[.079,.05],[.081,.175],[.066,.205],[.036,.213]];Ae(n,l.map(([d,p])=>o(p,h*d)),l.map(()=>.0065),i,4)}let a=t?6:8,c=Array.from({length:a+1},(h,l)=>{let d=ut/2*(l/a);return o(.187+.113*Math.sin(d),.086*Math.cos(d))});if(Ae(n,c,c.map(()=>.0028),i,3),t)return;let u=L2+.3;for(let h of[.6,2.54,3.74,5.68]){let l=[[.073,.048],[.098,.068],[.135,.069],[.186,.044]];Ae(n,l.map(([d,p])=>o(d,p*Math.cos(h),p*Math.sin(h))),l.map(()=>.002),u,3)}let f=Array.from({length:13},(h,l)=>o(.118,.0695*Math.cos(ut*l/12),.0695*Math.sin(ut*l/12)));Ae(n,f,f.map(()=>.002),u,3,[0,1,0])}var Vf=17,k2=21,Gf=.79,li=n=>{let t=Math.sin(n*127.1+3.7)*43758.5453;return t-Math.floor(t)-.5};function sS(n,t,e,i,r,o){let a=.34600000000000003,c=(f,h=.392)=>{let l=f%3?r:-i,[d,p]=f<2?e:t;return[l,h,d+p*l]},u=f=>[0,.98893,f<2?.14834:-.14834];for(let f=0;f<4;f++)en(n,c(f,a),c((f+1)%4,a),c((f+1)%4),c(f),o);en(n,c(3,a),c(2,a),c(1,a),c(0,a),o),n(c(0),c(1),c(2),o,u(0),u(1),u(2)),n(c(0),c(2),c(3),o,u(0),u(2),u(3))}function I2(n,t,e,i,r,o){let s=Un((l,d,p,m,b,y,g)=>n(l,d,p,5.125,m,b,y,g),t,e),a=Un((l,d,p,m,b,y,g)=>n(l,d,p,4,m,b,y,g),t,e),c=[0,0];for(let l=0;c[0]<i;l++){let d=c[0]+.19+.09*li(l),p=d>i-.1?[i,0]:[d,.022*li(l+280)];sS(s,c,p,.925+.07*li(l+80),.925+.07*li(l+160),Vf+.85*li(l+200)),c=p}let u=Math.max(1,Math.round(i/2.15)),f=i/u,h=o?8:12;for(let l of[-1,1]){mt(s,[.62*l,.25,i/2],.05,.094,i/2,k2-.2);let d=p=>m=>{let b=2*p+l,y=Math.max(0,m-.35);return[Gf*l+.05*li(b+19)*y,m,p*f+.05*li(b+29)*y]};for(let p=0;p<=u;p++){let m=2*p+l,b=d(p),y=p%2===0;Ae(a,[b(r),b(.32),b(.321)],[.104,.104,0],Lr,8);let g=y?1.95+.06*li(m+9):1.24+.16*li(m+9),x=[[r,.122],[-.1,.12],[.35,.114],[.8,.107],[g-.02,.1],[g,.082],[g+.012,0]];Ae(s,x.map(([E])=>b(E)),x.map(([,E])=>E),k2+.7*li(m+49),h);let S=o?[.1,.128]:[.1,.127,.127],v=Array.from({length:3*S.length+1},(E,T)=>T);if(Ae(s,v.map(E=>b(1+.04*E/S.length)),v.map(E=>S[E%S.length]),lc,h),y){let E=Un(s,b(1.84));Ae(E,[[.06*l,-.005,0],[.31*l,0,0],[.35*l,.015,0],[.37*l,.055,0],[.371*l,.057,0]],[.025,.023,.02,.012,0],fa-.3,6),Ae(E,[[.08*l,-.24,0],[.12*l,-.12,0],[.2*l,-.01,0]],[.018,.018,.018],fa-.3,6),Al(Un(E,[.29*l,.024,0],ut/4+.6*l+.3*li(m+69),1.85),o)}if(p===u)break;let M=o?6:10,_=.27+.12*li(m+59),w=b(1.06),A=d(p+1)(1.06),P=Array.from({length:M+1},(E,T)=>{let C=T/M,[R,L,k]=Ic(w,A,C);return[R,L-4*_*C*(1-C),k]});Ae(s,P,P.map(()=>.021),lc,o?5:7,[0,1,0])}}for(let l=0;l<=u;l++){let d=l*f;for(let p of[-1,1]){let m=d+.135*p;mt(s,[0,.21,m],.99+.05*li(l+p),.062,.024,Vf+.3+.2*li(l+5)),mt(s,[0,-.2,m+.04*p],Math.hypot(Gf,.36),.05,.018,Vf+.2,p*Math.atan2(.36,Gf))}}}var hi=10.05,Gr=9.2,B2=11.65,Hf=.72,aS=3.7,D2=.6,da=(n,t,e)=>Array.from({length:e+1},(i,r)=>{let o=ut*r/e+ut/2;return[n*Math.sin(o),t,n*Math.cos(o)]}),pa=n=>{let t=Math.sin(n*91.7+5.3)*43758.5453;return t-Math.floor(t)-.5};function cS(n,t,e){let i=2.5*n.signalTower,r=n.region==="Cavern"||n.region==="Sea arch"?7.5:1/0,o=[[0,0]];for(let[l,d]of[[.385,7],[.7,13],[1,16]])for(let p=0;p<d;p++)o.push([l*i*Math.sin(ut*p/d),l*i*Math.cos(ut*p/d)]);let s=o.map(()=>-n.depth),a=n.towerZ-i,c=n.towerZ+i;for(let l=0;l<t.length;l+=24){let d=t[l+2],p=t[l+10],m=t[l+18];if(d>c&&p>c&&m>c||d<a&&p<a&&m<a||t[l+6]>=1)continue;let b=d-n.towerZ,y=p-n.towerZ,g=m-n.towerZ,x=w=>t[w]*(l<e?1:er(n.opening,n.bankStart,t[w+2]))-n.towerX,S=x(l),v=x(l+8),M=x(l+16);if(Math.min(S,v,M)>i||Math.max(S,v,M)<-i)continue;let _=(v-S)*(g-b)-(y-b)*(M-S);if(!(Math.abs(_)<1e-8))for(let[w,[A,P]]of o.entries()){let E=((A-S)*(g-b)-(P-b)*(M-S))/_,T=((v-S)*(P-b)-(y-b)*(A-S))/_;if(E<0||T<0||E+T>1)continue;let C=t[l+1]*(1-E-T)+t[l+9]*E+t[l+17]*T;C<r&&(s[w]=Math.max(s[w],C))}}let u=Math.min(...s),f=s.slice(0,21).sort((l,d)=>l-d),h=f[13];return h<.15?{foot:0,low:-n.depth,sole:-n.depth}:{foot:h,low:f[0],sole:u}}var lS=n=>(t,e,i,r,o,s,a)=>{let c=e[0]-t[0],u=e[1]-t[1],f=e[2]-t[2],h=i[0]-t[0],l=i[1]-t[1],d=i[2]-t[2],p=[u*d-f*l,f*h-c*d,c*l-u*h],m=Math.hypot(...p)||1,b=(g,x=[p[0]/m,p[1]/m,p[2]/m])=>{let S=[-g[0],B2-g[1],-g[2]],v=Math.hypot(...S);return Math.min(.45,.42*Math.max(0,.08+.92*((x[0]*S[0]+x[1]*S[1]+x[2]*S[2])/v))/(.3+.5*v*v))},y=r;n(t,e,i,[y+b(t,o),y+b(e,s),y+b(i,a)],o,s,a)};function F2(n,t,e,i,r,o,s,a,c){let u=Un(n,t,e),f=(b,y)=>[[b,0,y],...Array.from({length:a+1},(g,x)=>[b*Math.cos(ut*x/(2*a)),r+b*Math.sin(ut*x/(2*a)),y]),[-b,0,y]],h=f(i,0),l=f(i,-.07),d=f(i+o,0),p=f(i+o,-s),m=(b,y,g,x,S)=>{u(b,y,g,S),u(b,g,x,S)};for(let b=1;b<h.length;b++)m(d[b-1],d[b],h[b],h[b-1],Pl),m(p[b-1],p[b],d[b],d[b-1],Pl),m(h[b-1],h[b],l[b],l[b-1],Pl);m(l[0],l[1],l[a+1],l[a+2],c(0));for(let b=2;b<a+1;b++)u(l[1],l[b],l[b+1],c(1))}var Pl=Pi+.03,N2=n=>Pi+.12+.1*n,Tl=n=>Pi+.2+.25*n;function U2(n,t,e,i=new Float32Array,r=0){let o=n.signalTower,s=cS(n,i,r),a=Math.max(0,s.foot-(hi-aS)*o),c=[n.towerX,a,n.towerZ],u=(s.foot-a)/o,f=Math.atan2(-.7-n.towerX,15-n.towerZ),h=Un((nt,gt,U,G,W,et,H)=>t(nt,gt,U,5.125,G,W,et,H),c,f,o),l=Un((nt,gt,U,G,W,et,H)=>t(nt,gt,U,4,G,W,et,H),c,f,o),d=lS(h),p=e?24:36,m=(nt,gt,U,G=p)=>Ae(nt,gt.map(([W])=>[0,W,0]),gt.map(([,W])=>W),U,G),b=u+Hf,y=Gr-b,g=1.12+.075*y,x=nt=>{let gt=Math.max(0,(Gr-nt)/y);return 1.12+(g-1.12)*(.5*gt+.5*gt**4)},S=e?7:9,v=Array.from({length:S+1},(nt,gt)=>b-.05+(y+.05)*gt/S);wn(h,v.map(nt=>da(x(nt),nt,p)),v.map(nt=>Tl((nt-b)/y))),m(h,[[Gr-.02,1.1],[Gr,1.2],[Gr+.1,1.22],[Gr+.12,1.12]],Pl);let M=[0,.3,.6,1].map(nt=>[Gr+.1+.68*nt,1.12+.3*nt*nt]);wn(h,M.map(([nt,gt])=>da(gt,nt,p)),M.map(()=>Tl(1)));let _=u-(s.sole-a)/o,w=Math.min(12,2+Math.ceil((_+.3)/.46)),A=Math.ceil((b+a/o)/.46)+1,P=A>w-3?0:A,E=Math.max(.46,(Hf+_+.2-.46*P)/(w-P)),T=nt=>b-.46*Math.min(nt,P)-E*Math.max(0,nt-P),C=u?T(w):(-n.depth-.28-a)/o;m(l,[[C,g+(u?.05*w+.1:.3)],[u+D2,g+.1],[u+D2+.001,0]],Lr,16);for(let nt=0;nt<w;nt++){let gt=T(nt),U=12;for(let G=0;G<U;G++){let W=31*nt+G,et=g+.24+.05*nt+.1*pa(W),H=ut*(G+.5*(nt%2)+.16*pa(W+400))/U,X=ut*(G+1+.5*(nt%2)+.16*pa((G+1)%U+31*nt+400))/U;hS(h,H+.012,X-.012,T(nt+1)+.01,gt+(nt?0:.03*pa(W+50)),et,N2(pa(W+90)))}}let R=g+.14;F2(h,[0,b,R],0,.36,1.12,.17,.42,e?4:8,nt=>nt?cc:nr);let L=Hf+Math.min(u-(s.low-a)/o,u+.3),k=L<3?Math.ceil(L/.19):4;for(let nt=0;nt<k;nt++){let gt=(.19*(k-nt)+.2)/2;mt(h,[0,b-.19*nt-gt,R+.19+.075*nt],.6,gt,.23+.075*nt,N2(.6*pa(nt+7)))}m(Un(h,[0,b+1.98,R+.17]),[[-.13,0],[-.1,.07],[.1,.085],[.12,0]],cc,8),m(Un(h,[0,b+1.98,R+.17]),[[.1,.13],[.18,.05],[.24,.03],[.25,0]],Ei,8),mt(h,[0,b+2.21,R+.02],.025,.025,.17,Ei);for(let nt=0,gt=b+2.45;gt<Gr-.95;nt++,gt+=1.12){let U=-.95+.95*nt,G=x(gt)+.1;F2(h,[G*Math.sin(U),gt,G*Math.cos(U)],U,.15,.46,.09,.16,e?3:5,()=>cc)}let I=1.96;m(h,[[hi-.12,1.38],[hi-.119,I-.05],[hi-.09,I],[hi-.02,I]],oe),m(d,[[hi-.02,I],[hi,I-.03],[hi+.001,1.1]],qo);let D=e?10:14;for(let nt=0;nt<D;nt++){let gt=Un(h,[0,0,0],ut*(nt+.5)/D),U=[0,.35,.7,1].map(G=>[0,Gr-.42+1.12*Math.sin(G*ut/4),1.1+.74*(1-Math.cos(G*ut/4))]);Ae(gt,U,U.map(()=>[.045,.06]),qo,4)}let N=e?16:24;for(let nt=0;nt<N;nt++){let gt=ut*nt/N,U=1.87*Math.sin(gt),G=1.87*Math.cos(gt);Ae(d,[[U,hi,G],[U,hi+.94,G]],[.02,.02],Ei,4)}for(let[nt,gt]of[[.34,.013],[.64,.013],[.95,.028]])Ae(d,da(1.87,hi+nt,24),Array(25).fill(gt),nt>.9?be:Ei,nt>.9?4:3,[0,1,0]);let B=1.15,F=hi+.78,O=hi+2.42,V=12;wn(h,[hi,F].map(nt=>da(B,nt,p)),[Tl(0),Tl(0)]),m(d,[[F-.02,B],[F,B+.06],[F+.05,B+.06],[F+.06,B-.08],[F+.061,0]],oe);for(let nt=0;nt<V;nt++){let gt=ut*(nt+.5)/V,U=gt+ut/V,G=(W,et=gt)=>[B*Math.sin(et),W,B*Math.cos(et)];mt(d,G((F+O)/2),.035,(O-F)/2,.045,qo,0,gt);for(let W of[.36,.7])Ae(d,[G(F+(O-F)*W),G(F+(O-F)*W,U)],[.018,.018],qo,4,[0,1,0])}m(d,[[F+.05,.3],[F+.2,.26],[F+.21,.5],[F+.25,.5]],be,16);let Y=e?9:13,$=[];for(let nt=0;nt<Y;nt++){let gt=W=>B2+.74*(2*W-1),U=(nt+.5)/Y,G=.5+.4*Math.sqrt(1-(2*U-1)**2);$.push([gt(nt/Y)+.004,G-.05],[gt(U),G],[gt((nt+1)/Y)-.004,G-.035])}wn(h,$.map(([nt,gt])=>da(gt,nt,e?16:20)),$.map(()=>cc+.2)),m(d,[[O,0],[O+.001,B+.02]],oe),m(h,[[O,B+.02],[O+.06,1.38],[O+.12,1.42],[O+.2,1.42],[O+.24,1.32]],oe);let J=O+.24,ct=nt=>[J+1.12*Math.sin(nt*ut/4),.17+1.14*Math.cos(nt*ut/4)],yt=Array.from({length:(e?5:6)+1},(nt,gt)=>ct(gt/(e?5:6)));wn(h,yt.map(([nt,gt])=>da(gt,nt,p)),yt.map(()=>oe));for(let nt=0;nt<V;nt++){let gt=ut*(nt+.5)/V,U=yt.map(([G,W])=>[(W+.01)*Math.sin(gt),G,(W+.01)*Math.cos(gt)]);Ae(h,U,U.map(()=>.028),oe,4)}let xt=J+1.12;m(h,[[xt-.02,.24],[xt+.16,.22],[xt+.17,.33],[xt+.22,.33],[xt+.23,.12]],oe,16);let Ct=Array.from({length:7},(nt,gt)=>[xt+.5-.29*Math.cos(ut*gt/12),gt%6?.29*Math.sin(ut*gt/12):0]);m(h,Ct,be,14),m(h,[[xt+.76,.035],[15.6,.022],[15.72,0]],be,6);let zt=Un(h,[0,15.22,0],.5);Ae(zt,[[-.62,0,0],[.5,0,0],[.501,0,0],[.74,0,0]],[.024,.024,.09,0],be,4),mt(zt,[-.56,0,0],.2,.13,.012,be)}function hS(n,t,e,i,r,o,s){let a=(p,m,b)=>[b*Math.sin(p),m,b*Math.cos(p)],c=.05/o,u=.06,f=(t+e)/2,h=[a(t,i,o-.09),a(f,i,o-.09),a(e,i,o-.09),a(e,r,o-.09),a(f,r,o-.09),a(t,r,o-.09)],l=[a(t+c,i+u,o),a(f,i+u,o+.02),a(e-c,i+u,o),a(e-c,r-u,o),a(f,r-u,o+.02),a(t+c,r-u,o)],d=(p,m,b,y)=>{n(p,m,b,s),n(p,b,y,s)};for(let p=0;p<6;p++)d(h[p],h[(p+1)%6],l[(p+1)%6],l[p]);d(l[0],l[1],l[4],l[5]),d(l[1],l[2],l[3],l[4]),d(h[5],h[4],a(f,r,o-.5),a(t,r,o-.5)),d(h[4],h[3],a(e,r,o-.5),a(f,r,o-.5))}var Di=22,as=23,ma=7,El=3.52,uS=.017,cs=-.013,fS=.297,dS=n=>n<.56?.018+.637*(1-(1-n/.56)**2.1):.655-.225*((n-.56)/.44)**2,Wf=n=>.425+.26*(1-n)**2.5+.1*n**4,pS=n=>-.165+.07*(1-n)**5+.15*Math.max(0,(n-.45)/.55)**2.2;function ui(n,t,e,i=0){let r=t*ut/4,o=.13+.68*(1-n)**3+.2*n**3,s=(1-o)*Math.sin(r)**.85+o*t**.9,a=(1-o)*(1-Math.cos(r)**.85)+o*t**1.1,c=pS(n),u=dS(n),f=(.05*(1-t)+.36*(1-t)**3.2)*(1-n)**2.6-.13*(1-a)*n**4,h=Math.hypot(u,Wf(n)-c),l=(Wf(n)-c)*Math.sin(r)+.12,d=-u*Math.cos(r),p=i/Math.max(.3*h,Math.hypot(l,d));return[e*Math.max(.012,s*u+l*p),c+a*(Wf(n)-c)+d*p,El*n-1.84+f]}function Dc(n,t,e=cs){let i=0,r=1;for(let o=0;o<18;o++){let s=(i+r)/2;ui(n,s,1,e)[1]<t?i=s:r=s}return r}var H2=[0,.69,-1.87],O2=(n,t)=>ui(n,Dc(n,t),1,cs)[0],z2=n=>(n+1.84)/El;function V2(n,t,e){let i=Math.hypot(e[0]-t[0],e[1]-t[1],e[2]-t[2]),r=(o,s)=>Ae(n,o.map(([a])=>t.map((c,u)=>c+(e[u]-c)*a/i)),o.map(([,a])=>a),s,8,[0,1,0]);r([[0,0],[.003,.018],[.13,.017],[.135,.024],[1.2,.023],[1.64,.017],[1.75,[.032,.015]],[1.88,[.062,.011]],[2.06,[.07,.009]]],Di+.3),r([[2.06,[.07,.009]],[2.22,[.071,.008]],[2.33,[.06,.007]],[2.35,0]],Yu),r([[.62,.023],[.625,.028],[.88,.028],[.885,.023]],Di-.45)}function G2(n,[t,e,i,r],o,s){let a=[0,0,s?1:-1];n(t,e,i,o,a),n(t,i,r,o,a)}function W2(n,t,e,i){let r=e?12:26,o=Array.from({length:r+1},(g,x)=>x/r);for(let g of[-1,1]){let x=(E,T)=>o.map(C=>ui(C,E,g,T*Math.min(1,.25+8*C)));for(let E=0;E<ma;E++){let T=E===ma-1?Yu:Zu,C=x(E/ma,E?uS:0);wn(n,[C,x((E+1)/ma,.002)],[T-.4,T+.4],-g),E&&wn(n,[x(E/ma,.002),C],[T-.45,T-.45],-g);let R=(L,k)=>ui(1,L/ma,g,k);G2(n,[C.at(-1),R(E+1,.002),R(E+1,cs),R(E,cs)],Di,!0)}let S=[0,.25,.5,.75,1];wn(n,S.map(E=>o.map(T=>{let C=Dc(T,.09);return ui(T,C+(1-C)*E,g,cs)})),S.map(E=>Di-.35+.25*E),g);let v=[[-.034,-.032],[-.034,.012],[.032,.012],[.032,-.03],[-.034,-.032]].map(([E,T])=>o.map(C=>{let R=ui(Math.min(C,.9945),1,g);return[g*Math.max(.002,g*R[0]+E),R[1]+T,R[2]]}));for(let E=1;E<v.length;E++)wn(n,[v[E-1],v[E]],[Di+.42,Di+.42],g);for(let E of[0,r])G2(n,v.map(T=>T[E]),Di+.42,E>0);let M=e?7:15;for(let E=0;E<M;E++){let T=.1+.83*E/(M-1),C=Dc(T,.09),R=[0,.3,.65,1].map(L=>ui(T,C+(.985-C)*L,g,cs-.007));Ae(n,R,R.map(()=>[.012,.018]),Di+.05,5)}let[_,w,A]=ui(z2(.2),1,g);mt(n,[_,w+.018,A],.027,.012,.1,Di);let P=Array.from({length:8},(E,T)=>{let C=Math.PI*(1.08+.84*(1-T/7))+(T===0?.5:T===7?-.5:0);return[_,w+.092+.04*Math.sin(C),A+.042*Math.cos(C)]});Ae(n,P,P.map(()=>.008),be,6,[1,0,0]),Ae(n,[[_,w+.02,A],[_,w+.055,A]],[.013,.009],be,6)}let s=[-1,-.5,0,.5,1],a=Dc(1,.1,0),c=(g,x)=>x.map(S=>s.map(v=>{let[M,_,w]=ui(1,Math.min(1,S),1);return[M*v,_+(S>1?.02+.035*(1-v*v):0),w+g]})),u=c(.004,[0,.2,a]),f=c(.004,[a,.58,.79,1,1.01]),h=c(-.024,[0,.2,a,.58,.79,1,1.01]);wn(n,u,u.map(()=>Zu+.2)),wn(n,f,f.map(()=>as+.35)),wn(n,h,h.map(()=>as-.1),-1),wn(n,[f.at(-1),h.at(-1)],[as+.25,as+.25]);let l=[.971,.97,.8,.62,.44,.27,.12,0].map(g=>{let[,x,S]=ui(g,0,1);return[0,x-.028,S]});for(let g of[.05,.1,.17,.26,.38,.55,.75,1]){let[,x,S]=ui(0,g,1);l.push([0,x-.028*(1-g)**6,S-.012])}let[,d,p]=l.at(-1);l.push([0,d+.07,p-.014],[0,d+.074,p-.014]);let m=l.map((g,x)=>x===0||x===l.length-1?0:x<8?[.043,.016]:[.036,.027]);Ae(n,l,m,Di+.2,8,[1,0,0]),wn(n,o.map(g=>[-1,1].map(x=>ui(g,Dc(g,.095),x,cs))),o.map(()=>Di-.45),-1);for(let g=-2;g<=2;g++){let x=.155*g,S=Array.from({length:60},(_,w)=>.1+.0135*w).filter(_=>O2(_,.115)>Math.abs(x)+.085),v=El*S[0]-1.84,M=El*S.at(-1)-1.84;mt(n,[x,.114,(v+M)/2],.069,.009,(M-v)/2,Di+.12*Math.sin(g*5))}let b=(g,x,S,v=fS)=>{let M=(w,A)=>{let P=O2(z2(w),v-.012);return[[-P,A,w],[P,A,w]]},_=[M(g-x,v-.026),M(g-x,v),M(g+x,v),M(g+x,v-.026),M(g-x,v-.026)];for(let w=1;w<_.length;w++)wn(n,[_[w-1],_[w]],[as+S,as+S],-1)};b(-.93,.115,.1),b(-.1,.125,.25);for(let[g,x]of[1.1,1.215,1.33,1.445].entries())b(x,.052,.1*Math.sin(g*3));b(.62,.025,-.1,.17);let y=[.004,.04,.08,.11];if(wn(n,y.map(g=>[-1,1].map(x=>{let[S,v,M]=ui(g,1,x);return[S,v+.008,M]})),y.map(()=>as+.2),-1),V2(n,[.15,.324,-.32],[.29,.66,1.98]),V2(n,[-.26,.328,1.32],[-.17,.325,-1.03]),i>0){let[,g,x]=ui(.075,1,1),S=e?4:7,v=Array.from({length:S+1},(M,_)=>{let w=Math.min(3.6,3.9*_/S);return[0,_?.4+.12*Math.sin(w):0,.12-.12*Math.cos(w)]});Ae(Un(n,[0,g,x],0,i),v,v.map((M,_)=>_<S?.012:0),fa+.3,e?5:7,[1,0,0]),Al(Un(t,[0,g+.385*i,x+.236*i],.5,i),e,!0)}}var Cl=ut/4,Me=28,ga=24,qf=[-1,1];function q2(n,t){let e=t?ga:3*ga;se(n,[0,0,0],[[-.46,1.331,Me],[-.46,1.387,Me],[.46,1.387,Me],[.46,1.331,Me],[-.46,1.331,Me]],e,Cl),se(n,[0,0,0],[[-1.04,0,oe],[-1.04,.15,Me],[-.57,.15,oe],[-.57,.391,Me],[-.53,.425,Me],[-.314,.425,oe],[-.27,.22,Me],[.27,.22,oe],[.314,.425,Me],[.53,.425,Me],[.57,.391,oe],[.57,.15,Me],[1.05,.15,Me],[1.05,0,Me]],t?16:32,Cl);for(let i of qf){let r=i*.439;se(n,[0,0,r],[[-.052,1.306,oe],[-.052,1.64,Me],[-.026,1.665,Me],[.037,1.665,oe],[.069,1.637,Me],[.069,1.585,oe],[.046,1.569,Me],[.046,1.388,oe],[.077,1.371,Me],[.077,1.313,oe],[.045,1.286,Me],[-.052,1.306,Me]],e,i*Cl),se(n,[0,0,r],[[-.052,.646,Me],[-.052,.711,oe],[.058,.711,Me],[.077,.689,oe],[.077,.646,Me],[-.052,.646,Me]],e,i*Cl);for(let o=0;o<ga;o++){let s=o*ut/ga;if(mt(n,ze(s,1.483,i*.493),.105,.071,.013,Me,s),mt(n,ze(s,1.483,i*.517),.046,.046,.013,oe,s+ut/8),!(o%2)){mt(n,ze(s,.858,r),.061,.489,.053,Me,s),mt(n,ze(s,.837,r+.056*i),.019,.461,.009,oe,s);for(let a of qf){let c=ze(s+a*.181,1.323,r),u=ze(s+a*.061,.865,r);ke(n,u,c,.038,Me,5),mt(n,u,.043,.043,.049,Me,s)}if(mt(n,ze(s,.39,r),.083,.088,.093,Me,s),mt(n,ze(s,.383,i*.556),.037,.037,.02,be,s+ut/8),!t)for(let a of[.678,1.34])mt(n,ze(s,a,i*.517),.028,.028,.016,be,s+ut/8)}}}for(let i=0;i<ga;i++){let r=i*ut/ga,o=(s,a,c)=>ze(r+a,s,.401*c);en(n,o(1.346,-.08,1),o(1.62,-.042,1),o(1.62,-.042,-1),o(1.346,-.08,-1),Me),en(n,o(1.62,-.042,1),o(1.773,.034,1),o(1.773,.034,-1),o(1.62,-.042,-1),Me);for(let s of qf)mt(n,o(1.66,-.019,s),.041,.132,.018,Me,r+.71);mt(n,ze(r+.034,1.754,0),.043,.015,.414,oe,r+.54)}}var X2=26,Rl=27,ls=28,Xf=29,j2=30,Ll=24,ba=ut/4;function mS(n,t,e,i){let r=(o,s,a)=>[o*Math.sin(t)+s*Math.cos(t),o*Math.cos(t)-s*Math.sin(t),e+a];for(let o of[-1,1]){let s=.059*o;en(n,r(.3,-.078*o,s),r(.3,.078*o,s),r(1.419,.05*o,s),r(1.419,-.05*o,s),Rl),en(n,r(.3,.078*o,s),r(.3,.078*o,-s),r(1.419,.05*o,-s),r(1.419,.05*o,s),Rl)}mt(n,r(.398,0,0),.087,.073,.072,oe,t),mt(n,r(.86,0,0),.078,.066,.063,ls,t),mt(n,r(.86,0,i*.064),.034,.034,.011,be,t+ut/8),mt(n,r(1.331,0,0),.068,.056,.065,oe,t),ke(n,r(.866,.054,0),ze(t+ut/12,1.39,e),.017,be,5)}function gS(n,t,e){let i=t*.43,r=e?24:72;se(n,[0,0,i],[[-.052,1.35,be],[-.08,1.375,Rl],[-.08,1.523,be],[-.065,1.55,ls],[.065,1.55,be],[.08,1.523,Rl],[.08,1.375,be],[.052,1.35,nr],[-.052,1.35,nr]],r,ba),se(n,[0,0,i],[[-.035,.823,be],[-.035,.897,oe],[.035,.897,be],[.035,.823,oe],[-.035,.823,oe]],r,ba);for(let o=0;o<Ll;o++){let s=ut*o/Ll;o%2===0&&mS(n,s,i,t),mt(n,ze(s,1.45,t*.517),.036,.091,.013,oe,s),e||se(n,ze(s,1.45,t*.529),[[0,.041,Ei],[.018,.041,be],[.026,.033,be],[.026,0,be]],6,t*ba)}}function bS(n){for(let t=0;t<Ll;t++){let e=ut*t/Ll;mt(n,ze(e,1.52,0),.04,.136,.402,X2,e),mt(n,ze(e+.018,1.702,0),.036,.082,.395,X2,e+.44),mt(n,ze(e+.034,1.753,0),.044,.021,.408,oe,e+.44);for(let i of[-1,1])mt(n,ze(e+.013,1.649,i*.387),.054,.112,.018,ls,e+.31)}}function yS(n,t,e,i){let r=.81*t;for(let o of[-1,1]){let s=o*.73;se(n,[s,0,r],[[e,.274,Lr],[-1.225,.247,Lr],[-1.225,0,Lr]],8),se(n,[s,0,r],[[i-.09,.277,Pi],[i+.055,.268,oe],[i+.079,.272,Pi],[-1.236,.253,Pi],[-1.124,.256,oe],[-1.115,.285,Pi],[-1.041,.283,Pi],[-1.013,.25,Pi],[-1.013,0,Pi]],8);let a=-.602*o;mt(n,[s/2,-.52,r],.109,.678,.109,nr,a),mt(n,[s*.914,-.95,r],.127,.066,.124,ls,a),mt(n,[s*.39,-.405,r],.115,.055,.116,oe,a),mt(n,[s*.71,-.742,r],.106,.089,.131,oe);for(let[c,u]of[[.4,-.405],[.71,-.742],[.914,-.95]])se(n,[s*c,u,r+t*.111],[[0,.047,Ei],[.037,.047,be],[.037,0,be]],6,t*ba)}mt(n,[0,-.742,r],.69,.078,.118,nr),mt(n,[0,-.81,r],.698,.013,.125,ls),mt(n,[0,-.205,r],.36,.064,.161,ls),se(n,[0,0,r],[[-.14,0,Ei],[-.14,.283,oe],[.14,.283,be],[.14,.218,qo],[.14,0,Ei]],16,ba)}function xS(n){se(n,D1,[[-1.08,0,be],[-1.08,.165,Ei],[-.59,.165,be],[-.57,.36,oe],[-.38,.36,nr],[-.31,.22,nr],[.31,.22,nr],[.38,.36,oe],[.57,.36,be],[.59,.165,Ei],[1.01,.165,oe],[1.019,.35,be],[1.079,.36,be],[1.09,.326,ls],[1.09,.178,be],[1.146,.143,Xf],[1.182,.09,Xf],[1.194,0,Xf]],32,ba);for(let t=0;t<16;t++){let e=ut*t/16;mt(n,ze(e,.38,1.052),.037,.051,.033,oe,e);let i=t%4===0?.322:.266,r=ze(e,.17,1.128),o=ze(e,i,1.097);n(ze(e-.154,.174,1.089),r,o,be),n(r,ze(e+.154,.174,1.089),o,oe)}}function MS(n,t,e){let i=Math.ceil(t*(e?.8:2.4));for(let r=0;r<i;r++){let o=.011+.016*(r*.618%1),s=[r,o*1.6,0],a=[r,-o*1.6,0],c=[r+o,0,0],u=[[r,0,-o],[r-o,0,0],[r,0,o],c],f=c;for(let h of u)n(f,h,s,j2),n(h,f,a,j2),f=h}}function Y2(n,t,e){let i=t.tideWheel,r=nc(t),o=el(n,r,ec(t),i),s=so(n,5.25);if(t.oreForge)q2(s,e);else{let a=(-t.depth-.28-r[1])/i;for(let c of[-1,1])gS(s,c,e),yS(o,c,a,-r[1]/i);bS(s),xS(s)}t.tideSpray>0&&MS(so(n,5.265625),t.tideSpray,e)}function Z2(n,t,e=!1,i=e,r,o){let s=-n.depth-.28;n.signalTower>0&&U2(n,t,i,r,o),n.tideWheel>0&&Y2(t,n,e);let a=c=>(u,f,h,l,d,p,m)=>t(u,f,h,c,l,d,p,m);if(n.skiff>0&&W2(a(5.9375),a(5.90625),i,n.skiffLamp),n.jetty>0&&(I2(t,[n.jettyX,0,n.jettyZ],n.jettyYaw*ut/360,n.jetty,s,i),n.skiff>0)){let[c,u]=h1(n),f=[(.79-c)/n.skiff,1.06/n.skiff,-u/n.skiff],h=Array.from({length:13},(l,d)=>{let p=d/12,[m,b,y]=Ic(f,H2,p);return[m,b-1.7*p*(1-p),y]});Ae(a(5.28125),h,h.map(()=>.018/n.skiff),lc+.4,6,[0,1,0])}}var vo=240,Hr=241,jn=242,J2=243,jf=244,Yf=245,kl=246,{sin:Fi,cos:Zi,PI:Fc}=Math,ya=Fc*2;function K2(n,t,e){let i=n.palaceHeight;if(!i)return;let{block:r,face:o}=Mn(t),s=n.palaceBulb,a=-.72,c=-3.84,u=n.palaceSpan/2,f=Math.round(n.palaceBays);function h(M,_,w,A){let P=ya/w,E=(C,R)=>Array.from({length:w},(L,k)=>[M+R*Fi((k-.5)*P),C,_+R*Zi((k-.5)*P)]),T=[];for(let[C,R,L]of A){let k=E(C,R);if(L!==void 0)for(let I=0;I<w;I++){let D=(I+1)%w,N=T[I],B=T[D],F=k[D],O=k[I];if(!N||!B||!F||!O)throw new Error("A palace finish needs two complete rings");R===0?t(N,B,O,5.125,L):o(N,B,F,O,L)}T=k}}function l(M,_,w,A,P,E){let T=(R,L,k)=>[M+P*R*Zi(A)+k*Fi(A),_+E*L,w-P*R*Fi(A)+k*Zi(A)];function C(R,L,k,I){let D=T(-R,.71,k),N=T(R,.71,k);o(T(-R,L,k),T(R,L,k),N,D,I),t(D,N,T(0,.71+R*.56,k),5.125,I)}C(.5,0,.008,Yf),C(.39,.07,.015,jn),C(.314,.11,.021,jf),e||(o(T(-.04,.1,.025),T(.04,.1,.025),T(.04,.9,.025),T(-.04,.9,.025),Yf),o(T(-.315,.59,.025),T(.315,.59,.025),T(.315,.63,.025),T(-.315,.63,.025),Yf))}function d(M,_,w,A,P,E){for(let T=0;T<w;T++){let C=T*ya/w,R=A*Zi(Fc/w);l(M+Fi(C)*R,P,_+Zi(C)*R,C,1.36*A*Fi(Fc/w),E)}}function p(M,_,w,A,P,E){let T=[[w-.18*A,.91*A],[w-.045*A,1.02*A,Hr],[w,1.025*A,jn],[w+.05*A,.9*A,J2]],C=e?7:14;for(let L=1;L<=C;L++){let k=L/C,I=.87*(1-k)**1.5+.039+s*.41*Fi(Fc*k**.82)**2;T.push([w+.05*A+k*P,I*A,J2])}let R=w+.05*A+P;T.push([R+A*.045,A*.081,jn],[R+A*.13,A*.085,kl],[R+A*.19,A*.032,jn],[R+A*.58,0,jn]),h(M,_,E,T)}function m(M,_,w,A,P,E,T,C=-3.5){let R=A-1.64*w,L=[[C,w],[R-.37*w,w,vo],[R-.19*w,1.14*w,Hr],[R-.12*w,1.14*w,jn],[R,1.08*w,vo],[R+.08*w,.91*w,Hr],[A-.34*w,.91*w,vo],[A-.29*w,w,jn],[A-.15*w,1.08*w,vo]];if(h(M,_,E,L),d(M,_,E,.91*w,R+.134*w,1.09*w),T){for(let k=0;k<E;k++){let I=D=>[M+1.07*w*Fi(D),.316,_+1.07*w*Zi(D)];t([M,.316,_],I((k-.5)*ya/E),I((k+.5)*ya/E),4,.74)}h(M,_,E,[[-.24,1.08*w],[.33,1.08*w,Hr],[.43,w,jn]]),R>2.4&&(d(M,_,E,w,.96,Math.min(R-1.72,2.26)),h(M,_,E,[[.51,w*1.008],[.655,w*1.022,vo],[.71,w*1.022,jn],[.813,w,Hr]]))}p(M,_,A,1.22*w,P,E)}function b(M,_,w,A,P,E,T){let C=e?12:24,R=(D,N,B)=>w?[M-w*B,N,_+w*D]:[M+D,N,_+B],L=P+E+.39,k=(D,N,B)=>{let F=Fc*D/C,O=Fi(F);return R(-Zi(F)*(A*.5+N),P+(E+N)*O*(.72+.28*O**7),B)};for(let D=0;D<C;D++){o(k(D,0,-T),k(D+1,0,-T),k(D+1,0,T),k(D,0,T),Hr);for(let N of[-T,T]){let B=N>0?D:D+1,F=N>0?D+1:D,O=k(B,0,N),V=k(F,0,N),Y=J=>[J[0],L,J[2]];o(O,V,Y(V),Y(O),vo);let $=N*1.034;o(k(B,-.013,$),k(F,-.013,$),k(F,.175,$),k(B,.175,$),D%3===1?jn:Hr),o(k(B,.174,$),k(F,.174,$),k(F,.224,$),k(B,.224,$),jn)}}let I=(D,N,B,F)=>r(M,D,_,w?B:A+.08,N,w?A+.08:B,F);I(L+.045,.1,2.22*T,jn),I(L+.184,.18,2.16*T,Hr)}let y=7.1+2.6*i,g=Math.min(.79,.287*(y-6.52)),x=y-g*1.29,S=c+.19;function v(M,_,w,A){let P=(T,C)=>{let R=Zi(T)*(w+C*A),L=Fi(T)*(w+C*A),k=R*Zi(M);return[a+k*Zi(_)+L*Fi(_),x+L*Zi(_)-k*Fi(_),S+R*Fi(M)]},E=e?18:40;for(let T=0;T<E;T++){let C=ya*T/E,R=ya*(T+1)/E;o(P(C,-1),P(C,1),P(R,1),P(R,-1),kl)}}r(a,y-.1*g,S,.084,.52*g,.081,jn),v(0,0,g,.055),v(1.12,.54,g*.82,.043),v(-1.15,-.54,g*.66,.032),h(a,S,10,[[x-g,.025],[x-g*.24,.029,jn],[x-g*.19,g*.176,kl],[x,g*.257,jf],[x+g*.19,g*.176,jf],[x+g*.24,.029,kl],[x+g,.025,jn]]),b(a,c-1.08,0,u*2+.44,6.58,y-6.58,1.64);for(let M of[-1,1]){let _=a+M*(u+.86);m(_,c,1.18,y+1.46,3.4*i,12,!0);let w=a+M*(u+4.04);m(w,c-2.4,1.44,7.42+1.48*i,2.67*i,12,!1),r((_+w)/2,5.82,c-1.67,3.6,4.56,2.5,vo),p((_+w)/2,c-1.42,8.12,.86,1.51*i,10);for(let A=0;A<f;A++){let P=c+3*A,E=P+3,T=4.2+.6*i;if(A+1===f)m(_,E,.79,T+.56,1.83*i,10,!0);else{r(_,(T-3.5)/2,E,.67,T+3.5,.66,vo,!0);for(let C of[.28,2.59,T-.11])r(_,C,E,.86,.18,.85,Hr);p(_,E,T,.56,1.33*i,8)}b(_,P+1.5,M,3,2.56,T-3.21,.32)}}m(a,c-1.08,1.55,y+3.48,3.89*i,16,!1,y+.25);for(let M of[-1,1])m(a+M*1.78,c-2.03,.47,y+2.08,1.9*i,8,!1,y+.28)}function SS(n,t,e){return n<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(n+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(n-1.63-.19*(1-t/6.32))<.69/2+.08}function tg(n,t,e,i,r=e){let o=[],s=i&&Pr(i),a=i&&!i.riverEnabled&&i.region!=="Power station",c=0,u=0,f=0;for(let h of t){let l=Math.floor(n[h.start+6]),d=l===10?"hemp":l===11?"bamboo":"grass",p=d==="grass"?ro(e,h.x,h.z,d,i,1,void 0,s):r1(e,r,h.x,h.z,d,i,o,s);if(c&&n.copyWithin(f-c,f,p?h.end:h.start),f=h.end,!p){c+=h.end-h.start;continue}h.start-=c,h.end-=c,t[u++]=h;let m=p.x-h.x,b=p.z-h.z,y=p.y-.074,g=y-h.y;h.x+=m,h.z+=b;let x=a&&l===8&&SS(h.x,p.y,h.z);d!=="grass"&&o.push(h);for(let S=h.start;S<h.end;S+=8){let v=n[S+1]-h.y,M=l===8?Math.max(0,1-v*2.4):1;if(l===8&&v<1e-5?(n[S]=h.x+(n[S]+m-h.x)*.32,n[S+1]=p.y-.01,n[S+2]=h.z+(n[S+2]+b-h.z)*.32):(n[S]=n[S]+m*M,n[S+1]=n[S+1]+g,n[S+2]=n[S+2]+b*M),l===10||l===11)n[S+3]=h.x,n[S+4]=y,n[S+5]=h.z;else{x&&(n[S+7]=n[S+7]+8388608);let _=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let w=3;w<=5;w++)n[S+w]=n[S+w]*_}}h.y=y}return c&&n.copyWithin(f-c,f),t.length=u,n.subarray(0,n.length-c)}var hs=2*Math.PI,$2=[0,1,0],vS=new Uint16Array([0,1,2]),Zf=(n,t)=>Math.sign(n)*Math.abs(n)**t;function _S(n){let t=new ka(1,n).getAttribute("position"),e=[],i=new Uint16Array(t.count),r=new Map;for(let s=0;s<t.count;s++){let a=[t.getX(s),t.getY(s),t.getZ(s)],c=a.join(","),u=r.get(c);u===void 0&&(u=e.push(a)-1,r.set(c,u)),i[s]=u}let o=e.map(([s,a,c])=>{let u=5*s+3*a,f=4*c,h=9*a+8*c+5*s,l=20*s-12*a;return[.04*Math.sin(u-f),.05*Math.sin(h)+.025*Math.cos(l),.05*Math.cos(h)-.025*Math.sin(l),.04*Math.sin(u+f),.04*Math.cos(u+f)]});return{points:e,indices:i,waves:o,shapes:new Map}}function wS(n,t,e,i){let r=1/(Math.abs(n)+Math.abs(t)+Math.abs(e)),o=e>=0?n*r:(1-Math.abs(t)*r)*(n<0?-1:1),s=e>=0?t*r:(1-Math.abs(n)*r)*(t<0?-1:1);return Math.round((1+s)*31.5)<<18|Math.round((1+o)*31.5)<<12|i}var Q2=new Map;function Jf(n,t=!1,e,i=!1){let r=Dn(n)!=="landscape";n=Q0(n);let o=n.space==="Gorge",s=rl.indexOf(n.region),a=[],c=s===10&&n.flow===0,u=s>=6||s===1||s===3||s===4,f=Math.round(n.terrainSeed),h=736+s*16493+Math.imul(f,2654435761);function l(){return h=Math.imul(h,1664525)+1013904223>>>0,h/4294967296}let d=n.cityBasin>0||n.citySluice>0,p=t||i,m=r||d&&!n.foliage?1:p?n.foliage?6:4:n.foliage?19:14,b=e??new Float32Array(m*1024*1024),y=0,g=!1,x=Pr(n),S=x?.pool,v=d||wr(n),M=No(n)&&!v,_=M,w=z=>er(n.opening,n.bankStart,z),A=n.oreForge,P=[1,2,4,7],E=t?[0,1,2,3]:i?[0,1,2,4]:P,T=p&&n.foliage&&(!t||n.hemp>0||s===5)?[]:void 0,C,R=[],L=[],k=[0,0,0];function I(z){if(y+z<=b.length)return;let q=new Float32Array(Math.max(y+z,b.length*2));q.set(b),b=q}function D(z,q,j,Z,rt,dt){b[y++]=z[0],b[y++]=z[1],b[y++]=z[2],b[y++]=q,b[y++]=j,b[y++]=Z,b[y++]=rt,b[y++]=dt}function N(z,q,j,Z,rt,dt,ht){let lt=q[0]-z[0],pt=q[1]-z[1],Tt=q[2]-z[2],At=j[0]-z[0],vt=j[1]-z[1],Nt=j[2]-z[2],kt=pt*Nt-Tt*vt,Ut=Tt*At-lt*Nt,Jt=lt*vt-pt*At,Wt=1/(Math.sqrt(kt*kt+Ut*Ut+Jt*Jt)||1);D(z,kt*Wt,Ut*Wt,Jt*Wt,Z,rt),D(q,kt*Wt,Ut*Wt,Jt*Wt,Z,dt),D(j,kt*Wt,Ut*Wt,Jt*Wt,Z,ht)}function B(z,q,j,Z,rt,dt,ht,lt){I(24);let pt=typeof Z=="number"?Z:Z[0];g&&pt===0&&(pt=.01);let Tt=g?-1:1,At=Tt*(typeof rt=="number"?rt:rt[0]),vt=Tt*(typeof rt=="number"?rt:rt[1]),Nt=Tt*(typeof rt=="number"?rt:rt[2]);if(pt>=10&&pt<11&&(dt=k),!dt)return N(z,q,j,pt,At,vt,Nt);ht??=dt,lt??=ht,D(z,dt[0],dt[1],dt[2],pt,At),D(q,ht[0],ht[1],ht[2],typeof Z=="number"?pt:Z[1],vt),D(j,lt[0],lt[1],lt[2],typeof Z=="number"?pt:Z[2],Nt)}if(r){Xp(n,B),kf(n,B,t),Hu(n,B);let z=y/8;return{vertices:b.subarray(0,y),solidCount:z,roots:a,stones:void 0,branches:void 0,vines:void 0,architecture:{start:0,end:z},buildings:{parts:[[0,z]],city:!1,close:!1}}}function F(z,q,j,Z,rt,dt,ht=.55,lt=0,pt=(l()-.5)*.6,Tt,At){let vt=y,Nt=h,kt=()=>{T&&!g&&lt===0&&T.push({start:vt,end:y,seed:Nt,args:[z,q,j,Z,rt,dt,ht,lt,pt,Tt,At]})};if(c&&q>1.4&&j<0||_&&!g||lt===4||lt===5&&o||!Tt&&lt===0&&Math.abs(z)>3.1&&j>-2&&j<10.5&&q>.8&&q<4&&Z<2.1||lt===0&&j>2&&Math.abs(z)<4.15&&q<.32&&q>=-.12)return;let Ut=l()*9,Jt=(.56+.72*l())*(Tt==="sill"||Tt==="abutment"?-1:1);if(v&&!g)return;let Wt=x&&!g;if(Wt&&qp(x,z,j,Z,rt,dt,pt,w)||A&&!g&&q0(A,z,j))return;if(s===4&&ht===.28){let Ge=bm(z,q,j,Z,rt,dt,pt,Ut,Jt,w,p&&!C);if(Wt&&!vu(x,Ge.points,Ge.points.length,w))return;if(C){for(let[Bi,fi,hr]of Ge.faces)C([Bi,fi,hr],3,vS);return}for(let[Bi,fi,hr,wo]of Ge.faces)B(Bi,fi,hr,0,wo);kt();return}let ce=Math.cbrt(Z*rt*dt),he=E[ce<.19?0:ce<.6?1:ce<1.4?2:3],Ne=Q2.get(he);Ne||(Ne=_S(he),Q2.set(he,Ne));let{points:Be,indices:Le,shapes:Ze,waves:An}=Ne,We=Ze.get(ht);We||(We=Be.map(([Ge,Bi,fi])=>[Zf(Ge,ht),Zf(Bi,ht),Zf(fi,ht)]),Ze.set(ht,We));let Rn=Math.cos(pt),dn=Math.sin(pt),Ni=lt===0&&!g&&!Tt&&he>=2&&!C,_o=ht===.42&&rt>3&&Math.abs(z)>4&&lt===0&&!g&&j+1.16*(dt+.09*Z)<-6,lr=Math.round(Jt*2048),pn=Math.cos(Ut),On=Math.sin(Ut),Nc=Math.cos(2*Ut),Ma=Math.sin(2*Ut);for(let Ge=0;Ge<Be.length;Ge++){let[Bi,fi,hr]=Be[Ge],wo=An[Ge],Bc=wo[0]+wo[1]*pn+wo[2]*On+wo[3]*Nc+wo[4]*Ma,Fl=1+Bc,qr=Z*We[Ge][0]*Fl,Uc=rt*We[Ge][1]*Fl,va=dt*We[Ge][2]*Fl;R[Ge]??=[0,0,0];let ve=R[Ge];if(ve[0]=z+Rn*qr+dn*Uc,ve[1]=q+Rn*Uc-dn*qr,ve[2]=j+va+qr*.09,_o&&ve[1]>1){let Yn=ve[1]-.19*ve[0]+.12*ve[2],Ao=Math.sin(Yn*2.13+.48*Math.sin(Yn*.83)),us=Math.max(0,.8-Math.abs(Ao+Bc))**2,Nl=Math.min(1,ve[1]-1)*(.22*us+.09*(1+Math.sin(1.64*Yn+Ut)));ve[0]-=Rn*qr*Nl,ve[2]-=va*Nl}if(At!==void 0&&ve[1]<-.1){let Yn=Math.min(1,(-.1-ve[1])*1.95);ve[1]+=Yn*Math.min(0,At-ve[1]),ve[0]+=.27*Yn*qr,ve[2]+=.15*Yn*va}if(Ni){let Yn=va?hr*hr/va:0,Ao=(qr?Bi*Bi/qr:0)-.09*Yn,us=Uc?fi*fi/Uc:0;L[Ge]=wS(Rn*Ao+dn*us,Rn*us-dn*Ao,Yn,lr)}if(Tt==="sill"){let Yn=Math.max(0,Math.min(1,(fi+.14)/.55)),Ao=Yn*Yn*(3-2*Yn),us=.017*Math.sin(8*z+6*ve[2])+.011*Math.sin(5*ve[0]-2.1*ve[2]),ed=Math.max(0,Math.min(1,Math.abs(ve[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*ve[0]+Ut)+Bc),nd=j+1.82*We[Ge][2]+.03*qr+.046*Math.sin(5*ve[0]+Ut)+.67*ed,pg=-nd-3.91+.287*Math.sin(2.86*ve[0])+.172*Math.cos(4.8*ve[0]+Ut)+.173*Math.min(1,Math.abs(ve[0]+.72)),Bl=Math.max(0,Math.min(1,pg/.97)),mg=.283+.09*Math.sin(3*z+ve[2])+.164*Math.cos(1.97*ve[0]+Ut)+.63*Bc,gg=Bl*Bl*(3-2*Bl)*Math.max(.103,mg),bg=$s+us+.025*(fi-1)+ed+gg;ve[1]+=(bg-ve[1])*Ao,ve[2]+=(nd-ve[2])*Ao}}if(Wt&&!vu(x,R,Be.length,w))return;if(C){C(R,Be.length,Le);return}I(Le.length*8);let Sa=g&&lt===0?.01:lt,Dl=g?-Jt:Jt;for(let Ge=0;Ge<Le.length;Ge+=3){let Bi=Le[Ge],fi=Le[Ge+1],hr=Le[Ge+2];N(R[Bi],R[fi],R[hr],Sa,Ni?L[Bi]:Dl,Ni?L[fi]:Dl,Ni?L[hr]:Dl)}kt()}B([-40,-n.depth,-40],[-40,-n.depth,54],[40,-n.depth,54],0,1,$2),B([-40,-n.depth,-40],[40,-n.depth,54],[40,-n.depth,-40],0,1,$2),M&&$p(n,B,p);let O=mm(n),V=p?156:336,Y=z=>Array.from({length:pm},(q,j)=>O(hs*z/V,j));if(!d&&!M){let z=Y(0);for(let q=1;q<=V;q++){let j=Y(q);for(let Z=1;Z<j.length;Z++)B(z[Z-1],z[Z],j[Z],0,.8),B(j[Z],j[Z-1],z[Z-1],0,.8);z=j}}let $=y;S&&!S.indoor&&!d&&n.region==="Power station"&&ff(n,B);let J=n.cityBasin>0?0:y;for(let z=0;z<10;z++){let q=-6.4+z*1.17,j=n.riverEnabled?.96:0,Z=n.region==="Power station"?2:0,rt=!n.riverEnabled&&!Z;F(q,2.45-j,-5.7-Z,1.35,3.26+l()*.38,2.25,.31,0,.04,rt?"abutment":void 0,-n.depth-.18),F(q,$s-.75-j-l()*.23,-4.86-Z,1.05,.75,1.62,.44,0,.07,rt?"sill":void 0)}for(let z=0;z<28;z++){let q=l()*12-6.8,j=-2.95-l()*.65;F(q,l()*1.1-.3,j,.55+l(),.55+l()*1.25,.35+l()*.65)}for(let z of[-1,1]){for(let q=0;q<54;q++){let j=l()*25-12,Z=z*(6.4+l()*4.5+Math.sin(j*.56)*1.1)-.6,rt=(j<0?6.2:2.2)+l()*5+Math.max(0,-j*.37),dt=u?Math.max(.12,.45-.04*j):s===5?.6:1,ht=n.rockHeight*(s>=6?1.4+2.1*l():s===4?2+l()*12:dt*rt),lt=n.rockWidth*(s===4?.56:1+l()*1.8),pt=Z*(u?1.2:1)+(n.riverEnabled&&j<-2?3.2*z:0);F(pt,ht/2-1,j,lt,ht/2+1,s===4?.72:1.2+l(),s===4?.28:.42,0,(l()-.5)*.28+n.rockTilt*z*.45)}for(let q=0;q<78;q++){let j=l()*15-4,Z=z*(4.8+l()*2.4+Math.sin(j*.67)*.8)-.55,rt=l()*1.6+.22,dt=l()*rt*1.35;F(Z,dt*.34-.13,j,rt,dt,rt*.86)}for(let q=0;q<95;q++){let j=l()*12-2,Z=z*(3+l()*2+Math.sin(j*.7))-.6,rt=l()**3*.56+.06;F(Z,-.08,j,rt,rt*.72,rt*.87,.69)}}for(let z=0;z<280;z++){let q=.1+l()**2*.58,j=l()*13-7,Z=-n.depth+q*(.07+l()*.32);F(j,Z,l()*15-3,q,q*.85,q,.78)}F(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),F(2.15,.32,-1.72,.96,1.07,1.12,.62),F(-3.8,.05,6.7,1.44,.76,1.32),F(3.35,.02,5.95,1.64,.91,1.42),F(-2.72,-.1,6.32,.65,.47,.65),F(n.region==="Cavern"?3.62:1.6,n.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let z=0;z<50;z++){let q=hs*z/50,j=32+l()*24,Z=8+l()*12+Math.sin(q*6)*6;F(Math.cos(q)*j,Z*.23,Math.sin(q)*j,9,Z*.8,10,.83,4)}for(let z=0;z<25;z++){let q=l()*1.3+.2;F(l()*25-12,7+l()*6,l()*18-12,q,q*.83,q,.6,5)}for(let z of[-1,1])for(let q=0;q<60;q++){let j=l()*9.2-7.5,Z=z*(4.83+l()*1.86)-.77,rt=.35+l()*1.14,dt=l()*(u?2.4:6.95);F(Z,dt,j,rt,.48+l(),rt*1.17,.5,0,z*(l()-.22))}let ct=f&&n.riverEnabled?.95:0,yt=n.region==="Power station"?1.24:0,xt=!n.riverEnabled&&!yt?"abutment":void 0;if(F(1.08,4.86-ct-yt,-3.34-yt,.65,1.55,.54,.47,0,void 0,xt),F(-1.64,5.99-ct-yt,-3.46-yt,.42,.53,.49,.58,0,void 0,xt),F(-3.84,.96,-3.03,.74,1.93,.81,.48),n.region==="Redwall canyon")for(let z of[-1,1])for(let q=0;q<12;q++){let j=-13+q*2.57,Z=z*(7.12+1.26*Math.sin(q*1.75+z)+Math.max(j,0)*.49),rt=Math.max(2,Math.round(n.rockHeight*(7+Math.sin(3.5+z*q*1.09)*2-Math.max(j,0)*.36)));for(let dt=0;dt<rt;dt++){let ht=(2.26-1.12*dt/rt)*n.rockWidth;F(Z+z*(.18*dt+n.rockTilt),dt*1.28-.34,j,ht,1.11,2.27,.42,0,.037*z,"foundation")}}!x&&!v&&(am(n,B,t),a1(n,B,t),xm(n,B,t));let Ct=y,zt=0,nt=0;if(s===3){let z=x||A,q=[];for(let j=0;j<95;j++){let Z=j/94*Math.PI,rt=8,dt=l()*2-2,ht=-.78+Math.cos(Z)*6.8,lt=Math.sin(Z)*rt+1.35,pt=.8+l()*1.8,Tt=.68+l()*1.35,At=1+l(),vt=(l()-.5)*.6;z?F(ht,lt,dt,pt,Tt,At,.48,6,vt):(q.push({x:ht,y:lt,rx:pt,ry:Tt,tilt:vt}),l(),l())}zt=y,!z&&!v&&vm(n,q,B,t,i,b.subarray(J,y)),nt=y}let gt=y;for(let z=10.7;z<n.basin-10;z+=1.36)for(let q of[-1,1]){let j=4.7+.75*Math.sin(z*.78);F(q*j,-.27,z,1.45,.66+l()*.8,1.62,.58),F(q*(j+2.2),.01,z,2.6,1.44+l()*1.3,2.55,.59)}for(let z=-5;z<=5;z++)F(z*1.25,-.35,n.basin-12.5+l(),1.7,1.16+l()*.82,1.5,.59);let U=y;if(_=!1,n.altar){let z=h,q=-.52,j=3.14;F(q,-.42,j,1.59,.67,1.25,.36,0,-.024);for(let Z=0;Z<17;Z++){let rt=hs*(Z+l()*.5)/17,dt=.23+l()*.37,ht=q+Math.cos(rt)*1.46,lt=j+Math.sin(rt)*1.21;F(ht,-.23,lt,dt,.31+l()*.23,dt*.86,.42),F(ht+.24*Math.cos(rt),-.17,lt+.24*Math.sin(rt),.19,.22,.26)}h=z,Q1(n,B)}let G=h;if(n.fire){F(xn.x,-.24,xn.z,1.12,.69,1,.38,0,0);for(let z=0;z<13;z++){let q=hs*z/13;F(xn.x+Math.cos(q)*.65,.49,xn.z+Math.sin(q)*.65,.23,.17,.2,.68)}}if(h=G,!S&&n.region==="Power station"){ff(n,B);for(let z of[-1,1])F(-.72+z*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,z*.15),F(-.72+z*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,z*.11);h=G}if(n.region==="Pyramids"&&Gm(n,B,t),n.region==="Ancient ruins"){Fm(n,B);for(let z=0;z<4923;z++)l()}x&&(y=U);let W=y;v&&(y=n.cityBasin>0?0:J);let et=$s+.08,H=-.72,X=-3.26;if(ac(n)&&!n.cityBasin){g=!0;let z=p?66:126,q=p?36:72,j=M?q/2:q,Z=ht=>{let lt=26*ht/z,pt=M?1+.4*Math.min(1,Math.max(0,(lt-1)/4)):1,Tt=[];for(let At=-j;At<=j;At++){let vt=Math.abs(At)/q,Nt=vt<.5?vt*10:5+(vt-.5)*32,kt=H+Math.sign(At)*Nt*pt,Ut=X-lt,Jt=Ga(kt,Ut);Tt.push([kt,Jt,Ut])}return Tt},rt=Z(M?.1*z/26:0),dt=([ht,,lt])=>[ht,-n.depth-4,lt-.56];for(let ht=1;ht<rt.length&&!M;ht++){let lt=rt[ht-1],pt=rt[ht];B(lt,dt(lt),pt,0,.68),B(pt,dt(lt),dt(pt),0,.68)}for(let ht=1;ht<=z;ht++){let lt=Z(ht);for(let pt=1;pt<lt.length;pt++){let Tt=rt[pt-1],At=rt[pt],vt=lt[pt-1],Nt=lt[pt];B(Tt,At,vt,0,.84),B(vt,At,Nt,0,.84)}rt=lt}if(!M)for(let ht of[-1,1]){for(let lt=0;lt<11;lt++){let pt=H+ht*(3.83+.81*lt),Tt=2.1+1.34*l();F(pt,et-Tt-l()*1.5,X,.72+l(),Tt,.69+l(),.42)}for(let lt=0;lt<(t?54:146);lt++){let pt=.09+l()**2*.72,Tt=H+ht*(2.86+l()**2*2.36);F(Tt,et-pt*.39,X-l()*23,pt,pt*.85,pt*1.22,.57)}for(let lt=0;lt<16;lt++){let pt=.65+l()*1.1,Tt=H+ht*(4.4+l()*3.14);F(Tt,et-pt*.92,X-l()*24,pt,pt*1.43,pt*1.24,.46)}}g=!1}let tt=y;r2(n,B,t);let Q=y;kf(n,B,t),Hu(n,B),v2(n,B,t),C2(n,B,t),Z2(n,B,t,p,b.subarray(0,y),J),K2(n,B,t);let ot=y;Y1(n,B,t);let _t=Um(n,B,t),bt=y/8;function St(){let{opening:z,bankStart:q}=n;for(let j=J;z!==1&&j<y&&(!v&&j===U&&(j=W),j===tt&&(j=bt*8),!(j>=y));j+=8){let Z=b[j],rt=b[j+2];if(Math.abs(Z)>35)continue;let dt=er(z,q,rt);b[j]=Z*dt,Math.floor(b[j+6])===10&&(b[j+3]=b[j+3]*dt)}}function Bt(){if(!T)return;let z=a.filter(({start:Z})=>b[Z+6]>=10),q=Math.max(.18,n.basin/256)*5.8,j=T.filter(({start:Z,args:[rt,dt,ht,lt,pt,Tt,,,At=0]})=>{let vt=1.12*(lt+Math.abs(At)*pt)+.25,Nt=1.24*(Tt+.09*lt)+.25,kt=Z<U?[w(ht-Nt),w(ht+Nt)]:[1],Ut=Math.min(...kt.map(Wt=>Wt*(rt-vt)))-q,Jt=Math.max(...kt.map(Wt=>Wt*(rt+vt)))+q;return Z<W&&dt+1.12*(pt+Math.abs(At)*lt)>0&&z.some(Wt=>Wt.x>Ut&&Wt.x<Jt&&Math.abs(Wt.z-ht)<Nt+q)});return{light:j,addFull(Z){let rt=new Float32Array(4096),dt=!1;E=P,C=(ht,lt,pt)=>{rt.length<3*lt&&(rt=new Float32Array(3*lt));for(let Tt=0;Tt<lt;Tt++)rt.set(ht[Tt],3*Tt),dt||(rt[3*Tt]=Go(n,rt[3*Tt],rt[3*Tt+2]));Z.addIndexed(rt,pt,0,0,pt.length)};for(let ht of j)h=ht.seed,dt=ht.start>=U,F(...ht.args);C=void 0}}}let Lt,Gt,Et=()=>({vertices:b.subarray(0,y),solidCount:bt,roots:a,stones:Bt(),branches:Lt,vines:Gt,architecture:{start:tt/8,end:ot/8},buildings:{parts:[[$,J],...v?[]:[[Ct,gt],[U,W]],[tt,8*bt]].map(([z=0,q=0])=>[z/8,q/8]),city:Q>tt,close:Q>tt||s===3}});if(M)return n.foliage&&t1(n,B,p),Et();if(!n.foliage)return St(),Et();let{blade:Ft,stem:it}=em(B,t),at=p?2:3,ft=(z,q,j,Z,rt,dt,ht)=>{Ft(z,q,j,Z,rt,dt,ht,.3*Z,at),Ft(z,q+2.1,.12+.32*Z+j,.48*Z,rt,dt,ht*.92,1.6*Z,at+1)};if(ac(n)&&!n.cityBasin){g=!0;let z=p?Ft:ft;for(let q of[-1,1])for(let j=0;j<(t?58:142);j++){let Z=H+q*(3.08+l()*1.4),rt=X-l()*23,dt=8+l()*.98;for(let ht=0;ht<13;ht++){let lt=Z+l()*.22,pt=rt+l()*.22,Tt=[lt,Ga(lt,pt)-.114,pt],At=y;z(Tt,l()*hs,.12+l()*.24,.16+l()*.64,.008,dt,.81);for(let vt=At;vt<y;vt+=8){let Nt=b[vt+1]-Tt[1],kt=1+Math.max(0,Nt-.085);for(let Ut=3;Ut<=5;Ut++)b[vt+Ut]=b[vt+Ut]*kt}}}g=!1}h=318271+s*8071+Math.imul(f,2654435761);for(let z=0;z<145;z++){let q=z%2===0?-1:1,j=l()*11.6-3.3,Z=q*(3.76+l()*1.35+Math.sin(j*.65)*.53)-.57;if(n.fire&&Math.hypot(xn.x-Z,xn.z-j)<1.65)continue;let rt=l()*.62-.06,dt=.45+l(),ht=tc(l()*.95,Z,j,n.plantLayout);for(let lt=0;lt<23;lt++){let pt=.38+l()*.87,Tt=l()*hs,At=y,vt=[Z+l()*.4,rt,j+l()*.4],Nt=.095+l()*.23,kt=.0045+l()*.0045,Ut=Go(n,vt[0],vt[2]);if(x&&Math.abs(Ut-Pt)<x.width&&vt[2]>x.start&&vt[2]<x.end){if(lt%8===0)for(let Jt=0;Jt<21;Jt++)l();continue}if(ft(vt,Tt,Nt,pt,kt,8+ht,dt),lt%8===0){let Wt=pt+.24,ce=lt%16===0;ce&&Ft(vt,Tt,.27,Wt,.0028,8+ht,dt,0,3);for(let he=0;he<7;he++){let Ne=l()-.5,Be=.12+l()*.15,Le=.14+l()*.27,Ze=1-.3*(1-he/7)/Wt,An=.27*Ze*(.39+.61*Ze),We=[vt[0]+An*Math.cos(Tt),rt+Wt*Ze,vt[2]+An*Math.sin(Tt)];if(ce)for(let Rn of[0,1])Ft(We,Tt+he*2.4+Rn*2.8+Ne,Be*.38,Le*.46,.003,9+ht,dt,.06,at)}}a.push({x:Ut,y:rt,z:vt[2],start:At,end:y})}}if(St(),s===5)for(let z of[-1,1])for(let q=0;q<20;q++){let j=l()*7-4.2,Z=Go(n,z*(3.71+l()*1.58)-.73,j),rt=l()*4.65+6.13,dt=y;im(B,[Z,0,j],rt,w(j),40*z+q,p),a.push({start:dt,end:y,x:Z,y:0,z:j});for(let ht=0;ht<312;ht++)l()}for(let z=0;z<(t?11:38);z++){h=1288+s*1237+Math.imul(f,2654435761)+Math.imul(z+1,2246822507);let q=z%2===0?-1:1,j=n.plantLayout==="Cultivated",Z=j?7.83-Math.floor(z/2)*.55+.062*l():z<4?6.32+z*.27:l()*9-2,rt=j?q*(3.73+.08*l())-.52:z<4?(q<0?-3.92:2.85)+.25*l():q*(3.27+l()*.92)-.51,dt=Go(n,rt,Z);if(n.fire&&Math.hypot(dt-xn.x,Z-xn.z)<2)continue;let ht=Math.max(.16,n.basin/256)*4.23;if(x&&Math.abs(dt-Pt)<x.width-ht&&Z>x.start+ht&&Z<x.end-ht)continue;let lt=z<4?.43:.04+l()*.51,pt=10+(z<4?z*.11+.02:tc(l(),dt,Z,n.plantLayout)),Tt=z<4?1.55+l()*.35:.92+l()*.89,At=y;if(k=[dt,lt,Z],n.hempForm!=="Classic fans"){sm(n.hempForm,k,pt,Tt,l,B,Ft,t),a.push({x:dt,y:lt,z:Z,start:At,end:y});continue}let vt=t?16:28;it(k,Tt,.013,pt,vt,.19);let Nt=l()*hs;for(let kt=0;kt<vt;kt++){let Ut=kt/vt,Jt=Nt+kt*2.4,Wt=[dt,lt+Tt*(.19+Ut*.81),Z],ce=.13+(1-Ut)*.31,he=.05+l()*.14;Ft(Wt,Jt,ce,he,.005,pt,.6,.06);let Ne=[dt+ce*Math.cos(Jt),Wt[1]+he,Z+ce*Math.sin(Jt)],Be=(.25+l()*.22)*(1.3-.48*Ut);for(let Le=-3;Le<=3;Le++){let Ze=1-Math.abs(Le)*.192;Ft(Ne,Jt+Le*.41,Be*Ze,Be*Ze*(Ut*.54-.47),.029*Ze,pt,.54+l()*.53,.25+.2*Ze*Be,t?4:8)}}a.push({x:dt,y:lt,z:Z,start:At,end:y})}if(U0(n)||L0(n)){let z=new N0,q=[];if(L0(n)&&(Lt=tm(Dp(b.subarray(0,bt*8),n,t),t,z)),U0(n)){let j=b.subarray(0,tt);zt<nt&&(j=new Float32Array(tt-nt+zt),j.set(b.subarray(0,zt)),j.set(b.subarray(nt,tt),zt)),q.push(...O0(j,n,t,z)),zt<nt&&q.push(...O0(b.subarray(zt,nt),n,t,z,!0));let Z=(bt-_t)*8;ot<Z&&q.push(...O0(b.subarray(ot,Z),n,t,z))}Gt=z.finish(q)}return Et()}function eg(n,t,e){let i=[],r=Ru(Cu());for(let{x:s,z:a,start:c,end:u}of t){let f=n[c+6],h=Math.floor(f);if(h<8||h>10)continue;let l=-1/0,d=0;for(let p=c;p<u;p+=24)l=Math.max(l,n[p+1]),d=Math.max(d,Math.hypot(n[p]-s,n[p+2]-a));i.push({x:s,z:a,top:l,wide:d,kind:h===10?"hemp":"grass",from:f-h})}let{values:o}=e;for(let{plant:s,start:a,first:c,instances:u}of e.draws)if(s){let{min:f,max:h}=r.get(a),l=.25*(h.x-f.x+h.z-f.z);for(let d=16*c;d<16*(c+u);d+=16){let p=Math.hypot(o[d],o[d+4],o[d+8]),m=o[d+13];i.push({x:o[d+3],z:o[d+11],top:o[d+7]+p*h.y,wide:p*l,kind:m<0?"foreground":"shrubs",from:Math.abs(m)})}}return i}function AS(n,t,e,i){if(!i.parts.some(([o,s])=>s>o))return new Wo(i,{cells:void 0});let r=W0(Nu(n));return new Wo(i,()=>K0(e,Jf(r,t,void 0,!0).vertices,i))}function ng(n,t=!1,e,i=!1){let{vertices:r,solidCount:o,roots:s,architecture:a,buildings:c,branches:u,vines:f,stones:h}=Jf(n,t,e,i),l=new j0(r,h?0:o,n.basin,n.depth,n.space==="Gorge"),d=h?o1(l,r,o,h):l;l.branches=u,l.vines=f;let p=y1(n,l);l.twin=void 0,l.solid=A1(l,r,o);let m=tg(r,s,l,n,d);l.plants=eg(m,s,p);let b=m.length/8,y=[];for(let x=s.length-1;x>=0;x--){let S=s[x],v=m[S.start+6];if(Math.floor(v)!==10)break;let M=S.start/8,_=S.end/8;_===b&&(b=M),y.push({first:M,end:_,threshold:v-10})}i?n.palms>=1?l.buildings=new Wo(c,{cells:K0(l,m,c)}):l.buildings=AS(n,t,l,c):l.buildings=new Wo(c,()=>K0(l,m,c));let g=P1(m,a.start);return{vertices:m,solidCount:o,withoutHemp:b,hemp:y.reverse(),architecture:{...a,bounds:g},buildings:c,terrain:l,field:p}}var ge=(n,t,e)=>n+(t-n)*e,Wr=(n,t=0,e=1)=>n<t?t:n>e?e:n;function xa(n){let t=n,e=()=>(t=Math.imul(1664525,t)+1013904223>>>0,t/4294967296);return{rnd:e,rand:(i,r)=>i+(r-i)*e(),choose:i=>i[Math.floor(e()*i.length)],reseed:i=>{t=i}}}var TS=(({rnd:n})=>Float32Array.from({length:4096},()=>n()*2-1))(xa(76));function ig(n,t){let e=Math.floor(n),i=Math.floor(t),r=e+i*97,o=n-e,s=t-i;o=o*o*(3-2*o),s=s*s*(3-2*s);let a=c=>TS[c&4095];return ge(ge(a(r),a(r+1),o),ge(a(r+97),a(r+98),o),s)}var Il=(n,t=1)=>`rgb(${n.map(e=>Math.round(Wr(e*t,0,255))).join()})`,rg=(n,t,e)=>[ge(n[0],t[0],e),ge(n[1],t[1],e),ge(n[2],t[2],e)],Kf=(n,t)=>.5+.5*ig(n,t),og=[148,132,118],PS=[178,84,56],ES=[38,16,11],CS=[84,104,46],RS={"Coast redwood":[[118,134,82],[70,92,56],[42,62,42],[24,38,30]],"Giant sequoia":[[134,150,96],[84,110,72],[48,72,54],[26,42,36]]},ag=({girth:n,flare:t})=>n/2*(.92+.64*t);function cg({kind:n,height:t,girth:e,lean:i,flare:r}){let o=n==="Giant sequoia";return{axis:s=>{let a=s/t;return .07*i*t*a**1.5+.35*Math.sin(5*a)*a},radius:s=>{let a=Wr(1-s/t);return e/2*((o?.8*a**.52:.86*a**.8)+.06*a**.3+r*(.52*Math.exp(-s/2.2)+.12*Math.exp(-s/9)))}}}var LS={"Coast redwood":n=>1.12*Wr(n/.16)**.7*(1-n)**.62+.07,"Giant sequoia":n=>1.1*Wr(n/.2)**.6*(1-n**4)**.7+.05};function kS({kind:n,height:t,limbs:e,crown:i},r,{rnd:o},s){let a=t*e,c=r*(t/100)**.8,u=[];for(let f=Math.round(230*Math.sqrt(t/100)*(.55+.45*i));f>0;f--){let h=o()**.9,l=ge(a,t,h),d=2*Math.PI*o();u.push({z:l,right:Math.cos(d),near:Math.sin(d),length:Math.max(.5,c*LS[n](h)*(.4+.9*Kf(l*.16,s))*ge(.55,1.25,o())),rise:ge(-.42,.1,o())+.8*h**3})}return u.sort((f,h)=>f.near-h.near)}function sg({c:n,x:t,y:e,scale:i},r,o,{rnd:s}){let{axis:a,radius:c}=cg(o),{z:u,length:f,right:h,near:l,rise:d}=r,p=.5+.5*l,m=h<0?-1:1,b=a(u)+.8*h*c(u),y=o.kind==="Giant sequoia",g=S=>[t+i*(b+h*f*S),e-i*(u+Math.sin(d)*f*S-.13*f*S*S+(y?.16:.09)*f*S**3)];n.lineCap="round",n.strokeStyle=Il(y?[104,58,40]:[74,48,36],ge(.55,1,p)),n.lineWidth=Math.max(.5,i*(.03+(y?.028:.018)*f)),n.beginPath();for(let S=0;S<1.01;S+=.2)n.lineTo(...g(S));n.stroke();let x=RS[o.kind];for(let S=Math.round((10+13*f)*(.35+.65*o.crown)*ge(1,1.5,p)*Wr(i/6,.5,2.2));S>0;S--){let v=y?ge(.4,1.04,s()**.7):ge(.12,1.04,s()**.8),[M,_]=g(v),w=.3+.2*f*(1-.6*v),A=s()**1.3*w*1.15,P=M+i*(.8*w*(2*s()-1)+.4*h*s()),E=_+i*(A-(y?.35*w:.1)),T=Wr(.62-.58*A/w-.22*h+.5*(s()-.5))*ge(.45,1,p),C=i*ge(.28,.72,s()),R=y?ge(-2.2,2.2,s()):ge(.2,1.25,s())*m;n.strokeStyle=Il(T>.55?x[0]:T>.3?x[1]:T>.14?x[2]:x[3],ge(.85,1.15,s())),n.lineWidth=Math.max(.55,i*ge(.07,.14,s())),n.beginPath(),n.moveTo(P,E),n.quadraticCurveTo(P+.6*Math.sin(R)*C,E+.1*C,P+Math.sin(R)*C,E+.8*Math.cos(R)*C),n.stroke()}}function*lg({c:n,x:t,y:e,scale:i},r,{rnd:o},s,{fine:a=1,alone:c=!1}={}){let{axis:u,radius:f}=cg(r),{height:h,girth:l,color:d,moss:p,bark:m,hollow:b}=r,y=(v,M)=>t+i*(u(v)+f(v)*M),g=v=>e-i*v,x=()=>{n.beginPath();for(let v of[-1,1])for(let M=0;M<=140;M++){let _=h*(v<0?M:140-M)/140;n.lineTo(y(_,v),g(_))}n.closePath()};n.save(),x(),c||n.clip();let S=rg(og,PS,d);n.fillStyle=Il(S,.66),n.fillRect(t-40*i,g(h),80*i,h*i+4);for(let v=Math.round(30*l*i*a);v>0;v--){let M=2*o()-1,_=h*o()**1.5,w=ge(1.5,9,o()),A=Wr(.95-.78*(M+.35)**2-(M>.3?.18:0)),P=.7*Wr(1.6*Kf(_*.06,2*M+s)-.72),E=o()<.12+.25*m,T=!E&&o()<.8*p*Math.exp(-_/9);n.globalAlpha=E?.75:.8,n.strokeStyle=Il(E?ES:T?CS:rg(S,og,P),ge(.32,1.12,A)*ge(.85,1.15,o())),n.lineWidth=i*l*ge(.012,.034,o())/a+.2,n.beginPath();for(let C=0;C<=5;C++){let R=_+w*C/5;n.lineTo(y(R,M+.03*Math.sin(1.3*R+v)),g(R))}n.stroke(),v%80===0&&(yield)}if(n.globalAlpha=1,b){let v=i*ge(1.5,7,b),M=i*l*ge(.1,.21,b),_=t+.1*i*l;n.fillStyle="#0b0a09",n.beginPath(),n.moveTo(_-M,e+4),n.bezierCurveTo(_-.9*M,e-.5*v,_-.35*M,e-.8*v,_+.1*M,e-v),n.bezierCurveTo(_+.35*M,e-.6*v,_+.8*M,e-.4*v,_+M,e+4),n.fill()}c&&(n.globalCompositeOperation="destination-in",x(),n.fill()),n.restore()}function*$f(n,t,{seed:e=5,spread:i=8.4}={}){let r=xa(e*7919),o=kS(t,i,r,e),s=o.findIndex(a=>a.near>-.05);for(let a of o.slice(0,s))sg(n,a,t,r),yield;yield*lg(n,t,r,e);for(let a of o.slice(s))sg(n,a,t,r),yield}var hg=(n,t,e)=>lg(n,{...t,height:1.45*e,moss:.3*t.moss},xa(5*7919),5,{fine:3,alone:!0});function*ug({c:n,x:t,y:e,scale:i}){let{rnd:r}=xa(4),o=6,s=4.2,a=l=>t+i*l,c=l=>e-i*l,u=(l,d)=>{n.fillStyle=d,n.beginPath();for(let[p,m]of l)n.lineTo(a(p),c(m));n.fill()},f=(l,d,p,m,b)=>{let y=()=>.75*(r()-.5),g=ge(.16,.36,r()),x=[l+y(),m+y()],S=[d+y(),m+y()],v=[l+y(),p],M=[d+y(),p];u([x,S,M,v],b?"#4a5550":"#69756d"),u([x,S,[S[0],S[1]-g],[x[0],x[1]-g]],b?"#6b7a56":"#8d9b70"),u([[ge(x[0],S[0],.72),x[1]-g],[S[0],S[1]-g],M,[ge(v[0],M[0],.72),p]],"#0d15124d")};for(let l of[-1,1])for(let d=o*1.02;d>0;){let p=Math.min(d,ge(1.3,2.9,r())),m=s*(.82+.34*(1.25-d/o)+.3*r());for(let b=.43*s;b<m;){let y=b+ge(1.1,2.4,r()),g=Math.min(m,y);f(l<0?-g:b,l<0?-b:g,Math.max(0,d-p-.5),d,l>0),b=y}d-=p,yield}let h=.98*o;u([[-.46*s,h],[.46*s,h],[.56*s,0],[-.56*s,0]],"#c9d6d6"),n.lineCap="round",n.lineWidth=Math.max(.35,.11*i);for(let l=0;l<170;l++){let d=.46*s*(2*r()-1),p=r(),m=o*(.98-p);n.strokeStyle=r()<.7?"#ffffff":"#93a9ab",n.beginPath(),n.moveTo(a(d*(1+.2*p)),c(m)),n.lineTo(a(d*(1.03+.2*p)),c(Math.max(0,m-ge(.5,1.8,r())))),n.stroke()}n.fillStyle="#ffffff8c";for(let l=0;l<40;l++)n.beginPath(),n.arc(a(.72*s*(r()+r()-1)),c(1.1*r()**2),i*ge(.12,.38,r()),0,7),n.fill()}function*Qf({c:n,x:t,y:e,scale:i},r,o){let{rnd:s}=xa(12);n.lineCap="round",n.lineWidth=Math.max(.6,.1*i);for(let a=Math.round(.9*r*o);a>0;a--){let c=t+r*s(),u=5+5*s(),f=ge(.5,1.5,s())*i*(.5+.7*Kf(c*.03,8));for(let h=0;h<u;h++){let l=ge(-1.25,1.25,h/u+.1*s()),d=f*ge(.7,1.1,s()),p=s();n.strokeStyle=p<.3?"#26352a":p<.7?"#3f5a38":"#6c8550",n.beginPath(),n.moveTo(c,e+1),n.quadraticCurveTo(c+.5*Math.sin(l)*d,e-.9*d,c+1.1*Math.sin(l)*d,e-.75*Math.cos(l)*d),n.stroke()}a%10===0&&(yield)}}function*fg({width:n,height:t,density:e,subject:i}){let r=new OffscreenCanvas(Math.round(n*e),Math.round(t*e)),o=r.getContext("2d",{willReadFrequently:!0});if(!o)throw Error("No canvas");o.scale(e,e);for(let s of IS(o,n,t,i))yield o.getImageData(0,0,1,1);return o.getImageData(0,0,1,1),r}function*IS(n,t,e,i){if(i.of==="foot"){let{look:o,ferns:s}=i,a=.93*e,c=Math.min(.47*t/ag(o),.1*e);yield*hg({c:n,x:.5*t,y:a,scale:c},o,a/c),td(n,t,a,[[0,"#c3cbc6e0"],[.7,"#a9b5af30"],[1,"#a9b5af00"]]),n.globalCompositeOperation="source-over",n.fillStyle="#26352a",n.fillRect(0,a-2,t,e);for(let u of[.02,.35,.68,1])yield*Qf({c:n,x:-9*u,y:a+u*(e-a),scale:(.35+.3*u)*c},t+18,.16*s);return}let r={c:n,x:0,y:e,scale:i.scale};i.of==="falls"?yield*ug({...r,x:t/2}):i.of==="ferns"?yield*Qf(r,t,i.amount):i.of==="tree"?(yield*$f({...r,x:i.at},i.look,{spread:Math.min(8.4,Math.max(4,i.room/1.9))}),td(n,t,.42*e,[[0,"#e4e9e6c0"],[1,"#d3dad600"]])):(yield*$f({...r,x:i.at},i.look,{seed:i.seed}),n.globalAlpha=i.fog,td(n,t,e,[[0,"#cdd5d1"]]))}function td(n,t,e,i){let r=n.createLinearGradient(0,0,0,e);for(let o of i)r.addColorStop(...o);n.globalCompositeOperation="source-atop",n.fillStyle=r,n.fillRect(0,0,t,e)}var dg;self.onmessage=({data:n})=>{if("leave"in n)return self.close();if("scans"in n)return b1(n.scans);if("deer"in n){let h=ip(n.deer);self.postMessage({key:n.key,skin:h},{transfer:[h.vertices,h.indices.buffer,...h.hairs?[h.hairs]:[]]});return}if("drawing"in n){let h=fg(n.drawing),l=h.next();for(;!l.done;)l=h.next();let d=l.value.transferToImageBitmap();self.postMessage(d,{transfer:[d]});return}let{vertices:t,solidCount:e,withoutHemp:i,hemp:r,architecture:o,buildings:s,terrain:a,field:c}=ng(n.settings,n.miniature,dg,n.compact);dg=n.compact?void 0:new Float32Array(t.buffer);let u=n.compact?t:t.slice(),f=n.settings.palms>=1?{cells:a.buildings?.space}:void 0;self.postMessage({id:n.id,vertices:u,solidCount:e,withoutHemp:i,hemp:r,architecture:o,heights:a.heights,face:a.face,footing:a.footing,solid:a.solid,buildings:s,built:f,plants:a.plants,branches:a.branches,vines:a.vines,field:c},{transfer:[u.buffer,o.bounds.buffer,a.heights.buffer,c.values.buffer,...a.vines?[a.vines.data]:[],...[a.face,a.footing,a.solid,f?.cells].flatMap(h=>h?[h.buffer]:[])]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
