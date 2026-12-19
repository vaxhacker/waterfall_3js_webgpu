"use strict";(()=>{var oa=Object.create;var ws=Object.defineProperty;var la=Object.getOwnPropertyDescriptor;var ca=Object.getOwnPropertyNames;var ha=Object.getPrototypeOf,ua=Object.prototype.hasOwnProperty;var da=(o,e)=>()=>{try{return e||o((e={exports:{}}).exports,e),e.exports}catch(t){throw e=0,t}};var fa=(o,e,t,i)=>{if(e&&typeof e=="object"||typeof e=="function")for(let n of ca(e))!ua.call(o,n)&&n!==t&&ws(o,n,{get:()=>e[n],enumerable:!(i=la(e,n))||i.enumerable});return o};var pa=(o,e,t)=>(t=o!=null?oa(ha(o)):{},fa(e||!o||!o.__esModule?ws(t,"default",{value:o,enumerable:!0}):t,o));var ir=da(()=>{"use strict"});var Us=1;var Os=3;var Mn=0,An=1,Tn=2,En=3,Cn=4,Rn=5,Pn=6,kn=7,zs=0,Hs=1,Gs=2;var Xn=1,qn=2,Yn=3,Zn=4,Jn=5,Kn=6,$n=7;var jn=300;var Vs=302;var Ln=1e3,ti=1001,In=1002;var Ws=1006;var Xs=1008;var qs=1009;var Ys=1015;var Zs=1023;var ni=2300,Pi=2301,Ei=2302,Dn=2303,Fn=2400,Nn=2401,Bn=2402;var Qn="",ke="srgb",Un="srgb-linear",On="linear",Ci="srgb";var Js=35044;var ii=2e3,zn=2001;function ma(o){for(let e=o.length-1;e>=0;--e)if(o[e]>=65535)return!0;return!1}function ga(o){return ArrayBuffer.isView(o)&&!(o instanceof DataView)}function Hn(o){return document.createElementNS("http://www.w3.org/1999/xhtml",o)}var Ms={},ki=null;function Ks(o){let e=o[0];if(typeof e=="string"&&e.startsWith("TSL:")){let t=o[1];t&&t.isStackTrace?o[0]+=" "+t.getLocation():o[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return o}function de(...o){o=Ks(o);let e="THREE."+o.shift();if(ki)ki("warn",e,...o);else{let t=o[0];t&&t.isStackTrace?console.warn(t.getError(e)):console.warn(e,...o)}}function se(...o){o=Ks(o);let e="THREE."+o.shift();if(ki)ki("error",e,...o);else{let t=o[0];t&&t.isStackTrace?console.error(t.getError(e)):console.error(e,...o)}}function Ri(...o){let e=o.join(" ");e in Ms||(Ms[e]=!0,de(...o))}var ya={[Mn]:Mn,[Tn]:Pn,[Cn]:Cn,[En]:Rn,[An]:An,[Pn]:Tn,[kn]:kn,[Rn]:En},wt=class{addEventListener(e,t){this._listeners===void 0&&(this._listeners={});let i=this._listeners;i[e]===void 0&&(i[e]=[]),i[e].indexOf(t)===-1&&i[e].push(t)}hasEventListener(e,t){let i=this._listeners;return i===void 0?!1:i[e]!==void 0&&i[e].indexOf(t)!==-1}removeEventListener(e,t){let i=this._listeners;if(i===void 0)return;let n=i[e];if(n!==void 0){let s=n.indexOf(t);s!==-1&&n.splice(s,1)}}dispatchEvent(e){let t=this._listeners;if(t===void 0)return;let i=t[e.type];if(i!==void 0){e.target=this;let n=i.slice(0);for(let s=0,r=n.length;s<r;s++)n[s].call(this,e);e.target=null}}},ge=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var th=Math.PI/180,va=180/Math.PI;function Ki(){let o=Math.random()*4294967295|0,e=Math.random()*4294967295|0,t=Math.random()*4294967295|0,i=Math.random()*4294967295|0;return(ge[o&255]+ge[o>>8&255]+ge[o>>16&255]+ge[o>>24&255]+"-"+ge[e&255]+ge[e>>8&255]+"-"+ge[e>>16&15|64]+ge[e>>24&255]+"-"+ge[t&63|128]+ge[t>>8&255]+"-"+ge[t>>16&255]+ge[t>>24&255]+ge[i&255]+ge[i>>8&255]+ge[i>>16&255]+ge[i>>24&255]).toLowerCase()}function ee(o,e,t){return Math.max(e,Math.min(t,o))}function ba(o,e){return(o%e+e)%e}function pn(o,e,t){return(1-t)*o+t*e}function es(o){switch(o.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function xa(o,e){if(e.constructor===Float32Array)return o;let t=es(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(o/t,-1)}function Sa(o,e){if(e.constructor===Float32Array)return o;let t=es(e);if(t===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(o*t)}var fe=class{static{this.prototype.isVector2=!0}constructor(e=0,t=0){this.x=e,this.y=t}get width(){return this.x}set width(e){this.x=e}get height(){return this.y}set height(e){this.y=e}set(e,t){return this.x=e,this.y=t,this}setScalar(e){return this.x=e,this.y=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;default:throw new Error("THREE.Vector2: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y)}copy(e){return this.x=e.x,this.y=e.y,this}add(e){return this.x+=e.x,this.y+=e.y,this}addScalar(e){return this.x+=e,this.y+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this}subScalar(e){return this.x-=e,this.y-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this}multiply(e){return this.x*=e.x,this.y*=e.y,this}multiplyScalar(e){return this.x*=e,this.y*=e,this}divide(e){return this.x/=e.x,this.y/=e.y,this}divideScalar(e){return this.multiplyScalar(1/e)}applyMatrix3(e){let t=this.x,i=this.y,n=e.elements;return this.x=n[0]*t+n[3]*i+n[6],this.y=n[1]*t+n[4]*i+n[7],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this}clamp(e,t){return this.x=ee(this.x,e.x,t.x),this.y=ee(this.y,e.y,t.y),this}clampScalar(e,t){return this.x=ee(this.x,e,t),this.y=ee(this.y,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ee(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(e){return this.x*e.x+this.y*e.y}cross(e){return this.x*e.y-this.y*e.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ee(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y;return t*t+i*i}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this}equals(e){return e.x===this.x&&e.y===this.y}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this}rotateAround(e,t){let i=Math.cos(t),n=Math.sin(t),s=this.x-e.x,r=this.y-e.y;return this.x=s*i-r*n+e.x,this.y=s*n+r*i+e.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},Ge=class{constructor(e=0,t=0,i=0,n=1){this.isQuaternion=!0,this._x=e,this._y=t,this._z=i,this._w=n}static slerpFlat(e,t,i,n,s,r,l){let c=i[n+0],a=i[n+1],h=i[n+2],p=i[n+3],u=s[r+0],d=s[r+1],f=s[r+2],m=s[r+3];if(p!==m||c!==u||a!==d||h!==f){let b=c*u+a*d+h*f+p*m;b<0&&(u=-u,d=-d,f=-f,m=-m,b=-b);let _=1-l;if(b<.9995){let g=Math.acos(b),y=Math.sin(g);_=Math.sin(_*g)/y,l=Math.sin(l*g)/y,c=c*_+u*l,a=a*_+d*l,h=h*_+f*l,p=p*_+m*l}else{c=c*_+u*l,a=a*_+d*l,h=h*_+f*l,p=p*_+m*l;let g=1/Math.sqrt(c*c+a*a+h*h+p*p);c*=g,a*=g,h*=g,p*=g}}e[t]=c,e[t+1]=a,e[t+2]=h,e[t+3]=p}static multiplyQuaternionsFlat(e,t,i,n,s,r){let l=i[n],c=i[n+1],a=i[n+2],h=i[n+3],p=s[r],u=s[r+1],d=s[r+2],f=s[r+3];return e[t]=l*f+h*p+c*d-a*u,e[t+1]=c*f+h*u+a*p-l*d,e[t+2]=a*f+h*d+l*u-c*p,e[t+3]=h*f-l*p-c*u-a*d,e}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get w(){return this._w}set w(e){this._w=e,this._onChangeCallback()}set(e,t,i,n){return this._x=e,this._y=t,this._z=i,this._w=n,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(e){return this._x=e.x,this._y=e.y,this._z=e.z,this._w=e.w,this._onChangeCallback(),this}setFromEuler(e,t=!0){let i=e._x,n=e._y,s=e._z,r=e._order,l=Math.cos,c=Math.sin,a=l(i/2),h=l(n/2),p=l(s/2),u=c(i/2),d=c(n/2),f=c(s/2);switch(r){case"XYZ":this._x=u*h*p+a*d*f,this._y=a*d*p-u*h*f,this._z=a*h*f+u*d*p,this._w=a*h*p-u*d*f;break;case"YXZ":this._x=u*h*p+a*d*f,this._y=a*d*p-u*h*f,this._z=a*h*f-u*d*p,this._w=a*h*p+u*d*f;break;case"ZXY":this._x=u*h*p-a*d*f,this._y=a*d*p+u*h*f,this._z=a*h*f+u*d*p,this._w=a*h*p-u*d*f;break;case"ZYX":this._x=u*h*p-a*d*f,this._y=a*d*p+u*h*f,this._z=a*h*f-u*d*p,this._w=a*h*p+u*d*f;break;case"YZX":this._x=u*h*p+a*d*f,this._y=a*d*p+u*h*f,this._z=a*h*f-u*d*p,this._w=a*h*p-u*d*f;break;case"XZY":this._x=u*h*p-a*d*f,this._y=a*d*p-u*h*f,this._z=a*h*f+u*d*p,this._w=a*h*p+u*d*f;break;default:de("Quaternion: .setFromEuler() encountered an unknown order: "+r)}return t===!0&&this._onChangeCallback(),this}setFromAxisAngle(e,t){let i=t/2,n=Math.sin(i);return this._x=e.x*n,this._y=e.y*n,this._z=e.z*n,this._w=Math.cos(i),this._onChangeCallback(),this}setFromRotationMatrix(e){let t=e.elements,i=t[0],n=t[4],s=t[8],r=t[1],l=t[5],c=t[9],a=t[2],h=t[6],p=t[10],u=i+l+p;if(u>0){let d=.5/Math.sqrt(u+1);this._w=.25/d,this._x=(h-c)*d,this._y=(s-a)*d,this._z=(r-n)*d}else if(i>l&&i>p){let d=2*Math.sqrt(1+i-l-p);this._w=(h-c)/d,this._x=.25*d,this._y=(n+r)/d,this._z=(s+a)/d}else if(l>p){let d=2*Math.sqrt(1+l-i-p);this._w=(s-a)/d,this._x=(n+r)/d,this._y=.25*d,this._z=(c+h)/d}else{let d=2*Math.sqrt(1+p-i-l);this._w=(r-n)/d,this._x=(s+a)/d,this._y=(c+h)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(e,t){let i=e.dot(t)+1;return i<1e-8?(i=0,Math.abs(e.x)>Math.abs(e.z)?(this._x=-e.y,this._y=e.x,this._z=0,this._w=i):(this._x=0,this._y=-e.z,this._z=e.y,this._w=i)):(this._x=e.y*t.z-e.z*t.y,this._y=e.z*t.x-e.x*t.z,this._z=e.x*t.y-e.y*t.x,this._w=i),this.normalize()}angleTo(e){return 2*Math.acos(Math.abs(ee(this.dot(e),-1,1)))}rotateTowards(e,t){let i=this.angleTo(e);if(i===0)return this;let n=Math.min(1,t/i);return this.slerp(e,n),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(e){return this._x*e._x+this._y*e._y+this._z*e._z+this._w*e._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let e=this.length();return e===0?(this._x=0,this._y=0,this._z=0,this._w=1):(e=1/e,this._x=this._x*e,this._y=this._y*e,this._z=this._z*e,this._w=this._w*e),this._onChangeCallback(),this}multiply(e){return this.multiplyQuaternions(this,e)}premultiply(e){return this.multiplyQuaternions(e,this)}multiplyQuaternions(e,t){let i=e._x,n=e._y,s=e._z,r=e._w,l=t._x,c=t._y,a=t._z,h=t._w;return this._x=i*h+r*l+n*a-s*c,this._y=n*h+r*c+s*l-i*a,this._z=s*h+r*a+i*c-n*l,this._w=r*h-i*l-n*c-s*a,this._onChangeCallback(),this}slerp(e,t){let i=e._x,n=e._y,s=e._z,r=e._w,l=this.dot(e);l<0&&(i=-i,n=-n,s=-s,r=-r,l=-l);let c=1-t;if(l<.9995){let a=Math.acos(l),h=Math.sin(a);c=Math.sin(c*a)/h,t=Math.sin(t*a)/h,this._x=this._x*c+i*t,this._y=this._y*c+n*t,this._z=this._z*c+s*t,this._w=this._w*c+r*t,this._onChangeCallback()}else this._x=this._x*c+i*t,this._y=this._y*c+n*t,this._z=this._z*c+s*t,this._w=this._w*c+r*t,this.normalize();return this}slerpQuaternions(e,t,i){return this.copy(e).slerp(t,i)}random(){let e=2*Math.PI*Math.random(),t=2*Math.PI*Math.random(),i=Math.random(),n=Math.sqrt(1-i),s=Math.sqrt(i);return this.set(n*Math.sin(e),n*Math.cos(e),s*Math.sin(t),s*Math.cos(t))}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._w===this._w}fromArray(e,t=0){return this._x=e[t],this._y=e[t+1],this._z=e[t+2],this._w=e[t+3],this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._w,e}fromBufferAttribute(e,t){return this._x=e.getX(t),this._y=e.getY(t),this._z=e.getZ(t),this._w=e.getW(t),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},k=class{static{this.prototype.isVector3=!0}constructor(e=0,t=0,i=0){this.x=e,this.y=t,this.z=i}set(e,t,i){return i===void 0&&(i=this.z),this.x=e,this.y=t,this.z=i,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;default:throw new Error("THREE.Vector3: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this}multiplyVectors(e,t){return this.x=e.x*t.x,this.y=e.y*t.y,this.z=e.z*t.z,this}applyEuler(e){return this.applyQuaternion(As.setFromEuler(e))}applyAxisAngle(e,t){return this.applyQuaternion(As.setFromAxisAngle(e,t))}applyMatrix3(e){let t=this.x,i=this.y,n=this.z,s=e.elements;return this.x=s[0]*t+s[3]*i+s[6]*n,this.y=s[1]*t+s[4]*i+s[7]*n,this.z=s[2]*t+s[5]*i+s[8]*n,this}applyNormalMatrix(e){return this.applyMatrix3(e).normalize()}applyMatrix4(e){let t=this.x,i=this.y,n=this.z,s=e.elements,r=1/(s[3]*t+s[7]*i+s[11]*n+s[15]);return this.x=(s[0]*t+s[4]*i+s[8]*n+s[12])*r,this.y=(s[1]*t+s[5]*i+s[9]*n+s[13])*r,this.z=(s[2]*t+s[6]*i+s[10]*n+s[14])*r,this}applyQuaternion(e){let t=this.x,i=this.y,n=this.z,s=e.x,r=e.y,l=e.z,c=e.w,a=2*(r*n-l*i),h=2*(l*t-s*n),p=2*(s*i-r*t);return this.x=t+c*a+r*p-l*h,this.y=i+c*h+l*a-s*p,this.z=n+c*p+s*h-r*a,this}project(e){return this.applyMatrix4(e.matrixWorldInverse).applyMatrix4(e.projectionMatrix)}unproject(e){return this.applyMatrix4(e.projectionMatrixInverse).applyMatrix4(e.matrixWorld)}transformDirection(e){let t=this.x,i=this.y,n=this.z,s=e.elements;return this.x=s[0]*t+s[4]*i+s[8]*n,this.y=s[1]*t+s[5]*i+s[9]*n,this.z=s[2]*t+s[6]*i+s[10]*n,this.normalize()}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this}divideScalar(e){return this.multiplyScalar(1/e)}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this}clamp(e,t){return this.x=ee(this.x,e.x,t.x),this.y=ee(this.y,e.y,t.y),this.z=ee(this.z,e.z,t.z),this}clampScalar(e,t){return this.x=ee(this.x,e,t),this.y=ee(this.y,e,t),this.z=ee(this.z,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ee(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this}cross(e){return this.crossVectors(this,e)}crossVectors(e,t){let i=e.x,n=e.y,s=e.z,r=t.x,l=t.y,c=t.z;return this.x=n*c-s*l,this.y=s*r-i*c,this.z=i*l-n*r,this}projectOnVector(e){let t=e.lengthSq();if(t===0)return this.set(0,0,0);let i=e.dot(this)/t;return this.copy(e).multiplyScalar(i)}projectOnPlane(e){return mn.copy(this).projectOnVector(e),this.sub(mn)}reflect(e){return this.sub(mn.copy(e).multiplyScalar(2*this.dot(e)))}angleTo(e){let t=Math.sqrt(this.lengthSq()*e.lengthSq());if(t===0)return Math.PI/2;let i=this.dot(e)/t;return Math.acos(ee(i,-1,1))}distanceTo(e){return Math.sqrt(this.distanceToSquared(e))}distanceToSquared(e){let t=this.x-e.x,i=this.y-e.y,n=this.z-e.z;return t*t+i*i+n*n}manhattanDistanceTo(e){return Math.abs(this.x-e.x)+Math.abs(this.y-e.y)+Math.abs(this.z-e.z)}setFromSpherical(e){return this.setFromSphericalCoords(e.radius,e.phi,e.theta)}setFromSphericalCoords(e,t,i){let n=Math.sin(t)*e;return this.x=n*Math.sin(i),this.y=Math.cos(t)*e,this.z=n*Math.cos(i),this}setFromCylindrical(e){return this.setFromCylindricalCoords(e.radius,e.theta,e.y)}setFromCylindricalCoords(e,t,i){return this.x=e*Math.sin(t),this.y=i,this.z=e*Math.cos(t),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this}setFromMatrixScale(e){let t=this.setFromMatrixColumn(e,0).length(),i=this.setFromMatrixColumn(e,1).length(),n=this.setFromMatrixColumn(e,2).length();return this.x=t,this.y=i,this.z=n,this}setFromMatrixColumn(e,t){return this.fromArray(e.elements,t*4)}setFromMatrix3Column(e,t){return this.fromArray(e.elements,t*3)}setFromEuler(e){return this.x=e._x,this.y=e._y,this.z=e._z,this}setFromColor(e){return this.x=e.r,this.y=e.g,this.z=e.b,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let e=Math.random()*Math.PI*2,t=Math.random()*2-1,i=Math.sqrt(1-t*t);return this.x=i*Math.cos(e),this.y=t,this.z=i*Math.sin(e),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},mn=new k,As=new Ge,Z=class{static{this.prototype.isMatrix3=!0}constructor(e,t,i,n,s,r,l,c,a){this.elements=[1,0,0,0,1,0,0,0,1],e!==void 0&&this.set(e,t,i,n,s,r,l,c,a)}set(e,t,i,n,s,r,l,c,a){let h=this.elements;return h[0]=e,h[1]=n,h[2]=l,h[3]=t,h[4]=s,h[5]=c,h[6]=i,h[7]=r,h[8]=a,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],this}extractBasis(e,t,i){return e.setFromMatrix3Column(this,0),t.setFromMatrix3Column(this,1),i.setFromMatrix3Column(this,2),this}setFromMatrix4(e){let t=e.elements;return this.set(t[0],t[4],t[8],t[1],t[5],t[9],t[2],t[6],t[10]),this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,n=t.elements,s=this.elements,r=i[0],l=i[3],c=i[6],a=i[1],h=i[4],p=i[7],u=i[2],d=i[5],f=i[8],m=n[0],b=n[3],_=n[6],g=n[1],y=n[4],v=n[7],x=n[2],T=n[5],P=n[8];return s[0]=r*m+l*g+c*x,s[3]=r*b+l*y+c*T,s[6]=r*_+l*v+c*P,s[1]=a*m+h*g+p*x,s[4]=a*b+h*y+p*T,s[7]=a*_+h*v+p*P,s[2]=u*m+d*g+f*x,s[5]=u*b+d*y+f*T,s[8]=u*_+d*v+f*P,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[3]*=e,t[6]*=e,t[1]*=e,t[4]*=e,t[7]*=e,t[2]*=e,t[5]*=e,t[8]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[1],n=e[2],s=e[3],r=e[4],l=e[5],c=e[6],a=e[7],h=e[8];return t*r*h-t*l*a-i*s*h+i*l*c+n*s*a-n*r*c}invert(){let e=this.elements,t=e[0],i=e[1],n=e[2],s=e[3],r=e[4],l=e[5],c=e[6],a=e[7],h=e[8],p=h*r-l*a,u=l*c-h*s,d=a*s-r*c,f=t*p+i*u+n*d;if(f===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/f;return e[0]=p*m,e[1]=(n*a-h*i)*m,e[2]=(l*i-n*r)*m,e[3]=u*m,e[4]=(h*t-n*c)*m,e[5]=(n*s-l*t)*m,e[6]=d*m,e[7]=(i*c-a*t)*m,e[8]=(r*t-i*s)*m,this}transpose(){let e,t=this.elements;return e=t[1],t[1]=t[3],t[3]=e,e=t[2],t[2]=t[6],t[6]=e,e=t[5],t[5]=t[7],t[7]=e,this}getNormalMatrix(e){return this.setFromMatrix4(e).invert().transpose()}transposeIntoArray(e){let t=this.elements;return e[0]=t[0],e[1]=t[3],e[2]=t[6],e[3]=t[1],e[4]=t[4],e[5]=t[7],e[6]=t[2],e[7]=t[5],e[8]=t[8],this}setUvTransform(e,t,i,n,s,r,l){let c=Math.cos(s),a=Math.sin(s);return this.set(i*c,i*a,-i*(c*r+a*l)+r+e,-n*a,n*c,-n*(-a*r+c*l)+l+t,0,0,1),this}scale(e,t){return Ri("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(gn.makeScale(e,t)),this}rotate(e){return Ri("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(gn.makeRotation(-e)),this}translate(e,t){return Ri("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(gn.makeTranslation(e,t)),this}makeTranslation(e,t){return e.isVector2?this.set(1,0,e.x,0,1,e.y,0,0,1):this.set(1,0,e,0,1,t,0,0,1),this}makeRotation(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,i,t,0,0,0,1),this}makeScale(e,t){return this.set(e,0,0,0,t,0,0,0,1),this}equals(e){let t=this.elements,i=e.elements;for(let n=0;n<9;n++)if(t[n]!==i[n])return!1;return!0}fromArray(e,t=0){for(let i=0;i<9;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e}clone(){return new this.constructor().fromArray(this.elements)}},gn=new Z,Ts=new Z().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Es=new Z().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function _a(){let o={enabled:!0,workingColorSpace:Un,spaces:{},convert:function(n,s,r){return this.enabled===!1||s===r||!s||!r||(this.spaces[s].transfer===Ci&&(n.r=ze(n.r),n.g=ze(n.g),n.b=ze(n.b)),this.spaces[s].primaries!==this.spaces[r].primaries&&(n.applyMatrix3(this.spaces[s].toXYZ),n.applyMatrix3(this.spaces[r].fromXYZ)),this.spaces[r].transfer===Ci&&(n.r=Ot(n.r),n.g=Ot(n.g),n.b=Ot(n.b))),n},workingToColorSpace:function(n,s){return this.convert(n,this.workingColorSpace,s)},colorSpaceToWorking:function(n,s){return this.convert(n,s,this.workingColorSpace)},getPrimaries:function(n){return this.spaces[n].primaries},getTransfer:function(n){return n===Qn?On:this.spaces[n].transfer},getToneMappingMode:function(n){return this.spaces[n].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(n,s=this.workingColorSpace){return n.fromArray(this.spaces[s].luminanceCoefficients)},define:function(n){Object.assign(this.spaces,n)},_getMatrix:function(n,s,r){return n.copy(this.spaces[r].fromXYZ).multiply(this.spaces[s].toXYZ)},_getDrawingBufferColorSpace:function(n){return this.spaces[n].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(n=this.workingColorSpace){return this.spaces[n].workingColorSpaceConfig.unpackColorSpace}},e=[.64,.33,.3,.6,.15,.06],t=[.2126,.7152,.0722],i=[.3127,.329];return o.define({[Un]:{primaries:e,whitePoint:i,transfer:On,toXYZ:Ts,fromXYZ:Es,luminanceCoefficients:t,workingColorSpaceConfig:{unpackColorSpace:ke},outputColorSpaceConfig:{drawingBufferColorSpace:ke}},[ke]:{primaries:e,whitePoint:i,transfer:Ci,toXYZ:Ts,fromXYZ:Es,luminanceCoefficients:t,outputColorSpaceConfig:{drawingBufferColorSpace:ke}}}),o}var Pe=_a();function ze(o){return o<.04045?o*.0773993808:Math.pow(o*.9478672986+.0521327014,2.4)}function Ot(o){return o<.0031308?o*12.92:1.055*Math.pow(o,.41666)-.055}var Pt,Li=class{static getDataURL(e,t="image/png"){if(/^data:/i.test(e.src)||typeof HTMLCanvasElement>"u")return e.src;let i;if(e instanceof HTMLCanvasElement)i=e;else{Pt===void 0&&(Pt=Hn("canvas")),Pt.width=e.width,Pt.height=e.height;let n=Pt.getContext("2d");e instanceof ImageData?n.putImageData(e,0,0):n.drawImage(e,0,0,e.width,e.height),i=Pt}return i.toDataURL(t)}static sRGBToLinear(e){if(typeof HTMLImageElement<"u"&&e instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&e instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&e instanceof ImageBitmap){let t=Hn("canvas");t.width=e.width,t.height=e.height;let i=t.getContext("2d");i.drawImage(e,0,0,e.width,e.height);let n=i.getImageData(0,0,e.width,e.height),s=n.data;for(let r=0;r<s.length;r++)s[r]=ze(s[r]/255)*255;return i.putImageData(n,0,0),t}else if(e.data){let t=e.data.slice(0);for(let i=0;i<t.length;i++)t instanceof Uint8Array||t instanceof Uint8ClampedArray?t[i]=Math.floor(ze(t[i]/255)*255):t[i]=ze(t[i]);return{data:t,width:e.width,height:e.height}}else return de("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),e}},wa=0,Ii=class{constructor(e=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:wa++}),this.uuid=Ki(),this.data=e,this.dataReady=!0,this.version=0}getSize(e){let t=this.data;return typeof HTMLVideoElement<"u"&&t instanceof HTMLVideoElement?e.set(t.videoWidth,t.videoHeight,0):typeof VideoFrame<"u"&&t instanceof VideoFrame?e.set(t.displayWidth,t.displayHeight,0):t!==null?e.set(t.width||0,t.height||0,t.depth||0):e.set(0,0,0),e}set needsUpdate(e){e===!0&&this.version++}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.images[this.uuid]!==void 0)return e.images[this.uuid];let i={uuid:this.uuid,url:""},n=this.data;if(n!==null){let s;if(Array.isArray(n)){s=[];for(let r=0,l=n.length;r<l;r++)n[r].isDataTexture?s.push(yn(n[r].image)):s.push(yn(n[r]))}else s=yn(n);i.url=s}return t||(e.images[this.uuid]=i),i}};function yn(o){return typeof HTMLImageElement<"u"&&o instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&o instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&o instanceof ImageBitmap?Li.getDataURL(o):o.data?{data:Array.from(o.data),width:o.width,height:o.height,type:o.data.constructor.name}:(de("Texture: Unable to serialize Texture."),{})}var Ma=0,vn=new k,zt=class o extends wt{constructor(e=o.DEFAULT_IMAGE,t=o.DEFAULT_MAPPING,i=ti,n=ti,s=Ws,r=Xs,l=Zs,c=qs,a=o.DEFAULT_ANISOTROPY,h=Qn){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ma++}),this.uuid=Ki(),this.name="",this.source=new Ii(e),this.mipmaps=[],this.mapping=t,this.channel=0,this.wrapS=i,this.wrapT=n,this.magFilter=s,this.minFilter=r,this.anisotropy=a,this.format=l,this.internalFormat=null,this.type=c,this.offset=new fe(0,0),this.repeat=new fe(1,1),this.center=new fe(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new Z,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=h,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(e&&e.depth&&e.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(vn).x}get height(){return this.source.getSize(vn).y}get depth(){return this.source.getSize(vn).z}get image(){return this.source.data}set image(e){this.source.data=e}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(e){return this.name=e.name,this.source=e.source,this.mipmaps=e.mipmaps.slice(0),this.mapping=e.mapping,this.channel=e.channel,this.wrapS=e.wrapS,this.wrapT=e.wrapT,this.magFilter=e.magFilter,this.minFilter=e.minFilter,this.anisotropy=e.anisotropy,this.format=e.format,this.internalFormat=e.internalFormat,this.type=e.type,this.normalized=e.normalized,this.offset.copy(e.offset),this.repeat.copy(e.repeat),this.center.copy(e.center),this.rotation=e.rotation,this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrix.copy(e.matrix),this.generateMipmaps=e.generateMipmaps,this.mipmapsAutoUpdate=e.mipmapsAutoUpdate,this.premultiplyAlpha=e.premultiplyAlpha,this.flipY=e.flipY,this.unpackAlignment=e.unpackAlignment,this.colorSpace=e.colorSpace,this.renderTarget=e.renderTarget,this.isRenderTargetTexture=e.isRenderTargetTexture,this.isPMREMTexture=e.isPMREMTexture,this.isArrayTexture=e.isArrayTexture,this.userData=JSON.parse(JSON.stringify(e.userData)),this.needsUpdate=!0,this}setValues(e){for(let t in e){let i=e[t];if(i===void 0){de(`Texture.setValues(): parameter '${t}' has value of undefined.`);continue}let n=this[t];if(n===void 0){de(`Texture.setValues(): property '${t}' does not exist.`);continue}n&&i&&n.isVector2&&i.isVector2||n&&i&&n.isVector3&&i.isVector3||n&&i&&n.isMatrix3&&i.isMatrix3?n.copy(i):this[t]=i}}toJSON(e){let t=e===void 0||typeof e=="string";if(!t&&e.textures[this.uuid]!==void 0)return e.textures[this.uuid];let i={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(e).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(i.userData=this.userData),t||(e.textures[this.uuid]=i),i}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(e){if(this.mapping!==jn)return e;if(e.applyMatrix3(this.matrix),e.x<0||e.x>1)switch(this.wrapS){case Ln:e.x=e.x-Math.floor(e.x);break;case ti:e.x=e.x<0?0:1;break;case In:Math.abs(Math.floor(e.x)%2)===1?e.x=Math.ceil(e.x)-e.x:e.x=e.x-Math.floor(e.x);break}if(e.y<0||e.y>1)switch(this.wrapT){case Ln:e.y=e.y-Math.floor(e.y);break;case ti:e.y=e.y<0?0:1;break;case In:Math.abs(Math.floor(e.y)%2)===1?e.y=Math.ceil(e.y)-e.y:e.y=e.y-Math.floor(e.y);break}return this.flipY&&(e.y=1-e.y),e}set needsUpdate(e){e===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(e){e===!0&&this.pmremVersion++}};zt.DEFAULT_IMAGE=null;zt.DEFAULT_MAPPING=jn;zt.DEFAULT_ANISOTROPY=1;var Gn=class{static{this.prototype.isVector4=!0}constructor(e=0,t=0,i=0,n=1){this.x=e,this.y=t,this.z=i,this.w=n}get width(){return this.z}set width(e){this.z=e}get height(){return this.w}set height(e){this.w=e}set(e,t,i,n){return this.x=e,this.y=t,this.z=i,this.w=n,this}setScalar(e){return this.x=e,this.y=e,this.z=e,this.w=e,this}setX(e){return this.x=e,this}setY(e){return this.y=e,this}setZ(e){return this.z=e,this}setW(e){return this.w=e,this}setComponent(e,t){switch(e){case 0:this.x=t;break;case 1:this.y=t;break;case 2:this.z=t;break;case 3:this.w=t;break;default:throw new Error("THREE.Vector4: index is out of range: "+e)}return this}getComponent(e){switch(e){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+e)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(e){return this.x=e.x,this.y=e.y,this.z=e.z,this.w=e.w!==void 0?e.w:1,this}add(e){return this.x+=e.x,this.y+=e.y,this.z+=e.z,this.w+=e.w,this}addScalar(e){return this.x+=e,this.y+=e,this.z+=e,this.w+=e,this}addVectors(e,t){return this.x=e.x+t.x,this.y=e.y+t.y,this.z=e.z+t.z,this.w=e.w+t.w,this}addScaledVector(e,t){return this.x+=e.x*t,this.y+=e.y*t,this.z+=e.z*t,this.w+=e.w*t,this}sub(e){return this.x-=e.x,this.y-=e.y,this.z-=e.z,this.w-=e.w,this}subScalar(e){return this.x-=e,this.y-=e,this.z-=e,this.w-=e,this}subVectors(e,t){return this.x=e.x-t.x,this.y=e.y-t.y,this.z=e.z-t.z,this.w=e.w-t.w,this}multiply(e){return this.x*=e.x,this.y*=e.y,this.z*=e.z,this.w*=e.w,this}multiplyScalar(e){return this.x*=e,this.y*=e,this.z*=e,this.w*=e,this}applyMatrix4(e){let t=this.x,i=this.y,n=this.z,s=this.w,r=e.elements;return this.x=r[0]*t+r[4]*i+r[8]*n+r[12]*s,this.y=r[1]*t+r[5]*i+r[9]*n+r[13]*s,this.z=r[2]*t+r[6]*i+r[10]*n+r[14]*s,this.w=r[3]*t+r[7]*i+r[11]*n+r[15]*s,this}divide(e){return this.x/=e.x,this.y/=e.y,this.z/=e.z,this.w/=e.w,this}divideScalar(e){return this.multiplyScalar(1/e)}setAxisAngleFromQuaternion(e){this.w=2*Math.acos(e.w);let t=Math.sqrt(1-e.w*e.w);return t<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=e.x/t,this.y=e.y/t,this.z=e.z/t),this}setAxisAngleFromRotationMatrix(e){let t,i,n,s,c=e.elements,a=c[0],h=c[4],p=c[8],u=c[1],d=c[5],f=c[9],m=c[2],b=c[6],_=c[10];if(Math.abs(h-u)<.01&&Math.abs(p-m)<.01&&Math.abs(f-b)<.01){if(Math.abs(h+u)<.1&&Math.abs(p+m)<.1&&Math.abs(f+b)<.1&&Math.abs(a+d+_-3)<.1)return this.set(1,0,0,0),this;t=Math.PI;let y=(a+1)/2,v=(d+1)/2,x=(_+1)/2,T=(h+u)/4,P=(p+m)/4,F=(f+b)/4;return y>v&&y>x?y<.01?(i=0,n=.707106781,s=.707106781):(i=Math.sqrt(y),n=T/i,s=P/i):v>x?v<.01?(i=.707106781,n=0,s=.707106781):(n=Math.sqrt(v),i=T/n,s=F/n):x<.01?(i=.707106781,n=.707106781,s=0):(s=Math.sqrt(x),i=P/s,n=F/s),this.set(i,n,s,t),this}let g=Math.sqrt((b-f)*(b-f)+(p-m)*(p-m)+(u-h)*(u-h));return Math.abs(g)<.001&&(g=1),this.x=(b-f)/g,this.y=(p-m)/g,this.z=(u-h)/g,this.w=Math.acos((a+d+_-1)/2),this}setFromMatrixPosition(e){let t=e.elements;return this.x=t[12],this.y=t[13],this.z=t[14],this.w=t[15],this}min(e){return this.x=Math.min(this.x,e.x),this.y=Math.min(this.y,e.y),this.z=Math.min(this.z,e.z),this.w=Math.min(this.w,e.w),this}max(e){return this.x=Math.max(this.x,e.x),this.y=Math.max(this.y,e.y),this.z=Math.max(this.z,e.z),this.w=Math.max(this.w,e.w),this}clamp(e,t){return this.x=ee(this.x,e.x,t.x),this.y=ee(this.y,e.y,t.y),this.z=ee(this.z,e.z,t.z),this.w=ee(this.w,e.w,t.w),this}clampScalar(e,t){return this.x=ee(this.x,e,t),this.y=ee(this.y,e,t),this.z=ee(this.z,e,t),this.w=ee(this.w,e,t),this}clampLength(e,t){let i=this.length();return this.divideScalar(i||1).multiplyScalar(ee(i,e,t))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(e){return this.x*e.x+this.y*e.y+this.z*e.z+this.w*e.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(e){return this.normalize().multiplyScalar(e)}lerp(e,t){return this.x+=(e.x-this.x)*t,this.y+=(e.y-this.y)*t,this.z+=(e.z-this.z)*t,this.w+=(e.w-this.w)*t,this}lerpVectors(e,t,i){return this.x=e.x+(t.x-e.x)*i,this.y=e.y+(t.y-e.y)*i,this.z=e.z+(t.z-e.z)*i,this.w=e.w+(t.w-e.w)*i,this}equals(e){return e.x===this.x&&e.y===this.y&&e.z===this.z&&e.w===this.w}fromArray(e,t=0){return this.x=e[t],this.y=e[t+1],this.z=e[t+2],this.w=e[t+3],this}toArray(e=[],t=0){return e[t]=this.x,e[t+1]=this.y,e[t+2]=this.z,e[t+3]=this.w,e}fromBufferAttribute(e,t){return this.x=e.getX(t),this.y=e.getY(t),this.z=e.getZ(t),this.w=e.getW(t),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var Le=class o{static{this.prototype.isMatrix4=!0}constructor(e,t,i,n,s,r,l,c,a,h,p,u,d,f,m,b){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],e!==void 0&&this.set(e,t,i,n,s,r,l,c,a,h,p,u,d,f,m,b)}set(e,t,i,n,s,r,l,c,a,h,p,u,d,f,m,b){let _=this.elements;return _[0]=e,_[4]=t,_[8]=i,_[12]=n,_[1]=s,_[5]=r,_[9]=l,_[13]=c,_[2]=a,_[6]=h,_[10]=p,_[14]=u,_[3]=d,_[7]=f,_[11]=m,_[15]=b,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new o().fromArray(this.elements)}copy(e){let t=this.elements,i=e.elements;return t[0]=i[0],t[1]=i[1],t[2]=i[2],t[3]=i[3],t[4]=i[4],t[5]=i[5],t[6]=i[6],t[7]=i[7],t[8]=i[8],t[9]=i[9],t[10]=i[10],t[11]=i[11],t[12]=i[12],t[13]=i[13],t[14]=i[14],t[15]=i[15],this}copyPosition(e){let t=this.elements,i=e.elements;return t[12]=i[12],t[13]=i[13],t[14]=i[14],this}setFromMatrix3(e){let t=e.elements;return this.set(t[0],t[3],t[6],0,t[1],t[4],t[7],0,t[2],t[5],t[8],0,0,0,0,1),this}extractBasis(e,t,i){return this.determinantAffine()===0?(e.set(1,0,0),t.set(0,1,0),i.set(0,0,1),this):(e.setFromMatrixColumn(this,0),t.setFromMatrixColumn(this,1),i.setFromMatrixColumn(this,2),this)}makeBasis(e,t,i){return this.set(e.x,t.x,i.x,0,e.y,t.y,i.y,0,e.z,t.z,i.z,0,0,0,0,1),this}extractRotation(e){if(e.determinantAffine()===0)return this.identity();let t=this.elements,i=e.elements,n=1/kt.setFromMatrixColumn(e,0).length(),s=1/kt.setFromMatrixColumn(e,1).length(),r=1/kt.setFromMatrixColumn(e,2).length();return t[0]=i[0]*n,t[1]=i[1]*n,t[2]=i[2]*n,t[3]=0,t[4]=i[4]*s,t[5]=i[5]*s,t[6]=i[6]*s,t[7]=0,t[8]=i[8]*r,t[9]=i[9]*r,t[10]=i[10]*r,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromEuler(e){let t=this.elements,i=e.x,n=e.y,s=e.z,r=Math.cos(i),l=Math.sin(i),c=Math.cos(n),a=Math.sin(n),h=Math.cos(s),p=Math.sin(s);if(e.order==="XYZ"){let u=r*h,d=r*p,f=l*h,m=l*p;t[0]=c*h,t[4]=-c*p,t[8]=a,t[1]=d+f*a,t[5]=u-m*a,t[9]=-l*c,t[2]=m-u*a,t[6]=f+d*a,t[10]=r*c}else if(e.order==="YXZ"){let u=c*h,d=c*p,f=a*h,m=a*p;t[0]=u+m*l,t[4]=f*l-d,t[8]=r*a,t[1]=r*p,t[5]=r*h,t[9]=-l,t[2]=d*l-f,t[6]=m+u*l,t[10]=r*c}else if(e.order==="ZXY"){let u=c*h,d=c*p,f=a*h,m=a*p;t[0]=u-m*l,t[4]=-r*p,t[8]=f+d*l,t[1]=d+f*l,t[5]=r*h,t[9]=m-u*l,t[2]=-r*a,t[6]=l,t[10]=r*c}else if(e.order==="ZYX"){let u=r*h,d=r*p,f=l*h,m=l*p;t[0]=c*h,t[4]=f*a-d,t[8]=u*a+m,t[1]=c*p,t[5]=m*a+u,t[9]=d*a-f,t[2]=-a,t[6]=l*c,t[10]=r*c}else if(e.order==="YZX"){let u=r*c,d=r*a,f=l*c,m=l*a;t[0]=c*h,t[4]=m-u*p,t[8]=f*p+d,t[1]=p,t[5]=r*h,t[9]=-l*h,t[2]=-a*h,t[6]=d*p+f,t[10]=u-m*p}else if(e.order==="XZY"){let u=r*c,d=r*a,f=l*c,m=l*a;t[0]=c*h,t[4]=-p,t[8]=a*h,t[1]=u*p+m,t[5]=r*h,t[9]=d*p-f,t[2]=f*p-d,t[6]=l*h,t[10]=m*p+u}return t[3]=0,t[7]=0,t[11]=0,t[12]=0,t[13]=0,t[14]=0,t[15]=1,this}makeRotationFromQuaternion(e){return this.compose(Aa,e,Ta)}lookAt(e,t,i){let n=this.elements;return _e.subVectors(e,t),_e.lengthSq()===0&&(_e.z=1),_e.normalize(),Je.crossVectors(i,_e),Je.lengthSq()===0&&(Math.abs(i.z)===1?_e.x+=1e-4:_e.z+=1e-4,_e.normalize(),Je.crossVectors(i,_e)),Je.normalize(),bi.crossVectors(_e,Je),n[0]=Je.x,n[4]=bi.x,n[8]=_e.x,n[1]=Je.y,n[5]=bi.y,n[9]=_e.y,n[2]=Je.z,n[6]=bi.z,n[10]=_e.z,this}multiply(e){return this.multiplyMatrices(this,e)}premultiply(e){return this.multiplyMatrices(e,this)}multiplyMatrices(e,t){let i=e.elements,n=t.elements,s=this.elements,r=i[0],l=i[4],c=i[8],a=i[12],h=i[1],p=i[5],u=i[9],d=i[13],f=i[2],m=i[6],b=i[10],_=i[14],g=i[3],y=i[7],v=i[11],x=i[15],T=n[0],P=n[4],F=n[8],I=n[12],G=n[1],X=n[5],V=n[9],te=n[13],re=n[2],J=n[6],Fe=n[10],Se=n[14],vt=n[3],Yt=n[7],S=n[11],w=n[15];return s[0]=r*T+l*G+c*re+a*vt,s[4]=r*P+l*X+c*J+a*Yt,s[8]=r*F+l*V+c*Fe+a*S,s[12]=r*I+l*te+c*Se+a*w,s[1]=h*T+p*G+u*re+d*vt,s[5]=h*P+p*X+u*J+d*Yt,s[9]=h*F+p*V+u*Fe+d*S,s[13]=h*I+p*te+u*Se+d*w,s[2]=f*T+m*G+b*re+_*vt,s[6]=f*P+m*X+b*J+_*Yt,s[10]=f*F+m*V+b*Fe+_*S,s[14]=f*I+m*te+b*Se+_*w,s[3]=g*T+y*G+v*re+x*vt,s[7]=g*P+y*X+v*J+x*Yt,s[11]=g*F+y*V+v*Fe+x*S,s[15]=g*I+y*te+v*Se+x*w,this}multiplyScalar(e){let t=this.elements;return t[0]*=e,t[4]*=e,t[8]*=e,t[12]*=e,t[1]*=e,t[5]*=e,t[9]*=e,t[13]*=e,t[2]*=e,t[6]*=e,t[10]*=e,t[14]*=e,t[3]*=e,t[7]*=e,t[11]*=e,t[15]*=e,this}determinant(){let e=this.elements,t=e[0],i=e[4],n=e[8],s=e[12],r=e[1],l=e[5],c=e[9],a=e[13],h=e[2],p=e[6],u=e[10],d=e[14],f=e[3],m=e[7],b=e[11],_=e[15],g=c*d-a*u,y=l*d-a*p,v=l*u-c*p,x=r*d-a*h,T=r*u-c*h,P=r*p-l*h;return t*(m*g-b*y+_*v)-i*(f*g-b*x+_*T)+n*(f*y-m*x+_*P)-s*(f*v-m*T+b*P)}determinantAffine(){let e=this.elements,t=e[0],i=e[4],n=e[8],s=e[1],r=e[5],l=e[9],c=e[2],a=e[6],h=e[10];return t*(r*h-l*a)-i*(s*h-l*c)+n*(s*a-r*c)}transpose(){let e=this.elements,t;return t=e[1],e[1]=e[4],e[4]=t,t=e[2],e[2]=e[8],e[8]=t,t=e[6],e[6]=e[9],e[9]=t,t=e[3],e[3]=e[12],e[12]=t,t=e[7],e[7]=e[13],e[13]=t,t=e[11],e[11]=e[14],e[14]=t,this}setPosition(e,t,i){let n=this.elements;return e.isVector3?(n[12]=e.x,n[13]=e.y,n[14]=e.z):(n[12]=e,n[13]=t,n[14]=i),this}invert(){let e=this.elements,t=e[0],i=e[1],n=e[2],s=e[3],r=e[4],l=e[5],c=e[6],a=e[7],h=e[8],p=e[9],u=e[10],d=e[11],f=e[12],m=e[13],b=e[14],_=e[15],g=t*l-i*r,y=t*c-n*r,v=t*a-s*r,x=i*c-n*l,T=i*a-s*l,P=n*a-s*c,F=h*m-p*f,I=h*b-u*f,G=h*_-d*f,X=p*b-u*m,V=p*_-d*m,te=u*_-d*b,re=g*te-y*V+v*X+x*G-T*I+P*F;if(re===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let J=1/re;return e[0]=(l*te-c*V+a*X)*J,e[1]=(n*V-i*te-s*X)*J,e[2]=(m*P-b*T+_*x)*J,e[3]=(u*T-p*P-d*x)*J,e[4]=(c*G-r*te-a*I)*J,e[5]=(t*te-n*G+s*I)*J,e[6]=(b*v-f*P-_*y)*J,e[7]=(h*P-u*v+d*y)*J,e[8]=(r*V-l*G+a*F)*J,e[9]=(i*G-t*V-s*F)*J,e[10]=(f*T-m*v+_*g)*J,e[11]=(p*v-h*T-d*g)*J,e[12]=(l*I-r*X-c*F)*J,e[13]=(t*X-i*I+n*F)*J,e[14]=(m*y-f*x-b*g)*J,e[15]=(h*x-p*y+u*g)*J,this}scale(e){let t=this.elements,i=e.x,n=e.y,s=e.z;return t[0]*=i,t[4]*=n,t[8]*=s,t[1]*=i,t[5]*=n,t[9]*=s,t[2]*=i,t[6]*=n,t[10]*=s,t[3]*=i,t[7]*=n,t[11]*=s,this}getMaxScaleOnAxis(){let e=this.elements,t=e[0]*e[0]+e[1]*e[1]+e[2]*e[2],i=e[4]*e[4]+e[5]*e[5]+e[6]*e[6],n=e[8]*e[8]+e[9]*e[9]+e[10]*e[10];return Math.sqrt(Math.max(t,i,n))}makeTranslation(e,t,i){return e.isVector3?this.set(1,0,0,e.x,0,1,0,e.y,0,0,1,e.z,0,0,0,1):this.set(1,0,0,e,0,1,0,t,0,0,1,i,0,0,0,1),this}makeRotationX(e){let t=Math.cos(e),i=Math.sin(e);return this.set(1,0,0,0,0,t,-i,0,0,i,t,0,0,0,0,1),this}makeRotationY(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,0,i,0,0,1,0,0,-i,0,t,0,0,0,0,1),this}makeRotationZ(e){let t=Math.cos(e),i=Math.sin(e);return this.set(t,-i,0,0,i,t,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(e,t){let i=Math.cos(t),n=Math.sin(t),s=1-i,r=e.x,l=e.y,c=e.z,a=s*r,h=s*l;return this.set(a*r+i,a*l-n*c,a*c+n*l,0,a*l+n*c,h*l+i,h*c-n*r,0,a*c-n*l,h*c+n*r,s*c*c+i,0,0,0,0,1),this}makeScale(e,t,i){return this.set(e,0,0,0,0,t,0,0,0,0,i,0,0,0,0,1),this}makeShear(e,t,i,n,s,r){return this.set(1,i,s,0,e,1,r,0,t,n,1,0,0,0,0,1),this}compose(e,t,i){let n=this.elements,s=t._x,r=t._y,l=t._z,c=t._w,a=s+s,h=r+r,p=l+l,u=s*a,d=s*h,f=s*p,m=r*h,b=r*p,_=l*p,g=c*a,y=c*h,v=c*p,x=i.x,T=i.y,P=i.z;return n[0]=(1-(m+_))*x,n[1]=(d+v)*x,n[2]=(f-y)*x,n[3]=0,n[4]=(d-v)*T,n[5]=(1-(u+_))*T,n[6]=(b+g)*T,n[7]=0,n[8]=(f+y)*P,n[9]=(b-g)*P,n[10]=(1-(u+m))*P,n[11]=0,n[12]=e.x,n[13]=e.y,n[14]=e.z,n[15]=1,this}decompose(e,t,i){let n=this.elements;e.x=n[12],e.y=n[13],e.z=n[14];let s=this.determinantAffine();if(s===0)return i.set(1,1,1),t.identity(),this;let r=kt.set(n[0],n[1],n[2]).length(),l=kt.set(n[4],n[5],n[6]).length(),c=kt.set(n[8],n[9],n[10]).length();s<0&&(r=-r),Ie.copy(this);let a=1/r,h=1/l,p=1/c;return Ie.elements[0]*=a,Ie.elements[1]*=a,Ie.elements[2]*=a,Ie.elements[4]*=h,Ie.elements[5]*=h,Ie.elements[6]*=h,Ie.elements[8]*=p,Ie.elements[9]*=p,Ie.elements[10]*=p,t.setFromRotationMatrix(Ie),i.x=r,i.y=l,i.z=c,this}makePerspective(e,t,i,n,s,r,l=ii,c=!1){let a=this.elements,h=2*s/(t-e),p=2*s/(i-n),u=(t+e)/(t-e),d=(i+n)/(i-n),f,m;if(c)f=s/(r-s),m=r*s/(r-s);else if(l===ii)f=-(r+s)/(r-s),m=-2*r*s/(r-s);else if(l===zn)f=-r/(r-s),m=-r*s/(r-s);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+l);return a[0]=h,a[4]=0,a[8]=u,a[12]=0,a[1]=0,a[5]=p,a[9]=d,a[13]=0,a[2]=0,a[6]=0,a[10]=f,a[14]=m,a[3]=0,a[7]=0,a[11]=-1,a[15]=0,this}makeOrthographic(e,t,i,n,s,r,l=ii,c=!1){let a=this.elements,h=2/(t-e),p=2/(i-n),u=-(t+e)/(t-e),d=-(i+n)/(i-n),f,m;if(c)f=1/(r-s),m=r/(r-s);else if(l===ii)f=-2/(r-s),m=-(r+s)/(r-s);else if(l===zn)f=-1/(r-s),m=-s/(r-s);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+l);return a[0]=h,a[4]=0,a[8]=0,a[12]=u,a[1]=0,a[5]=p,a[9]=0,a[13]=d,a[2]=0,a[6]=0,a[10]=f,a[14]=m,a[3]=0,a[7]=0,a[11]=0,a[15]=1,this}equals(e){let t=this.elements,i=e.elements;for(let n=0;n<16;n++)if(t[n]!==i[n])return!1;return!0}fromArray(e,t=0){for(let i=0;i<16;i++)this.elements[i]=e[i+t];return this}toArray(e=[],t=0){let i=this.elements;return e[t]=i[0],e[t+1]=i[1],e[t+2]=i[2],e[t+3]=i[3],e[t+4]=i[4],e[t+5]=i[5],e[t+6]=i[6],e[t+7]=i[7],e[t+8]=i[8],e[t+9]=i[9],e[t+10]=i[10],e[t+11]=i[11],e[t+12]=i[12],e[t+13]=i[13],e[t+14]=i[14],e[t+15]=i[15],e}},kt=new k,Ie=new Le,Aa=new k(0,0,0),Ta=new k(1,1,1),Je=new k,bi=new k,_e=new k,Cs=new Le,Rs=new Ge,Mt=class o{constructor(e=0,t=0,i=0,n=o.DEFAULT_ORDER){this.isEuler=!0,this._x=e,this._y=t,this._z=i,this._order=n}get x(){return this._x}set x(e){this._x=e,this._onChangeCallback()}get y(){return this._y}set y(e){this._y=e,this._onChangeCallback()}get z(){return this._z}set z(e){this._z=e,this._onChangeCallback()}get order(){return this._order}set order(e){this._order=e,this._onChangeCallback()}set(e,t,i,n=this._order){return this._x=e,this._y=t,this._z=i,this._order=n,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(e){return this._x=e._x,this._y=e._y,this._z=e._z,this._order=e._order,this._onChangeCallback(),this}setFromRotationMatrix(e,t=this._order,i=!0){let n=e.elements,s=n[0],r=n[4],l=n[8],c=n[1],a=n[5],h=n[9],p=n[2],u=n[6],d=n[10];switch(t){case"XYZ":this._y=Math.asin(ee(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-h,d),this._z=Math.atan2(-r,s)):(this._x=Math.atan2(u,a),this._z=0);break;case"YXZ":this._x=Math.asin(-ee(h,-1,1)),Math.abs(h)<.9999999?(this._y=Math.atan2(l,d),this._z=Math.atan2(c,a)):(this._y=Math.atan2(-p,s),this._z=0);break;case"ZXY":this._x=Math.asin(ee(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(-p,d),this._z=Math.atan2(-r,a)):(this._y=0,this._z=Math.atan2(c,s));break;case"ZYX":this._y=Math.asin(-ee(p,-1,1)),Math.abs(p)<.9999999?(this._x=Math.atan2(u,d),this._z=Math.atan2(c,s)):(this._x=0,this._z=Math.atan2(-r,a));break;case"YZX":this._z=Math.asin(ee(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(-h,a),this._y=Math.atan2(-p,s)):(this._x=0,this._y=Math.atan2(l,d));break;case"XZY":this._z=Math.asin(-ee(r,-1,1)),Math.abs(r)<.9999999?(this._x=Math.atan2(u,a),this._y=Math.atan2(l,s)):(this._x=Math.atan2(-h,d),this._y=0);break;default:de("Euler: .setFromRotationMatrix() encountered an unknown order: "+t)}return this._order=t,i===!0&&this._onChangeCallback(),this}setFromQuaternion(e,t,i){return Cs.makeRotationFromQuaternion(e),this.setFromRotationMatrix(Cs,t,i)}setFromVector3(e,t=this._order){return this.set(e.x,e.y,e.z,t)}reorder(e){return Rs.setFromEuler(this),this.setFromQuaternion(Rs,e)}equals(e){return e._x===this._x&&e._y===this._y&&e._z===this._z&&e._order===this._order}fromArray(e){return this._x=e[0],this._y=e[1],this._z=e[2],e[3]!==void 0&&(this._order=e[3]),this._onChangeCallback(),this}toArray(e=[],t=0){return e[t]=this._x,e[t+1]=this._y,e[t+2]=this._z,e[t+3]=this._order,e}_onChange(e){return this._onChangeCallback=e,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};Mt.DEFAULT_ORDER="XYZ";var Di=class{constructor(){this.mask=1}set(e){this.mask=(1<<e|0)>>>0}enable(e){this.mask|=1<<e|0}enableAll(){this.mask=-1}toggle(e){this.mask^=1<<e|0}disable(e){this.mask&=~(1<<e|0)}disableAll(){this.mask=0}test(e){return(this.mask&e.mask)!==0}isEnabled(e){return(this.mask&(1<<e|0))!==0}},Ea=0,Ps=new k,Lt=new Ge,Ue=new Le,xi=new k,$t=new k,Ca=new k,Ra=new Ge,ks=new k(1,0,0),Ls=new k(0,1,0),Is=new k(0,0,1),Ds={type:"added"},Pa={type:"removed"},It={type:"childadded",child:null},bn={type:"childremoved",child:null},At=class o extends wt{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Ea++}),this.uuid=Ki(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=o.DEFAULT_UP.clone();let e=new k,t=new Mt,i=new Ge,n=new k(1,1,1);function s(){i.setFromEuler(t,!1)}function r(){t.setFromQuaternion(i,void 0,!1)}t._onChange(s),i._onChange(r),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:e},rotation:{configurable:!0,enumerable:!0,value:t},quaternion:{configurable:!0,enumerable:!0,value:i},scale:{configurable:!0,enumerable:!0,value:n},modelViewMatrix:{value:new Le},normalMatrix:{value:new Z}}),this.matrix=new Le,this.matrixWorld=new Le,this.matrixAutoUpdate=o.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=o.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new Di,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(e){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(e),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(e){return this.quaternion.premultiply(e),this}setRotationFromAxisAngle(e,t){this.quaternion.setFromAxisAngle(e,t)}setRotationFromEuler(e){this.quaternion.setFromEuler(e,!0)}setRotationFromMatrix(e){this.quaternion.setFromRotationMatrix(e)}setRotationFromQuaternion(e){this.quaternion.copy(e)}rotateOnAxis(e,t){return Lt.setFromAxisAngle(e,t),this.quaternion.multiply(Lt),this}rotateOnWorldAxis(e,t){return Lt.setFromAxisAngle(e,t),this.quaternion.premultiply(Lt),this}rotateX(e){return this.rotateOnAxis(ks,e)}rotateY(e){return this.rotateOnAxis(Ls,e)}rotateZ(e){return this.rotateOnAxis(Is,e)}translateOnAxis(e,t){return Ps.copy(e).applyQuaternion(this.quaternion),this.position.add(Ps.multiplyScalar(t)),this}translateX(e){return this.translateOnAxis(ks,e)}translateY(e){return this.translateOnAxis(Ls,e)}translateZ(e){return this.translateOnAxis(Is,e)}localToWorld(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(this.matrixWorld)}worldToLocal(e){return this.updateWorldMatrix(!0,!1),e.applyMatrix4(Ue.copy(this.matrixWorld).invert())}lookAt(e,t,i){e.isVector3?xi.copy(e):xi.set(e,t,i);let n=this.parent;this.updateWorldMatrix(!0,!1),$t.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?Ue.lookAt($t,xi,this.up):Ue.lookAt(xi,$t,this.up),this.quaternion.setFromRotationMatrix(Ue),n&&(Ue.extractRotation(n.matrixWorld),Lt.setFromRotationMatrix(Ue),this.quaternion.premultiply(Lt.invert()))}add(e){if(arguments.length>1){for(let t=0;t<arguments.length;t++)this.add(arguments[t]);return this}return e===this?(se("Object3D.add: object can't be added as a child of itself.",e),this):(e&&e.isObject3D?(e.removeFromParent(),e.parent=this,this.children.push(e),e.dispatchEvent(Ds),It.child=e,this.dispatchEvent(It),It.child=null):se("Object3D.add: object not an instance of THREE.Object3D.",e),this)}remove(e){if(arguments.length>1){for(let i=0;i<arguments.length;i++)this.remove(arguments[i]);return this}let t=this.children.indexOf(e);return t!==-1&&(e.parent=null,this.children.splice(t,1),e.dispatchEvent(Pa),bn.child=e,this.dispatchEvent(bn),bn.child=null),this}removeFromParent(){let e=this.parent;return e!==null&&e.remove(this),this}clear(){return this.remove(...this.children)}attach(e){return this.updateWorldMatrix(!0,!1),Ue.copy(this.matrixWorld).invert(),e.parent!==null&&(e.parent.updateWorldMatrix(!0,!1),Ue.multiply(e.parent.matrixWorld)),e.applyMatrix4(Ue),e.removeFromParent(),e.parent=this,this.children.push(e),e.updateWorldMatrix(!1,!0),e.dispatchEvent(Ds),It.child=e,this.dispatchEvent(It),It.child=null,this}getObjectById(e){return this.getObjectByProperty("id",e)}getObjectByName(e){return this.getObjectByProperty("name",e)}getObjectByProperty(e,t){if(this[e]===t)return this;for(let i=0,n=this.children.length;i<n;i++){let r=this.children[i].getObjectByProperty(e,t);if(r!==void 0)return r}}getObjectsByProperty(e,t,i=[]){this[e]===t&&i.push(this);let n=this.children;for(let s=0,r=n.length;s<r;s++)n[s].getObjectsByProperty(e,t,i);return i}getWorldPosition(e){return this.updateWorldMatrix(!0,!1),e.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose($t,e,Ca),e}getWorldScale(e){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose($t,Ra,e),e}getWorldDirection(e){this.updateWorldMatrix(!0,!1);let t=this.matrixWorld.elements;return e.set(t[8],t[9],t[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(e){e(this);let t=this.children;for(let i=0,n=t.length;i<n;i++)t[i].traverse(e)}traverseVisible(e){if(this.visible===!1)return;e(this);let t=this.children;for(let i=0,n=t.length;i<n;i++)t[i].traverseVisible(e)}traverseAncestors(e){let t=this.parent;t!==null&&(e(t),t.traverseAncestors(e))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let e=this.pivot;if(e!==null){let t=e.x,i=e.y,n=e.z,s=this.matrix.elements;s[12]+=t-s[0]*t-s[4]*i-s[8]*n,s[13]+=i-s[1]*t-s[5]*i-s[9]*n,s[14]+=n-s[2]*t-s[6]*i-s[10]*n}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(e){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||e)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,e=!0);let t=this.children;for(let i=0,n=t.length;i<n;i++)t[i].updateMatrixWorld(e)}updateWorldMatrix(e,t,i=!1){let n=this.parent;if(e===!0&&n!==null&&n.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||i)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,i=!0),t===!0){let s=this.children;for(let r=0,l=s.length;r<l;r++)s[r].updateWorldMatrix(!1,!0,i)}}toJSON(e){let t=e===void 0||typeof e=="string",i={};t&&(e={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},i.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let n={};n.uuid=this.uuid,n.type=this.type,n.name=this.name,n.castShadow=this.castShadow,n.receiveShadow=this.receiveShadow,n.visible=this.visible,n.frustumCulled=this.frustumCulled,n.renderOrder=this.renderOrder,n.static=this.static,n.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(n.userData=this.userData),n.layers=this.layers.mask,n.matrix=this.matrix.toArray(),n.up=this.up.toArray(),this.pivot!==null&&(n.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(n.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(n.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(n.type="InstancedMesh",n.count=this.count,n.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(n.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(n.type="BatchedMesh",n.perObjectFrustumCulled=this.perObjectFrustumCulled,n.sortObjects=this.sortObjects,n.drawRanges=this._drawRanges,n.reservedRanges=this._reservedRanges,n.geometryInfo=this._geometryInfo.map(l=>({...l,boundingBox:l.boundingBox?l.boundingBox.toJSON():void 0,boundingSphere:l.boundingSphere?l.boundingSphere.toJSON():void 0})),n.instanceInfo=this._instanceInfo.map(l=>({...l})),n.availableInstanceIds=this._availableInstanceIds.slice(),n.availableGeometryIds=this._availableGeometryIds.slice(),n.nextIndexStart=this._nextIndexStart,n.nextVertexStart=this._nextVertexStart,n.geometryCount=this._geometryCount,n.maxInstanceCount=this._maxInstanceCount,n.maxVertexCount=this._maxVertexCount,n.maxIndexCount=this._maxIndexCount,n.geometryInitialized=this._geometryInitialized,n.matricesTexture=this._matricesTexture.toJSON(e),n.indirectTexture=this._indirectTexture.toJSON(e),this._colorsTexture!==null&&(n.colorsTexture=this._colorsTexture.toJSON(e)),this.boundingSphere!==null&&(n.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(n.boundingBox=this.boundingBox.toJSON()));function s(l,c){return l[c.uuid]===void 0&&(l[c.uuid]=c.toJSON(e)),c.uuid}if(this.isScene)this.background&&(this.background.isColor?n.background=this.background.toJSON():this.background.isTexture&&(n.background=this.background.toJSON(e).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(n.environment=this.environment.toJSON(e).uuid);else if(this.isMesh||this.isLine||this.isPoints){n.geometry=s(e.geometries,this.geometry);let l=this.geometry.parameters;if(l!==void 0&&l.shapes!==void 0){let c=l.shapes;if(Array.isArray(c))for(let a=0,h=c.length;a<h;a++){let p=c[a];s(e.shapes,p)}else s(e.shapes,c)}}if(this.isSkinnedMesh&&(n.bindMode=this.bindMode,n.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(s(e.skeletons,this.skeleton),n.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let l=[];for(let c=0,a=this.material.length;c<a;c++)l.push(s(e.materials,this.material[c]));n.material=l}else n.material=s(e.materials,this.material);if(this.children.length>0){n.children=[];for(let l=0;l<this.children.length;l++)n.children.push(this.children[l].toJSON(e).object)}if(this.animations.length>0){n.animations=[];for(let l=0;l<this.animations.length;l++){let c=this.animations[l];n.animations.push(s(e.animations,c))}}if(t){let l=r(e.geometries),c=r(e.materials),a=r(e.textures),h=r(e.images),p=r(e.shapes),u=r(e.skeletons),d=r(e.animations),f=r(e.nodes);l.length>0&&(i.geometries=l),c.length>0&&(i.materials=c),a.length>0&&(i.textures=a),h.length>0&&(i.images=h),p.length>0&&(i.shapes=p),u.length>0&&(i.skeletons=u),d.length>0&&(i.animations=d),f.length>0&&(i.nodes=f)}return i.object=n,i;function r(l){let c=[];for(let a in l){let h=l[a];delete h.metadata,c.push(h)}return c}}clone(e){return new this.constructor().copy(this,e)}copy(e,t=!0){if(this.name=e.name,this.up.copy(e.up),this.position.copy(e.position),this.rotation.order=e.rotation.order,this.quaternion.copy(e.quaternion),this.scale.copy(e.scale),this.pivot=e.pivot!==null?e.pivot.clone():null,this.matrix.copy(e.matrix),this.matrixWorld.copy(e.matrixWorld),this.matrixAutoUpdate=e.matrixAutoUpdate,this.matrixWorldAutoUpdate=e.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=e.matrixWorldNeedsUpdate,this.layers.mask=e.layers.mask,this.visible=e.visible,this.castShadow=e.castShadow,this.receiveShadow=e.receiveShadow,this.frustumCulled=e.frustumCulled,this.renderOrder=e.renderOrder,this.static=e.static,this.animations=e.animations.slice(),this.userData=JSON.parse(JSON.stringify(e.userData)),t===!0)for(let i=0;i<e.children.length;i++){let n=e.children[i];this.add(n.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};At.DEFAULT_UP=new k(0,1,0);At.DEFAULT_MATRIX_AUTO_UPDATE=!0;At.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var $s={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ke={h:0,s:0,l:0},Si={h:0,s:0,l:0};function xn(o,e,t){return t<0&&(t+=1),t>1&&(t-=1),t<1/6?o+(e-o)*6*t:t<1/2?e:t<2/3?o+(e-o)*6*(2/3-t):o}var pe=class{constructor(e,t,i){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(e,t,i)}set(e,t,i){if(t===void 0&&i===void 0){let n=e;n&&n.isColor?this.copy(n):typeof n=="number"?this.setHex(n):typeof n=="string"&&this.setStyle(n)}else this.setRGB(e,t,i);return this}setScalar(e){return this.r=e,this.g=e,this.b=e,this}setHex(e,t=ke){return e=Math.floor(e),this.r=(e>>16&255)/255,this.g=(e>>8&255)/255,this.b=(e&255)/255,Pe.colorSpaceToWorking(this,t),this}setRGB(e,t,i,n=Pe.workingColorSpace){return this.r=e,this.g=t,this.b=i,Pe.colorSpaceToWorking(this,n),this}setHSL(e,t,i,n=Pe.workingColorSpace){if(e=ba(e,1),t=ee(t,0,1),i=ee(i,0,1),t===0)this.r=this.g=this.b=i;else{let s=i<=.5?i*(1+t):i+t-i*t,r=2*i-s;this.r=xn(r,s,e+1/3),this.g=xn(r,s,e),this.b=xn(r,s,e-1/3)}return Pe.colorSpaceToWorking(this,n),this}setStyle(e,t=ke){function i(s){s!==void 0&&parseFloat(s)<1&&de("Color: Alpha component of "+e+" will be ignored.")}let n;if(n=/^(\w+)\(([^\)]*)\)/.exec(e)){let s,r=n[1],l=n[2];switch(r){case"rgb":case"rgba":if(s=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return i(s[4]),this.setRGB(Math.min(255,parseInt(s[1],10))/255,Math.min(255,parseInt(s[2],10))/255,Math.min(255,parseInt(s[3],10))/255,t);if(s=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return i(s[4]),this.setRGB(Math.min(100,parseFloat(s[1]))/100,Math.min(100,parseFloat(s[2]))/100,Math.min(100,parseFloat(s[3]))/100,t);break;case"hsl":case"hsla":if(s=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(l))return i(s[4]),this.setHSL(parseFloat(s[1])/360,parseFloat(s[2])/100,parseFloat(s[3])/100,t);break;default:de("Color: Unknown color model "+e)}}else if(n=/^\#([A-Fa-f\d]+)$/.exec(e)){let s=n[1],r=s.length;if(r===3)return this.setRGB(parseInt(s.charAt(0),16)/15,parseInt(s.charAt(1),16)/15,parseInt(s.charAt(2),16)/15,t);if(r===6)return this.setHex(parseInt(s,16),t);de("Color: Invalid hex color "+e)}else if(e&&e.length>0)return this.setColorName(e,t);return this}setColorName(e,t=ke){let i=$s[e.toLowerCase()];return i!==void 0?this.setHex(i,t):de("Color: Unknown color "+e),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(e){return this.r=e.r,this.g=e.g,this.b=e.b,this}copySRGBToLinear(e){return this.r=ze(e.r),this.g=ze(e.g),this.b=ze(e.b),this}copyLinearToSRGB(e){return this.r=Ot(e.r),this.g=Ot(e.g),this.b=Ot(e.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(e=ke){return Pe.workingToColorSpace(ye.copy(this),e),Math.round(ee(ye.r*255,0,255))*65536+Math.round(ee(ye.g*255,0,255))*256+Math.round(ee(ye.b*255,0,255))}getHexString(e=ke){return("000000"+this.getHex(e).toString(16)).slice(-6)}getHSL(e,t=Pe.workingColorSpace){Pe.workingToColorSpace(ye.copy(this),t);let i=ye.r,n=ye.g,s=ye.b,r=Math.max(i,n,s),l=Math.min(i,n,s),c,a,h=(l+r)/2;if(l===r)c=0,a=0;else{let p=r-l;switch(a=h<=.5?p/(r+l):p/(2-r-l),r){case i:c=(n-s)/p+(n<s?6:0);break;case n:c=(s-i)/p+2;break;case s:c=(i-n)/p+4;break}c/=6}return e.h=c,e.s=a,e.l=h,e}getRGB(e,t=Pe.workingColorSpace){return Pe.workingToColorSpace(ye.copy(this),t),e.r=ye.r,e.g=ye.g,e.b=ye.b,e}getStyle(e=ke){Pe.workingToColorSpace(ye.copy(this),e);let t=ye.r,i=ye.g,n=ye.b;return e!==ke?`color(${e} ${t.toFixed(3)} ${i.toFixed(3)} ${n.toFixed(3)})`:`rgb(${Math.round(t*255)},${Math.round(i*255)},${Math.round(n*255)})`}offsetHSL(e,t,i){return this.getHSL(Ke),this.setHSL(Ke.h+e,Ke.s+t,Ke.l+i)}add(e){return this.r+=e.r,this.g+=e.g,this.b+=e.b,this}addColors(e,t){return this.r=e.r+t.r,this.g=e.g+t.g,this.b=e.b+t.b,this}addScalar(e){return this.r+=e,this.g+=e,this.b+=e,this}sub(e){return this.r=Math.max(0,this.r-e.r),this.g=Math.max(0,this.g-e.g),this.b=Math.max(0,this.b-e.b),this}multiply(e){return this.r*=e.r,this.g*=e.g,this.b*=e.b,this}multiplyScalar(e){return this.r*=e,this.g*=e,this.b*=e,this}lerp(e,t){return this.r+=(e.r-this.r)*t,this.g+=(e.g-this.g)*t,this.b+=(e.b-this.b)*t,this}lerpColors(e,t,i){return this.r=e.r+(t.r-e.r)*i,this.g=e.g+(t.g-e.g)*i,this.b=e.b+(t.b-e.b)*i,this}lerpHSL(e,t){this.getHSL(Ke),e.getHSL(Si);let i=pn(Ke.h,Si.h,t),n=pn(Ke.s,Si.s,t),s=pn(Ke.l,Si.l,t);return this.setHSL(i,n,s),this}setFromVector3(e){return this.r=e.x,this.g=e.y,this.b=e.z,this}applyMatrix3(e){let t=this.r,i=this.g,n=this.b,s=e.elements;return this.r=s[0]*t+s[3]*i+s[6]*n,this.g=s[1]*t+s[4]*i+s[7]*n,this.b=s[2]*t+s[5]*i+s[8]*n,this}equals(e){return e.r===this.r&&e.g===this.g&&e.b===this.b}fromArray(e,t=0){return this.r=e[t],this.g=e[t+1],this.b=e[t+2],this}toArray(e=[],t=0){return e[t]=this.r,e[t+1]=this.g,e[t+2]=this.b,e}fromBufferAttribute(e,t){return this.r=e.getX(t),this.g=e.getY(t),this.b=e.getZ(t),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},ye=new pe;pe.NAMES=$s;var Qe=class{constructor(e=new k(1/0,1/0,1/0),t=new k(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=e,this.max=t}set(e,t){return this.min.copy(e),this.max.copy(t),this}setFromArray(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t+=3)this.expandByPoint(De.fromArray(e,t));return this}setFromBufferAttribute(e){this.makeEmpty();for(let t=0,i=e.count;t<i;t++)this.expandByPoint(De.fromBufferAttribute(e,t));return this}setFromPoints(e){this.makeEmpty();for(let t=0,i=e.length;t<i;t++)this.expandByPoint(e[t]);return this}setFromCenterAndSize(e,t){let i=De.copy(t).multiplyScalar(.5);return this.min.copy(e).sub(i),this.max.copy(e).add(i),this}setFromObject(e,t=!1){return this.makeEmpty(),this.expandByObject(e,t)}clone(){return new this.constructor().copy(this)}copy(e){return this.min.copy(e.min),this.max.copy(e.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(e){return this.isEmpty()?e.set(0,0,0):e.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(e){return this.isEmpty()?e.set(0,0,0):e.subVectors(this.max,this.min)}expandByPoint(e){return this.min.min(e),this.max.max(e),this}expandByVector(e){return this.min.sub(e),this.max.add(e),this}expandByScalar(e){return this.min.addScalar(-e),this.max.addScalar(e),this}expandByObject(e,t=!1){e.updateWorldMatrix(!1,!1);let i=e.geometry;if(i!==void 0){let s=i.getAttribute("position");if(t===!0&&s!==void 0&&e.isInstancedMesh!==!0&&e.isBatchedMesh!==!0)for(let r=0,l=s.count;r<l;r++)e.isMesh===!0?e.getVertexPosition(r,De):De.fromBufferAttribute(s,r),De.applyMatrix4(e.matrixWorld),this.expandByPoint(De);else e.boundingBox!==void 0?(e.boundingBox===null&&e.computeBoundingBox(),_i.copy(e.boundingBox)):(i.boundingBox===null&&i.computeBoundingBox(),_i.copy(i.boundingBox)),_i.applyMatrix4(e.matrixWorld),this.union(_i)}let n=e.children;for(let s=0,r=n.length;s<r;s++)this.expandByObject(n[s],t);return this}containsPoint(e){return e.x>=this.min.x&&e.x<=this.max.x&&e.y>=this.min.y&&e.y<=this.max.y&&e.z>=this.min.z&&e.z<=this.max.z}containsBox(e){return this.min.x<=e.min.x&&e.max.x<=this.max.x&&this.min.y<=e.min.y&&e.max.y<=this.max.y&&this.min.z<=e.min.z&&e.max.z<=this.max.z}getParameter(e,t){return t.set((e.x-this.min.x)/(this.max.x-this.min.x),(e.y-this.min.y)/(this.max.y-this.min.y),(e.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(e){return e.max.x>=this.min.x&&e.min.x<=this.max.x&&e.max.y>=this.min.y&&e.min.y<=this.max.y&&e.max.z>=this.min.z&&e.min.z<=this.max.z}intersectsSphere(e){return this.clampPoint(e.center,De),De.distanceToSquared(e.center)<=e.radius*e.radius}intersectsPlane(e){let t,i;return e.normal.x>0?(t=e.normal.x*this.min.x,i=e.normal.x*this.max.x):(t=e.normal.x*this.max.x,i=e.normal.x*this.min.x),e.normal.y>0?(t+=e.normal.y*this.min.y,i+=e.normal.y*this.max.y):(t+=e.normal.y*this.max.y,i+=e.normal.y*this.min.y),e.normal.z>0?(t+=e.normal.z*this.min.z,i+=e.normal.z*this.max.z):(t+=e.normal.z*this.max.z,i+=e.normal.z*this.min.z),t<=-e.constant&&i>=-e.constant}intersectsTriangle(e){if(this.isEmpty())return!1;this.getCenter(jt),wi.subVectors(this.max,jt),Dt.subVectors(e.a,jt),Ft.subVectors(e.b,jt),Nt.subVectors(e.c,jt),$e.subVectors(Ft,Dt),je.subVectors(Nt,Ft),xt.subVectors(Dt,Nt);let t=[0,-$e.z,$e.y,0,-je.z,je.y,0,-xt.z,xt.y,$e.z,0,-$e.x,je.z,0,-je.x,xt.z,0,-xt.x,-$e.y,$e.x,0,-je.y,je.x,0,-xt.y,xt.x,0];return!Sn(t,Dt,Ft,Nt,wi)||(t=[1,0,0,0,1,0,0,0,1],!Sn(t,Dt,Ft,Nt,wi))?!1:(Mi.crossVectors($e,je),t=[Mi.x,Mi.y,Mi.z],Sn(t,Dt,Ft,Nt,wi))}clampPoint(e,t){return t.copy(e).clamp(this.min,this.max)}distanceToPoint(e){return this.clampPoint(e,De).distanceTo(e)}getBoundingSphere(e){return this.isEmpty()?e.makeEmpty():(this.getCenter(e.center),e.radius=this.getSize(De).length()*.5),e}intersect(e){return this.min.max(e.min),this.max.min(e.max),this.isEmpty()&&this.makeEmpty(),this}union(e){return this.min.min(e.min),this.max.max(e.max),this}applyMatrix4(e){return this.isEmpty()?this:(Oe[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(e),Oe[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(e),Oe[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(e),Oe[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(e),Oe[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(e),Oe[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(e),Oe[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(e),Oe[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(e),this.setFromPoints(Oe),this)}translate(e){return this.min.add(e),this.max.add(e),this}equals(e){return e.min.equals(this.min)&&e.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(e){return this.min.fromArray(e.min),this.max.fromArray(e.max),this}},Oe=[new k,new k,new k,new k,new k,new k,new k,new k],De=new k,_i=new Qe,Dt=new k,Ft=new k,Nt=new k,$e=new k,je=new k,xt=new k,jt=new k,wi=new k,Mi=new k,St=new k;function Sn(o,e,t,i,n){for(let s=0,r=o.length-3;s<=r;s+=3){St.fromArray(o,s);let l=n.x*Math.abs(St.x)+n.y*Math.abs(St.y)+n.z*Math.abs(St.z),c=e.dot(St),a=t.dot(St),h=i.dot(St);if(Math.max(-Math.max(c,a,h),Math.min(c,a,h))>l)return!1}return!0}var oe=new k,Ai=new fe,ka=0,He=class extends wt{constructor(e,t,i=!1){if(super(),Array.isArray(e))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:ka++}),this.name="",this.array=e,this.itemSize=t,this.count=e!==void 0?e.length/t:0,this.normalized=i,this.usage=Js,this.updateRanges=[],this.gpuType=Ys,this.version=0,this._normalizationScale=e!==void 0?es(e):void 0}onUploadCallback(){}set needsUpdate(e){e===!0&&this.version++}setUsage(e){return this.usage=e,this}addUpdateRange(e,t){this.updateRanges.push({start:e,count:t})}clearUpdateRanges(){this.updateRanges.length=0}copy(e){return this.name=e.name,this.array=new e.array.constructor(e.array),this.itemSize=e.itemSize,this.count=e.count,this.normalized=e.normalized,this.usage=e.usage,this.gpuType=e.gpuType,this._normalizationScale=e._normalizationScale,this}copyAt(e,t,i){e*=this.itemSize,i*=t.itemSize;for(let n=0,s=this.itemSize;n<s;n++)this.array[e+n]=t.array[i+n];return this}copyArray(e){return this.array.set(e),this}applyMatrix3(e){if(this.itemSize===2)for(let t=0,i=this.count;t<i;t++)Ai.fromBufferAttribute(this,t),Ai.applyMatrix3(e),this.setXY(t,Ai.x,Ai.y);else if(this.itemSize===3)for(let t=0,i=this.count;t<i;t++)oe.fromBufferAttribute(this,t),oe.applyMatrix3(e),this.setXYZ(t,oe.x,oe.y,oe.z);return this}applyMatrix4(e){for(let t=0,i=this.count;t<i;t++)oe.fromBufferAttribute(this,t),oe.applyMatrix4(e),this.setXYZ(t,oe.x,oe.y,oe.z);return this}applyNormalMatrix(e){for(let t=0,i=this.count;t<i;t++)oe.fromBufferAttribute(this,t),oe.applyNormalMatrix(e),this.setXYZ(t,oe.x,oe.y,oe.z);return this}transformDirection(e){for(let t=0,i=this.count;t<i;t++)oe.fromBufferAttribute(this,t),oe.transformDirection(e),this.setXYZ(t,oe.x,oe.y,oe.z);return this}set(e,t=0){return this.array.set(e,t),this}getComponent(e,t){let i=this.array[e*this.itemSize+t];return this.normalized&&(i=this._denormalize(i)),i}setComponent(e,t,i){return this.normalized&&(i=this._normalize(i)),this.array[e*this.itemSize+t]=i,this}getX(e){let t=this.array[e*this.itemSize];return this.normalized&&(t=this._denormalize(t)),t}setX(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize]=t,this}getY(e){let t=this.array[e*this.itemSize+1];return this.normalized&&(t=this._denormalize(t)),t}setY(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+1]=t,this}getZ(e){let t=this.array[e*this.itemSize+2];return this.normalized&&(t=this._denormalize(t)),t}setZ(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+2]=t,this}getW(e){let t=this.array[e*this.itemSize+3];return this.normalized&&(t=this._denormalize(t)),t}setW(e,t){return this.normalized&&(t=this._normalize(t)),this.array[e*this.itemSize+3]=t,this}setXY(e,t,i){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i)),this.array[e+0]=t,this.array[e+1]=i,this}setXYZ(e,t,i,n){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i),n=this._normalize(n)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=n,this}setXYZW(e,t,i,n,s){return e*=this.itemSize,this.normalized&&(t=this._normalize(t),i=this._normalize(i),n=this._normalize(n),s=this._normalize(s)),this.array[e+0]=t,this.array[e+1]=i,this.array[e+2]=n,this.array[e+3]=s,this}onUpload(e){return this.onUploadCallback=e,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let e={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return e.name=this.name,e.usage=this.usage,e.gpuType=this.gpuType,e}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(e){let t=this._normalizationScale;return t!==void 0?Math.max(e/t,-1):xa(e,this.array)}_normalize(e){let t=this._normalizationScale;return t!==void 0?Math.round(e*t):Sa(e,this.array)}};var Fi=class extends He{constructor(e,t,i){super(new Uint16Array(e),t,i)}};var Ni=class extends He{constructor(e,t,i){super(new Uint32Array(e),t,i)}};var _t=class extends He{constructor(e,t,i){super(new Float32Array(e),t,i)}},La=new Qe,Qt=new k,_n=new k,Bi=class{constructor(e=new k,t=-1){this.isSphere=!0,this.center=e,this.radius=t}set(e,t){return this.center.copy(e),this.radius=t,this}setFromPoints(e,t){let i=this.center;t!==void 0?i.copy(t):La.setFromPoints(e).getCenter(i);let n=0;for(let s=0,r=e.length;s<r;s++)n=Math.max(n,i.distanceToSquared(e[s]));return this.radius=Math.sqrt(n),this}copy(e){return this.center.copy(e.center),this.radius=e.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(e){return e.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(e){return e.distanceTo(this.center)-this.radius}intersectsSphere(e){let t=this.radius+e.radius;return e.center.distanceToSquared(this.center)<=t*t}intersectsBox(e){return e.intersectsSphere(this)}intersectsPlane(e){return Math.abs(e.distanceToPoint(this.center))<=this.radius}clampPoint(e,t){let i=this.center.distanceToSquared(e);return t.copy(e),i>this.radius*this.radius&&(t.sub(this.center).normalize(),t.multiplyScalar(this.radius).add(this.center)),t}getBoundingBox(e){return this.isEmpty()?(e.makeEmpty(),e):(e.set(this.center,this.center),e.expandByScalar(this.radius),e)}applyMatrix4(e){return this.center.applyMatrix4(e),this.radius=this.radius*e.getMaxScaleOnAxis(),this}translate(e){return this.center.add(e),this}expandByPoint(e){if(this.isEmpty())return this.center.copy(e),this.radius=0,this;Qt.subVectors(e,this.center);let t=Qt.lengthSq();if(t>this.radius*this.radius){let i=Math.sqrt(t),n=(i-this.radius)*.5;this.center.addScaledVector(Qt,n/i),this.radius+=n}return this}union(e){return e.isEmpty()?this:this.isEmpty()?(this.copy(e),this):(this.center.equals(e.center)===!0?this.radius=Math.max(this.radius,e.radius):(_n.subVectors(e.center,this.center).setLength(e.radius),this.expandByPoint(Qt.copy(e.center).add(_n)),this.expandByPoint(Qt.copy(e.center).sub(_n))),this)}equals(e){return e.center.equals(this.center)&&e.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(e){return this.radius=e.radius,this.center.fromArray(e.center),this}},Ia=0,Re=new Le,wn=new At,Bt=new k,we=new Qe,ei=new Qe,ue=new k,Ui=class o extends wt{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:Ia++}),this.uuid=Ki(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(e){return Array.isArray(e)?this.index=new(ma(e)?Ni:Fi)(e,1):this.index=e,this}setIndirect(e,t=0){return this.indirect=e,this.indirectOffset=t,this}getIndirect(){return this.indirect}getAttribute(e){return this.attributes[e]}setAttribute(e,t){return this.attributes[e]=t,this}deleteAttribute(e){return delete this.attributes[e],this}hasAttribute(e){return this.attributes[e]!==void 0}addGroup(e,t,i=0){this.groups.push({start:e,count:t,materialIndex:i})}clearGroups(){this.groups=[]}setDrawRange(e,t){this.drawRange.start=e,this.drawRange.count=t}applyMatrix4(e){let t=this.attributes.position;t!==void 0&&(t.applyMatrix4(e),t.needsUpdate=!0);let i=this.attributes.normal;if(i!==void 0){let s=new Z().getNormalMatrix(e);i.applyNormalMatrix(s),i.needsUpdate=!0}let n=this.attributes.tangent;return n!==void 0&&(n.transformDirection(e),n.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(e){return Re.makeRotationFromQuaternion(e),this.applyMatrix4(Re),this}rotateX(e){return Re.makeRotationX(e),this.applyMatrix4(Re),this}rotateY(e){return Re.makeRotationY(e),this.applyMatrix4(Re),this}rotateZ(e){return Re.makeRotationZ(e),this.applyMatrix4(Re),this}translate(e,t,i){return Re.makeTranslation(e,t,i),this.applyMatrix4(Re),this}scale(e,t,i){return Re.makeScale(e,t,i),this.applyMatrix4(Re),this}lookAt(e){return wn.lookAt(e),wn.updateMatrix(),this.applyMatrix4(wn.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Bt).negate(),this.translate(Bt.x,Bt.y,Bt.z),this}setFromPoints(e){let t=this.getAttribute("position");if(t===void 0){let i=[];for(let n=0,s=e.length;n<s;n++){let r=e[n];i.push(r.x,r.y,r.z||0)}this.setAttribute("position",new _t(i,3))}else{let i=Math.min(e.length,t.count);for(let n=0;n<i;n++){let s=e[n];t.setXYZ(n,s.x,s.y,s.z||0)}e.length>t.count&&de("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),t.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new Qe);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){se("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new k(-1/0,-1/0,-1/0),new k(1/0,1/0,1/0));return}if(e!==void 0){if(this.boundingBox.setFromBufferAttribute(e),t)for(let i=0,n=t.length;i<n;i++){let s=t[i];we.setFromBufferAttribute(s),this.morphTargetsRelative?(ue.addVectors(this.boundingBox.min,we.min),this.boundingBox.expandByPoint(ue),ue.addVectors(this.boundingBox.max,we.max),this.boundingBox.expandByPoint(ue)):(this.boundingBox.expandByPoint(we.min),this.boundingBox.expandByPoint(we.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&se('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Bi);let e=this.attributes.position,t=this.morphAttributes.position;if(e&&e.isGLBufferAttribute){se("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new k,1/0);return}if(e){let i=this.boundingSphere.center;if(we.setFromBufferAttribute(e),t)for(let s=0,r=t.length;s<r;s++){let l=t[s];ei.setFromBufferAttribute(l),this.morphTargetsRelative?(ue.addVectors(we.min,ei.min),we.expandByPoint(ue),ue.addVectors(we.max,ei.max),we.expandByPoint(ue)):(we.expandByPoint(ei.min),we.expandByPoint(ei.max))}we.getCenter(i);let n=0;for(let s=0,r=e.count;s<r;s++)ue.fromBufferAttribute(e,s),n=Math.max(n,i.distanceToSquared(ue));if(t)for(let s=0,r=t.length;s<r;s++){let l=t[s],c=this.morphTargetsRelative;for(let a=0,h=l.count;a<h;a++)ue.fromBufferAttribute(l,a),c&&(Bt.fromBufferAttribute(e,a),ue.add(Bt)),n=Math.max(n,i.distanceToSquared(ue))}this.boundingSphere.radius=Math.sqrt(n),isNaN(this.boundingSphere.radius)&&se('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let e=this.index,t=this.attributes;if(e===null||t.position===void 0||t.normal===void 0||t.uv===void 0){se("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let i=t.position,n=t.normal,s=t.uv,r=this.getAttribute("tangent");(r===void 0||r.count!==i.count)&&(r=new He(new Float32Array(4*i.count),4),this.setAttribute("tangent",r));let l=[],c=[],a=new Uint8Array(i.count);for(let I=0;I<i.count;I++)l[I]=new k,c[I]=new k;let h=new k,p=new k,u=new k,d=new fe,f=new fe,m=new fe,b=new k,_=new k;function g(I,G,X){a[I]=a[G]=a[X]=1,h.fromBufferAttribute(i,I),p.fromBufferAttribute(i,G),u.fromBufferAttribute(i,X),d.fromBufferAttribute(s,I),f.fromBufferAttribute(s,G),m.fromBufferAttribute(s,X),p.sub(h),u.sub(h),f.sub(d),m.sub(d);let V=1/(f.x*m.y-m.x*f.y);isFinite(V)&&(b.copy(p).multiplyScalar(m.y).addScaledVector(u,-f.y).multiplyScalar(V),_.copy(u).multiplyScalar(f.x).addScaledVector(p,-m.x).multiplyScalar(V),l[I].add(b),l[G].add(b),l[X].add(b),c[I].add(_),c[G].add(_),c[X].add(_))}let y=this.groups;y.length===0&&(y=[{start:0,count:e.count}]);for(let I=0,G=y.length;I<G;++I){let X=y[I],V=X.start,te=X.count;for(let re=V,J=V+te;re<J;re+=3)g(e.getX(re+0),e.getX(re+1),e.getX(re+2))}let v=new k,x=new k,T=new k,P=new k;function F(I){T.fromBufferAttribute(n,I),P.copy(T);let G=l[I];v.copy(G),v.sub(T.multiplyScalar(T.dot(G))).normalize(),x.crossVectors(P,G);let V=x.dot(c[I])<0?-1:1;r.setXYZW(I,v.x,v.y,v.z,V)}for(let I=0,G=i.count;I<G;++I)a[I]&&F(I);this._transformed=!0}computeVertexNormals(){let e=this.index,t=this.getAttribute("position");if(t!==void 0){let i=this.getAttribute("normal");if(i===void 0||i.count!==t.count)i=new He(new Float32Array(t.count*3),3),this.setAttribute("normal",i);else for(let u=0,d=i.count;u<d;u++)i.setXYZ(u,0,0,0);let n=new k,s=new k,r=new k,l=new k,c=new k,a=new k,h=new k,p=new k;if(e)for(let u=0,d=e.count;u<d;u+=3){let f=e.getX(u+0),m=e.getX(u+1),b=e.getX(u+2);n.fromBufferAttribute(t,f),s.fromBufferAttribute(t,m),r.fromBufferAttribute(t,b),h.subVectors(r,s),p.subVectors(n,s),h.cross(p),l.fromBufferAttribute(i,f),c.fromBufferAttribute(i,m),a.fromBufferAttribute(i,b),l.add(h),c.add(h),a.add(h),i.setXYZ(f,l.x,l.y,l.z),i.setXYZ(m,c.x,c.y,c.z),i.setXYZ(b,a.x,a.y,a.z)}else for(let u=0,d=t.count;u<d;u+=3)n.fromBufferAttribute(t,u+0),s.fromBufferAttribute(t,u+1),r.fromBufferAttribute(t,u+2),h.subVectors(r,s),p.subVectors(n,s),h.cross(p),i.setXYZ(u+0,h.x,h.y,h.z),i.setXYZ(u+1,h.x,h.y,h.z),i.setXYZ(u+2,h.x,h.y,h.z);this.normalizeNormals(),i.needsUpdate=!0}}normalizeNormals(){let e=this.attributes.normal;for(let t=0,i=e.count;t<i;t++)ue.fromBufferAttribute(e,t),ue.normalize(),e.setXYZ(t,ue.x,ue.y,ue.z)}toNonIndexed(){function e(l,c){let a=l.array,h=l.itemSize,p=l.normalized,u=new a.constructor(c.length*h),d=0,f=0;for(let m=0,b=c.length;m<b;m++){l.isInterleavedBufferAttribute?d=c[m]*l.data.stride+l.offset:d=c[m]*h;for(let _=0;_<h;_++)u[f++]=a[d++]}return new He(u,h,p)}if(this.index===null)return de("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let t=new o,i=this.index.array,n=this.attributes;for(let l in n){let c=n[l],a=e(c,i);t.setAttribute(l,a)}let s=this.morphAttributes;for(let l in s){let c=[],a=s[l];for(let h=0,p=a.length;h<p;h++){let u=a[h],d=e(u,i);c.push(d)}t.morphAttributes[l]=c}t.morphTargetsRelative=this.morphTargetsRelative;let r=this.groups;for(let l=0,c=r.length;l<c;l++){let a=r[l];t.addGroup(a.start,a.count,a.materialIndex)}return t}toJSON(){let e={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(e.uuid=this.uuid,e.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,e.name=this.name,Object.keys(this.userData).length>0&&(e.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let c=this.parameters;for(let a in c)c[a]!==void 0&&(e[a]=c[a]);return e}e.data={attributes:{}};let t=this.index;t!==null&&(e.data.index={type:t.array.constructor.name,array:Array.prototype.slice.call(t.array)});let i=this.attributes;for(let c in i){let a=i[c];e.data.attributes[c]=a.toJSON(e.data)}let n={},s=!1;for(let c in this.morphAttributes){let a=this.morphAttributes[c],h=[];for(let p=0,u=a.length;p<u;p++){let d=a[p];h.push(d.toJSON(e.data))}h.length>0&&(n[c]=h,s=!0)}s&&(e.data.morphAttributes=n,e.data.morphTargetsRelative=this.morphTargetsRelative);let r=this.groups;r.length>0&&(e.data.groups=JSON.parse(JSON.stringify(r)));let l=this.boundingSphere;return l!==null&&(e.data.boundingSphere=l.toJSON()),e}clone(){return new this.constructor().copy(this)}copy(e){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let t={};this.name=e.name;let i=e.index;i!==null&&this.setIndex(i.clone());let n=e.attributes;for(let a in n){let h=n[a];this.setAttribute(a,h.clone(t))}let s=e.morphAttributes;for(let a in s){let h=[],p=s[a];for(let u=0,d=p.length;u<d;u++)h.push(p[u].clone(t));this.morphAttributes[a]=h}this.morphTargetsRelative=e.morphTargetsRelative;let r=e.groups;for(let a=0,h=r.length;a<h;a++){let p=r[a];this.addGroup(p.start,p.count,p.materialIndex)}let l=e.boundingBox;l!==null&&(this.boundingBox=l.clone());let c=e.boundingSphere;return c!==null&&(this.boundingSphere=c.clone()),this.drawRange.start=e.drawRange.start,this.drawRange.count=e.drawRange.count,this.userData=e.userData,this._transformed=e._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Oi=class o extends Ui{constructor(e=[],t=[],i=1,n=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:e,indices:t,radius:i,detail:n};let s=[],r=[];l(n),a(i),h(),this.setAttribute("position",new _t(s,3)),this.setAttribute("normal",new _t(s.slice(),3)),this.setAttribute("uv",new _t(r,2)),n===0?this.computeVertexNormals():this.normalizeNormals();function l(g){let y=new k,v=new k,x=new k;for(let T=0;T<t.length;T+=3)d(t[T+0],y),d(t[T+1],v),d(t[T+2],x),c(y,v,x,g)}function c(g,y,v,x){let T=x+1,P=[];for(let F=0;F<=T;F++){P[F]=[];let I=g.clone().lerp(v,F/T),G=y.clone().lerp(v,F/T),X=T-F;for(let V=0;V<=X;V++)V===0&&F===T?P[F][V]=I:P[F][V]=I.clone().lerp(G,V/X)}for(let F=0;F<T;F++)for(let I=0;I<2*(T-F)-1;I++){let G=Math.floor(I/2);I%2===0?(u(P[F][G+1]),u(P[F+1][G]),u(P[F][G])):(u(P[F][G+1]),u(P[F+1][G+1]),u(P[F+1][G]))}}function a(g){let y=new k;for(let v=0;v<s.length;v+=3)y.x=s[v+0],y.y=s[v+1],y.z=s[v+2],y.normalize().multiplyScalar(g),s[v+0]=y.x,s[v+1]=y.y,s[v+2]=y.z}function h(){let g=new k;for(let y=0;y<s.length;y+=3){g.x=s[y+0],g.y=s[y+1],g.z=s[y+2];let v=b(g)/2/Math.PI+.5,x=_(g)/Math.PI+.5;r.push(v,1-x)}f(),p()}function p(){for(let g=0;g<r.length;g+=6){let y=r[g+0],v=r[g+2],x=r[g+4],T=Math.max(y,v,x),P=Math.min(y,v,x);T>.9&&P<.1&&(y<.2&&(r[g+0]+=1),v<.2&&(r[g+2]+=1),x<.2&&(r[g+4]+=1))}}function u(g){s.push(g.x,g.y,g.z)}function d(g,y){let v=g*3;y.x=e[v+0],y.y=e[v+1],y.z=e[v+2]}function f(){let g=new k,y=new k,v=new k,x=new k,T=new fe,P=new fe,F=new fe;for(let I=0,G=0;I<s.length;I+=9,G+=6){g.set(s[I+0],s[I+1],s[I+2]),y.set(s[I+3],s[I+4],s[I+5]),v.set(s[I+6],s[I+7],s[I+8]),T.set(r[G+0],r[G+1]),P.set(r[G+2],r[G+3]),F.set(r[G+4],r[G+5]),x.copy(g).add(y).add(v).divideScalar(3);let X=b(x);m(T,G+0,g,X),m(P,G+2,y,X),m(F,G+4,v,X)}}function m(g,y,v,x){x<0&&g.x===1&&(r[y]=g.x-1),v.x===0&&v.z===0&&(r[y]=x/2/Math.PI+.5)}function b(g){return Math.atan2(g.z,-g.x)}function _(g){return Math.atan2(-g.y,Math.sqrt(g.x*g.x+g.z*g.z))}}copy(e){return super.copy(e),this.parameters=Object.assign({},e.parameters),this}static fromJSON(e){return new o(e.vertices,e.indices,e.radius,e.detail)}};var si=class o extends Oi{constructor(e=1,t=0){let i=(1+Math.sqrt(5))/2,n=[-1,i,0,1,i,0,-1,-i,0,1,-i,0,0,-1,i,0,1,i,0,-1,-i,0,1,-i,i,0,-1,i,0,1,-i,0,-1,-i,0,1],s=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(n,s,e,t),this.type="IcosahedronGeometry",this.parameters={radius:e,detail:t}}static fromJSON(e){return new o(e.radius,e.detail)}};function js(o){let e={};for(let t in o){e[t]={};for(let i in o[t]){let n=o[t][i];if(Fs(n))n.isRenderTargetTexture?(de("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),e[t][i]=null):e[t][i]=n.clone();else if(Array.isArray(n))if(Fs(n[0])){let s=[];for(let r=0,l=n.length;r<l;r++)s[r]=n[r].clone();e[t][i]=s}else e[t][i]=n.slice();else e[t][i]=n}}return e}function be(o){let e={};for(let t=0;t<o.length;t++){let i=js(o[t]);for(let n in i)e[n]=i[n]}return e}function Fs(o){return o&&(o.isColor||o.isMatrix3||o.isMatrix4||o.isVector2||o.isVector3||o.isVector4||o.isTexture||o.isQuaternion)}function Ut(o,e){return!o||o.constructor===e?o:typeof e.BYTES_PER_ELEMENT=="number"?new e(o):Array.prototype.slice.call(o)}function Ti(o){return o!==void 0&&o.inTangents!==void 0&&o.outTangents!==void 0}var et=class{constructor(e,t,i,n){this.parameterPositions=e,this._cachedIndex=0,this.resultBuffer=n!==void 0?n:new t.constructor(i),this.sampleValues=t,this.valueSize=i,this.settings=null,this.DefaultSettings_={}}evaluate(e){let t=this.parameterPositions,i=this._cachedIndex,n=t[i],s=t[i-1];i:{e:{let r;t:{n:if(!(e<n)){for(let l=i+2;;){if(n===void 0){if(e<s)break n;return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}if(i===l)break;if(s=n,n=t[++i],e<n)break e}r=t.length;break t}if(!(e>=s)){let l=t[1];e<l&&(i=2,s=l);for(let c=i-2;;){if(s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===c)break;if(n=s,s=t[--i-1],e>=s)break e}r=i,i=0;break t}break i}for(;i<r;){let l=i+r>>>1;e<t[l]?r=l:i=l+1}if(n=t[i],s=t[i-1],s===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===void 0)return i=t.length,this._cachedIndex=i,this.copySampleValue_(i-1)}this._cachedIndex=i,this.intervalChanged_(i,s,n)}return this.interpolate_(i,s,e,n)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(e){let t=this.resultBuffer,i=this.sampleValues,n=this.valueSize,s=e*n;for(let r=0;r!==n;++r)t[r]=i[s+r];return t}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},zi=class extends et{constructor(e,t,i,n){super(e,t,i,n),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Fn,endingEnd:Fn}}intervalChanged_(e,t,i){let n=this.parameterPositions,s=e-2,r=e+1,l=n[s],c=n[r];if(l===void 0)switch(this.getSettings_().endingStart){case Nn:s=e,l=2*t-i;break;case Bn:s=n.length-2,l=t+n[s]-n[s+1];break;default:s=e,l=i}if(c===void 0)switch(this.getSettings_().endingEnd){case Nn:r=e,c=2*i-t;break;case Bn:r=1,c=i+n[1]-n[0];break;default:r=e-1,c=t}let a=(i-t)*.5,h=this.valueSize;this._weightPrev=a/(t-l),this._weightNext=a/(c-i),this._offsetPrev=s*h,this._offsetNext=r*h}interpolate_(e,t,i,n){let s=this.resultBuffer,r=this.sampleValues,l=this.valueSize,c=e*l,a=c-l,h=this._offsetPrev,p=this._offsetNext,u=this._weightPrev,d=this._weightNext,f=(i-t)/(n-t),m=f*f,b=m*f,_=-u*b+2*u*m-u*f,g=(1+u)*b+(-1.5-2*u)*m+(-.5+u)*f+1,y=(-1-d)*b+(1.5+d)*m+.5*f,v=d*b-d*m;for(let x=0;x!==l;++x)s[x]=_*r[h+x]+g*r[a+x]+y*r[c+x]+v*r[p+x];return s}},Hi=class extends et{constructor(e,t,i,n){super(e,t,i,n)}interpolate_(e,t,i,n){let s=this.resultBuffer,r=this.sampleValues,l=this.valueSize,c=e*l,a=c-l,h=(i-t)/(n-t),p=1-h;for(let u=0;u!==l;++u)s[u]=r[a+u]*p+r[c+u]*h;return s}},Gi=class extends et{constructor(e,t,i,n){super(e,t,i,n)}interpolate_(e){return this.copySampleValue_(e-1)}},Vi=class extends et{interpolate_(e,t,i,n){let s=this.resultBuffer,r=this.sampleValues,l=this.valueSize,c=e*l,a=c-l,h=this.inTangents,p=this.outTangents;if(!h||!p){let f=(i-t)/(n-t),m=1-f;for(let b=0;b!==l;++b)s[b]=r[a+b]*m+r[c+b]*f;return s}let u=l*2,d=e-1;for(let f=0;f!==l;++f){let m=r[a+f],b=r[c+f],_=d*u+f*2,g=p[_],y=p[_+1],v=e*u+f*2,x=h[v],T=h[v+1],P=Fa(i,t,g,x,n);s[f]=Qs(P,m,y,T,b)}return s}};function Qs(o,e,t,i,n){let s=1-o;return s*s*s*e+3*s*s*o*t+3*s*o*o*i+o*o*o*n}function Da(o,e,t,i,n){let s=1-o;return 3*s*s*(t-e)+6*s*o*(i-t)+3*o*o*(n-i)}function Fa(o,e,t,i,n){let s=(o-e)/(n-e);for(let r=0;r<8;r++){let l=Qs(s,e,t,i,n)-o;if(Math.abs(l)<1e-10)break;let c=Da(s,e,t,i,n);if(Math.abs(c)<1e-10)break;s=Math.max(0,Math.min(1,s-l/c))}return s}var Me=class{constructor(e,t,i,n){if(e===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(t===void 0||t.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+e);this.name=e,this.times=Ut(t,this.TimeBufferType),this.values=Ut(i,this.ValueBufferType),this.setInterpolation(n||this.DefaultInterpolation)}static toJSON(e){let t=e.constructor,i;if(t.toJSON!==this.toJSON)i=t.toJSON(e);else{i={name:e.name,times:Ut(e.times,Array),values:Ut(e.values,Array)};let n=e.getInterpolation();n!==e.DefaultInterpolation&&(i.interpolation=n),Ti(e.settings)&&(i.settings={inTangents:Ut(e.settings.inTangents,Array),outTangents:Ut(e.settings.outTangents,Array)})}return i.type=e.ValueTypeName,i}InterpolantFactoryMethodDiscrete(e){return new Gi(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodLinear(e){return new Hi(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodSmooth(e){return new zi(this.times,this.values,this.getValueSize(),e)}InterpolantFactoryMethodBezier(e){let t=new Vi(this.times,this.values,this.getValueSize(),e);return this.settings&&(t.inTangents=this.settings.inTangents,t.outTangents=this.settings.outTangents),t}setInterpolation(e){let t;switch(e){case ni:t=this.InterpolantFactoryMethodDiscrete;break;case Pi:t=this.InterpolantFactoryMethodLinear;break;case Ei:t=this.InterpolantFactoryMethodSmooth;break;case Dn:t=this.InterpolantFactoryMethodBezier;break}if(t===void 0){let i="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(e!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(i);return de("KeyframeTrack:",i),this}return this.createInterpolant=t,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return ni;case this.InterpolantFactoryMethodLinear:return Pi;case this.InterpolantFactoryMethodSmooth:return Ei;case this.InterpolantFactoryMethodBezier:return Dn}}getValueSize(){return this.values.length/this.times.length}shift(e){if(e!==0){let t=this.times;for(let i=0,n=t.length;i!==n;++i)t[i]+=e;Ti(this.settings)&&(Ns(this.settings.inTangents,e),Ns(this.settings.outTangents,e))}return this}scale(e){if(e!==1){let t=this.times;for(let i=0,n=t.length;i!==n;++i)t[i]*=e;Ti(this.settings)&&(Bs(this.settings.inTangents,e),Bs(this.settings.outTangents,e))}return this}trim(e,t){let i=this.times,n=i.length,s=0,r=n-1;for(;s!==n&&i[s]<e;)++s;for(;r!==-1&&i[r]>t;)--r;if(++r,s!==0||r!==n){s>=r&&(r=Math.max(r,1),s=r-1);let l=this.getValueSize();this.times=i.slice(s,r),this.values=this.values.slice(s*l,r*l)}return this}validate(){let e=!0,t=this.getValueSize();t-Math.floor(t)!==0&&(se("KeyframeTrack: Invalid value size in track.",this),e=!1);let i=this.times,n=this.values,s=i.length;s===0&&(se("KeyframeTrack: Track is empty.",this),e=!1);let r=null;for(let l=0;l!==s;l++){let c=i[l];if(typeof c=="number"&&isNaN(c)){se("KeyframeTrack: Time is not a valid number.",this,l,c),e=!1;break}if(r!==null&&r>c){se("KeyframeTrack: Out of order keys.",this,l,c,r),e=!1;break}r=c}if(n!==void 0&&ga(n))for(let l=0,c=n.length;l!==c;++l){let a=n[l];if(isNaN(a)){se("KeyframeTrack: Value is not a valid number.",this,l,a),e=!1;break}}return e}optimize(){let e=this.times.slice(),t=this.values.slice(),i=this.getValueSize(),n=this.getInterpolation()===Ei,s=e.length-1,r=1;for(let l=1;l<s;++l){let c=!1,a=e[l],h=e[l+1];if(a!==h&&(l!==1||a!==e[0]))if(n)c=!0;else{let p=l*i,u=p-i,d=p+i;for(let f=0;f!==i;++f){let m=t[p+f];if(m!==t[u+f]||m!==t[d+f]){c=!0;break}}}if(c){if(l!==r){e[r]=e[l];let p=l*i,u=r*i;for(let d=0;d!==i;++d)t[u+d]=t[p+d]}++r}}if(s>0){e[r]=e[s];for(let l=s*i,c=r*i,a=0;a!==i;++a)t[c+a]=t[l+a];++r}return r!==e.length?(this.times=e.slice(0,r),this.values=t.slice(0,r*i)):(this.times=e,this.values=t),this}clone(){let e=this.times.slice(),t=this.values.slice(),i=this.constructor,n=new i(this.name,e,t);return n.createInterpolant=this.createInterpolant,Ti(this.settings)&&(n.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),n}};function Ns(o,e){for(let t=0,i=o.length;t!==i;t+=2)o[t]+=e}function Bs(o,e){for(let t=0,i=o.length;t!==i;t+=2)o[t]*=e}Me.prototype.ValueTypeName="";Me.prototype.TimeBufferType=Float32Array;Me.prototype.ValueBufferType=Float32Array;Me.prototype.DefaultInterpolation=Pi;var tt=class extends Me{constructor(e,t,i){super(e,t,i)}};tt.prototype.ValueTypeName="bool";tt.prototype.ValueBufferType=Array;tt.prototype.DefaultInterpolation=ni;tt.prototype.InterpolantFactoryMethodLinear=void 0;tt.prototype.InterpolantFactoryMethodSmooth=void 0;var Wi=class extends Me{constructor(e,t,i,n){super(e,t,i,n)}};Wi.prototype.ValueTypeName="color";var Xi=class extends Me{constructor(e,t,i,n){super(e,t,i,n)}};Xi.prototype.ValueTypeName="number";var qi=class extends et{constructor(e,t,i,n){super(e,t,i,n)}interpolate_(e,t,i,n){let s=this.resultBuffer,r=this.sampleValues,l=this.valueSize,c=(i-t)/(n-t),a=e*l;for(let h=a+l;a!==h;a+=4)Ge.slerpFlat(s,0,r,a-l,r,a,c);return s}},ri=class extends Me{constructor(e,t,i,n){super(e,t,i,n)}InterpolantFactoryMethodLinear(e){return new qi(this.times,this.values,this.getValueSize(),e)}};ri.prototype.ValueTypeName="quaternion";ri.prototype.InterpolantFactoryMethodSmooth=void 0;var it=class extends Me{constructor(e,t,i){super(e,t,i)}};it.prototype.ValueTypeName="string";it.prototype.ValueBufferType=Array;it.prototype.DefaultInterpolation=ni;it.prototype.InterpolantFactoryMethodLinear=void 0;it.prototype.InterpolantFactoryMethodSmooth=void 0;var Yi=class extends Me{constructor(e,t,i,n){super(e,t,i,n)}};Yi.prototype.ValueTypeName="vector";var Zi=class{constructor(e,t,i){let n=this,s=!1,r=0,l=0,c,a=[];this.onStart=void 0,this.onLoad=e,this.onProgress=t,this.onError=i,this._abortController=null,this.itemStart=function(h){l++,s===!1&&n.onStart!==void 0&&n.onStart(h,r,l),s=!0},this.itemEnd=function(h){r++,n.onProgress!==void 0&&n.onProgress(h,r,l),r===l&&(s=!1,n.onLoad!==void 0&&n.onLoad())},this.itemError=function(h){n.onError!==void 0&&n.onError(h)},this.resolveURL=function(h){return h=h.normalize("NFC"),c?c(h):h},this.setURLModifier=function(h){return c=h,this},this.addHandler=function(h,p){return a.push(h,p),this},this.removeHandler=function(h){let p=a.indexOf(h);return p!==-1&&a.splice(p,2),this},this.getHandler=function(h){for(let p=0,u=a.length;p<u;p+=2){let d=a[p],f=a[p+1];if(d.global&&(d.lastIndex=0),d.test(h))return f}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},er=new Zi,Ji=class{constructor(e){this.manager=e!==void 0?e:er,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(e,t){let i=this;return new Promise(function(n,s){i.load(e,n,t,s)})}parse(){}setCrossOrigin(e){return this.crossOrigin=e,this}setWithCredentials(e){return this.withCredentials=e,this}setPath(e){return this.path=e,this}setResourcePath(e){return this.resourcePath=e,this}setRequestHeader(e){return this.requestHeader=e,this}setPriority(e){return this.priority=e,this}setCache(e){return this.cache=e,this}abort(){return this}};Ji.DEFAULT_MATERIAL_NAME="__DEFAULT";var ts="\\[\\]\\.:\\/",Na=new RegExp("["+ts+"]","g"),is="[^"+ts+"]",Ba="[^"+ts.replace("\\.","")+"]",Ua=/((?:WC+[\/:])*)/.source.replace("WC",is),Oa=/(WCOD+)?/.source.replace("WCOD",Ba),za=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",is),Ha=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",is),Ga=new RegExp("^"+Ua+Oa+za+Ha+"$"),Va=["material","materials","bones","map"],Vn=class{constructor(e,t,i){let n=i||ie.parseTrackName(t);this._targetGroup=e,this._bindings=e.subscribe_(t,n)}getValue(e,t){this.bind();let i=this._targetGroup.nCachedObjects_,n=this._bindings[i];n!==void 0&&n.getValue(e,t)}setValue(e,t){let i=this._bindings;for(let n=this._targetGroup.nCachedObjects_,s=i.length;n!==s;++n)i[n].setValue(e,t)}bind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].bind()}unbind(){let e=this._bindings;for(let t=this._targetGroup.nCachedObjects_,i=e.length;t!==i;++t)e[t].unbind()}},ie=class o{constructor(e,t,i){this.path=t,this.parsedPath=i||o.parseTrackName(t),this.node=o.findNode(e,this.parsedPath.nodeName),this.rootNode=e,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(e,t,i){return e&&e.isAnimationObjectGroup?new o.Composite(e,t,i):new o(e,t,i)}static sanitizeNodeName(e){return e.replace(/\s/g,"_").replace(Na,"")}static parseTrackName(e){let t=Ga.exec(e);if(t===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+e);let i={nodeName:t[2],objectName:t[3],objectIndex:t[4],propertyName:t[5],propertyIndex:t[6]},n=i.nodeName&&i.nodeName.lastIndexOf(".");if(n!==void 0&&n!==-1){let s=i.nodeName.substring(n+1);Va.indexOf(s)!==-1&&(i.nodeName=i.nodeName.substring(0,n),i.objectName=s)}if(i.propertyName===null||i.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+e);return i}static findNode(e,t){if(t===void 0||t===""||t==="."||t===-1||t===e.name||t===e.uuid)return e;if(e.skeleton){let i=e.skeleton.getBoneByName(t);if(i!==void 0)return i}if(e.children){let i=function(s){for(let r=0;r<s.length;r++){let l=s[r];if(l.name===t||l.uuid===t)return l;let c=i(l.children);if(c)return c}return null},n=i(e.children);if(n)return n}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(e,t){e[t]=this.targetObject[this.propertyName]}_getValue_array(e,t){let i=this.resolvedProperty;for(let n=0,s=i.length;n!==s;++n)e[t++]=i[n]}_getValue_arrayElement(e,t){e[t]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(e,t){this.resolvedProperty.toArray(e,t)}_setValue_direct(e,t){this.targetObject[this.propertyName]=e[t]}_setValue_direct_setNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(e,t){this.targetObject[this.propertyName]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(e,t){let i=this.resolvedProperty;for(let n=0,s=i.length;n!==s;++n)i[n]=e[t++]}_setValue_array_setNeedsUpdate(e,t){let i=this.resolvedProperty;for(let n=0,s=i.length;n!==s;++n)i[n]=e[t++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(e,t){let i=this.resolvedProperty;for(let n=0,s=i.length;n!==s;++n)i[n]=e[t++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(e,t){this.resolvedProperty[this.propertyIndex]=e[t]}_setValue_arrayElement_setNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty[this.propertyIndex]=e[t],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(e,t){this.resolvedProperty.fromArray(e,t)}_setValue_fromArray_setNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(e,t){this.resolvedProperty.fromArray(e,t),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(e,t){this.bind(),this.getValue(e,t)}_setValue_unbound(e,t){this.bind(),this.setValue(e,t)}bind(){let e=this.node,t=this.parsedPath,i=t.objectName,n=t.propertyName,s=t.propertyIndex;if(e||(e=o.findNode(this.rootNode,t.nodeName),this.node=e),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!e){de("PropertyBinding: No target node found for track: "+this.path+".");return}if(i){let a=t.objectIndex;switch(i){case"materials":if(!e.material){se("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.materials){se("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}e=e.material.materials;break;case"bones":if(!e.skeleton){se("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}e=e.skeleton.bones;for(let h=0;h<e.length;h++)if(e[h].name===a){a=h;break}break;case"map":if("map"in e){e=e.map;break}if(!e.material){se("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!e.material.map){se("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}e=e.material.map;break;default:if(e[i]===void 0){se("PropertyBinding: Can not bind to objectName of node undefined.",this);return}e=e[i]}if(a!==void 0){if(e[a]===void 0){se("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,e);return}e=e[a]}}let r=e[n];if(r===void 0){let a=t.nodeName;se("PropertyBinding: Trying to update property for track: "+a+"."+n+" but it wasn't found.",e);return}let l=this.Versioning.None;this.targetObject=e,e.isMaterial===!0?l=this.Versioning.NeedsUpdate:e.isObject3D===!0&&(l=this.Versioning.MatrixWorldNeedsUpdate);let c=this.BindingType.Direct;if(s!==void 0){if(n==="morphTargetInfluences"){if(!e.geometry){se("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!e.geometry.morphAttributes){se("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}e.morphTargetDictionary[s]!==void 0&&(s=e.morphTargetDictionary[s])}c=this.BindingType.ArrayElement,this.resolvedProperty=r,this.propertyIndex=s}else r.fromArray!==void 0&&r.toArray!==void 0?(c=this.BindingType.HasFromToArray,this.resolvedProperty=r):Array.isArray(r)?(c=this.BindingType.EntireArray,this.resolvedProperty=r):this.propertyName=n;this.getValue=this.GetterByBindingType[c],this.setValue=this.SetterByBindingTypeAndVersioning[c][l]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};ie.Composite=Vn;ie.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};ie.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};ie.prototype.GetterByBindingType=[ie.prototype._getValue_direct,ie.prototype._getValue_array,ie.prototype._getValue_arrayElement,ie.prototype._getValue_toArray];ie.prototype.SetterByBindingTypeAndVersioning=[[ie.prototype._setValue_direct,ie.prototype._setValue_direct_setNeedsUpdate,ie.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_array,ie.prototype._setValue_array_setNeedsUpdate,ie.prototype._setValue_array_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_arrayElement,ie.prototype._setValue_arrayElement_setNeedsUpdate,ie.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[ie.prototype._setValue_fromArray,ie.prototype._setValue_fromArray_setNeedsUpdate,ie.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var ih=new Float32Array(1);var Wn=class{static{this.prototype.isMatrix2=!0}constructor(e,t,i,n){this.elements=[1,0,0,1],e!==void 0&&this.set(e,t,i,n)}identity(){return this.set(1,0,0,1),this}fromArray(e,t=0){for(let i=0;i<4;i++)this.elements[i]=e[i+t];return this}set(e,t,i,n){let s=this.elements;return s[0]=e,s[2]=t,s[1]=i,s[3]=n,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?de("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var Wa=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,Xa=`#ifdef USE_ALPHAHASH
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
#endif`,qa=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,Ya=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Za=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Ja=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,Ka=`#ifdef USE_AOMAP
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
#endif`,$a=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,ja=`#ifdef USE_BATCHING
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
#endif`,Qa=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,eo=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,to=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,io=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,no=`#ifdef USE_IRIDESCENCE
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
#endif`,so=`#ifdef USE_BUMPMAP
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
#endif`,ro=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,ao=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,oo=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,lo=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,co=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,ho=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,uo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,fo=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,po=`#define PI 3.141592653589793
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
} // validated`,mo=`vec3 transformedNormal = objectNormal;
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
#endif`,go=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,yo=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,vo=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,bo=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,xo="gl_FragColor = linearToOutputTexel( gl_FragColor );",So=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,_o=`#ifdef USE_ENVMAP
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
#endif`,wo=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Mo=`#ifdef USE_ENVMAP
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
#endif`,Ao=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,To=`#ifdef USE_ENVMAP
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
#endif`,Eo=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,Co=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,Ro=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,Po=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,ko=`#ifdef USE_GRADIENTMAP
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
}`,Lo=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,Io=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,Do=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,Fo=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,No=`#ifdef USE_ENVMAP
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
#endif`,Bo=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,Uo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,Oo=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,zo=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,Ho=`PhysicalMaterial material;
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
#endif`,Go=`uniform sampler2D dfgLUT;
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
}`,Vo=`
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
#endif`,Wo=`#if defined( RE_IndirectDiffuse )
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
#endif`,Xo=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,qo=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,Yo=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,Zo=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Jo=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Ko=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,$o=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,jo=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Qo=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,el=`#if defined( USE_POINTS_UV )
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
#endif`,tl=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,il=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,nl=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,sl=`#if defined( USE_MORPHCOLORS )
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
#endif`,rl=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,al=`#ifdef USE_MORPHTARGETS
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
#endif`,ol=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,ll=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,cl=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,hl=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,ul=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,dl=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,fl=`#ifdef USE_NORMALMAP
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
#endif`,pl=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,ml=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,gl=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,yl=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,vl=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,bl=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,xl=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Sl=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,_l=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,wl=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Ml=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,Al=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Tl=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,El=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,Cl=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,Rl=`float getShadowMask() {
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
}`,Pl=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,kl=`#ifdef USE_SKINNING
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
#endif`,Ll=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,Il=`#ifdef USE_SKINNING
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
#endif`,Dl=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,Fl=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,Nl=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,Bl=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,Ul=`#ifdef USE_TRANSMISSION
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
#endif`,Ol=`#ifdef USE_TRANSMISSION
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
#endif`,zl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Hl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Gl=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,Vl=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,Wl=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,Xl=`uniform sampler2D t2D;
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
}`,ql=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Yl=`uniform float backgroundBlurriness;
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
}`,Zl=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Jl=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Kl=`#include <common>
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
}`,$l=`#if DEPTH_PACKING == 3200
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
}`,jl=`#define DISTANCE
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
}`,Ql=`#define DISTANCE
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
}`,ec=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,tc=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,ic=`uniform float scale;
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
}`,nc=`uniform vec3 diffuse;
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
}`,sc=`#include <common>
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
}`,rc=`uniform vec3 diffuse;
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
}`,ac=`#define LAMBERT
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
}`,oc=`#define LAMBERT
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
}`,lc=`#define MATCAP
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
}`,cc=`#define MATCAP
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
}`,hc=`#define NORMAL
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
}`,uc=`#define NORMAL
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
}`,dc=`#define PHONG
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
}`,fc=`#define PHONG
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
}`,pc=`#define STANDARD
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
}`,mc=`#define STANDARD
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
}`,gc=`#define TOON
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
}`,yc=`#define TOON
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
}`,vc=`uniform float size;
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
}`,bc=`uniform vec3 diffuse;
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
}`,xc=`#include <common>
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
}`,Sc=`uniform vec3 color;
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
}`,_c=`uniform float rotation;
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
}`,wc=`uniform vec3 diffuse;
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
}`,j={alphahash_fragment:Wa,alphahash_pars_fragment:Xa,alphamap_fragment:qa,alphamap_pars_fragment:Ya,alphatest_fragment:Za,alphatest_pars_fragment:Ja,aomap_fragment:Ka,aomap_pars_fragment:$a,batching_pars_vertex:ja,batching_vertex:Qa,begin_vertex:eo,beginnormal_vertex:to,bsdfs:io,iridescence_fragment:no,bumpmap_pars_fragment:so,clipping_planes_fragment:ro,clipping_planes_pars_fragment:ao,clipping_planes_pars_vertex:oo,clipping_planes_vertex:lo,color_fragment:co,color_pars_fragment:ho,color_pars_vertex:uo,color_vertex:fo,common:po,defaultnormal_vertex:mo,displacementmap_pars_vertex:go,displacementmap_vertex:yo,emissivemap_fragment:vo,emissivemap_pars_fragment:bo,colorspace_fragment:xo,colorspace_pars_fragment:So,envmap_fragment:_o,envmap_common_pars_fragment:wo,envmap_pars_fragment:Mo,envmap_pars_vertex:Ao,envmap_physical_pars_fragment:No,envmap_vertex:To,fog_vertex:Eo,fog_pars_vertex:Co,fog_fragment:Ro,fog_pars_fragment:Po,gradientmap_pars_fragment:ko,lightmap_pars_fragment:Lo,lights_lambert_fragment:Io,lights_lambert_pars_fragment:Do,lights_pars_begin:Fo,lights_toon_fragment:Bo,lights_toon_pars_fragment:Uo,lights_phong_fragment:Oo,lights_phong_pars_fragment:zo,lights_physical_fragment:Ho,lights_physical_pars_fragment:Go,lights_fragment_begin:Vo,lights_fragment_maps:Wo,lights_fragment_end:Xo,lightprobes_pars_fragment:qo,logdepthbuf_fragment:Yo,logdepthbuf_pars_fragment:Zo,logdepthbuf_pars_vertex:Jo,logdepthbuf_vertex:Ko,map_fragment:$o,map_pars_fragment:jo,map_particle_fragment:Qo,map_particle_pars_fragment:el,metalnessmap_fragment:tl,metalnessmap_pars_fragment:il,morphinstance_vertex:nl,morphcolor_vertex:sl,morphnormal_vertex:rl,morphtarget_pars_vertex:al,morphtarget_vertex:ol,normal_fragment_begin:ll,normal_fragment_maps:cl,normal_pars_fragment:hl,normal_pars_vertex:ul,normal_vertex:dl,normalmap_pars_fragment:fl,clearcoat_normal_fragment_begin:pl,clearcoat_normal_fragment_maps:ml,clearcoat_pars_fragment:gl,iridescence_pars_fragment:yl,opaque_fragment:vl,packing:bl,premultiplied_alpha_fragment:xl,project_vertex:Sl,dithering_fragment:_l,dithering_pars_fragment:wl,roughnessmap_fragment:Ml,roughnessmap_pars_fragment:Al,shadowmap_pars_fragment:Tl,shadowmap_pars_vertex:El,shadowmap_vertex:Cl,shadowmask_pars_fragment:Rl,skinbase_vertex:Pl,skinning_pars_vertex:kl,skinning_vertex:Ll,skinnormal_vertex:Il,specularmap_fragment:Dl,specularmap_pars_fragment:Fl,tonemapping_fragment:Nl,tonemapping_pars_fragment:Bl,transmission_fragment:Ul,transmission_pars_fragment:Ol,uv_pars_fragment:zl,uv_pars_vertex:Hl,uv_vertex:Gl,worldpos_vertex:Vl,background_vert:Wl,background_frag:Xl,backgroundCube_vert:ql,backgroundCube_frag:Yl,cube_vert:Zl,cube_frag:Jl,depth_vert:Kl,depth_frag:$l,distance_vert:jl,distance_frag:Ql,equirect_vert:ec,equirect_frag:tc,linedashed_vert:ic,linedashed_frag:nc,meshbasic_vert:sc,meshbasic_frag:rc,meshlambert_vert:ac,meshlambert_frag:oc,meshmatcap_vert:lc,meshmatcap_frag:cc,meshnormal_vert:hc,meshnormal_frag:uc,meshphong_vert:dc,meshphong_frag:fc,meshphysical_vert:pc,meshphysical_frag:mc,meshtoon_vert:gc,meshtoon_frag:yc,points_vert:vc,points_frag:bc,shadow_vert:xc,shadow_frag:Sc,sprite_vert:_c,sprite_frag:wc},B={common:{diffuse:{value:new pe(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new Z},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new Z}},envmap:{envMap:{value:null},envMapRotation:{value:new Z},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new Z}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new Z}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new Z},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new Z},normalScale:{value:new fe(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new Z},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new Z}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new Z}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new Z}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new pe(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new pe(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0},uvTransform:{value:new Z}},sprite:{diffuse:{value:new pe(16777215)},opacity:{value:1},center:{value:new fe(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new Z},alphaMap:{value:null},alphaMapTransform:{value:new Z},alphaTest:{value:0}}},tr={basic:{uniforms:be([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.fog]),vertexShader:j.meshbasic_vert,fragmentShader:j.meshbasic_frag},lambert:{uniforms:be([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.fog,B.lights,{emissive:{value:new pe(0)},envMapIntensity:{value:1}}]),vertexShader:j.meshlambert_vert,fragmentShader:j.meshlambert_frag},phong:{uniforms:be([B.common,B.specularmap,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.fog,B.lights,{emissive:{value:new pe(0)},specular:{value:new pe(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:j.meshphong_vert,fragmentShader:j.meshphong_frag},standard:{uniforms:be([B.common,B.envmap,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.roughnessmap,B.metalnessmap,B.fog,B.lights,{emissive:{value:new pe(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:j.meshphysical_vert,fragmentShader:j.meshphysical_frag},toon:{uniforms:be([B.common,B.aomap,B.lightmap,B.emissivemap,B.bumpmap,B.normalmap,B.displacementmap,B.gradientmap,B.fog,B.lights,{emissive:{value:new pe(0)}}]),vertexShader:j.meshtoon_vert,fragmentShader:j.meshtoon_frag},matcap:{uniforms:be([B.common,B.bumpmap,B.normalmap,B.displacementmap,B.fog,{matcap:{value:null}}]),vertexShader:j.meshmatcap_vert,fragmentShader:j.meshmatcap_frag},points:{uniforms:be([B.points,B.fog]),vertexShader:j.points_vert,fragmentShader:j.points_frag},dashed:{uniforms:be([B.common,B.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:j.linedashed_vert,fragmentShader:j.linedashed_frag},depth:{uniforms:be([B.common,B.displacementmap]),vertexShader:j.depth_vert,fragmentShader:j.depth_frag},normal:{uniforms:be([B.common,B.bumpmap,B.normalmap,B.displacementmap,{opacity:{value:1}}]),vertexShader:j.meshnormal_vert,fragmentShader:j.meshnormal_frag},sprite:{uniforms:be([B.sprite,B.fog]),vertexShader:j.sprite_vert,fragmentShader:j.sprite_frag},background:{uniforms:{uvTransform:{value:new Z},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:j.background_vert,fragmentShader:j.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new Z}},vertexShader:j.backgroundCube_vert,fragmentShader:j.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:j.cube_vert,fragmentShader:j.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:j.equirect_vert,fragmentShader:j.equirect_frag},distance:{uniforms:be([B.common,B.displacementmap,{referencePosition:{value:new k},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:j.distance_vert,fragmentShader:j.distance_frag},shadow:{uniforms:be([B.lights,B.fog,{color:{value:new pe(0)},opacity:{value:1}}]),vertexShader:j.shadow_vert,fragmentShader:j.shadow_frag}};tr.physical={uniforms:be([tr.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new Z},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new Z},clearcoatNormalScale:{value:new fe(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new Z},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new Z},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new Z},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new Z},sheen:{value:0},sheenColor:{value:new pe(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new Z},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new Z},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new Z},transmissionSamplerSize:{value:new fe},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new Z},attenuationDistance:{value:0},attenuationColor:{value:new pe(0)},specularColor:{value:new pe(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new Z},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new Z},anisotropyVector:{value:new fe},anisotropyMap:{value:null},anisotropyMapTransform:{value:new Z}}]),vertexShader:j.meshphysical_vert,fragmentShader:j.meshphysical_frag};var Mc=new Z;Mc.set(-1,0,0,0,1,0,0,0,1);var L0={[Xn]:"LINEAR_TONE_MAPPING",[qn]:"REINHARD_TONE_MAPPING",[Yn]:"CINEON_TONE_MAPPING",[Zn]:"ACES_FILMIC_TONE_MAPPING",[Kn]:"AGX_TONE_MAPPING",[$n]:"NEUTRAL_TONE_MAPPING",[Jn]:"CUSTOM_TONE_MAPPING"};var I0=new Float32Array(16),D0=new Float32Array(9),F0=new Float32Array(4);var N0={[Xn]:"Linear",[qn]:"Reinhard",[Yn]:"Cineon",[Zn]:"ACESFilmic",[Kn]:"AgX",[$n]:"Neutral",[Jn]:"Custom"};var B0={[Us]:"SHADOWMAP_TYPE_PCF",[Os]:"SHADOWMAP_TYPE_VSM"};var U0={[Vs]:"ENVMAP_MODE_REFRACTION"};var O0={[zs]:"ENVMAP_BLENDING_MULTIPLY",[Hs]:"ENVMAP_BLENDING_MIX",[Gs]:"ENVMAP_BLENDING_ADD"};var Ac=new Z;Ac.set(-1,0,0,0,1,0,0,0,1);var z0=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);var ns=pa(ir(),1);var ae=new k(-2.52,.68,4.32);var J0={arrayStride:64,stepMode:"instance",attributes:Array.from({length:4},(o,e)=>({shaderLocation:3+e,format:"float32x4",offset:16*e}))};function Tc(o){let e=new DataView(o.buffer,o.byteOffset,o.byteLength),t=[],i=0,n=0,s=0;for(;i<o.byteLength;){let c=e.getUint32(i,!0),a=e.getUint32(i+4,!0);t.push({base:n,count:c,start:s,length:a}),n+=c,s+=a,i+=8+c*16+a*2,i+=i%4}let r=new Float32Array(n*8),l=new Uint32Array(s);i=0;for(let{base:c,count:a,start:h,length:p}of t){i+=8;for(let u=0;u<a;u++)for(let d=0;d<8;d++)r[(c+u)*8+d]=e.getInt16(i,!0)/(d<3?8192:d<6?32767:16384),i+=2;for(let u=0;u<p;u++,i+=2)l[h+u]=c+e.getUint16(i,!0);i+=i%4}return{meshes:t,vertices:r,indices:l}}var ss=ns.default instanceof Uint8Array?Tc(ns.default):void 0;function nr(o){ss=o}function Ec(){if(!ss)throw Error("Landscape scans have not loaded.");return ss}var ai=o=>[o,o,o];function sr(o,e){let{meshes:t,vertices:i,indices:n}=Ec(),s=t.map(()=>[]),r=o.region==="Cavern",l=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(o.region),c=68072,a=()=>(c=1664525*c+1013904223>>>0)/4294967296,h=new Le,p=new k,u=new Float32Array(3e4*3*8),d=new Float32Array(17e3*3),f=!0;function m(v,x,T,P,F=0,I=0,G=!0,X=0){f&&v<5&&x[2]>-3.8&&o.region!=="Cavern"&&(T=[T[0]*o.rockWidth,T[1]*o.rockHeight,T[2]*o.rockWidth],I+=Math.sign(x[0])*o.rockTilt*.5);let V=t[v];h.makeRotationFromEuler(new Mt(F,P,I,"YXZ")).scale(p.fromArray(T)).setPosition(...x);let te=h.elements,re=v===0?3:v<5?5:v<7?7:v<9?8:9;if(s[v].push(te[0],te[4],te[8],te[12],te[1],te[5],te[9],te[13],te[2],te[6],te[10],te[14],re,X,.74+a()*.45,a()*6.28),!(re>5||!G)){for(let J=0;J<V.count;J++)p.fromArray(i,(V.base+J)*8).applyMatrix4(h).toArray(d,J*3);for(let J=0;J<V.length;J++){let Fe=(n[V.start+J]-V.base)*3;u[J*8]=d[Fe],u[J*8+1]=d[Fe+1],u[J*8+2]=d[Fe+2]}e.add(u,V.length)}}let b=(v,x)=>v*(1+(o.opening-1)*Math.min(1,Math.max(0,(x-o.bankStart)/6)));{for(let v of[-1,1]){for(let x=0;x<4;x++){let T=x===0&&o.region==="Power station"?-6.6:-4.65+x*3.64,P=l?1.4:3.3+a()*1.85;m(0,[b(v*(5.95+a()*.56)-.64,T),P*.57-.65,T],[2.25,P*.76,1.68],-v*1.56+a()*.3,0,v*.14)}for(let x=0;x<22;x++){let T=x*.56-3.6,P=b(v*(4.02+a()*.94+Math.sin(T)*.4)-.56,T);if(o.fire&&Math.hypot(ae.x-P,ae.z-T)<2.6)continue;let F=.52+a()**2*1.16;m(1+x%4,[P,F*.24-.13,T],[F,F*.74,F],a()*6.28,a()*.45)}}if(o.region!=="Mud flats"||o.flow>0){let v=o.region==="Power station"?-6.62:-4.62;for(let x=0;x<4;x++)m(0,[-4.9+x*2.84,2.55,v],[1.43,2.74,1.27],.04*x)}(o.region!=="Mud flats"||o.flow>0)&&m(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),m(2,[b(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),m(4,[b(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),m(1,[r?3.64:1.88,r?-.65:-.16,3.33],[.68,.55,.61],1.9),m(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),m(3,[b(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let v of[-1,1])m(2,[v<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],v*2.43);for(let v=0;v<45;v++){let x=a()*7-4,T=1+a()*10,P=.12+a()*.31;m(2,[x,-.65-a()*.7,T],ai(P),v*3.8)}}f=!1;let _=o.shelter==="Deep cave"||o.shelter==="Landscape"&&r;if(o.fire||_||o.shelter==="Rock shelter"){let{x:v,y:x,z:T}=ae;m(3,[v-.75,x-1.14,T-.04],[2.22,.99,1.96],1.67),(_||o.shelter==="Rock shelter")&&(m(0,[v-1.15,x+1.06,T-2.4],[1.62,1.64,.88],.42),m(0,[v-2.6,x+1.08,T-.1],[2.11,1.8,.86],1.55),_&&m(2,[v-2.61,x-.26,T+.45],[1.28,.57,.91],1.8))}{for(let v of[-1,1])for(let x=0;x<4;x++){let T=7.85+x*.43,P=v*(2.98+x*.23)-.6;m(2,[P,-.24,T],ai(.94),x*2.21);let F=e.at(P,T);F>.04&&m(5,[P,F-.11,T],ai(1.47+x*.25),x*1.61,.26,v*.28,!1,-.14-.23*x)}for(let v=0;v<235;v++){let x=v%2===0?-1:1,T=a()*13-3.86,P=b(-.61+x*(2.91+a()*2.11),T),F=e.at(P,T);if(F<.07||F>7||o.fire&&Math.hypot(P-ae.x,T-ae.z)<2.6)continue;let I=v%5===0,G=I?7+v%2:v%4===0?9:5+Math.floor(a()*2),X=I?.61+a()*.78:.59+a()*1.25;m(G,[P,F-.084*X,T],ai(X),v*2.4,0,.17*x,!1,a()*.97)}for(let v of[-1,1])for(let x=0;x<15;x++){let T=v*(4.62+a()*1.32)-.75,P=a()*9-5.3,F=e.at(T,P);F<.2||o.fire&&T<0&&P>0||m(7+x%2,[T,F-.17,P],ai(.9+a()*1.04),a()*6.28,.06,v*.3,!1,a()*.85)}}let g=[],y=[];for(let[v,x]of s.entries())x.length&&(g.push({...t[v],first:y.length/16,instances:x.length/16,plant:v>=5}),y.push(...x));return{draws:g,values:new Float32Array(y)}}var rr={nozzle:"Stream",pourLocked:!1,pourX:0,pourZ:4,pourHeight:3.2,pourSpeed:2.2,pourWidth:.06,pourTilt:0,pourHeading:0,pourSpread:3,pourSpin:.6,pourJets:5,pourPulse:0,pourRate:1,pourSize:1,pourWobble:.05},ar={pourX:["Source X",-10,10,.05,"m"],pourZ:["Source Z",-4,15,.05,"m"],pourHeight:["Nozzle height",.25,10,.05,"m"],pourSpeed:["Exit speed",.1,14,.1,"m/s"],pourWidth:["Nozzle radius",.01,1,.01,"m"],pourTilt:["Jet tilt",0,170,1,"\xB0"],pourHeading:["Bearing",-180,180,1,"\xB0"],pourSpread:["Cone angle",0,65,1,"\xB0"],pourSpin:["Swirl speed",-3,3,.01,"Hz"],pourJets:["Outlet count",1,18,1,""],pourPulse:["Pulse depth",0,1,.01,""],pourRate:["Pulse rate",.05,6,.05,"Hz"],pourSize:["Drop scale",.1,2,.01,"\xD7"],pourWobble:["Jet breakup",0,1,.01,""]};var $0=2*Math.PI;var Gt={look:"Ultra photorealistic",stock:"Neutral",filter:"None",grain:0,highlights:3.4,contrast:1.04,exposure:-.45,bloom:9,shafts:8,vibrance:91,wind:.1,wetness:94,leafFall:0,hemp:0,foreground:0,pulse:0,beads:.49,dropMin:1.4,dropMax:13,dropBias:2.65,stretch:1.43,path:"Drift",panArc:3.3,tiltArc:.8,intro:.1,drift:.1,settle:6,fStop:6.3,aperture:10,sensor:24,focus:14.6},or=[{name:"Niagara \xB7 Horseshoe Falls",description:"Curved brink \xB7 Turquoise rapids",note:"Look down the Niagara-inspired curve as the green river turns white at the rim.",category:"World falls",options:{...Gt,waterfallShape:"Horseshoe",theme:"Polar",region:"Open highlands",path:"Upstream",fov:53,focus:16.4,backdrop:"Open fields",skyPower:.78,sun:-56,elevation:46,sunlight:.95,ambient:1.27,shafts:0,exposure:-.55,rockHeight:.54,rockWidth:.68,opening:2.5,bankStart:.4,shrubs:37,grass:32,riverEnabled:!0,riverLength:16,riverWidth:8,riverSpeed:1,riverDepth:1.04,riverGrade:.018,riverRiffles:.62,riverShear:.28,riverSilt:.03,meander:.37,flow:22.8,lip:1.7,reach:.8,breakup:.63,turbulence:.95,foam:117,mist:126,spray:157,mistDrift:.75,current:.87,foamLife:1.9,reflection:88,swell:1.18,normal:107,ripple:86}},{name:"Victoria Falls",description:"Wide cataract \xB7 Copper sunset",note:"A broken wall of water catches the low sun above a gorge inspired by the Zambezi.",category:"World falls",options:{...Gt,waterfallShape:"Victoria",theme:"Amber",region:"Open highlands",sky:"Sunset",backdrop:"Spruit sunrise",skyPower:.64,skyYaw:-31,sun:38,elevation:18,sunlight:1.1,ambient:1.24,shafts:43,bloom:18,rockHeight:.74,rockWidth:.8,strata:2.6,shrubs:72,grass:19,autumn:24,opening:2.3,bankStart:.2,flow:23.4,lip:1.7,reach:1.03,breakup:1.26,turbulence:1.31,foam:113,mist:142,mistDrift:1.34,spray:167,foamLife:1.37,wind:.6,ripple:79,swell:1.16,panArc:4.2,fov:43,vibrance:95}},{name:"Multnomah Falls",description:"Oregon \xB7 Two drops and a footbridge",note:"Follow a long upper fall to the shelf beneath the arch, then down the short second plunge.",category:"World falls",options:{...Gt,waterfallShape:"Multnomah",theme:"Lagoon",region:"Cedar ravine",skyPower:.41,sun:-42,elevation:39,sunlight:1,ambient:1.36,shafts:17,rockHeight:1.14,rockWidth:.96,rockTilt:.1,strata:1.5,shrubs:98,grass:65,hemp:19,foreground:.42,leafFall:5,leafSize:.69,autumn:12,wind:-.1,opening:1.36,bankStart:2.5,flow:8.3,lip:.47,reach:1.27,breakup:.7,turbulence:.87,foam:95,mist:45,spray:84,ripple:51,swell:.45,reflection:122,normal:82,clearWater:1.36,fov:39,panArc:2.1}},{name:"Latourell Falls",description:"Oregon \xB7 Columnar basalt",note:"A single ribbon clears a dark wall of columns and breaks into spray among the mossy stones.",category:"World falls",options:{...Gt,waterfallShape:"Latourell",theme:"Graphite",region:"Basalt needles",backdrop:"Alpine valley",skyPower:.54,sun:71,elevation:29,sunlight:1.05,ambient:1.36,shafts:11,rockHeight:.87,rockWidth:.93,strata:.76,keyPower:10,keyX:-3.4,keyY:4.2,keyZ:-.7,keyAzimuth:50,keyTilt:-13,shrubs:93,grass:54,autumn:14,leafFall:4,opening:1.4,bankStart:1.2,flow:6.7,lip:.42,reach:1.38,breakup:.78,turbulence:.82,foam:83,mist:60,spray:107,normal:71,ripple:49,reflection:113,swell:.37,caustics:1.31,clearWater:1.46,wind:.22,fov:40,panArc:5.4}}];function ve(o,e,t,i){return{name:o,description:e,note:t,category:"World falls",options:{...Gt,...i}}}var st={region:"Open highlands",opening:2.34,rockWidth:.81,rockHeight:.88,backdrop:"Alpine valley",theme:"Polar"},Ht={region:"Cedar ravine",shrubs:94,grass:64,theme:"Canopy",shafts:41,skyPower:.59,ambient:1.24,foliage:!0,opening:1.62,leafFall:4},li={region:"Basalt needles",theme:"Polar",foliage:!1,rockHeight:.67,rockWidth:.76,backdrop:"Snowy park",skyPower:.67,exposure:-.49,vibrance:72},$i=[ve("Iguaz\xFA Falls","Argentina & Brazil \xB7 Devil\u2019s Throat","The brink wraps around the plunge. Follow the macaws into the spray, then switch to the upstream camera.",{...Ht,waterfallShape:"Horseshoe",flow:23.6,lip:1.66,fallBands:9,fallGap:-27,reach:1.1,riverEnabled:!0,riverWidth:7.6,riverSpeed:1.3,riverDepth:1.06,panArc:5.8,impactMist:50,mistRise:2.7,mist:97,foam:132,spray:160,birds:4,palms:3,fov:51,wind:.64}),ve("Angel Falls","Venezuela \xB7 Wind over the tepui","Watch the long narrow stream fan into mist above the pool. Crosswind pulls the foot away from the cliff.",{...st,waterfallShape:"Horsetail",bed:"Sandstone",rockHeight:1.5,strata:2.38,flow:6.7,lip:.42,fallWaist:1.47,reach:.83,wind:1.15,fallBend:-.32,fallFlare:1.57,breakup:1.64,spray:123,impactMist:58,mistRise:2.34,mistLife:3.74,mist:68,grass:67,shafts:37,theme:"Amber",fov:39}),ve("Yosemite Falls","California \xB7 Snowmelt on granite","A bright spring tail races down the pale face. Dolly toward the frost beside the water.",{...st,waterfallShape:"Latourell",bed:"Marble",path:"Dolly",rockTilt:-.27,rockHeight:1.26,flow:11,lip:.67,reach:1.06,fallFlare:1.35,fallWave:.13,sun:-65,elevation:44,sunlight:.77,fov:46,freeze:6,frost:26,skyPower:.65,mist:64,shafts:21,exposure:-.73}),ve("Kaieteur Falls","Guyana \xB7 Amber river","A broad, unbroken ledge sends tea-colored water out over a dark recess.",{...Ht,waterfallShape:"Veil",bed:"Sandstone",flow:18,lip:.85,fallWaist:.61,fallFlare:.66,fallGather:99,fallBands:1,reach:1.37,breakup:.64,foam:86,impactMist:42,tintWaterHue:31,tintWaterSaturation:77,tintWaterLightness:48,tintWaterAmount:31,sky:"Sunset",sunlight:.87,theme:"Amber",birds:2,aperture:0}),ve("Sk\xF3gafoss","Iceland \xB7 Silver wall","Turn into the sun at the edge of the dense white curtain. A thin halo catches the light over the pool.",{...li,waterfallShape:"Curtain",fallBands:1,fallPleat:.17,flow:20.9,lip:1.26,reach:.91,fallArch:.23,foam:142,breakup:.33,spray:164,impactMist:75,flare:.33,sun:-17,elevation:31,skyPower:.76,halo:.47,foliage:!0,shrubs:42,grass:81,fov:39}),ve("Dettifoss","Iceland \xB7 Glacial flood","Heavy gray water splits over charcoal rock. The wind pushes the spray along the entire face.",{...li,waterfallShape:"Victoria",flow:24,lip:1.66,bed:"Lava rock",breakup:1.52,turbulence:1.74,foam:151,wind:-1.46,spray:171,impactMist:91,mist:108,ambient:1.44,vibrance:43,ripple:122,swell:1.11,tintWaterHue:39,tintWaterSaturation:18,tintWaterLightness:63,tintWaterAmount:45,theme:"Graphite"}),ve("Seljalandsfoss","Iceland \xB7 Amber veil","Follow the warm edge of the falling water past a dark shelter. The falling sheet bows out from the rock.",{...st,waterfallShape:"Horsetail",region:"Sea arch",sky:"Sunset",backdrop:"Spruit sunrise",sun:18,elevation:16,flow:10.7,lip:.76,fallArch:1.18,fallWaist:1.71,fallFlare:1.38,flare:.24,shafts:64,spray:96,grass:86,rockHeight:.68,theme:"Amber",vibrance:72,fov:42}),ve("Gullfoss","Iceland \xB7 Golden rapids","Start over the braided current as it accelerates into a bent wall of white water.",{...li,region:"Open highlands",waterfallShape:"Horseshoe",path:"Upstream",riverEnabled:!0,riverWidth:6.7,riverLength:19,riverDepth:1,riverSpeed:1.32,riverGrade:.04,riverRiffles:.95,riverSilt:.33,lip:1.56,flow:22,sun:-55,elevation:18,foam:117,sky:"Sunset",frost:34,freeze:5,opening:2.31,theme:"Amber",fov:59}),ve("Plitvice Lakes","Croatia \xB7 Emerald lace","Look between the individual threads at the dark moss. Light crossing the ripples paints the stones below.",{...Ht,waterfallShape:"Curtain",fallBands:9,fallGap:11,lip:1.38,flow:7.9,bed:"Jade",clearWater:3.25,reflection:62,rayFocus:1.25,rayDepth:.94,wind:.04,spray:38,foam:61,mist:16,leafFall:8,pollen:220,shrubs:89,skyPower:.43,normal:51,tintWaterHue:163,tintWaterSaturation:65,tintWaterAmount:19,theme:"Lagoon"}),ve("Havasu Falls","Arizona \xB7 Travertine blue","Follow the short pale cascade into a turquoise basin. Afternoon shadows expose red sandstone beneath the rim.",{...st,waterfallShape:"Split fan",bed:"Sandstone",backdrop:"Open fields",flow:13.7,lip:.63,fallGap:-28,fallArch:.38,reach:.93,rockHeight:1.23,strata:2.24,foam:86,tintStoneHue:17,tintStoneSaturation:75,tintStoneAmount:44,tintWaterHue:186,tintWaterSaturation:89,tintWaterAmount:58,clearWater:2.47,reflection:54,shrubs:26,grass:22,spray:63,fov:44,theme:"Lagoon"}),ve("B\u1EA3n Gi\u1ED1c\u2013Detian Falls","Vietnam & China \xB7 Divided light","A broad fan breaks into three pours. Bamboo and hanging mist fill the gaps between them.",{...Ht,waterfallShape:"Split fan",region:"Bamboo grove",fallBands:3,fallGap:-22,lip:1.49,flow:19.8,fallFlare:.81,fallFocus:58,foam:108,skyPower:.5,mist:75,impactMist:42,groundFog:19,fogOpacity:.21,fogRadius:5.4,grass:82,opening:2.1,sky:"Sunlight",fov:55}),ve("Jog Falls","India \xB7 Four monsoon streams","Count the four separate ribbons through the rain. The ledge disappears as the tide of mist builds.",{...Ht,waterfallShape:"Curtain",fallBands:4,fallGap:12,fallPleat:.28,fallBend:.18,lip:1.41,flow:10.8,weather:"Rain",rain:52,wind:-.48,rockHeight:1.26,rockTilt:.19,wetness:100,skyPower:.39,mist:83,impactMist:46,foam:95,theme:"Graphite"}),ve("Tugela Falls","South Africa \xB7 High escarpment","Thin white threads draw a crooked line on the sandstone. Watch the wind bend the lower half.",{...st,waterfallShape:"Horsetail",flow:5.5,lip:.38,fallBands:2,fallGap:-8,fallWave:.31,fallBend:-.14,wind:.64,bed:"Sandstone",strata:2.81,backdrop:"Spruit sunrise",sun:37,elevation:28,skyPower:.8,sky:"Sunset",rockHeight:1.29,grass:71,vibrance:83,spray:82,fov:41,theme:"Amber"}),ve("Sutherland Falls","New Zealand \xB7 Cold mountain rain","A white fall emerges from a windblown silver veil. Watch the light pick out the airborne drops.",{...Ht,waterfallShape:"Veil",region:"Basalt needles",flow:11.4,lip:.58,fallBands:3,fallGap:-22,fallFlare:.92,fallWaist:.79,backdrop:"Alpine valley",wind:-.73,rockTilt:-.19,weather:"Drizzle",rain:56,wetness:98,skyPower:.8,impactMist:74,groundFog:21,fogOpacity:.17,ambient:1.42,shafts:32,spray:117,theme:"Polar"}),ve("Rhine Falls","Switzerland \xB7 Stone splitter","Two jets split across the face of the ridge. Follow the broken white current into the blue-green pool.",{...st,waterfallShape:"Split fan",bed:"Slate",flow:23.1,lip:1.44,reach:1.26,fallGap:-18,fallFlare:.76,riverEnabled:!0,riverWidth:6.2,riverLength:13,riverSpeed:1.28,riverDepth:1.2,backdrop:"Open fields",foam:135,foamLife:1.76,ripple:113,swell:1.21,foliage:!0,wind:.29,sun:-61,elevation:44,shrubs:78,theme:"Lagoon"}),ve("Shoshone Falls","Idaho \xB7 Sunset over basalt","A sky of muted pink moves across the fan. Trace the thin seams between the islands of foam.",{...st,waterfallShape:"Victoria",bed:"Lava rock",flow:19.2,lip:1.53,fallBands:6,fallGap:-12,rockHeight:.77,rockWidth:.88,rockTilt:.21,sky:"Sunset",backdrop:"Violet dusk",sun:22,elevation:19,sunlight:.87,skyPower:1.2,foam:116,mist:78,impactMist:34,spray:133,vibrance:103,theme:"Orchid",fov:51})];function nt(o,e,t,i){return{category:"What if?",name:o,description:"Imagined \xB7 "+e,note:t,options:{...Gt,...i}}}var oi={region:"Redwall canyon",bed:"Sandstone",backdrop:"Open fields",skyPower:.8,opening:2.36,rockHeight:1.25,rockWidth:.86,foliage:!1,strata:1.63,theme:"Amber"},ji=[nt("Grand Canyon \xB7 The Lost Spillway","Rim to river","What if a second Colorado spilled over a red limestone bench? Follow the bands of rock into the mist.",{...oi,waterfallShape:"Veil",flow:17.8,lip:1.16,reach:1.17,fallWaist:.93,fallFlare:.91,fallBands:1,fallGather:99,wind:.65,sun:-48,elevation:31,ambient:1.4,foam:127,impactMist:36,tintWaterHue:177,tintWaterSaturation:68,tintWaterAmount:17,panArc:6,skyYaw:45,focus:15.4,fov:54}),nt("Sahara \xB7 The Green Return","A sea under the dunes","A hypothetical inland sea pours into the desert below a grove of swaying palms.",{...oi,region:"Open highlands",waterfallShape:"Split fan",bed:"Sand",foliage:!0,grass:0,shrubs:8,palms:6,palmHeight:1.21,palmLean:.31,rockHeight:.62,flow:11.5,lip:1.12,fallGap:-16,sky:"Sunset",sun:8,elevation:20,shafts:66,flare:.4,mist:48,theme:"Lagoon",pollen:87}),nt("Giza \xB7 Nile Above the Stars","A drowned plateau","A fictional high Nile reaches the golden courses of the pyramids. Push the moon toward the capstones.",{...oi,region:"Pyramids",theme:"Lunar dust",sky:"Moonlight",backdrop:"Milky Way",moon:7,moonLight:7,monumentGold:.91,monumentHeight:1.23,monumentSpacing:1.25,tiers:51,flow:13.5,lip:1.34,waterfallShape:"Horseshoe",fallBands:6,fallGap:-28,galaxyGain:1.6,fov:62,skyPower:1.23,bloom:26,tintWaterHue:215,tintWaterAmount:32}),nt("Death Valley \xB7 Badwater Break","Salt into brine","A salt pan has become a bright cliff. Cool white water races over a ledge into a pink brine lake.",{...oi,waterfallShape:"Curtain",fallBands:7,fallGap:-17,bed:"Marble",rockHeight:.76,sky:"Sunset",backdrop:"Violet dusk",skyPower:1.21,flow:15,lip:1.27,foam:97,reflection:92,tintStoneSaturation:13,tintStoneAmount:57,tintWaterHue:339,tintWaterAmount:63,tintWaterSaturation:71,exposure:-.65,theme:"Orchid"}),nt("Everest \xB7 The White Stair","An impossible summit thaw","An imagined waterfall catches dawn in a wall of ice above the clouds. Turn up ice growth to narrow the lead.",{...li,backdrop:"Alpine valley",flow:8.1,lip:.72,freeze:63,airTemp:-23,frost:94,icicles:2.4,iceVeins:.91,iceFissure:1.45,iceGlaze:1,weather:"Snow",rain:26,wind:-1.48,waterfallShape:"Horsetail",fallWaist:1.53,groundFog:55,fogOpacity:.26,fogHeight:.8,sundogs:1.25,halo:.71,sky:"Sunset",elevation:19,rockHeight:1.13}),nt("Valles Marineris \xB7 First Rain","A wet Mars","A future rainstorm floods the canyon. Low gravity carries the spray along a much longer arc.",{...oi,bed:"Clay",gravity:3.71,waterfallShape:"Curtain",flow:11.7,lip:1.43,fallBands:4,fallGap:-18,weather:"Rain",rain:37,reach:1.33,wetness:100,backdrop:"Blood firmament",sky:"Nebula",skyPower:1.05,ambient:1.6,exposure:-.08,theme:"Volcanic glass",moon:4,stars:1.53}),nt("Yellowstone \xB7 Sky Vent","A spring in the sky","Picture a thermal vent feeding a brilliant mineral rim. Look for boiling plumes through the ice-blue water.",{...st,waterfallShape:"Bell",bed:"Copper",flow:8.8,lip:.78,fallFlare:.64,temperature:109,boilingPoint:93,ventCount:19,ventZ:4.2,mist:83,vapor:1.2,impactMist:38,foam:65,tintWaterHue:187,tintWaterAmount:58,tintWaterSaturation:83,tintStoneHue:32,tintStoneAmount:37,theme:"Canopy"}),nt("Antarctica \xB7 The Black Lead","An abyss under the ice","Imagine a dark opening between ice shelves. The aurora passes over a slow waterfall lit from below.",{...li,region:"Frozen moon",bed:"Glacial ice",waterfallShape:"Split fan",freeze:41,iceGlaze:.76,frost:83,flow:10.5,lip:1.12,sky:"Moonlight",backdrop:"Aurora",skyPower:1.24,keyPower:8,keyHue:186,keyColor:.89,skyDrift:.38,reflection:116,wind:-1.2,weather:"Snow",rain:12,theme:"Polar"})];var rt={theme:"Graphite",accentHue:38,glassTint:174,intro:0,breath:.18,breathPeriod:12.8,rollArc:.64,aperture:3,look:"Ultra photorealistic",stock:"Kodak Portra 400",iso:200,exposure:-1.55,contrast:1.03,grain:22,grainSize:1.65,grainColor:.16,filmRate:18,filmMix:.8,halation:.43,bloom:19,vibrance:79,tintShadowsHue:183,tintShadowsSaturation:58,tintShadowsLightness:38,tintShadowsAmount:39,tintHighlightsHue:39,tintHighlightsSaturation:74,tintHighlightsLightness:75,tintHighlightsAmount:34,foliage:!1,leafFall:0,foreground:0,sky:"Moonlight",sunlight:.55,mist:21,shafts:0,spray:36,foam:54,normal:59,reflection:119,ripple:48,pulse:0,wind:.2,tempo:75,syncA:!0,divisionA:4,depthA:3,shapeB:"Smooth random",rateB:.43,depthB:6,shapeC:"Sine",syncC:!0,divisionC:16,depthC:4,shapeD:"Triangle",syncD:!0,divisionD:12,phaseD:90,depthD:6,audioTempo:75,audioResponse:16,audioField:0,audioGrains:0,audioRoom:0,audioRoar:16,audioSpray:5,audioDrops:0,audioCycle:6.4,audioSwell:52,audioPad:78,audioDetune:17,audioDrift:24,audioSwing:29,audioBreaks:9,audioDrive:17,audioEcho:38,audioCutoff:2700,audioReverb:43,audioPredelay:64,audioDamping:2200},at={audioDetune:2,audioCutoff:4,audioEcho:8},lr=[{name:"Parhelion Survey, 1973",description:"Reel 01 \xB7 Sundogs over the cut",note:"The survey crew marked one sun on the map. Look for the other two at the ends of the arc.",options:{...rt,sky:"Sunset",region:"Open highlands",backdrop:"Open fields",skyPower:.58,skyYaw:43,skyBlur:1.35,sun:5,elevation:15,sunRadius:2.2,sunlight:.62,halo:1.12,haloRadius:17,haloWidth:1.1,sundogs:1.62,pillar:.48,dispersion:.61,flare:.16,shafts:27,opening:2.45,rockHeight:.57,foliage:!0,grass:89,shrubs:26,hemp:0,autumn:83,leafFall:4,pollen:480,pollenSize:12,pollenHue:35,tintPlantsHue:49,tintPlantsAmount:55,tintWaterHue:165,tintWaterAmount:57,waterfallShape:"Veil",lip:1.32,flow:7.4,path:"Drift",panArc:4,tiltArc:.9,drift:.14,fov:58,audioRoot:98,audioBells:32,audioBeat:11,routes:{...at,pollenLight:1,breeze:2,halo:4,mist:8}},exit:{hold:4*3.2,mode:"Soft morph",out:1.6,in:1.6,feather:96,warp:5,waveRate:.25}},{name:"The All-Night Substation",description:"Reel 02 \xB7 Rain on the spillway",note:"The night shift went home years ago. A row of amber windows still answers the pulse in the water.",options:{...rt,stock:"CineStill 800T",filter:"VHS",filterMix:.19,grain:18,region:"Power station",bed:"Slate",backdrop:"Rogland night",skyPower:.78,skySaturation:.53,skyYaw:112,weather:"Drizzle",rain:19,slant:-1.2,stackHeight:.83,windows:1.68,rockHeight:.58,rimPower:26,rimHue:31,rimColor:.91,fillPower:16,fillHue:181,fillColor:.76,tintWaterHue:177,tintWaterAmount:39,tintShadowsHue:211,waterfallShape:"Curtain",fallBands:4,fallGap:7,lip:1.39,flow:13,wetness:100,path:"Dolly",push:.065,drift:.17,fov:57,audioRoot:73,audioNoise:7,audioPad:61,audioBeat:47,audioDrive:26,audioCutoff:3240,routes:{...at,windows:1,filterMix:2,fallGap:4,audioNoise:8}},exit:{hold:4*3.2,mode:"Cascade morph",out:1.2,in:2,stagger:51,feather:88,warp:11}},{name:"The Lake Keeps Minutes",description:"Reel 03 \xB7 Silver emulsion",note:"The banks freeze first. In the gaps between the ribs of ice a thin current keeps running.",options:{...rt,stock:"Ilford HP5 Plus",filmMix:.69,grain:26,grainColor:.05,region:"Basalt needles",bed:"Glacial ice",backdrop:"Snowy park",skyPower:.52,skyBlur:2.4,weather:"Snow",rain:25,flakes:.72,fallSpeed:.55,wind:-.7,freeze:62,frost:76,iceGlaze:.82,iceFissure:1.47,icicles:1.55,waterfallShape:"Latourell",flow:6.3,rockTilt:-.27,opening:1.75,keyHue:193,keyPower:17,rimPower:22,rimHue:196,tintHighlightsHue:186,tintShadowsHue:231,path:"Crane",crane:12,drift:.16,fov:45,audioRoot:87,audioBells:45,audioBeat:24,audioReverb:54,audioDamping:3300,routes:{...at,iceDrip:1,iceScatter:2,mist:4,audioBells:8}},exit:{hold:4*3.2,mode:"Soft morph",out:2,in:1.2,feather:91,warp:14,waveRate:-.35}},{name:"Warm Earth at Station Four",description:"Reel 04 \xB7 The thermal recorder",note:"The microphone went into the clay. Each bubble leaves a ring where the needle ought to be.",options:{...rt,region:"Mud flats",bed:"Clay",sky:"Sunset",backdrop:"Violet dusk",stock:"Kodak Gold 200",sun:-48,elevation:21,temperature:114,flow:0,ventCount:27,ventZ:4.4,bubble:.22,vapor:.3,boilRate:.73,foam:7,spray:0,swell:.14,ripple:32,glass:.84,focus:7.6,aperture:9,tintWaterHue:21,tintWaterSaturation:72,tintWaterAmount:69,tintShadowsHue:267,keyHue:26,keyColor:.91,keyPower:24,path:"Drift",drift:.19,panArc:9,tiltArc:4,fov:39,audioRoot:78,audioBeat:37,audioBreaks:36,audioDrops:29,audioPad:58,audioCutoff:1870,routes:{...at,boilRate:1,bubble:2,audioDrops:4,vapor:8}},exit:{hold:3*3.2,mode:"Iris",out:1.6,in:1.6,irisX:44,irisY:32,irisEdge:42}},{name:"The Vacant Chair",description:"Reel 05 \xB7 A quorum under eclipse",note:"A black disc hangs over the stone terraces. Only its rim shows up in the water.",options:{...rt,region:"Pyramids",bed:"Obsidian",sky:"Nebula",backdrop:"Red eclipse",eclipse:1.33,skyPower:1.63,galaxyGain:1.42,skyDrift:.23,sun:64,elevation:44,tintShadowsHue:249,tintHighlightsHue:24,tintStoneHue:14,tintStoneAmount:45,tintWaterHue:12,tintWaterAmount:74,vibrance:94,monumentHeight:.82,monumentSpacing:1.13,tiers:31,keyHue:15,keyColor:.94,keyPower:27,rimHue:31,rimColor:.86,rimPower:18,ash:368,skySaturation:.88,waterfallShape:"Hourglass",fallWaist:.68,flow:8.3,lip:1.18,mist:12,path:"Dolly",push:.075,drift:.13,fov:57,audioRoot:65,audioPad:90,audioDetune:27,audioRoar:28,audioNoise:8,audioCutoff:1390,audioDrift:39,audioReverb:56,routes:{...at,fallWaist:1,ashFlutter:2,eclipse:4,audioPad:8}},exit:{hold:5*3.2,mode:"Cascade morph",out:2,in:1.2,feather:84,warp:20,swirl:-12,stagger:48}},{name:"Seven Names Under Water",description:"Reel 06 \xB7 The drowned register",note:"Seven pale bells move across the submerged ledger. Their long threads curl back on themselves.",options:{...rt,region:"Sea arch",bed:"Slate",backdrop:"Aurora",skyRise:-.09,tintHighlightsHue:157,tintShadowsHue:223,tintWaterHue:189,tintWaterAmount:46,trace:!1,clearWater:3.8,depth:3.6,jellies:7,animalSize:1.67,swimDepth:.39,swimSpeed:.43,seaHue:161,seaGlow:2.17,opening:2.15,normal:21,chop:.28,ripple:34,reflection:38,glass:.46,swell:.28,mist:11,flow:3.5,foam:24,fillPower:8,fillHue:193,path:"Crane",crane:17,drift:.15,aperture:0,fov:43,audioRoot:98,audioBells:46,audioBeat:16,audioDetune:11,audioEcho:58,audioCutoff:2130,routes:{...at,seaGlow:1,chop:2,audioBells:4,seaHue:8}},exit:{hold:4*3.2,mode:"Soft morph",out:1.6,in:1.6,feather:93,warp:22,swirl:11,waveRate:.4}},{name:"A Vote by Firelight",description:"Reel 07 \xB7 The last sitting",note:"The chamber stands empty. Red ash falls past the pillars as the sparks go up.",options:{...rt,region:"Ancient ruins",bed:"Sandstone",backdrop:"Milky Way",galaxyGain:2.1,galaxyTilt:-29,skyYaw:68,stock:"CineStill 800T",altar:!0,sigil:1.36,fire:!0,flicker:19,firePower:1.97,flame:1.58,embers:93,ash:584,smoke:25,groundFog:28,tintFireHue:13,tintFireAmount:47,tintWaterHue:200,tintWaterAmount:39,rimPower:16,rimHue:186,rimColor:.82,waterfallShape:"Split fan",fallGap:14,flow:9.6,path:"Dolly",push:.11,drift:.2,fov:48,audioRoot:73,audioBeat:53,audioPad:65,audioBells:18,audioBreaks:22,audioDrive:29,audioCutoff:3100,routes:{...at,sigil:1,fireCurl:2,fallGap:4,audioBeat:8}},exit:{hold:3*3.2,mode:"Cascade morph",out:1.6,in:1.6,feather:86,warp:8,stagger:34}},{name:"The Field Without Us",description:"Reel 08 \xB7 Unmarked leader",note:"The camera is back at the survey site. In place of the sun there is a moon and a stripe of green light.",options:{...rt,region:"Open highlands",backdrop:"Aurora",skyPower:1.69,skyRise:-.09,skyDrift:-.22,stars:.68,moon:6.8,moonX:5,moonY:15,moonPhase:-33,moonLight:2.2,sun:-62,opening:2.45,rockHeight:.57,grass:89,shrubs:26,hemp:0,autumn:83,foliage:!0,wind:-.5,fireflies:72,tintWaterHue:162,tintWaterAmount:39,tintHighlightsHue:153,tintShadowsHue:218,rimPower:19,rimHue:153,rimColor:.77,waterfallShape:"Veil",lip:1.32,flow:4.2,path:"Drift",panArc:4,tiltArc:.9,drift:.14,fov:58,audioRoot:98,audioBells:23,audioRoar:11,audioDetune:12,audioReverb:57,audioCutoff:1840,routes:{...at,ripple:1,breeze:2,audioPad:4,mist:8}},exit:{hold:5*3.2,mode:"Soft morph",out:1.6,in:1.6,feather:100,warp:0,waveRate:0}}];var Tt={look:"Comic ink",theme:"Canopy",glassTint:172,accentHue:43,ink:.46,inkLevels:11,inkLift:.15,inkHue:231,inkShadow:.13,lineWeight:1.35,lineDetail:.09,printPaper:.38,printChroma:1.24,printLight:.72,hatching:.16,hatchScale:9,inkDots:0,vibrance:112,exposure:-.35,bloom:23,shafts:37,aperture:0,intro:0,foreground:.08,hemp:0,gravity:6.2,pulse:0,spray:55,foam:88,normal:53,mist:26,tintShadowsHue:232,tintShadowsLightness:48,tintShadowsSaturation:66,tintShadowsAmount:47,tintWaterHue:176,tintWaterAmount:54,tintHighlightsHue:46,tintHighlightsAmount:41,pollen:540,pollenHue:42,pollenLight:1.9,leafGold:.78,leafFall:19,leafSpread:1.36,leafDepth:.38,leafLift:1.45,tempo:90,syncA:!0,divisionA:3,depthA:4,syncB:!0,divisionB:6,depthB:6,shapeC:"Smooth random",rateC:.15,depthC:6,syncD:!0,divisionD:18,depthD:9,audioTempo:90,audioField:0,audioResponse:30,audioRoar:21,audioSpray:12,audioDrops:13,audioPad:56,audioDetune:8,audioBells:51,audioSwing:16,audioBreaks:8,audioBeat:19,audioEcho:27,audioCutoff:5700,audioReverb:37,audioDamping:4600},ot={pollenLight:1,audioBells:2,audioEcho:4,audioPad:8},cr={...Tt,region:"Open highlands",bed:"Jade",sky:"Sunlight",backdrop:"Alpine valley",skyPower:.89,skyBlur:1.25,skyRise:-.05,rockHeight:.64,opening:2.1,grass:86,shrubs:81,leafSize:1.32,sun:-14,elevation:22,waterfallShape:"Split fan",fallGap:-13,lip:1.3,path:"Drift",panArc:6,tiltArc:1.5,drift:.23,fov:55,audioRoot:147},hr=[{name:"Windfall on Apricot Hill",description:"Chapter I \xB7 A seed takes flight",note:"The first gust shakes loose a golden seed. Watch the leaves sail across the twin falls.",options:{...cr,autumn:88,leafFall:42,wind:.95,tintPlantsHue:17,tintPlantsSaturation:85,tintPlantsAmount:52,tintStoneHue:264,tintStoneAmount:41,flare:.19,flow:8.6,routes:{...ot,fallFlare:1,gust:2,leafLift:4,shafts:8}},exit:{hold:10,mode:"Cascade morph",out:1,in:1,stagger:38,feather:85,warp:14}},{name:"The Kingfisher Road",description:"Chapter II \xB7 The river in the sky",note:"Follow the bright streaks of foam upstream. Red wings cross the channel at the bend.",options:{...Tt,region:"Open highlands",bed:"Sandstone",riverEnabled:!0,riverWidth:5.4,riverLength:17,riverSpeed:1.24,riverShear:.6,riverRiffles:.68,riverFoam:72,rockHeight:.72,opening:2.4,tintPlantsHue:113,tintPlantsAmount:32,tintWaterHue:198,tintWaterAmount:76,birds:5,altitude:6.4,macawSize:1.28,birdGlow:1.65,flight:.8,wind:-.68,grass:76,path:"Upstream",drift:.31,fov:53,audioRoot:110,audioBeat:33,audioDrops:30,routes:{...ot,riverFoam:1,birdGlow:2,breeze:4,riverRiffles:8}},exit:{hold:10,mode:"Soft morph",out:.8,in:1.2,feather:90,warp:18,swirl:8}},{name:"The Chanterelle Post",description:"Chapter III \xB7 Lanterns in the roots",note:"A little colony has lit the way under the bamboo. Golden spores rise past the pleated caps.",options:{...Tt,region:"Bamboo grove",sky:"Moonlight",backdrop:"Violet dusk",bed:"Ametrine",mushroom:"Chanterelle",fungi:52,fungusSize:1.72,capWidth:1.16,gillCount:28,spores:66,alienHue:33,bioGlow:1.29,tintShadowsHue:272,tintStoneHue:278,tintStoneAmount:48,fillPower:22,fillHue:168,keyPower:26,keyHue:28,groundFog:35,foliage:!0,shrubs:46,grass:22,leafFall:5,waterfallShape:"Horsetail",flow:5.7,path:"Dolly",push:.11,drift:.22,fov:48,audioRoot:131,audioBeat:0,audioBells:68,routes:{...ot,bioGlow:1,capWave:2,mistDrift:4,tintStoneHue:8}},exit:{hold:10,mode:"Iris",out:.7,in:1.3,irisX:38,irisY:63,irisEdge:32}},{name:"The Carp That Swallowed Summer",description:"Chapter IV \xB7 Gilt scales",note:"A school of golden fish carries the sun under the arch. Follow the bright patches across the bed.",options:{...Tt,region:"Sea arch",bed:"Sand",fish:27,seaHue:28,animalSize:1.47,seaGlow:.91,swimSpeed:.69,swimDepth:.43,schoolSpread:1.09,clearWater:3.8,trace:!1,chop:.26,swell:.37,ripple:35,glass:.48,reflection:35,normal:22,caustics:1.59,tintWaterHue:172,tintWaterAmount:36,depth:3.4,opening:2.2,leafFall:3,flow:4.5,path:"Crane",drift:.24,crane:20,fov:43,audioRoot:165,audioDrops:37,audioBells:34,routes:{...ot,seaGlow:1,ripple:2,caustics:4,tintWaterHue:8}},exit:{hold:10,mode:"Soft morph",out:1.2,in:.8,feather:80,warp:25,swirl:-16}},{name:"The Hailstone Stair",description:"Chapter V \xB7 The way through winter",note:"Beyond the last green bank, a blue staircase climbs into the storm. Gold dust still catches the light.",options:{...Tt,theme:"Polar",region:"Basalt needles",backdrop:"Snowy park",skyBlur:1.8,skyPower:.69,bed:"Glacial ice",foliage:!1,leafFall:0,weather:"Hail",rain:32,flakes:.69,slant:-2.4,freeze:41,frost:67,rockTilt:.36,rockHeight:1.19,tintShadowsHue:262,tintWaterHue:206,tintStoneHue:217,tintStoneAmount:68,waterfallShape:"Multnomah",wind:-1.1,flow:12,path:"Crane",crane:18,drift:.24,roll:-3,fov:52,audioRoot:98,audioBeat:42,audioBells:25,audioPad:73,routes:{...ot,iceScatter:1,wind:2,mistDrift:4,shafts:8}},exit:{hold:10,mode:"Cascade morph",out:.7,in:1.3,feather:85,warp:28,stagger:46}},{name:"Fire in the Seed Vault",description:"Chapter VI \xB7 The ember wakes",note:"The seed splits in the warmth of a hidden fire. The first sparks find the opening above the pool.",options:{...Tt,theme:"Amber",region:"Cavern",bed:"Copper",sky:"Moonlight",fire:!0,firePower:2.61,flame:1.99,flameSpeed:.76,flicker:26,embers:86,emberGlow:1.85,smoke:21,tintShadowsHue:258,tintFireHue:32,tintFireAmount:62,fillPower:18,fillHue:184,fillColor:.88,foliage:!1,leafFall:0,waterfallShape:"Bell",fallFlare:.78,lip:.8,flow:5.8,path:"Drift",drift:.27,panArc:7,tiltArc:1,fov:49,audioRoot:110,audioBeat:29,audioCutoff:3200,audioReverb:49,routes:{...ot,fireCurl:1,emberGlow:2,smoke:4,tintWaterHue:8}},exit:{hold:10,mode:"Soft morph",out:1,in:1,feather:95,warp:19,swirl:17}},{name:"Islands of the Updraft",description:"Chapter VII \xB7 Where stones take wing",note:"Even the rocks have left the ground. A yellow wind carries the seed high above the cloud bank.",options:{...Tt,region:"Outer space",space:"Orbit",bed:"Opal",sky:"Sunset",backdrop:"Sunset clouds",skyRise:-.06,skyPower:.91,skyDrift:.83,skySaturation:1.12,sunlight:.72,sun:17,elevation:18,gravity:2.45,wind:.59,leafLift:3.1,leafFall:33,pollen:1020,pollenSize:18,rockHeight:.67,opening:2.1,tintStoneHue:279,tintStoneAmount:53,tintWaterHue:189,tintWaterAmount:78,waterfallShape:"Serpentine",fallWave:.43,flow:8.2,path:"Drift",panArc:12,tiltArc:2,drift:.21,fov:64,audioRoot:131,audioBeat:36,audioPad:71,routes:{...ot,fallFlare:1,wind:2,leafLift:4,shafts:8}},exit:{hold:10,mode:"Cascade morph",out:1,in:1,feather:94,warp:12,stagger:28}},{name:"A Thousand Green Tomorrows",description:"Chapter VIII \xB7 The first new leaves",note:"Spring has come back to Apricot Hill. The pool sends pale rings out through the new grass.",options:{...cr,flow:11.2,birds:3,altitude:4.9,tintPlantsHue:93,tintPlantsSaturation:80,tintPlantsAmount:52,tintStoneHue:153,tintStoneAmount:28,leafGold:.22,pollen:980,pollenLight:2.1,autoSkip:!0,skipPattern:"Sweep",skipInterval:4,skipJitter:0,skipBurst:2,skipGap:.66,skipGlow:1.34,skipHue:54,skipBands:.86,wind:.58,audioBeat:9,audioBells:57,routes:{...ot,skipGlow:1,breeze:2,leafLift:4,shafts:8}},exit:{hold:10,mode:"Soft morph",out:1,in:1,feather:100,warp:0,waveRate:0}}];var Et={theme:"Liquid neon",glassTint:284,accentHue:174,roundness:6,sky:"Moonlight",backdrop:"Violet dusk",skySaturation:1.29,skyPower:.91,bed:"Chrome",wetness:97,reflection:132,normal:42,glass:1.3,ripple:61,exposure:-.53,bloom:27,vibrance:119,tintShadowsHue:258,tintShadowsSaturation:86,tintShadowsLightness:41,tintShadowsAmount:46,tintWaterHue:185,tintWaterSaturation:93,tintWaterAmount:63,tintHighlightsHue:327,tintHighlightsLightness:74,tintHighlightsAmount:43,keyPower:37,keyHue:324,keyColor:.96,fillPower:23,fillHue:176,fillColor:.94,rimPower:32,rimHue:306,rimColor:.93,sunlight:.58,aperture:0,intro:0,mist:16,shafts:0,spray:42,foam:59,foliage:!1,leafFall:0,hemp:0,foreground:0,wind:.57,pulse:0,tempo:120,syncA:!0,divisionA:1,phaseA:66,depthA:5,envelopeA:!0,attackA:.03,decayA:.11,holdA:.18,releaseA:.18,sustainA:19,syncB:!0,divisionB:2,phaseB:0,depthB:5,syncC:!0,divisionC:4,shapeC:"Sine",depthC:4,syncD:!0,divisionD:16,depthD:7,audioTempo:120,audioField:0,audioResponse:14,audioRoar:13,audioSpray:6,audioDrops:4,audioBells:22,audioPad:52,audioDetune:12,audioDrift:13,audioBeat:64,audioSwing:13,audioBreaks:17,audioDrive:24,audioCutoff:4900,audioEcho:34,audioReverb:21,audioPredelay:42,audioDamping:3500},lt=1,Ve=2,We=4,Xe=8,ct={audioEcho:Ve,audioCutoff:We,audioDetune:Xe},ur={...Et,region:"Open highlands",sky:"Sunset",bed:"Marble",rockHeight:.54,opening:2.4,sun:9,elevation:13,sunRadius:4.3,palms:8,palmHeight:1.22,palmLean:.28,palmWidth:1.28,palmTint:-18,palmLight:1.46,palmSway:1.33,waterfallShape:"Curtain",fallBands:3,fallGap:2,lip:1.41,path:"Dolly",drift:.29,push:.07,fov:60,audioRoot:82},dr=[{name:"Vacancy in Flamingo Pink",description:"Line 01 \xB7 Motel switchboard",note:"The phone by the pool rings twice. Two turquoise wakes cross the reflection of the palms.",options:{...ur,backdrop:"Sunset clouds",skyYaw:46,skyRise:.05,tintSkyHue:327,tintSkySaturation:95,tintSkyAmount:67,tintStoneHue:314,tintStoneAmount:51,flare:.23,filter:"VHS",filterMix:.21,flow:9.4,autoSkip:!0,skipPattern:"Sweep",skipBurst:2,skipInterval:2,skipJitter:0,skipGap:.25,skipGlow:2.45,skipHue:178,skipBands:1.7,audioBells:47,audioBeat:47,routes:{...ct,fallGap:lt,skipGlow:Ve,palmSway:We,tintSkyAmount:Xe}},exit:{hold:8,mode:"Wipe",out:.8,in:1.2,wipeAngle:-24,wipeSlats:5,wipeEdge:38}},{name:"Westbound on the Canal",description:"Line 02 \xB7 A number in the current",note:"The caller gives you a canal number and hangs up. Hot pink foam races around the next bend.",options:{...Et,look:"Pulse",pulseHue:267,pulseSpread:.32,pulseScale:6.4,pulseWarp:.39,pulseSpin:0,pulseRate:.25,pulseLight:.43,pulseAmount:.55,region:"Open highlands",riverEnabled:!0,riverWidth:5.8,riverLength:16,riverSpeed:1.47,riverShear:.62,riverRiffles:.56,riverFoam:91,tintWaterHue:319,tintWaterAmount:77,rockHeight:.56,opening:2.6,palms:5,palmHeight:.86,palmLean:.16,flow:14,path:"Upstream",drift:.43,roll:4,fov:58,audioRoot:110,audioBeat:73,audioBreaks:27,routes:{...ct,riverFoam:lt,pulseLight:Ve,riverRiffles:We,pulseHue:Xe}},exit:{hold:8,mode:"Cascade morph",out:1,in:1,feather:78,warp:24,stagger:45}},{name:"Sawgrass Wiretap",description:"Line 03 \xB7 Insects on the wire",note:"A thin buzz comes down the line. Just above the fog, hundreds of tiny lights drift through the reeds.",options:{...Et,region:"Bamboo grove",bed:"Jade",backdrop:"Rogland night",skyPower:.49,foliage:!0,grass:97,shrubs:68,foreground:.42,wind:-.92,tintPlantsHue:145,tintPlantsSaturation:89,tintPlantsAmount:71,tintWaterHue:159,tintShadowsHue:278,groundFog:46,fogOpacity:.29,fogHeight:.38,fireflies:389,flyGlow:1.85,flyBlink:.31,flySize:18,fillHue:125,fillPower:29,waterfallShape:"Horsetail",lip:.64,flow:4.6,path:"Drift",drift:.29,panArc:7,tiltArc:2,fov:47,audioRoot:98,audioNoise:13,audioBeat:34,audioBells:11,audioDrops:28,audioCutoff:2870,audioEcho:48,routes:{...ct,flyGlow:lt,audioNoise:Ve,grassFlex:We,mist:Xe}},exit:{hold:8,mode:"Soft morph",out:1,in:1,feather:87,warp:15,swirl:-6}},{name:"Operator at Lock Nine",description:"Line 04 \xB7 Midnight circuit",note:"Somebody at the pumping station picks up. The lights in the control room rise and fall with the bass.",options:{...Et,region:"Power station",look:"Comic ink",ink:.68,inkLevels:8,inkLift:.11,inkHue:279,inkDots:.26,hatching:.23,misprint:1.4,printChroma:1.23,tintStoneHue:303,tintStoneSaturation:82,tintStoneAmount:64,tintSkyHue:296,tintSkyAmount:41,rockHeight:.47,stackHeight:.78,windows:1.76,weather:"Rain",rain:33,slant:-2.8,waterfallShape:"Split fan",fallGap:12,flow:15.7,path:"Dolly",push:.08,drift:.32,fov:57,audioRoot:73,audioBeat:78,audioNoise:6,audioDrive:31,routes:{...ct,windows:lt,fallGap:Ve,slant:We,tintWaterHue:Xe}},exit:{hold:8,mode:"Wipe",out:1,in:1,wipeAngle:90,wipeSlats:3,wipeEdge:28}},{name:"The Bottomless Deep End",description:"Line 05 \xB7 Poolside surveillance",note:"The operator asks what moved under the surface. Two long tails trail behind electric blue wings.",options:{...Et,region:"Sea arch",bed:"Marble",palms:4,rays:2,fish:15,animalSize:1.24,swimSpeed:.81,swimDepth:.5,seaHue:192,seaGlow:1.86,trace:!1,clearWater:3.74,depth:3.6,reflection:37,ripple:42,normal:28,chop:.39,swell:.34,glass:.48,tintWaterHue:232,tintWaterAmount:36,tintShadowsHue:296,caustics:1.5,flow:5.6,path:"Crane",drift:.31,crane:18,fov:44,audioRoot:123,audioBells:58,audioBeat:46,audioEcho:51,routes:{...ct,seaGlow:lt,ripple:Ve,caustics:We,seaHue:Xe}},exit:{hold:8,mode:"Soft morph",out:1.2,in:.8,feather:87,warp:26,swirl:16}},{name:"Last Call at the Spillway",description:"Line 06 \xB7 Dance floor after hours",note:"The line fills with music. Pink bands wash over the columns and three bright ripples race for the bank.",options:{...Et,region:"Ancient ruins",bed:"Marble",backdrop:"Aurora",skyRise:-.1,tintSkyHue:274,tintSkyAmount:66,look:"Pulse",pulseHue:280,pulseSpread:.3,pulseScale:4.8,pulseWarp:.62,pulseSpin:-1,pulseRate:.25,pulseLight:.64,pulseAmount:.69,courseHeight:1.1,ruinWear:.11,palms:4,palmHeight:1.1,palmLean:.2,waterfallShape:"Curtain",fallPleat:.31,fallBands:5,flow:16.3,autoSkip:!0,skipPattern:"Fan",skipBurst:3,skipInterval:2,skipJitter:0,skipGap:.25,skipHue:327,skipGlow:2.1,skipSpread:32,path:"Drift",panArc:10,tiltArc:1,drift:.4,fov:59,audioRoot:82,audioBeat:81,audioBreaks:29,audioCutoff:6800,audioDrive:29,routes:{...ct,fallGap:lt,pulseLight:Ve,skipGlow:We,pulseHue:Xe}},exit:{hold:8,mode:"Cascade morph",out:.8,in:1.2,feather:83,warp:32,swirl:-14,stagger:40}},{name:"The Levee Burns",description:"Line 07 \xB7 A short in the rain",note:"The call goes dead. Across the water a patch of hot orange light survives the downpour.",options:{...Et,region:"Cavern",shelter:"Rock shelter",bed:"Obsidian",fire:!0,flame:2.07,firePower:2.4,embers:87,smoke:31,flicker:23,weather:"Rain",rain:29,slant:3.7,tintFireHue:18,tintFireAmount:43,tintHighlightsHue:14,tintShadowsHue:222,fillHue:202,keyPower:14,rimHue:341,rimPower:44,waterfallShape:"Veil",flow:7.4,path:"Dolly",push:.12,drift:.33,roll:-5,fov:49,audioRoot:65,audioBeat:15,audioBells:0,audioNoise:9,audioPad:77,audioRoar:36,audioCutoff:1920,audioReverb:45,routes:{...ct,emberGlow:lt,fireCurl:Ve,smoke:We,tintWaterHue:Xe}},exit:{hold:8,mode:"Iris",out:.6,in:1.4,irisX:38,irisY:55,irisEdge:35}},{name:"Dial Tone at Sunrise",description:"Line 08 \xB7 Return to the motel",note:"Back by the pool, peach light slides over the water. A flock heads east before the phone rings again.",options:{...ur,sky:"Sunlight",backdrop:"Spruit sunrise",skyYaw:-55,skyPower:.76,skySaturation:1.08,skyBlur:1.6,tintSkyHue:14,tintSkyAmount:49,tintStoneHue:345,tintStoneAmount:49,tintWaterHue:174,tintWaterAmount:68,tintHighlightsHue:34,tintShadowsHue:264,vibrance:104,keyPower:20,rimPower:18,flow:8.5,birds:4,altitude:5.2,flight:.7,fov:55,path:"Crane",crane:9,drift:.27,audioBeat:47,audioBells:38,audioPad:57,audioBreaks:6,routes:{...ct,fallGap:lt,palmSway:Ve,birdGlow:We,tintSkyAmount:Xe}},exit:{hold:8,mode:"Soft morph",out:1,in:1,feather:98,warp:4,waveRate:.2}}];var Qi=[{name:"Committees of Manitoba",scenes:lr},{name:"The Orchard Above the Storm",scenes:hr},{name:"Hotline Broward County",scenes:dr}];var Cc=[{name:"Casc\u0250d\xE8 gorge (synth)",file:""},{name:"Wheldrake Wood",file:"audio/forest.wav"},{name:"Central Hall, York",file:"audio/hall.wav"},{name:"R1 Reactor Hall",file:"audio/reactor.wav"},{name:"First Baptist, Nashville",file:"audio/church.wav"}],rs={audioLevel:55,audioResponse:100,audioField:36,audioRoar:78,audioSpray:48,audioDrops:19,audioSwell:21,audioCycle:7.8,audioGrains:0,audioGrainSize:180,audioDensity:18,audioPitch:-7,audioPlayhead:50,audioSpread:35,audioPad:0,audioDrift:28,audioRoot:110,audioDetune:6,audioBells:0,audioBeat:0,audioTempo:96,audioSwing:12,audioBreaks:24,audioNoise:0,audioDrive:0,audioCutoff:9800,audioEcho:0,audioRoom:0,audioReverb:16,audioPredelay:18,audioDamping:5500},fr={audioLevel:["Master volume",0,100,1,"%"],audioResponse:["Follow scene",0,100,1,"%"],audioField:["Field recording",0,100,1,"%"],audioRoar:["Low roar",0,100,1,"%"],audioSpray:["Fine spray",0,100,1,"%"],audioDrops:["Bubble density",0,100,1,"%"],audioSwell:["Tidal swell",0,100,1,"%"],audioCycle:["Wave period",1,30,.1,"s"],audioGrains:["Grain level",0,100,1,"%"],audioGrainSize:["Grain length",15,600,1,"ms"],audioDensity:["Grains per second",1,48,1,""],audioPitch:["Transpose",-24,24,1,"st"],audioPlayhead:["Sample position",0,100,1,"%"],audioSpread:["Grain scatter",0,100,1,"%"],audioDrift:["Drift period",2,90,1,"s"],audioPad:["Harmonic drone",0,100,1,"%"],audioRoot:["Root pitch",55,330,1,"Hz"],audioDetune:["Detune",0,40,1,"ct"],audioBells:["Glass bells",0,100,1,"%"],audioBeat:["Drum level",0,100,1,"%"],audioTempo:["Audio tempo",40,200,1,"BPM"],audioSwing:["Swing",0,50,1,"%"],audioBreaks:["Glitch fills",0,100,1,"%"],audioNoise:["Metallic noise",0,100,1,"%"],audioDrive:["Overdrive",0,100,1,"%"],audioCutoff:["Tone cutoff",250,18e3,10,"Hz"],audioEcho:["Dotted echo",0,100,1,"%"],audioRoom:["Impulse response",0,Cc.length-1,1,""],audioReverb:["Reverb mix",0,100,1,"%"],audioPredelay:["Pre-delay",0,250,1,"ms"],audioDamping:["Reverb cutoff",400,16e3,10,"Hz"]};function qe(o){return{...rs,...o}}var me={Falls:qe({}),"High tides":qe({audioRoar:92,audioField:87,audioSpray:78,audioDrops:5,audioSwell:96,audioCycle:11.2,audioRoom:2,audioReverb:30,audioPredelay:57,audioDamping:3800}),"Ambient drift":qe({audioResponse:28,audioRoar:19,audioSpray:11,audioDrops:3,audioField:12,audioGrains:49,audioGrainSize:480,audioDensity:23,audioPitch:-19,audioSpread:65,audioPad:86,audioRoot:98,audioDetune:13,audioBells:29,audioEcho:51,audioTempo:52,audioRoom:4,audioReverb:58,audioPredelay:76,audioDamping:4200}),IDM:qe({audioResponse:23,audioRoar:20,audioSpray:16,audioDrops:45,audioField:0,audioGrains:62,audioGrainSize:53,audioDensity:13,audioPitch:12,audioSpread:93,audioPad:18,audioBells:61,audioBeat:90,audioTempo:154,audioSwing:21,audioBreaks:83,audioDrive:23,audioEcho:24,audioRoom:1,audioReverb:19}),"Abrasive noise":qe({audioResponse:34,audioRoar:43,audioField:0,audioSpray:27,audioDrops:0,audioGrains:88,audioGrainSize:24,audioDensity:45,audioPitch:3,audioSpread:5,audioSwell:75,audioCycle:2.8,audioRoot:178,audioNoise:91,audioDrive:90,audioCutoff:5700,audioRoom:3,audioReverb:24,audioDamping:2600}),Drones:qe({audioResponse:18,audioField:0,audioRoar:7,audioSpray:2,audioDrops:0,audioPad:97,audioRoot:73,audioDetune:24,audioDrift:56,audioCutoff:2600,audioRoom:3,audioReverb:51,audioPredelay:120,audioDamping:2300}),"Rain glass":qe({audioRoar:17,audioField:20,audioSpray:29,audioDrops:86,audioSwell:37,audioRoot:196,audioBells:72,audioTempo:84,audioEcho:27,audioRoom:2,audioReverb:46,audioPredelay:36,audioDamping:8900}),"Deep current":qe({audioResponse:69,audioRoar:90,audioField:28,audioSpray:6,audioDrops:9,audioSwell:82,audioCycle:16,audioPad:52,audioRoot:65,audioDetune:19,audioCutoff:740,audioRoom:3,audioReverb:35,audioPredelay:110,audioDamping:900}),"Tape dub":qe({audioResponse:26,audioField:24,audioRoar:22,audioSpray:5,audioDrops:9,audioPad:34,audioRoot:82,audioBells:55,audioBeat:78,audioTempo:79,audioSwing:28,audioBreaks:9,audioDrive:36,audioEcho:80,audioCutoff:3500,audioRoom:2,audioReverb:35,audioPredelay:31,audioDamping:2700})};function le(o,e,t,i,n,s,r){return{value:o,control:[e,t,i,n,s],hint:r}}var Rc={toasters:le(0,"Flying toasters",0,48,1,"","Launch a flock of winged enamel toasters. Each follows its own diagonal flight lane."),toastSlices:le(0,"Loose toast",0,80,1,"","Send slices of buttered toast tumbling between the wings."),toastScale:le(1,"Breakfast size",.2,2.8,.01,"\xD7","Enlarge the entire flock, including wings and loose toast."),toastSpeed:le(1,"Cruise speed",-3,3,.01,"\xD7","Slide the flock across the valley. Reverse to fly back up the screen."),toastFlap:le(1.56,"Wing beat",0,6,.01,"Hz","Sweep the individual pinions up and down."),toastSpan:le(1,"Wingspan",.15,2,.01,"\xD7","Stretch the articulated wings from the brass hinges."),toastGlide:le(.63,"Glide slope",-1,1,.01,"","Tilt the flight lanes. Positive slopes descend toward the pool."),toastSpread:le(1,"Lane depth",0,1.5,.01,"\xD7","Spread the formation between the waterfall and the lens."),toastPop:le(1,"Pop height",0,3,.01,"\xD7","Kick a fresh slice out of the slot at the top of each cycle."),toastHeat:le(.6,"Browning",0,1,.01,"","Go from pale sourdough to nearly burnt crust."),toastHue:le(180,"Enamel hue",0,360,1,"\xB0","Shift the enamel and wing tip highlights around the color wheel."),toastChrome:le(.6,"Chrome finish",0,1,.01,"","Polish the case until the surrounding sky reflects in it."),toastSeed:le(7,"Flight seed",0,255,1,"","Change the lane order and phase offsets without resetting time."),saverDim:le(0,"After hours",0,1,.01,"","Dim the landscape behind the moving objects. At full strength only the desktop effects and wildlife remain."),saverStars:le(0,"Star tunnel",0,2,.01,"\xD7","Send points of light out from the center of the picture."),saverCity:le(0,"Window lights",0,2,.01,"\xD7","Build a miniature skyline with independently lit windows along the water."),saverRose:le(0,"Vector rose",0,2,.01,"\xD7","Draw a changing set of luminous polar curves."),saverPetals:le(5,"Petal count",2,21,1,"","Set the number of lobes on the vector traces."),saverSpot:le(0,"Roaming spotlight",0,1,.01,"","Reveal one moving circle of the scene at a time."),saverRate:le(.74,"Desktop clock",-3,3,.01,"\xD7","Scrub the star tunnel, skyline, rose and spotlight forward or backward.")};function as(o){return Object.fromEntries(Object.entries(Rc).map(([e,t])=>[e,t[o]]))}var ht=as("value"),hg=as("hint"),pr=as("control");var ci={"Breakfast flight":{...ht,toasters:13,toastSlices:19,saverDim:.32},"Midnight shift":{...ht,saverDim:.96,saverCity:1.2,saverStars:.55},"Laser garden":{...ht,saverDim:.88,saverRose:1.45,saverPetals:7,saverRate:.52},Searchlight:{...ht,saverSpot:.96,saverStars:.26},"Warp breakfast":{...ht,toasters:27,toastSlices:27,toastScale:.92,toastSpeed:1.7,saverStars:1.4,saverDim:1,toastChrome:.86,toastHue:319},"Clear desktop":ht},Vt={sky:"Moonlight",foreground:0,mist:8,aperture:0,flow:7,foliage:!1,look:"Photorealistic",exposure:-.24,bloom:32,filter:"CRT",filterMix:.23,theme:"Arcade phosphor"},en=[{name:"Breakfast at 3 AM",description:"Flying toasters \xB7 Butter side up",note:"Follow the brass wing hinges as hot slices pop up. Turn After hours all the way up for a black desktop.",options:{...Vt,...me["Tape dub"],...ci["Breakfast flight"],backdrop:"Violet dusk",theme:"Amber",toastScale:1.19,toastHue:176,toastPop:1.43,saverStars:.45}},{name:"Last Window Awake",description:"Starry skyline \xB7 City after midnight",note:"Watch the apartment windows blink on and off above their broken reflections. Bring the falls back with After hours.",options:{...Vt,...me["Ambient drift"],...ci["Midnight shift"],saverDim:.87,saverRate:.31,theme:"Lunar dust",filter:"VGA",filterMix:.24}},{name:"Fish in the Monitor",description:"Desktop aquarium \xB7 Silent reef",note:"Look for the ray below the school. Change the shoal depth to bring the fish up to the glass.",options:{...Vt,...me["Deep current"],fish:42,rays:2,jellies:5,schoolZ:3.4,swimDepth:.51,seaGlow:1.42,animalSize:1.31,fov:53,reflection:18,normal:17,glass:.42,depth:3.7,clearWater:4,trace:!1,theme:"Lagoon",saverDim:.55,saverStars:.13}},{name:"Rose Plotter",description:"Polar curves \xB7 Phosphor traces",note:"Each line follows a different phase of the same rose. Try an odd petal count and slow the desktop clock.",options:{...Vt,...me.IDM,...ci["Laser garden"],theme:"Liquid neon",saverStars:.19,saverPetals:5}},{name:"The Night Watchman",description:"Spotlight \xB7 Rain on glass",note:"A moving circle of light roams the flooded power station. Slide the clock below zero to retrace its path.",options:{...Vt,...me["Rain glass"],...ci.Searchlight,region:"Power station",weather:"Rain",rain:68,sky:"Sunset",saverRate:.64,theme:"Graphite",filter:"VHS",filterMix:.25}},{name:"Butter Beyond Orion",description:"Warp tunnel \xB7 Galactic breakfast",note:"Switch off Loose toast to let the chrome flock sail alone against the stars. Orbit to catch their silhouettes from below.",options:{...Vt,...me.Drones,...ci["Warp breakfast"],region:"Outer space",backdrop:"Deep space",saverDim:.89,theme:"Orchid",filter:"None",toastSeed:24}}];function Y(o,e,t,i,n,s,r){return{value:o,control:[e,t,i,n,s],hint:r}}var mr={cinders:Y(120,"Airborne embers",0,1600,1,"","Launch hot fragments from the logs. The separate Sparks control sets the short ballistic arcs."),emberLife:Y(3,"Ember lifetime",.2,9,.05,"s","Let rising embers cool and fade on longer paths."),emberLift:Y(1,"Ember lift",.05,3,.05,"\xD7","Scale the thermal updraft driven by gravity and flame height."),emberSpread:Y(.54,"Ember spread",0,3,.01,"m/s","Fan fragments away from the center of the fire."),emberCurl:Y(1.2,"Ember rotation",-7,7,.05,"rad/s","Spin the rising column. Negative values reverse the vortex."),emberSize:Y(9,"Ember radius",1,35,.5,"mm","Change the size of each glowing fragment."),emberTrail:Y(1.3,"Ember trails",0,6,.05,"\xD7","Stretch the glow along the projected direction of travel."),emberGlow:Y(1.4,"Ember glow",0,6,.05,"\xD7","Brighten the hot center and soft orange halo."),emberBurst:Y(.52,"Ember bursts",0,4,.01,"Hz","Send waves of sparks up the plume. Zero gives a steady stream."),fireAsh:Y(90,"Campfire ash",0,1200,1,"","Carry tumbling ash above the coals and downwind as the plume cools."),ash:Y(0,"Falling ash",0,4e3,1,"","Scatter ash across the whole scene, even without a fire."),ashSize:Y(19,"Ash radius",2,70,.5,"mm","Set the size of irregular flakes."),ashFall:Y(.63,"Ash settling",.05,3,.01,"m/s","Change how quickly flakes descend in still air."),ashFlutter:Y(1,"Ash flutter",0,4,.05,"\xD7","Vary side slip and the speed of each tumbling flake."),ashLight:Y(.7,"Ash lightness",0,1,.01,"","Move from dark soot through gray ash to pale flakes."),pollen:Y(0,"Pollen",0,4e3,1,"","Fill the valley with tiny airborne grains."),pollenSize:Y(13,"Pollen radius",1,50,.5,"mm","Scale each grain and the light it scatters."),pollenFall:Y(.16,"Pollen settling",0,2,.01,"m/s","Let pollen sink slowly or hover in the air."),pollenLight:Y(1.1,"Pollen glint",0,5,.05,"\xD7","Raise the backlit highlights on drifting grains."),pollenHue:Y(46,"Pollen hue",0,360,1,"\xB0","Tint the grains and their soft fringes."),fireflies:Y(0,"Flying insects",0,1800,1,"","Gather insects in small hovering swarms across the water."),flySize:Y(14,"Insect radius",2,40,.5,"mm","Change the size of the body and wings."),flySpeed:Y(1,"Flight speed",0,4,.05,"\xD7","Move from hovering to quick darting flight."),flyGlow:Y(1.2,"Firefly glow",0,5,.05,"\xD7","Light the abdomen and surrounding air. Set to zero for gnats."),flyBlink:Y(.64,"Firefly pulse",0,4,.01,"Hz","Set the average flash rate. Zero gives a continuous light."),moteSeed:Y(32,"Particle seed",0,999,1,"","Redistribute the particles without changing their settings."),moteTurbulence:Y(1,"Air eddies",0,3,.05,"\xD7","Let neighboring particles follow shared rolling currents."),moteWind:Y(1,"Particle wind",0,3,.05,"\xD7","Scale the effect of the scene crosswind on airborne particles."),groundFog:Y(0,"Ground fog",0,180,1,"","Build a local bank of low cloud from overlapping wisps."),fogX:Y(0,"Fog center X",-12,12,.1,"m","Move the bank left or right. The fire sits at X \u22122.52."),fogZ:Y(3.8,"Fog center Z",-6,14,.1,"m","Slide the bank from the waterfall toward the camera."),fogRadius:Y(4,"Fog radius",.5,12,.1,"m","Spread the bank farther from its center."),fogHeight:Y(.36,"Fog height",.05,5,.05,"m","Lift the center of the cloud above pool level."),fogSize:Y(1.25,"Fog wisp width",.1,3.5,.05,"m","Broaden individual wisps into long strands."),fogDepth:Y(.45,"Fog thickness",.05,2.5,.05,"m","Change the vertical thickness of each strand."),fogSpeed:Y(.75,"Fog evolution",0,3,.05,"\xD7","Change how fast the bank rolls, curls and reforms."),fogOpacity:Y(.48,"Fog opacity",0,1,.01,"","Change the opacity of the local fog independently of its size."),impactMist:Y(0,"Waterfall mist",0,240,1,"","Add billows at the landing of each active waterfall ribbon."),mistRise:Y(1.5,"Mist lift",0,5,.05,"m/s","Lift the impact cloud as the droplets slow."),mistFan:Y(1,"Mist fan",0,3,.05,"m/s","Spread mist away from the impact line."),mistLife:Y(2.4,"Mist lifetime",.15,7,.05,"s","Give the billows longer to spread before fading."),mistTwist:Y(.8,"Mist curl",-3,3,.05,"rad/s","Turn the billows into rolling eddies in either direction."),mistSize:Y(.6,"Mist radius",.05,2.5,.05,"m","Change the width of the growing billows."),mistAspect:Y(1,"Mist aspect",.15,3,.05,"\xD7","Flatten mist into fans or stretch it into tall plumes."),mistSoftness:Y(1,"Mist softness",.1,2,.05,"\xD7","Soften the outer edges or reveal fine filaments."),mistOpacity:Y(.45,"Mist opacity",0,1,.01,"","Change the opacity of the new impact mist independently of waterfall spray.")},Pc=Object.keys(mr);function os(o){return Object.fromEntries(Pc.map(e=>[e,mr[e][o]]))}var gr=os("value"),yr=os("control"),dg=os("hint");function ut(o,e,t){return{name:o,description:e,patch:t}}var fg=[ut("Firestorm","Light the fire and send a twisting shower of embers through the smoke.",{fire:!0,cinders:690,emberLift:1.35,emberBurst:1.18,emberLife:3.65,emberSpread:.85,emberTrail:2.15,emberGlow:2,emberCurl:3.25,fireAsh:190}),ut("Last coals","Light a slow stream of low, red embers with drifting ash.",{fire:!0,cinders:220,emberLift:.63,emberLife:2.8,emberGlow:.85,emberTrail:.4,emberSpread:.37,emberCurl:-1.4,emberBurst:.24,fireAsh:325}),ut("Ashfall","Loose gray flakes tumble in the crosswind.",{ash:2240,ashSize:29,ashFall:.78,ashLight:.65,ashFlutter:1.55}),ut("Golden pollen","Warm grains drift slowly in the air.",{pollen:2480,pollenSize:17,pollenHue:45,pollenLight:1.9,pollenFall:.12}),ut("Fireflies","Small groups of fireflies blink above the pool.",{fireflies:290,flyGlow:2,flySize:17,flySpeed:.75,flyBlink:.54}),ut("Gnat swarms","Dark, fast insects dart above the water.",{fireflies:970,flyGlow:0,flySize:13,flySpeed:2.1,flyBlink:0}),ut("River fog","A low bank of mist rolls across the foreground.",{groundFog:100,fogHeight:.36,fogRadius:4.7,fogSize:1.6,fogDepth:.45,fogOpacity:.49}),ut("Plunge cloud","Fans of mist rise where the falls strike the pool.",{impactMist:152,mistRise:1.75,mistFan:1.28,mistLife:2.75,mistSize:.68,mistAspect:1.25,mistOpacity:.6})];var Wt={slickScale:1,slickRate:.65,slickCurl:1,slickBreak:.27,slickEdge:1,slickBands:1,slickRough:.12,slickMirror:.7},vr={slickScale:["Slick islands",.15,4,.01,"\xD7"],slickRate:["Film drift",-3,3,.01,"\xD7"],slickCurl:["Surface shear",0,3,.01,"\xD7"],slickBreak:["Film breakup",0,1,.01,""],slickEdge:["Meniscus",0,3,.01,"\xD7"],slickBands:["Fringe density",.1,3,.01,"\xD7"],slickRough:["Oil roughness",.05,.75,.01,""],slickMirror:["Oil reflections",0,1,.01,""]};var mg={"Black mirror":{...Wt,filmNm:285,oilShine:.34,slickMirror:1,slickRough:.058,slickRate:.29,slickBreak:.51},"Petrol blue":{...Wt,filmNm:277,oilShine:1.43,slickScale:.62,slickBands:.52,slickBreak:.32,slickEdge:1.36},"Copper tide":{...Wt,filmNm:388,oilShine:1.69,slickScale:.45,slickCurl:1.65,slickBands:.34,slickRate:-.36,slickRough:.2},"Prism storm":{...Wt,filmNm:693,oilShine:2.75,slickScale:1.4,slickCurl:1.75,slickBands:1.87,slickRate:1.26,slickEdge:1.9,slickBreak:.38}};var br={sundogs:0,halo:0,haloRadius:22,haloWidth:1.8,dispersion:1,parhelion:4,pillar:0,outerArc:0,flare:0,flareSpread:1,flareSize:1,flareCount:5,flareFringe:.42,flareStreak:.36,flareSpikes:8,flareAngle:0,galaxyGain:1.7,galaxyTilt:0,nebula:0,eclipse:.65},xr={sundogs:["Sundogs",0,4,.01,"\xD7"],halo:["Ice halo",0,3,.01,"\xD7"],haloRadius:["Halo angle",8,52,.1,"\xB0"],haloWidth:["Halo width",.2,8,.1,"\xB0"],dispersion:["Spectral spread",0,3,.01,"\xD7"],parhelion:["Sundog height",.5,24,.1,"\xB0"],pillar:["Sun pillar",0,3,.01,"\xD7"],outerArc:["46\xB0 halo",0,3,.01,"\xD7"],flare:["Lens flare",0,3,.01,"\xD7"],flareSpread:["Ghost spacing",.1,2,.01,"\xD7"],flareSize:["Ghost radius",.2,4,.01,"\xD7"],flareCount:["Internal reflections",0,12,1,""],flareFringe:["Color fringe",0,2,.01,"\xD7"],flareStreak:["Horizontal flare",0,3,.01,"\xD7"],flareSpikes:["Starburst rays",2,20,1,""],flareAngle:["Starburst angle",-180,180,1,"\xB0"],galaxyGain:["Milky Way gain",.05,6,.01,"\xD7"],galaxyTilt:["Galactic roll",-180,180,1,"\xB0"],nebula:["Nebula veil",0,3,.01,"\xD7"],eclipse:["Eclipse diameter",.1,2,.01,"\xD7"]};var vg=Math.PI/180;var Ct={region:"Outer space",sky:"Nebula",backdrop:"Milky Way",skyYaw:75,skyRise:.03,fov:64,foliage:!1,bloom:19,shafts:0,stars:1.68,flow:8.6,mist:9,foreground:0,reflection:117,exposure:-.47,intro:.12,theme:"Orchid"},tn=[{category:"Space",name:"Velvet Meridian",description:"Milky Way \xB7 Blue hour",note:"The pale stripe crossing the sky is the Milky Way. Watch for its reflection in the plunge pool.",options:{...Ct,...me["Ambient drift"],galaxyTilt:-23,skyDrift:.24,galaxyGain:2.85,moon:4.7,moonX:-14,moonY:9,planet:0,gravity:2.36}},{category:"Space",name:"The Glass Observatory",description:"Prismatic reef \xB7 Double orbit",note:"Under a pale ringed world, the luminous jellies are almost a second constellation.",options:{...Ct,...me.Drones,planet:13,longitude:17,latitude:15,moon:3.3,moonX:-23,moonY:13,rings:.8,galaxyTilt:28,nebula:.76,skyYaw:65,glass:.92,tintWaterHue:209,tintWaterAmount:42,flow:4.2,bioGlow:1.33,jellies:8,seaGlow:1.08,trace:!1,clearWater:3.4,swimDepth:.36}},{category:"Space",name:"In the Shadow of Io",description:"Jupiter \xB7 Long exposure",note:"Jupiter clears the ridge while the arc of the galaxy turns overhead.",options:{...Ct,...me["Deep current"],planetType:"Jupiter",rings:0,planet:11,longitude:-14,latitude:14,planetPhase:23,orbitSpeed:.21,skyYaw:68,galaxyTilt:-8,gravity:1.8,theme:"Amber"}},{category:"Nightfall",name:"The Red Sacrament",description:"Black sun \xB7 Obsidian",note:"The eclipse turns the water to garnet. Wait for the bats to pass across the disc.",options:{...Ct,...me.Drones,backdrop:"Red eclipse",theme:"Volcanic glass",bed:"Obsidian",planet:0,bats:17,skyPower:1.88,galaxyGain:1.26,tintWaterHue:356,tintWaterSaturation:90,tintWaterAmount:87,eclipse:1.24}},{category:"Nightfall",name:"Cathedral of Ash",description:"Blood firmament \xB7 Ancient ruins",note:"Scarlet dust moves behind the broken pillars while the fire catches the stone.",options:{...Ct,...me["Rain glass"],region:"Ancient ruins",backdrop:"Blood firmament",theme:"Volcanic glass",altar:!0,planet:0,fire:!0,ash:360,groundFog:28,batSpeed:.67,bats:11,galaxyGain:2.39,skyDrift:.6,fillHue:344,fillColor:.78,fillPower:12}},{category:"Space",name:"Soft Reset",description:"Classic twilight \xB7 Indigo ridges",note:"A quiet sky of layered paper hills gives way to the stars. The stones skip by themselves.",options:{...Ct,...me["Tape dub"],backdrop:"Violet dusk",look:"N64",region:"Open highlands",planet:0,theme:"Aero glass",swell:.57,flow:5.1,skyRise:-.07,autoSkip:!0}},{category:"Weather",name:"Three Winters",description:"Sundogs \xB7 Glacial ice",note:"The bright arcs on either side of the sun come from a halo of ice crystals.",options:{...Ct,...me["High tides"],region:"Lunar surface",sky:"Sunlight",backdrop:"Landscape",theme:"Polar",planet:0,bed:"Glacial ice",elevation:16,sun:0,fov:66,sundogs:1.92,halo:.75,dispersion:1.4,pillar:.41,outerArc:.23,flare:.37,flareStreak:.41,freeze:32,exposure:-.79}},{category:"Nature",name:"The Late Train",description:"Quiet valley \xB7 After rain",note:"At the turn of the camera a tiny solar reflection travels across the glass.",options:{...me["Rain glass"],sky:"Sunlight",region:"Open highlands",backdrop:"Alpine valley",sun:-6,elevation:13,sunRadius:.48,sunlight:.63,flare:.65,flareSpikes:12,flareFringe:.84,flareStreak:.48,foliage:!0,pollen:940,impactMist:22,flow:4.7,exposure:-1.02,theme:"Canopy",sundogs:.26,halo:.16,path:"Drift",drift:.45}}];var Sr={burstPower:1,burstDrops:1,burstLift:1,burstReach:1,burstRing:0,burstArc:360,burstYaw:0,burstSpin:0,burstJets:0,burstNoise:1,burstWake:1,burstRadius:1,burstToss:1},_r={burstPower:["Burst power",.05,2.5,.01,"\xD7"],burstDrops:["Drop count",.05,3,.01,"\xD7"],burstLift:["Vertical lift",0,2.5,.01,"\xD7"],burstReach:["Fan width",.05,3,.01,"\xD7"],burstRing:["Hollow center",0,1,.01,""],burstArc:["Spray arc",1,360,1,"\xB0"],burstYaw:["Spray bearing",-180,180,1,"\xB0"],burstSpin:["Spiral twist",-720,720,1,"\xB0"],burstJets:["Radial jets",0,32,1,""],burstNoise:["Jet scatter",0,1,.01,""],burstWake:["Impact force",0,3,.01,"\xD7"],burstRadius:["Impact radius",.1,4,.01,"\xD7"],burstToss:["Drag impulse",0,3,.01,"\xD7"]};var wr={fireCooling:1,fireDrying:4,steamFade:.6,steamLift:1,steamLife:2.8,steamSpread:.42,steamCurl:1.38,steamSize:.76,steamDrift:.8,steamSoftness:1,steamScatter:1},ls={fireCooling:["Water cooling",.1,4,.05,"\xD7"],fireDrying:["Wood drying half-life",.25,30,.05,"s"],steamFade:["Steam half-life",.1,4,.05,"s"],steamLift:["Steam lift",0,3,.05,"\xD7"],steamLife:["Wisp lifetime",.3,8,.05,"s"],steamSpread:["Steam spread",0,2,.01,"m/s"],steamCurl:["Steam curl",0,3,.05,"\xD7"],steamSize:["Billow size",.15,2.5,.05,"\xD7"],steamDrift:["Wind coupling",0,2,.05,"\xD7"],steamSoftness:["Edge softness",.1,2,.05,"\xD7"],steamScatter:["Light scattering",0,3,.05,"\xD7"]},Ag=Object.keys(ls);var Mr={mushroom:"Prism",capWidth:1,stemHeight:1,gillCount:32,capFleck:1,capWave:0,capGlow:1,fish:0,rays:0,jellies:0,swimSpeed:1,animalSize:1,schoolSpread:1,swimDepth:.48,schoolZ:3.9,seaHue:182,seaGlow:.42,finBeat:1,shoalTurn:1},Ar={capWidth:["Cap diameter",.25,2.5,.01,"\xD7"],stemHeight:["Stem length",.35,2.4,.01,"\xD7"],gillCount:["Gill ridges",8,72,1,""],capFleck:["Cap markings",0,2,.01,"\xD7"],capWave:["Rim undulation",0,2,.01,"\xD7"],capGlow:["Glow rhythm",0,4,.01,"\xD7"],fish:["Reef fish",0,96,1,""],rays:["Manta rays",0,8,1,""],jellies:["Moon jellies",0,32,1,""],swimSpeed:["Swimming speed",0,3,.01,"\xD7"],animalSize:["Creature scale",.3,2.4,.01,"\xD7"],schoolSpread:["School spread",.2,2,.01,"\xD7"],swimDepth:["Dive depth",.16,2.5,.01,"m"],schoolZ:["Pool position",1,8,.05,"m"],seaHue:["Reef hue",0,360,1,"\xB0"],seaGlow:["Ocean glow",0,3,.01,"\xD7"],finBeat:["Fin tempo",0,3,.01,"\xD7"],shoalTurn:["Turning rate",.2,3,.01,"\xD7"]};var nn={look:"Ultra photorealistic",flow:6,trace:!1,opening:2.1,normal:28,chop:.38,ripple:45,reflection:46,glass:.52,clearWater:3.65,depth:3.6,swell:.44,foreground:0,aperture:0,mist:12,spray:38,exposure:-.36,foam:65,intro:.22,theme:"Lagoon"},cs={look:"Ultra photorealistic",fungi:40,flow:6,spores:45,capWave:.4,foreground:0,mist:21,exposure:-.35,theme:"Orchid"},sn=[{name:"The Manta Garden",description:"Sunlit shallows \xB7 Sea arch",note:"Watch the wings fold as the rays pass under the rippled caustics.",options:{...nn,region:"Sea arch",sky:"Sunlight",rays:2,fish:23,swimSpeed:.76,seaGlow:.54,animalSize:1.08,seaHue:184,swimDepth:.58}},{name:"A Choir of Bells",description:"Jellyfish \xB7 Moonlight",note:"Long tentacles light the floor beneath the glassy blue bells.",options:{...nn,sky:"Moonlight",jellies:13,fish:6,swimSpeed:.64,animalSize:1.54,seaGlow:1.96,seaHue:202,theme:"Polar",bloom:29}},{name:"The Gilded Shoal",description:"Reef fish \xB7 Clear water",note:"Tilt the camera down to follow the gold stripes below the foam.",options:{...nn,fish:33,animalSize:.98,swimSpeed:.89,schoolSpread:1.14,seaHue:37,seaGlow:.89,palms:4,theme:"Amber"}},{name:"Liberty After Rain",description:"Liberty caps \xB7 Mist",note:"Pointed little bells nod above the moss on the banks.",options:{...cs,mushroom:"Liberty cap",pollen:260,groundFog:46,weather:"Drizzle",rain:12,bioGlow:.38,fungusSize:1.84,alienHue:45,theme:"Canopy"}},{name:"Cubensis Cathedral",description:"Blue gills \xB7 Night garden",note:"Golden caps and electric blue gills pulse in the dark on both sides of the falls.",options:{...cs,mushroom:"Cubensis",fireflies:113,sky:"Moonlight",fungi:50,fungusSize:1.36,bioGlow:1.61,alienHue:157,capGlow:1.4,bloom:33}},{name:"Symbiotic Sea",description:"Mixed grove \xB7 Luminous reef",note:"Scarlet caps and chanterelles meet drifting bells. The glow passes from the bank to the pool.",options:{...cs,...nn,mushroom:"Mixed grove",fungi:52,capWave:1.2,fish:22,jellies:8,rays:2,animalSize:1.28,seaGlow:1.42,sky:"Moonlight",fungusSize:1.45,alienHue:305,bioGlow:1.35,theme:"Orchid"}}];var Tr={rippleSize:1,rippleRate:1,rippleDecay:1,rippleBands:1,rippleSharp:1,rippleDrift:0,rippleSkew:1,rippleEcho:0,rippleTwist:0,rippleFoam:0,rippleGlint:0},Er={rippleSize:["Ring height",0,3,.01,"\xD7"],rippleRate:["Ring speed",.1,3,.01,"\xD7"],rippleDecay:["Ring lifetime",.2,3,.01,"\xD7"],rippleBands:["Ring spacing",.45,3,.01,"\xD7"],rippleSharp:["Crest sharpness",.25,3,.01,"\xD7"],rippleDrift:["Wake drift",-2,2,.01,"m/s"],rippleSkew:["Ring stretch",.4,2.5,.01,"\xD7"],rippleEcho:["Secondary waves",0,1,.01,""],rippleTwist:["Crest twist",-1,1,.01,""],rippleFoam:["Crest foam",0,1,.01,""],rippleGlint:["Crest glint",0,3,.01,"\xD7"]};var Cr={chainDepth:22,chainGain:6,chainGate:-54,chainAttack:25,chainRelease:310,chainLow:35,chainHigh:9e3,chainCurve:1},Rr={chainDepth:["Sidechain depth",-100,100,.1,"%"],chainGain:["Input trim",-36,48,.1,"dB"],chainGate:["Noise floor",-90,-6,1,"dB"],chainAttack:["Rise time",1,1500,1,"ms"],chainRelease:["Fall time",5,4e3,1,"ms"],chainLow:["Low cut",10,6e3,1,"Hz"],chainHigh:["High cut",50,2e4,1,"Hz"],chainCurve:["Level curve",.2,3,.01,"\xD7"]};var kc=["Water","Stone","Plants","Sky","Fire","Shadows","Midtones","Highlights"],Lc=["Hue","Saturation","Lightness","Amount"],Ic={Water:[182,78,46,0],Stone:[28,35,54,0],Plants:[100,48,44,0],Sky:[211,82,65,0],Fire:[21,96,54,0],Shadows:[237,50,24,0],Midtones:[326,40,58,0],Highlights:[44,90,81,0]},Dc={Hue:"Rotate the tint around the color wheel.",Saturation:"Move from gray to full color.",Lightness:"Darken toward black or brighten toward white.",Amount:"Blend the tint into the scene. Zero leaves the original color intact."},hs=kc.flatMap(o=>Lc.map((e,t)=>({key:`tint${o}${e}`,target:o,part:e,value:Ic[o][t]}))),Pr=Object.fromEntries(hs.map(({key:o,value:e})=>[o,e])),kr=Object.fromEntries(hs.map(({key:o,target:e,part:t})=>[o,[e+" "+(t==="Amount"?"tint":t.toLowerCase()),0,t==="Hue"?360:100,.1,t==="Hue"?"\xB0":"%"]])),Pg=Object.fromEntries(hs.map(({key:o,target:e,part:t})=>[o,e+" \xB7 "+Dc[t]]));var Lr={rayFocus:0,rayDepth:1,raySpread:.7,rayPrism:.8,rayContrast:1.6,shutter:0,trailMix:.8,trailThreshold:.54,trailGain:1.1,trailTint:205,trailColor:.27,bubbleRadius:0,bubbleX:50,bubbleY:53,bubbleSpeed:0,bubbleEdge:12,bubbleScale:1,bubbleRim:.16},Ir={rayFocus:["Focused sunlight",0,4,.01,"\xD7"],rayDepth:["Receiver depth",.1,2,.01,"\xD7"],raySpread:["Sun blur",0,5,.05,"px"],rayPrism:["Spectral offset",0,6,.05,"px"],rayContrast:["Focus contrast",.1,4,.01,"\xD7"],shutter:["Shutter half-life",0,5,.01,"s"],trailMix:["Trail opacity",0,1,.01,""],trailThreshold:["Light threshold",0,5,.01,""],trailGain:["Trail gain",.2,4,.01,"\xD7"],trailTint:["Trail hue",0,360,1,"\xB0"],trailColor:["Tint strength",0,1,.01,""],bubbleRadius:["Lens radius",0,100,1,"%"],bubbleX:["Lens horizontal",0,100,.1,"%"],bubbleY:["Lens vertical",0,100,.1,"%"],bubbleSpeed:["Spray time",-2,2,.01,"\xD7"],bubbleEdge:["Soft edge",1,100,1,"%"],bubbleScale:["Magnification",1,4,.01,"\xD7"],bubbleRim:["Lens rim",0,1,.01,""]};var Dr={folioInk:["Quill pressure",0,2,.01,"\xD7",.87,"Deepen the outlines at changes in luminance and depth."],folioWash:["Pigment wash",0,1,.01,"",.87,"Repaint shadows in indigo, midtones in malachite and highlights in warm vellum."],folioHatch:["Crosshatching",0,2,.01,"\xD7",.87,"Draw a second set of cut lines through the deepest shadow."],folioSpacing:["Cut spacing",2,24,.1,"px",6,"Adjust the distance between the engraved lines at 1080p."],folioPaper:["Vellum grain",0,2,.01,"\xD7",.62,"Layer fine paper fibers and aging stains into the pigment."],folioGold:["Gold leaf",0,2,.01,"\xD7",.68,"Catch luminous contours with flecks of hammered gold."],folioBorder:["Illuminated edge",0,1,.01,"",.62,"Frame the page with ruled bands and a painted lozenge border."],folioHue:["Pigment rotation",-180,180,1,"\xB0",0,"Rotate the illuminated pigments while preserving the paper and gold."],lineWeight:["Line width",.3,5,.05,"\xD7",1.15,"Radius of the depth contour in output pixels at reference size."],lineThreshold:["Edge cutoff",.01,.55,.01,"",.07,"Reject fine changes in depth before drawing an outline."],lineDetail:["Interior lines",0,1,.01,"",.23,"Trace changes of brightness inside a face, even on flat water."],inkHue:["Ink hue",0,360,1,"\xB0",268,"Tint the darkest outlines and strokes."],inkLift:["Ink brightness",0,.6,.01,"",.045,"From black ink through colored outlines to a fluorescent print."],printChroma:["Pigment",0,3,.01,"\xD7",1.42,"Saturation of the color beneath the screen print."],printAngle:["Screen angle",-90,90,1,"\xB0",42,"Rotate the dot grid and both sets of pen strokes."],hatchScale:["Line spacing",2,30,.25,"px",5.5,"Distance between parallel strokes at 1080 lines."],crossHatch:["Crosshatch",0,1,.01,"",.68,"Lay down a second set of marks in deep shadow."],inkDots:["Halftone",0,1,.01,"",.29,"Print shadow tones with round dots whose radius follows darkness."],dotPitch:["Dot spacing",2,36,.25,"px",8,"Distance between neighboring halftone centers at 1080 lines."],misprint:["Plate offset",0,10,.1,"px",0,"Slip the cyan and red plates in opposite directions."],printPaper:["Paper tooth",0,1,.01,"",.12,"Break up flat fills with stationary fibers and warm paper."],printLight:["White reserve",0,1,.01,"",.42,"Keep white spray and bright reflections free of ink."],inkShadow:["Shadow fill",0,1,.01,"",.2,"Flood low tones with solid ink."],inkBias:["Tone bias",-.48,.48,.01,"",0,"Move the boundaries between flat color bands."],n64Size:["Texture grid",8,128,1,"px",40,"Texels across a repeating tile before three-point sampling."],n64Filter:["Triangle filter",0,1,.01,"",1,"Blend nearest texels into a triangular three-sample reconstruction."],n64Soft:["Video softness",0,1,.01,"",.52,"Blend horizontal neighbors at the console raster scale."],n64Rows:["Video lines",120,720,1,"",240,"Set the vertical resolution of the simulated video signal."],n64Fog:["Distance fog",0,3,.01,"",.74,"Fade distant scenery into a pastel haze."],n64Dither:["Color dither",0,2,.01,"",.74,"Ordered dither before reducing the RGB bit depth."],n64Bits:["RGB depth",2,8,1,"bit",5,"Bits per primary color before display."],n64Wobble:["Scan wobble",0,3,.01,"px",0,"Horizontal drift at the simulated raster rate."],guildFacets:["Faceted light",0,1,.01,"",.83,"Flatten scanned surface normals into lit faces."],guildBands:["Shade levels",3,24,1,"",10,"Quantize the lightness ramp of painted surfaces."],guildMoss:["Moss tint",0,2,.01,"\xD7",1,"Paint green areas brighter or push them into olive."],guildOre:["Mineral seams",0,2,.01,"",.55,"Reveal streaks of warm metal in the rock faces."],guildLight:["Lantern light",0,1,.01,"",.28,"Mix a warm amber palette into highlights."],guildMist:["Draw fog",0,2,.01,"",.47,"Shorten the visible horizon with colored distance fog."],guildWater:["Painted water",0,1,.01,"",.62,"Mix bands of teal and pearl into moving water."],guildPixels:["Canvas lines",160,1080,1,"",384,"Height of the low-resolution fantasy canvas."],pulseRate:["Pulse speed",-2,2,.01,"Hz",.16,"Signed speed of the surface phase. Zero holds the color front."],pulseScale:["Band scale",.1,8,.01,"m",2.8,"Distance between rings on the world surface."],pulseWarp:["Fold",0,4,.01,"",1.4,"Bend the crest with a second oscillation across the stone."],pulseLight:["Emission",0,3,.01,"",.7,"Send the brightest bands into reflections and bloom."],pulseHue:["Palette phase",0,360,1,"\xB0",170,"Rotate the starting palette."],pulseSpread:["Spectrum",0,3,.01,"\xD7",.78,"Stretch the rainbow across each cycle."],pulseAmount:["Living surface",0,1,.01,"",.83,"Blend original shading with the moving material."],pulseSpin:["Spiral arms",-8,8,1,"",2,"Turn concentric waves into a spiral around the splash zone."],surfaceHue:["Material hue",-180,180,1,"\xB0",0,"Rotate material colors around a neutral gray axis before fog and bloom."],surfaceColor:["Material color",0,2,.01,"\xD7",1,"Adjust shading saturation before atmosphere and film."],surfaceContrast:["Material contrast",.4,2,.01,"\xD7",1,"Shape local contrast around a middle gray pivot."],surfaceFinish:["Roughness trim",-.7,.7,.01,"",0,"Polish or soften highlights on stone, leaves and masonry."]},Xt=Object.keys(Dr);function us(o){return Object.fromEntries(Xt.map(e=>[e,o(Dr[e])]))}var Fr=us(([o,e,t,i,n])=>[o,e,t,i,n]),Nr=us(o=>o[5]),Ig=us(o=>o[6]),Dg={Medieval:Xt.filter(o=>o.startsWith("folio")),"Comic ink":Xt.filter(o=>!o.startsWith("folio")&&!o.startsWith("n64")&&!o.startsWith("guild")&&!o.startsWith("pulse")&&!o.startsWith("surface")),N64:Xt.filter(o=>o.startsWith("n64")),"Guild classic":Xt.filter(o=>o.startsWith("guild")),Pulse:Xt.filter(o=>o.startsWith("pulse"))};function Ye(o){let e=60/o;return{tempo:o,syncA:!0,syncB:!0,syncC:!0,syncD:!0,divisionA:1,shapeA:"Sine",phaseA:75,depthA:9,envelopeA:!0,loopA:!0,attackA:e*.05,decayA:e*.28,sustainA:20,holdA:e*.35,releaseA:e*.32,divisionB:4,shapeB:"Triangle",depthB:9,divisionC:3,shapeC:"Sine",depthC:5,divisionD:16,shapeD:"Sine",depthD:8,intro:0,aperture:0,pulse:0,wind:.1,mist:15,shafts:0,spray:32,foliage:!1,leafFall:0,hemp:0,foreground:0,theme:"Liquid neon",fov:55,exposure:-.4,vibrance:122,bloom:21}}var rn=[{name:"100% Electronica",category:"Electronica",description:"100 BPM \xB7 Marble sunset",note:"The water splits on the beat. A much slower tide of pink and blue rolls across the colonnade.",options:{...Ye(100),look:"Pulse",region:"Ancient ruins",bed:"Marble",courseHeight:1.2,ruinWear:.16,monumentGold:.38,wetness:98,sky:"Sunset",backdrop:"Sunset clouds",skyPower:.56,skyYaw:54,sun:-19,elevation:16,sunRadius:2.1,sunlight:.63,palms:4,palmHeight:1.15,palmLean:.21,palmFronds:13,pulseHue:188,pulseSpread:.58,pulseScale:5.5,pulseSpin:-1,pulseRate:.21,pulseWarp:.44,pulseAmount:.71,pulseLight:.46,waterfallShape:"Split fan",fallGap:-12,fallFlare:.9,flow:12,foam:103,reflection:147,glass:1.48,normal:44,rimPower:31,rimHue:311,rimColor:.92,fillPower:19,fillHue:184,fillColor:.96,path:"Dolly",drift:.18,push:.07,routes:{fallGap:1,flow:5,pulseWarp:2,rimPower:4,pulseHue:8}}},{name:"Dial-Up Paradise",category:"Electronica",description:"96 BPM \xB7 Island cartridge",note:"Pairs of bright ripples skate between the palms. The picture wobbles on every fourth beat.",options:{...Ye(96),look:"N64",region:"Open highlands",bed:"Opal",theme:"Aero glass",backdrop:"Spruit sunrise",skyYaw:-54,skyPower:.72,skySaturation:1.47,palms:8,palmLean:.22,palmHeight:1.05,palmFronds:12,palmTint:27,n64Size:27,n64Rows:214,n64Soft:.58,n64Dither:1.1,n64Wobble:.35,waterfallShape:"Bell",fallStrength:87,fallBands:3,fallGap:-11,flow:13,autoSkip:!0,skipPattern:"Sweep",skipBurst:2,skipInterval:2.5,skipJitter:0,skipGap:.31,skipWidth:1.7,skipHeight:.16,skipGlow:2,skipHue:284,path:"Crane",crane:14,drift:.25,fov:62,rockHeight:.65,opening:2.3,routes:{fallFlare:1,n64Wobble:2,palmSway:4,n64Fog:8,skipHue:8}}},{name:"Turbine House",category:"Electronica",description:"128 BPM \xB7 Copper spillway",note:"Watch the windows above the spillway. Each short burst of light opens the gaps between four jets.",options:{...Ye(128),look:"Ultra photorealistic",theme:"Amber",region:"Power station",bed:"Copper",sky:"Moonlight",backdrop:"Rogland night",skyPower:.62,windows:1.44,stackHeight:.89,rockHeight:.68,surfaceFinish:-.21,reflection:138,wetness:100,waterfallShape:"Curtain",fallBands:4,fallGap:-6,fallPleat:.17,flow:17,lip:1.28,rimPower:38,rimHue:34,rimColor:.98,fillPower:18,fillHue:196,fillColor:.96,fov:59,path:"Dolly",push:.05,drift:.26,depthA:17,divisionC:1.5,routes:{windows:1,fallGap:1,foam:2,fillPower:4,rimX:8}}},{name:"Mint Condition",category:"Electronica",description:"120 BPM \xB7 Folded jade",note:"The jade banks fold like paper while a ribbon of water sways in three-beat phrases.",options:{...Ye(120),look:"Guild classic",theme:"Canopy",region:"Bamboo grove",bed:"Jade",guildPixels:320,guildMoss:1.36,guildLight:.16,guildOre:.79,guildBands:8,foliage:!0,shrubs:68,grass:26,wind:.8,leafFall:28,leafGold:.9,waterfallShape:"Serpentine",fallStrength:88,fallWave:-.21,flow:14.6,pattern:"Origami",amplitude:.63,frequency:.82,rate:.5,keyPower:21,keyHue:169,keyColor:.86,path:"Drift",panArc:6,drift:.2,routes:{amplitude:1,keyPower:2,fallBend:4,guildOre:8,fallWave:8}}},{name:"Static Bloom",category:"Electronica",description:"112 BPM \xB7 Seven petals",note:"A mushroom garden folds into a flower. Follow a spore as its seven reflections drift apart.",options:{...Ye(112),look:"Pulse",theme:"Orchid",region:"Outer space",bed:"Ametrine",sky:"Nebula",backdrop:"Deep space",skyPower:.73,stars:1.08,fungi:54,fungusSize:1.92,spores:79,alienHue:155,bioGlow:1.52,pulseHue:241,pulseSpread:.57,pulseSpin:4,pulseRate:-.23,pulseLight:.63,waterfallShape:"Hourglass",fallTwist:110,gravity:4.1,flow:13.6,demo:"Kaleidoscope",demoMix:1,demoScale:1.24,demoRate:-.28,demoFolds:7,depthA:5,depthB:4,depthC:7,divisionD:24,routes:{bioGlow:1,demoScale:2,fallFocus:4,pulseHue:8,alienHue:8}}},{name:"Sunset in Misprint",category:"Electronica",description:"105 BPM \xB7 Offset ink",note:"The colors of the desert print slip out of register as a white curtain divides the dunes.",options:{...Ye(105),look:"Comic ink",theme:"Amber",region:"Pyramids",bed:"Clay",backdrop:"Open fields",skyPower:.56,skySaturation:1.35,sun:-38,elevation:24,monumentHeight:1.21,monumentSpacing:1.16,ruinWear:.27,tiers:45,ink:.96,inkHue:239,inkLevels:4,inkDots:.56,dotPitch:6,inkLift:.09,printChroma:1.58,printPaper:.23,printAngle:36,misprint:1.8,hatching:.42,waterfallShape:"Veil",flow:15,lip:1.22,foam:118,fallPleat:.22,fov:62,path:"Drift",drift:.2,panArc:5,shapeC:"Hold",routes:{misprint:1,fallPleat:2,inkDots:4,printAngle:8,inkHue:8}}},{name:"Bass Fissure",category:"Electronica",description:"144 BPM \xB7 Molten bass",note:"Orange cracks flare on the downbeat. The molten strands wind tighter and then spring loose.",options:{...Ye(144),look:"Ultra photorealistic",theme:"Volcanic glass",region:"Basalt needles",bed:"Lava rock",sky:"Moonlight",backdrop:"Aurora",liquid:"Magma",density:2650,viscosity:18e3,tension:350,ior:1.52,absorption:4,crust:.84,magmaHeat:.88,flow:12.4,foam:7,spray:12,fluidity:.72,waterfallShape:"Corkscrew",fallTwist:-90,fallGap:-9,fallWaist:1.25,pattern:"Ripple tunnel",amplitude:.36,rate:.6,frequency:.61,bloom:28,exposure:-.75,rimPower:32,rimColor:.97,rimHue:217,depthB:6,routes:{magmaHeat:1,fallTwist:2,lip:4,crust:8,rimX:8}}},{name:"Lunar Dub",category:"Electronica",description:"80 BPM \xB7 Silver orbit",note:"Earth hangs over a liquid mirror. Four silver jets trace slow arcs in the low gravity.",options:{...Ye(80),look:"Film",theme:"Lunar dust",region:"Lunar surface",bed:"Slate",backdrop:"Deep space",sky:"Moonlight",planetType:"Earth",planet:11,latitude:16,longitude:21,planetPhase:33,earthLongitude:-95,rings:0,gravity:2.4,liquid:"Liquid metal",viscosity:1.5,tension:485,ior:1.65,density:13540,absorption:4,waterfallShape:"Horsetail",lip:.81,spray:14,foam:9,flow:8.2,wetness:91,nozzle:"Fountain",pourLocked:!0,pourJets:4,pourHeight:.26,pourSpeed:3.3,pourX:-.35,pourZ:4.7,pourSpin:-.08,pourSpread:13,pourPulse:.7,pourRate:.67,pourWobble:.01,pourWidth:.22,pourSize:1.12,discharge:1.45,stock:"CineStill 800T",filmMix:.38,grain:8,fillPower:22,fillHue:198,fov:62,zoomRise:8,rockHeight:.69,opening:2.26,depthA:4,routes:{fillPower:1,pourSpread:2,ripple:4,fallBend:8,fillHue:8}}},{name:"The Last Chord",category:"Electronica",description:"108 BPM \xB7 Opal sunrise",note:"The camera looks upstream as the glassy river bends. A slow wave of color travels back toward the hills.",options:{...Ye(108),look:"Pulse",theme:"Aero glass",region:"Open highlands",bed:"Opal",sky:"Sunset",backdrop:"Spruit sunrise",skyPower:.6,sunlight:.71,skyYaw:-37,pulseHue:133,pulseSpin:0,pulseScale:6.3,pulseRate:.18,pulseSpread:.89,pulseAmount:.67,pulseWarp:.64,pulseLight:.36,surfaceFinish:-.13,path:"Upstream",drift:.16,riverEnabled:!0,riverWidth:6.7,riverLength:18,riverDepth:.72,riverRiffles:.55,meander:1.95,riverGrade:.042,waterfallShape:"Horseshoe",fallStrength:82,flow:16.2,lip:1.48,demo:"Liquid glass",demoRate:-.38,demoMix:.21,demoScale:.93,rockHeight:.63,rockWidth:.78,depthC:6,divisionB:8,routes:{riverSpeed:1,demoMix:2,pulseLight:4,meander:8,pulseHue:8}}}];var Ze={look:"Guild classic",theme:"Amber",guildFacets:.86,guildBands:9,guildPixels:480,guildLight:.64,guildWater:.74,aperture:0,intro:.12,pulse:0,hemp:0},Br={autoSkip:!0,skipPattern:"Fan",skipBurst:3,skipGap:.35,skipJitter:0,skipInterval:3,skipHeight:.18,skipRadius:.12,skipSpread:19,skipWidth:.5,skipReach:6.4,skipGlow:1.35,skipHue:42,skipBands:.8,skipMist:.45},an=[{name:"The Silent Bell",description:"Abbey ruins \xB7 Twin falls",note:"Twin streams mark the spot where the abbey bell split. Follow them upstream to find the smith.",scene:"The Sunken Forum",options:{...Ze,guildMoss:1.42,guildOre:.8,guildMist:.42,backdrop:"Spruit sunrise",skyPower:.57,sun:-25,elevation:22,shafts:39,exposure:-.44,courseHeight:.92,ruinWear:.67,monumentGold:.29,birds:0,waterfallShape:"Split fan",fallFlare:.86,lip:.94,spray:46,path:"Dolly",push:.085,drift:.32,fov:56,zoomRise:16},exit:{hold:6,mode:"Cascade morph",out:.8,in:1.2,feather:76,warp:18}},{name:"Foxglove Reach",description:"Hill country \xB7 Fast current",note:"The old road ends at a bend in the river. White streaks mark the way over the lip.",scene:"Before the Plunge",options:{...Ze,theme:"Canopy",guildMoss:1.52,guildBands:8,guildMist:.5,riverGrade:.067,riverRiffles:.79,riverShear:.65,riverSpeed:.93,autumn:12,grass:96,drift:.22,waterfallShape:"Veil",fallStrength:58},exit:{hold:5,mode:"Soft morph",out:1.1,in:.9,feather:82,warp:26}},{name:"The Ferryman\u2019s Toll",description:"Amber arch \xB7 Skipping stones",note:"The ferryman takes three stones for passage. Each one leaves a bright ring on the pool.",scene:"October Narrows",options:{...Ze,...Br,guildOre:1.38,guildWater:.54,sky:"Sunset",elevation:16,leafFall:38,leafGold:.92,wind:.72,waterfallShape:"Horsetail",fallStrength:78,path:"Crane",crane:16,drift:.34},exit:{hold:6,mode:"Iris",out:.4,in:.6}},{name:"Seven Bats at Dusk",description:"Moonrise \xB7 Stone sentries",note:"Seven bats leave the towers at dusk. The smallest knows a way into the mountain.",scene:"The Belfry",options:{...Ze,guildMist:.82,guildBands:13,guildOre:.53,bats:7,batSize:1.76,batSpeed:.96,moon:9,moonLight:9.5,fillPower:13,timeScale:.91,path:"Drift",drift:.23,panArc:5,tiltArc:1,waterfallShape:"Curtain",fallBands:4,fallGap:-14},exit:{hold:5,mode:"Fade",out:.4,in:.6}},{name:"The Smith\u2019s Hollow",description:"Cave camp \xB7 Copper sparks",note:"A single bat circles the smith\u2019s fire. Across the water, blue light leaks through the rock.",scene:"Moth Light",options:{...Ze,guildOre:1.74,guildMist:.42,guildLight:.8,bats:1,batSize:1.32,firePower:3,flame:1.62,embers:94,rimPower:32,waterfallShape:"Horsetail",fallBend:-.56,path:"Dolly",push:.08,drift:.41},exit:{hold:5,mode:"Soft morph",out:1,in:1,feather:76,warp:22,swirl:-12}},{name:"Mooncap Grotto",description:"Violet mushrooms \xB7 Winding spring",note:"Glowing spores rise from the mooncaps and drift toward a crooked silver stream.",scene:"Firefly Garden",options:{look:"N64",theme:"Orchid",palms:0,bats:0,spores:83,fungusSize:1.47,alienHue:181,bioGlow:1.36,tendrils:11,wind:-.48,waterfallShape:"Serpentine",fallStrength:84,path:"Drift",drift:.25,panArc:7,tiltArc:1.3,intro:0,aperture:0,rateA:.14,depthA:9,routes:{bioGlow:1,fallWave:1}},exit:{hold:5,mode:"Cascade morph",out:1.2,in:.8,feather:68,warp:39,swirl:23}},{name:"The Frost Seal",description:"Frozen altar \xB7 Red ward",note:"A red mark beats beneath the snow. Its light points to the foundry below.",scene:"Altar of Ice",options:{...Ze,theme:"Polar",guildMist:1.1,guildMoss:0,guildLight:.82,sigil:1.4,rain:42,slant:-2.3,freeze:49,icicles:1.82,waterfallShape:"Curtain",fallBands:5,path:"Crane",crane:13,drift:.36,rateA:.5,depthA:14,routes:{sigil:1}},exit:{hold:6,mode:"Iris",out:.6,in:.4}},{name:"The Bell Foundry",description:"Molten rock \xB7 Narrow throat",note:"A thread of molten rock widens into a pool of fire. The smith casts a new bell.",scene:"Obsidian Forge",options:{...Ze,theme:"Volcanic glass",guildOre:1.2,guildMoss:0,guildBands:12,guildWater:.08,guildLight:.28,magmaHeat:.75,shadowFloor:.18,waterfallShape:"Hourglass",fallWaist:1.6,fallFocus:52,flow:9.8,bloom:32,spray:12,crust:.86,exposure:-.6,mist:19,path:"Drift",drift:.24,panArc:5.8,tiltArc:1.6,fov:54},exit:{hold:5,mode:"Ring mod",out:.45,in:.55}},{name:"The Crimson Oath",description:"Blood magic \xB7 Twisted falls",note:"The mark from the ice burns on the abbey steps. Two red streams twist around each other.",scene:"Black Mass",options:{look:"Pulse",theme:"Volcanic glass",waterfallShape:"Corkscrew",fallGap:3,pulseSpin:1,pulseRate:.25,pulseScale:4.8,pulseSpread:.16,pulseHue:328,pulseLight:.52,pulseAmount:.6,pulseWarp:.68,flow:11.8,lip:1.09,bats:12,sigil:1.4,bloom:24,aperture:0,path:"Dolly",push:.08,drift:.36,rateA:.5,depthA:14,routes:{sigil:1}},exit:{hold:5,mode:"Cascade morph",out:.8,in:1.2,feather:64,warp:48,swirl:-36}},{name:"Storm at the Abbey",description:"Broken columns \xB7 Forked lightning",note:"A bolt strikes between the pillars. Rain scours the last of the red from the falls.",scene:"Storm Organ",options:{...Ze,theme:"Graphite",guildMist:1.22,guildWater:.58,guildBands:12,boltRate:4,boltX:.5,lightning:75,path:"Drift",drift:.27,panArc:4.8,waterfallShape:"Veil",fallStrength:78,lip:1.03,spray:92},exit:{hold:6,mode:"Soft morph",out:1.2,in:.8,feather:88,warp:13}},{name:"The First Peal",description:"Gilded ruins \xB7 Bell of water",note:"At sunrise the falls take the shape of a bell. Three familiar stones skip across the golden pool.",scene:"Tithe of Gold",options:{...Ze,...Br,guildOre:1.72,guildMoss:1.16,guildLight:.61,guildMist:.32,backdrop:"Spruit sunrise",skyPower:.48,sun:-25,elevation:22,shafts:44,exposure:-.57,sunlight:.92,waterfallShape:"Bell",fallGather:76,fallFlare:.91,flow:11.6,leafFall:34,leafGold:1,skipGlow:2.65,skipGap:.48,path:"Crane",crane:15,drift:.28,fov:56,zoomRise:16},exit:{hold:8,mode:"Soft morph",out:1,in:1,feather:92,warp:8}}];var Ur={waterfallShape:"Natural",fallStrength:100,fallFlare:1,fallWaist:1,fallFocus:45,fallBands:0,fallGap:0,fallTwist:0,fallPleat:0,fallBend:0,fallArch:0,fallWave:0,fallGather:0},Or={fallStrength:["Shape mix",0,100,1,"%"],fallFlare:["Landing width",.12,2,.01,"\xD7"],fallWaist:["Waist width",.1,2,.01,"\xD7"],fallFocus:["Waist position",12,88,1,"%"],fallBands:["Ribbon count",0,10,1,""],fallGap:["Gap adjustment",-80,80,1,"%"],fallTwist:["Extra twist",-720,720,1,"\xB0"],fallPleat:["Pleat depth",0,.72,.01,"m"],fallBend:["Side bend",-3,3,.01,"m"],fallArch:["Forward bow",-1,3,.01,"m"],fallWave:["S-curve",-2,2,.01,"m"],fallGather:["Gather side jets",0,100,1,"%"]};var Fc=["key","fill","rim"],Nc=["Power","X","Y","Z","Hue","Color","Radius","Azimuth","Tilt","Cone","Softness"],Bc={Power:["Power",0,120,.1,""],X:["Position X",-18,18,.1,"m"],Y:["Height",-2,22,.1,"m"],Z:["Position Z",-20,20,.1,"m"],Hue:["Hue",0,360,1,"\xB0"],Color:["Saturation",0,1,.01,""],Radius:["Source radius",.05,5,.05,"m"],Azimuth:["Aim azimuth",-180,180,1,"\xB0"],Tilt:["Aim elevation",-90,90,1,"\xB0"],Cone:["Beam half-angle",5,180,1,"\xB0"],Softness:["Edge softness",.01,1,.01,""]};var Uc={key:{Power:0,X:-4,Y:6,Z:3,Hue:34,Color:.34,Radius:.8,Azimuth:38,Tilt:-28,Cone:65,Softness:.56},fill:{Power:0,X:4,Y:2,Z:5,Hue:187,Color:.65,Radius:1.5,Azimuth:-32,Tilt:0,Cone:180,Softness:.66},rim:{Power:0,X:1,Y:7,Z:-5,Hue:218,Color:.68,Radius:.55,Azimuth:180,Tilt:-35,Cone:80,Softness:.49}},zr=Fc.flatMap(o=>Nc.map(e=>({key:`${o}${e}`,id:o,part:e}))),Hr=Object.fromEntries(zr.map(({key:o,id:e,part:t})=>[o,Uc[e][t]])),Gr=Object.fromEntries(zr.map(({key:o,part:e})=>[o,Bc[e]]));var dt={look:"Ultra photorealistic",stock:"Neutral",filter:"None",grain:0,highlights:3.4,contrast:1.03,vibrance:91,exposure:-.45,bloom:9,shafts:12,pulse:0,beads:.5,variance:95,dropMin:1.5,dropMax:14,dropBias:2.5,stretch:1.55,hemp:0,autumn:0,leafFall:0,foreground:0,detailDrift:0,intro:.12,rollArc:0,settle:6,sensor:24,blades:9,roundIris:.9,fStop:5.6,focus:14.2,aperture:17,drift:.1},Vr=[{name:"Fernwater Falls",category:"Natural wonders",description:"Cedar forest \xB7 Morning spray",note:"The morning sun catches the spray above the pool and the wet ferns along the bank.",options:{...dt,theme:"Lagoon",accentHue:151,region:"Cedar ravine",skyPower:.44,sun:-29,elevation:31,sunlight:1.05,vibrance:93,shadowFloor:.1,ambient:1.15,shafts:29,rockHeight:.94,rockWidth:.89,rockTilt:.18,strata:1.46,textureScale:1.1,wetness:98,shrubs:100,grass:45,leafSize:.8,leafGold:.55,leafDepth:.41,leafFall:7,hemp:22,foreground:.8,fernFlex:.81,breeze:.62,wind:.4,opening:1.65,bankStart:3.1,depth:3.5,flow:12.3,lip:1.12,reach:1.13,breakup:1.42,turbulence:1.13,foam:92,spray:117,mist:41,mistDrift:.7,shoreFoam:.85,swell:.57,normal:88,ripple:68,reflection:111,clearWater:1.35,caustics:1.26,path:"Drift",panArc:3.4,tiltArc:.6,fov:50,aperture:22,fStop:3.5,focus:14.6,rateA:.06,depthA:3,routes:{mist:1,wind:1}}},{name:"The Melt Line",category:"Natural wonders",description:"Glacial pool \xB7 Spring thaw",note:"Snow drifts past the dark basalt. Look through the meltwater for stones on the bottom.",options:{...dt,theme:"Polar",region:"Basalt needles",bed:"Mossy basalt",backdrop:"Snowy park",skyYaw:-36,skyPower:.83,skyRise:.03,sun:-67,elevation:21,sunlight:.6,exposure:-.4,vibrance:74,rockHeight:.84,rockWidth:.92,rockTilt:.12,strata:1.98,foliage:!1,weather:"Snow",rain:21,flakes:.6,temperature:1,airTemp:-1.5,freeze:19,frost:72,icicles:1.7,iceRidge:.94,iceVeins:.52,iceDrip:1.14,translucency:66,opening:1.35,bankStart:2.9,depth:4.1,flow:12.9,lip:.98,reach:.89,breakup:.79,foam:61,spray:47,mist:28,ripple:43,normal:69,swell:.4,clearWater:1.6,caustics:1.36,wind:-.8,path:"Crane",crane:11,fov:46,fStop:8,aperture:9}},{name:"Palm Spring",category:"Natural wonders",description:"Sandstone oasis \xB7 Low sun",note:"Palm fronds sway in the evening breeze as the sun glints on the pool below.",options:{...dt,theme:"Amber",region:"Open highlands",bed:"Sandstone",sky:"Sunset",backdrop:"Sunset clouds",skyYaw:-29,skyRise:.02,skyPower:.57,sun:35,elevation:15,sunlight:.75,vibrance:85,shadowFloor:.14,ambient:1.3,shafts:21,rockHeight:.71,rockTilt:.1,rockWidth:.98,strata:2.18,textureScale:.8,palms:6,palmFronds:17,palmReach:1.06,palmDroop:1.1,palmDry:.26,palmLight:1.34,palmTempo:.64,palmGirth:.9,palmHeight:1.03,palmLean:.12,grass:39,shrubs:62,autumn:25,wind:-.6,opening:1.4,bankStart:1.8,depth:1.7,flow:8.7,lip:.92,reach:1.08,breakup:.77,foam:38,spray:25,mist:12,ripple:33,normal:52,swell:.23,reflection:147,glass:1.31,caustics:1.48,path:"Drift",panArc:4.6,tiltArc:.8,fov:62,aperture:10}},{name:"Bamboo Downpour",category:"Natural wonders",description:"Summer rain \xB7 Floodwater",note:"A crosswind drives the rain through the bamboo as the pool fills with white water.",options:{...dt,theme:"Graphite",region:"Bamboo grove",skyPower:.43,sun:76,elevation:51,sunlight:.55,shadowFloor:.12,ambient:1.15,shafts:0,vibrance:81,rockHeight:1,rockTilt:.12,rockWidth:.87,wetness:100,grass:33,shrubs:89,foreground:.42,weather:"Rain",rain:55,dropMin:1.9,dropMax:17,slant:3.2,wind:.8,flakes:.82,gust:.73,gustPeriod:6.7,opening:1.55,flow:16.9,lip:1.19,reach:1.22,turbulence:1.3,breakup:1.36,foam:113,foamLife:1.46,spray:127,mist:62,current:.91,normal:94,path:"Dolly",push:.06,fov:44,fStop:4,aperture:26,focus:12.7,rateA:.08,depthA:8,routes:{rain:1,wind:1}}},{name:"Upland Switchback",category:"Natural wonders",description:"Alpine river \xB7 Late summer",note:"Follow the bend in the river to the lip, where the current draws the foam into pale streaks.",options:{...dt,theme:"Aero glass",region:"Cedar ravine",backdrop:"Alpine valley",skyYaw:58,skyPower:.76,sun:34,elevation:33,sunlight:1.1,ambient:1.08,shafts:0,rockHeight:.85,rockWidth:.82,rockTilt:.08,strata:1.7,shrubs:76,grass:70,hemp:19,autumn:17,wind:-.8,opening:1.95,bankStart:.4,riverEnabled:!0,riverLength:18.2,riverGrade:.064,riverRiffles:.76,riverShear:.61,riverSilt:.18,riverWidth:5.8,riverDepth:.72,riverSpeed:.72,meander:2.15,rapids:.46,flow:9.2,lip:1.34,reach:1.1,breakup:1.16,current:.69,foam:98,spray:96,mist:24,ripple:71,swell:.57,path:"Upstream",fov:52,focus:17.8,fStop:9,aperture:6}},{name:"Under the Overhang",category:"Natural wonders",description:"Basalt alcove \xB7 Reflected light",note:"Watch the sheltered water catch the light from the opening above the falls.",options:{...dt,theme:"Graphite",region:"Cavern",shelter:"Rock shelter",caveHeight:1.32,backdrop:"Alpine valley",skyPower:.65,skyRise:.07,sun:12,elevation:24,sunlight:1.2,shafts:31,ambient:1.26,keyPower:28,keyX:3.6,keyY:5.2,keyZ:1.4,keyAzimuth:-54,keyTilt:-34,keyColor:.24,keyRadius:2.4,fillPower:12,fillX:-1.5,fillY:1.1,fillZ:5.2,fillColor:.58,fillRadius:2.2,rockHeight:.75,rockWidth:.81,rockTilt:.27,strata:2.1,textureScale:1.25,wetness:98,foliage:!1,opening:1.8,bankStart:.6,depth:2.2,flow:12.3,lip:1.15,reach:1.08,breakup:1.23,foam:74,spray:79,mist:43,wind:-.3,ripple:37,normal:59,swell:.28,reflection:127,caustics:1.73,breath:.23,breathPeriod:12,fov:57,focus:11.9,fStop:4}},{name:"October Narrows",category:"Natural wonders",description:"Autumn gorge \xB7 Falling leaves",note:"Watch the copper leaves turn against the dark stone beneath the arch.",options:{...dt,theme:"Amber",region:"Sea arch",skyPower:.48,sun:-43,elevation:27,sunlight:1.15,vibrance:95,shadowFloor:.18,ambient:1.31,shafts:35,rockHeight:1.06,rockTilt:.14,rockWidth:1.04,strata:1.62,shrubs:97,autumn:86,grass:56,leafFall:21,leafGold:.71,leafSize:.77,leafDepth:.67,leafSpeed:.54,wind:-.7,opening:1.45,depth:3.1,flow:9.6,lip:1.07,reach:1.12,breakup:1.03,foam:75,spray:84,mist:33,ripple:49,normal:71,reflection:117,path:"Drift",panArc:5.2,tiltArc:1.1,fov:53,focus:13.4,fStop:3.2,aperture:33}},{name:"Blue Hour at the Spill",category:"Natural wonders",description:"Moonlit rock \xB7 Fine droplets",note:"Tiny droplets break away from the main curtain and catch the moonlight.",options:{...dt,theme:"Polar",region:"Cedar ravine",bed:"Mossy basalt",sky:"Moonlight",backdrop:"Rogland night",skyPower:1.2,sun:-47,elevation:34,sunlight:1.75,shadowFloor:.14,ambient:1.63,shafts:0,exposure:.4,vibrance:61,foliage:!1,rockHeight:1.22,rockWidth:.86,rockTilt:.21,strata:1.74,wetness:95,flow:9.5,lip:.95,reach:1.19,breakup:1.28,foam:69,spray:86,mist:22,wind:-.5,normal:79,ripple:58,swell:.47,reflection:125,intro:0,fov:26,sensor:32,focus:13.7,fStop:2.8,aperture:30}}];var ft={sky:"Moonlight",backdrop:"Rogland night",theme:"Graphite",bed:"Obsidian",foliage:!1,wind:.38,stars:.43,sunlight:.49,bloom:32,ambient:.62,aperture:9},Wr={liquid:"Blood",density:1060,viscosity:4.5,tension:56,ior:1.35,absorption:3.9},Oc=[{name:"Black Mass",description:"Blood falls \xB7 Obsidian altar",note:"A red pentagram burns on the altar as bats cross the cascade. Watch the light fade down the steps.",options:{...ft,...Wr,altar:!0,bats:21,batSpeed:.82,sigil:1.6,fire:!0,shelter:"Open bank",flame:1.23,region:"Ancient ruins",courseHeight:1.27,ruinWear:.79,monumentGold:.15,skyContrast:1.12,skySaturation:.67,skyBlur:1.1,flow:16,foam:15,spray:19,lip:1.32,rockHeight:.86,fillPower:12,fillHue:224,fillColor:.82,keyPower:31,keyHue:3,keyColor:.99,rimPower:52,rimHue:4,rimColor:.98,bloom:44,planet:6,planetType:"Ember",latitude:16,longitude:-26,fov:55,intro:.24,zoomRise:14,rings:0,exposure:-.32}},{name:"The Belfry",description:"Twilight \xB7 Bat flight",note:"A compact colony banks in front of a pale moon. Follow the scalloped edge of each wing.",options:{...ft,region:"Pyramids",tiers:42,courseHeight:1.15,ruinWear:.69,monumentGold:.09,backdrop:"Sunset clouds",skyPower:.43,skyContrast:1.13,skySaturation:.69,skyBlur:1.45,bats:32,batSize:1.48,batSpeed:.72,moon:8,moonX:10,moonY:16,intro:.2,zoomRise:9,fov:53,moonLight:8,moonPhase:-36,timeScale:.67,fillPower:8,fillHue:27,filmMix:.44,stock:"CineStill 800T"}},{name:"Moth Light",description:"Cave vault \xB7 Fire study",note:"Look up at the vault as a warm flame flickers through the cold blue light.",options:{...ft,region:"Cavern",shelter:"Rock shelter",caveHeight:1.25,fire:!0,firePower:3.6,flame:1.79,flameRadius:.59,fireDensity:1.45,embers:81,smokeLift:.84,bats:8,keyPower:7,keyHue:204,keyColor:.91,rimPower:22,rimHue:188,focus:9,aperture:23,fStop:2.1}},{name:"Blood Moon",description:"Lunar eclipse \xB7 Scarlet tide",note:"Crimson highlights ripple beneath a darkening moon as the rim light turns around the basin.",options:{...ft,...Wr,region:"Lunar surface",sky:"Nebula",backdrop:"Deep space",moonType:"Ember",moon:10,moonX:-15,moonY:15,intro:.22,zoomRise:9,fov:57,moonPhase:-72,moonLight:12,gravity:1.62,flow:13.4,lip:1.45,keyPower:27,keyHue:7,keyColor:1,rimPower:36,rimHue:348,rateA:.061,depthA:9,routes:{moonPhase:1,rimAzimuth:1}}},{name:"Three Lanterns",description:"Moving lights \xB7 Glacial ice",note:"Three differently colored sources rake across the rocks. Open World to move one of the lights.",options:{...ft,region:"Sea arch",bed:"Glacial ice",wetness:97,flow:14,backdrop:"Deep space",keyPower:34,keyHue:27,keyX:-2.5,keyZ:.4,keyAzimuth:25,keyColor:.9,keyCone:31,fillPower:9,fillColor:.77,fillHue:186,rimPower:35,rimHue:287,rimColor:.91,rateA:.042,rateB:.081,depthA:7,depthB:6,routes:{keyAzimuth:1,rimX:2,fillY:3},exposure:-.54}},{name:"Firefly Garden",description:"Bats \xB7 Blue mushrooms",note:"Tiny blue spores float above the caps. Bats pass between the tall fronds.",options:{...ft,region:"Bamboo grove",foliage:!0,bed:"Mossy basalt",fungi:74,fungusSize:1.64,tendrils:18,bioGlow:1.43,alienHue:163,spores:91,bats:8,palms:5,rimPower:21,fillPower:6,aperture:33,focus:9,focusPull:2.2,fov:51}},{name:"Altar of Ice",description:"Black stone \xB7 Freezing spray",note:"The red sigil stands out against frost and the narrow columns of ice.",options:{...ft,region:"Basalt needles",altar:!0,freeze:43,icicles:1.44,frost:70,weather:"Snow",rain:34,fluff:88,backdrop:"Aurora",sigil:.93,fillPower:12,fillHue:200,reflection:131,shoreFoam:1.15,flow:8.6}},{name:"After Midnight",description:"Industrial rain \xB7 Soft focus",note:"Look past the falling rain toward the last lit windows of the generating hall.",options:{...ft,region:"Power station",stackHeight:.78,windows:.49,backdrop:"Rogland night",skyPower:.54,skyYaw:-44,exposure:-.42,weather:"Rain",rain:38,fov:61,intro:.17,keyPower:22,keyHue:22,fillPower:5,rimPower:14,rimHue:205,rimColor:.8,wetness:100,grain:7,iso:200,bokeh:1.3,aperture:31,fStop:2,focus:17,focusPull:7,pullRate:.055}}],Xr=Oc.map(o=>({...o,category:"Nightfall"}));var ds={region:"Frozen moon",foliage:!1,bed:"Glacial ice",sky:"Moonlight",backdrop:"Deep space",stars:.41,rings:0,planetPhase:-29,haze:.09,moon:0,shafts:0,mist:4,fov:64,intro:.2,zoomRise:12,ringTilt:-13,lip:1.14,planetLight:4.3,tiltArc:1.2,panArc:3,path:"Drift",drift:.084,flow:13},zc=[{name:"The Great Red Spot",description:"Jupiter \xB7 Methane cataract",note:"Look for the rust-red storm above the blue ice. A warm rim picks out individual droplets.",options:{...ds,planetType:"Jupiter",planet:13,latitude:14.7,longitude:17,earthLongitude:-91,earthTilt:-9,gravity:1.31,rotation:.74,liquid:"Methane",density:422,viscosity:.2,tension:17,ior:1.29,absorption:.32,temperature:-170,boilingPoint:-161.5,theme:"Polar",rimPower:24,rimHue:29,rimColor:.93,fillPower:6,keyX:-1.6,keyZ:.8,keyHue:192,keyColor:.82,keyPower:7,keyAzimuth:24,vibrance:142,rockHeight:.71,ambient:.65,sunlight:.34,skyPower:.52,exposure:-.46,dropBias:4.2}},{name:"Valles Marineris",description:"Mars \xB7 Red sandstone",note:"Follow the immense canyon across Mars as a glint of copper travels down the rock.",options:{...ds,region:"Lunar surface",planetType:"Mars",planet:12.3,longitude:16,latitude:15.4,earthLongitude:-51,earthTilt:-8,planetPhase:41,rotation:1.31,theme:"Amber",sky:"Sunlight",sunlight:.54,bed:"Sandstone",wind:0,skyPower:.32,rockHeight:.76,keyPower:35,keyHue:19,keyColor:.87,rimPower:23,gravity:3.71,reflection:115,flow:8.3,lip:.76,vibrance:135}},{name:"Four Stacks",description:"Power station \xB7 Dusk",note:"Four fluted chimneys stand against a late sky. The glowing turbine hall reflects in the spillway.",options:{region:"Power station",backdrop:"Sunset clouds",skyYaw:61,skyRise:.12,sky:"Sunset",skyPower:.65,theme:"Amber",bed:"Obsidian",intro:.18,fov:61,foliage:!1,stackHeight:1.03,exposure:-.47,sun:-42,elevation:18,windows:.41,flow:17,wetness:99,rimPower:19,rimHue:24,fillPower:8,contrast:1.09,reflection:133,rockHeight:.7,grain:6,aperture:3,mist:13}},{name:"Shift Change",description:"Power station \xB7 Ink wash",note:"The same skyline turns into bands of cyan and ochre in a downpour. Watch the crosshatching on the wet concrete.",options:{region:"Power station",look:"Comic ink",bed:"Chrome",sky:"Moonlight",backdrop:"Open fields",skyPower:.32,theme:"Graphite",foliage:!1,windows:.79,weather:"Sideways rain",rain:64,wind:1.25,slant:4.3,inkLevels:5,ink:.89,hatching:.74,fillPower:22,fillHue:180,keyHue:23,keyPower:38,keyColor:.9,vibrance:142,flow:18,rockHeight:.72,intro:.22,fov:61}},{name:"Dune Builder",description:"Voxel \xB7 Sand blocks",note:"Sand cliffs rise in square steps. Lower the block width to cut finer terraces into the banks.",options:{region:"Pyramids",look:"Voxel",bed:"Sand",exposure:-.66,blockSize:.79,backdrop:"Alpine valley",skyRise:-.04,skyYaw:71,skyContrast:1.16,skySaturation:1.28,skyBlur:1.65,foliage:!1,monumentHeight:1.14,monumentSpacing:1.08,tiers:17,courseHeight:1.76,ruinWear:.09,monumentGold:.37,palms:5,flow:15,aperture:0,theme:"Amber",shadowFloor:.21,vibrance:135,sky:"Sunlight",fov:62}},{name:"Trouble in Paradise",description:"Comic ink \xB7 Jungle",note:"Scarlet macaws cut through the shadows. Try dialing the ink down to see what the contour pass adds.",options:{region:"Sea arch",look:"Comic ink",backdrop:"Spruit sunrise",sky:"Sunlight",palms:7,birds:7,macawSize:1.56,timeScale:.67,flight:1.43,theme:"Lagoon",vibrance:139,keyPower:23,fillPower:12,rimPower:26,hatching:.73,inkLevels:5,plumage:1.56,flow:14,lip:1.13}},{name:"C Drive",description:"DOS \xB7 Sixteen colors",note:"The EGA palette reduces every highlight and shadow to one of sixteen colors.",options:{region:"Ancient ruins",look:"Retro",foliage:!1,courseHeight:1.54,ruinWear:.14,monumentGold:.68,sky:"Moonlight",backdrop:"Aurora",skyContrast:1.16,skySaturation:1.32,filter:"DOS",pixel:2,filterMix:1,theme:"Graphite",vibrance:178,planetType:"Ember",planet:8,latitude:16,longitude:23,fov:55,zoomRise:10,intro:.22,keyPower:33,keyHue:198,keyColor:.9,fillPower:13,fillHue:28,fillColor:1,rimPower:49,rimHue:41,rimColor:.96,hemp:0,glitch:.12,blockLoss:.18,tear:.23,split:3}},{name:"Mode 13h",description:"VGA \xB7 Low orbit",note:"A small blue Earth crosses an indexed-color sky. Look for the gray ramp along the falling water.",options:{...ds,region:"Lunar surface",planetType:"Earth",sky:"Moonlight",skyPower:.32,planet:10,latitude:14.7,longitude:17,keyPower:13,keyHue:186,keyColor:.5,keyX:-1.7,keyZ:.7,keyAzimuth:25,exposure:-.33,earthClouds:.44,theme:"Graphite",filter:"VGA",pixel:2,filterMix:1,gravity:1.62,flow:6.6}}],qr=zc.map(o=>({...o,category:"Encore"}));var Hc=[["Glass Harmonica","Aperture \xB7 Seven mirrors","Thin waterfalls meet at the center of an iris. Watch the green star open as focus shifts.",{demo:"Kaleidoscope",demoMix:1,demoRate:.14,demoFolds:7,demoScale:1.37,backdrop:"Sunset clouds",theme:"Aero glass",sky:"Sunset",region:"Sea arch",lip:1.12,vibrance:151,reflection:122,bloom:31,focus:12,focusPull:3,aperture:18,rateA:.063,depthA:4,routes:{demoScale:1}}],["Exit Through Europa","Ice tunnel \xB7 Polar night","Frozen spires spiral into a point, then accelerate as the two oscillators meet.",{demo:"Tunnel",demoMix:1,demoRate:.45,demoScale:1.81,demoFolds:4,theme:"Polar",region:"Frozen moon",sky:"Moonlight",backdrop:"Aurora",freeze:47,icicles:1.76,frost:74,bed:"Glacial ice",foliage:!1,wind:.25,vibrance:147,bloom:44,rateA:.15,depthA:5,rateB:.07,depthB:2,routes:{demoScale:3,flow:1}}],["Copper Mine","Firelit stone \xB7 Amber sparks","Embers flare under the low ceiling. Watch the copper reflection break on a passing ripple.",{demo:"Off",demoMix:0,rimPower:13,rimHue:24,rimColor:.82,rimRadius:2,rimY:4.5,rimX:-4,rimZ:-2.6,fillPower:4.5,fillHue:214,fillColor:.64,fire:!0,firePower:2.92,flame:1.57,fireCurl:1.3,coalGlow:1.75,sky:"Moonlight",bed:"Obsidian",theme:"Amber",region:"Cavern",foliage:!1,caveHeight:1.22,flow:7.8,vibrance:124,reflection:124,glitch:0}],["Motor Oil Mirage","Thin film \xB7 Liquid glass","The sky slides across dark oil in bands of violet and gold. Try changing the film thickness.",{liquid:"Oil",viscosity:110,density:910,ior:1.47,tension:32,absorption:1.2,filmNm:540,oilShine:1.5,slickBands:1.07,slickBreak:.4,slickEdge:1.15,slickCurl:.83,slickMirror:.86,necking:2.1,demo:"Liquid glass",demoMix:.045,demoRate:.33,demoScale:1.58,theme:"Orchid",backdrop:"Spruit sunrise",region:"Open highlands",foliage:!1,sky:"Sunlight",chop:.26,foam:11,spray:9,reflection:110,vibrance:106,rateA:.062,depthA:9,routes:{filmNm:1}}],["Mycelium Engine","Bioluminescence \xB7 Twelvefold","A ring of mushroom gills turns into a breathing lattice. The spore trails mark each reflection.",{demo:"Kaleidoscope",demoMix:1,demoRate:-.21,demoScale:1.16,demoFolds:12,region:"Outer space",sky:"Nebula",theme:"Orchid",bed:"Obsidian",foliage:!1,backdrop:"Deep space",fungi:66,tendrils:22,fungusSize:2.3,spores:79,alienHue:163,bioGlow:1.77,bloom:52,exposure:-.33,rateA:.076,depthA:14,routes:{alienHue:1}}],["Time Is a River","Upstream \xB7 Phase inversion","Follow the river upstream while slow glass waves travel in the opposite direction.",{demo:"Liquid glass",demoMix:.57,demoScale:.88,demoRate:-.47,theme:"Lagoon",path:"Upstream",riverEnabled:!0,riverWidth:5.4,riverDepth:.61,riverSpeed:1.18,riverLength:18,meander:1.97,rapids:.51,region:"Open highlands",palms:12,backdrop:"Sunset clouds",vibrance:148,rateA:.18,depthA:14,routes:{timeScale:1,meander:1}}],["Solar Disc","Sandstone \xB7 Mirror tunnel","Rows of stone converge on a vanishing point. A red sun passes through the pyramid tips.",{demo:"Tunnel",demoMix:.96,demoScale:1.23,demoFolds:6,demoRate:-.26,theme:"Amber",region:"Pyramids",look:"Retro",bed:"Sandstone",backdrop:"Spruit sunrise",sky:"Sunset",sun:-18,elevation:20,skyYaw:52,skyRise:.11,skyPower:.69,skyContrast:.87,skySaturation:1.31,skyBlur:2.35,foliage:!1,monumentHeight:1.24,monumentSpacing:.96,courseHeight:1.23,ruinWear:.18,monumentGold:.86,tiers:76,vibrance:139,bloom:51,contrast:1.16,flow:16,exposure:-.5,rateA:.04,depthA:6,routes:{demoMix:1}}],["Last Raster","Raster bars \xB7 Cobalt reef","Watch the copper lines cross the pool while the fungus shifts toward pink.",{demo:"Copper bars",demoMix:.89,demoScale:1.52,demoRate:-.49,filter:"CRT",sky:"Moonlight",backdrop:"Aurora",skyContrast:1.25,skySaturation:.81,theme:"Graphite",region:"Ancient ruins",courseHeight:1.36,ruinWear:.72,monumentGold:.06,alienHue:212,bioGlow:1.83,tendrils:23,fungi:42,fungusSize:1.85,vibrance:175,rateA:.04,depthA:15,routes:{alienHue:1}}]],Yr=Hc.map(([o,e,t,i])=>({name:o,description:e,note:t,options:i,category:"Demoscene"}));var pt={look:"Ultra photorealistic",glassOpacity:73,glassBlur:27,glassBorder:23,glassShine:12,roundness:13,highlights:3.35,contrast:1.05,intro:.22,settle:6.5,rollArc:.08,sensor:24,blades:9,roundIris:.88,pulse:0,beads:.65,variance:94,hemp:0,leafFall:0,autumn:0},Zr=[{name:"The Emerald Window",category:"Headliners",description:"Fern canopy \xB7 Backlit mist",note:"The camera edges past a fern. Sunlight picks out a veil of spray under the stone bridge.",options:{...pt,theme:"Lagoon",glassTint:171,accentHue:145,region:"Sea arch",backdrop:"Alpine valley",skyYaw:-41,skyPower:.8,bed:"Mossy basalt",rockHeight:1.08,rockWidth:.94,rockTilt:-.18,strata:1.37,textureScale:1.2,wetness:98,opening:1.85,bankStart:.8,depth:3.7,flow:12.7,lip:1.16,reach:1.14,breakup:1.37,foam:88,spray:112,mist:38,mistDrift:.81,stretch:1.45,swell:.41,ripple:61,normal:77,glass:.88,clearWater:1.4,caustics:1.68,sun:-22,elevation:26,sunlight:1.05,shafts:69,bloom:18,exposure:-.4,vibrance:108,stock:"Fujifilm Velvia 50",filmMix:.32,shrubs:100,grass:61,foreground:.8,fernFlex:1.16,breeze:.58,wind:.6,leafFall:14,leafGold:.91,leafSpeed:.46,leafDepth:.7,path:"Drift",drift:.1,panArc:4.2,tiltArc:.7,fov:47,aperture:43,focus:13.8,fStop:2.4,focusPull:1.3,pullRate:.06,bokeh:1.12}},{name:"Before the Plunge",category:"Headliners",description:"Headwaters \xB7 Highland gorge",note:"A winding channel gathers speed over the stone shelf and spills into the pool below.",options:{...pt,theme:"Polar",glassTint:206,accentHue:186,region:"Open highlands",backdrop:"Open fields",skyYaw:37,skyPower:.94,riverEnabled:!0,riverLength:19.5,riverGrade:.048,riverRiffles:.49,riverShear:.52,riverSilt:.09,riverWidth:5.7,riverDepth:.87,riverSpeed:.83,meander:2.35,rapids:.39,flow:8.5,lip:1.36,reach:1.18,breakup:1.08,current:.84,foam:119,spray:105,wind:-.7,mist:36,wetness:92,sun:53,elevation:49,sunlight:1.1,shafts:12,bloom:13,exposure:-.4,vibrance:104,rockHeight:.87,rockTilt:.27,rockWidth:.9,strata:2.13,grass:89,shrubs:76,autumn:32,foreground:0,path:"Upstream",drift:.1,fov:54,aperture:4,focus:16.2,fStop:8,rateA:.06,phaseA:32,depthA:3,shapeB:"Sine",rateB:.08,phaseB:354,depthB:9,routes:{riverSpeed:1,rapids:1,mist:2}}},{name:"Scarlet in Profile",category:"Headliners",description:"Macaw portrait \xB7 Slow motion",note:"Watch the blue flight feathers bend a fraction behind the red shoulder on each downstroke.",options:{...pt,theme:"Graphite",glassTint:184,glassSaturation:51,accentHue:24,region:"Bamboo grove",birdDetail:"Ultra hi-fi",birds:7,altitude:2.7,flight:.73,spacing:1.3,flockWidth:.78,macawSize:1.74,wingbeat:.94,plumage:1.08,birdGlow:1.42,flow:7.9,lip:1.14,breakup:.83,foam:66,spray:49,mist:27,wind:.3,rockHeight:1.13,rockWidth:.94,opening:1.95,grass:31,shrubs:68,foreground:.09,sun:61,elevation:42,sunlight:1.05,bloom:14,shafts:7,exposure:-.3,vibrance:101,intro:0,timeScale:.38,sensor:30,fov:35,focus:8.1,aperture:54,fStop:2.2,irisAngle:18,bokeh:.64,focusPull:.8,pullRate:.12}},{name:"Keeper of the Coals",category:"Headliners",description:"Fire study \xB7 Cobalt dusk",note:"Watch sparks climb out of the logs. Heat the stick, then dip it in the blue pool for steam.",options:{...pt,theme:"Amber",glassTint:16,accentHue:33,region:"Cavern",shelter:"Rock shelter",backdrop:"Rogland night",sky:"Moonlight",foliage:!1,foreground:0,fire:!0,flame:1.8,flameRadius:.56,flameSpeed:.86,warmth:2150,firePower:2.25,fireCurl:1.31,fireDensity:1.23,flicker:59,sparkSpeed:1.24,sparkDrag:1.46,embers:97,coalGlow:1.43,smoke:29,smokeLift:.88,steam:155,flow:7.6,lip:.84,wind:.3,mist:23,spray:51,foam:56,swell:.29,ripple:47,normal:56,reflection:128,wetness:95,strata:1.49,sunlight:1.25,shafts:0,bloom:29,halation:.16,exposure:-.45,vibrance:101,fov:36,focus:8.4,fStop:2,aperture:46,stretchLens:1.29,bokeh:1.11,breath:.29,breathPeriod:11,rateA:.07,depthA:8,rateB:.14,depthB:7,routes:{wind:1,fireCurl:2,sparkSpeed:2}}},{name:"The Sunken Sun",category:"Headliners",description:"Desert pyramids \xB7 Last light",note:"The low sky silhouettes the pyramids as palm fronds drift over their reflections.",options:{...pt,theme:"Amber",glassTint:26,accentHue:46,glassSaturation:43,region:"Pyramids",bed:"Sandstone",monumentHeight:1.08,monumentSpacing:1.07,tiers:64,courseHeight:.78,ruinWear:.34,monumentGold:.62,sky:"Sunset",backdrop:"Sunset clouds",skyPower:.81,skyRise:.1,skyYaw:58,skyContrast:1.12,skySaturation:1.18,skyBlur:.85,sun:-24,elevation:17,sunlight:.8,mist:18,haze:.7,shafts:47,bloom:19,exposure:-.4,vibrance:93,palms:6,palmHeight:1.18,palmLean:.28,sway:1.05,shrubs:16,grass:34,autumn:54,foreground:.1,rockHeight:.77,rockWidth:.81,rockTilt:.13,opening:2.55,bankStart:.3,depth:2.1,flow:6.8,lip:.91,foam:37,spray:29,breakup:.63,reflection:144,glass:1.43,normal:31,swell:.14,ripple:42,wind:-.4,path:"Drift",panArc:5.6,tiltArc:1.2,drift:.1,fov:62,aperture:14,fStop:5.6,focus:18}},{name:"The River Stops",category:"Headliners",description:"Aurora \xB7 Ice growth in time lapse",note:"Watch through the snow as the clear channels between the icicles gradually freeze shut.",options:{...pt,theme:"Polar",glassTint:225,accentHue:161,region:"Basalt needles",sky:"Moonlight",bed:"Glacial ice",backdrop:"Aurora",skyPower:1.35,skyDrift:.27,rockHeight:.76,rockWidth:.89,rockTilt:-.29,strata:1.72,foliage:!1,foreground:0,temperature:0,airTemp:-28,iceHours:3,iceGrowth:.72,freeze:23,frost:79,icicles:1.95,translucency:54,iceRidge:1.37,iceVeins:.88,iceDrip:1.22,flow:11.4,lip:1.19,reach:.93,foam:58,spray:66,weather:"Snow",rain:47,flakes:1.45,slant:-1.8,wind:-1.2,fallSpeed:.7,fluff:93,mist:32,sunlight:1.35,sun:35,elevation:29,bloom:18,shafts:0,exposure:-.05,vibrance:92,fov:60,aperture:25,fStop:2.8,focus:14.9,bokeh:1.18}},{name:"Porcelain Thread",category:"Headliners",description:"Macro \xB7 Elmer\u2019s Glue",note:"White strands stretch over black stone. A slow crosswind draws each pulse to one side.",options:{...pt,theme:"Graphite",glassTint:218,accentHue:198,region:"Cedar ravine",bed:"Obsidian",foliage:!1,foreground:0,liquid:"Elmer\u2019s Glue",viscosity:3800,tension:94,ior:1.45,density:1080,absorption:3.75,flow:7.9,lip:.84,reach:.8,fluidity:.64,breakup:.48,pulse:61,attack:1.25,hold:1.6,decay:2.15,beads:1.65,stretch:2.9,spray:23,foam:5,ripple:32,normal:29,wetness:89,mist:4,wind:0,sun:-73,elevation:31,sunlight:.8,shafts:0,bloom:8,exposure:-.6,vibrance:61,intro:0,fov:25,sensor:36,focus:14.3,focusPull:1.8,pullRate:.1,aperture:56,fStop:2.5,blades:6,roundIris:.56,tiltFocus:1.7,timeScale:.7,rateA:.1,phaseA:270,depthA:18,rateB:.2,phaseB:36,depthB:10,routes:{wind:1,lip:2}}},{name:"The Dreaming Reef",category:"Headliners",description:"Living light \xB7 Earth overhead",note:"Look for Earth above the falls. Clouds of luminous spores float out of the violet mushrooms.",options:{...pt,theme:"Orchid",glassTint:258,accentHue:182,glassShine:28,glassBorder:37,region:"Open highlands",sky:"Moonlight",backdrop:"Deep space",bed:"Obsidian",planetType:"Earth",planet:9.3,longitude:10,latitude:17,planetPhase:39,rings:0,rotation:.7,earthClouds:.38,earthLongitude:-64,earthTilt:27,stars:.39,haze:.53,fungi:48,fungusSize:1.24,tendrils:18,alienHue:215,bioGlow:.86,spores:48,palms:4,palmHeight:.98,palmLean:.21,shrubs:44,grass:38,foreground:.21,rockHeight:.7,rockWidth:.89,opening:2.05,bankStart:.6,flow:10.6,lip:1.18,reach:1.26,gravity:3.8,foam:77,spray:72,glass:1.42,reflection:135,ripple:55,normal:68,mist:17,wind:.5,sunlight:1.25,shadowFloor:.22,bloom:17,shafts:0,exposure:-.2,vibrance:111,fov:68,focus:11.8,fStop:2.4,aperture:28,bokeh:1.26,path:"Drift",drift:.1,panArc:4.8,tiltArc:.7,rateA:.05,depthA:15,phaseA:32,rateB:.1,depthB:12,phaseB:90,routes:{bioGlow:1,wind:2}}}];var Gc={"Natural wonders":{"Hidden Sanctuary":"Look between the ferns for the small cascade on the left."},Nature:{"Golden Hour":"The low sun turns the grass copper and leaves the pool green.","Red Maple Pass":"Red leaves blow across the white water under a stone arch.","Silver Meadow":"Tall hemp sways above the pale seed heads along the bank.","Macaw Crossing":"Eight macaws cross the white curtain against a wall of bamboo.","Wind Through Reeds":"A gust bends the grass in waves before it carries the leaves away."},Motion:{"Through the Ferns":"The camera slips past soft fronds with the falls in sharp focus.","Quiet Current":"Watch the waterline for the slow rise and fall of the camera.","Hemp Garden":"A close pass along the serrated edges of the leaves.","Rain in Stillness":"The camera creeps into the drizzle, then eases back out."},Weather:{"First Snow":"Water still runs between the frozen ribs of the falls.","Jade Monsoon":"Sheets of rain race through bamboo as the river spills over the ledge.","Ice Cathedral":"Snow races past a frozen cascade into the rippling pool below.",Hailstone:"Lightning catches the hail as it bounces off the pool.","Florida Electric":"Watch for the fine forks of lightning behind the slanting rain.",Thunderhead:"A flash behind the clouds picks out the whole arch at once."},Cinema:{"Ember Grotto":"Firelight skips across the water and up the blue cave walls.","Lantern Hollow":"Fine rain falls through the sparks rising from the left bank.","Emerald Falls":"The original cedar ravine in crisp, simple shapes.","Last Light":"A grainy widescreen shot drifts through bamboo at sundown.","Neon Negative":"The fire blooms red as a damaged tape slips out of sync."},Ruins:{"Sunken Keep":"Ink hatching traces the old arch above a sandstone pool.","The Sunken Forum":"Three macaws pass over the pale stone of the flooded forum.","Temple of Tides":"A blue planet hangs over the ruins. A small fire warms the bank.","Chain Reaction":"An arc of lightning jumps across the ruins in six links."},Liquids:{"White Ribbon":"Thick glue stretches into long white threads as it drops.","Amber Thread":"A narrow strand of honey pulls away from the sandstone lip.","Cherry Rush":"Red punch spills into the meadow as four birds fly past.","Alien Spring":"Fast ripples run through a slick of green oil beneath floating rocks."},Geothermal:{Caldera:"Red seams in the lava show through the mist over black glass.","Obsidian Forge":"A dark crust breaks into glowing plates as lava fills the cave.","Boiling Mud Flats":"The falls have stopped. Domes of hot clay swell and burst.","Hot Springs":"Tiny vents send up vapor where the drizzle meets the hot pool."},Space:{"Lunar Tide":"A crosswind pushes the slow cascade sideways in lunar gravity.","Event Horizon":"A vortex winds blue plasma around the lip of the falls.",Periapsis:"Watch the rings of a gas giant drift past a small ice moon.","Lunar Falls":"An ocean world hangs over a windless river on the Moon.","Nix \u2022 Methane Sea":"Liquid methane races down the ice under a ringed planet."},Topology:{"Infinite Fold":"The falls pulse in waves as the M\xF6bius seam turns the pool.","Saddle of Stars":"One axis of the pool climbs as the other curves down.","Mercury Loop":"A silver stream twists through the mirrored seam of a Klein bottle.","Negative Time":"Ripples run in reverse across a saddle of glowing plasma.","Strange Attractor":"A helix turns against a vortex, twisting the falls twice."},Math:{"Helical Spring":"The ledge twists farther than the pool, winding the cascade around it.","The Gorge Breathes":"The arch expands and contracts in a slow wave from floor to ceiling.","Lissajous Falls":"The cave traces a looping path as two rhythms cross.","Liquid Mandala":"Eight ridges travel around the rim of a silver pool.","\u03C0 = 4":"Changing \u03C0 shortens the spacing between the rings of water.","Paper Canyon":"Sharp creases slide through sandstone like folds in a paper map."}},ne={foliage:!1,leafFall:0,foreground:0},hi={liquid:"Liquid metal",viscosity:1.5,tension:485,ior:1.65,density:13540,absorption:4},ui={liquid:"Magma",viscosity:18e3,tension:350,ior:1.52,density:2650,absorption:4},fs={liquid:"Methane",viscosity:.2,tension:17,ior:1.29,density:423,absorption:.32,boilingPoint:-161.5},on={liquid:"Plasma",viscosity:15,tension:145,ior:1.56,density:1850,absorption:2.5},ln={look:"PlayStation",aa:!1,aperture:0,intro:0,roundness:3,glassBlur:6,glassOpacity:85,glassBorder:49,glassShine:18},cn={look:"Elden Ring",theme:"Amber",accentHue:43,glassTint:42,glassSaturation:18,glassBlur:24,glassOpacity:81,glassShine:7,glassBorder:33,roundness:6,intro:.24,settle:7,rollArc:.12},mt={look:"Ultra photorealistic",glassOpacity:73,glassBlur:29,glassShine:13,glassBorder:26,roundness:14,highlights:3.2,intro:.34,settle:6,rollArc:.22,contrast:1.08,shapeA:"Sine",shapeB:"Sine"},gt={look:"Ultra photorealistic",liquid:"Water",theme:"Graphite",glassTint:198,glassSaturation:29,glassOpacity:75,glassBlur:25,glassShine:8,glassBorder:18,roundness:11,intro:.13,settle:7,rollArc:.06,exposure:-.35,highlights:2.6,vibrance:96,contrast:1.03,bloom:11,shafts:18,pulse:0,beads:.6,stretch:1.4,variance:88,swell:.35,normal:74,ripple:61,harmonic:.39,hemp:0,leafFall:0,autumn:0},yt={theme:"Graphite",glassSaturation:56,glassShine:15,glassBlur:16,glassBorder:37,glassOpacity:81,roundness:5,lettering:"PlayStation",intro:0,aperture:0,pulse:0,lightning:0,leafFall:0,foreground:0,shapeA:"Sine",shapeB:"Triangle"},Vc=[{name:"Scarlet Flyway",category:"Nature",description:"Low flight \xB7 Velvia 50",note:"A flock of macaws sweeps low over a green pool framed by the arch.",options:{region:"Sea arch",opening:1.85,bankStart:1.2,depth:3.7,birds:17,altitude:2.6,spacing:.7,flockWidth:1.35,flight:.91,wingbeat:.86,macawSize:1.17,plumage:1.24,birdGlow:1.32,sun:28,elevation:31,shafts:57,wetness:94,autumn:0,leafFall:3,mist:28,flow:7.4,foam:62,ripple:51,reflection:127,glass:1.23,pulse:5,stock:"Fujifilm Velvia 50",iso:50,grain:7,filmMix:.55,fov:43,focus:11.8,aperture:25,foreground:.23,intro:.38}},{name:"River Glass",category:"Motion",description:"Clear shallows \xB7 Crane shot",note:"As the camera rises, ripples of sunlight come into view on the riverbed.",options:{region:"Open highlands",bed:"Sandstone",depth:1.4,opening:2.05,bankStart:.6,clearWater:3.5,caustics:2.45,glass:.48,normal:61,shoreFoam:.33,flow:5.9,lip:1.29,pulse:0,ripple:58,swell:.45,spray:43,mist:13,sun:41,elevation:61,shafts:12,bloom:17,exposure:-.35,breeze:.39,wind:.1,grass:82,leafFall:0,foreground:.17,path:"Crane",crane:32,drift:.2,intro:.22,aperture:6,fov:50}},{name:"Night Watch",category:"Cinema",description:"Fire on ice \xB7 CineStill 800T",note:"A fire burns in sharp focus. Beyond it, frozen falls dissolve into blue.",options:{...ne,region:"Cavern",bed:"Glacial ice",sky:"Moonlight",freeze:84,frost:62,icicles:1.7,translucency:57,flow:5.5,fire:!0,warmth:2050,firePower:2.7,flame:1.72,embers:82,smoke:17,flicker:48,sunlight:.75,mist:23,shafts:0,bloom:36,wind:-.2,stock:"CineStill 800T",iso:800,exposure:-3.45,grain:11,halation:.6,bars:!0,fov:38,aperture:72,focus:8.5,bokeh:1.42,intro:.24,path:"Drift",drift:.1,panArc:2.2,tiltArc:.4}},{name:"Silver Nitrate",category:"Cinema",description:"Monochrome \xB7 Ilford HP5 Plus",note:"Hard white rain cuts across a tilted frame of black rock.",options:{...ne,region:"Basalt needles",bed:"Obsidian",weather:"Sideways rain",slant:4.5,rain:67,fallSpeed:1.2,wind:2.1,flow:19.6,lip:1.16,breakup:1.41,foam:122,spray:114,wetness:100,sun:-53,elevation:24,sunlight:.8,mist:67,shafts:21,bloom:14,stock:"Ilford HP5 Plus",vibrance:0,iso:1600,exposure:-4.7,contrast:1.2,grain:12,grainSize:1.55,grainColor:0,bars:!0,roll:-6,fov:42,intro:0,path:"Dolly",push:.09,drift:.15}},{name:"The Ninth Bath",category:"Ruins",description:"Thermal ruins \xB7 Kodak Gold",note:"Nine hot springs steam in the last strip of sunlight across the baths.",options:{region:"Ancient ruins",bed:"Sandstone",courseHeight:.84,ruinWear:.63,monumentGold:.39,sky:"Sunset",backdrop:"Sunset clouds",skyRise:.1,skyYaw:51,skyPower:.76,skyContrast:.94,skySaturation:1.14,skyBlur:1.35,opening:1.95,depth:1.9,temperature:116,ventCount:9,ventZ:3.5,ventSpread:1.45,bubble:.175,boilRate:.8,boilKick:.53,vapor:1.37,mineral:.96,sun:-17,elevation:17,shafts:98,mist:24,wind:.5,wetness:68,flow:4.7,pulse:0,ripple:45,clearWater:1.85,caustics:1.54,hemp:0,grass:18,leafFall:5,foreground:.19,shrubs:39,stock:"Kodak Gold 200",iso:200,exposure:-1.23,filmMix:.61,grain:11,halation:.2,path:"Drift",drift:.1,panArc:5,tiltArc:1.2,focus:11,aperture:19,fov:55}},{name:"Thundersnow",category:"Weather",description:"Sheet ice \xB7 Crawler lightning",note:"Lightning crawls across the sky above a ragged fringe of ice.",options:{...ne,region:"Open highlands",sky:"Moonlight",bed:"Glacial ice",weather:"Snow",slant:-4.3,rain:46,flakes:1.45,fluff:76,fallSpeed:1.25,boltType:"Crawler",lightning:68,boltRate:6.8,flashDuration:.42,boltReach:1.73,boltWidth:.73,branches:8,boltColor:.91,sheetGlow:.49,freeze:61,frost:82,icicles:1.76,translucency:66,flow:13.7,wind:-2.4,mist:41,sunlight:.9,bloom:39,fov:58,breath:.14,intro:.29}},{name:"Saffron Moon",category:"Space",description:"Methane rain \xB7 Amber twilight",note:"Below a ringed giant, blue methane takes three seconds to reach the pool.",options:{...ne,...fs,region:"Frozen moon",sky:"Sunset",bed:"Glacial ice",temperature:-179,gravity:1.35,planetType:"Gas giant",planet:14,longitude:12,latitude:13.5,planetPhase:-66,rotation:1.1,rings:.94,ringTilt:-31,haze:1.57,stars:.35,weather:"Drizzle",rain:33,slant:-1.1,wind:-1.2,flakes:1.45,sun:-37,elevation:12,mist:48,frost:44,shafts:36,bloom:23,flow:8.6,lip:1.18,foam:21,spray:77,beads:1.65,pulse:0,ripple:72,swell:.51,glass:1.41,reflection:128,fov:61,intro:.16,zoomRise:11,keyHue:182,keyPower:13,keyColor:.95,keyX:-2,keyZ:.5,keyAzimuth:26}},{name:"Black Transit",category:"Space",description:"Ocean world \xB7 Molten rock",note:"A dark moon crosses an ocean world above a river of lava.",options:{...ne,...ui,region:"Lunar surface",bed:"Obsidian",sky:"Moonlight",planetType:"Ocean",planet:12,longitude:-12,latitude:15,rings:0,planetPhase:26,moonType:"Cratered",moon:5.1,moonX:-19,moonY:16,moonSpeed:.85,moonPhase:172,stars:1.75,haze:0,craters:1.42,mist:0,wind:0,shafts:0,gravity:2.46,flow:6.8,lip:.78,reach:.71,breakup:.45,fluidity:.62,foam:0,spray:9,magmaHeat:1.44,crust:.83,bloom:51,sunlight:1.2,exposure:-.4,fov:63,zoomRise:11,aperture:0,intro:0}},{name:"Gravity Rose",category:"Topology",description:"Inverted M\xF6bius \xB7 Five folds",note:"The falls climb the frame as a fivefold wave rolls through the seam.",options:{...ne,region:"Outer space",space:"M\xF6bius strip",warp:.88,sky:"Nebula",bed:"Chrome",stars:1.8,mist:7,shafts:0,...on,pattern:"Kaleidoscope",folds:5,rate:-.13,amplitude:1.32,frequency:1.24,gravity:4.3,waveK:3.95,harmonic:1.34,ripple:92,foam:23,flow:8.2,pulse:38,bloom:48,exposure:-.65,inverted:!0,fov:59,path:"Crane",crane:39,drift:.15,intro:0}},{name:"Terminal Velocity",category:"Math",description:"Ripple tunnel \xB7 BBS ANSI",note:"Fast concentric waves break the canyon into bands of terminal color.",options:{...ne,region:"Basalt needles",bed:"Chrome",sky:"Nebula",pattern:"Ripple tunnel",frequency:.87,amplitude:1.48,rate:.66,gravity:21.2,waveK:4.6,phase:.72,harmonic:1.56,travel:1.35,flow:15.3,ripple:137,pulse:72,attack:.15,hold:.55,decay:.8,filter:"BBS ANSI",pixel:5,filterMix:.85,vibrance:153,contrast:1.19,mist:9,bloom:39,aperture:0,fov:52,intro:0}},{name:"Mirror Test",category:"Liquids",description:"Liquid metal \xB7 Stone skipping",note:"Skip a stone to draw a chain of rings across the mirrored sunset.",options:{...hi,region:"Open highlands",sky:"Sunset",bed:"Obsidian",sun:-15,elevation:18,autumn:72,grass:84,shrubs:43,hemp:0,leafFall:0,foreground:.15,breeze:.22,wind:0,shafts:46,mist:16,opening:2.3,bankStart:.4,basin:41,flow:3.8,lip:.57,breakup:.3,pulse:0,swell:.04,normal:11,ripple:78,foam:4,spray:55,force:7.4,spin:43,wake:2.45,crown:1.27,skipMist:1.35,intro:0,fov:48,aperture:0}},{name:"Three Against Two",category:"Dual LFO",description:"Silver swing \xB7 3\u22362 rhythm",note:"The wind swings three times for every two swells of the silver curtain.",options:{...ne,...hi,region:"Sea arch",sky:"Moonlight",bed:"Obsidian",flow:11.8,lip:.96,wind:0,breakup:.62,beads:1.55,foam:13,pulse:0,gravity:6.7,swell:.37,ripple:59,reflection:108,normal:55,sunlight:1.55,sun:36,elevation:29,mist:17,bloom:37,exposure:.15,intro:0,fov:47,aperture:9,shapeA:"Sine",rateA:.16,depthA:21,phaseA:90,shapeB:"Sine",rateB:.24,depthB:36,phaseB:0,routes:{lip:1,wind:2}}},{name:"Fault Line",category:"Dual LFO",description:"Lava pulses \xB7 Folding basalt",note:"Four pulses of heat pass under the crust with each surge of lava.",options:{...ne,...ui,region:"Mud flats",bed:"Obsidian",sky:"Sunset",pattern:"Origami",frequency:.59,amplitude:.54,rate:-.08,flow:11,lip:1.14,pulse:0,foam:8,spray:17,fluidity:.49,magmaHeat:1.3,crust:.68,sunlight:.65,shafts:0,mist:37,sun:39,elevation:13,bloom:58,exposure:-.5,fov:45,shapeA:"Sine",rateA:.05,depthA:19,phaseA:0,shapeB:"Triangle",rateB:.2,depthB:16,phaseB:90,routes:{flow:1,crust:1,magmaHeat:2}}},{name:"Near and Far",category:"Dual LFO",description:"Macaws \xB7 Shifting focus",note:"Focus travels from the falls to the near leaves as macaws fly between.",options:{region:"Ancient ruins",sky:"Sunlight",skyContrast:.9,skySaturation:.86,skyBlur:1.75,bed:"Sandstone",courseHeight:.72,ruinWear:.58,monumentGold:.16,birds:6,altitude:3.6,flight:.57,wingbeat:.81,plumage:1.15,spacing:.95,macawSize:1.3,foreground:1,hemp:0,shrubs:82,leafFall:5,breeze:.47,sun:-29,elevation:33,shafts:73,mist:21,bloom:22,flow:8.5,spray:59,stock:"Kodak Portra 400",iso:400,exposure:-2.21,grain:12,filmMix:.65,focus:10.8,aperture:55,bokeh:1.34,fov:46,intro:0,shapeA:"Sine",rateA:.05,depthA:13,phaseA:90,shapeB:"Sine",rateB:.1,depthB:12,phaseB:90,routes:{focus:1,aperture:2,bokeh:2}}},{name:"Beat Frequency",category:"Dual LFO",description:"Interference \xB7 0.23 + 0.28 Hz",note:"Two pulses cancel, then reinforce each other every twenty seconds.",options:{...ne,...fs,region:"Frozen moon",bed:"Obsidian",sky:"Nebula",space:"Saddle",temperature:-174,gravity:3.9,frost:52,warp:.72,flow:10.6,lip:1.14,pulse:0,breakup:.68,reach:1.06,foam:28,spray:74,wind:0,swell:.43,harmonic:1.4,glass:1.29,mist:11,bloom:35,exposure:.05,sunlight:1.32,fov:55,intro:0,shapeA:"Sine",rateA:.23,depthA:15,phaseA:0,shapeB:"Sine",rateB:.28,depthB:15,phaseB:0,routes:{flow:3,reach:1,wind:2}}},{name:"Bonus Lagoon",category:"Game worlds",description:"PlayStation \xB7 Macaw dash",note:"Follow the scarlet flock through the gap between the bamboo and the falls.",options:{...ln,theme:"Aero glass",glassTint:230,accentHue:164,rasterLines:240,vertexSnap:.72,dither:.84,region:"Bamboo grove",bed:"Mossy basalt",opening:1.85,bankStart:.6,birds:11,altitude:2.2,spacing:.85,flockWidth:1.14,macawSize:1.28,flight:1.17,wingbeat:1.09,birdGlow:1.46,plumage:1.18,flow:9.4,lip:1.22,breakup:.63,pulse:0,foam:76,spray:41,ripple:57,normal:42,caustics:1.8,vibrance:134,wetness:62,sun:39,elevation:52,mist:17,shafts:18,bloom:12,grass:37,shrubs:76,hemp:0,leafFall:0,foreground:0,autumn:0,fov:50,ball:"Beach ball",radius:.35,bounce:.92}},{name:"Kiln Run",category:"Game worlds",description:"PlayStation \xB7 Lava at 120 BPM",note:"The crust brightens twice for every surge of lava. Try changing the tempo.",options:{...ln,...ne,...ui,theme:"Amber",glassTint:352,accentHue:28,rasterLines:208,vertexSnap:.89,dither:1.16,region:"Basalt needles",bed:"Obsidian",sky:"Sunset",flow:10.8,lip:1.19,reach:1.22,fluidity:.72,breakup:.36,pulse:0,magmaHeat:1.21,crust:.75,foam:0,spray:8,mist:28,wind:-.5,sunlight:.65,sun:-52,elevation:14,exposure:-.6,shafts:0,bloom:24,roll:-5,fov:45,path:"Dolly",drift:.2,push:.08,tempo:120,syncA:!0,divisionA:4,depthA:18,phaseA:90,syncB:!0,divisionB:2,depthB:13,phaseB:0,routes:{flow:1,crust:2}}},{name:"Memory Card Sea",category:"Game worlds",description:"PlayStation \xB7 Plasma tide",note:"A ribbon of blue plasma curls under a ringed planet. Watch the twist unwind at the pool.",options:{...ln,...ne,...on,theme:"Orchid",glassTint:256,accentHue:190,rasterLines:256,vertexSnap:.54,dither:1.28,region:"Outer space",bed:"Chrome",sky:"Nebula",planetType:"Gas giant",planet:12.5,longitude:14,latitude:14,planetPhase:-43,rings:.91,ringTilt:24,rotation:2.2,stars:.72,haze:.73,gravity:3.28,pattern:"Helix",amplitude:.61,frequency:.92,rate:-.1,flow:8.9,reach:1.12,breakup:.56,pulse:22,attack:1.5,hold:1,decay:2.5,foam:12,spray:42,beads:1.45,harmonic:1.32,swell:1.17,mist:4,shafts:0,bloom:29,exposure:-.65,fov:63,zoomRise:11}},{name:"The Drowned Arcade",category:"Game worlds",description:"PlayStation \xB7 Midnight rain",note:"Silver rain streaks past the columns. A small fire still burns on the left bank.",options:{...ln,...ne,theme:"Polar",glassTint:219,accentHue:208,rasterLines:288,vertexSnap:.68,dither:1.41,region:"Ancient ruins",courseHeight:1.48,ruinWear:.33,monumentGold:.47,sky:"Moonlight",backdrop:"Rogland night",skyPower:.57,skyYaw:-30,skyRise:-.04,skyContrast:1.08,skySaturation:1.25,skyBlur:1.6,bed:"Obsidian",weather:"Rain",rain:42,slant:-2.2,flakes:1.5,wind:-.9,wetness:100,flow:13.8,pulse:7,spray:63,mist:44,foam:91,reflection:132,glass:1.32,ripple:64,normal:48,fire:!0,firePower:2.7,warmth:2100,flame:1.75,embers:63,smoke:11,shafts:12,sunlight:1.35,elevation:37,sun:24,exposure:.05,bloom:20,fov:54,zoomRise:13,path:"Drift",panArc:4.3,tiltArc:1.6,drift:.15}},{name:"Tithe of Gold",category:"Game worlds",description:"Elden Ring \xB7 Gilded ruins",note:"The sun catches a procession of gold leaves as they pass through the broken colonnade.",options:{...cn,gilding:1.52,veil:.83,region:"Ancient ruins",bed:"Mossy basalt",courseHeight:.92,ruinWear:.67,monumentGold:.91,skyContrast:1.11,skySaturation:.73,skyBlur:2.05,opening:1.85,bankStart:1.1,sun:-14,elevation:20,sunlight:1.1,mist:46,mistDrift:.64,shafts:107,bloom:28,exposure:-.55,vibrance:87,wetness:94,textureScale:1.35,detailGain:.27,flow:7.2,lip:.96,breakup:.78,pulse:5,foam:65,spray:58,clearWater:1.65,reflection:119,glass:1.13,ripple:52,normal:66,wind:.6,breeze:.63,gust:.75,gustPeriod:13,grass:64,hemp:0,shrubs:55,autumn:67,foreground:.23,leafGold:1,leafFall:68,leafSpeed:.64,leafClusters:.52,leafLift:1.38,leafCurl:.94,leafDepth:.86,twirl:.59,fov:56,zoomRise:16,focus:15.8,aperture:28,bokeh:1.16,path:"Dolly",push:.05,drift:.1}},{name:"The Pale Choir",category:"Game worlds",description:"Elden Ring \xB7 Frozen spires",note:"Snow sweeps between dark spires. Thin streams still run down the long pipes of ice.",options:{...cn,...ne,theme:"Polar",glassTint:216,accentHue:193,gilding:.29,veil:1.26,region:"Basalt needles",sky:"Moonlight",bed:"Glacial ice",weather:"Snow",rain:34,slant:-2.3,fallSpeed:.65,flakes:1.25,fluff:83,freeze:62,frost:74,icicles:2.15,translucency:49,wind:-1.2,flow:11.3,lip:1.28,reach:.89,pulse:0,foam:28,spray:35,mist:72,haze:1.28,sunlight:1.65,keyX:-1.8,keyZ:.6,keyHue:189,keyColor:.6,keyPower:7.8,keyCone:45,keyAzimuth:22,sun:-61,elevation:43,shafts:24,bloom:22,vibrance:64,exposure:.1,fov:43,focus:15.4,aperture:18,path:"Crane",crane:16,drift:.1}},{name:"The Mercurial Well",category:"Game worlds",description:"Elden Ring \xB7 Fire and silver",note:"Sparks climb out of the cave fire as its reflection stretches across liquid metal.",options:{...cn,...ne,...hi,glassTint:18,accentHue:32,gilding:1.18,veil:.53,region:"Cavern",bed:"Obsidian",sky:"Moonlight",fire:!0,firePower:2.35,warmth:2450,flame:1.65,embers:97,smoke:30,flicker:55,flow:6.2,lip:.8,breakup:.48,reach:.91,pulse:0,wind:.2,ripple:46,swell:.26,normal:43,glass:1.09,reflection:100,foam:7,spray:25,wetness:92,mist:36,sunlight:1.2,shafts:0,bloom:39,halation:.16,fov:46,focus:9.4,aperture:31,bokeh:1.32,breath:.34,breathPeriod:11,shapeA:"Sine",rateA:.08,depthA:7,shapeB:"Sine",rateB:.16,depthB:4,routes:{wind:1,flame:2,firePower:2}}},{name:"Harvest of Cinders",category:"Game worlds",description:"Elden Ring \xB7 Ember moon",note:"A burning moon hangs over the highlands. Rust-red leaves ride the wind across the falls.",options:{...cn,glassTint:352,accentHue:22,gilding:.78,veil:1.13,region:"Open highlands",sky:"Moonlight",bed:"Mossy basalt",moonType:"Ember",moon:7.2,moonX:-4,moonY:18,moonPhase:34,moonSpeed:.04,stars:.43,opening:2.15,bankStart:.7,sun:32,elevation:19,sunlight:1.45,exposure:.15,bloom:26,shafts:22,haze:.68,mist:47,wetness:96,autumn:100,grass:94,shrubs:83,hemp:0,foreground:.3,leafFall:54,leafGold:.06,leafSize:1.16,leafSpread:.84,leafSpeed:.83,leafLift:1.84,leafClusters:.69,swirl:1.37,breeze:.84,gust:1.15,gustPeriod:11,sway:1.25,wind:-1.7,flow:14.1,lip:1.17,spray:91,foam:98,reach:1.19,fov:61,focus:13.6,aperture:32,path:"Drift",drift:.1,panArc:3.8,tiltArc:.8}},{name:"Jade Cathedral",category:"Showpieces",description:"Sunlit spray \xB7 Emerald pool",note:"The view slips between the ferns. Watch the light catch the spray as the falls swell.",options:{...mt,theme:"Lagoon",glassTint:158,accentHue:151,glassSaturation:59,region:"Cedar ravine",opening:2.1,bankStart:.7,depth:4.2,flow:14.6,lip:1.21,reach:1.16,breakup:1.27,pulse:0,beads:.7,variance:93,stretch:1.65,spray:126,foam:94,wetness:99,ripple:59,normal:82,glass:.83,caustics:2.11,wind:.7,grass:61,shrubs:100,hemp:53,autumn:0,leafFall:22,leafGold:.95,leafSpeed:.48,leafLift:1.64,leafClusters:.47,foreground:.84,fernFlex:1.27,sun:-18,elevation:20,shafts:83,sunlight:1.05,mist:37,bloom:20,vibrance:109,stock:"Fujifilm Velvia 50",filmMix:.43,exposure:-.45,fov:43,path:"Drift",panArc:5.1,tiltArc:1.2,drift:.15,aperture:48,focus:13.7,bokeh:1.19,rateA:.08,depthA:12,phaseA:12,rateB:.08,depthB:7,phaseB:338,routes:{flow:1,mist:2,shafts:2}}},{name:"A Fire in the Snow",category:"Showpieces",description:"Winter arch \xB7 Copper sparks",note:"Sparks climb through falling snow. The camera draws closer to the fire, then backs away.",options:{...mt,...ne,theme:"Polar",glassTint:218,accentHue:36,region:"Sea arch",bed:"Glacial ice",sky:"Moonlight",weather:"Snow",rain:36,flakes:1.45,fluff:85,slant:-.9,fallSpeed:.55,wind:.2,freeze:41,frost:76,icicles:1.75,translucency:57,flow:12.5,lip:1.08,pulse:0,mist:35,foam:52,spray:49,ripple:44,swell:.32,normal:55,reflection:133,glass:1.23,fire:!0,flame:1.95,warmth:2300,firePower:1.85,flicker:57,embers:100,smoke:22,sunlight:1.35,sun:46,elevation:33,bloom:31,shafts:12,halation:.19,vibrance:109,exposure:-.15,fov:50,aperture:29,bokeh:1.33,focus:10.7,path:"Dolly",push:.06,drift:.15,rateA:.05,depthA:8,phaseA:0,rateB:.1,depthB:6,phaseB:90,routes:{slant:1,wind:1,flame:2,firePower:2}}},{name:"Last Flight Out",category:"Showpieces",description:"Scarlet wings \xB7 Copper sky",note:"The birds cross the low sun in loose formation. Their colors return over the black rock.",options:{...mt,theme:"Amber",glassTint:12,accentHue:44,glassShine:23,region:"Open highlands",sky:"Sunset",bed:"Obsidian",opening:2.35,bankStart:.3,birds:19,macawSize:1.12,flight:.69,spacing:.7,altitude:3.4,flockWidth:1.11,wingbeat:.8,plumage:1.13,birdGlow:1.66,grass:97,shrubs:35,hemp:0,foreground:.14,leafFall:0,autumn:68,breeze:.54,gust:.81,wind:.8,sun:9,elevation:16,sunlight:.75,shafts:74,mist:21,bloom:20,flow:6.8,lip:.76,pulse:6,foam:36,spray:25,glass:1.41,reflection:137,ripple:43,swell:.28,normal:37,exposure:-.55,vibrance:106,fov:49,bars:!0,focus:10.9,aperture:32,path:"Drift",drift:.1,panArc:4.6,tiltArc:.6,rateA:.12,depthA:6,phaseA:327,rateB:.06,depthB:6,phaseB:238,routes:{altitude:1,flockWidth:2}}},{name:"Storm Organ",category:"Showpieces",description:"Forked lightning \xB7 Flooded ruins",note:"Count eight seconds between strikes. Each bolt throws the broken columns into relief.",options:{...mt,theme:"Graphite",glassTint:228,glassSaturation:48,accentHue:202,roundness:9,region:"Ancient ruins",courseHeight:1.11,ruinWear:.82,monumentGold:.08,sky:"Moonlight",skyContrast:1.21,skySaturation:.74,weather:"Sideways rain",rain:69,slant:-10.5,wind:-1.9,fallSpeed:1.2,flakes:1.25,boltType:"Forked",lightning:86,boltX:1.9,boltSpread:1.7,boltRate:8,flashDuration:.66,branches:10,boltReach:1.78,boltWidth:1.13,sheetGlow:.43,boltColor:.82,wetness:100,opening:2.3,bankStart:.4,flow:18.7,lip:1.28,pulse:0,breakup:1.58,reach:1.21,foam:124,spray:123,mist:58,swell:1.21,harmonic:.83,reflection:137,shafts:0,sunlight:1.5,sun:-63,elevation:19,bloom:26,vibrance:84,exposure:-.15,grass:68,hemp:0,shrubs:27,leafFall:0,foreground:.12,fov:54,focus:15.6,aperture:11,breath:.24,breathPeriod:8,tempo:120,syncA:!0,divisionA:16,depthA:13,phaseA:90,rateB:.25,depthB:5,phaseB:0,routes:{rain:1,slant:2,wind:2}}},{name:"Ruby Narrows",category:"Showpieces",description:"Cherry red \xB7 Blue ice",note:"A scarlet pulse travels down the icy gorge every five seconds as the camera rises.",options:{...mt,...ne,theme:"Polar",glassTint:217,accentHue:345,region:"Basalt needles",bed:"Glacial ice",liquid:"Kool-Aid",viscosity:1.3,tension:71,ior:1.348,density:1042,absorption:1.41,sugar:.71,frost:93,opening:1.85,flow:14.8,lip:1.02,attack:.9,hold:1.7,decay:2.4,pulse:41,reach:1.14,breakup:.74,foam:65,shoreFoam:1.6,spray:57,swell:.48,ripple:68,reflection:86,normal:77,sun:57,elevation:51,sunlight:.85,shafts:0,mist:22,bloom:11,vibrance:111,exposure:-.6,textureScale:1.3,wind:0,fov:47,path:"Crane",drift:.15,crane:24,aperture:9,rateA:.2,depthA:9,phaseA:324,rateB:.1,depthB:14,phaseB:0,routes:{lip:1,wind:2}}},{name:"Furnace of Stars",category:"Showpieces",description:"Molten rock \xB7 Violet cavern",note:"Behind the near fire, a wall of lava brightens. Its black crust starts closing again.",options:{...mt,...ne,...ui,theme:"Orchid",glassTint:303,accentHue:25,glassOpacity:79,region:"Cavern",sky:"Nebula",bed:"Obsidian",fire:!0,warmth:2450,flame:1.55,firePower:1.65,smoke:16,embers:89,flow:12.5,pulse:0,breakup:.46,reach:.88,fluidity:.54,crust:.75,magmaHeat:.97,foam:0,spray:13,mist:31,shafts:0,sunlight:1.55,elevation:47,sun:-32,bloom:24,halation:.13,exposure:-.8,vibrance:111,fov:45,focus:12.1,aperture:27,bokeh:1.37,path:"Drift",panArc:3.8,tiltArc:1.4,drift:.1,rateA:.09,depthA:13,phaseA:0,rateB:.09,depthB:11,phaseB:180,routes:{flow:1,magmaHeat:1,crust:2}}},{name:"Two Oceans",category:"Showpieces",description:"Liquid mirror \xB7 A world overhead",note:"Look for the blue planet twice, above the cliff and upside down in the silver water.",options:{...mt,...ne,...hi,theme:"Aero glass",glassTint:212,accentHue:187,glassShine:41,glassOpacity:64,region:"Frozen moon",sky:"Moonlight",bed:"Obsidian",planetType:"Ocean",planet:22,longitude:14,latitude:22,rings:0,planetPhase:-38,rotation:1.6,moonType:"Ember",moon:4.6,moonX:-15,moonY:16,moonPhase:57,moonSpeed:.2,stars:1.22,haze:.16,sun:-51,elevation:22,sunlight:1.45,bloom:22,shafts:0,mist:0,vibrance:121,exposure:.05,gravity:2.1,wind:0,opening:2.8,bankStart:0,flow:6.3,lip:.78,pulse:0,breakup:.26,foam:0,spray:15,normal:8,ripple:57,swell:.1,fov:66,aperture:0,path:"Crane",drift:.15,crane:10,rateA:.05,depthA:7,phaseA:15,rateB:.05,depthB:3,phaseB:270,routes:{lip:1,swell:2}}},{name:"Lotus Engine",category:"Showpieces",description:"Electric blue \xB7 Sixfold symmetry",note:"Six ridges circle the blue pool. The falls pulse twice as each ridge passes.",options:{...mt,...on,theme:"Orchid",glassTint:267,accentHue:185,glassShine:33,region:"Bamboo grove",sky:"Nebula",bed:"Obsidian",pattern:"Kaleidoscope",folds:6,amplitude:.8,rate:.12,frequency:1.46,gravity:4.6,wind:-.9,flow:10.2,lip:1.04,breakup:.61,pulse:0,beads:1.45,spray:74,foam:17,ripple:89,harmonic:1.42,detailGain:.38,opening:2.2,bankStart:.6,mist:32,bloom:44,shafts:0,sunlight:1.8,vibrance:119,exposure:-.45,shrubs:77,hemp:0,grass:41,leafFall:56,leafSpeed:.49,leafGold:.94,leafLift:2.4,swirl:1.6,autumn:92,foreground:.29,path:"Crane",crane:33,drift:.2,fov:57,focus:11.9,aperture:16,rateA:.24,depthA:13,phaseA:48,rateB:.12,depthB:12,phaseB:90,routes:{lip:1,flow:1,amplitude:2}}},{name:"Rainforest A.M.",category:"Field studies",description:"Wet cedar \xB7 Soft backlight",note:"Look past the nearest fronds. Fine spray drifts into the light under the canopy.",options:{...gt,glassTint:164,accentHue:152,region:"Cedar ravine",rockHeight:1.16,rockTilt:-.17,rockWidth:.91,strata:1.37,textureScale:1.15,opening:1.8,bankStart:.9,depth:3.4,flow:8.7,lip:1.12,reach:.96,breakup:1.25,foam:73,spray:105,wind:.6,mist:35,mistDrift:.68,wetness:96,sunlight:1.05,sun:-29,elevation:32,shafts:41,vibrance:104,glass:.88,clearWater:1.45,caustics:1.37,shrubs:100,grass:31,foreground:.74,breeze:.48,gustPeriod:12.2,fernFlex:1.15,path:"Drift",panArc:3.6,tiltArc:.5,drift:.1,fov:39,focus:14.7,aperture:41,bokeh:.75,timeScale:.86}},{name:"Flood Stage",category:"Field studies",description:"Black basalt \xB7 Spring runoff",note:"Watch the heavy curtain break into separate jets before it hits the plunge pool.",options:{...gt,...ne,glassTint:213,accentHue:192,region:"Basalt needles",bed:"Obsidian",rockHeight:1.68,rockTilt:.28,rockWidth:.75,strata:2.25,textureScale:.85,opening:1.45,depth:4.9,flow:22.7,lip:1.37,reach:1.35,breakup:1.65,foam:127,spray:165,variance:97,stretch:1.9,ripple:104,swell:.87,current:.83,normal:104,weather:"Drizzle",slant:-1.3,rain:38,mist:67,mistDrift:1.23,wetness:100,wind:-1.2,sunlight:.7,sun:57,elevation:44,shafts:0,vibrance:64,exposure:-.2,fov:42,focus:15,aperture:12,timeScale:.58}},{name:"At Grass Height",category:"Field studies",description:"Wild hemp \xB7 A change of focus",note:"Focus slides from the leaf tips on the bank to the falling water behind them.",options:{...gt,glassTint:116,accentHue:82,region:"Open highlands",rockHeight:.63,rockTilt:-.29,rockWidth:1.11,strata:1.44,flow:7.4,lip:.92,breakup:.87,foam:58,spray:52,mist:24,wind:.4,sun:47,elevation:23,sunlight:.9,shafts:28,hemp:100,hempHeight:1.15,hempLeaf:1.2,hempFlex:1.33,grass:19,shrubs:38,foreground:.29,breeze:.47,flutter:.61,bearing:-23,gust:.63,gustPeriod:13,fov:54,aperture:56,bokeh:.91,focus:9.8,intro:0,breath:.17,breathPeriod:12,shapeA:"Sine",rateA:.07,phaseA:270,depthA:12.5,routes:{focus:1}}},{name:"Under the Ice Shelf",category:"Field studies",description:"Blue shadows \xB7 Thaw",note:"Thin streams move down the blue ice. The snow stands out against the shaded rock.",options:{...gt,...ne,glassTint:211,accentHue:201,region:"Sea arch",bed:"Glacial ice",rockHeight:.88,rockTilt:-.38,rockWidth:1.09,strata:1.76,opening:2.15,bankStart:.6,temperature:2,freeze:47,icicles:1.65,frost:73,translucency:71,flow:6.5,lip:1.3,reach:.73,breakup:.81,foam:49,spray:42,wetness:89,ripple:42,normal:52,weather:"Snow",rain:17,fallSpeed:.75,slant:.8,fluff:78,mist:24,sunlight:.75,sun:-61,elevation:27,shafts:7,exposure:-.4,vibrance:86,fov:53,path:"Dolly",drift:.1,push:.1,focus:13.6,aperture:26,timeScale:.81}},{name:"Inside the Plume",category:"Field studies",description:"Long lens \xB7 Quarter speed",note:"Small drops peel away from the main sheet and fall through the splash coming back up.",options:{...gt,glassTint:199,accentHue:169,region:"Bamboo grove",rockHeight:1.18,rockTilt:.21,rockWidth:.85,strata:1.8,flow:12.4,lip:1.26,breakup:1.54,reach:1.12,wind:-.7,beads:.8,variance:100,stretch:2.05,foam:93,spray:145,wetness:98,mist:22,sun:63,elevation:38,sunlight:1.15,shafts:0,bloom:7,exposure:-.55,vibrance:83,foreground:0,grass:19,shrubs:75,fov:26,focus:12.3,aperture:45,bokeh:1.14,timeScale:.25,intro:0}},{name:"Sandstone Oasis",category:"Field studies",description:"River palms \xB7 Clear shallows",note:"The camera rises past the palms to reveal sunlight moving across the shallow stone bed.",options:{...gt,glassTint:26,accentHue:41,region:"Open highlands",bed:"Sandstone",palms:7,palmHeight:1.16,palmLean:.48,rockHeight:.75,rockTilt:.46,rockWidth:1.22,strata:2.5,textureScale:1.25,opening:2.6,bankStart:.4,depth:1.2,clearWater:3.25,caustics:2.62,glass:.57,shoreFoam:.27,swell:.21,ripple:63,normal:52,flow:4.7,lip:.86,reach:.83,foam:47,spray:39,wetness:58,sun:51,elevation:66,sunlight:1.1,mist:9,shafts:0,exposure:-.6,vibrance:98,shrubs:35,grass:69,autumn:42,foreground:.16,path:"Crane",crane:40,drift:.2,fov:55,focus:13.5,aperture:7}},{name:"Steam in the Cedars",category:"Field studies",description:"Hot spring \xB7 Morning drizzle",note:"A light crosswind pulls steam away from the vents, uncovering the bubbles underneath.",options:{...gt,glassTint:188,accentHue:159,region:"Cedar ravine",rockHeight:.81,rockTilt:-.34,rockWidth:1.16,strata:.78,weather:"Drizzle",rain:23,slant:.9,temperature:106,ventCount:19,ventSpread:.87,ventZ:5.4,bubble:.14,boilRate:.69,boilKick:.38,vapor:1.24,wind:.8,opening:2.05,bankStart:.3,flow:3.6,lip:.72,foam:32,spray:30,ripple:43,normal:38,reflection:109,mist:44,sunlight:.65,sun:31,elevation:31,shafts:23,exposure:-.2,vibrance:79,grass:38,shrubs:86,foreground:.42,path:"Crane",crane:19,drift:.15,fov:46,focus:9.1,aperture:34,bokeh:.74}},{name:"Camp at Blue Hour",category:"Field studies",description:"Late twilight \xB7 Firelight",note:"Follow the smoke beneath the overhang. A narrow blue cascade runs beyond the fire.",options:{...gt,...ne,glassTint:229,accentHue:35,region:"Cavern",rockHeight:.92,rockTilt:.08,rockWidth:.97,strata:1.39,sky:"Moonlight",sun:23,elevation:42,sunlight:1.25,mist:21,shafts:0,bloom:17,exposure:-2.35,stock:"Kodak Portra 400",filmMix:.54,iso:400,grain:4,vibrance:87,fire:!0,flame:1.25,firePower:1.45,warmth:2100,embers:35,flicker:47,smoke:41,wind:-.2,flow:5.3,lip:.77,breakup:.81,foam:47,spray:29,normal:47,reflection:119,fov:42,focus:8.8,aperture:32,bokeh:1.03,breath:.21,breathPeriod:14}},{name:"Wish You Were Here",category:"Glitch lab",description:"VHS \xB7 Palm shadows",note:"A crease in the tape pulls the sunset sideways. The distortion fades, then returns.",options:{...yt,glassTint:332,accentHue:38,region:"Open highlands",sky:"Sunset",bed:"Sandstone",palms:9,palmHeight:1.08,palmLean:.65,grass:36,shrubs:78,hemp:0,breeze:.54,flow:8.5,lip:.92,foam:61,spray:37,normal:48,ripple:53,reflection:121,sun:-8,elevation:18,mist:29,shafts:52,bloom:26,vibrance:115,exposure:-.45,fov:54,breath:.56,breathPeriod:9,rollArc:.71,filter:"VHS",filterMix:.67,pixel:5,glitch:.21,tear:.57,split:34,blockLoss:0,scramble:1.4,glitchSeed:94,rateA:.08,phaseA:0,depthA:13,rateB:.16,phaseB:90,depthB:18,routes:{glitch:1,tear:2}}},{name:"Missing Macaws",category:"Glitch lab",description:"JPEG \xB7 Broken color blocks",note:"Watch the red feathers cross the white spray. Squares of color slip out of place.",options:{...yt,glassTint:194,accentHue:10,region:"Cedar ravine",opening:1.9,birds:14,spacing:.85,altitude:3.2,macawSize:1.35,flight:.72,wingbeat:.83,plumage:1.23,birdGlow:1.37,flow:11.9,foam:105,spray:73,wind:-.6,mist:17,sun:51,elevation:46,shafts:9,bloom:13,vibrance:116,fov:44,path:"Drift",panArc:4.5,tiltArc:1,drift:.15,filter:"JPEG",filterMix:.88,pixel:12,glitch:.29,tear:.03,split:12,blockLoss:.44,scramble:1.2,glitchSeed:213,rateA:.13,phaseA:315,depthA:9,rateB:.09,phaseB:0,depthB:22,routes:{glitch:1,blockLoss:2}}},{name:"Palette Thief",category:"Glitch lab",description:"GIF \xB7 Dithered moonrise",note:"Blue methane and a copper moon trade sharp edges for a coarse web of colored dots.",options:{...yt,...ne,...fs,glassTint:249,accentHue:182,region:"Frozen moon",sky:"Moonlight",bed:"Glacial ice",moonType:"Ember",moon:11.3,moonX:-17,moonY:16,zoomRise:17,moonPhase:38,moonSpeed:.26,stars:.78,haze:.21,temperature:-179,gravity:3.6,wind:0,flow:11.3,lip:1.18,spray:45,foam:24,mist:7,sunlight:1.55,bloom:19,shafts:0,vibrance:129,fov:64,filter:"GIF",filterMix:.82,pixel:6,glitch:.3,tear:.39,split:47,blockLoss:.19,scramble:.8,glitchSeed:18,rateA:.07,phaseA:30,depthA:17,rateB:.14,phaseB:90,depthB:14,routes:{filterMix:1,split:2,tear:2}}},{name:"Bad Registration",category:"Glitch lab",description:"Halftone \xB7 Misaligned ink",note:"The ink dots stay put while the colors slide away from the stone arch and back again.",options:{...yt,glassTint:26,accentHue:39,lettering:"Standard",region:"Ancient ruins",bed:"Sandstone",courseHeight:1.61,ruinWear:.26,monumentGold:.31,skyContrast:.77,skySaturation:.58,skyBlur:3.1,sun:49,elevation:32,mist:26,shafts:24,sky:"Sunlight",contrast:1.23,vibrance:127,bloom:9,opening:2.1,flow:13.7,breakup:.83,foam:81,spray:50,autumn:92,leafFall:37,grass:63,hemp:0,wind:1.2,fov:57,roll:4,path:"Dolly",push:.07,drift:.15,filter:"Halftone",filterMix:.58,pixel:9,glitch:.42,tear:.06,split:51,blockLoss:0,scramble:0,glitchSeed:72,rateA:.1,phaseA:270,depthA:47,rateB:.05,phaseB:90,depthB:16,routes:{split:1,filterMix:2}}},{name:"Four Shades of Moss",category:"Glitch lab",description:"Game Boy \xB7 Slipped rows",note:"The green bands buckle as the valley folds, letting the water\u2019s original color show through.",options:{...yt,glassTint:123,accentHue:78,look:"Retro",region:"Sea arch",pattern:"Origami",amplitude:.55,frequency:.64,rate:.17,rockTilt:-.24,wind:.4,flow:8.8,lip:.87,foam:58,spray:36,mist:21,shafts:0,bloom:7,sun:-38,elevation:54,exposure:-.15,fov:52,path:"Crane",crane:18,drift:.15,filter:"Game Boy",filterMix:.74,pixel:5,glitch:.39,tear:.63,split:31,blockLoss:.14,scramble:1,glitchSeed:89,rateA:.17,phaseA:90,depthA:15,shapeB:"Sine",rateB:.17,phaseB:270,depthB:17,routes:{filterMix:1,tear:2,amplitude:2}}},{name:"Hotline 2400",category:"Glitch lab",description:"BBS ANSI \xB7 Copper bars",note:"Lava pours between rows of terminal characters. Colored bands slide across the columns.",options:{...yt,...ne,...ui,glassTint:280,accentHue:47,region:"Basalt needles",bed:"Obsidian",sky:"Nebula",rockHeight:1.35,rockWidth:.8,flow:12.4,lip:1.16,fluidity:.67,crust:.64,magmaHeat:1.37,breakup:.51,foam:0,spray:12,sunlight:1.6,mist:36,bloom:24,shafts:0,vibrance:136,exposure:-.55,fov:49,filter:"BBS ANSI",filterMix:.6,pixel:6,glitch:.44,tear:.45,split:46,blockLoss:.23,scramble:1.6,glitchSeed:64,demo:"Copper bars",demoMix:.32,demoRate:.21,demoScale:1.25,tempo:96,syncA:!0,divisionA:8,phaseA:0,depthA:12,syncB:!0,divisionB:16,phaseB:180,depthB:13,routes:{lip:1,tear:1,demoMix:2}}},{name:"Tunnel Vision",category:"Glitch lab",description:"CRT \xB7 Plasma tunnel",note:"The scan lines hold steady as a tunnel opens around the electric blue cascade.",options:{...yt,...ne,...on,glassTint:251,accentHue:305,region:"Outer space",sky:"Nebula",bed:"Chrome",planetType:"Ice",planet:11.5,longitude:16,latitude:18,rings:.87,ringTilt:-34,stars:1.5,space:"Vortex",warp:.55,gravity:4.8,flow:9.7,breakup:.68,foam:11,spray:39,mist:0,shafts:0,bloom:38,exposure:-.8,vibrance:127,fov:61,path:"Dolly",drift:.2,push:.09,filter:"CRT",filterMix:.87,pixel:4,glitch:.36,tear:.41,split:62,blockLoss:.15,scramble:1.5,glitchSeed:315,demo:"Tunnel",demoMix:.39,demoScale:.95,demoRate:-.28,rateA:.08,phaseA:300,depthA:15,rateB:.16,phaseB:0,depthB:13,routes:{demoMix:1,warp:1,split:2}}},{name:"The Mirror Gives Way",category:"Glitch lab",description:"Liquid glass \xB7 Channel split",note:"The silver reflection bends, then the whole image pulls apart into ribbons of color.",options:{...yt,...hi,theme:"Aero glass",glassTint:201,accentHue:173,glassOpacity:63,glassShine:56,region:"Bamboo grove",sky:"Sunlight",bed:"Obsidian",wetness:99,autumn:86,wind:-1.1,opening:2.2,flow:8.6,lip:.94,foam:9,spray:27,swell:.28,normal:41,reflection:116,mist:19,sunlight:.95,sun:-44,elevation:28,bloom:23,shafts:36,vibrance:111,fov:51,path:"Drift",drift:.15,panArc:5,tiltArc:1.4,filter:"None",pixel:8,glitch:.39,tear:.68,split:76,blockLoss:.31,scramble:1,glitchSeed:442,demo:"Liquid glass",demoMix:.47,demoRate:.17,demoScale:1.35,rateA:.06,phaseA:270,depthA:24,shapeB:"Sine",rateB:.06,phaseB:0,depthB:19,routes:{glitch:1,demoMix:2}}}],Jr=[...Vc,...Zr,...Yr,...qr,...Xr,...Vr,...or],qt=new Map;for(let[o,e]of Object.entries(Gc))for(let[t,i]of Object.entries(e))qt.set(t,{category:o,note:i});for(let{name:o,note:e}of an)qt.set(o,{category:"Briarfall",note:e});for(let{name:o,scenes:e}of Qi)for(let{name:t,note:i}of e)qt.set(t,{category:o,note:i});for(let o of en)qt.set(o.name,{category:"Screensavers",note:o.note});for(let o of sn)qt.set(o.name,{category:"Living water",note:o.note});for(let o of[...Jr,...rn,...tn,...$i,...ji])qt.set(o.name,o);var Kr=Jr.map(({name:o,description:e,options:t})=>({name:o,description:e,options:t}));var ps={autoSkip:!1,skipPattern:"Wander",skipInterval:5,skipJitter:22,skipBurst:1,skipGap:.2,skipSpeed:8.2,skipVariation:9,skipWidth:2.2,skipReach:7.5,skipAim:0,skipSpread:14,skipHeight:.28,skipRadius:.16,skipGlow:0,skipHue:185,skipCycle:0,skipBands:2},$r={skipInterval:["Group interval",.25,20,.05,"s"],skipJitter:["Timing variation",0,60,1,"%"],skipBurst:["Stones per group",1,6,1,""],skipGap:["Throw spacing",.04,1,.01,"s"],skipSpeed:["Auto speed",2,24,.1,"m/s"],skipVariation:["Speed variation",0,40,1,"%"],skipWidth:["Launch width",0,5,.1,"m"],skipReach:["Downstream start",2,10,.1,"m"],skipAim:["Aim offset",-90,90,1,"\xB0"],skipSpread:["Fan angle",0,65,1,"\xB0"],skipHeight:["Release height",.08,.65,.01,"m"],skipRadius:["Stone radius",.05,.3,.01,"m"],skipGlow:["Ripple glow",0,6,.05,"\xD7"],skipHue:["Starting hue",0,360,1,"\xB0"],skipCycle:["Hue rotation",-2,2,.01,"Hz"],skipBands:["Ring density",.5,8,.1,"/m"]};function di(o,e,t){return{name:o,description:e,options:{...ps,...t,autoSkip:!0}}}var s1=[di("Still pond","A single low throw every few seconds, with natural ripples.",{skipInterval:6,skipHeight:.16,skipRadius:.12,skipSpeed:7.4}),di("Fireflies","Pairs of softly glowing wakes sweep from bank to bank.",{skipPattern:"Sweep",skipInterval:3.4,skipBurst:2,skipGap:.48,skipJitter:12,skipHeight:.2,skipGlow:.85,skipHue:42,skipBands:.8}),di("Counterpoint","Alternating throws cross the pool in groups of three.",{skipPattern:"Crossfire",skipInterval:2.4,skipBurst:3,skipGap:.35,skipJitter:0,skipSpread:25,skipSpeed:10,skipGlow:1.6,skipHue:202,skipCycle:-.1,skipBands:1.4}),di("Neon fan","Four quick throws spread out under moving bands of colour.",{skipPattern:"Fan",skipInterval:1.6,skipBurst:4,skipGap:.14,skipJitter:0,skipSpread:28,skipWidth:.7,skipGlow:2.8,skipHue:310,skipCycle:.24,skipBands:2.8}),di("Prism storm","Rapid, rotating throws fill the pool with rainbow rings.",{skipPattern:"Pinwheel",skipInterval:.8,skipBurst:5,skipGap:.12,skipJitter:8,skipSpeed:10.6,skipVariation:16,skipHeight:.13,skipRadius:.12,skipSpread:18,skipWidth:3.1,skipGlow:5,skipHue:265,skipCycle:.62,skipBands:4.2})];var Wc={Water:{tint:[.025,.34,.31],viscosity:1,tension:72,ior:1.333,density:997,absorption:.62},Honey:{tint:[1,.31,.016],viscosity:8500,tension:61,ior:1.49,density:1420,absorption:1.8},"Liquid metal":{tint:[.64,.72,.83],viscosity:1.5,tension:485,ior:1.65,density:13540,absorption:4},Oil:{tint:[.125,.044,.006],viscosity:110,tension:32,ior:1.47,density:910,absorption:1.2},Plasma:{tint:[.06,.44,1],viscosity:15,tension:145,ior:1.56,density:1850,absorption:2.5},Magma:{tint:[1,.075,.006],viscosity:18e3,tension:350,ior:1.52,density:2650,absorption:4},"Elmer\u2019s Glue":{tint:[.91,.905,.82],viscosity:3800,tension:94,ior:1.45,density:1080,absorption:3.75},"Kool-Aid":{tint:[.96,.006,.019],viscosity:1.3,tension:71,ior:1.348,density:1042,absorption:1.41},Mud:{tint:[.34,.22,.16],viscosity:3600,tension:84,ior:1.41,density:1660,absorption:4},Methane:{tint:[.025,.26,.52],viscosity:.2,tension:17,ior:1.29,density:423,absorption:.32},Blood:{tint:[.24,.002,.005],density:1060,viscosity:4.5,tension:56,ior:1.35,absorption:3.9},Faeces:{tint:[.155,.061,.018],viscosity:12750,tension:108,ior:1.4,density:1095,absorption:4}};var jr=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon"];var Xc=["A","B","C","D"],qc={rate:["Rate",.01,12,.01,"Hz"],depth:["Depth",0,100,.1,"%"],phase:["Phase",0,360,1,"\xB0"],division:["Beats per cycle",.25,32,.25,""],attack:["Attack",.01,8,.01,"s"],decay:["Decay",.01,8,.01,"s"],sustain:["Sustain",0,100,1,"%"],hold:["Sustain time",0,16,.01,"s"],release:["Release",.01,8,.01,"s"]},Yc=Object.fromEntries(Xc.flatMap(o=>Object.entries(qc).map(([e,t])=>[e+o,t]))),Zc={time:0,cycles:[0,0,0,0],signals:[0,0,0,0],triggers:[0,0,0,0]},Jc={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12]},L1=Object.keys(Jc);var Kc={...gr,...ht,...Wt,...br,...Sr,...wr,tipDelay:430,tipWidth:268,tipOpacity:95,tipSize:13,...Mr,...Tr,...Cr,...rs,routeAmounts:{},...Pr,...Lr,...Nr,...Ur,...rr,...ps,altar:!1,bats:0,batSpeed:1,batSize:1,sigil:1,...Hr,moonLight:3,planetLight:1.3,starlight:.018,ambient:1,skyContrast:1,skySaturation:1,skyBlur:0,courseHeight:1,ruinWear:.46,monumentGold:.24,julia:0,juliaX:-.745,juliaY:.113,juliaZoom:1,relief:1,microDetail:1,penumbra:1,shadowFloor:0,sunRadius:1,ink:.89,hatching:.52,inkLevels:4,blockSize:.52,dropMin:5,dropMax:22,dropBias:2,stackHeight:1,windows:1,turbulence:1,plunge:1,chop:1,foamLife:1,filmNm:450,oilShine:1,necking:1,resinBubbles:.8,monumentHeight:1,monumentSpacing:1,tiers:54,caveHeight:1,riverEnabled:!1,riverLinked:!0,riverGrade:.037,riverRiffles:.32,riverShear:.34,riverSilt:.14,riverVelocity:1.2,riverTurbulence:.48,riverChop:.46,riverFoam:42,shelter:"Landscape",backdrop:"Landscape",flameRadius:.46,flameSpeed:1,fireCurl:1,fireDensity:1,sparkSpeed:1,sparkDrag:1.2,smokeLift:1,coalGlow:1,skyYaw:0,skyRise:0,skyPower:1,skyDrift:0,demo:"Off",birdDetail:"Ultra hi-fi",rockHeight:1,rockTilt:0,rockWidth:1,strata:1,palmGirth:1,palmTaper:.51,palmCurve:1,palmBark:1,palmFronds:13,palmReach:1,palmWidth:1,palmDroop:1,palmSplits:1,palmRibs:34,palmSway:1,palmTempo:1,palmTint:0,palmDry:.12,palmLight:1,palmTwist:0,palms:0,palmHeight:1,palmLean:.2,fungi:0,fungusSize:1,alienHue:180,bioGlow:1,tendrils:0,spores:0,riverWidth:4.2,riverDepth:.75,riverSpeed:1,meander:.8,rapids:.25,riverLength:12,demoMix:.7,demoRate:.4,demoScale:1,demoFolds:6,fStop:2.8,blades:8,irisAngle:0,roundIris:.85,stretchLens:1,tiltFocus:0,focusPull:0,pullRate:.08,sensor:24,airTemp:-12,iceHours:0,iceGrowth:0,iceRidge:1,iceGrain:1,iceFissure:.75,iceScatter:1,iceGlaze:.78,iceVeins:.65,iceDrip:.48,earthClouds:.56,earthLongitude:14,earthTilt:16,lettering:"Match texture",rasterLines:240,vertexSnap:.65,dither:1,gilding:1,veil:1,theme:"Lagoon",glassOpacity:76,glassBlur:21,glassTint:194,accentHue:170,glassSaturation:44,glassShine:14,glassBorder:19,roundness:15,leafSize:1,leafCurl:.7,leafSpread:1,leafGold:.22,leafDepth:1,leafLift:1,leafClusters:.2,routes:{},lfoClock:Zc,timeScale:1,tempo:120,shapeA:"Sine",shapeB:"Triangle",shapeC:"Saw",shapeD:"Sine",syncA:!1,syncB:!1,syncC:!1,syncD:!1,rateA:.25,rateB:.14,rateC:.5,rateD:.075,depthA:12,depthB:8,depthC:6,depthD:10,phaseA:0,phaseB:90,phaseC:0,phaseD:180,divisionA:4,divisionB:8,divisionC:2,divisionD:16,envelopeA:!1,envelopeB:!1,envelopeC:!1,envelopeD:!1,loopA:!0,loopB:!0,loopC:!0,loopD:!0,attackA:.4,attackB:.4,attackC:.4,attackD:.4,decayA:.6,decayB:.6,decayC:.6,decayD:.6,sustainA:60,sustainB:60,sustainC:60,sustainD:60,holdA:2,holdB:2,holdC:2,holdD:2,releaseA:1,releaseB:1,releaseC:1,releaseD:1,planetType:"Gas giant",moonType:"Cratered",boltType:"Forked",stock:"Neutral",planet:0,longitude:18,latitude:14,orbitSpeed:0,rotation:.6,rings:.64,ringTilt:-19,planetPhase:-50,moon:0,moonX:-16,moonY:15,moonPhase:42,moonSpeed:0,stars:1,craters:1,haze:1,boltRate:5,flashDuration:.36,branches:5,boltWidth:1,boltReach:1,boltX:1.25,boltSpread:2,boltColor:.62,sheetGlow:.68,chainLinks:4,temperature:18,boilingPoint:100,ventCount:28,ventSpread:1,ventZ:4,bubble:.15,boilRate:1,boilKick:1,vapor:.84,clay:.68,mineral:.76,iso:100,grainSize:1.2,grainColor:.12,filmRate:24,contrast:1,halation:0,filmMix:1,glitch:0,tear:.37,split:11,blockLoss:.42,scramble:6,glitchSeed:27,detailGain:.16,detailScale:1,detailDrift:.035,detailLayers:4,birds:0,spacing:1,flight:1,altitude:4.2,wingbeat:1,plumage:1,flockWidth:1,macawSize:1,birdGlow:1,magmaHeat:1,crust:.66,sugar:.4,foreground:.48,bokeh:.32,filter:"None",hdr:!1,filterMix:1,pixel:4,highlights:2,basin:33,opening:1.55,depth:2.9,bankStart:1.8,shoreFoam:.68,clearWater:1.2,wake:1,skipMist:1,splashSize:.74,crown:1,swell:.63,glass:1,caustics:1,current:.24,intro:.76,settle:5,breath:0,breathPeriod:8,panArc:9,tiltArc:2.4,rollArc:.34,push:.24,crane:26,zoomRise:38,breeze:.76,bearing:22,gust:.42,gustPeriod:9,flutter:.52,windScale:4.6,fernFlex:.84,grassFlex:1,hempFlex:.81,leafSpeed:.75,twirl:.8,swirl:.7,mistDrift:.9,eddies:1,pi:Math.PI,folds:5,rate:.38,amplitude:.85,frequency:1,pattern:"None"},F1={...yr,...pr,...vr,...xr,..._r,...ls,tipDelay:["Tooltip delay",50,1800,10,"ms"],tipWidth:["Tooltip width",180,430,1,"px"],tipOpacity:["Tooltip opacity",50,100,1,"%"],tipSize:["Tooltip text",11,19,1,"px"],...Ar,...Er,...Rr,...fr,...kr,...Ir,...Fr,...Or,...ar,...$r,bats:["Bat colony",0,64,1,""],batSpeed:["Bat flight",0,3,.01,"\xD7"],batSize:["Bat wingspan",.2,3,.01,"\xD7"],sigil:["Altar glow",0,5,.01,"\xD7"],...Gr,moonLight:["Moonlight",0,24,.1,"\xD7"],planetLight:["Planet bounce",0,12,.1,"\xD7"],starlight:["Starlight",0,1,.001,"\xD7"],ambient:["Sky fill",0,3,.01,"\xD7"],skyContrast:["Sky contrast",.5,2,.01,"\xD7"],skySaturation:["Sky saturation",0,2,.01,"\xD7"],skyBlur:["Horizon softness",0,6,.05,""],courseHeight:["Block scale",.4,2,.01,"\xD7"],ruinWear:["Stone erosion",0,1,.01,""],monumentGold:["Gilding",0,1,.01,""],julia:["Julia mix",0,1,.01,""],juliaX:["Real part",-1.6,1.6,.001,""],juliaY:["Imaginary part",-1.2,1.2,.001,"i"],juliaZoom:["Julia zoom",.3,6,.01,"\xD7"],relief:["Surface relief",0,2,.01,"\xD7"],microDetail:["Fine detail",0,2,.01,"\xD7"],penumbra:["Shadow softness",.2,2.5,.01,"\xD7"],shadowFloor:["Shadow lift",0,1,.01,""],sunRadius:["Sun disc radius",.15,5,.01,"\xD7"],ink:["Ink strength",0,1,.01,""],hatching:["Line shading",0,1,.01,""],inkLevels:["Color bands",2,12,1,""],blockSize:["Block width",.2,1.2,.01,"m"],glassOpacity:["Window opacity",0,100,1,"%"],glassBlur:["Backdrop blur",0,44,1,"px"],glassTint:["Glass hue",0,360,1,"\xB0"],accentHue:["Accent hue",0,360,1,"\xB0"],glassSaturation:["Tint saturation",0,100,1,"%"],glassShine:["Glass sheen",0,100,1,"%"],glassBorder:["Rim light",0,100,1,"%"],roundness:["Corner radius",0,32,1,"px"],leafSize:["Leaf size",.2,4,.01,"\xD7"],leafCurl:["Leaf curl",0,2,.01,"\xD7"],leafSpread:["Canopy spread",.2,2,.01,"\xD7"],leafGold:["Golden leaves",0,1,.01,""],leafDepth:["Near-camera drift",0,1,.01,""],leafLift:["Updraft",0,4,.01,"\xD7"],leafClusters:["Clumping",0,1,.01,""],rockHeight:["Formation height",.4,2,.01,"\xD7"],rockTilt:["Fault tilt",-1,1,.01,""],rockWidth:["Formation width",.6,1.45,.01,"\xD7"],strata:["Strata frequency",.25,3,.01,"\xD7"],palmGirth:["Trunk width",.35,2,.01,"\xD7"],palmTaper:["Trunk taper",0,.82,.01,""],palmCurve:["Trunk curve",0,2,.01,"\xD7"],palmBark:["Bark ridges",0,2,.01,"\xD7"],palmFronds:["Fronds per crown",4,24,1,""],palmReach:["Frond length",.45,1.75,.01,"\xD7"],palmWidth:["Frond width",.3,2,.01,"\xD7"],palmDroop:["Frond droop",.35,1.6,.01,"\xD7"],palmSplits:["Split leaves",0,2,.01,"\xD7"],palmRibs:["Leaflet pairs",12,60,1,""],palmSway:["Palm sway",0,3,.01,"\xD7"],palmTempo:["Palm tempo",0,3,.01,"\xD7"],palmTint:["Frond tint",-45,65,1,"\xB0"],palmDry:["Dry tips",0,1,.01,""],palmLight:["Backlit leaves",0,3,.01,"\xD7"],palmTwist:["Crown rotation",-180,180,1,"\xB0"],palms:["Palm trees",0,16,1,""],palmHeight:["Trunk height",.5,1.5,.01,"\xD7"],palmLean:["Lean toward pool",-1,1,.01,""],fungi:["Mushrooms",0,80,1,""],fungusSize:["Alien scale",.25,3,.01,"\xD7"],alienHue:["Pigment hue",0,360,1,"\xB0"],bioGlow:["Bioluminescence",0,3,.01,"\xD7"],tendrils:["Tendrils",0,50,1,""],spores:["Spore clouds",0,100,1,"%"],riverWidth:["Channel width",1,8,.1,"m"],riverDepth:["Channel depth",.1,2,.01,"m"],riverVelocity:["River speed",0,8,.01,"m/s"],riverTurbulence:["River turbulence",0,2.5,.01,"\xD7"],riverChop:["River chop",0,3,.01,"\xD7"],riverFoam:["River foam",0,200,1,"%"],riverGrade:["River slope",0,.14,.001,"m/m"],riverRiffles:["Riffle height",0,1,.01,""],riverShear:["Bank drag",0,1,.01,""],riverSilt:["Suspended silt",0,1,.01,""],riverSpeed:["Feed velocity",0,2.5,.01,"\xD7"],meander:["Meander",-3,3,.01,"m"],rapids:["Rapids",0,1,.01,""],riverLength:["Channel length",4,20,.1,"m"],demoMix:["Mix",0,1,.01,""],demoRate:["Phase speed",-3,3,.01,"\xD7"],demoScale:["Effect scale",.3,4,.01,"\xD7"],demoFolds:["Radial folds",2,16,1,""],fStop:["Aperture \xB7 f-number",.7,22,.1,""],blades:["Iris blades",3,14,1,""],irisAngle:["Iris rotation",-180,180,1,"\xB0"],roundIris:["Blade rounding",0,1,.01,""],stretchLens:["Anamorphic squeeze",.5,2.5,.01,"\xD7"],tiltFocus:["Focus tilt",-20,20,.1,"m"],focusPull:["Focus sweep",0,12,.1,"m"],pullRate:["Rack focus rate",.01,1,.01,"Hz"],sensor:["Sensor height",8,52,.1,"mm"],airTemp:["Air temperature",-55,35,.5,"\xB0C"],iceHours:["Cold exposure",0,240,1,"h"],iceGrowth:["Time lapse",0,6,.01,"h/s"],iceGrain:["Crystal scale",.25,4,.01,"\xD7"],iceFissure:["Ice fractures",0,2,.01,"\xD7"],iceScatter:["Blue ice depth",0,2,.01,"\xD7"],iceGlaze:["Pool ice",0,1,.01,""],iceRidge:["Icicle radius",.25,2.5,.01,"\xD7"],iceVeins:["Trapped air",0,1,.01,""],iceDrip:["Drip rate",0,2,.01,"\xD7"],earthClouds:["Cloud cover",0,1,.01,""],earthLongitude:["Central meridian",-180,180,1,"\xB0"],earthTilt:["North pole tilt",-70,70,1,"\xB0"],flameRadius:["Burn radius",.12,.85,.01,"m"],flameSpeed:["Convection",.05,2.5,.01,"\xD7"],fireCurl:["Flame curl",0,2,.01,"\xD7"],fireDensity:["Optical density",.15,3,.01,"\xD7"],sparkSpeed:["Spark launch",.1,3,.01,"\xD7"],sparkDrag:["Spark drag",.2,4,.01,"/s"],smokeLift:["Smoke lift",.1,3,.01,"\xD7"],coalGlow:["Coal glow",0,3,.01,"\xD7"],skyYaw:["Sky rotation",-180,180,.1,"\xB0"],skyRise:["Horizon shift",-.5,.5,.01,""],skyPower:["Sky brightness",.05,4,.01,"\xD7"],skyDrift:["Sky drift",-6,6,.01,"\xB0/s"],turbulence:["Jet turbulence",0,2.5,.01,"\xD7"],plunge:["Impact impulse",0,3,.01,"\xD7"],chop:["Surface chop",0,3,.01,"\xD7"],foamLife:["Foam lifetime",.1,5,.01,"s"],filmNm:["Oil film",60,1600,1,"nm"],oilShine:["Iridescence",0,3,.01,"\xD7"],necking:["Thread stretch",0,4,.01,"\xD7"],resinBubbles:["Trapped bubbles",0,3,.01,"\xD7"],monumentHeight:["Pyramid height",.6,1.6,.01,"\xD7"],monumentSpacing:["Pyramid spacing",.6,1.6,.01,"\xD7"],tiers:["Stone courses",8,96,1,""],caveHeight:["Vault clearance",.8,1.55,.01,"\xD7"],dropMin:["Fine radius",.1,10,.1,"mm"],dropMax:["Coarse radius",10,65,.1,"mm"],dropBias:["Size exponent",.2,8,.05,""],stackHeight:["Chimney height",.55,1.55,.01,"\xD7"],windows:["Turbine hall lights",0,4,.01,"\xD7"],timeScale:["Time scale",.05,2,.01,"\xD7"],tempo:["Tempo",30,220,1,"BPM"],...Yc,planet:["Planet radius",0,32,.1,"\xB0"],longitude:["Planet azimuth",-180,180,1,"\xB0"],latitude:["Planet elevation",-75,89,1,"\xB0"],orbitSpeed:["Orbit rate",-10,10,.01,"\xB0/s"],rotation:["Spin",-20,20,.1,"\xB0/s"],rings:["Ring opacity",0,1,.01,""],ringTilt:["Ring tilt",-85,85,1,"\xB0"],planetPhase:["Sun angle",-180,180,1,"\xB0"],moon:["Moon radius",0,20,.1,"\xB0"],moonX:["Moon azimuth",-180,180,1,"\xB0"],moonY:["Moon elevation",-75,89,1,"\xB0"],moonPhase:["Lunar phase",-180,180,1,"\xB0"],moonSpeed:["Lunar orbit",-10,10,.01,"\xB0/s"],stars:["Star brightness",0,4,.01,"\xD7"],craters:["Crater depth",0,2,.01,"\xD7"],haze:["Atmosphere",0,2,.01,"\xD7"],boltRate:["Strike interval",1,30,.1,"s"],flashDuration:["Afterglow",.1,1,.01,"s"],branches:["Fork count",0,12,1,""],boltWidth:["Channel width",.1,4,.01,"\xD7"],boltReach:["Fork length",.1,3,.01,"\xD7"],boltX:["Strike position",-8,8,.1,"m"],boltSpread:["Wander",0,7,.1,"m"],boltColor:["Blue shift",0,1,.01,""],sheetGlow:["Sky flash",0,2,.01,"\xD7"],chainLinks:["Chain links",2,8,1,""],temperature:["Bath temperature",-200,220,.5,"\xB0C"],boilingPoint:["Boiling point",-190,200,.5,"\xB0C"],ventCount:["Active vents",1,48,1,""],ventSpread:["Vent spread",.25,2,.01,"\xD7"],ventZ:["Vent center",-1,14,.1,"m"],bubble:["Bubble radius",.02,.45,.005,"m"],boilRate:["Bubble frequency",.1,4,.01,"\xD7"],boilKick:["Ejection speed",0,3,.01,"\xD7"],vapor:["Vapor density",0,2,.01,"\xD7"],clay:["Clay solids",0,1,.01,""],mineral:["Mineral deposits",0,1,.01,""],iso:["Film ISO",25,6400,25,""],grainSize:["Grain size",.5,8,.05,"px"],grainColor:["Color noise",0,1,.01,""],filmRate:["Film cadence",1,60,1,"fps"],contrast:["Contrast",.25,2,.01,"\xD7"],halation:["Halation",0,2,.01,""],filmMix:["Stock strength",0,1,.01,""],glitch:["Data corruption",0,1,.01,""],tear:["Horizontal tear",0,1,.01,""],split:["Channel split",0,100,1,"px"],blockLoss:["Block loss",0,1,.01,""],scramble:["Glitch speed",0,30,.1,"Hz"],rasterLines:["Raster height",120,540,1,"px"],vertexSnap:["Vertex snap",0,1,.01,""],dither:["Ordered dithering",0,2,.01,"\xD7"],gilding:["Weathered gold",0,2,.01,"\xD7"],veil:["Ground haze",0,2,.01,"\xD7"],glitchSeed:["Bash seed",0,999,1,""],detailGain:["Fractal strength",0,1,.01,""],detailScale:["Fractal scale",.1,8,.05,"\xD7"],detailDrift:["Fractal drift",0,1,.005,"\xD7"],detailLayers:["Octaves",1,7,1,""],birds:["Flock size",0,32,1,""],spacing:["Spacing",.35,3,.05,"\xD7"],flight:["Flight speed",0,3,.01,"\xD7"],altitude:["Altitude",1,10,.1,"m"],wingbeat:["Wingbeat",0,3,.01,"\xD7"],plumage:["Plumage saturation",0,2,.01,"\xD7"],flockWidth:["Flock spread",.2,3,.01,"\xD7"],macawSize:["Macaw size",.4,2,.01,"\xD7"],birdGlow:["Feather highlights",0,4,.01,"\xD7"],magmaHeat:["Lava heat",.1,3,.01,"\xD7"],crust:["Cooling crust",0,1,.01,""],sugar:["Sugar concentration",0,1,.01,""],foreground:["Foreground leaves",0,1,.01,""],bokeh:["Bokeh highlights",0,2,.01,"\xD7"],filterMix:["Filter strength",0,1,.01,""],pixel:["Pixel block",1,18,1,"px"],highlights:["HDR headroom",1,5,.05,"\xD7"],basin:["Pool span",24,60,1,"m"],opening:["Bank opening",.8,3,.05,"\xD7"],depth:["Basin depth",.8,7,.1,"m"],bankStart:["Start of widening",0,8,.1,"m"],shoreFoam:["Shore foam",0,3,.01,"\xD7"],clearWater:["Clarity",.25,4,.05,"\xD7"],wake:["Wake strength",0,3,.01,"\xD7"],skipMist:["Stone spray",0,3,.01,"\xD7"],splashSize:["Splash droplet size",.1,2,.01,"\xD7"],crown:["Splash crown",0,2,.01,"\xD7"],swell:["Surface swell",0,3,.01,"\xD7"],glass:["Surface gloss",0,2,.01,"\xD7"],caustics:["Caustic light",0,3,.01,"\xD7"],current:["Current",-2,2,.01,"m/s"],intro:["Entry sway",0,3,.01,"\xD7"],settle:["Settle time",.5,20,.1,"s"],breath:["Continuous sway",0,3,.01,"\xD7"],breathPeriod:["Sway period",1,40,.1,"s"],panArc:["Drift arc",0,45,.1,"\xB0"],tiltArc:["Drift pitch",0,16,.1,"\xB0"],rollArc:["Sway roll",0,8,.01,"\xB0"],push:["Dolly distance",0,.45,.01,"\xD7"],crane:["Crane lift",0,65,1,"\xB0"],zoomRise:["Wide view lift",0,65,1,"\xB0"],breeze:["Sway speed",0,4,.01,"\xD7"],bearing:["Wind bearing",-180,180,1,"\xB0"],gust:["Gust strength",0,2,.01,"\xD7"],gustPeriod:["Gust period",.5,36,.1,"s"],flutter:["Leaf flutter",0,2,.01,"\xD7"],windScale:["Gust width",.2,25,.1,"m"],fernFlex:["Fern bend",0,3,.01,"\xD7"],grassFlex:["Grass bend",0,3,.01,"\xD7"],hempFlex:["Hemp bend",0,3,.01,"\xD7"],leafSpeed:["Leaf fall speed",0,4,.01,"\xD7"],twirl:["Leaf spin",0,4,.01,"\xD7"],swirl:["Leaf wander",0,4,.01,"\xD7"],mistDrift:["Mist drift",0,3,.01,"\xD7"],eddies:["Eddy speed",0,4,.01,"\xD7"],pi:["Experimental \u03C0",0,12,1e-4,""],folds:["Symmetry order",1,18,1,""],rate:["Cycle speed",-3,3,.01,"\xD7"],amplitude:["Deformation",0,2,.01,"\xD7"],frequency:["Frequency",.1,6,.01,"\xD7"],fluidity:["Fluidity",.1,2,.01,"\xD7"],lip:["Lip width",.2,1.7,.01,"\xD7"],reach:["Lip projection",.3,2,.01,"\xD7"],breakup:["Breakup",0,2,.01,"\xD7"],attack:["Attack",.05,4,.05,"s"],hold:["Sustain",0,5,.05,"s"],decay:["Decay",.05,5,.05,"s"],pulse:["Envelope depth",0,100,1,"%"],beads:["Drop size",.25,3,.05,"\xD7"],stretch:["Drop stretch",0,3,.05,"\xD7"],variance:["Shape variation",0,100,1,"%"],freeze:["Frozen fraction",0,100,1,"%"],icicles:["Icicle length",0,3,.05,"\xD7"],frost:["Frost",0,100,1,"%"],translucency:["Ice transparency",0,100,1,"%"],rain:["Intensity",0,100,1,"%"],slant:["Side drift",-18,18,.1,"m/s"],fallSpeed:["Fall speed",.1,3,.05,"\xD7"],flakes:["Particle size",.25,3,.05,"\xD7"],fluff:["Fluffiness",0,100,1,"%"],lightning:["Lightning",0,100,1,"%"],sunlight:["Light intensity",0,2.5,.05,"\xD7"],firePower:["Firelight",0,5,.05,"\xD7"],flame:["Flame height",.3,3,.05,"m"],warmth:["Flame temperature",1100,3200,50,"K"],flicker:["Flicker",0,100,1,"%"],embers:["Sparks",0,100,1,"%"],smoke:["Wood smoke",0,100,1,"%"],steam:["Steam",0,200,1,"%"],radius:["Object radius",.09,.58,.01,"m"],dropHeight:["Release height",.4,7,.1,"m"],bounce:["Restitution",0,1,.01,""],waveK:["Wave number k",.3,14,.05,"rad/m"],phase:["Phase offset",-3.14,3.14,.01,"rad"],harmonic:["Harmonics",0,2,.01,"\xD7"],chaos:["Spatial modulation",0,3,.05,"\xD7"],damping:["Wave damping",.1,3,.05,"\xD7"],shrubs:["Shrub density",0,100,1,"%"],grass:["Silver grass",0,100,1,"%"],hemp:["Hemp density",0,100,1,"%"],hempHeight:["Hemp height",.3,2.4,.05,"\xD7"],hempLeaf:["Leaf spread",.3,2,.05,"\xD7"],sway:["Wind sway",0,2,.05,"\xD7"],leafFall:["Drifting leaves",0,100,1,"%"],autumn:["Autumn color",0,100,1,"%"],roll:["Camera roll",-180,180,1,"\xB0"],focus:["Focus distance",.5,35,.1,"m"],aperture:["Lens blur",0,100,1,"%"],drift:["Camera speed",.05,2,.05,"\xD7"],smoothing:["Camera easing",0,.8,.01,"s"],grain:["Film grain",0,100,1,"%"],textureScale:["Texture scale",.4,3,.05,"\xD7"],flow:["Flow rate",0,24,.1,"m\xB3/s"],viscosity:["Viscosity",.1,2e4,.1,"mPa\xB7s"],tension:["Surface tension",1,500,1,"mN/m"],ripple:["Ripple strength",0,200,1,"%"],travel:["Wave travel",.25,2,.05,"\xD7"],vibrance:["Vibrance",0,200,1,"%"],foam:["Foam",0,200,1,"%"],spray:["Spray",0,200,1,"%"],ior:["Refraction index",1,2.5,.001,""],density:["Density",100,15e3,1,"kg/m\xB3"],absorption:["Absorption",0,4,.01,"/m"],gravity:["Gravity",.5,25,.01,"m/s\xB2"],wind:["Crosswind",-4,4,.1,"m/s"],wetness:["Wetness",0,100,1,"%"],sun:["Sun azimuth",-90,90,1,"\xB0"],elevation:["Sun elevation",4,80,1,"\xB0"],mist:["Mist density",0,200,1,"%"],exposure:["Exposure",-6,2,.05,"EV"],bloom:["Bloom",0,200,1,"%"],shafts:["Light shafts",0,200,1,"%"],reflection:["Reflections",0,150,1,"%"],normal:["Micro normals",0,200,1,"%"],force:["Throw speed",2,24,.1,"m/s"],spin:["Stone spin",0,60,1,"rev/s"],buoyancy:["Buoyancy",.1,3,.05,"\xD7"],warp:["Space curvature",0,2,.01,""],fov:["Field of view",25,95,1,"\xB0"],discharge:["Pour rate",.1,3,.1,"\xD7"]};function Ae(o){let{viscosity:e,tension:t,ior:i,density:n,absorption:s}=Wc[o];return{liquid:o,viscosity:e,tension:t,ior:i,density:n,absorption:s}}var $c={...Kc,...Ae("Water"),look:"Ultra photorealistic",region:"Cedar ravine",weather:"Clear",ball:"Cork",path:"Manual",fire:!1,inverted:!1,bars:!1,fluidity:1,lip:1.05,reach:1,breakup:1.09,attack:.6,hold:1.45,decay:1.15,pulse:16,beads:1,stretch:1.1,variance:74,freeze:0,icicles:1,frost:0,translucency:36,rain:58,slant:1.5,fallSpeed:1,flakes:1,fluff:65,lightning:0,sunlight:1,firePower:1.65,flame:1.5,warmth:1750,flicker:72,embers:64,smoke:36,steam:105,radius:.21,dropHeight:1.6,bounce:.76,waveK:2.55,phase:0,harmonic:.2,chaos:0,damping:1,shrubs:88,grass:45,hemp:27,hempHeight:1,hempLeaf:1,sway:.85,leafFall:11,autumn:9,roll:0,focus:14,aperture:11,drift:.4,smoothing:.12,grain:0,textureScale:1,flow:10.5,ripple:82,travel:1,vibrance:96,foam:85,spray:85,gravity:9.81,wind:.3,wetness:85,sun:-35,elevation:38,mist:49,exposure:-.25,bloom:33,shafts:64,reflection:100,normal:108,force:12,spin:25,buoyancy:1,warp:1,fov:48,discharge:1,bed:"Mossy basalt",space:"Gorge",sky:"Sunlight",size:"Auto",quality:"High",model:"Physical",aa:!0,trace:!0,ao:!0,shadows:!0,foliage:!0},fi=[{name:"Hidden Sanctuary",description:"Forest light \xB7 Ferns and mist",options:{}},{name:"Golden Hour",description:"Clear water \xB7 Copper sunset",options:{sky:"Sunset",region:"Open highlands",elevation:14,sun:-26,autumn:82,grass:95,leafFall:35,vibrance:97,exposure:-.4,wind:1.1}},{name:"Ember Grotto",description:"Cave fire \xB7 Blue hour",options:{region:"Cavern",fire:!0,sky:"Moonlight",mist:33,shafts:42,foliage:!1,flow:6.7,flame:1.85,firePower:2.45,sunlight:.42,bloom:62}},{name:"First Snow",description:"Frosted basalt \xB7 Soft snow",options:{region:"Basalt needles",weather:"Snow",rain:34,freeze:52,iceGlaze:.62,iceScatter:.9,iceGrain:.78,icicles:1.63,iceRidge:1.23,turbulence:.58,breakup:1.14,backdrop:"Snowy park",skyPower:.74,frost:75,fluff:95,bed:"Glacial ice",leafFall:0,hemp:0,autumn:0,sky:"Sunlight",sunlight:.74,wind:-1.3,mist:76}},{name:"Jade Monsoon",description:"Bamboo \xB7 Driving rain",options:{region:"Bamboo grove",weather:"Sideways rain",wind:2.7,slant:10,rain:89,lightning:36,mist:90,sunlight:.52,wetness:100,flow:18,autumn:0,hemp:72,leafFall:30}},{name:"Red Maple Pass",description:"Autumn \xB7 Crimson canopy",options:{region:"Sea arch",autumn:100,wind:-1.7,sway:1.3,leafFall:79,grass:95,sky:"Sunset",sun:-12,elevation:24,flow:9.6,shafts:143}},{name:"Ice Cathedral",description:"Frozen falls \xB7 Blizzard",options:{region:"Sea arch",weather:"Blizzard",slant:9,freeze:100,frost:84,icicles:2.26,iceGlaze:.96,iceScatter:1.11,iceFissure:1.22,rain:26,foliage:!1,bed:"Glacial ice",sky:"Moonlight",mist:85,fov:43,iceRidge:1.12,keyX:-1.8,keyZ:.6,keyHue:184,keyColor:.8,keyPower:9,keyCone:45,keyAzimuth:22}},{name:"Lantern Hollow",description:"Rock arch \xB7 Fire in the rain",options:{region:"Sea arch",fire:!0,sky:"Moonlight",weather:"Drizzle",flame:1.6,rain:36,bloom:48,leafFall:6}},{name:"Silver Meadow",description:"Highlands \xB7 Hemp and reeds",options:{region:"Open highlands",hemp:100,hempHeight:1.16,hempLeaf:1.45,autumn:3,grass:100,wind:1.7,sway:1.2,look:"Photorealistic"}},{name:"Hailstone",description:"Black pillars \xB7 Electric storm",options:{region:"Basalt needles",bed:"Obsidian",sky:"Moonlight",weather:"Hail",lightning:87,rain:80,flow:17,foliage:!1}},{name:"Sunken Keep",description:"Old stone \xB7 Medieval",options:{look:"Medieval",region:"Sea arch",fire:!0,bed:"Sandstone",sky:"Sunset",vibrance:76}},{name:"Emerald Falls",description:"Original ravine \xB7 Retro",options:{look:"Retro",shrubs:0,grass:0,hemp:0,leafFall:0,autumn:0,aperture:0,pulse:0}},{name:"Last Light",description:"Widescreen \xB7 35 mm film",options:{look:"Film",bars:!0,sky:"Sunset",grain:46,region:"Bamboo grove",sun:-32,aperture:31,path:"Drift"}},{name:"White Ribbon",description:"Pearlescent glue \xB7 Long strands",options:{...Ae("Elmer\u2019s Glue"),region:"Basalt needles",stretch:2.8,fluidity:.6,lip:.72,foam:25,flow:8,breakup:.41}},{name:"Infinite Fold",description:"M\xF6bius strip \xB7 Pulse train",options:{space:"M\xF6bius strip",region:"Open highlands",pulse:96,chaos:1.2,warp:1.25,sky:"Nebula",waveK:6}},{name:"Saddle of Stars",description:"Curved pool \xB7 Harmonic waves",options:{space:"Saddle",region:"Basalt needles",bed:"Chrome",sky:"Nebula",harmonic:1.9,warp:1.8,flow:8,gravity:3}},{name:"Amber Thread",description:"Honey \xB7 Sandstone",options:{...Ae("Honey"),bed:"Sandstone",region:"Open highlands",foam:22,flow:7,lip:.53}},{name:"Lunar Tide",description:"Low gravity \xB7 Ice and starlight",options:{bed:"Glacial ice",sky:"Moonlight",space:"Orbit",gravity:1.62,flow:7,wind:1.3,foliage:!1}},{name:"Mercury Loop",description:"Liquid metal \xB7 Klein bottle",options:{...Ae("Liquid metal"),bed:"Chrome",space:"Klein bottle",sky:"Nebula",foliage:!1,foam:18,gravity:4,warp:1.45}},{name:"Event Horizon",description:"Plasma \xB7 Twisted spacetime",options:{...Ae("Plasma"),bed:"Obsidian",space:"Vortex",sky:"Nebula",gravity:6,bloom:90,foliage:!1,warp:1.2}},{name:"Caldera",description:"Molten rock \xB7 Volcanic night",options:{...Ae("Magma"),bed:"Obsidian",sky:"Moonlight",foliage:!1,foam:15,flow:16,bloom:85,mist:95}},{name:"Alien Spring",description:"Oil \xB7 Floating islands",options:{...Ae("Oil"),space:"Orbit",sky:"Nebula",gravity:3.1,travel:1.8,vibrance:155,oilShine:1.58,opening:1.9,keyX:-2.4,keyY:4.2,keyZ:.6,keyHue:159,keyColor:.82,keyPower:13.2,keyAzimuth:24}},{name:"Macaw Crossing",description:"Scarlet and blue \xB7 Rainforest",options:{birds:8,altitude:4,flight:.73,plumage:1.17,birdGlow:1.4,region:"Bamboo grove",sway:.82,breath:.21,aperture:18,focus:12}},{name:"Cherry Rush",description:"Kool-Aid \xB7 Thin and sugary",options:{...Ae("Kool-Aid"),sugar:.76,flow:14,foam:28,region:"Open highlands",birds:4}},{name:"Obsidian Forge",description:"Lava \xB7 Cooling basalt",options:{...Ae("Magma"),bed:"Obsidian",region:"Cavern",sky:"Moonlight",foliage:!1,crust:.86,magmaHeat:.91,spray:2,mist:3,caveHeight:1.23,opening:2.2,flow:8.7,fluidity:.45,breakup:.6,foreground:0,aperture:0,bloom:28,foam:0,exposure:-.73,keyPower:11,keyHue:23,keyColor:.89,keyX:-2.8,keyY:2.8,keyZ:1,fillPower:6,fillHue:216,fillColor:.78,ambient:1.65,skyPower:1.15,ash:240,ashLight:.56,ashSize:8,ashFlutter:1.6}},{name:"Through the Ferns",description:"Foreground \xB7 Soft focus",options:{fov:39,opening:.9,shrubs:100,leafSize:1.25,aperture:50,bokeh:1.15,foreground:1,focus:14.5,roll:-2,path:"Drift",panArc:5,drift:.2,breath:.31}},{name:"Quiet Current",description:"Motion \xB7 Barely there",options:{sky:"Moonlight",fov:61,opening:1.75,bankStart:1.8,foreground:0,vibrance:82,exposure:.25,sunlight:.94,ambient:1.28,intro:.43,breath:.31,breeze:.4,sway:.57,flow:7.2,ripple:56,breathPeriod:13}},{name:"Wind Through Reeds",description:"Motion \xB7 Rolling gusts",options:{region:"Open highlands",grass:100,grassFlex:1.55,wind:1.33,gust:1.3,gustPeriod:6,breath:.63,leafFall:52}},{name:"Hemp Garden",description:"Motion \xB7 Hemp close-up",options:{region:"Open highlands",hemp:100,hempHeight:1.26,hempLeaf:1.23,grass:14,shrubs:12,hempFlex:1.08,aperture:28,focus:7,fov:54,breath:.4,panArc:2.1,tiltArc:1.1,path:"Drift",drift:.18}},{name:"Rain in Stillness",description:"Motion \xB7 Slow dolly",options:{weather:"Drizzle",rain:48,region:"Bamboo grove",path:"Dolly",drift:.11,push:.09,fov:50,intro:.5,sunlight:.72}},{name:"Helical Spring",description:"Math \xB7 Double helix",options:{pattern:"Helix",folds:2,amplitude:1.38,region:"Basalt needles",flow:6,frequency:1.4}},{name:"The Gorge Breathes",description:"Math \xB7 Expanding ravine",options:{pattern:"Breathing",rate:.09,amplitude:.63,breath:.5,region:"Sea arch",sky:"Sunset"}},{name:"Lissajous Falls",description:"Math \xB7 Two oscillators",options:{pattern:"Lissajous",amplitude:1.3,folds:3,rate:.17,sky:"Moonlight",region:"Cavern",fire:!0}},{name:"Liquid Mandala",description:"Math \xB7 Radial symmetry",options:{pattern:"Kaleidoscope",folds:8,amplitude:1.4,rate:.16,bed:"Chrome",sky:"Nebula",...Ae("Liquid metal")}},{name:"\u03C0 = 4",description:"Math \xB7 Altered cycles",options:{pi:4,pattern:"Ripple tunnel",rate:.44,amplitude:1.1,phase:1.6,chaos:1.2,region:"Sea arch"}},{name:"Paper Canyon",description:"Math \xB7 Folded rock",options:{pattern:"Origami",look:"Medieval",folioHue:-72,folioInk:1.2,folioPaper:.91,folioGold:.36,folioBorder:.22,folds:6,amplitude:1.6,region:"Open highlands",bed:"Sandstone"}},{name:"Negative Time",description:"Math \xB7 Reverse phase",options:{rate:-.55,pattern:"Ripple tunnel",space:"Saddle",warp:1,region:"Basalt needles",harmonic:1.8,...Ae("Plasma")}},{name:"Strange Attractor",description:"Math \xB7 Nested spirals",options:{pi:5.8284,pattern:"Helix",region:"Open highlands",foliage:!1,exposure:.38,space:"Vortex",warp:1.38,frequency:1.24,rate:-.2,sky:"Nebula",harmonic:1.67,chaos:2.2}},{name:"The Sunken Forum",description:"Ancient ruins \xB7 Travertine",options:{region:"Ancient ruins",bed:"Sandstone",sun:-44,elevation:29,birds:3,foreground:.3}},{name:"Temple of Tides",description:"Ancient ruins \xB7 Blue hour",options:{region:"Ancient ruins",sky:"Moonlight",fov:56,intro:.23,zoomRise:10,moon:4.5,moonX:-25,moonY:16,planet:9,longitude:23,planetType:"Ocean",rings:0,fire:!0}},{name:"Periapsis",description:"Outer space \xB7 Rings of ice",options:{region:"Outer space",sky:"Nebula",fov:59,intro:.2,zoomRise:9,planet:13,longitude:12,latitude:13,moon:4.1,moonX:-18,moonType:"Ice",bed:"Obsidian",foliage:!1,gravity:2.9,orbitSpeed:.32,stars:1.6,mist:3}},{name:"Lunar Falls",description:"Moon \xB7 Earthrise at 1.62 m/s\xB2",options:{region:"Lunar surface",sky:"Sunlight",planetType:"Earth",planet:6.55,fov:52,intro:.23,zoomRise:10,longitude:17,latitude:14.9,ringTilt:-15,planetPhase:-33,rotation:.32,earthClouds:.43,stars:.46,rings:0,moon:0,gravity:1.62,foliage:!1,craters:1.52,wind:0,mist:0,haze:0,sun:-67,elevation:25,shafts:0,flow:6.6}},{name:"Nix \u2022 Methane Sea",description:"Frozen moon \xB7 Liquid methane",options:{...Ae("Methane"),region:"Frozen moon",sky:"Moonlight",bed:"Glacial ice",planet:18,longitude:-21,latitude:14,ringTilt:22,planetPhase:62,moon:3,moonX:16,moonY:18,moonType:"Ember",fov:53,intro:.28,zoomRise:10,keyX:-2.5,keyY:4.5,keyZ:.8,keyHue:186,keyColor:.68,keyPower:14,keyAzimuth:24,gravity:16.5,foliage:!1,temperature:-170,boilingPoint:-161.5,freeze:26,frost:72,haze:1.3,weather:"Snow",rain:17,sunlight:1.55,wind:1.3,flow:14}},{name:"Boiling Mud Flats",description:"Geothermal \xB7 Bursting clay domes",options:{...Ae("Mud"),region:"Mud flats",foliage:!1,bed:"Sandstone",flow:0,temperature:124,boilingPoint:101,bubble:.39,boilRate:.68,ventCount:42,ventZ:4.6,vapor:.22,fov:40,wetness:86,sun:51,elevation:29,contrast:1.1,foam:12,ripple:39,mist:24,swell:.15,glass:.73,wind:-.45}},{name:"Hot Springs",description:"Water \xB7 Mineral vents",options:{temperature:109,ventCount:38,bubble:.14,vapor:1.28,flow:4,weather:"Drizzle",rain:10,wind:.42}},{name:"Florida Electric",description:"Lightning \xB7 Tropical downpour",options:{weather:"Sideways rain",sky:"Moonlight",boltType:"Florida",boltRate:3.1,lightning:83,branches:9,rain:85,wind:1.4,slant:4.3,region:"Open highlands"}},{name:"Chain Reaction",description:"Lightning \xB7 Arc across ruins",options:{region:"Ancient ruins",boltType:"Chain",boltRate:3.1,lightning:95,chainLinks:6,sky:"Moonlight",weather:"Rain",rain:36}},{name:"Thunderhead",description:"Lightning \xB7 Sheet glow",options:{region:"Sea arch",boltType:"Sheet",lightning:92,sky:"Moonlight",weather:"Rain",rain:55,sheetGlow:1.25}},{name:"Neon Negative",description:"CineStill \xB7 Damaged transmission",options:{stock:"CineStill 800T",iso:800,exposure:-2.45,halation:1.2,grain:39,glitch:.42,filter:"VHS",sky:"Moonlight",fire:!0,region:"Cavern"}},...Kr],jc=["Ambient drift","Falls","High tides","Drones","Deep current","Rain glass","Ambient drift","Tape dub","Drones","Deep current","Rain glass"];for(let[o,{name:e,description:t,scene:i,options:n}]of an.entries()){let s=fi.find(r=>r.name===i);if(!s)throw Error("Unknown quest scene "+i);fi.push({name:e,description:t,options:{...s.options,...me[jc[o]],...n}})}fi.push(...rn.map(({name:o,description:e,options:t})=>({name:o,description:e,options:t})));fi.push(...sn.map(({name:o,description:e,options:t})=>({name:o,description:e,options:t})));fi.push(...[...tn,...en,...$i,...ji,...Qi.flatMap(({scenes:o})=>o)].map(({name:o,description:e,options:t})=>({name:o,description:e,options:t})));var j1=1/120;var ms=24,pi=6.4;var Te=256,hn=class{heights=new Float32Array(Te*Te);dx;origin;constructor(e,t,i=ms,n=2.4){this.dx=i/Te,this.origin=ms/2/this.dx,this.heights.fill(-n),this.add(e,t)}add(e,t){for(let i=0;i<t*8;i+=24){let n=e[i+6];if(n!==0&&n!==4)continue;let s=e[i]/this.dx+Te/2,r=e[i+1],l=e[i+2]/this.dx+this.origin,c=e[i+8]/this.dx+Te/2,a=e[i+9],h=e[i+10]/this.dx+this.origin,p=e[i+16]/this.dx+Te/2,u=e[i+17],d=e[i+18]/this.dx+this.origin,f=Math.max(0,Math.ceil(Math.min(s,c,p))),m=Math.min(Te-1,Math.max(s,c,p)),b=Math.max(0,Math.ceil(Math.min(l,h,d))),_=Math.min(Te-1,Math.max(l,h,d)),g=(c-s)*(d-l)-(h-l)*(p-s);if(!(Math.abs(g)<1e-8))for(let y=b;y<=_;y++)for(let v=f;v<=m;v++){let x=((v-s)*(d-l)-(y-l)*(p-s))/g,T=((c-s)*(y-l)-(h-l)*(v-s))/g;if(x<0||T<0||x+T>1)continue;let P=y*Te+v;this.heights[P]=Math.max(this.heights[P],r+x*(a-r)+T*(u-r))}}}at(e,t){let i=Math.round(e/this.dx)+Te/2,n=Math.round(t/this.dx+this.origin);return i<0||n<0||i>=Te||n>=Te?-2.4:this.heights[i+n*Te]}normal(e,t){return new k(this.at(e-this.dx,t)-this.at(e+this.dx,t),2*this.dx,this.at(e,t-this.dx)-this.at(e,t+this.dx)).normalize()}};function Qr(o,e,t){let i=o.waterfallShape==="Multnomah";if(!i&&o.waterfallShape!=="Latourell")return;let n=-.72,{cos:s,sin:r,PI:l}=Math;function c(u,d,f,m,b,_=0){e(u,d,f,_,b),e(u,f,m,_,b)}function a(u,d,f,m,b){let _=t?3:9,g=(y,v)=>{let x=y/_,T=v%6*l/3+.18*s(b),P=m*(1+.07*r(b+y*5)+.05*r(T*2+b));return[u+P*s(T)+.036*r(b+x*5)+.06*(u-n)*x,-.7+x*(f+.7)+.034*r(T+b),d+P*r(T)+.052*r(x*7+b)]};for(let y=0;y<6;y++){for(let v=0;v<_;v++)c(g(v,y),g(v+1,y),g(v+1,y+1),g(v,y+1),.84+.16*s(b+v*.8));e(g(_,y+1),g(_,y),[u+.06*(u-n),f,d],0,1.12)}}for(let u=-18;u<=18;u++){let d=u*.26,f=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=r(u*52.8),b=6.1+.18*m+f*(1.16+.98*s(u*.93));if(a(n+d,-3+.23*r(d*3.7),b,.21,u*11.4),!i){let _=.44+.23*m+f*(2.53+1.59*s(d*2.17));a(n+d,-2.58+.13*m,_,.22,u*3.47)}}if(!i)return;for(let u=-10;u<=10;u++){let d=u*.32,f=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+f*(1+.48*s(u*2));for(let b=0;b<3;b++)a(n+d,-2.67+b*.48+f*.24,m,.36,u*7+b);f>.45&&a(n+d,-.78,m+.13,.45,u)}function h(u,d,f,m,b,_,g=0){let y=[n+u,f,b],v=[n+d,f+g,b],x=[n+d,m+g,b],T=[n+u,m,b],P=([F,I])=>[F,I,b-_];c(y,v,x,T,1.46,6),c(P(T),P(x),P(v),P(y),1.33,6);for(let[F,I]of[[y,T],[T,x],[x,v],[v,y]])c(F,I,P(I),P(F),1.33,6)}let p=u=>2.24-.26*u*u;for(let u=-20;u<20;u++){let d=u/10;h(d,d+.1,p(d),p(d)+.14,-.46,.38,p(d+.1)-p(d))}h(-2.92,2.92,2.38,2.48,-.44,.42);for(let u of[-.44,-.81]){h(-2.92,2.92,2.67,2.71,u,.05);for(let d=-13;d<=13;d++){let f=d*.216;h(f-.019,f+.019,2.48,2.68,u,.05),d%2===0&&Math.abs(d)<10&&h(f-.036,f+.036,p(f)+.09,2.39,u-.03,.06)}}}var{sin:xe,cos:Ee,PI:ea}=Math;function ta(o,e,t){let i=o.region==="Cavern",n=o.shelter==="Deep cave"||i&&o.shelter==="Landscape",s=n||o.shelter==="Rock shelter";if(!i&&!s)return;function r(u,d,f,m){let b=Array.from({length:u+1},(_,g)=>f(g/u,0));for(let _=1;_<=d;_++){let g=b.map((y,v)=>f(v/u,_/d));for(let y=0;y<u;y++)e(b[y],g[y],b[y+1],6,m),e(b[y+1],g[y],g[y+1],6,m);b=g}}if(i){let u=t?54:104,d=t?42:82,f=(m,b,_)=>{let g=ea*m,y=-4.4+b*14.1+xe(g*5.4)*.51+Ee(g*13+b*8)*.11,v=.42*Ee(9*g+.21*y)+.19*xe(g*24+y*.77)+.09*Ee(41*g-1.8*y),x=.43*xe(y*1.47+4*g)+.18*Ee(y*2.62-11*g)+.09*xe(y*4.3+29*g),T=v+x,P=6.74+.45*xe(b*7)+T*.61+_*2.5,F=9.25*o.caveHeight+1.24+.49*Ee(8*b)+T+.23*xe(13*b+6*g)+_*2.5;return[-.52+Ee(g)*P+.21*xe(y),-1.55+xe(g)*F,y]};r(u,d,(m,b)=>f(m,b,0),.77),r(u,d,(m,b)=>f(1-m,b,1),.86),r(u,5,(m,b)=>f(1-m,0,b),.7),r(u,5,(m,b)=>f(m,1,b),.79)}if(!s)return;let{x:l,y:c,z:a}=ae,h=(u,d)=>{let f=2*d-1,m=ea*(u-.5),b=Math.sqrt(Math.max(0,1-f*f)),g=(n?2.36:2.03)*b*(1+.036*Ee(18*d)+.033*xe(34*d)),y=l-2.94+.14*Ee(9*d),v=.09*xe(21*d+4*m)+.065*Ee(47*d-9*m)+.034*xe(67*d+3*m),x=1.59+g+v,T=3.77+.35*(o.caveHeight-1)+.18*Ee(7*d)+v,P=xe(m)*(.65+.08*Ee(d*33))-.63*Math.min(0,xe(m))**2*(1-b),F=1-Ee(m);return[y+Ee(m)*x,c+T+P+F*(xe(m)>0?2.65:-1.75),a-.45+f*(n?2.26:1.96)]},p=t?22:44;r(p,t?30:64,(u,d)=>h(1-u,d),.74);for(let u of[0,1]){let d=[l-2.94,c+3.28,a-.45+(2*u-1)*(n?2.26:1.96)];for(let f=0;f<p;f++)e(d,h((f+u)/p,u),h((f+1-u)/p,u),6,.73)}}var gs=1,ce=2,Ce=3,Qc=4,un=5,ys=6;function ia(o,e){let t=-o.depth-.4,i=pi-.15,n=-.72;function s(u,d,f,m,b,_=6){e(u,d,f,_,b),e(u,f,m,_,b)}function r(u,d,f,m,b,_,g,y=m){let v=[u-d,b,y],x=[u+d,b,y],T=[u+d,b,f],P=[u-d,b,f],F=[u-d,_,m],I=[u+d,_,m],G=[u+d,_,f],X=[u-d,_,f],V=b===t?4:6;s(v,x,I,F,g,V),s(x,T,G,I,g,V),s(T,P,X,G,g,V),s(P,v,F,X,g,V),s(F,I,G,X,g,V),b!==t&&s(v,P,T,x,g)}function l(u,d,f,m,b){for(let _ of[.18,.44])r(u,d,f-.02,f+.02,m+_,m+_+.04,Ce);for(let _=0;_<=b;_++)r(u-d+2*d*_/b,.023,f-.025,f+.025,m,m+.48,Ce)}r(n,4.08,-11,-3.38,t,i,ce);for(let u of[-1,1]){let d=n+u*4.09;r(d,.51,-9,-2.86,t,7.78,ce,-1.71),r(d,.59,-8.8,-2.79,7.78,7.99,ce),r(d,.43,-5.1,-3.06,7.99,8.58,Ce),r(d,.5,-5.18,-3,8.58,8.68,ce);let f=n+u*6.26;r(f,1.67,-12,-3.94,t,6.92,ce,-2.26),r(f,1.72,-9.8,-3.81,6.92,7.12,ce),l(f,1.63,-3.92,7.12,6);for(let m=0;m<3;m++)r(f+(m-1)*1.02,.125,-4.1,-3.67,t,6.92,ce,-1.92)}let c=o.riverEnabled?8.35:7.55;for(let u=-1;u<=1;u++){let d=n+u*2.4;r(d,1.18,-4.57,-4.15,c-.52,c,Ce);for(let f=0;f<3;f++)r(d,1.15,-4.2,-4.07,c-.48+f*.18,c-.42+f*.18,ce);r(d,.25,-4.6,-3.9,c+.25,c+.48,Ce)}for(let u of[-1,1])r(n+u*1.2,.11,-8.8,-3.89,i,c,ce);r(n,4.59,-9,-3.55,c,c+.25,ce),l(n,3.62,-3.62,c+.25,13);function a(u,d,f,m,b,_){let g=d*_*.5;r(u,g,-18.6,f,m,b,gs),r(u,g+.09,-18.7,f+.21,b,b+.15,ce),r(u,g+.13,-18.8,f+.25,b+.15,b+.22,Ce);for(let y=0;y<=d;y++){let v=u-g+y*_;if(r(v,.108,f-.2,f+.17,m,b,gs),y===d)break;let x=v+_*.5,T=_*.5-.2;r(x,T+.04,f,f+.07,m+.25,b-.27,Ce),r(x,T,f+.07,f+.085,m+.31,b-.34,Qc),r(x,T+.08,f+.04,f+.19,m+.22,m+.3,ce),r(x,.025,f+.08,f+.11,m+.3,b-.32,Ce)}}let h=o.riverEnabled?8.6:7.92;o.riverEnabled||r(n,6.55,-18.6,-6.07,t,h,Ce),a(n,9,-7.6,h,10.56,1.38),a(n,7,-9.55,10.78,11.87,1.26);for(let u of[-1,1]){let d=n+u*9.65;r(d,2.7,-18.6,-7.7,t,6.74,ce,-6.35);for(let f=0;f<3;f++)r(d+u*(f*1.07-.535),.11,-8.1,-7.56,t,6.74,ce,-6.16);a(d,5,-7.74,6.74,8.94,1.07);for(let f of[!1,!0]){let y=function(v,x){let T=v*Math.PI/32,[P,F]=g[x],I=F-(x===3||x===4||x===5?v%2*.017:0);return[m+I*Math.cos(T),11.61+P,b+I*Math.sin(T)]};var p=y;let m=n+u*(f?5.61:7.54),b=f?-17.32:-10.24;r(m,1.41,b-1.5,b+1.5,t,11.23,gs),r(m,1.52,b-1.58,b+1.58,11.23,11.43,ce),r(m,1.29,b-1.31,b+1.31,11.43,11.61,Ce);for(let v=-2;v<=2;v++)r(m+v*.45,.095,b+1.5,b+1.55,9.18,10.93,Ce);let _=7.6*o.stackHeight,g=[[0,1.09,ce],[.24,1.09,ce],[.31,.93,un],[.58,.93,un],[.65,.83,un],[_-.43,.53,Ce],[_-.4,.61,Ce],[_-.21,.61,ce],[_-.17,.53,un],[_,.53,ce],[_,.42,ys],[_-1.2,.42,ys]];for(let v=0;v<64;v++){for(let x=0;x<g.length-1;x++)s(y(v,x),y(v,x+1),y(v+1,x+1),y(v+1,x),g[x][2]);e([m,10.41+_,b],y(v+1,11),y(v,11),6,ys)}}}}function na(o,e,t){for(let i of e){let n=t.at(i.x,i.z),s=(n>.04?n-.074:-10)-i.y;for(let r=i.start;r<i.end;r+=8){let l=o[r+1]-i.y;o[r+1]=o[r+1]+s,Math.floor(o[r+6])===10&&(o[r+4]=o[r+4]+s),o[r+7]=o[r+7]*(.35+.65*Math.min(1,Math.max(0,l*2.2)))}}}var Ne=2*Math.PI,vs=[0,1,0],bs=(o,e)=>Math.sign(o)*Math.abs(o)**e;function sa(o,e=!1,t){let i=o.space==="Gorge",n=jr.indexOf(o.region),s=[],r=n===10&&o.flow===0,l=n>=6||n===1||n===3||n===4,c=736+n*16493;function a(){return c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296}let h=t??new Float32Array((e?4:24)*1024*1024),p=0,u=!1,d=(e?[0,1,2,3]:[1,2,4,7]).map(S=>new si(1,S).getAttribute("position")),f=new k,m=new k,b=new k,_=[0,0,0];function g(S,w,M,C,E,A){if(C>=10&&C<11?b.fromArray(_):A?b.fromArray(A):(f.fromArray(w).sub(b.fromArray(S)),m.fromArray(M).sub(b.fromArray(S)),b.crossVectors(f,m).normalize()),p+24>h.length){let L=new Float32Array(Math.max(24,h.length*2));L.set(h),h=L}for(let L of[S,w,M])h[p++]=L[0],h[p++]=L[1],h[p++]=L[2],h[p++]=b.x,h[p++]=b.y,h[p++]=b.z,h[p++]=u&&C===0?.01:C,h[p++]=u?-E:E}function y(S,w,M,C,E,A,L=.55,R=0,U=(a()-.5)*.6,q=!1){if(r&&w>1.4&&M<0||R===4||R===5&&i||!q&&R===0&&Math.abs(S)>3.1&&M>-2&&M<10.5&&w>.8&&w<4&&C<2.1||R===0&&M>2&&Math.abs(S)<4.15&&w<.32&&w>=-.12)return;let z=Math.cbrt(C*E*A),H=d[z<.19?0:z<.6||R===4?1:z<1.4?2:3],O=a()*9,D=Math.cos(U),Q=Math.sin(U),$=.56+.72*a(),N=W=>{let K=H.getX(W),he=H.getY(W),Be=H.getZ(W),Zt=1+(Math.sin(5*K+3*he+O)*Math.cos(4*Be+O)*.08+.05*Math.sin(9*he+8*Be+5*K+O)+.025*Math.cos(20*K-12*he+O)),Rt=C*bs(K,L)*Zt,bt=E*bs(he,L)*Zt,gi=A*bs(Be,L)*Zt;return[S+D*Rt+Q*bt,w+D*bt-Q*Rt,M+gi+Rt*.09]};for(let W=0;W<H.count;W+=3)g(N(W),N(W+1),N(W+2),R,$)}g([-40,-o.depth,-40],[-40,-o.depth,54],[40,-o.depth,54],0,1,vs),g([-40,-o.depth,-40],[40,-o.depth,54],[40,-o.depth,-40],0,1,vs);function v(S,w){let M=o.basin*.5*(.73+w*.064)+Math.max(0,w-6)**1.34,C=Math.sin(S)*M,E=Math.cos(S)*M+(o.basin-24)*.5,A=Math.sin(.43*C+.19*E)+Math.cos(.52*E-.17*C)+Math.sin(.25*C+Math.cos(.78*E)),L=.24*Math.sin(2.56*C+.92*E)*Math.cos(E*2.45),R=.62*Math.sin(.16*C+Math.cos(.11*E))+.36*Math.cos(.26*E+.2*C),U=Math.max(0,w-5),q=Math.min(1.2,(w-2.35)*.88)+A*.31+L,z=Math.abs(Math.sin(C*.54+E*.18+.69*A)),H=U*(.54+R*.35+.073*z),O=Math.sin(4.3*H+.49*A)*.14,D=U*(.29+R*.19)+.38*Math.sin(.59*C+.26*E+R),Q=U*(.58+.21*R)+.43*A,$=2.6*Math.floor(Q/2.6)+.24*(Q%2.6),N=n===13?$+z*.22:n===11?D:H+O+(z-.5)*.83,W=w===0?-o.depth-.02:q+N*Math.min(1,U*.33);return[C,W,E]}let x=e?156:336;for(let S=0;S<x;S++)for(let w=0;w<26;w++){let M=Ne*S/x,C=Ne*(S+1)/x,E=v(M,w),A=v(C,w),L=v(M,w+1),R=v(C,w+1);g(E,L,R,0,.8),g(R,A,E,0,.8)}for(let S=0;S<10;S++){let w=-6.4+S*1.17,M=o.riverEnabled?.96:0,C=o.region==="Power station"?2:0;y(w,2.45-M,-5.7-C,1.35,3.26+a()*.38,2.25,.31,0,.04),y(w,pi-.75-M-a()*.23,-4.86-C,1.05,.75,1.62,.44,0,.07)}for(let S=0;S<28;S++){let w=a()*12-6.8,M=-2.95-a()*.65;y(w,a()*1.1-.3,M,.55+a(),.55+a()*1.25,.35+a()*.65)}for(let S of[-1,1]){for(let w=0;w<54;w++){let M=a()*25-12,C=S*(6.4+a()*4.5+Math.sin(M*.56)*1.1)-.6,E=(M<0?6.2:2.2)+a()*5+Math.max(0,-M*.37),A=l?Math.max(.12,.45-.04*M):n===5?.6:1,L=o.rockHeight*(n>=6?1.4+2.1*a():n===4?2+a()*12:A*E),R=o.rockWidth*(n===4?.56:1+a()*1.8),U=C*(l?1.2:1)+(o.riverEnabled&&M<-2?3.2*S:0);y(U,L/2-1,M,R,L/2+1,n===4?.72:1.2+a(),n===4?.28:.42,0,(a()-.5)*.28+o.rockTilt*S*.45)}for(let w=0;w<78;w++){let M=a()*15-4,C=S*(4.8+a()*2.4+Math.sin(M*.67)*.8)-.55,E=a()*1.6+.22,A=a()*E*1.35;y(C,A*.34-.13,M,E,A,E*.86)}for(let w=0;w<95;w++){let M=a()*12-2,C=S*(3+a()*2+Math.sin(M*.7))-.6,E=a()**3*.56+.06;y(C,-.08,M,E,E*.72,E*.87,.69)}}for(let S=0;S<280;S++){let w=.1+a()**2*.58;y(a()*13-7,-o.depth+.24+a()*.44,a()*15-3,w,w*.85,w,.78)}y(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),y(2.15,.32,-1.72,.96,1.07,1.12,.62),y(-3.8,.05,6.7,1.44,.76,1.32),y(3.35,.02,5.95,1.64,.91,1.42),y(-2.72,-.1,6.32,.65,.47,.65),y(o.region==="Cavern"?3.62:1.6,o.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let S=0;S<50;S++){let w=Ne*S/50,M=32+a()*24,C=8+a()*12+Math.sin(w*6)*6;y(Math.cos(w)*M,C*.23,Math.sin(w)*M,9,C*.8,10,.83,4)}for(let S=0;S<25;S++){let w=a()*1.3+.2;y(a()*25-12,7+a()*6,a()*18-12,w,w*.83,w,.6,5)}for(let S of[-1,1])for(let w=0;w<60;w++){let M=a()*9.2-7.5,C=S*(4.83+a()*1.86)-.77,E=.35+a()*1.14,A=a()*(l?2.4:6.95);y(C,A,M,E,.48+a(),E*1.17,.5,0,S*(a()-.22))}if(y(1.08,4.86,-3.08,.65,1.54,.54,.47),y(-1.64,6.22,-3.31,.37,.32,.54,.58),y(-3.84,.96,-3.03,.74,1.93,.81,.48),o.region==="Redwall canyon")for(let S of[-1,1])for(let w=0;w<12;w++){let M=-13+w*2.57,C=S*(7.12+1.26*Math.sin(w*1.75+S)+Math.max(M,0)*.49),E=Math.max(2,Math.round(o.rockHeight*(7+Math.sin(3.5+S*w*1.09)*2-Math.max(M,0)*.36)));for(let A=0;A<E;A++){let L=(2.26-1.12*A/E)*o.rockWidth;y(C+S*(.18*A+o.rockTilt),A*1.28-.34,M,L,1.11,2.27,.42,0,.037*S,!0)}}if(Qr(o,g,e),ta(o,g,e),n===3)for(let S=0;S<95;S++){let w=S/94*Math.PI,M=8,C=a()*2-2;y(-.78+Math.cos(w)*6.8,Math.sin(w)*M+1.35,C,.8+a()*1.8,.68+a()*1.35,1+a(),.48,6)}for(let S=10.7;S<o.basin-10;S+=1.36)for(let w of[-1,1]){let M=4.7+.75*Math.sin(S*.78);y(w*M,-.27,S,1.45,.66+a()*.8,1.62,.58),y(w*(M+2.2),.01,S,2.6,1.44+a()*1.3,2.55,.59)}for(let S=-5;S<=5;S++)y(S*1.25,-.35,o.basin-12.5+a(),1.7,1.16+a()*.82,1.5,.59);if(o.altar){let S=c,w=-.52,M=3.14;y(w,-.42,M,1.59,.67,1.25,.36,0,-.024);for(let E=0;E<17;E++){let A=Ne*(E+a()*.5)/17,L=.23+a()*.37,R=w+Math.cos(A)*1.46,U=M+Math.sin(A)*1.21;y(R,-.23,U,L,.31+a()*.23,L*.86,.42),y(R+.24*Math.cos(A),-.17,U+.24*Math.sin(A),.19,.22,.26)}c=S;let C=(E,A,L,R,U,q)=>{let z=Math.min(.12,L*.32),H=Math.min(z*.32,(q-U)*.2);function O(N,W){let K=L-W,he=R-W;return[[E-K+z,N,A+he],[E+K-z,N,A+he],[E+K,N,A+he-z],[E+K,N,A-he+z],[E+K-z,N,A-he],[E-K+z,N,A-he],[E-K,N,A-he+z],[E-K,N,A+he-z]]}let D=O(U,0),Q=O(q-H,0),$=O(q,H);for(let N=0;N<8;N++){let W=(N+1)%8;g(D[N],D[W],Q[W],4,.67),g(D[N],Q[W],Q[N],4,.67),g(Q[N],Q[W],$[W],4,.88),g(Q[N],$[W],$[N],4,.88),g([E,q,A],$[N],$[W],4,.92),g([E,U,A],D[W],D[N],4,.56)}};C(w,M,1.34,.94,-o.depth-.2,.28),C(w,M,1.21,.81,.28,.41),C(w,M,1.03,.6,.41,1.33),C(w,M,1.11,.66,1.33,1.4),C(w,M,1.22,.74,1.4,1.56);for(let E of[-1,1]){let A=w+E*1.18;C(A,2.56,.13,.14,.26,1.96),C(A,2.56,.16,.17,1.96,2.05)}}let T=c;if(o.fire){y(ae.x,-.24,ae.z,1.12,.69,1,.38,0,0);for(let S=0;S<13;S++){let w=Ne*S/13;y(ae.x+Math.cos(w)*.65,.49,ae.z+Math.sin(w)*.65,.23,.17,.2,.68)}}if(c=T,o.region==="Power station"){ia(o,g);for(let S of[-1,1])y(-.72+S*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,S*.15),y(-.72+S*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,S*.11);c=T}let P=6.125,F=6.25,I=6.375,G=6.4375;function X(S,w,M,C,E,A){g(S,w,M,E,A),g(S,M,C,E,A)}function V(S,w,M,C,E,A,L=1,R=6){let U=(H,O)=>[[S-M*O,H,w+C*O],[S+M*O,H,w+C*O],[S+M*O,H,w-C*O],[S-M*O,H,w-C*O]],q=U(E,1),z=U(A,L);for(let H=0;H<4;H++){let O=(H+1)%4;X(q[H],q[O],z[O],z[H],R,.93)}X(z[0],z[1],z[2],z[3],E<0?4:R,.97),E>0&&X(q[3],q[2],q[1],q[0],R,.71)}if(o.region==="Pyramids"){let S=c;for(let[w,M,C]of[[-8.8,-17.8,14.1],[9.4,-14,11.25],[1.1,-32,19.1]]){let E=C*o.monumentHeight,A=w*o.monumentSpacing,L=E/o.tiers,R=.78*C/o.tiers,U=Math.max(1,Math.round(o.tiers*.069));for(let q=0;q<4;q++){let z=.54+q*Math.PI*.5,H=Math.sin(z),O=Math.cos(z),D=($,N,W)=>[A+H*W+O*$,N,M+O*W-H*$],Q=R*o.tiers;g([A,.05,M],D(-Q,.05,Q),D(Q,.05,Q),4,.8);for(let $=0;$<o.tiers;$++){let N=(o.tiers-$)*R,W=L*$,K=W+L;if(o.tiers-$<=U){g(D(-N,W,N),D(N,W,N),[A,E,M],F,1);break}let he=$===0?-o.depth-.2:W;X(D(-N,he,N),D(N,he,N),D(N,K,N),D(-N,K,N),P,.72);let Be=N-R;Be===0?g(D(-N,K,N),D(N,K,N),[A,K,M],F,.96):X(D(-N,K,N),D(N,K,N),D(Be,K,Be),D(-Be,K,Be),P,.96);let mi=Math.ceil(2*N/(e?2.25:1.03)),Zt=$%2*.45,Rt=-N;for(let bt=1;bt<=mi;bt++){let gi=bt===mi?N:-N+2*N*(bt-Zt)/mi,yi=Math.min(.135,R*.56)*(.44+.56*a()),xs=K-L*(.02+.09*a()),vi=.77+.38*a(),Jt=Rt+.007,Kt=gi-.007,Ss=D(Jt,W,N+yi),_s=D(Kt,W,N+yi),dn=D(Kt,xs,N+yi*.89),fn=D(Jt,xs,N+yi*.89);X(Ss,_s,dn,fn,G,vi),X(fn,dn,D(Kt,K,N),D(Jt,K,N),G,vi),X(D(Jt,W,N),Ss,fn,D(Jt,K,N),G,vi),X(_s,D(Kt,W,N),D(Kt,K,N),dn,G,vi),Rt=gi}}}}for(let w of[-1,1]){let M=-.72+w*6.04;V(M,-4.15,1.06,1.12,-o.depth-.1,4.63,.88),V(M,-4.15,.96,1.03,4.63,4.94,1.07,I),V(M,-4.15,.67,.67,4.94,5.21,.92),V(M,-4.15,.42,.42,5.21,8.06,.67,I),V(M,-4.15,.282,.282,8.06,8.64,.01,F);for(let C=0;C<5;C++){let E=M+w*(1.68+C*1.43),A=4.18-C*.58+a()*.22;V(E,-4.4,.72,1.21,-o.depth-.1,A,.97),V(E,-4.4,.75,1.25,A,A+.18,.97,I)}}c=S}if(n===6){let S=function(M,C,E,A,L,R=40,U=0){function q(z,H){let O=Ne*z/R+U,D=A*(1-.045*H)*(R>8&&z%2?.971:1);return[M+D*Math.sin(O),C+H*L,E+D*Math.cos(O)]}for(let z=0;z<R;z++){let H=q(z,0),O=q(z+1,0),D=q(z,1),Q=q(z+1,1),$=.81+a()*.19;g(H,O,D,6,$),g(D,O,Q,6,$),g([M,C+L,E],D,Q,C<0?4:6,$,vs),g([M,C,E],O,H,6,$,[0,-1,0])}};var Yt=S;for(let M of[-1,1]){for(let C=0;C<5;C++){let E=M*3.84-.68,A=5.2-C*2.3,L=C===0?M>0?2:4:C===1?6:8;S(E,-o.depth-.1,A,1.43,o.depth+.89,4,Math.PI*.25),S(E,.79,A,.92,.16,4,Math.PI*.25),S(E,.95,A,.64,.09),S(E,1.04,A,.56,.05),S(E,1.09,A,.61,.07);for(let U=0;U<L;U++)S(E+a()*.058,1.16+U*.77,A,.51-U*.016,.77);let R=1.16+.77*L;if(S(E,R,A,.46,.08),S(E,R+.08,A,.55,.06),V(E,A,.48,.48,R+.14,R+.31,1.29,I),V(E,A,.65,.65,R+.31,R+.385,1,F),V(E,A,.69,.69,R+.385,R+.47),C>1){V(E,A,.51,1.15,R+.47,R+.82),V(E,A,.59,1.15,R+.82,R+.97,1,I);for(let U=-3;U<=3;U++)V(E+M*.56,A+U*.32,.07,.085,R+.68,R+.82)}}for(let C=0;C<5;C++){let E=M*(2.36+C*.39)-.64;for(let A=0;A<7;A++){let L=5.48-A*1.24,R=C*.18+.108+a()*.036;V(E,L,.214,.614,-o.depth-.08,R,.97)}}}let w=(M,C,E)=>[-.68+(3.42+C)*Math.cos(M),8.275+(.81+C)*Math.sin(M),E];for(let M=0;M<23;M++){let C=M*Math.PI/23,E=(M+1)*Math.PI/23,A=M===11,L=A?.94:.77+a()*.075,R=A?-3.22:-3.39+a()*.055,U=(O,D)=>w(O<2?C:E,O===1||O===2?L:0,D);for(let O=0;O<4;O++){let D=(O+1)%4;X(U(O,R),U(O,-4.56),U(D,-4.56),U(D,R),6,.79)}X(U(0,R),U(1,R),U(2,R),U(3,R),A?F:6,.79+a()*.34),X(U(3,-4.56),U(2,-4.56),U(1,-4.56),U(0,-4.56),6,.9);let q=L-.125,z=(O,D)=>w(O<2?C:E,O===1||O===2?L:q,D),H=R+.036;for(let O=0;O<4;O++){let D=(O+1)%4;X(z(O,H),z(O,R),z(D,R),z(D,H),6,.82)}X(z(0,H),z(1,H),z(2,H),z(3,H),I,.97)}}let te=pi+.08,re=-.72,J=-3.26;if(o.riverEnabled){u=!0;let S=e?66:126,w=e?36:72,M=A=>{let L=26*A/S,R=[];for(let U=-w;U<=w;U++){let q=Math.abs(U)/w,z=q<.5?q*10:5+(q-.5)*32,H=re+Math.sign(U)*z,O=J-L,D=Math.min(1,Math.max(0,(z-2.7)/2.2)+Math.max(0,(L-20)/3)),Q=.64*Math.sin(H*.8+O*.74)+.52*Math.cos(O*.64-H*.23),$=Math.sin(H*4.35+O*2.17)*Math.cos(O*3.71-H)*.24,N=D*(.55+Q+$),W=Math.max(0,z-10,1.7*(L-22))**1.45,K=te+N-W;R.push([H,K,O])}return R},C=M(0),E=([A,,L])=>[A,-o.depth-4,L-.56];for(let A=1;A<C.length;A++){let L=C[A-1],R=C[A];g(L,E(L),R,0,.68),g(R,E(L),E(R),0,.68)}for(let A=1;A<=S;A++){let L=M(A);for(let R=1;R<L.length;R++){let U=C[R-1],q=C[R],z=L[R-1],H=L[R];g(U,q,z,0,.84),g(z,q,H,0,.84)}C=L}for(let A of[-1,1]){for(let L=0;L<11;L++){let R=re+A*(3.83+.81*L),U=2.1+1.34*a();y(R,te-U-a()*1.5,J,.72+a(),U,.69+a(),.42)}for(let L=0;L<(e?54:146);L++){let R=.09+a()**2*.72,U=re+A*(2.86+a()**2*2.36);y(U,te-R*.39,J-a()*23,R,R*.85,R*1.22,.57)}for(let L=0;L<16;L++){let R=.65+a()*1.1,U=re+A*(4.4+a()*3.14);y(U,te-R*.92,J-a()*24,R,R*1.43,R*1.24,.46)}}u=!1}let Fe=p/8;function Se(S,w,M,C,E,A,L,R=.2,U=3){let q=Math.cos(w),z=Math.sin(w),H=(D,Q)=>[S[0]+M*q*D-z*E*Q,S[1]+C*D+R*D*(1-D),S[2]+M*z*D+q*E*Q],O=[q*.45,.85,z*.45];for(let D=0;D<U;D++){let Q=D/U,$=(D+1)/U,N=D===0?.12:Math.sin(Q*Math.PI)**.74*(D%2?1:.75),W=D===U-1?0:Math.sin($*Math.PI)**.74*((D+1)%2?1:.75);g(H(Q,-N),H(Q,N),H($,W),A,L,O),W>0&&g(H(Q,-N),H($,W),H($,-W),A,L,O)}}if(o.riverEnabled){u=!0;for(let S of[-1,1])for(let w=0;w<(e?58:142);w++){let M=re+S*(3.08+a()*1.4),C=J-a()*23,E=8+a()*.98;for(let A=0;A<13;A++){let L=[M+a()*.22,te-.11,C+a()*.22];Se(L,a()*Ne,.12+a()*.24,.16+a()*.64,.021,E,.81)}}u=!1}function vt(S,w,M,C,E,A){let L=[S,w+C,M];g([S-E,w,M],[S+E,w,M],L,A,.8,[0,0,1]),g([S,w,M-E],[S,w,M+E],L,A,.8,[1,0,0])}for(let S=0;S<145;S++){let w=S%2===0?-1:1,M=a()*11.6-3.3,C=w*(3.76+a()*1.35+Math.sin(M*.65)*.53)-.57;if(o.fire&&Math.hypot(ae.x-C,ae.z-M)<1.65)continue;let E=a()*.62-.06,A=.45+a(),L=a()*.95;for(let R=0;R<23;R++){let U=.38+a()*.87,q=a()*Ne,z=p,H=[C+a()*.4,E,M+a()*.4];if(Se(H,q,.095+a()*.23,U,.009+a()*.011,8+L,A,.42),R%8===0){let O=[H[0]+.17*Math.cos(q),E+U,H[2]+.17*Math.sin(q)];Se(H,q,.17,U,.009,8+L,A);for(let D=0;D<7;D++){let Q=q+a()*2,$=.12+a()*.15,N=.14+a()*.27;{let W=D/7,K=[O[0]+.1*W*Math.cos(q),O[1]+W*.245,O[2]+.1*W*Math.sin(q)];Se(K,q,.019,.04,.0038,9+L,A,.01,2);for(let he of[-1,1])Se(K,Q+he*1.6,$*.29*(1-W*.52),N*.32,.004,9+L,A*(1-.29*W),.042,3)}}}{let O=h[z],D=h[z+2];s.push({x:O*(1+(o.opening-1)*Math.min(1,Math.max(0,(D-o.bankStart)/6))),y:E,z:D,start:z,end:p})}}}if(n===5)for(let S of[-1,1])for(let w=0;w<20;w++){let M=a()*7-4.2,C=S*(3.71+a()*1.58)-.73,E=a()*4.65+2.13;if(n===5){vt(C,0,M,E+4,.086,11.01);for(let A=0;A<13;A++){let L=[C,A*.67,M];for(let R=0;R<8;R++)Se(L,a()*Ne,a()*.7,a()*.45,.054,11.01,.81,.66)}}}for(let S=(2+5096*2)*24;S<p;S+=8){let w=h[S],M=h[S+2];if(Math.abs(w)>35||o.fire&&Math.hypot(w-ae.x,M-ae.z)<1.5)continue;let C=1+(o.opening-1)*Math.min(1,Math.max(0,(M-o.bankStart)/6));h[S]=w*C,Math.floor(h[S+6])===10&&(h[S+3]=h[S+3]*C)}for(let S=0;S<(e?11:38);S++){let w=S%2===0?-1:1,M=S<4?6.32+S*.27:a()*9-2,C=S<4?(w<0?-3.92:2.85)+.25*a():w*(3.27+a()*.92)-.51;if(o.fire&&Math.hypot(C-ae.x,M-ae.z)<2)continue;let E=S<4?.43:.04+a()*.51,A=10+(S<4?S*.11+.02:a()),L=S<4?1.55+a()*.35:.92+a()*.89,R=p;_=[C,E,M],vt(C,E,M,L,.015,A);let U=a()*Ne;for(let q=0;q<(e?16:28);q++){let z=q/28,H=U+q*2.4,O=[C,E+L*(.19+z*.81),M],D=.13+(1-z)*.31,Q=.05+a()*.14;Se(O,H,D,Q,.005,A,.6,.06);let $=[C+D*Math.cos(H),O[1]+Q,M+D*Math.sin(H)],N=(.25+a()*.22)*(1.3-.48*z);for(let W=-3;W<=3;W++){let K=1-Math.abs(W)*.192;Se($,H+W*.41,N*K,N*K*(z*.54-.47),.025*K,A,.54+a()*.53,.34,e?4:12)}}s.push({x:C,y:E,z:M,start:R,end:p})}return{vertices:h.subarray(0,p),solidCount:Fe,roots:s}}function ra(o,e=!1,t){let{vertices:i,solidCount:n,roots:s}=sa(o,e,t),r=new hn(i,n,o.basin,o.depth),l=sr(o,r);return na(i,s,r),{vertices:i,solidCount:n,terrain:r,field:l}}var aa;self.onmessage=({data:o})=>{if("scans"in o)return nr(o.scans);let{vertices:e,solidCount:t,terrain:i,field:n}=ra(o.settings,!1,aa);aa=new Float32Array(e.buffer);let s=e.slice();self.postMessage({key:o.key,vertices:s,solidCount:t,heights:i.heights,field:n},{transfer:[s.buffer,i.heights.buffer,n.values.buffer]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
