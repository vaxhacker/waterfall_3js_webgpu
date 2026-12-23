"use strict";(()=>{var Du=Object.create;var Ml=Object.defineProperty;var Fu=Object.getOwnPropertyDescriptor;var Nu=Object.getOwnPropertyNames;var ku=Object.getPrototypeOf,Uu=Object.prototype.hasOwnProperty;var Bu=(s,t)=>()=>{try{return t||s((t={exports:{}}).exports,t),t.exports}catch(e){throw t=0,e}};var Ou=(s,t,e,n)=>{if(t&&typeof t=="object"||typeof t=="function")for(let i of Nu(t))!Uu.call(s,i)&&i!==e&&Ml(s,i,{get:()=>t[i],enumerable:!(n=Fu(t,i))||n.enumerable});return s};var zu=(s,t,e)=>(e=s!=null?Du(ku(s)):{},Ou(t||!s||!s.__esModule?Ml(e,"default",{value:s,enumerable:!0}):e,s));var x0=Bu(()=>{"use strict"});var Ul=1;var Bl=3;var Oa=0,za=1,Va=2,Ha=3,Ga=4,Wa=5,Xa=6,qa=7,Ol=0,zl=1,Vl=2;var rc=1,oc=2,ac=3,cc=4,lc=5,hc=6,uc=7;var fc=300;var Hl=302;var Ya=1e3,Ar=1001,Za=1002;var Gl=1006;var Wl=1008;var Xl=1009;var ql=1015;var Yl=1023;var Pr=2300,yo=2301,mo=2302,ja=2303,Ja=2400,Ka=2401,$a=2402;var dc="",kn="srgb",Qa="srgb-linear",tc="linear",go="srgb";var Zl=35044;var Er=2e3,bo=2001;function Vu(s){for(let t=s.length-1;t>=0;--t)if(s[t]>=65535)return!0;return!1}function Hu(s){return ArrayBuffer.isView(s)&&!(s instanceof DataView)}function ec(s){return document.createElementNS("http://www.w3.org/1999/xhtml",s)}var Sl={},_o=null;function jl(s){let t=s[0];if(typeof t=="string"&&t.startsWith("TSL:")){let e=s[1];e&&e.isStackTrace?s[0]+=" "+e.getLocation():s[1]='Stack trace not available. Enable "THREE.Node.captureStackTrace" to capture stack traces.'}return s}function Ne(...s){s=jl(s);let t="THREE."+s.shift();if(_o)_o("warn",t,...s);else{let e=s[0];e&&e.isStackTrace?console.warn(e.getError(t)):console.warn(t,...s)}}function me(...s){s=jl(s);let t="THREE."+s.shift();if(_o)_o("error",t,...s);else{let e=s[0];e&&e.isStackTrace?console.error(e.getError(t)):console.error(t,...s)}}function xo(...s){let t=s.join(" ");t in Sl||(Sl[t]=!0,Ne(...s))}var Gu={[Oa]:Oa,[Va]:Xa,[Ga]:Ga,[Ha]:Wa,[za]:za,[Xa]:Va,[qa]:qa,[Wa]:Ha},is=class{addEventListener(t,e){this._listeners===void 0&&(this._listeners={});let n=this._listeners;n[t]===void 0&&(n[t]=[]),n[t].indexOf(e)===-1&&n[t].push(e)}hasEventListener(t,e){let n=this._listeners;return n===void 0?!1:n[t]!==void 0&&n[t].indexOf(e)!==-1}removeEventListener(t,e){let n=this._listeners;if(n===void 0)return;let i=n[t];if(i!==void 0){let r=i.indexOf(e);r!==-1&&i.splice(r,1)}}dispatchEvent(t){let e=this._listeners;if(e===void 0)return;let n=e[t.type];if(n!==void 0){t.target=this;let i=n.slice(0);for(let r=0,c=i.length;r<c;r++)i[r].call(this,t);t.target=null}}},je=["00","01","02","03","04","05","06","07","08","09","0a","0b","0c","0d","0e","0f","10","11","12","13","14","15","16","17","18","19","1a","1b","1c","1d","1e","1f","20","21","22","23","24","25","26","27","28","29","2a","2b","2c","2d","2e","2f","30","31","32","33","34","35","36","37","38","39","3a","3b","3c","3d","3e","3f","40","41","42","43","44","45","46","47","48","49","4a","4b","4c","4d","4e","4f","50","51","52","53","54","55","56","57","58","59","5a","5b","5c","5d","5e","5f","60","61","62","63","64","65","66","67","68","69","6a","6b","6c","6d","6e","6f","70","71","72","73","74","75","76","77","78","79","7a","7b","7c","7d","7e","7f","80","81","82","83","84","85","86","87","88","89","8a","8b","8c","8d","8e","8f","90","91","92","93","94","95","96","97","98","99","9a","9b","9c","9d","9e","9f","a0","a1","a2","a3","a4","a5","a6","a7","a8","a9","aa","ab","ac","ad","ae","af","b0","b1","b2","b3","b4","b5","b6","b7","b8","b9","ba","bb","bc","bd","be","bf","c0","c1","c2","c3","c4","c5","c6","c7","c8","c9","ca","cb","cc","cd","ce","cf","d0","d1","d2","d3","d4","d5","d6","d7","d8","d9","da","db","dc","dd","de","df","e0","e1","e2","e3","e4","e5","e6","e7","e8","e9","ea","eb","ec","ed","ee","ef","f0","f1","f2","f3","f4","f5","f6","f7","f8","f9","fa","fb","fc","fd","fe","ff"];var Yg=Math.PI/180,Wu=180/Math.PI;function Oo(){let s=Math.random()*4294967295|0,t=Math.random()*4294967295|0,e=Math.random()*4294967295|0,n=Math.random()*4294967295|0;return(je[s&255]+je[s>>8&255]+je[s>>16&255]+je[s>>24&255]+"-"+je[t&255]+je[t>>8&255]+"-"+je[t>>16&15|64]+je[t>>24&255]+"-"+je[e&63|128]+je[e>>8&255]+"-"+je[e>>16&255]+je[e>>24&255]+je[n&255]+je[n>>8&255]+je[n>>16&255]+je[n>>24&255]).toLowerCase()}function Vt(s,t,e){return Math.max(t,Math.min(e,s))}function Xu(s,t){return(s%t+t)%t}function Ca(s,t,e){return(1-e)*s+e*t}function pc(s){switch(s.constructor){case Uint32Array:return 4294967295;case Uint16Array:return 65535;case Uint8Array:case Uint8ClampedArray:return 255;case Int32Array:return 2147483647;case Int16Array:return 32767;case Int8Array:return 127;default:return}}function qu(s,t){if(t.constructor===Float32Array)return s;let e=pc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.max(s/e,-1)}function Yu(s,t){if(t.constructor===Float32Array)return s;let e=pc(t);if(e===void 0)throw new Error("THREE.MathUtils: Invalid component type.");return Math.round(s*e)}var ke=class{static{this.prototype.isVector2=!0}constructor(t=0,e=0){this.x=t,this.y=e}get width(){return this.x}set width(t){this.x=t}get height(){return this.y}set height(t){this.y=t}set(t,e){return this.x=t,this.y=e,this}setScalar(t){return this.x=t,this.y=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;default:throw new Error("THREE.Vector2: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;default:throw new Error("THREE.Vector2: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y)}copy(t){return this.x=t.x,this.y=t.y,this}add(t){return this.x+=t.x,this.y+=t.y,this}addScalar(t){return this.x+=t,this.y+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this}subScalar(t){return this.x-=t,this.y-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this}multiply(t){return this.x*=t.x,this.y*=t.y,this}multiplyScalar(t){return this.x*=t,this.y*=t,this}divide(t){return this.x/=t.x,this.y/=t.y,this}divideScalar(t){return this.multiplyScalar(1/t)}applyMatrix3(t){let e=this.x,n=this.y,i=t.elements;return this.x=i[0]*e+i[3]*n+i[6],this.y=i[1]*e+i[4]*n+i[7],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this}negate(){return this.x=-this.x,this.y=-this.y,this}dot(t){return this.x*t.x+this.y*t.y}cross(t){return this.x*t.y-this.y*t.x}lengthSq(){return this.x*this.x+this.y*this.y}length(){return Math.sqrt(this.x*this.x+this.y*this.y)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)}normalize(){return this.divideScalar(this.length()||1)}angle(){return Math.atan2(-this.y,-this.x)+Math.PI}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Vt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y;return e*e+n*n}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this}equals(t){return t.x===this.x&&t.y===this.y}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this}rotateAround(t,e){let n=Math.cos(e),i=Math.sin(e),r=this.x-t.x,c=this.y-t.y;return this.x=r*n-c*i+t.x,this.y=r*i+c*n+t.y,this}random(){return this.x=Math.random(),this.y=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y}},yi=class{constructor(t=0,e=0,n=0,i=1){this.isQuaternion=!0,this._x=t,this._y=e,this._z=n,this._w=i}static slerpFlat(t,e,n,i,r,c,a){let l=n[i+0],h=n[i+1],u=n[i+2],f=n[i+3],o=r[c+0],d=r[c+1],p=r[c+2],m=r[c+3];if(f!==m||l!==o||h!==d||u!==p){let g=l*o+h*d+u*p+f*m;g<0&&(o=-o,d=-d,p=-p,m=-m,g=-g);let x=1-a;if(g<.9995){let b=Math.acos(g),_=Math.sin(b);x=Math.sin(x*b)/_,a=Math.sin(a*b)/_,l=l*x+o*a,h=h*x+d*a,u=u*x+p*a,f=f*x+m*a}else{l=l*x+o*a,h=h*x+d*a,u=u*x+p*a,f=f*x+m*a;let b=1/Math.sqrt(l*l+h*h+u*u+f*f);l*=b,h*=b,u*=b,f*=b}}t[e]=l,t[e+1]=h,t[e+2]=u,t[e+3]=f}static multiplyQuaternionsFlat(t,e,n,i,r,c){let a=n[i],l=n[i+1],h=n[i+2],u=n[i+3],f=r[c],o=r[c+1],d=r[c+2],p=r[c+3];return t[e]=a*p+u*f+l*d-h*o,t[e+1]=l*p+u*o+h*f-a*d,t[e+2]=h*p+u*d+a*o-l*f,t[e+3]=u*p-a*f-l*o-h*d,t}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get w(){return this._w}set w(t){this._w=t,this._onChangeCallback()}set(t,e,n,i){return this._x=t,this._y=e,this._z=n,this._w=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._w)}copy(t){return this._x=t.x,this._y=t.y,this._z=t.z,this._w=t.w,this._onChangeCallback(),this}setFromEuler(t,e=!0){let n=t._x,i=t._y,r=t._z,c=t._order,a=Math.cos,l=Math.sin,h=a(n/2),u=a(i/2),f=a(r/2),o=l(n/2),d=l(i/2),p=l(r/2);switch(c){case"XYZ":this._x=o*u*f+h*d*p,this._y=h*d*f-o*u*p,this._z=h*u*p+o*d*f,this._w=h*u*f-o*d*p;break;case"YXZ":this._x=o*u*f+h*d*p,this._y=h*d*f-o*u*p,this._z=h*u*p-o*d*f,this._w=h*u*f+o*d*p;break;case"ZXY":this._x=o*u*f-h*d*p,this._y=h*d*f+o*u*p,this._z=h*u*p+o*d*f,this._w=h*u*f-o*d*p;break;case"ZYX":this._x=o*u*f-h*d*p,this._y=h*d*f+o*u*p,this._z=h*u*p-o*d*f,this._w=h*u*f+o*d*p;break;case"YZX":this._x=o*u*f+h*d*p,this._y=h*d*f+o*u*p,this._z=h*u*p-o*d*f,this._w=h*u*f-o*d*p;break;case"XZY":this._x=o*u*f-h*d*p,this._y=h*d*f-o*u*p,this._z=h*u*p+o*d*f,this._w=h*u*f+o*d*p;break;default:Ne("Quaternion: .setFromEuler() encountered an unknown order: "+c)}return e===!0&&this._onChangeCallback(),this}setFromAxisAngle(t,e){let n=e/2,i=Math.sin(n);return this._x=t.x*i,this._y=t.y*i,this._z=t.z*i,this._w=Math.cos(n),this._onChangeCallback(),this}setFromRotationMatrix(t){let e=t.elements,n=e[0],i=e[4],r=e[8],c=e[1],a=e[5],l=e[9],h=e[2],u=e[6],f=e[10],o=n+a+f;if(o>0){let d=.5/Math.sqrt(o+1);this._w=.25/d,this._x=(u-l)*d,this._y=(r-h)*d,this._z=(c-i)*d}else if(n>a&&n>f){let d=2*Math.sqrt(1+n-a-f);this._w=(u-l)/d,this._x=.25*d,this._y=(i+c)/d,this._z=(r+h)/d}else if(a>f){let d=2*Math.sqrt(1+a-n-f);this._w=(r-h)/d,this._x=(i+c)/d,this._y=.25*d,this._z=(l+u)/d}else{let d=2*Math.sqrt(1+f-n-a);this._w=(c-i)/d,this._x=(r+h)/d,this._y=(l+u)/d,this._z=.25*d}return this._onChangeCallback(),this}setFromUnitVectors(t,e){let n=t.dot(e)+1;return n<1e-8?(n=0,Math.abs(t.x)>Math.abs(t.z)?(this._x=-t.y,this._y=t.x,this._z=0,this._w=n):(this._x=0,this._y=-t.z,this._z=t.y,this._w=n)):(this._x=t.y*e.z-t.z*e.y,this._y=t.z*e.x-t.x*e.z,this._z=t.x*e.y-t.y*e.x,this._w=n),this.normalize()}angleTo(t){return 2*Math.acos(Math.abs(Vt(this.dot(t),-1,1)))}rotateTowards(t,e){let n=this.angleTo(t);if(n===0)return this;let i=Math.min(1,e/n);return this.slerp(t,i),this}identity(){return this.set(0,0,0,1)}invert(){return this.conjugate()}conjugate(){return this._x*=-1,this._y*=-1,this._z*=-1,this._onChangeCallback(),this}dot(t){return this._x*t._x+this._y*t._y+this._z*t._z+this._w*t._w}lengthSq(){return this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w}length(){return Math.sqrt(this._x*this._x+this._y*this._y+this._z*this._z+this._w*this._w)}normalize(){let t=this.length();return t===0?(this._x=0,this._y=0,this._z=0,this._w=1):(t=1/t,this._x=this._x*t,this._y=this._y*t,this._z=this._z*t,this._w=this._w*t),this._onChangeCallback(),this}multiply(t){return this.multiplyQuaternions(this,t)}premultiply(t){return this.multiplyQuaternions(t,this)}multiplyQuaternions(t,e){let n=t._x,i=t._y,r=t._z,c=t._w,a=e._x,l=e._y,h=e._z,u=e._w;return this._x=n*u+c*a+i*h-r*l,this._y=i*u+c*l+r*a-n*h,this._z=r*u+c*h+n*l-i*a,this._w=c*u-n*a-i*l-r*h,this._onChangeCallback(),this}slerp(t,e){let n=t._x,i=t._y,r=t._z,c=t._w,a=this.dot(t);a<0&&(n=-n,i=-i,r=-r,c=-c,a=-a);let l=1-e;if(a<.9995){let h=Math.acos(a),u=Math.sin(h);l=Math.sin(l*h)/u,e=Math.sin(e*h)/u,this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+c*e,this._onChangeCallback()}else this._x=this._x*l+n*e,this._y=this._y*l+i*e,this._z=this._z*l+r*e,this._w=this._w*l+c*e,this.normalize();return this}slerpQuaternions(t,e,n){return this.copy(t).slerp(e,n)}random(){let t=2*Math.PI*Math.random(),e=2*Math.PI*Math.random(),n=Math.random(),i=Math.sqrt(1-n),r=Math.sqrt(n);return this.set(i*Math.sin(t),i*Math.cos(t),r*Math.sin(e),r*Math.cos(e))}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._w===this._w}fromArray(t,e=0){return this._x=t[e],this._y=t[e+1],this._z=t[e+2],this._w=t[e+3],this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._w,t}fromBufferAttribute(t,e){return this._x=t.getX(e),this._y=t.getY(e),this._z=t.getZ(e),this._w=t.getW(e),this._onChangeCallback(),this}toJSON(){return this.toArray()}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._w}},Y=class{static{this.prototype.isVector3=!0}constructor(t=0,e=0,n=0){this.x=t,this.y=e,this.z=n}set(t,e,n){return n===void 0&&(n=this.z),this.x=t,this.y=e,this.z=n,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;default:throw new Error("THREE.Vector3: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;default:throw new Error("THREE.Vector3: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this}multiplyVectors(t,e){return this.x=t.x*e.x,this.y=t.y*e.y,this.z=t.z*e.z,this}applyEuler(t){return this.applyQuaternion(wl.setFromEuler(t))}applyAxisAngle(t,e){return this.applyQuaternion(wl.setFromAxisAngle(t,e))}applyMatrix3(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[3]*n+r[6]*i,this.y=r[1]*e+r[4]*n+r[7]*i,this.z=r[2]*e+r[5]*n+r[8]*i,this}applyNormalMatrix(t){return this.applyMatrix3(t).normalize()}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=t.elements,c=1/(r[3]*e+r[7]*n+r[11]*i+r[15]);return this.x=(r[0]*e+r[4]*n+r[8]*i+r[12])*c,this.y=(r[1]*e+r[5]*n+r[9]*i+r[13])*c,this.z=(r[2]*e+r[6]*n+r[10]*i+r[14])*c,this}applyQuaternion(t){let e=this.x,n=this.y,i=this.z,r=t.x,c=t.y,a=t.z,l=t.w,h=2*(c*i-a*n),u=2*(a*e-r*i),f=2*(r*n-c*e);return this.x=e+l*h+c*f-a*u,this.y=n+l*u+a*h-r*f,this.z=i+l*f+r*u-c*h,this}project(t){return this.applyMatrix4(t.matrixWorldInverse).applyMatrix4(t.projectionMatrix)}unproject(t){return this.applyMatrix4(t.projectionMatrixInverse).applyMatrix4(t.matrixWorld)}transformDirection(t){let e=this.x,n=this.y,i=this.z,r=t.elements;return this.x=r[0]*e+r[4]*n+r[8]*i,this.y=r[1]*e+r[5]*n+r[9]*i,this.z=r[2]*e+r[6]*n+r[10]*i,this.normalize()}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this}divideScalar(t){return this.multiplyScalar(1/t)}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this.z=Vt(this.z,t.z,e.z),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this.z=Vt(this.z,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this}cross(t){return this.crossVectors(this,t)}crossVectors(t,e){let n=t.x,i=t.y,r=t.z,c=e.x,a=e.y,l=e.z;return this.x=i*l-r*a,this.y=r*c-n*l,this.z=n*a-i*c,this}projectOnVector(t){let e=t.lengthSq();if(e===0)return this.set(0,0,0);let n=t.dot(this)/e;return this.copy(t).multiplyScalar(n)}projectOnPlane(t){return Ra.copy(this).projectOnVector(t),this.sub(Ra)}reflect(t){return this.sub(Ra.copy(t).multiplyScalar(2*this.dot(t)))}angleTo(t){let e=Math.sqrt(this.lengthSq()*t.lengthSq());if(e===0)return Math.PI/2;let n=this.dot(t)/e;return Math.acos(Vt(n,-1,1))}distanceTo(t){return Math.sqrt(this.distanceToSquared(t))}distanceToSquared(t){let e=this.x-t.x,n=this.y-t.y,i=this.z-t.z;return e*e+n*n+i*i}manhattanDistanceTo(t){return Math.abs(this.x-t.x)+Math.abs(this.y-t.y)+Math.abs(this.z-t.z)}setFromSpherical(t){return this.setFromSphericalCoords(t.radius,t.phi,t.theta)}setFromSphericalCoords(t,e,n){let i=Math.sin(e)*t;return this.x=i*Math.sin(n),this.y=Math.cos(e)*t,this.z=i*Math.cos(n),this}setFromCylindrical(t){return this.setFromCylindricalCoords(t.radius,t.theta,t.y)}setFromCylindricalCoords(t,e,n){return this.x=t*Math.sin(e),this.y=n,this.z=t*Math.cos(e),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this}setFromMatrixScale(t){let e=this.setFromMatrixColumn(t,0).length(),n=this.setFromMatrixColumn(t,1).length(),i=this.setFromMatrixColumn(t,2).length();return this.x=e,this.y=n,this.z=i,this}setFromMatrixColumn(t,e){return this.fromArray(t.elements,e*4)}setFromMatrix3Column(t,e){return this.fromArray(t.elements,e*3)}setFromEuler(t){return this.x=t._x,this.y=t._y,this.z=t._z,this}setFromColor(t){return this.x=t.r,this.y=t.g,this.z=t.b,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this}randomDirection(){let t=Math.random()*Math.PI*2,e=Math.random()*2-1,n=Math.sqrt(1-e*e);return this.x=n*Math.cos(t),this.y=e,this.z=n*Math.sin(t),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z}},Ra=new Y,wl=new yi,kt=class{static{this.prototype.isMatrix3=!0}constructor(t,e,n,i,r,c,a,l,h){this.elements=[1,0,0,0,1,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,c,a,l,h)}set(t,e,n,i,r,c,a,l,h){let u=this.elements;return u[0]=t,u[1]=i,u[2]=a,u[3]=e,u[4]=r,u[5]=l,u[6]=n,u[7]=c,u[8]=h,this}identity(){return this.set(1,0,0,0,1,0,0,0,1),this}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],this}extractBasis(t,e,n){return t.setFromMatrix3Column(this,0),e.setFromMatrix3Column(this,1),n.setFromMatrix3Column(this,2),this}setFromMatrix4(t){let e=t.elements;return this.set(e[0],e[4],e[8],e[1],e[5],e[9],e[2],e[6],e[10]),this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,c=n[0],a=n[3],l=n[6],h=n[1],u=n[4],f=n[7],o=n[2],d=n[5],p=n[8],m=i[0],g=i[3],x=i[6],b=i[1],_=i[4],v=i[7],y=i[2],M=i[5],T=i[8];return r[0]=c*m+a*b+l*y,r[3]=c*g+a*_+l*M,r[6]=c*x+a*v+l*T,r[1]=h*m+u*b+f*y,r[4]=h*g+u*_+f*M,r[7]=h*x+u*v+f*T,r[2]=o*m+d*b+p*y,r[5]=o*g+d*_+p*M,r[8]=o*x+d*v+p*T,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[3]*=t,e[6]*=t,e[1]*=t,e[4]*=t,e[7]*=t,e[2]*=t,e[5]*=t,e[8]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],c=t[4],a=t[5],l=t[6],h=t[7],u=t[8];return e*c*u-e*a*h-n*r*u+n*a*l+i*r*h-i*c*l}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],c=t[4],a=t[5],l=t[6],h=t[7],u=t[8],f=u*c-a*h,o=a*l-u*r,d=h*r-c*l,p=e*f+n*o+i*d;if(p===0)return this.set(0,0,0,0,0,0,0,0,0);let m=1/p;return t[0]=f*m,t[1]=(i*h-u*n)*m,t[2]=(a*n-i*c)*m,t[3]=o*m,t[4]=(u*e-i*l)*m,t[5]=(i*r-a*e)*m,t[6]=d*m,t[7]=(n*l-h*e)*m,t[8]=(c*e-n*r)*m,this}transpose(){let t,e=this.elements;return t=e[1],e[1]=e[3],e[3]=t,t=e[2],e[2]=e[6],e[6]=t,t=e[5],e[5]=e[7],e[7]=t,this}getNormalMatrix(t){return this.setFromMatrix4(t).invert().transpose()}transposeIntoArray(t){let e=this.elements;return t[0]=e[0],t[1]=e[3],t[2]=e[6],t[3]=e[1],t[4]=e[4],t[5]=e[7],t[6]=e[2],t[7]=e[5],t[8]=e[8],this}setUvTransform(t,e,n,i,r,c,a){let l=Math.cos(r),h=Math.sin(r);return this.set(n*l,n*h,-n*(l*c+h*a)+c+t,-i*h,i*l,-i*(-h*c+l*a)+a+e,0,0,1),this}scale(t,e){return xo("Matrix3: .scale() is deprecated. Use .makeScale() instead."),this.premultiply(Ia.makeScale(t,e)),this}rotate(t){return xo("Matrix3: .rotate() is deprecated. Use .makeRotation() instead."),this.premultiply(Ia.makeRotation(-t)),this}translate(t,e){return xo("Matrix3: .translate() is deprecated. Use .makeTranslation() instead."),this.premultiply(Ia.makeTranslation(t,e)),this}makeTranslation(t,e){return t.isVector2?this.set(1,0,t.x,0,1,t.y,0,0,1):this.set(1,0,t,0,1,e,0,0,1),this}makeRotation(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,n,e,0,0,0,1),this}makeScale(t,e){return this.set(t,0,0,0,e,0,0,0,1),this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<9;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<9;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t}clone(){return new this.constructor().fromArray(this.elements)}},Ia=new kt,Tl=new kt().set(.4123908,.3575843,.1804808,.212639,.7151687,.0721923,.0193308,.1191948,.9505322),Al=new kt().set(3.2409699,-1.5373832,-.4986108,-.9692436,1.8759675,.0415551,.0556301,-.203977,1.0569715);function Zu(){let s={enabled:!0,workingColorSpace:Qa,spaces:{},convert:function(i,r,c){return this.enabled===!1||r===c||!r||!c||(this.spaces[r].transfer===go&&(i.r=gi(i.r),i.g=gi(i.g),i.b=gi(i.b)),this.spaces[r].primaries!==this.spaces[c].primaries&&(i.applyMatrix3(this.spaces[r].toXYZ),i.applyMatrix3(this.spaces[c].fromXYZ)),this.spaces[c].transfer===go&&(i.r=Os(i.r),i.g=Os(i.g),i.b=Os(i.b))),i},workingToColorSpace:function(i,r){return this.convert(i,this.workingColorSpace,r)},colorSpaceToWorking:function(i,r){return this.convert(i,r,this.workingColorSpace)},getPrimaries:function(i){return this.spaces[i].primaries},getTransfer:function(i){return i===dc?tc:this.spaces[i].transfer},getToneMappingMode:function(i){return this.spaces[i].outputColorSpaceConfig.toneMappingMode||"standard"},getLuminanceCoefficients:function(i,r=this.workingColorSpace){return i.fromArray(this.spaces[r].luminanceCoefficients)},define:function(i){Object.assign(this.spaces,i)},_getMatrix:function(i,r,c){return i.copy(this.spaces[c].fromXYZ).multiply(this.spaces[r].toXYZ)},_getDrawingBufferColorSpace:function(i){return this.spaces[i].outputColorSpaceConfig.drawingBufferColorSpace},_getUnpackColorSpace:function(i=this.workingColorSpace){return this.spaces[i].workingColorSpaceConfig.unpackColorSpace}},t=[.64,.33,.3,.6,.15,.06],e=[.2126,.7152,.0722],n=[.3127,.329];return s.define({[Qa]:{primaries:t,whitePoint:n,transfer:tc,toXYZ:Tl,fromXYZ:Al,luminanceCoefficients:e,workingColorSpaceConfig:{unpackColorSpace:kn},outputColorSpaceConfig:{drawingBufferColorSpace:kn}},[kn]:{primaries:t,whitePoint:n,transfer:go,toXYZ:Tl,fromXYZ:Al,luminanceCoefficients:e,outputColorSpaceConfig:{drawingBufferColorSpace:kn}}}),s}var Nn=Zu();function gi(s){return s<.04045?s*.0773993808:Math.pow(s*.9478672986+.0521327014,2.4)}function Os(s){return s<.0031308?s*12.92:1.055*Math.pow(s,.41666)-.055}var Rs,vo=class{static getDataURL(t,e="image/png"){if(/^data:/i.test(t.src)||typeof HTMLCanvasElement>"u")return t.src;let n;if(t instanceof HTMLCanvasElement)n=t;else{Rs===void 0&&(Rs=ec("canvas")),Rs.width=t.width,Rs.height=t.height;let i=Rs.getContext("2d");t instanceof ImageData?i.putImageData(t,0,0):i.drawImage(t,0,0,t.width,t.height),n=Rs}return n.toDataURL(e)}static sRGBToLinear(t){if(typeof HTMLImageElement<"u"&&t instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&t instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&t instanceof ImageBitmap){let e=ec("canvas");e.width=t.width,e.height=t.height;let n=e.getContext("2d");n.drawImage(t,0,0,t.width,t.height);let i=n.getImageData(0,0,t.width,t.height),r=i.data;for(let c=0;c<r.length;c++)r[c]=gi(r[c]/255)*255;return n.putImageData(i,0,0),e}else if(t.data){let e=t.data.slice(0);for(let n=0;n<e.length;n++)e instanceof Uint8Array||e instanceof Uint8ClampedArray?e[n]=Math.floor(gi(e[n]/255)*255):e[n]=gi(e[n]);return{data:e,width:t.width,height:t.height}}else return Ne("ImageUtils.sRGBToLinear(): Unsupported image type. No color space conversion applied."),t}},ju=0,Mo=class{constructor(t=null){this.isTextureSource=!0,Object.defineProperty(this,"id",{value:ju++}),this.uuid=Oo(),this.data=t,this.dataReady=!0,this.version=0}getSize(t){let e=this.data;return typeof HTMLVideoElement<"u"&&e instanceof HTMLVideoElement?t.set(e.videoWidth,e.videoHeight,0):typeof VideoFrame<"u"&&e instanceof VideoFrame?t.set(e.displayWidth,e.displayHeight,0):e!==null?t.set(e.width||0,e.height||0,e.depth||0):t.set(0,0,0),t}set needsUpdate(t){t===!0&&this.version++}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.images[this.uuid]!==void 0)return t.images[this.uuid];let n={uuid:this.uuid,url:""},i=this.data;if(i!==null){let r;if(Array.isArray(i)){r=[];for(let c=0,a=i.length;c<a;c++)i[c].isDataTexture?r.push(La(i[c].image)):r.push(La(i[c]))}else r=La(i);n.url=r}return e||(t.images[this.uuid]=n),n}};function La(s){return typeof HTMLImageElement<"u"&&s instanceof HTMLImageElement||typeof HTMLCanvasElement<"u"&&s instanceof HTMLCanvasElement||typeof ImageBitmap<"u"&&s instanceof ImageBitmap?vo.getDataURL(s):s.data?{data:Array.from(s.data),width:s.width,height:s.height,type:s.data.constructor.name}:(Ne("Texture: Unable to serialize Texture."),{})}var Ju=0,Da=new Y,zs=class s extends is{constructor(t=s.DEFAULT_IMAGE,e=s.DEFAULT_MAPPING,n=Ar,i=Ar,r=Gl,c=Wl,a=Yl,l=Xl,h=s.DEFAULT_ANISOTROPY,u=dc){super(),this.isTexture=!0,Object.defineProperty(this,"id",{value:Ju++}),this.uuid=Oo(),this.name="",this.source=new Mo(t),this.mipmaps=[],this.mapping=e,this.channel=0,this.wrapS=n,this.wrapT=i,this.magFilter=r,this.minFilter=c,this.anisotropy=h,this.format=a,this.internalFormat=null,this.type=l,this.offset=new ke(0,0),this.repeat=new ke(1,1),this.center=new ke(0,0),this.rotation=0,this.matrixAutoUpdate=!0,this.matrix=new kt,this.generateMipmaps=!0,this.mipmapsAutoUpdate=!0,this.premultiplyAlpha=!1,this.flipY=!0,this.unpackAlignment=4,this.colorSpace=u,this.userData={},this.updateRanges=[],this.version=0,this.onUpdate=null,this.renderTarget=null,this.isRenderTargetTexture=!1,this.isArrayTexture=!!(t&&t.depth&&t.depth>1),this.pmremVersion=0,this.isPMREMTexture=!1,this.normalized=!1}get width(){return this.source.getSize(Da).x}get height(){return this.source.getSize(Da).y}get depth(){return this.source.getSize(Da).z}get image(){return this.source.data}set image(t){this.source.data=t}updateMatrix(){this.matrix.setUvTransform(this.offset.x,this.offset.y,this.repeat.x,this.repeat.y,this.rotation,this.center.x,this.center.y)}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}clone(){return new this.constructor().copy(this)}copy(t){return this.name=t.name,this.source=t.source,this.mipmaps=t.mipmaps.slice(0),this.mapping=t.mapping,this.channel=t.channel,this.wrapS=t.wrapS,this.wrapT=t.wrapT,this.magFilter=t.magFilter,this.minFilter=t.minFilter,this.anisotropy=t.anisotropy,this.format=t.format,this.internalFormat=t.internalFormat,this.type=t.type,this.normalized=t.normalized,this.offset.copy(t.offset),this.repeat.copy(t.repeat),this.center.copy(t.center),this.rotation=t.rotation,this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrix.copy(t.matrix),this.generateMipmaps=t.generateMipmaps,this.mipmapsAutoUpdate=t.mipmapsAutoUpdate,this.premultiplyAlpha=t.premultiplyAlpha,this.flipY=t.flipY,this.unpackAlignment=t.unpackAlignment,this.colorSpace=t.colorSpace,this.renderTarget=t.renderTarget,this.isRenderTargetTexture=t.isRenderTargetTexture,this.isPMREMTexture=t.isPMREMTexture,this.isArrayTexture=t.isArrayTexture,this.userData=JSON.parse(JSON.stringify(t.userData)),this.needsUpdate=!0,this}setValues(t){for(let e in t){let n=t[e];if(n===void 0){Ne(`Texture.setValues(): parameter '${e}' has value of undefined.`);continue}let i=this[e];if(i===void 0){Ne(`Texture.setValues(): property '${e}' does not exist.`);continue}i&&n&&i.isVector2&&n.isVector2||i&&n&&i.isVector3&&n.isVector3||i&&n&&i.isMatrix3&&n.isMatrix3?i.copy(n):this[e]=n}}toJSON(t){let e=t===void 0||typeof t=="string";if(!e&&t.textures[this.uuid]!==void 0)return t.textures[this.uuid];let n={metadata:{version:4.7,type:"Texture",generator:"Texture.toJSON"},uuid:this.uuid,name:this.name,image:this.source.toJSON(t).uuid,mapping:this.mapping,channel:this.channel,repeat:[this.repeat.x,this.repeat.y],offset:[this.offset.x,this.offset.y],center:[this.center.x,this.center.y],rotation:this.rotation,wrap:[this.wrapS,this.wrapT],format:this.format,internalFormat:this.internalFormat,type:this.type,normalized:this.normalized,colorSpace:this.colorSpace,minFilter:this.minFilter,magFilter:this.magFilter,anisotropy:this.anisotropy,flipY:this.flipY,generateMipmaps:this.generateMipmaps,mipmapsAutoUpdate:this.mipmapsAutoUpdate,premultiplyAlpha:this.premultiplyAlpha,unpackAlignment:this.unpackAlignment};return Object.keys(this.userData).length>0&&(n.userData=this.userData),e||(t.textures[this.uuid]=n),n}dispose(){this.dispatchEvent({type:"dispose"})}transformUv(t){if(this.mapping!==fc)return t;if(t.applyMatrix3(this.matrix),t.x<0||t.x>1)switch(this.wrapS){case Ya:t.x=t.x-Math.floor(t.x);break;case Ar:t.x=t.x<0?0:1;break;case Za:Math.abs(Math.floor(t.x)%2)===1?t.x=Math.ceil(t.x)-t.x:t.x=t.x-Math.floor(t.x);break}if(t.y<0||t.y>1)switch(this.wrapT){case Ya:t.y=t.y-Math.floor(t.y);break;case Ar:t.y=t.y<0?0:1;break;case Za:Math.abs(Math.floor(t.y)%2)===1?t.y=Math.ceil(t.y)-t.y:t.y=t.y-Math.floor(t.y);break}return this.flipY&&(t.y=1-t.y),t}set needsUpdate(t){t===!0&&(this.version++,this.source.needsUpdate=!0)}set needsPMREMUpdate(t){t===!0&&this.pmremVersion++}};zs.DEFAULT_IMAGE=null;zs.DEFAULT_MAPPING=fc;zs.DEFAULT_ANISOTROPY=1;var nc=class{static{this.prototype.isVector4=!0}constructor(t=0,e=0,n=0,i=1){this.x=t,this.y=e,this.z=n,this.w=i}get width(){return this.z}set width(t){this.z=t}get height(){return this.w}set height(t){this.w=t}set(t,e,n,i){return this.x=t,this.y=e,this.z=n,this.w=i,this}setScalar(t){return this.x=t,this.y=t,this.z=t,this.w=t,this}setX(t){return this.x=t,this}setY(t){return this.y=t,this}setZ(t){return this.z=t,this}setW(t){return this.w=t,this}setComponent(t,e){switch(t){case 0:this.x=e;break;case 1:this.y=e;break;case 2:this.z=e;break;case 3:this.w=e;break;default:throw new Error("THREE.Vector4: index is out of range: "+t)}return this}getComponent(t){switch(t){case 0:return this.x;case 1:return this.y;case 2:return this.z;case 3:return this.w;default:throw new Error("THREE.Vector4: index is out of range: "+t)}}clone(){return new this.constructor(this.x,this.y,this.z,this.w)}copy(t){return this.x=t.x,this.y=t.y,this.z=t.z,this.w=t.w!==void 0?t.w:1,this}add(t){return this.x+=t.x,this.y+=t.y,this.z+=t.z,this.w+=t.w,this}addScalar(t){return this.x+=t,this.y+=t,this.z+=t,this.w+=t,this}addVectors(t,e){return this.x=t.x+e.x,this.y=t.y+e.y,this.z=t.z+e.z,this.w=t.w+e.w,this}addScaledVector(t,e){return this.x+=t.x*e,this.y+=t.y*e,this.z+=t.z*e,this.w+=t.w*e,this}sub(t){return this.x-=t.x,this.y-=t.y,this.z-=t.z,this.w-=t.w,this}subScalar(t){return this.x-=t,this.y-=t,this.z-=t,this.w-=t,this}subVectors(t,e){return this.x=t.x-e.x,this.y=t.y-e.y,this.z=t.z-e.z,this.w=t.w-e.w,this}multiply(t){return this.x*=t.x,this.y*=t.y,this.z*=t.z,this.w*=t.w,this}multiplyScalar(t){return this.x*=t,this.y*=t,this.z*=t,this.w*=t,this}applyMatrix4(t){let e=this.x,n=this.y,i=this.z,r=this.w,c=t.elements;return this.x=c[0]*e+c[4]*n+c[8]*i+c[12]*r,this.y=c[1]*e+c[5]*n+c[9]*i+c[13]*r,this.z=c[2]*e+c[6]*n+c[10]*i+c[14]*r,this.w=c[3]*e+c[7]*n+c[11]*i+c[15]*r,this}divide(t){return this.x/=t.x,this.y/=t.y,this.z/=t.z,this.w/=t.w,this}divideScalar(t){return this.multiplyScalar(1/t)}setAxisAngleFromQuaternion(t){this.w=2*Math.acos(t.w);let e=Math.sqrt(1-t.w*t.w);return e<1e-4?(this.x=1,this.y=0,this.z=0):(this.x=t.x/e,this.y=t.y/e,this.z=t.z/e),this}setAxisAngleFromRotationMatrix(t){let e,n,i,r,l=t.elements,h=l[0],u=l[4],f=l[8],o=l[1],d=l[5],p=l[9],m=l[2],g=l[6],x=l[10];if(Math.abs(u-o)<.01&&Math.abs(f-m)<.01&&Math.abs(p-g)<.01){if(Math.abs(u+o)<.1&&Math.abs(f+m)<.1&&Math.abs(p+g)<.1&&Math.abs(h+d+x-3)<.1)return this.set(1,0,0,0),this;e=Math.PI;let _=(h+1)/2,v=(d+1)/2,y=(x+1)/2,M=(u+o)/4,T=(f+m)/4,S=(p+g)/4;return _>v&&_>y?_<.01?(n=0,i=.707106781,r=.707106781):(n=Math.sqrt(_),i=M/n,r=T/n):v>y?v<.01?(n=.707106781,i=0,r=.707106781):(i=Math.sqrt(v),n=M/i,r=S/i):y<.01?(n=.707106781,i=.707106781,r=0):(r=Math.sqrt(y),n=T/r,i=S/r),this.set(n,i,r,e),this}let b=Math.sqrt((g-p)*(g-p)+(f-m)*(f-m)+(o-u)*(o-u));return Math.abs(b)<.001&&(b=1),this.x=(g-p)/b,this.y=(f-m)/b,this.z=(o-u)/b,this.w=Math.acos((h+d+x-1)/2),this}setFromMatrixPosition(t){let e=t.elements;return this.x=e[12],this.y=e[13],this.z=e[14],this.w=e[15],this}min(t){return this.x=Math.min(this.x,t.x),this.y=Math.min(this.y,t.y),this.z=Math.min(this.z,t.z),this.w=Math.min(this.w,t.w),this}max(t){return this.x=Math.max(this.x,t.x),this.y=Math.max(this.y,t.y),this.z=Math.max(this.z,t.z),this.w=Math.max(this.w,t.w),this}clamp(t,e){return this.x=Vt(this.x,t.x,e.x),this.y=Vt(this.y,t.y,e.y),this.z=Vt(this.z,t.z,e.z),this.w=Vt(this.w,t.w,e.w),this}clampScalar(t,e){return this.x=Vt(this.x,t,e),this.y=Vt(this.y,t,e),this.z=Vt(this.z,t,e),this.w=Vt(this.w,t,e),this}clampLength(t,e){let n=this.length();return this.divideScalar(n||1).multiplyScalar(Vt(n,t,e))}floor(){return this.x=Math.floor(this.x),this.y=Math.floor(this.y),this.z=Math.floor(this.z),this.w=Math.floor(this.w),this}ceil(){return this.x=Math.ceil(this.x),this.y=Math.ceil(this.y),this.z=Math.ceil(this.z),this.w=Math.ceil(this.w),this}round(){return this.x=Math.round(this.x),this.y=Math.round(this.y),this.z=Math.round(this.z),this.w=Math.round(this.w),this}roundToZero(){return this.x=Math.trunc(this.x),this.y=Math.trunc(this.y),this.z=Math.trunc(this.z),this.w=Math.trunc(this.w),this}negate(){return this.x=-this.x,this.y=-this.y,this.z=-this.z,this.w=-this.w,this}dot(t){return this.x*t.x+this.y*t.y+this.z*t.z+this.w*t.w}lengthSq(){return this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w}length(){return Math.sqrt(this.x*this.x+this.y*this.y+this.z*this.z+this.w*this.w)}manhattanLength(){return Math.abs(this.x)+Math.abs(this.y)+Math.abs(this.z)+Math.abs(this.w)}normalize(){return this.divideScalar(this.length()||1)}setLength(t){return this.normalize().multiplyScalar(t)}lerp(t,e){return this.x+=(t.x-this.x)*e,this.y+=(t.y-this.y)*e,this.z+=(t.z-this.z)*e,this.w+=(t.w-this.w)*e,this}lerpVectors(t,e,n){return this.x=t.x+(e.x-t.x)*n,this.y=t.y+(e.y-t.y)*n,this.z=t.z+(e.z-t.z)*n,this.w=t.w+(e.w-t.w)*n,this}equals(t){return t.x===this.x&&t.y===this.y&&t.z===this.z&&t.w===this.w}fromArray(t,e=0){return this.x=t[e],this.y=t[e+1],this.z=t[e+2],this.w=t[e+3],this}toArray(t=[],e=0){return t[e]=this.x,t[e+1]=this.y,t[e+2]=this.z,t[e+3]=this.w,t}fromBufferAttribute(t,e){return this.x=t.getX(e),this.y=t.getY(e),this.z=t.getZ(e),this.w=t.getW(e),this}random(){return this.x=Math.random(),this.y=Math.random(),this.z=Math.random(),this.w=Math.random(),this}*[Symbol.iterator](){yield this.x,yield this.y,yield this.z,yield this.w}};var wn=class s{static{this.prototype.isMatrix4=!0}constructor(t,e,n,i,r,c,a,l,h,u,f,o,d,p,m,g){this.elements=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],t!==void 0&&this.set(t,e,n,i,r,c,a,l,h,u,f,o,d,p,m,g)}set(t,e,n,i,r,c,a,l,h,u,f,o,d,p,m,g){let x=this.elements;return x[0]=t,x[4]=e,x[8]=n,x[12]=i,x[1]=r,x[5]=c,x[9]=a,x[13]=l,x[2]=h,x[6]=u,x[10]=f,x[14]=o,x[3]=d,x[7]=p,x[11]=m,x[15]=g,this}identity(){return this.set(1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1),this}clone(){return new s().fromArray(this.elements)}copy(t){let e=this.elements,n=t.elements;return e[0]=n[0],e[1]=n[1],e[2]=n[2],e[3]=n[3],e[4]=n[4],e[5]=n[5],e[6]=n[6],e[7]=n[7],e[8]=n[8],e[9]=n[9],e[10]=n[10],e[11]=n[11],e[12]=n[12],e[13]=n[13],e[14]=n[14],e[15]=n[15],this}copyPosition(t){let e=this.elements,n=t.elements;return e[12]=n[12],e[13]=n[13],e[14]=n[14],this}setFromMatrix3(t){let e=t.elements;return this.set(e[0],e[3],e[6],0,e[1],e[4],e[7],0,e[2],e[5],e[8],0,0,0,0,1),this}extractBasis(t,e,n){return this.determinantAffine()===0?(t.set(1,0,0),e.set(0,1,0),n.set(0,0,1),this):(t.setFromMatrixColumn(this,0),e.setFromMatrixColumn(this,1),n.setFromMatrixColumn(this,2),this)}makeBasis(t,e,n){return this.set(t.x,e.x,n.x,0,t.y,e.y,n.y,0,t.z,e.z,n.z,0,0,0,0,1),this}extractRotation(t){if(t.determinantAffine()===0)return this.identity();let e=this.elements,n=t.elements,i=1/Is.setFromMatrixColumn(t,0).length(),r=1/Is.setFromMatrixColumn(t,1).length(),c=1/Is.setFromMatrixColumn(t,2).length();return e[0]=n[0]*i,e[1]=n[1]*i,e[2]=n[2]*i,e[3]=0,e[4]=n[4]*r,e[5]=n[5]*r,e[6]=n[6]*r,e[7]=0,e[8]=n[8]*c,e[9]=n[9]*c,e[10]=n[10]*c,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromEuler(t){let e=this.elements,n=t.x,i=t.y,r=t.z,c=Math.cos(n),a=Math.sin(n),l=Math.cos(i),h=Math.sin(i),u=Math.cos(r),f=Math.sin(r);if(t.order==="XYZ"){let o=c*u,d=c*f,p=a*u,m=a*f;e[0]=l*u,e[4]=-l*f,e[8]=h,e[1]=d+p*h,e[5]=o-m*h,e[9]=-a*l,e[2]=m-o*h,e[6]=p+d*h,e[10]=c*l}else if(t.order==="YXZ"){let o=l*u,d=l*f,p=h*u,m=h*f;e[0]=o+m*a,e[4]=p*a-d,e[8]=c*h,e[1]=c*f,e[5]=c*u,e[9]=-a,e[2]=d*a-p,e[6]=m+o*a,e[10]=c*l}else if(t.order==="ZXY"){let o=l*u,d=l*f,p=h*u,m=h*f;e[0]=o-m*a,e[4]=-c*f,e[8]=p+d*a,e[1]=d+p*a,e[5]=c*u,e[9]=m-o*a,e[2]=-c*h,e[6]=a,e[10]=c*l}else if(t.order==="ZYX"){let o=c*u,d=c*f,p=a*u,m=a*f;e[0]=l*u,e[4]=p*h-d,e[8]=o*h+m,e[1]=l*f,e[5]=m*h+o,e[9]=d*h-p,e[2]=-h,e[6]=a*l,e[10]=c*l}else if(t.order==="YZX"){let o=c*l,d=c*h,p=a*l,m=a*h;e[0]=l*u,e[4]=m-o*f,e[8]=p*f+d,e[1]=f,e[5]=c*u,e[9]=-a*u,e[2]=-h*u,e[6]=d*f+p,e[10]=o-m*f}else if(t.order==="XZY"){let o=c*l,d=c*h,p=a*l,m=a*h;e[0]=l*u,e[4]=-f,e[8]=h*u,e[1]=o*f+m,e[5]=c*u,e[9]=d*f-p,e[2]=p*f-d,e[6]=a*u,e[10]=m*f+o}return e[3]=0,e[7]=0,e[11]=0,e[12]=0,e[13]=0,e[14]=0,e[15]=1,this}makeRotationFromQuaternion(t){return this.compose(Ku,t,$u)}lookAt(t,e,n){let i=this.elements;return Mn.subVectors(t,e),Mn.lengthSq()===0&&(Mn.z=1),Mn.normalize(),Ci.crossVectors(n,Mn),Ci.lengthSq()===0&&(Math.abs(n.z)===1?Mn.x+=1e-4:Mn.z+=1e-4,Mn.normalize(),Ci.crossVectors(n,Mn)),Ci.normalize(),oo.crossVectors(Mn,Ci),i[0]=Ci.x,i[4]=oo.x,i[8]=Mn.x,i[1]=Ci.y,i[5]=oo.y,i[9]=Mn.y,i[2]=Ci.z,i[6]=oo.z,i[10]=Mn.z,this}multiply(t){return this.multiplyMatrices(this,t)}premultiply(t){return this.multiplyMatrices(t,this)}multiplyMatrices(t,e){let n=t.elements,i=e.elements,r=this.elements,c=n[0],a=n[4],l=n[8],h=n[12],u=n[1],f=n[5],o=n[9],d=n[13],p=n[2],m=n[6],g=n[10],x=n[14],b=n[3],_=n[7],v=n[11],y=n[15],M=i[0],T=i[4],S=i[8],w=i[12],E=i[1],R=i[5],A=i[9],C=i[13],P=i[2],I=i[6],L=i[10],F=i[14],N=i[3],k=i[7],X=i[11],O=i[15];return r[0]=c*M+a*E+l*P+h*N,r[4]=c*T+a*R+l*I+h*k,r[8]=c*S+a*A+l*L+h*X,r[12]=c*w+a*C+l*F+h*O,r[1]=u*M+f*E+o*P+d*N,r[5]=u*T+f*R+o*I+d*k,r[9]=u*S+f*A+o*L+d*X,r[13]=u*w+f*C+o*F+d*O,r[2]=p*M+m*E+g*P+x*N,r[6]=p*T+m*R+g*I+x*k,r[10]=p*S+m*A+g*L+x*X,r[14]=p*w+m*C+g*F+x*O,r[3]=b*M+_*E+v*P+y*N,r[7]=b*T+_*R+v*I+y*k,r[11]=b*S+_*A+v*L+y*X,r[15]=b*w+_*C+v*F+y*O,this}multiplyScalar(t){let e=this.elements;return e[0]*=t,e[4]*=t,e[8]*=t,e[12]*=t,e[1]*=t,e[5]*=t,e[9]*=t,e[13]*=t,e[2]*=t,e[6]*=t,e[10]*=t,e[14]*=t,e[3]*=t,e[7]*=t,e[11]*=t,e[15]*=t,this}determinant(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[12],c=t[1],a=t[5],l=t[9],h=t[13],u=t[2],f=t[6],o=t[10],d=t[14],p=t[3],m=t[7],g=t[11],x=t[15],b=l*d-h*o,_=a*d-h*f,v=a*o-l*f,y=c*d-h*u,M=c*o-l*u,T=c*f-a*u;return e*(m*b-g*_+x*v)-n*(p*b-g*y+x*M)+i*(p*_-m*y+x*T)-r*(p*v-m*M+g*T)}determinantAffine(){let t=this.elements,e=t[0],n=t[4],i=t[8],r=t[1],c=t[5],a=t[9],l=t[2],h=t[6],u=t[10];return e*(c*u-a*h)-n*(r*u-a*l)+i*(r*h-c*l)}transpose(){let t=this.elements,e;return e=t[1],t[1]=t[4],t[4]=e,e=t[2],t[2]=t[8],t[8]=e,e=t[6],t[6]=t[9],t[9]=e,e=t[3],t[3]=t[12],t[12]=e,e=t[7],t[7]=t[13],t[13]=e,e=t[11],t[11]=t[14],t[14]=e,this}setPosition(t,e,n){let i=this.elements;return t.isVector3?(i[12]=t.x,i[13]=t.y,i[14]=t.z):(i[12]=t,i[13]=e,i[14]=n),this}invert(){let t=this.elements,e=t[0],n=t[1],i=t[2],r=t[3],c=t[4],a=t[5],l=t[6],h=t[7],u=t[8],f=t[9],o=t[10],d=t[11],p=t[12],m=t[13],g=t[14],x=t[15],b=e*a-n*c,_=e*l-i*c,v=e*h-r*c,y=n*l-i*a,M=n*h-r*a,T=i*h-r*l,S=u*m-f*p,w=u*g-o*p,E=u*x-d*p,R=f*g-o*m,A=f*x-d*m,C=o*x-d*g,P=b*C-_*A+v*R+y*E-M*w+T*S;if(P===0)return this.set(0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0);let I=1/P;return t[0]=(a*C-l*A+h*R)*I,t[1]=(i*A-n*C-r*R)*I,t[2]=(m*T-g*M+x*y)*I,t[3]=(o*M-f*T-d*y)*I,t[4]=(l*E-c*C-h*w)*I,t[5]=(e*C-i*E+r*w)*I,t[6]=(g*v-p*T-x*_)*I,t[7]=(u*T-o*v+d*_)*I,t[8]=(c*A-a*E+h*S)*I,t[9]=(n*E-e*A-r*S)*I,t[10]=(p*M-m*v+x*b)*I,t[11]=(f*v-u*M-d*b)*I,t[12]=(a*w-c*R-l*S)*I,t[13]=(e*R-n*w+i*S)*I,t[14]=(m*_-p*y-g*b)*I,t[15]=(u*y-f*_+o*b)*I,this}scale(t){let e=this.elements,n=t.x,i=t.y,r=t.z;return e[0]*=n,e[4]*=i,e[8]*=r,e[1]*=n,e[5]*=i,e[9]*=r,e[2]*=n,e[6]*=i,e[10]*=r,e[3]*=n,e[7]*=i,e[11]*=r,this}getMaxScaleOnAxis(){let t=this.elements,e=t[0]*t[0]+t[1]*t[1]+t[2]*t[2],n=t[4]*t[4]+t[5]*t[5]+t[6]*t[6],i=t[8]*t[8]+t[9]*t[9]+t[10]*t[10];return Math.sqrt(Math.max(e,n,i))}makeTranslation(t,e,n){return t.isVector3?this.set(1,0,0,t.x,0,1,0,t.y,0,0,1,t.z,0,0,0,1):this.set(1,0,0,t,0,1,0,e,0,0,1,n,0,0,0,1),this}makeRotationX(t){let e=Math.cos(t),n=Math.sin(t);return this.set(1,0,0,0,0,e,-n,0,0,n,e,0,0,0,0,1),this}makeRotationY(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,0,n,0,0,1,0,0,-n,0,e,0,0,0,0,1),this}makeRotationZ(t){let e=Math.cos(t),n=Math.sin(t);return this.set(e,-n,0,0,n,e,0,0,0,0,1,0,0,0,0,1),this}makeRotationAxis(t,e){let n=Math.cos(e),i=Math.sin(e),r=1-n,c=t.x,a=t.y,l=t.z,h=r*c,u=r*a;return this.set(h*c+n,h*a-i*l,h*l+i*a,0,h*a+i*l,u*a+n,u*l-i*c,0,h*l-i*a,u*l+i*c,r*l*l+n,0,0,0,0,1),this}makeScale(t,e,n){return this.set(t,0,0,0,0,e,0,0,0,0,n,0,0,0,0,1),this}makeShear(t,e,n,i,r,c){return this.set(1,n,r,0,t,1,c,0,e,i,1,0,0,0,0,1),this}compose(t,e,n){let i=this.elements,r=e._x,c=e._y,a=e._z,l=e._w,h=r+r,u=c+c,f=a+a,o=r*h,d=r*u,p=r*f,m=c*u,g=c*f,x=a*f,b=l*h,_=l*u,v=l*f,y=n.x,M=n.y,T=n.z;return i[0]=(1-(m+x))*y,i[1]=(d+v)*y,i[2]=(p-_)*y,i[3]=0,i[4]=(d-v)*M,i[5]=(1-(o+x))*M,i[6]=(g+b)*M,i[7]=0,i[8]=(p+_)*T,i[9]=(g-b)*T,i[10]=(1-(o+m))*T,i[11]=0,i[12]=t.x,i[13]=t.y,i[14]=t.z,i[15]=1,this}decompose(t,e,n){let i=this.elements;t.x=i[12],t.y=i[13],t.z=i[14];let r=this.determinantAffine();if(r===0)return n.set(1,1,1),e.identity(),this;let c=Is.set(i[0],i[1],i[2]).length(),a=Is.set(i[4],i[5],i[6]).length(),l=Is.set(i[8],i[9],i[10]).length();r<0&&(c=-c),jn.copy(this);let h=1/c,u=1/a,f=1/l;return jn.elements[0]*=h,jn.elements[1]*=h,jn.elements[2]*=h,jn.elements[4]*=u,jn.elements[5]*=u,jn.elements[6]*=u,jn.elements[8]*=f,jn.elements[9]*=f,jn.elements[10]*=f,e.setFromRotationMatrix(jn),n.x=c,n.y=a,n.z=l,this}makePerspective(t,e,n,i,r,c,a=Er,l=!1){let h=this.elements,u=2*r/(e-t),f=2*r/(n-i),o=(e+t)/(e-t),d=(n+i)/(n-i),p,m;if(l)p=r/(c-r),m=c*r/(c-r);else if(a===Er)p=-(c+r)/(c-r),m=-2*c*r/(c-r);else if(a===bo)p=-c/(c-r),m=-c*r/(c-r);else throw new Error("THREE.Matrix4.makePerspective(): Invalid coordinate system: "+a);return h[0]=u,h[4]=0,h[8]=o,h[12]=0,h[1]=0,h[5]=f,h[9]=d,h[13]=0,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=-1,h[15]=0,this}makeOrthographic(t,e,n,i,r,c,a=Er,l=!1){let h=this.elements,u=2/(e-t),f=2/(n-i),o=-(e+t)/(e-t),d=-(n+i)/(n-i),p,m;if(l)p=1/(c-r),m=c/(c-r);else if(a===Er)p=-2/(c-r),m=-(c+r)/(c-r);else if(a===bo)p=-1/(c-r),m=-r/(c-r);else throw new Error("THREE.Matrix4.makeOrthographic(): Invalid coordinate system: "+a);return h[0]=u,h[4]=0,h[8]=0,h[12]=o,h[1]=0,h[5]=f,h[9]=0,h[13]=d,h[2]=0,h[6]=0,h[10]=p,h[14]=m,h[3]=0,h[7]=0,h[11]=0,h[15]=1,this}equals(t){let e=this.elements,n=t.elements;for(let i=0;i<16;i++)if(e[i]!==n[i])return!1;return!0}fromArray(t,e=0){for(let n=0;n<16;n++)this.elements[n]=t[n+e];return this}toArray(t=[],e=0){let n=this.elements;return t[e]=n[0],t[e+1]=n[1],t[e+2]=n[2],t[e+3]=n[3],t[e+4]=n[4],t[e+5]=n[5],t[e+6]=n[6],t[e+7]=n[7],t[e+8]=n[8],t[e+9]=n[9],t[e+10]=n[10],t[e+11]=n[11],t[e+12]=n[12],t[e+13]=n[13],t[e+14]=n[14],t[e+15]=n[15],t}},Is=new Y,jn=new wn,Ku=new Y(0,0,0),$u=new Y(1,1,1),Ci=new Y,oo=new Y,Mn=new Y,El=new wn,Pl=new yi,ss=class s{constructor(t=0,e=0,n=0,i=s.DEFAULT_ORDER){this.isEuler=!0,this._x=t,this._y=e,this._z=n,this._order=i}get x(){return this._x}set x(t){this._x=t,this._onChangeCallback()}get y(){return this._y}set y(t){this._y=t,this._onChangeCallback()}get z(){return this._z}set z(t){this._z=t,this._onChangeCallback()}get order(){return this._order}set order(t){this._order=t,this._onChangeCallback()}set(t,e,n,i=this._order){return this._x=t,this._y=e,this._z=n,this._order=i,this._onChangeCallback(),this}clone(){return new this.constructor(this._x,this._y,this._z,this._order)}copy(t){return this._x=t._x,this._y=t._y,this._z=t._z,this._order=t._order,this._onChangeCallback(),this}setFromRotationMatrix(t,e=this._order,n=!0){let i=t.elements,r=i[0],c=i[4],a=i[8],l=i[1],h=i[5],u=i[9],f=i[2],o=i[6],d=i[10];switch(e){case"XYZ":this._y=Math.asin(Vt(a,-1,1)),Math.abs(a)<.9999999?(this._x=Math.atan2(-u,d),this._z=Math.atan2(-c,r)):(this._x=Math.atan2(o,h),this._z=0);break;case"YXZ":this._x=Math.asin(-Vt(u,-1,1)),Math.abs(u)<.9999999?(this._y=Math.atan2(a,d),this._z=Math.atan2(l,h)):(this._y=Math.atan2(-f,r),this._z=0);break;case"ZXY":this._x=Math.asin(Vt(o,-1,1)),Math.abs(o)<.9999999?(this._y=Math.atan2(-f,d),this._z=Math.atan2(-c,h)):(this._y=0,this._z=Math.atan2(l,r));break;case"ZYX":this._y=Math.asin(-Vt(f,-1,1)),Math.abs(f)<.9999999?(this._x=Math.atan2(o,d),this._z=Math.atan2(l,r)):(this._x=0,this._z=Math.atan2(-c,h));break;case"YZX":this._z=Math.asin(Vt(l,-1,1)),Math.abs(l)<.9999999?(this._x=Math.atan2(-u,h),this._y=Math.atan2(-f,r)):(this._x=0,this._y=Math.atan2(a,d));break;case"XZY":this._z=Math.asin(-Vt(c,-1,1)),Math.abs(c)<.9999999?(this._x=Math.atan2(o,h),this._y=Math.atan2(a,r)):(this._x=Math.atan2(-u,d),this._y=0);break;default:Ne("Euler: .setFromRotationMatrix() encountered an unknown order: "+e)}return this._order=e,n===!0&&this._onChangeCallback(),this}setFromQuaternion(t,e,n){return El.makeRotationFromQuaternion(t),this.setFromRotationMatrix(El,e,n)}setFromVector3(t,e=this._order){return this.set(t.x,t.y,t.z,e)}reorder(t){return Pl.setFromEuler(this),this.setFromQuaternion(Pl,t)}equals(t){return t._x===this._x&&t._y===this._y&&t._z===this._z&&t._order===this._order}fromArray(t){return this._x=t[0],this._y=t[1],this._z=t[2],t[3]!==void 0&&(this._order=t[3]),this._onChangeCallback(),this}toArray(t=[],e=0){return t[e]=this._x,t[e+1]=this._y,t[e+2]=this._z,t[e+3]=this._order,t}_onChange(t){return this._onChangeCallback=t,this}_onChangeCallback(){}*[Symbol.iterator](){yield this._x,yield this._y,yield this._z,yield this._order}};ss.DEFAULT_ORDER="XYZ";var So=class{constructor(){this.mask=1}set(t){this.mask=(1<<t|0)>>>0}enable(t){this.mask|=1<<t|0}enableAll(){this.mask=-1}toggle(t){this.mask^=1<<t|0}disable(t){this.mask&=~(1<<t|0)}disableAll(){this.mask=0}test(t){return(this.mask&t.mask)!==0}isEnabled(t){return(this.mask&(1<<t|0))!==0}},Qu=0,Cl=new Y,Ls=new yi,pi=new wn,ao=new Y,Mr=new Y,tf=new Y,ef=new yi,Rl=new Y(1,0,0),Il=new Y(0,1,0),Ll=new Y(0,0,1),Dl={type:"added"},nf={type:"removed"},Ds={type:"childadded",child:null},Fa={type:"childremoved",child:null},rs=class s extends is{constructor(){super(),this.isObject3D=!0,Object.defineProperty(this,"id",{value:Qu++}),this.uuid=Oo(),this.name="",this.type="Object3D",this.parent=null,this.children=[],this.up=s.DEFAULT_UP.clone();let t=new Y,e=new ss,n=new yi,i=new Y(1,1,1);function r(){n.setFromEuler(e,!1)}function c(){e.setFromQuaternion(n,void 0,!1)}e._onChange(r),n._onChange(c),Object.defineProperties(this,{position:{configurable:!0,enumerable:!0,value:t},rotation:{configurable:!0,enumerable:!0,value:e},quaternion:{configurable:!0,enumerable:!0,value:n},scale:{configurable:!0,enumerable:!0,value:i},modelViewMatrix:{value:new wn},normalMatrix:{value:new kt}}),this.matrix=new wn,this.matrixWorld=new wn,this.matrixAutoUpdate=s.DEFAULT_MATRIX_AUTO_UPDATE,this.matrixWorldAutoUpdate=s.DEFAULT_MATRIX_WORLD_AUTO_UPDATE,this.matrixWorldNeedsUpdate=!1,this.layers=new So,this.visible=!0,this.castShadow=!1,this.receiveShadow=!1,this.frustumCulled=!0,this.renderOrder=0,this.animations=[],this.customDepthMaterial=void 0,this.customDistanceMaterial=void 0,this.static=!1,this.userData={},this.pivot=null}onBeforeShadow(){}onAfterShadow(){}onBeforeRender(){}onAfterRender(){}applyMatrix4(t){this.matrixAutoUpdate&&this.updateMatrix(),this.matrix.premultiply(t),this.matrix.decompose(this.position,this.quaternion,this.scale),this.pivot!==null&&this.position.copy(this.pivot).applyMatrix4(this.matrix).sub(this.pivot)}applyQuaternion(t){return this.quaternion.premultiply(t),this}setRotationFromAxisAngle(t,e){this.quaternion.setFromAxisAngle(t,e)}setRotationFromEuler(t){this.quaternion.setFromEuler(t,!0)}setRotationFromMatrix(t){this.quaternion.setFromRotationMatrix(t)}setRotationFromQuaternion(t){this.quaternion.copy(t)}rotateOnAxis(t,e){return Ls.setFromAxisAngle(t,e),this.quaternion.multiply(Ls),this}rotateOnWorldAxis(t,e){return Ls.setFromAxisAngle(t,e),this.quaternion.premultiply(Ls),this}rotateX(t){return this.rotateOnAxis(Rl,t)}rotateY(t){return this.rotateOnAxis(Il,t)}rotateZ(t){return this.rotateOnAxis(Ll,t)}translateOnAxis(t,e){return Cl.copy(t).applyQuaternion(this.quaternion),this.position.add(Cl.multiplyScalar(e)),this}translateX(t){return this.translateOnAxis(Rl,t)}translateY(t){return this.translateOnAxis(Il,t)}translateZ(t){return this.translateOnAxis(Ll,t)}localToWorld(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(this.matrixWorld)}worldToLocal(t){return this.updateWorldMatrix(!0,!1),t.applyMatrix4(pi.copy(this.matrixWorld).invert())}lookAt(t,e,n){t.isVector3?ao.copy(t):ao.set(t,e,n);let i=this.parent;this.updateWorldMatrix(!0,!1),Mr.setFromMatrixPosition(this.matrixWorld),this.isCamera||this.isLight?pi.lookAt(Mr,ao,this.up):pi.lookAt(ao,Mr,this.up),this.quaternion.setFromRotationMatrix(pi),i&&(pi.extractRotation(i.matrixWorld),Ls.setFromRotationMatrix(pi),this.quaternion.premultiply(Ls.invert()))}add(t){if(arguments.length>1){for(let e=0;e<arguments.length;e++)this.add(arguments[e]);return this}return t===this?(me("Object3D.add: object can't be added as a child of itself.",t),this):(t&&t.isObject3D?(t.removeFromParent(),t.parent=this,this.children.push(t),t.dispatchEvent(Dl),Ds.child=t,this.dispatchEvent(Ds),Ds.child=null):me("Object3D.add: object not an instance of THREE.Object3D.",t),this)}remove(t){if(arguments.length>1){for(let n=0;n<arguments.length;n++)this.remove(arguments[n]);return this}let e=this.children.indexOf(t);return e!==-1&&(t.parent=null,this.children.splice(e,1),t.dispatchEvent(nf),Fa.child=t,this.dispatchEvent(Fa),Fa.child=null),this}removeFromParent(){let t=this.parent;return t!==null&&t.remove(this),this}clear(){return this.remove(...this.children)}attach(t){return this.updateWorldMatrix(!0,!1),pi.copy(this.matrixWorld).invert(),t.parent!==null&&(t.parent.updateWorldMatrix(!0,!1),pi.multiply(t.parent.matrixWorld)),t.applyMatrix4(pi),t.removeFromParent(),t.parent=this,this.children.push(t),t.updateWorldMatrix(!1,!0),t.dispatchEvent(Dl),Ds.child=t,this.dispatchEvent(Ds),Ds.child=null,this}getObjectById(t){return this.getObjectByProperty("id",t)}getObjectByName(t){return this.getObjectByProperty("name",t)}getObjectByProperty(t,e){if(this[t]===e)return this;for(let n=0,i=this.children.length;n<i;n++){let c=this.children[n].getObjectByProperty(t,e);if(c!==void 0)return c}}getObjectsByProperty(t,e,n=[]){this[t]===e&&n.push(this);let i=this.children;for(let r=0,c=i.length;r<c;r++)i[r].getObjectsByProperty(t,e,n);return n}getWorldPosition(t){return this.updateWorldMatrix(!0,!1),t.setFromMatrixPosition(this.matrixWorld)}getWorldQuaternion(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Mr,t,tf),t}getWorldScale(t){return this.updateWorldMatrix(!0,!1),this.matrixWorld.decompose(Mr,ef,t),t}getWorldDirection(t){this.updateWorldMatrix(!0,!1);let e=this.matrixWorld.elements;return t.set(e[8],e[9],e[10]).normalize()}raycast(){}intersectsFrustum(){return!0}traverse(t){t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverse(t)}traverseVisible(t){if(this.visible===!1)return;t(this);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].traverseVisible(t)}traverseAncestors(t){let e=this.parent;e!==null&&(t(e),e.traverseAncestors(t))}updateMatrix(){this.matrix.compose(this.position,this.quaternion,this.scale);let t=this.pivot;if(t!==null){let e=t.x,n=t.y,i=t.z,r=this.matrix.elements;r[12]+=e-r[0]*e-r[4]*n-r[8]*i,r[13]+=n-r[1]*e-r[5]*n-r[9]*i,r[14]+=i-r[2]*e-r[6]*n-r[10]*i}this.matrixWorldNeedsUpdate=!0}updateMatrixWorld(t){this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||t)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,t=!0);let e=this.children;for(let n=0,i=e.length;n<i;n++)e[n].updateMatrixWorld(t)}updateWorldMatrix(t,e,n=!1){let i=this.parent;if(t===!0&&i!==null&&i.updateWorldMatrix(!0,!1),this.matrixAutoUpdate&&this.updateMatrix(),(this.matrixWorldNeedsUpdate||n)&&(this.matrixWorldAutoUpdate===!0&&(this.parent===null?this.matrixWorld.copy(this.matrix):this.matrixWorld.multiplyMatrices(this.parent.matrixWorld,this.matrix)),this.matrixWorldNeedsUpdate=!1,n=!0),e===!0){let r=this.children;for(let c=0,a=r.length;c<a;c++)r[c].updateWorldMatrix(!1,!0,n)}}toJSON(t){let e=t===void 0||typeof t=="string",n={};e&&(t={geometries:{},materials:{},textures:{},images:{},shapes:{},skeletons:{},animations:{},nodes:{}},n.metadata={version:4.7,type:"Object",generator:"Object3D.toJSON"});let i={};i.uuid=this.uuid,i.type=this.type,i.name=this.name,i.castShadow=this.castShadow,i.receiveShadow=this.receiveShadow,i.visible=this.visible,i.frustumCulled=this.frustumCulled,i.renderOrder=this.renderOrder,i.static=this.static,i.matrixAutoUpdate=this.matrixAutoUpdate,Object.keys(this.userData).length>0&&(i.userData=this.userData),i.layers=this.layers.mask,i.matrix=this.matrix.toArray(),i.up=this.up.toArray(),this.pivot!==null&&(i.pivot=this.pivot.toArray()),this.morphTargetDictionary!==void 0&&(i.morphTargetDictionary=Object.assign({},this.morphTargetDictionary)),this.morphTargetInfluences!==void 0&&(i.morphTargetInfluences=this.morphTargetInfluences.slice()),this.isInstancedMesh&&(i.type="InstancedMesh",i.count=this.count,i.instanceMatrix=this.instanceMatrix.toJSON(),this.instanceColor!==null&&(i.instanceColor=this.instanceColor.toJSON())),this.isBatchedMesh&&(i.type="BatchedMesh",i.perObjectFrustumCulled=this.perObjectFrustumCulled,i.sortObjects=this.sortObjects,i.drawRanges=this._drawRanges,i.reservedRanges=this._reservedRanges,i.geometryInfo=this._geometryInfo.map(a=>({...a,boundingBox:a.boundingBox?a.boundingBox.toJSON():void 0,boundingSphere:a.boundingSphere?a.boundingSphere.toJSON():void 0})),i.instanceInfo=this._instanceInfo.map(a=>({...a})),i.availableInstanceIds=this._availableInstanceIds.slice(),i.availableGeometryIds=this._availableGeometryIds.slice(),i.nextIndexStart=this._nextIndexStart,i.nextVertexStart=this._nextVertexStart,i.geometryCount=this._geometryCount,i.maxInstanceCount=this._maxInstanceCount,i.maxVertexCount=this._maxVertexCount,i.maxIndexCount=this._maxIndexCount,i.geometryInitialized=this._geometryInitialized,i.matricesTexture=this._matricesTexture.toJSON(t),i.indirectTexture=this._indirectTexture.toJSON(t),this._colorsTexture!==null&&(i.colorsTexture=this._colorsTexture.toJSON(t)),this.boundingSphere!==null&&(i.boundingSphere=this.boundingSphere.toJSON()),this.boundingBox!==null&&(i.boundingBox=this.boundingBox.toJSON()));function r(a,l){return a[l.uuid]===void 0&&(a[l.uuid]=l.toJSON(t)),l.uuid}if(this.isScene)this.background&&(this.background.isColor?i.background=this.background.toJSON():this.background.isTexture&&(i.background=this.background.toJSON(t).uuid)),this.environment&&this.environment.isTexture&&this.environment.isRenderTargetTexture!==!0&&(i.environment=this.environment.toJSON(t).uuid);else if(this.isMesh||this.isLine||this.isPoints){i.geometry=r(t.geometries,this.geometry);let a=this.geometry.parameters;if(a!==void 0&&a.shapes!==void 0){let l=a.shapes;if(Array.isArray(l))for(let h=0,u=l.length;h<u;h++){let f=l[h];r(t.shapes,f)}else r(t.shapes,l)}}if(this.isSkinnedMesh&&(i.bindMode=this.bindMode,i.bindMatrix=this.bindMatrix.toArray(),this.skeleton!==void 0&&(r(t.skeletons,this.skeleton),i.skeleton=this.skeleton.uuid)),this.material!==void 0)if(Array.isArray(this.material)){let a=[];for(let l=0,h=this.material.length;l<h;l++)a.push(r(t.materials,this.material[l]));i.material=a}else i.material=r(t.materials,this.material);if(this.children.length>0){i.children=[];for(let a=0;a<this.children.length;a++)i.children.push(this.children[a].toJSON(t).object)}if(this.animations.length>0){i.animations=[];for(let a=0;a<this.animations.length;a++){let l=this.animations[a];i.animations.push(r(t.animations,l))}}if(e){let a=c(t.geometries),l=c(t.materials),h=c(t.textures),u=c(t.images),f=c(t.shapes),o=c(t.skeletons),d=c(t.animations),p=c(t.nodes);a.length>0&&(n.geometries=a),l.length>0&&(n.materials=l),h.length>0&&(n.textures=h),u.length>0&&(n.images=u),f.length>0&&(n.shapes=f),o.length>0&&(n.skeletons=o),d.length>0&&(n.animations=d),p.length>0&&(n.nodes=p)}return n.object=i,n;function c(a){let l=[];for(let h in a){let u=a[h];delete u.metadata,l.push(u)}return l}}clone(t){return new this.constructor().copy(this,t)}copy(t,e=!0){if(this.name=t.name,this.up.copy(t.up),this.position.copy(t.position),this.rotation.order=t.rotation.order,this.quaternion.copy(t.quaternion),this.scale.copy(t.scale),this.pivot=t.pivot!==null?t.pivot.clone():null,this.matrix.copy(t.matrix),this.matrixWorld.copy(t.matrixWorld),this.matrixAutoUpdate=t.matrixAutoUpdate,this.matrixWorldAutoUpdate=t.matrixWorldAutoUpdate,this.matrixWorldNeedsUpdate=t.matrixWorldNeedsUpdate,this.layers.mask=t.layers.mask,this.visible=t.visible,this.castShadow=t.castShadow,this.receiveShadow=t.receiveShadow,this.frustumCulled=t.frustumCulled,this.renderOrder=t.renderOrder,this.static=t.static,this.animations=t.animations.slice(),this.userData=JSON.parse(JSON.stringify(t.userData)),e===!0)for(let n=0;n<t.children.length;n++){let i=t.children[n];this.add(i.clone())}return this}dispose(){this.dispatchEvent({type:"dispose"})}};rs.DEFAULT_UP=new Y(0,1,0);rs.DEFAULT_MATRIX_AUTO_UPDATE=!0;rs.DEFAULT_MATRIX_WORLD_AUTO_UPDATE=!0;var Jl={aliceblue:15792383,antiquewhite:16444375,aqua:65535,aquamarine:8388564,azure:15794175,beige:16119260,bisque:16770244,black:0,blanchedalmond:16772045,blue:255,blueviolet:9055202,brown:10824234,burlywood:14596231,cadetblue:6266528,chartreuse:8388352,chocolate:13789470,coral:16744272,cornflowerblue:6591981,cornsilk:16775388,crimson:14423100,cyan:65535,darkblue:139,darkcyan:35723,darkgoldenrod:12092939,darkgray:11119017,darkgreen:25600,darkgrey:11119017,darkkhaki:12433259,darkmagenta:9109643,darkolivegreen:5597999,darkorange:16747520,darkorchid:10040012,darkred:9109504,darksalmon:15308410,darkseagreen:9419919,darkslateblue:4734347,darkslategray:3100495,darkslategrey:3100495,darkturquoise:52945,darkviolet:9699539,deeppink:16716947,deepskyblue:49151,dimgray:6908265,dimgrey:6908265,dodgerblue:2003199,firebrick:11674146,floralwhite:16775920,forestgreen:2263842,fuchsia:16711935,gainsboro:14474460,ghostwhite:16316671,gold:16766720,goldenrod:14329120,gray:8421504,green:32768,greenyellow:11403055,grey:8421504,honeydew:15794160,hotpink:16738740,indianred:13458524,indigo:4915330,ivory:16777200,khaki:15787660,lavender:15132410,lavenderblush:16773365,lawngreen:8190976,lemonchiffon:16775885,lightblue:11393254,lightcoral:15761536,lightcyan:14745599,lightgoldenrodyellow:16448210,lightgray:13882323,lightgreen:9498256,lightgrey:13882323,lightpink:16758465,lightsalmon:16752762,lightseagreen:2142890,lightskyblue:8900346,lightslategray:7833753,lightslategrey:7833753,lightsteelblue:11584734,lightyellow:16777184,lime:65280,limegreen:3329330,linen:16445670,magenta:16711935,maroon:8388608,mediumaquamarine:6737322,mediumblue:205,mediumorchid:12211667,mediumpurple:9662683,mediumseagreen:3978097,mediumslateblue:8087790,mediumspringgreen:64154,mediumturquoise:4772300,mediumvioletred:13047173,midnightblue:1644912,mintcream:16121850,mistyrose:16770273,moccasin:16770229,navajowhite:16768685,navy:128,oldlace:16643558,olive:8421376,olivedrab:7048739,orange:16753920,orangered:16729344,orchid:14315734,palegoldenrod:15657130,palegreen:10025880,paleturquoise:11529966,palevioletred:14381203,papayawhip:16773077,peachpuff:16767673,peru:13468991,pink:16761035,plum:14524637,powderblue:11591910,purple:8388736,rebeccapurple:6697881,red:16711680,rosybrown:12357519,royalblue:4286945,saddlebrown:9127187,salmon:16416882,sandybrown:16032864,seagreen:3050327,seashell:16774638,sienna:10506797,silver:12632256,skyblue:8900331,slateblue:6970061,slategray:7372944,slategrey:7372944,snow:16775930,springgreen:65407,steelblue:4620980,tan:13808780,teal:32896,thistle:14204888,tomato:16737095,turquoise:4251856,violet:15631086,wheat:16113331,white:16777215,whitesmoke:16119285,yellow:16776960,yellowgreen:10145074},Ri={h:0,s:0,l:0},co={h:0,s:0,l:0};function Na(s,t,e){return e<0&&(e+=1),e>1&&(e-=1),e<1/6?s+(t-s)*6*e:e<1/2?t:e<2/3?s+(t-s)*6*(2/3-e):s}var Ue=class{constructor(t,e,n){return this.isColor=!0,this.r=1,this.g=1,this.b=1,this.set(t,e,n)}set(t,e,n){if(e===void 0&&n===void 0){let i=t;i&&i.isColor?this.copy(i):typeof i=="number"?this.setHex(i):typeof i=="string"&&this.setStyle(i)}else this.setRGB(t,e,n);return this}setScalar(t){return this.r=t,this.g=t,this.b=t,this}setHex(t,e=kn){return t=Math.floor(t),this.r=(t>>16&255)/255,this.g=(t>>8&255)/255,this.b=(t&255)/255,Nn.colorSpaceToWorking(this,e),this}setRGB(t,e,n,i=Nn.workingColorSpace){return this.r=t,this.g=e,this.b=n,Nn.colorSpaceToWorking(this,i),this}setHSL(t,e,n,i=Nn.workingColorSpace){if(t=Xu(t,1),e=Vt(e,0,1),n=Vt(n,0,1),e===0)this.r=this.g=this.b=n;else{let r=n<=.5?n*(1+e):n+e-n*e,c=2*n-r;this.r=Na(c,r,t+1/3),this.g=Na(c,r,t),this.b=Na(c,r,t-1/3)}return Nn.colorSpaceToWorking(this,i),this}setStyle(t,e=kn){function n(r){r!==void 0&&parseFloat(r)<1&&Ne("Color: Alpha component of "+t+" will be ignored.")}let i;if(i=/^(\w+)\(([^\)]*)\)/.exec(t)){let r,c=i[1],a=i[2];switch(c){case"rgb":case"rgba":if(r=/^\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(255,parseInt(r[1],10))/255,Math.min(255,parseInt(r[2],10))/255,Math.min(255,parseInt(r[3],10))/255,e);if(r=/^\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setRGB(Math.min(100,parseFloat(r[1]))/100,Math.min(100,parseFloat(r[2]))/100,Math.min(100,parseFloat(r[3]))/100,e);break;case"hsl":case"hsla":if(r=/^\s*([+-]?(?:\d+(?:\.\d+)?|\.\d+))\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*,\s*(\d+(?:\.\d+)?|\.\d+)\%\s*(?:,\s*(\d+(?:\.\d+)?|\.\d+)\s*)?$/.exec(a))return n(r[4]),this.setHSL(parseFloat(r[1])/360,parseFloat(r[2])/100,parseFloat(r[3])/100,e);break;default:Ne("Color: Unknown color model "+t)}}else if(i=/^\#([A-Fa-f\d]+)$/.exec(t)){let r=i[1],c=r.length;if(c===3)return this.setRGB(parseInt(r.charAt(0),16)/15,parseInt(r.charAt(1),16)/15,parseInt(r.charAt(2),16)/15,e);if(c===6)return this.setHex(parseInt(r,16),e);Ne("Color: Invalid hex color "+t)}else if(t&&t.length>0)return this.setColorName(t,e);return this}setColorName(t,e=kn){let n=Jl[t.toLowerCase()];return n!==void 0?this.setHex(n,e):Ne("Color: Unknown color "+t),this}clone(){return new this.constructor(this.r,this.g,this.b)}copy(t){return this.r=t.r,this.g=t.g,this.b=t.b,this}copySRGBToLinear(t){return this.r=gi(t.r),this.g=gi(t.g),this.b=gi(t.b),this}copyLinearToSRGB(t){return this.r=Os(t.r),this.g=Os(t.g),this.b=Os(t.b),this}convertSRGBToLinear(){return this.copySRGBToLinear(this),this}convertLinearToSRGB(){return this.copyLinearToSRGB(this),this}getHex(t=kn){return Nn.workingToColorSpace(Je.copy(this),t),Math.round(Vt(Je.r*255,0,255))*65536+Math.round(Vt(Je.g*255,0,255))*256+Math.round(Vt(Je.b*255,0,255))}getHexString(t=kn){return("000000"+this.getHex(t).toString(16)).slice(-6)}getHSL(t,e=Nn.workingColorSpace){Nn.workingToColorSpace(Je.copy(this),e);let n=Je.r,i=Je.g,r=Je.b,c=Math.max(n,i,r),a=Math.min(n,i,r),l,h,u=(a+c)/2;if(a===c)l=0,h=0;else{let f=c-a;switch(h=u<=.5?f/(c+a):f/(2-c-a),c){case n:l=(i-r)/f+(i<r?6:0);break;case i:l=(r-n)/f+2;break;case r:l=(n-i)/f+4;break}l/=6}return t.h=l,t.s=h,t.l=u,t}getRGB(t,e=Nn.workingColorSpace){return Nn.workingToColorSpace(Je.copy(this),e),t.r=Je.r,t.g=Je.g,t.b=Je.b,t}getStyle(t=kn){Nn.workingToColorSpace(Je.copy(this),t);let e=Je.r,n=Je.g,i=Je.b;return t!==kn?`color(${t} ${e.toFixed(3)} ${n.toFixed(3)} ${i.toFixed(3)})`:`rgb(${Math.round(e*255)},${Math.round(n*255)},${Math.round(i*255)})`}offsetHSL(t,e,n){return this.getHSL(Ri),this.setHSL(Ri.h+t,Ri.s+e,Ri.l+n)}add(t){return this.r+=t.r,this.g+=t.g,this.b+=t.b,this}addColors(t,e){return this.r=t.r+e.r,this.g=t.g+e.g,this.b=t.b+e.b,this}addScalar(t){return this.r+=t,this.g+=t,this.b+=t,this}sub(t){return this.r=Math.max(0,this.r-t.r),this.g=Math.max(0,this.g-t.g),this.b=Math.max(0,this.b-t.b),this}multiply(t){return this.r*=t.r,this.g*=t.g,this.b*=t.b,this}multiplyScalar(t){return this.r*=t,this.g*=t,this.b*=t,this}lerp(t,e){return this.r+=(t.r-this.r)*e,this.g+=(t.g-this.g)*e,this.b+=(t.b-this.b)*e,this}lerpColors(t,e,n){return this.r=t.r+(e.r-t.r)*n,this.g=t.g+(e.g-t.g)*n,this.b=t.b+(e.b-t.b)*n,this}lerpHSL(t,e){this.getHSL(Ri),t.getHSL(co);let n=Ca(Ri.h,co.h,e),i=Ca(Ri.s,co.s,e),r=Ca(Ri.l,co.l,e);return this.setHSL(n,i,r),this}setFromVector3(t){return this.r=t.x,this.g=t.y,this.b=t.z,this}applyMatrix3(t){let e=this.r,n=this.g,i=this.b,r=t.elements;return this.r=r[0]*e+r[3]*n+r[6]*i,this.g=r[1]*e+r[4]*n+r[7]*i,this.b=r[2]*e+r[5]*n+r[8]*i,this}equals(t){return t.r===this.r&&t.g===this.g&&t.b===this.b}fromArray(t,e=0){return this.r=t[e],this.g=t[e+1],this.b=t[e+2],this}toArray(t=[],e=0){return t[e]=this.r,t[e+1]=this.g,t[e+2]=this.b,t}fromBufferAttribute(t,e){return this.r=t.getX(e),this.g=t.getY(e),this.b=t.getZ(e),this}toJSON(){return this.getHex()}*[Symbol.iterator](){yield this.r,yield this.g,yield this.b}},Je=new Ue;Ue.NAMES=Jl;var ri=class{constructor(t=new Y(1/0,1/0,1/0),e=new Y(-1/0,-1/0,-1/0)){this.isBox3=!0,this.min=t,this.max=e}set(t,e){return this.min.copy(t),this.max.copy(e),this}setFromArray(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e+=3)this.expandByPoint(Jn.fromArray(t,e));return this}setFromBufferAttribute(t){this.makeEmpty();for(let e=0,n=t.count;e<n;e++)this.expandByPoint(Jn.fromBufferAttribute(t,e));return this}setFromPoints(t){this.makeEmpty();for(let e=0,n=t.length;e<n;e++)this.expandByPoint(t[e]);return this}setFromCenterAndSize(t,e){let n=Jn.copy(e).multiplyScalar(.5);return this.min.copy(t).sub(n),this.max.copy(t).add(n),this}setFromObject(t,e=!1){return this.makeEmpty(),this.expandByObject(t,e)}clone(){return new this.constructor().copy(this)}copy(t){return this.min.copy(t.min),this.max.copy(t.max),this}makeEmpty(){return this.min.x=this.min.y=this.min.z=1/0,this.max.x=this.max.y=this.max.z=-1/0,this}isEmpty(){return this.max.x<this.min.x||this.max.y<this.min.y||this.max.z<this.min.z}getCenter(t){return this.isEmpty()?t.set(0,0,0):t.addVectors(this.min,this.max).multiplyScalar(.5)}getSize(t){return this.isEmpty()?t.set(0,0,0):t.subVectors(this.max,this.min)}expandByPoint(t){return this.min.min(t),this.max.max(t),this}expandByVector(t){return this.min.sub(t),this.max.add(t),this}expandByScalar(t){return this.min.addScalar(-t),this.max.addScalar(t),this}expandByObject(t,e=!1){t.updateWorldMatrix(!1,!1);let n=t.geometry;if(n!==void 0){let r=n.getAttribute("position");if(e===!0&&r!==void 0&&t.isInstancedMesh!==!0&&t.isBatchedMesh!==!0)for(let c=0,a=r.count;c<a;c++)t.isMesh===!0?t.getVertexPosition(c,Jn):Jn.fromBufferAttribute(r,c),Jn.applyMatrix4(t.matrixWorld),this.expandByPoint(Jn);else t.boundingBox!==void 0?(t.boundingBox===null&&t.computeBoundingBox(),lo.copy(t.boundingBox)):(n.boundingBox===null&&n.computeBoundingBox(),lo.copy(n.boundingBox)),lo.applyMatrix4(t.matrixWorld),this.union(lo)}let i=t.children;for(let r=0,c=i.length;r<c;r++)this.expandByObject(i[r],e);return this}containsPoint(t){return t.x>=this.min.x&&t.x<=this.max.x&&t.y>=this.min.y&&t.y<=this.max.y&&t.z>=this.min.z&&t.z<=this.max.z}containsBox(t){return this.min.x<=t.min.x&&t.max.x<=this.max.x&&this.min.y<=t.min.y&&t.max.y<=this.max.y&&this.min.z<=t.min.z&&t.max.z<=this.max.z}getParameter(t,e){return e.set((t.x-this.min.x)/(this.max.x-this.min.x),(t.y-this.min.y)/(this.max.y-this.min.y),(t.z-this.min.z)/(this.max.z-this.min.z))}intersectsBox(t){return t.max.x>=this.min.x&&t.min.x<=this.max.x&&t.max.y>=this.min.y&&t.min.y<=this.max.y&&t.max.z>=this.min.z&&t.min.z<=this.max.z}intersectsSphere(t){return this.clampPoint(t.center,Jn),Jn.distanceToSquared(t.center)<=t.radius*t.radius}intersectsPlane(t){let e,n;return t.normal.x>0?(e=t.normal.x*this.min.x,n=t.normal.x*this.max.x):(e=t.normal.x*this.max.x,n=t.normal.x*this.min.x),t.normal.y>0?(e+=t.normal.y*this.min.y,n+=t.normal.y*this.max.y):(e+=t.normal.y*this.max.y,n+=t.normal.y*this.min.y),t.normal.z>0?(e+=t.normal.z*this.min.z,n+=t.normal.z*this.max.z):(e+=t.normal.z*this.max.z,n+=t.normal.z*this.min.z),e<=-t.constant&&n>=-t.constant}intersectsTriangle(t){if(this.isEmpty())return!1;this.getCenter(Sr),ho.subVectors(this.max,Sr),Fs.subVectors(t.a,Sr),Ns.subVectors(t.b,Sr),ks.subVectors(t.c,Sr),Ii.subVectors(Ns,Fs),Li.subVectors(ks,Ns),ts.subVectors(Fs,ks);let e=[0,-Ii.z,Ii.y,0,-Li.z,Li.y,0,-ts.z,ts.y,Ii.z,0,-Ii.x,Li.z,0,-Li.x,ts.z,0,-ts.x,-Ii.y,Ii.x,0,-Li.y,Li.x,0,-ts.y,ts.x,0];return!ka(e,Fs,Ns,ks,ho)||(e=[1,0,0,0,1,0,0,0,1],!ka(e,Fs,Ns,ks,ho))?!1:(uo.crossVectors(Ii,Li),e=[uo.x,uo.y,uo.z],ka(e,Fs,Ns,ks,ho))}clampPoint(t,e){return e.copy(t).clamp(this.min,this.max)}distanceToPoint(t){return this.clampPoint(t,Jn).distanceTo(t)}getBoundingSphere(t){return this.isEmpty()?t.makeEmpty():(this.getCenter(t.center),t.radius=this.getSize(Jn).length()*.5),t}intersect(t){return this.min.max(t.min),this.max.min(t.max),this.isEmpty()&&this.makeEmpty(),this}union(t){return this.min.min(t.min),this.max.max(t.max),this}applyMatrix4(t){return this.isEmpty()?this:(mi[0].set(this.min.x,this.min.y,this.min.z).applyMatrix4(t),mi[1].set(this.min.x,this.min.y,this.max.z).applyMatrix4(t),mi[2].set(this.min.x,this.max.y,this.min.z).applyMatrix4(t),mi[3].set(this.min.x,this.max.y,this.max.z).applyMatrix4(t),mi[4].set(this.max.x,this.min.y,this.min.z).applyMatrix4(t),mi[5].set(this.max.x,this.min.y,this.max.z).applyMatrix4(t),mi[6].set(this.max.x,this.max.y,this.min.z).applyMatrix4(t),mi[7].set(this.max.x,this.max.y,this.max.z).applyMatrix4(t),this.setFromPoints(mi),this)}translate(t){return this.min.add(t),this.max.add(t),this}equals(t){return t.min.equals(this.min)&&t.max.equals(this.max)}toJSON(){return{min:this.min.toArray(),max:this.max.toArray()}}fromJSON(t){return this.min.fromArray(t.min),this.max.fromArray(t.max),this}},mi=[new Y,new Y,new Y,new Y,new Y,new Y,new Y,new Y],Jn=new Y,lo=new ri,Fs=new Y,Ns=new Y,ks=new Y,Ii=new Y,Li=new Y,ts=new Y,Sr=new Y,ho=new Y,uo=new Y,es=new Y;function ka(s,t,e,n,i){for(let r=0,c=s.length-3;r<=c;r+=3){es.fromArray(s,r);let a=i.x*Math.abs(es.x)+i.y*Math.abs(es.y)+i.z*Math.abs(es.z),l=t.dot(es),h=e.dot(es),u=n.dot(es);if(Math.max(-Math.max(l,h,u),Math.min(l,h,u))>a)return!1}return!0}var Te=new Y,fo=new ke,sf=0,xi=class extends is{constructor(t,e,n=!1){if(super(),Array.isArray(t))throw new TypeError("THREE.BufferAttribute: array should be a Typed Array.");this.isBufferAttribute=!0,Object.defineProperty(this,"id",{value:sf++}),this.name="",this.array=t,this.itemSize=e,this.count=t!==void 0?t.length/e:0,this.normalized=n,this.usage=Zl,this.updateRanges=[],this.gpuType=ql,this.version=0,this._normalizationScale=t!==void 0?pc(t):void 0}onUploadCallback(){}set needsUpdate(t){t===!0&&this.version++}setUsage(t){return this.usage=t,this}addUpdateRange(t,e){this.updateRanges.push({start:t,count:e})}clearUpdateRanges(){this.updateRanges.length=0}copy(t){return this.name=t.name,this.array=new t.array.constructor(t.array),this.itemSize=t.itemSize,this.count=t.count,this.normalized=t.normalized,this.usage=t.usage,this.gpuType=t.gpuType,this._normalizationScale=t._normalizationScale,this}copyAt(t,e,n){t*=this.itemSize,n*=e.itemSize;for(let i=0,r=this.itemSize;i<r;i++)this.array[t+i]=e.array[n+i];return this}copyArray(t){return this.array.set(t),this}applyMatrix3(t){if(this.itemSize===2)for(let e=0,n=this.count;e<n;e++)fo.fromBufferAttribute(this,e),fo.applyMatrix3(t),this.setXY(e,fo.x,fo.y);else if(this.itemSize===3)for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.applyMatrix3(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}applyMatrix4(t){for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.applyMatrix4(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}applyNormalMatrix(t){for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.applyNormalMatrix(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}transformDirection(t){for(let e=0,n=this.count;e<n;e++)Te.fromBufferAttribute(this,e),Te.transformDirection(t),this.setXYZ(e,Te.x,Te.y,Te.z);return this}set(t,e=0){return this.array.set(t,e),this}getComponent(t,e){let n=this.array[t*this.itemSize+e];return this.normalized&&(n=this._denormalize(n)),n}setComponent(t,e,n){return this.normalized&&(n=this._normalize(n)),this.array[t*this.itemSize+e]=n,this}getX(t){let e=this.array[t*this.itemSize];return this.normalized&&(e=this._denormalize(e)),e}setX(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize]=e,this}getY(t){let e=this.array[t*this.itemSize+1];return this.normalized&&(e=this._denormalize(e)),e}setY(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+1]=e,this}getZ(t){let e=this.array[t*this.itemSize+2];return this.normalized&&(e=this._denormalize(e)),e}setZ(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+2]=e,this}getW(t){let e=this.array[t*this.itemSize+3];return this.normalized&&(e=this._denormalize(e)),e}setW(t,e){return this.normalized&&(e=this._normalize(e)),this.array[t*this.itemSize+3]=e,this}setXY(t,e,n){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n)),this.array[t+0]=e,this.array[t+1]=n,this}setXYZ(t,e,n,i){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this}setXYZW(t,e,n,i,r){return t*=this.itemSize,this.normalized&&(e=this._normalize(e),n=this._normalize(n),i=this._normalize(i),r=this._normalize(r)),this.array[t+0]=e,this.array[t+1]=n,this.array[t+2]=i,this.array[t+3]=r,this}onUpload(t){return this.onUploadCallback=t,this}clone(){return new this.constructor(this.array,this.itemSize).copy(this)}toJSON(){let t={itemSize:this.itemSize,type:this.array.constructor.name,array:Array.from(this.array),normalized:this.normalized};return t.name=this.name,t.usage=this.usage,t.gpuType=this.gpuType,t}dispose(){this.dispatchEvent({type:"dispose"})}_denormalize(t){let e=this._normalizationScale;return e!==void 0?Math.max(t/e,-1):qu(t,this.array)}_normalize(t){let e=this._normalizationScale;return e!==void 0?Math.round(t*e):Yu(t,this.array)}};var wo=class extends xi{constructor(t,e,n){super(new Uint16Array(t),e,n)}};var To=class extends xi{constructor(t,e,n){super(new Uint32Array(t),e,n)}};var ns=class extends xi{constructor(t,e,n){super(new Float32Array(t),e,n)}},rf=new ri,wr=new Y,Ua=new Y,Ao=class{constructor(t=new Y,e=-1){this.isSphere=!0,this.center=t,this.radius=e}set(t,e){return this.center.copy(t),this.radius=e,this}setFromPoints(t,e){let n=this.center;e!==void 0?n.copy(e):rf.setFromPoints(t).getCenter(n);let i=0;for(let r=0,c=t.length;r<c;r++)i=Math.max(i,n.distanceToSquared(t[r]));return this.radius=Math.sqrt(i),this}copy(t){return this.center.copy(t.center),this.radius=t.radius,this}isEmpty(){return this.radius<0}makeEmpty(){return this.center.set(0,0,0),this.radius=-1,this}containsPoint(t){return t.distanceToSquared(this.center)<=this.radius*this.radius}distanceToPoint(t){return t.distanceTo(this.center)-this.radius}intersectsSphere(t){let e=this.radius+t.radius;return t.center.distanceToSquared(this.center)<=e*e}intersectsBox(t){return t.intersectsSphere(this)}intersectsPlane(t){return Math.abs(t.distanceToPoint(this.center))<=this.radius}clampPoint(t,e){let n=this.center.distanceToSquared(t);return e.copy(t),n>this.radius*this.radius&&(e.sub(this.center).normalize(),e.multiplyScalar(this.radius).add(this.center)),e}getBoundingBox(t){return this.isEmpty()?(t.makeEmpty(),t):(t.set(this.center,this.center),t.expandByScalar(this.radius),t)}applyMatrix4(t){return this.center.applyMatrix4(t),this.radius=this.radius*t.getMaxScaleOnAxis(),this}translate(t){return this.center.add(t),this}expandByPoint(t){if(this.isEmpty())return this.center.copy(t),this.radius=0,this;wr.subVectors(t,this.center);let e=wr.lengthSq();if(e>this.radius*this.radius){let n=Math.sqrt(e),i=(n-this.radius)*.5;this.center.addScaledVector(wr,i/n),this.radius+=i}return this}union(t){return t.isEmpty()?this:this.isEmpty()?(this.copy(t),this):(this.center.equals(t.center)===!0?this.radius=Math.max(this.radius,t.radius):(Ua.subVectors(t.center,this.center).setLength(t.radius),this.expandByPoint(wr.copy(t.center).add(Ua)),this.expandByPoint(wr.copy(t.center).sub(Ua))),this)}equals(t){return t.center.equals(this.center)&&t.radius===this.radius}clone(){return new this.constructor().copy(this)}toJSON(){return{radius:this.radius,center:this.center.toArray()}}fromJSON(t){return this.radius=t.radius,this.center.fromArray(t.center),this}},of=0,Fn=new wn,Ba=new rs,Us=new Y,Sn=new ri,Tr=new ri,Fe=new Y,Eo=class s extends is{constructor(){super(),this.isBufferGeometry=!0,Object.defineProperty(this,"id",{value:of++}),this.uuid=Oo(),this.name="",this.type="BufferGeometry",this.index=null,this.indirect=null,this.indirectOffset=0,this.attributes={},this.morphAttributes={},this.morphTargetsRelative=!1,this.groups=[],this.boundingBox=null,this.boundingSphere=null,this.drawRange={start:0,count:1/0},this.userData={},this._transformed=!1}getIndex(){return this.index}setIndex(t){return Array.isArray(t)?this.index=new(Vu(t)?To:wo)(t,1):this.index=t,this}setIndirect(t,e=0){return this.indirect=t,this.indirectOffset=e,this}getIndirect(){return this.indirect}getAttribute(t){return this.attributes[t]}setAttribute(t,e){return this.attributes[t]=e,this}deleteAttribute(t){return delete this.attributes[t],this}hasAttribute(t){return this.attributes[t]!==void 0}addGroup(t,e,n=0){this.groups.push({start:t,count:e,materialIndex:n})}clearGroups(){this.groups=[]}setDrawRange(t,e){this.drawRange.start=t,this.drawRange.count=e}applyMatrix4(t){let e=this.attributes.position;e!==void 0&&(e.applyMatrix4(t),e.needsUpdate=!0);let n=this.attributes.normal;if(n!==void 0){let r=new kt().getNormalMatrix(t);n.applyNormalMatrix(r),n.needsUpdate=!0}let i=this.attributes.tangent;return i!==void 0&&(i.transformDirection(t),i.needsUpdate=!0),this.boundingBox!==null&&this.computeBoundingBox(),this.boundingSphere!==null&&this.computeBoundingSphere(),this._transformed=!0,this}applyQuaternion(t){return Fn.makeRotationFromQuaternion(t),this.applyMatrix4(Fn),this}rotateX(t){return Fn.makeRotationX(t),this.applyMatrix4(Fn),this}rotateY(t){return Fn.makeRotationY(t),this.applyMatrix4(Fn),this}rotateZ(t){return Fn.makeRotationZ(t),this.applyMatrix4(Fn),this}translate(t,e,n){return Fn.makeTranslation(t,e,n),this.applyMatrix4(Fn),this}scale(t,e,n){return Fn.makeScale(t,e,n),this.applyMatrix4(Fn),this}lookAt(t){return Ba.lookAt(t),Ba.updateMatrix(),this.applyMatrix4(Ba.matrix),this}center(){return this.computeBoundingBox(),this.boundingBox.getCenter(Us).negate(),this.translate(Us.x,Us.y,Us.z),this}setFromPoints(t){let e=this.getAttribute("position");if(e===void 0){let n=[];for(let i=0,r=t.length;i<r;i++){let c=t[i];n.push(c.x,c.y,c.z||0)}this.setAttribute("position",new ns(n,3))}else{let n=Math.min(t.length,e.count);for(let i=0;i<n;i++){let r=t[i];e.setXYZ(i,r.x,r.y,r.z||0)}t.length>e.count&&Ne("BufferGeometry: Buffer size too small for points data. Use .dispose() and create a new geometry."),e.needsUpdate=!0}return this}computeBoundingBox(){this.boundingBox===null&&(this.boundingBox=new ri);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){me("BufferGeometry.computeBoundingBox(): GLBufferAttribute requires a manual bounding box.",this),this.boundingBox.set(new Y(-1/0,-1/0,-1/0),new Y(1/0,1/0,1/0));return}if(t!==void 0){if(this.boundingBox.setFromBufferAttribute(t),e)for(let n=0,i=e.length;n<i;n++){let r=e[n];Sn.setFromBufferAttribute(r),this.morphTargetsRelative?(Fe.addVectors(this.boundingBox.min,Sn.min),this.boundingBox.expandByPoint(Fe),Fe.addVectors(this.boundingBox.max,Sn.max),this.boundingBox.expandByPoint(Fe)):(this.boundingBox.expandByPoint(Sn.min),this.boundingBox.expandByPoint(Sn.max))}}else this.boundingBox.makeEmpty();(isNaN(this.boundingBox.min.x)||isNaN(this.boundingBox.min.y)||isNaN(this.boundingBox.min.z))&&me('BufferGeometry.computeBoundingBox(): Computed min/max have NaN values. The "position" attribute is likely to have NaN values.',this)}computeBoundingSphere(){this.boundingSphere===null&&(this.boundingSphere=new Ao);let t=this.attributes.position,e=this.morphAttributes.position;if(t&&t.isGLBufferAttribute){me("BufferGeometry.computeBoundingSphere(): GLBufferAttribute requires a manual bounding sphere.",this),this.boundingSphere.set(new Y,1/0);return}if(t){let n=this.boundingSphere.center;if(Sn.setFromBufferAttribute(t),e)for(let r=0,c=e.length;r<c;r++){let a=e[r];Tr.setFromBufferAttribute(a),this.morphTargetsRelative?(Fe.addVectors(Sn.min,Tr.min),Sn.expandByPoint(Fe),Fe.addVectors(Sn.max,Tr.max),Sn.expandByPoint(Fe)):(Sn.expandByPoint(Tr.min),Sn.expandByPoint(Tr.max))}Sn.getCenter(n);let i=0;for(let r=0,c=t.count;r<c;r++)Fe.fromBufferAttribute(t,r),i=Math.max(i,n.distanceToSquared(Fe));if(e)for(let r=0,c=e.length;r<c;r++){let a=e[r],l=this.morphTargetsRelative;for(let h=0,u=a.count;h<u;h++)Fe.fromBufferAttribute(a,h),l&&(Us.fromBufferAttribute(t,h),Fe.add(Us)),i=Math.max(i,n.distanceToSquared(Fe))}this.boundingSphere.radius=Math.sqrt(i),isNaN(this.boundingSphere.radius)&&me('BufferGeometry.computeBoundingSphere(): Computed radius is NaN. The "position" attribute is likely to have NaN values.',this)}}computeTangents(){let t=this.index,e=this.attributes;if(t===null||e.position===void 0||e.normal===void 0||e.uv===void 0){me("BufferGeometry: .computeTangents() failed. Missing required attributes (index, position, normal or uv)");return}let n=e.position,i=e.normal,r=e.uv,c=this.getAttribute("tangent");(c===void 0||c.count!==n.count)&&(c=new xi(new Float32Array(4*n.count),4),this.setAttribute("tangent",c));let a=[],l=[],h=new Uint8Array(n.count);for(let w=0;w<n.count;w++)a[w]=new Y,l[w]=new Y;let u=new Y,f=new Y,o=new Y,d=new ke,p=new ke,m=new ke,g=new Y,x=new Y;function b(w,E,R){h[w]=h[E]=h[R]=1,u.fromBufferAttribute(n,w),f.fromBufferAttribute(n,E),o.fromBufferAttribute(n,R),d.fromBufferAttribute(r,w),p.fromBufferAttribute(r,E),m.fromBufferAttribute(r,R),f.sub(u),o.sub(u),p.sub(d),m.sub(d);let A=1/(p.x*m.y-m.x*p.y);isFinite(A)&&(g.copy(f).multiplyScalar(m.y).addScaledVector(o,-p.y).multiplyScalar(A),x.copy(o).multiplyScalar(p.x).addScaledVector(f,-m.x).multiplyScalar(A),a[w].add(g),a[E].add(g),a[R].add(g),l[w].add(x),l[E].add(x),l[R].add(x))}let _=this.groups;_.length===0&&(_=[{start:0,count:t.count}]);for(let w=0,E=_.length;w<E;++w){let R=_[w],A=R.start,C=R.count;for(let P=A,I=A+C;P<I;P+=3)b(t.getX(P+0),t.getX(P+1),t.getX(P+2))}let v=new Y,y=new Y,M=new Y,T=new Y;function S(w){M.fromBufferAttribute(i,w),T.copy(M);let E=a[w];v.copy(E),v.sub(M.multiplyScalar(M.dot(E))).normalize(),y.crossVectors(T,E);let A=y.dot(l[w])<0?-1:1;c.setXYZW(w,v.x,v.y,v.z,A)}for(let w=0,E=n.count;w<E;++w)h[w]&&S(w);this._transformed=!0}computeVertexNormals(){let t=this.index,e=this.getAttribute("position");if(e!==void 0){let n=this.getAttribute("normal");if(n===void 0||n.count!==e.count)n=new xi(new Float32Array(e.count*3),3),this.setAttribute("normal",n);else for(let o=0,d=n.count;o<d;o++)n.setXYZ(o,0,0,0);let i=new Y,r=new Y,c=new Y,a=new Y,l=new Y,h=new Y,u=new Y,f=new Y;if(t)for(let o=0,d=t.count;o<d;o+=3){let p=t.getX(o+0),m=t.getX(o+1),g=t.getX(o+2);i.fromBufferAttribute(e,p),r.fromBufferAttribute(e,m),c.fromBufferAttribute(e,g),u.subVectors(c,r),f.subVectors(i,r),u.cross(f),a.fromBufferAttribute(n,p),l.fromBufferAttribute(n,m),h.fromBufferAttribute(n,g),a.add(u),l.add(u),h.add(u),n.setXYZ(p,a.x,a.y,a.z),n.setXYZ(m,l.x,l.y,l.z),n.setXYZ(g,h.x,h.y,h.z)}else for(let o=0,d=e.count;o<d;o+=3)i.fromBufferAttribute(e,o+0),r.fromBufferAttribute(e,o+1),c.fromBufferAttribute(e,o+2),u.subVectors(c,r),f.subVectors(i,r),u.cross(f),n.setXYZ(o+0,u.x,u.y,u.z),n.setXYZ(o+1,u.x,u.y,u.z),n.setXYZ(o+2,u.x,u.y,u.z);this.normalizeNormals(),n.needsUpdate=!0}}normalizeNormals(){let t=this.attributes.normal;for(let e=0,n=t.count;e<n;e++)Fe.fromBufferAttribute(t,e),Fe.normalize(),t.setXYZ(e,Fe.x,Fe.y,Fe.z)}toNonIndexed(){function t(a,l){let h=a.array,u=a.itemSize,f=a.normalized,o=new h.constructor(l.length*u),d=0,p=0;for(let m=0,g=l.length;m<g;m++){a.isInterleavedBufferAttribute?d=l[m]*a.data.stride+a.offset:d=l[m]*u;for(let x=0;x<u;x++)o[p++]=h[d++]}return new xi(o,u,f)}if(this.index===null)return Ne("BufferGeometry.toNonIndexed(): BufferGeometry is already non-indexed."),this;let e=new s,n=this.index.array,i=this.attributes;for(let a in i){let l=i[a],h=t(l,n);e.setAttribute(a,h)}let r=this.morphAttributes;for(let a in r){let l=[],h=r[a];for(let u=0,f=h.length;u<f;u++){let o=h[u],d=t(o,n);l.push(d)}e.morphAttributes[a]=l}e.morphTargetsRelative=this.morphTargetsRelative;let c=this.groups;for(let a=0,l=c.length;a<l;a++){let h=c[a];e.addGroup(h.start,h.count,h.materialIndex)}return e}toJSON(){let t={metadata:{version:4.7,type:"BufferGeometry",generator:"BufferGeometry.toJSON"}};if(t.uuid=this.uuid,t.type=this.parameters!==void 0&&this._transformed===!0?"BufferGeometry":this.type,t.name=this.name,Object.keys(this.userData).length>0&&(t.userData=this.userData),this.parameters!==void 0&&this._transformed!==!0){let l=this.parameters;for(let h in l)l[h]!==void 0&&(t[h]=l[h]);return t}t.data={attributes:{}};let e=this.index;e!==null&&(t.data.index={type:e.array.constructor.name,array:Array.prototype.slice.call(e.array)});let n=this.attributes;for(let l in n){let h=n[l];t.data.attributes[l]=h.toJSON(t.data)}let i={},r=!1;for(let l in this.morphAttributes){let h=this.morphAttributes[l],u=[];for(let f=0,o=h.length;f<o;f++){let d=h[f];u.push(d.toJSON(t.data))}u.length>0&&(i[l]=u,r=!0)}r&&(t.data.morphAttributes=i,t.data.morphTargetsRelative=this.morphTargetsRelative);let c=this.groups;c.length>0&&(t.data.groups=JSON.parse(JSON.stringify(c)));let a=this.boundingSphere;return a!==null&&(t.data.boundingSphere=a.toJSON()),t}clone(){return new this.constructor().copy(this)}copy(t){this.index=null,this.attributes={},this.morphAttributes={},this.groups=[],this.boundingBox=null,this.boundingSphere=null;let e={};this.name=t.name;let n=t.index;n!==null&&this.setIndex(n.clone());let i=t.attributes;for(let h in i){let u=i[h];this.setAttribute(h,u.clone(e))}let r=t.morphAttributes;for(let h in r){let u=[],f=r[h];for(let o=0,d=f.length;o<d;o++)u.push(f[o].clone(e));this.morphAttributes[h]=u}this.morphTargetsRelative=t.morphTargetsRelative;let c=t.groups;for(let h=0,u=c.length;h<u;h++){let f=c[h];this.addGroup(f.start,f.count,f.materialIndex)}let a=t.boundingBox;a!==null&&(this.boundingBox=a.clone());let l=t.boundingSphere;return l!==null&&(this.boundingSphere=l.clone()),this.drawRange.start=t.drawRange.start,this.drawRange.count=t.drawRange.count,this.userData=t.userData,this._transformed=t._transformed,this}dispose(){this.dispatchEvent({type:"dispose"})}};var Po=class s extends Eo{constructor(t=[],e=[],n=1,i=0){super(),this.type="PolyhedronGeometry",this.parameters={vertices:t,indices:e,radius:n,detail:i};let r=[],c=[];a(i),h(n),u(),this.setAttribute("position",new ns(r,3)),this.setAttribute("normal",new ns(r.slice(),3)),this.setAttribute("uv",new ns(c,2)),i===0?this.computeVertexNormals():this.normalizeNormals();function a(b){let _=new Y,v=new Y,y=new Y;for(let M=0;M<e.length;M+=3)d(e[M+0],_),d(e[M+1],v),d(e[M+2],y),l(_,v,y,b)}function l(b,_,v,y){let M=y+1,T=[];for(let S=0;S<=M;S++){T[S]=[];let w=b.clone().lerp(v,S/M),E=_.clone().lerp(v,S/M),R=M-S;for(let A=0;A<=R;A++)A===0&&S===M?T[S][A]=w:T[S][A]=w.clone().lerp(E,A/R)}for(let S=0;S<M;S++)for(let w=0;w<2*(M-S)-1;w++){let E=Math.floor(w/2);w%2===0?(o(T[S][E+1]),o(T[S+1][E]),o(T[S][E])):(o(T[S][E+1]),o(T[S+1][E+1]),o(T[S+1][E]))}}function h(b){let _=new Y;for(let v=0;v<r.length;v+=3)_.x=r[v+0],_.y=r[v+1],_.z=r[v+2],_.normalize().multiplyScalar(b),r[v+0]=_.x,r[v+1]=_.y,r[v+2]=_.z}function u(){let b=new Y;for(let _=0;_<r.length;_+=3){b.x=r[_+0],b.y=r[_+1],b.z=r[_+2];let v=g(b)/2/Math.PI+.5,y=x(b)/Math.PI+.5;c.push(v,1-y)}p(),f()}function f(){for(let b=0;b<c.length;b+=6){let _=c[b+0],v=c[b+2],y=c[b+4],M=Math.max(_,v,y),T=Math.min(_,v,y);M>.9&&T<.1&&(_<.2&&(c[b+0]+=1),v<.2&&(c[b+2]+=1),y<.2&&(c[b+4]+=1))}}function o(b){r.push(b.x,b.y,b.z)}function d(b,_){let v=b*3;_.x=t[v+0],_.y=t[v+1],_.z=t[v+2]}function p(){let b=new Y,_=new Y,v=new Y,y=new Y,M=new ke,T=new ke,S=new ke;for(let w=0,E=0;w<r.length;w+=9,E+=6){b.set(r[w+0],r[w+1],r[w+2]),_.set(r[w+3],r[w+4],r[w+5]),v.set(r[w+6],r[w+7],r[w+8]),M.set(c[E+0],c[E+1]),T.set(c[E+2],c[E+3]),S.set(c[E+4],c[E+5]),y.copy(b).add(_).add(v).divideScalar(3);let R=g(y);m(M,E+0,b,R),m(T,E+2,_,R),m(S,E+4,v,R)}}function m(b,_,v,y){y<0&&b.x===1&&(c[_]=b.x-1),v.x===0&&v.z===0&&(c[_]=y/2/Math.PI+.5)}function g(b){return Math.atan2(b.z,-b.x)}function x(b){return Math.atan2(-b.y,Math.sqrt(b.x*b.x+b.z*b.z))}}copy(t){return super.copy(t),this.parameters=Object.assign({},t.parameters),this}static fromJSON(t){return new s(t.vertices,t.indices,t.radius,t.detail)}};var Cr=class s extends Po{constructor(t=1,e=0){let n=(1+Math.sqrt(5))/2,i=[-1,n,0,1,n,0,-1,-n,0,1,-n,0,0,-1,n,0,1,n,0,-1,-n,0,1,-n,n,0,-1,n,0,1,-n,0,-1,-n,0,1],r=[0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1];super(i,r,t,e),this.type="IcosahedronGeometry",this.parameters={radius:t,detail:e}}static fromJSON(t){return new s(t.radius,t.detail)}};function Kl(s){let t={};for(let e in s){t[e]={};for(let n in s[e]){let i=s[e][n];if(Fl(i))i.isRenderTargetTexture?(Ne("UniformsUtils: Textures of render targets cannot be cloned via cloneUniforms() or mergeUniforms()."),t[e][n]=null):t[e][n]=i.clone();else if(Array.isArray(i))if(Fl(i[0])){let r=[];for(let c=0,a=i.length;c<a;c++)r[c]=i[c].clone();t[e][n]=r}else t[e][n]=i.slice();else t[e][n]=i}}return t}function en(s){let t={};for(let e=0;e<s.length;e++){let n=Kl(s[e]);for(let i in n)t[i]=n[i]}return t}function Fl(s){return s&&(s.isColor||s.isMatrix3||s.isMatrix4||s.isVector2||s.isVector3||s.isVector4||s.isTexture||s.isQuaternion)}function Bs(s,t){return!s||s.constructor===t?s:typeof t.BYTES_PER_ELEMENT=="number"?new t(s):Array.prototype.slice.call(s)}function po(s){return s!==void 0&&s.inTangents!==void 0&&s.outTangents!==void 0}var Di=class{constructor(t,e,n,i){this.parameterPositions=t,this._cachedIndex=0,this.resultBuffer=i!==void 0?i:new e.constructor(n),this.sampleValues=e,this.valueSize=n,this.settings=null,this.DefaultSettings_={}}evaluate(t){let e=this.parameterPositions,n=this._cachedIndex,i=e[n],r=e[n-1];n:{t:{let c;e:{i:if(!(t<i)){for(let a=n+2;;){if(i===void 0){if(t<r)break i;return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}if(n===a)break;if(r=i,i=e[++n],t<i)break t}c=e.length;break e}if(!(t>=r)){let a=e[1];t<a&&(n=2,r=a);for(let l=n-2;;){if(r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(n===l)break;if(i=r,r=e[--n-1],t>=r)break t}c=n,n=0;break e}break n}for(;n<c;){let a=n+c>>>1;t<e[a]?c=a:n=a+1}if(i=e[n],r=e[n-1],r===void 0)return this._cachedIndex=0,this.copySampleValue_(0);if(i===void 0)return n=e.length,this._cachedIndex=n,this.copySampleValue_(n-1)}this._cachedIndex=n,this.intervalChanged_(n,r,i)}return this.interpolate_(n,r,t,i)}getSettings_(){return this.settings||this.DefaultSettings_}copySampleValue_(t){let e=this.resultBuffer,n=this.sampleValues,i=this.valueSize,r=t*i;for(let c=0;c!==i;++c)e[c]=n[r+c];return e}interpolate_(){throw new Error("THREE.Interpolant: Call to abstract method.")}intervalChanged_(){}},Co=class extends Di{constructor(t,e,n,i){super(t,e,n,i),this._weightPrev=-0,this._offsetPrev=-0,this._weightNext=-0,this._offsetNext=-0,this.DefaultSettings_={endingStart:Ja,endingEnd:Ja}}intervalChanged_(t,e,n){let i=this.parameterPositions,r=t-2,c=t+1,a=i[r],l=i[c];if(a===void 0)switch(this.getSettings_().endingStart){case Ka:r=t,a=2*e-n;break;case $a:r=i.length-2,a=e+i[r]-i[r+1];break;default:r=t,a=n}if(l===void 0)switch(this.getSettings_().endingEnd){case Ka:c=t,l=2*n-e;break;case $a:c=1,l=n+i[1]-i[0];break;default:c=t-1,l=e}let h=(n-e)*.5,u=this.valueSize;this._weightPrev=h/(e-a),this._weightNext=h/(l-n),this._offsetPrev=r*u,this._offsetNext=c*u}interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,u=this._offsetPrev,f=this._offsetNext,o=this._weightPrev,d=this._weightNext,p=(n-e)/(i-e),m=p*p,g=m*p,x=-o*g+2*o*m-o*p,b=(1+o)*g+(-1.5-2*o)*m+(-.5+o)*p+1,_=(-1-d)*g+(1.5+d)*m+.5*p,v=d*g-d*m;for(let y=0;y!==a;++y)r[y]=x*c[u+y]+b*c[h+y]+_*c[l+y]+v*c[f+y];return r}},Ro=class extends Di{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,u=(n-e)/(i-e),f=1-u;for(let o=0;o!==a;++o)r[o]=c[h+o]*f+c[l+o]*u;return r}},Io=class extends Di{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t){return this.copySampleValue_(t-1)}},Lo=class extends Di{interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=t*a,h=l-a,u=this.inTangents,f=this.outTangents;if(!u||!f){let p=(n-e)/(i-e),m=1-p;for(let g=0;g!==a;++g)r[g]=c[h+g]*m+c[l+g]*p;return r}let o=a*2,d=t-1;for(let p=0;p!==a;++p){let m=c[h+p],g=c[l+p],x=d*o+p*2,b=f[x],_=f[x+1],v=t*o+p*2,y=u[v],M=u[v+1],T=cf(n,e,b,y,i);r[p]=$l(T,m,_,M,g)}return r}};function $l(s,t,e,n,i){let r=1-s;return r*r*r*t+3*r*r*s*e+3*r*s*s*n+s*s*s*i}function af(s,t,e,n,i){let r=1-s;return 3*r*r*(e-t)+6*r*s*(n-e)+3*s*s*(i-n)}function cf(s,t,e,n,i){let r=(s-t)/(i-t);for(let c=0;c<8;c++){let a=$l(r,t,e,n,i)-s;if(Math.abs(a)<1e-10)break;let l=af(r,t,e,n,i);if(Math.abs(l)<1e-10)break;r=Math.max(0,Math.min(1,r-a/l))}return r}var Tn=class{constructor(t,e,n,i){if(t===void 0)throw new Error("THREE.KeyframeTrack: track name is undefined");if(e===void 0||e.length===0)throw new Error("THREE.KeyframeTrack: no keyframes in track named "+t);this.name=t,this.times=Bs(e,this.TimeBufferType),this.values=Bs(n,this.ValueBufferType),this.setInterpolation(i||this.DefaultInterpolation)}static toJSON(t){let e=t.constructor,n;if(e.toJSON!==this.toJSON)n=e.toJSON(t);else{n={name:t.name,times:Bs(t.times,Array),values:Bs(t.values,Array)};let i=t.getInterpolation();i!==t.DefaultInterpolation&&(n.interpolation=i),po(t.settings)&&(n.settings={inTangents:Bs(t.settings.inTangents,Array),outTangents:Bs(t.settings.outTangents,Array)})}return n.type=t.ValueTypeName,n}InterpolantFactoryMethodDiscrete(t){return new Io(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodLinear(t){return new Ro(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodSmooth(t){return new Co(this.times,this.values,this.getValueSize(),t)}InterpolantFactoryMethodBezier(t){let e=new Lo(this.times,this.values,this.getValueSize(),t);return this.settings&&(e.inTangents=this.settings.inTangents,e.outTangents=this.settings.outTangents),e}setInterpolation(t){let e;switch(t){case Pr:e=this.InterpolantFactoryMethodDiscrete;break;case yo:e=this.InterpolantFactoryMethodLinear;break;case mo:e=this.InterpolantFactoryMethodSmooth;break;case ja:e=this.InterpolantFactoryMethodBezier;break}if(e===void 0){let n="unsupported interpolation for "+this.ValueTypeName+" keyframe track named "+this.name;if(this.createInterpolant===void 0)if(t!==this.DefaultInterpolation)this.setInterpolation(this.DefaultInterpolation);else throw new Error(n);return Ne("KeyframeTrack:",n),this}return this.createInterpolant=e,this}getInterpolation(){switch(this.createInterpolant){case this.InterpolantFactoryMethodDiscrete:return Pr;case this.InterpolantFactoryMethodLinear:return yo;case this.InterpolantFactoryMethodSmooth:return mo;case this.InterpolantFactoryMethodBezier:return ja}}getValueSize(){return this.values.length/this.times.length}shift(t){if(t!==0){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]+=t;po(this.settings)&&(Nl(this.settings.inTangents,t),Nl(this.settings.outTangents,t))}return this}scale(t){if(t!==1){let e=this.times;for(let n=0,i=e.length;n!==i;++n)e[n]*=t;po(this.settings)&&(kl(this.settings.inTangents,t),kl(this.settings.outTangents,t))}return this}trim(t,e){let n=this.times,i=n.length,r=0,c=i-1;for(;r!==i&&n[r]<t;)++r;for(;c!==-1&&n[c]>e;)--c;if(++c,r!==0||c!==i){r>=c&&(c=Math.max(c,1),r=c-1);let a=this.getValueSize();this.times=n.slice(r,c),this.values=this.values.slice(r*a,c*a)}return this}validate(){let t=!0,e=this.getValueSize();e-Math.floor(e)!==0&&(me("KeyframeTrack: Invalid value size in track.",this),t=!1);let n=this.times,i=this.values,r=n.length;r===0&&(me("KeyframeTrack: Track is empty.",this),t=!1);let c=null;for(let a=0;a!==r;a++){let l=n[a];if(typeof l=="number"&&isNaN(l)){me("KeyframeTrack: Time is not a valid number.",this,a,l),t=!1;break}if(c!==null&&c>l){me("KeyframeTrack: Out of order keys.",this,a,l,c),t=!1;break}c=l}if(i!==void 0&&Hu(i))for(let a=0,l=i.length;a!==l;++a){let h=i[a];if(isNaN(h)){me("KeyframeTrack: Value is not a valid number.",this,a,h),t=!1;break}}return t}optimize(){let t=this.times.slice(),e=this.values.slice(),n=this.getValueSize(),i=this.getInterpolation()===mo,r=t.length-1,c=1;for(let a=1;a<r;++a){let l=!1,h=t[a],u=t[a+1];if(h!==u&&(a!==1||h!==t[0]))if(i)l=!0;else{let f=a*n,o=f-n,d=f+n;for(let p=0;p!==n;++p){let m=e[f+p];if(m!==e[o+p]||m!==e[d+p]){l=!0;break}}}if(l){if(a!==c){t[c]=t[a];let f=a*n,o=c*n;for(let d=0;d!==n;++d)e[o+d]=e[f+d]}++c}}if(r>0){t[c]=t[r];for(let a=r*n,l=c*n,h=0;h!==n;++h)e[l+h]=e[a+h];++c}return c!==t.length?(this.times=t.slice(0,c),this.values=e.slice(0,c*n)):(this.times=t,this.values=e),this}clone(){let t=this.times.slice(),e=this.values.slice(),n=this.constructor,i=new n(this.name,t,e);return i.createInterpolant=this.createInterpolant,po(this.settings)&&(i.settings={inTangents:this.settings.inTangents.slice(),outTangents:this.settings.outTangents.slice()}),i}};function Nl(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]+=t}function kl(s,t){for(let e=0,n=s.length;e!==n;e+=2)s[e]*=t}Tn.prototype.ValueTypeName="";Tn.prototype.TimeBufferType=Float32Array;Tn.prototype.ValueBufferType=Float32Array;Tn.prototype.DefaultInterpolation=yo;var Fi=class extends Tn{constructor(t,e,n){super(t,e,n)}};Fi.prototype.ValueTypeName="bool";Fi.prototype.ValueBufferType=Array;Fi.prototype.DefaultInterpolation=Pr;Fi.prototype.InterpolantFactoryMethodLinear=void 0;Fi.prototype.InterpolantFactoryMethodSmooth=void 0;var Do=class extends Tn{constructor(t,e,n,i){super(t,e,n,i)}};Do.prototype.ValueTypeName="color";var Fo=class extends Tn{constructor(t,e,n,i){super(t,e,n,i)}};Fo.prototype.ValueTypeName="number";var No=class extends Di{constructor(t,e,n,i){super(t,e,n,i)}interpolate_(t,e,n,i){let r=this.resultBuffer,c=this.sampleValues,a=this.valueSize,l=(n-e)/(i-e),h=t*a;for(let u=h+a;h!==u;h+=4)yi.slerpFlat(r,0,c,h-a,c,h,l);return r}},Rr=class extends Tn{constructor(t,e,n,i){super(t,e,n,i)}InterpolantFactoryMethodLinear(t){return new No(this.times,this.values,this.getValueSize(),t)}};Rr.prototype.ValueTypeName="quaternion";Rr.prototype.InterpolantFactoryMethodSmooth=void 0;var Ni=class extends Tn{constructor(t,e,n){super(t,e,n)}};Ni.prototype.ValueTypeName="string";Ni.prototype.ValueBufferType=Array;Ni.prototype.DefaultInterpolation=Pr;Ni.prototype.InterpolantFactoryMethodLinear=void 0;Ni.prototype.InterpolantFactoryMethodSmooth=void 0;var ko=class extends Tn{constructor(t,e,n,i){super(t,e,n,i)}};ko.prototype.ValueTypeName="vector";var Uo=class{constructor(t,e,n){let i=this,r=!1,c=0,a=0,l,h=[];this.onStart=void 0,this.onLoad=t,this.onProgress=e,this.onError=n,this._abortController=null,this.itemStart=function(u){a++,r===!1&&i.onStart!==void 0&&i.onStart(u,c,a),r=!0},this.itemEnd=function(u){c++,i.onProgress!==void 0&&i.onProgress(u,c,a),c===a&&(r=!1,i.onLoad!==void 0&&i.onLoad())},this.itemError=function(u){i.onError!==void 0&&i.onError(u)},this.resolveURL=function(u){return u=u.normalize("NFC"),l?l(u):u},this.setURLModifier=function(u){return l=u,this},this.addHandler=function(u,f){return h.push(u,f),this},this.removeHandler=function(u){let f=h.indexOf(u);return f!==-1&&h.splice(f,2),this},this.getHandler=function(u){for(let f=0,o=h.length;f<o;f+=2){let d=h[f],p=h[f+1];if(d.global&&(d.lastIndex=0),d.test(u))return p}return null},this.abort=function(){return this.abortController.abort(),this._abortController=null,this}}get abortController(){return this._abortController||(this._abortController=new AbortController),this._abortController}},Ql=new Uo,Bo=class{constructor(t){this.manager=t!==void 0?t:Ql,this.crossOrigin="anonymous",this.withCredentials=!1,this.path="",this.resourcePath="",this.requestHeader={},this.priority="auto",this.cache="default",typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("observe",{detail:this}))}load(){}loadAsync(t,e){let n=this;return new Promise(function(i,r){n.load(t,i,e,r)})}parse(){}setCrossOrigin(t){return this.crossOrigin=t,this}setWithCredentials(t){return this.withCredentials=t,this}setPath(t){return this.path=t,this}setResourcePath(t){return this.resourcePath=t,this}setRequestHeader(t){return this.requestHeader=t,this}setPriority(t){return this.priority=t,this}setCache(t){return this.cache=t,this}abort(){return this}};Bo.DEFAULT_MATERIAL_NAME="__DEFAULT";var mc="\\[\\]\\.:\\/",lf=new RegExp("["+mc+"]","g"),gc="[^"+mc+"]",hf="[^"+mc.replace("\\.","")+"]",uf=/((?:WC+[\/:])*)/.source.replace("WC",gc),ff=/(WCOD+)?/.source.replace("WCOD",hf),df=/(?:\.(WC+)(?:\[(.+)\])?)?/.source.replace("WC",gc),pf=/\.(WC+)(?:\[(.+)\])?/.source.replace("WC",gc),mf=new RegExp("^"+uf+ff+df+pf+"$"),gf=["material","materials","bones","map"],ic=class{constructor(t,e,n){let i=n||he.parseTrackName(e);this._targetGroup=t,this._bindings=t.subscribe_(e,i)}getValue(t,e){this.bind();let n=this._targetGroup.nCachedObjects_,i=this._bindings[n];i!==void 0&&i.getValue(t,e)}setValue(t,e){let n=this._bindings;for(let i=this._targetGroup.nCachedObjects_,r=n.length;i!==r;++i)n[i].setValue(t,e)}bind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].bind()}unbind(){let t=this._bindings;for(let e=this._targetGroup.nCachedObjects_,n=t.length;e!==n;++e)t[e].unbind()}},he=class s{constructor(t,e,n){this.path=e,this.parsedPath=n||s.parseTrackName(e),this.node=s.findNode(t,this.parsedPath.nodeName),this.rootNode=t,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}static create(t,e,n){return t&&t.isAnimationObjectGroup?new s.Composite(t,e,n):new s(t,e,n)}static sanitizeNodeName(t){return t.replace(/\s/g,"_").replace(lf,"")}static parseTrackName(t){let e=mf.exec(t);if(e===null)throw new Error("THREE.PropertyBinding: Cannot parse trackName: "+t);let n={nodeName:e[2],objectName:e[3],objectIndex:e[4],propertyName:e[5],propertyIndex:e[6]},i=n.nodeName&&n.nodeName.lastIndexOf(".");if(i!==void 0&&i!==-1){let r=n.nodeName.substring(i+1);gf.indexOf(r)!==-1&&(n.nodeName=n.nodeName.substring(0,i),n.objectName=r)}if(n.propertyName===null||n.propertyName.length===0)throw new Error("THREE.PropertyBinding: can not parse propertyName from trackName: "+t);return n}static findNode(t,e){if(e===void 0||e===""||e==="."||e===-1||e===t.name||e===t.uuid)return t;if(t.skeleton){let n=t.skeleton.getBoneByName(e);if(n!==void 0)return n}if(t.children){let n=function(r){for(let c=0;c<r.length;c++){let a=r[c];if(a.name===e||a.uuid===e)return a;let l=n(a.children);if(l)return l}return null},i=n(t.children);if(i)return i}return null}_getValue_unavailable(){}_setValue_unavailable(){}_getValue_direct(t,e){t[e]=this.targetObject[this.propertyName]}_getValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)t[e++]=n[i]}_getValue_arrayElement(t,e){t[e]=this.resolvedProperty[this.propertyIndex]}_getValue_toArray(t,e){this.resolvedProperty.toArray(t,e)}_setValue_direct(t,e){this.targetObject[this.propertyName]=t[e]}_setValue_direct_setNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.needsUpdate=!0}_setValue_direct_setMatrixWorldNeedsUpdate(t,e){this.targetObject[this.propertyName]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_array(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++]}_setValue_array_setNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.needsUpdate=!0}_setValue_array_setMatrixWorldNeedsUpdate(t,e){let n=this.resolvedProperty;for(let i=0,r=n.length;i!==r;++i)n[i]=t[e++];this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_arrayElement(t,e){this.resolvedProperty[this.propertyIndex]=t[e]}_setValue_arrayElement_setNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.needsUpdate=!0}_setValue_arrayElement_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty[this.propertyIndex]=t[e],this.targetObject.matrixWorldNeedsUpdate=!0}_setValue_fromArray(t,e){this.resolvedProperty.fromArray(t,e)}_setValue_fromArray_setNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.needsUpdate=!0}_setValue_fromArray_setMatrixWorldNeedsUpdate(t,e){this.resolvedProperty.fromArray(t,e),this.targetObject.matrixWorldNeedsUpdate=!0}_getValue_unbound(t,e){this.bind(),this.getValue(t,e)}_setValue_unbound(t,e){this.bind(),this.setValue(t,e)}bind(){let t=this.node,e=this.parsedPath,n=e.objectName,i=e.propertyName,r=e.propertyIndex;if(t||(t=s.findNode(this.rootNode,e.nodeName),this.node=t),this.getValue=this._getValue_unavailable,this.setValue=this._setValue_unavailable,!t){Ne("PropertyBinding: No target node found for track: "+this.path+".");return}if(n){let h=e.objectIndex;switch(n){case"materials":if(!t.material){me("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.materials){me("PropertyBinding: Can not bind to material.materials as node.material does not have a materials array.",this);return}t=t.material.materials;break;case"bones":if(!t.skeleton){me("PropertyBinding: Can not bind to bones as node does not have a skeleton.",this);return}t=t.skeleton.bones;for(let u=0;u<t.length;u++)if(t[u].name===h){h=u;break}break;case"map":if("map"in t){t=t.map;break}if(!t.material){me("PropertyBinding: Can not bind to material as node does not have a material.",this);return}if(!t.material.map){me("PropertyBinding: Can not bind to material.map as node.material does not have a map.",this);return}t=t.material.map;break;default:if(t[n]===void 0){me("PropertyBinding: Can not bind to objectName of node undefined.",this);return}t=t[n]}if(h!==void 0){if(t[h]===void 0){me("PropertyBinding: Trying to bind to objectIndex of objectName, but is undefined.",this,t);return}t=t[h]}}let c=t[i];if(c===void 0){let h=e.nodeName;me("PropertyBinding: Trying to update property for track: "+h+"."+i+" but it wasn't found.",t);return}let a=this.Versioning.None;this.targetObject=t,t.isMaterial===!0?a=this.Versioning.NeedsUpdate:t.isObject3D===!0&&(a=this.Versioning.MatrixWorldNeedsUpdate);let l=this.BindingType.Direct;if(r!==void 0){if(i==="morphTargetInfluences"){if(!t.geometry){me("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.",this);return}if(!t.geometry.morphAttributes){me("PropertyBinding: Can not bind to morphTargetInfluences because node does not have a geometry.morphAttributes.",this);return}t.morphTargetDictionary[r]!==void 0&&(r=t.morphTargetDictionary[r])}l=this.BindingType.ArrayElement,this.resolvedProperty=c,this.propertyIndex=r}else c.fromArray!==void 0&&c.toArray!==void 0?(l=this.BindingType.HasFromToArray,this.resolvedProperty=c):Array.isArray(c)?(l=this.BindingType.EntireArray,this.resolvedProperty=c):this.propertyName=i;this.getValue=this.GetterByBindingType[l],this.setValue=this.SetterByBindingTypeAndVersioning[l][a]}unbind(){this.node=null,this.getValue=this._getValue_unbound,this.setValue=this._setValue_unbound}};he.Composite=ic;he.prototype.BindingType={Direct:0,EntireArray:1,ArrayElement:2,HasFromToArray:3};he.prototype.Versioning={None:0,NeedsUpdate:1,MatrixWorldNeedsUpdate:2};he.prototype.GetterByBindingType=[he.prototype._getValue_direct,he.prototype._getValue_array,he.prototype._getValue_arrayElement,he.prototype._getValue_toArray];he.prototype.SetterByBindingTypeAndVersioning=[[he.prototype._setValue_direct,he.prototype._setValue_direct_setNeedsUpdate,he.prototype._setValue_direct_setMatrixWorldNeedsUpdate],[he.prototype._setValue_array,he.prototype._setValue_array_setNeedsUpdate,he.prototype._setValue_array_setMatrixWorldNeedsUpdate],[he.prototype._setValue_arrayElement,he.prototype._setValue_arrayElement_setNeedsUpdate,he.prototype._setValue_arrayElement_setMatrixWorldNeedsUpdate],[he.prototype._setValue_fromArray,he.prototype._setValue_fromArray_setNeedsUpdate,he.prototype._setValue_fromArray_setMatrixWorldNeedsUpdate]];var Zg=new Float32Array(1);var sc=class{static{this.prototype.isMatrix2=!0}constructor(t,e,n,i){this.elements=[1,0,0,1],t!==void 0&&this.set(t,e,n,i)}identity(){return this.set(1,0,0,1),this}fromArray(t,e=0){for(let n=0;n<4;n++)this.elements[n]=t[n+e];return this}set(t,e,n,i){let r=this.elements;return r[0]=t,r[2]=e,r[1]=n,r[3]=i,this}};typeof __THREE_DEVTOOLS__<"u"&&__THREE_DEVTOOLS__.dispatchEvent(new CustomEvent("register",{detail:{revision:"187"}}));typeof window<"u"&&(window.__THREE__?Ne("WARNING: Multiple instances of Three.js being imported."):window.__THREE__="187");var yf=`#ifdef USE_ALPHAHASH
	if ( diffuseColor.a < getAlphaHashThreshold( vPosition ) ) discard;
#endif`,bf=`#ifdef USE_ALPHAHASH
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
#endif`,_f=`#ifdef USE_ALPHAMAP
	diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).g;
#endif`,vf=`#ifdef USE_ALPHAMAP
	uniform sampler2D alphaMap;
#endif`,Mf=`#ifdef USE_ALPHATEST
	#ifdef ALPHA_TO_COVERAGE
	diffuseColor.a = smoothstep( alphaTest, alphaTest + fwidth( diffuseColor.a ), diffuseColor.a );
	if ( diffuseColor.a == 0.0 ) discard;
	#else
	if ( diffuseColor.a < alphaTest ) discard;
	#endif
#endif`,Sf=`#ifdef USE_ALPHATEST
	uniform float alphaTest;
#endif`,wf=`#ifdef USE_AOMAP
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
#endif`,Tf=`#ifdef USE_AOMAP
	uniform sampler2D aoMap;
	uniform float aoMapIntensity;
#endif`,Af=`#ifdef USE_BATCHING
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
#endif`,Ef=`#ifdef USE_BATCHING
	mat4 batchingMatrix = getBatchingMatrix( getIndirectIndex( gl_DrawID ) );
#endif`,Pf=`vec3 transformed = vec3( position );
#ifdef USE_ALPHAHASH
	vPosition = vec3( position );
#endif`,Cf=`vec3 objectNormal = vec3( normal );
#ifdef USE_TANGENT
	vec3 objectTangent = vec3( tangent.xyz );
#endif`,Rf=`float G_BlinnPhong_Implicit( ) {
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
} // validated`,If=`#ifdef USE_IRIDESCENCE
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
#endif`,Lf=`#ifdef USE_BUMPMAP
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
#endif`,Df=`#if NUM_CLIPPING_PLANES > 0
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
#endif`,Ff=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
	uniform vec4 clippingPlanes[ NUM_CLIPPING_PLANES ];
#endif`,Nf=`#if NUM_CLIPPING_PLANES > 0
	varying vec3 vClipPosition;
#endif`,kf=`#if NUM_CLIPPING_PLANES > 0
	vClipPosition = - mvPosition.xyz;
#endif`,Uf=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	diffuseColor *= vColor;
#endif`,Bf=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
	varying vec4 vColor;
#endif`,Of=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
	varying vec4 vColor;
#endif`,zf=`#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) || defined( USE_INSTANCING_COLOR ) || defined( USE_BATCHING_COLOR )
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
#endif`,Vf=`#define PI 3.141592653589793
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
} // validated`,Hf=`vec3 transformedNormal = objectNormal;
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
#endif`,Gf=`#ifdef USE_DISPLACEMENTMAP
	uniform sampler2D displacementMap;
	uniform float displacementScale;
	uniform float displacementBias;
#endif`,Wf=`#ifdef USE_DISPLACEMENTMAP
	transformed += normalize( objectNormal ) * ( texture2D( displacementMap, vDisplacementMapUv ).x * displacementScale + displacementBias );
#endif`,Xf=`#ifdef USE_EMISSIVEMAP
	vec4 emissiveColor = texture2D( emissiveMap, vEmissiveMapUv );
	#ifdef DECODE_VIDEO_TEXTURE_EMISSIVE
		emissiveColor = sRGBTransferEOTF( emissiveColor );
	#endif
	totalEmissiveRadiance *= emissiveColor.rgb;
#endif`,qf=`#ifdef USE_EMISSIVEMAP
	uniform sampler2D emissiveMap;
#endif`,Yf="gl_FragColor = linearToOutputTexel( gl_FragColor );",Zf=`vec4 LinearTransferOETF( in vec4 value ) {
	return value;
}
vec4 sRGBTransferEOTF( in vec4 value ) {
	return vec4( mix( pow( value.rgb * 0.9478672986 + vec3( 0.0521327014 ), vec3( 2.4 ) ), value.rgb * 0.0773993808, vec3( lessThanEqual( value.rgb, vec3( 0.04045 ) ) ) ), value.a );
}
vec4 sRGBTransferOETF( in vec4 value ) {
	return vec4( mix( pow( value.rgb, vec3( 0.41666 ) ) * 1.055 - vec3( 0.055 ), value.rgb * 12.92, vec3( lessThanEqual( value.rgb, vec3( 0.0031308 ) ) ) ), value.a );
}`,jf=`#ifdef USE_ENVMAP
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
#endif`,Jf=`#ifdef USE_ENVMAP
	uniform float envMapIntensity;
	uniform mat3 envMapRotation;
	uniform samplerCube envMap;
	#ifdef ENVMAP_TYPE_PMREM
		float roughnessToMip( const in float roughness ) {
			float r = clamp( roughness, 0.0, 1.0 );
			return ENVMAP_MAX_LOD * r * ( 2.0 - r );
		}
	#endif
#endif`,Kf=`#ifdef USE_ENVMAP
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
#endif`,$f=`#ifdef USE_ENVMAP
	#if defined( USE_BUMPMAP ) || defined( USE_NORMALMAP ) || defined( PHONG ) || defined( LAMBERT )
		#define ENV_WORLDPOS
	#endif
	#ifdef ENV_WORLDPOS
		
		varying vec3 vWorldPosition;
	#else
		varying vec3 vReflect;
		uniform float refractionRatio;
	#endif
#endif`,Qf=`#ifdef USE_ENVMAP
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
#endif`,td=`#ifdef USE_FOG
	vFogDepth = - mvPosition.z;
#endif`,ed=`#ifdef USE_FOG
	varying float vFogDepth;
#endif`,nd=`#ifdef USE_FOG
	#ifdef FOG_EXP2
		float fogFactor = 1.0 - exp( - fogDensity * fogDensity * vFogDepth * vFogDepth );
	#else
		float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
	#endif
	gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor, fogFactor );
#endif`,id=`#ifdef USE_FOG
	uniform vec3 fogColor;
	varying float vFogDepth;
	#ifdef FOG_EXP2
		uniform float fogDensity;
	#else
		uniform float fogNear;
		uniform float fogFar;
	#endif
#endif`,sd=`#ifdef USE_GRADIENTMAP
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
}`,rd=`#ifdef USE_LIGHTMAP
	uniform sampler2D lightMap;
	uniform float lightMapIntensity;
#endif`,od=`LambertMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularStrength = specularStrength;`,ad=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Lambert`,cd=`uniform bool receiveShadow;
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
#include <lightprobes_pars_fragment>`,ld=`#ifdef USE_ENVMAP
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
#endif`,hd=`ToonMaterial material;
material.diffuseColor = diffuseColor.rgb;`,ud=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_Toon`,fd=`BlinnPhongMaterial material;
material.diffuseColor = diffuseColor.rgb;
material.specularColor = specular;
material.specularShininess = shininess;
material.specularStrength = specularStrength;`,dd=`varying vec3 vViewPosition;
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
#define RE_IndirectDiffuse		RE_IndirectDiffuse_BlinnPhong`,pd=`PhysicalMaterial material;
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
#endif`,md=`uniform sampler2D dfgLUT;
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
}`,gd=`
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
#endif`,xd=`#if defined( RE_IndirectDiffuse )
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
#endif`,yd=`#if defined( RE_IndirectDiffuse )
	#if defined( LAMBERT ) || defined( PHONG )
		irradiance += iblIrradiance;
	#endif
	RE_IndirectDiffuse( irradiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif
#if defined( RE_IndirectSpecular )
	RE_IndirectSpecular( radiance, iblIrradiance, clearcoatRadiance, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
#endif`,bd=`#if NUM_LIGHT_PROBE_GRIDS > 0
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
#endif`,_d=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	gl_FragDepth = vIsPerspective == 0.0 ? gl_FragCoord.z : log2( vFragDepth ) * logDepthBufFC * 0.5;
#endif`,vd=`#if defined( USE_LOGARITHMIC_DEPTH_BUFFER )
	uniform float logDepthBufFC;
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Md=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	varying float vFragDepth;
	varying float vIsPerspective;
#endif`,Sd=`#ifdef USE_LOGARITHMIC_DEPTH_BUFFER
	vFragDepth = 1.0 + gl_Position.w;
	vIsPerspective = float( isPerspectiveMatrix( projectionMatrix ) );
#endif`,wd=`#ifdef USE_MAP
	vec4 sampledDiffuseColor = texture2D( map, vMapUv );
	#ifdef DECODE_VIDEO_TEXTURE
		sampledDiffuseColor = sRGBTransferEOTF( sampledDiffuseColor );
	#endif
	diffuseColor *= sampledDiffuseColor;
#endif`,Td=`#ifdef USE_MAP
	uniform sampler2D map;
#endif`,Ad=`#if defined( USE_MAP ) || defined( USE_ALPHAMAP )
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
#endif`,Ed=`#if defined( USE_POINTS_UV )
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
#endif`,Pd=`float metalnessFactor = metalness;
#ifdef USE_METALNESSMAP
	vec4 texelMetalness = texture2D( metalnessMap, vMetalnessMapUv );
	metalnessFactor *= texelMetalness.b;
#endif`,Cd=`#ifdef USE_METALNESSMAP
	uniform sampler2D metalnessMap;
#endif`,Rd=`#ifdef USE_INSTANCING_MORPH
	float morphTargetInfluences[ MORPHTARGETS_COUNT ];
	float morphTargetBaseInfluence = texelFetch( morphTexture, ivec2( 0, gl_InstanceID ), 0 ).r;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		morphTargetInfluences[i] =  texelFetch( morphTexture, ivec2( i + 1, gl_InstanceID ), 0 ).r;
	}
#endif`,Id=`#if defined( USE_MORPHCOLORS )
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
#endif`,Ld=`#ifdef USE_MORPHNORMALS
	objectNormal *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) objectNormal += getMorph( gl_VertexID, i, 1 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Dd=`#ifdef USE_MORPHTARGETS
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
#endif`,Fd=`#ifdef USE_MORPHTARGETS
	transformed *= morphTargetBaseInfluence;
	for ( int i = 0; i < MORPHTARGETS_COUNT; i ++ ) {
		if ( morphTargetInfluences[ i ] != 0.0 ) transformed += getMorph( gl_VertexID, i, 0 ).xyz * morphTargetInfluences[ i ];
	}
#endif`,Nd=`float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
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
vec3 nonPerturbedNormal = normal;`,kd=`#ifdef USE_NORMALMAP_OBJECTSPACE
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
#endif`,Ud=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Bd=`#ifndef FLAT_SHADED
	varying vec3 vNormal;
	#ifdef USE_TANGENT
		varying vec3 vTangent;
		varying vec3 vBitangent;
	#endif
#endif`,Od=`#ifndef FLAT_SHADED
	vNormal = normalize( transformedNormal );
	#ifdef USE_TANGENT
		vTangent = normalize( transformedTangent );
		vBitangent = normalize( cross( vNormal, vTangent ) * tangent.w );
		#ifdef FLIP_SIDED
			vBitangent = - vBitangent;
		#endif
	#endif
#endif`,zd=`#ifdef USE_NORMALMAP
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
#endif`,Vd=`#ifdef USE_CLEARCOAT
	vec3 clearcoatNormal = nonPerturbedNormal;
#endif`,Hd=`#ifdef USE_CLEARCOAT_NORMALMAP
	vec3 clearcoatMapN = texture2D( clearcoatNormalMap, vClearcoatNormalMapUv ).xyz * 2.0 - 1.0;
	clearcoatMapN.xy *= clearcoatNormalScale;
	clearcoatNormal = normalize( tbn2 * clearcoatMapN );
#endif`,Gd=`#ifdef USE_CLEARCOATMAP
	uniform sampler2D clearcoatMap;
#endif
#ifdef USE_CLEARCOAT_NORMALMAP
	uniform sampler2D clearcoatNormalMap;
	uniform vec2 clearcoatNormalScale;
#endif
#ifdef USE_CLEARCOAT_ROUGHNESSMAP
	uniform sampler2D clearcoatRoughnessMap;
#endif`,Wd=`#ifdef USE_IRIDESCENCEMAP
	uniform sampler2D iridescenceMap;
#endif
#ifdef USE_IRIDESCENCE_THICKNESSMAP
	uniform sampler2D iridescenceThicknessMap;
#endif`,Xd=`#ifdef OPAQUE
diffuseColor.a = 1.0;
#endif
#ifdef USE_TRANSMISSION
diffuseColor.a *= material.transmissionAlpha;
#endif
gl_FragColor = vec4( outgoingLight, diffuseColor.a );`,qd=`vec3 packNormalToRGB( const in vec3 normal ) {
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
}`,Yd=`#ifdef PREMULTIPLIED_ALPHA
	gl_FragColor.rgb *= gl_FragColor.a;
#endif`,Zd=`vec4 mvPosition = vec4( transformed, 1.0 );
#ifdef USE_BATCHING
	mvPosition = batchingMatrix * mvPosition;
#endif
#ifdef USE_INSTANCING
	mvPosition = instanceMatrix * mvPosition;
#endif
mvPosition = modelViewMatrix * mvPosition;
gl_Position = projectionMatrix * mvPosition;`,jd=`#ifdef DITHERING
	gl_FragColor.rgb = dithering( gl_FragColor.rgb );
#endif`,Jd=`#ifdef DITHERING
	vec3 dithering( vec3 color ) {
		float grid_position = rand( gl_FragCoord.xy );
		vec3 dither_shift_RGB = vec3( 0.25 / 255.0, -0.25 / 255.0, 0.25 / 255.0 );
		dither_shift_RGB = mix( 2.0 * dither_shift_RGB, -2.0 * dither_shift_RGB, grid_position );
		return color + dither_shift_RGB;
	}
#endif`,Kd=`float roughnessFactor = roughness;
#ifdef USE_ROUGHNESSMAP
	vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );
	roughnessFactor *= texelRoughness.g;
#endif`,$d=`#ifdef USE_ROUGHNESSMAP
	uniform sampler2D roughnessMap;
#endif`,Qd=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,tp=`#if NUM_SPOT_LIGHT_COORDS > 0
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
#endif`,ep=`#if ( defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 0 || NUM_SUN_LIGHT_SHADOWS > 0 || NUM_POINT_LIGHT_SHADOWS > 0 ) ) || ( NUM_SPOT_LIGHT_COORDS > 0 )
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
#endif`,np=`float getShadowMask() {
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
}`,ip=`#ifdef USE_SKINNING
	mat4 boneMatX = getBoneMatrix( skinIndex.x );
	mat4 boneMatY = getBoneMatrix( skinIndex.y );
	mat4 boneMatZ = getBoneMatrix( skinIndex.z );
	mat4 boneMatW = getBoneMatrix( skinIndex.w );
#endif`,sp=`#ifdef USE_SKINNING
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
#endif`,rp=`#ifdef USE_SKINNING
	vec4 skinVertex = bindMatrix * vec4( transformed, 1.0 );
	vec4 skinned = vec4( 0.0 );
	skinned += boneMatX * skinVertex * skinWeight.x;
	skinned += boneMatY * skinVertex * skinWeight.y;
	skinned += boneMatZ * skinVertex * skinWeight.z;
	skinned += boneMatW * skinVertex * skinWeight.w;
	transformed = ( bindMatrixInverse * skinned ).xyz;
#endif`,op=`#ifdef USE_SKINNING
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
#endif`,ap=`float specularStrength;
#ifdef USE_SPECULARMAP
	vec4 texelSpecular = texture2D( specularMap, vSpecularMapUv );
	specularStrength = texelSpecular.r;
#else
	specularStrength = 1.0;
#endif`,cp=`#ifdef USE_SPECULARMAP
	uniform sampler2D specularMap;
#endif`,lp=`#if defined( TONE_MAPPING )
	gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );
#endif`,hp=`#ifndef saturate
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
vec3 CustomToneMapping( vec3 color ) { return color; }`,up=`#ifdef USE_TRANSMISSION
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
#endif`,fp=`#ifdef USE_TRANSMISSION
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
#endif`,dp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,pp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,mp=`#if defined( USE_UV ) || defined( USE_ANISOTROPY )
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
#endif`,gp=`#if defined( USE_ENVMAP ) || defined( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
	vec4 worldPosition = vec4( transformed, 1.0 );
	#ifdef USE_BATCHING
		worldPosition = batchingMatrix * worldPosition;
	#endif
	#ifdef USE_INSTANCING
		worldPosition = instanceMatrix * worldPosition;
	#endif
	worldPosition = modelMatrix * worldPosition;
#endif`,xp=`varying vec2 vUv;
uniform mat3 uvTransform;
void main() {
	vUv = ( uvTransform * vec3( uv, 1 ) ).xy;
	gl_Position = vec4( position.xy, 1.0, 1.0 );
}`,yp=`uniform sampler2D t2D;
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
}`,bp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,_p=`uniform float backgroundBlurriness;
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
}`,vp=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
	gl_Position.z = gl_Position.w;
}`,Mp=`uniform samplerCube tCube;
uniform float tFlip;
uniform float opacity;
varying vec3 vWorldDirection;
void main() {
	vec4 texColor = textureCube( tCube, vec3( tFlip * vWorldDirection.x, vWorldDirection.yz ) );
	gl_FragColor = texColor;
	gl_FragColor.a *= opacity;
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Sp=`#include <common>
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
}`,wp=`#if DEPTH_PACKING == 3200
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
}`,Tp=`#define DISTANCE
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
}`,Ap=`#define DISTANCE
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
}`,Ep=`varying vec3 vWorldDirection;
#include <common>
void main() {
	vWorldDirection = transformDirection( position, modelMatrix );
	#include <begin_vertex>
	#include <project_vertex>
}`,Pp=`uniform sampler2D tEquirect;
varying vec3 vWorldDirection;
#include <common>
void main() {
	vec3 direction = normalize( vWorldDirection );
	vec2 sampleUV = equirectUv( direction );
	gl_FragColor = texture2D( tEquirect, sampleUV );
	#include <tonemapping_fragment>
	#include <colorspace_fragment>
}`,Cp=`uniform float scale;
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
}`,Rp=`uniform vec3 diffuse;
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
}`,Ip=`#include <common>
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
}`,Lp=`uniform vec3 diffuse;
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
}`,Dp=`#define LAMBERT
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
}`,Fp=`#define LAMBERT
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
}`,Np=`#define MATCAP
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
}`,kp=`#define MATCAP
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
}`,Up=`#define NORMAL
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
}`,Bp=`#define NORMAL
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
}`,Op=`#define PHONG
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
}`,zp=`#define PHONG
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
}`,Vp=`#define STANDARD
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
}`,Hp=`#define STANDARD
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
}`,Gp=`#define TOON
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
}`,Wp=`#define TOON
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
}`,Xp=`uniform float size;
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
}`,qp=`uniform vec3 diffuse;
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
}`,Yp=`#include <common>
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
}`,Zp=`uniform vec3 color;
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
}`,jp=`uniform float rotation;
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
}`,Jp=`uniform vec3 diffuse;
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
}`,zt={alphahash_fragment:yf,alphahash_pars_fragment:bf,alphamap_fragment:_f,alphamap_pars_fragment:vf,alphatest_fragment:Mf,alphatest_pars_fragment:Sf,aomap_fragment:wf,aomap_pars_fragment:Tf,batching_pars_vertex:Af,batching_vertex:Ef,begin_vertex:Pf,beginnormal_vertex:Cf,bsdfs:Rf,iridescence_fragment:If,bumpmap_pars_fragment:Lf,clipping_planes_fragment:Df,clipping_planes_pars_fragment:Ff,clipping_planes_pars_vertex:Nf,clipping_planes_vertex:kf,color_fragment:Uf,color_pars_fragment:Bf,color_pars_vertex:Of,color_vertex:zf,common:Vf,defaultnormal_vertex:Hf,displacementmap_pars_vertex:Gf,displacementmap_vertex:Wf,emissivemap_fragment:Xf,emissivemap_pars_fragment:qf,colorspace_fragment:Yf,colorspace_pars_fragment:Zf,envmap_fragment:jf,envmap_common_pars_fragment:Jf,envmap_pars_fragment:Kf,envmap_pars_vertex:$f,envmap_physical_pars_fragment:ld,envmap_vertex:Qf,fog_vertex:td,fog_pars_vertex:ed,fog_fragment:nd,fog_pars_fragment:id,gradientmap_pars_fragment:sd,lightmap_pars_fragment:rd,lights_lambert_fragment:od,lights_lambert_pars_fragment:ad,lights_pars_begin:cd,lights_toon_fragment:hd,lights_toon_pars_fragment:ud,lights_phong_fragment:fd,lights_phong_pars_fragment:dd,lights_physical_fragment:pd,lights_physical_pars_fragment:md,lights_fragment_begin:gd,lights_fragment_maps:xd,lights_fragment_end:yd,lightprobes_pars_fragment:bd,logdepthbuf_fragment:_d,logdepthbuf_pars_fragment:vd,logdepthbuf_pars_vertex:Md,logdepthbuf_vertex:Sd,map_fragment:wd,map_pars_fragment:Td,map_particle_fragment:Ad,map_particle_pars_fragment:Ed,metalnessmap_fragment:Pd,metalnessmap_pars_fragment:Cd,morphinstance_vertex:Rd,morphcolor_vertex:Id,morphnormal_vertex:Ld,morphtarget_pars_vertex:Dd,morphtarget_vertex:Fd,normal_fragment_begin:Nd,normal_fragment_maps:kd,normal_pars_fragment:Ud,normal_pars_vertex:Bd,normal_vertex:Od,normalmap_pars_fragment:zd,clearcoat_normal_fragment_begin:Vd,clearcoat_normal_fragment_maps:Hd,clearcoat_pars_fragment:Gd,iridescence_pars_fragment:Wd,opaque_fragment:Xd,packing:qd,premultiplied_alpha_fragment:Yd,project_vertex:Zd,dithering_fragment:jd,dithering_pars_fragment:Jd,roughnessmap_fragment:Kd,roughnessmap_pars_fragment:$d,shadowmap_pars_fragment:Qd,shadowmap_pars_vertex:tp,shadowmap_vertex:ep,shadowmask_pars_fragment:np,skinbase_vertex:ip,skinning_pars_vertex:sp,skinning_vertex:rp,skinnormal_vertex:op,specularmap_fragment:ap,specularmap_pars_fragment:cp,tonemapping_fragment:lp,tonemapping_pars_fragment:hp,transmission_fragment:up,transmission_pars_fragment:fp,uv_pars_fragment:dp,uv_pars_vertex:pp,uv_vertex:mp,worldpos_vertex:gp,background_vert:xp,background_frag:yp,backgroundCube_vert:bp,backgroundCube_frag:_p,cube_vert:vp,cube_frag:Mp,depth_vert:Sp,depth_frag:wp,distance_vert:Tp,distance_frag:Ap,equirect_vert:Ep,equirect_frag:Pp,linedashed_vert:Cp,linedashed_frag:Rp,meshbasic_vert:Ip,meshbasic_frag:Lp,meshlambert_vert:Dp,meshlambert_frag:Fp,meshmatcap_vert:Np,meshmatcap_frag:kp,meshnormal_vert:Up,meshnormal_frag:Bp,meshphong_vert:Op,meshphong_frag:zp,meshphysical_vert:Vp,meshphysical_frag:Hp,meshtoon_vert:Gp,meshtoon_frag:Wp,points_vert:Xp,points_frag:qp,shadow_vert:Yp,shadow_frag:Zp,sprite_vert:jp,sprite_frag:Jp},lt={common:{diffuse:{value:new Ue(16777215)},opacity:{value:1},map:{value:null},mapTransform:{value:new kt},alphaMap:{value:null},alphaMapTransform:{value:new kt},alphaTest:{value:0}},specularmap:{specularMap:{value:null},specularMapTransform:{value:new kt}},envmap:{envMap:{value:null},envMapRotation:{value:new kt},reflectivity:{value:1},ior:{value:1.5},refractionRatio:{value:.98},dfgLUT:{value:null}},aomap:{aoMap:{value:null},aoMapIntensity:{value:1},aoMapTransform:{value:new kt}},lightmap:{lightMap:{value:null},lightMapIntensity:{value:1},lightMapTransform:{value:new kt}},bumpmap:{bumpMap:{value:null},bumpMapTransform:{value:new kt},bumpScale:{value:1}},normalmap:{normalMap:{value:null},normalMapTransform:{value:new kt},normalScale:{value:new ke(1,1)}},displacementmap:{displacementMap:{value:null},displacementMapTransform:{value:new kt},displacementScale:{value:1},displacementBias:{value:0}},emissivemap:{emissiveMap:{value:null},emissiveMapTransform:{value:new kt}},metalnessmap:{metalnessMap:{value:null},metalnessMapTransform:{value:new kt}},roughnessmap:{roughnessMap:{value:null},roughnessMapTransform:{value:new kt}},gradientmap:{gradientMap:{value:null}},fog:{fogDensity:{value:25e-5},fogNear:{value:1},fogFar:{value:2e3},fogColor:{value:new Ue(16777215)}},lights:{ambientLightColor:{value:[]},lightProbe:{value:[]},sunLights:{value:[],properties:{direction:{},color:{}}},sunLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},sunShadowMatrix:{value:[]},sunShadowCascade:{value:[]},directionalLights:{value:[],properties:{direction:{},color:{}}},directionalLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},directionalShadowMatrix:{value:[]},spotLights:{value:[],properties:{color:{},position:{},direction:{},distance:{},coneCos:{},penumbraCos:{},decay:{}}},spotLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{}}},spotLightMap:{value:[]},spotLightMatrix:{value:[]},pointLights:{value:[],properties:{color:{},position:{},decay:{},distance:{}}},pointLightShadows:{value:[],properties:{shadowIntensity:1,shadowBias:{},shadowNormalBias:{},shadowRadius:{},shadowMapSize:{},shadowCameraNear:{},shadowCameraFar:{}}},pointShadowMatrix:{value:[]},hemisphereLights:{value:[],properties:{direction:{},skyColor:{},groundColor:{}}},rectAreaLights:{value:[],properties:{color:{},position:{},width:{},height:{}}},ltc_1:{value:null},ltc_2:{value:null},probesSH:{value:[]},probesMin:{value:[]},probesMax:{value:[]},probesResolution:{value:[]}},points:{diffuse:{value:new Ue(16777215)},opacity:{value:1},size:{value:1},scale:{value:1},map:{value:null},alphaMap:{value:null},alphaMapTransform:{value:new kt},alphaTest:{value:0},uvTransform:{value:new kt}},sprite:{diffuse:{value:new Ue(16777215)},opacity:{value:1},center:{value:new ke(.5,.5)},rotation:{value:0},map:{value:null},mapTransform:{value:new kt},alphaMap:{value:null},alphaMapTransform:{value:new kt},alphaTest:{value:0}}},t0={basic:{uniforms:en([lt.common,lt.specularmap,lt.envmap,lt.aomap,lt.lightmap,lt.fog]),vertexShader:zt.meshbasic_vert,fragmentShader:zt.meshbasic_frag},lambert:{uniforms:en([lt.common,lt.specularmap,lt.envmap,lt.aomap,lt.lightmap,lt.emissivemap,lt.bumpmap,lt.normalmap,lt.displacementmap,lt.fog,lt.lights,{emissive:{value:new Ue(0)},envMapIntensity:{value:1}}]),vertexShader:zt.meshlambert_vert,fragmentShader:zt.meshlambert_frag},phong:{uniforms:en([lt.common,lt.specularmap,lt.envmap,lt.aomap,lt.lightmap,lt.emissivemap,lt.bumpmap,lt.normalmap,lt.displacementmap,lt.fog,lt.lights,{emissive:{value:new Ue(0)},specular:{value:new Ue(1118481)},shininess:{value:30},envMapIntensity:{value:1}}]),vertexShader:zt.meshphong_vert,fragmentShader:zt.meshphong_frag},standard:{uniforms:en([lt.common,lt.envmap,lt.aomap,lt.lightmap,lt.emissivemap,lt.bumpmap,lt.normalmap,lt.displacementmap,lt.roughnessmap,lt.metalnessmap,lt.fog,lt.lights,{emissive:{value:new Ue(0)},roughness:{value:1},metalness:{value:0},envMapIntensity:{value:1}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag},toon:{uniforms:en([lt.common,lt.aomap,lt.lightmap,lt.emissivemap,lt.bumpmap,lt.normalmap,lt.displacementmap,lt.gradientmap,lt.fog,lt.lights,{emissive:{value:new Ue(0)}}]),vertexShader:zt.meshtoon_vert,fragmentShader:zt.meshtoon_frag},matcap:{uniforms:en([lt.common,lt.bumpmap,lt.normalmap,lt.displacementmap,lt.fog,{matcap:{value:null}}]),vertexShader:zt.meshmatcap_vert,fragmentShader:zt.meshmatcap_frag},points:{uniforms:en([lt.points,lt.fog]),vertexShader:zt.points_vert,fragmentShader:zt.points_frag},dashed:{uniforms:en([lt.common,lt.fog,{scale:{value:1},dashSize:{value:1},totalSize:{value:2}}]),vertexShader:zt.linedashed_vert,fragmentShader:zt.linedashed_frag},depth:{uniforms:en([lt.common,lt.displacementmap]),vertexShader:zt.depth_vert,fragmentShader:zt.depth_frag},normal:{uniforms:en([lt.common,lt.bumpmap,lt.normalmap,lt.displacementmap,{opacity:{value:1}}]),vertexShader:zt.meshnormal_vert,fragmentShader:zt.meshnormal_frag},sprite:{uniforms:en([lt.sprite,lt.fog]),vertexShader:zt.sprite_vert,fragmentShader:zt.sprite_frag},background:{uniforms:{uvTransform:{value:new kt},t2D:{value:null},backgroundIntensity:{value:1}},vertexShader:zt.background_vert,fragmentShader:zt.background_frag},backgroundCube:{uniforms:{envMap:{value:null},backgroundBlurriness:{value:0},backgroundIntensity:{value:1},backgroundRotation:{value:new kt}},vertexShader:zt.backgroundCube_vert,fragmentShader:zt.backgroundCube_frag},cube:{uniforms:{tCube:{value:null},tFlip:{value:-1},opacity:{value:1}},vertexShader:zt.cube_vert,fragmentShader:zt.cube_frag},equirect:{uniforms:{tEquirect:{value:null}},vertexShader:zt.equirect_vert,fragmentShader:zt.equirect_frag},distance:{uniforms:en([lt.common,lt.displacementmap,{referencePosition:{value:new Y},nearDistance:{value:1},farDistance:{value:1e3}}]),vertexShader:zt.distance_vert,fragmentShader:zt.distance_frag},shadow:{uniforms:en([lt.lights,lt.fog,{color:{value:new Ue(0)},opacity:{value:1}}]),vertexShader:zt.shadow_vert,fragmentShader:zt.shadow_frag}};t0.physical={uniforms:en([t0.standard.uniforms,{clearcoat:{value:0},clearcoatMap:{value:null},clearcoatMapTransform:{value:new kt},clearcoatNormalMap:{value:null},clearcoatNormalMapTransform:{value:new kt},clearcoatNormalScale:{value:new ke(1,1)},clearcoatRoughness:{value:0},clearcoatRoughnessMap:{value:null},clearcoatRoughnessMapTransform:{value:new kt},diffuseRoughness:{value:0},diffuseRoughnessMap:{value:null},diffuseRoughnessMapTransform:{value:new kt},dispersion:{value:0},retroreflectivity:{value:0},iridescence:{value:0},iridescenceMap:{value:null},iridescenceMapTransform:{value:new kt},iridescenceIOR:{value:1.3},iridescenceThicknessMinimum:{value:100},iridescenceThicknessMaximum:{value:400},iridescenceThicknessMap:{value:null},iridescenceThicknessMapTransform:{value:new kt},sheen:{value:0},sheenColor:{value:new Ue(0)},sheenColorMap:{value:null},sheenColorMapTransform:{value:new kt},sheenRoughness:{value:1},sheenRoughnessMap:{value:null},sheenRoughnessMapTransform:{value:new kt},transmission:{value:0},transmissionMap:{value:null},transmissionMapTransform:{value:new kt},transmissionSamplerSize:{value:new ke},transmissionSamplerMap:{value:null},thickness:{value:0},thicknessMap:{value:null},thicknessMapTransform:{value:new kt},attenuationDistance:{value:0},attenuationColor:{value:new Ue(0)},specularColor:{value:new Ue(1,1,1)},specularColorMap:{value:null},specularColorMapTransform:{value:new kt},specularIntensity:{value:1},specularIntensityMap:{value:null},specularIntensityMapTransform:{value:new kt},anisotropyVector:{value:new ke},anisotropyMap:{value:null},anisotropyMapTransform:{value:new kt}}]),vertexShader:zt.meshphysical_vert,fragmentShader:zt.meshphysical_frag};var Kp=new kt;Kp.set(-1,0,0,0,1,0,0,0,1);var Mv={[rc]:"LINEAR_TONE_MAPPING",[oc]:"REINHARD_TONE_MAPPING",[ac]:"CINEON_TONE_MAPPING",[cc]:"ACES_FILMIC_TONE_MAPPING",[hc]:"AGX_TONE_MAPPING",[uc]:"NEUTRAL_TONE_MAPPING",[lc]:"CUSTOM_TONE_MAPPING"};var Sv=new Float32Array(16),wv=new Float32Array(9),Tv=new Float32Array(4);var Av={[rc]:"Linear",[oc]:"Reinhard",[ac]:"Cineon",[cc]:"ACESFilmic",[hc]:"AgX",[uc]:"Neutral",[lc]:"Custom"};var Ev={[Ul]:"SHADOWMAP_TYPE_PCF",[Bl]:"SHADOWMAP_TYPE_VSM"};var Pv={[Hl]:"ENVMAP_MODE_REFRACTION"};var Cv={[Ol]:"ENVMAP_BLENDING_MULTIPLY",[zl]:"ENVMAP_BLENDING_MIX",[Vl]:"ENVMAP_BLENDING_ADD"};var $p=new kt;$p.set(-1,0,0,0,1,0,0,0,1);var Rv=new Uint16Array([12469,15057,12620,14925,13266,14620,13807,14376,14323,13990,14545,13625,14713,13328,14840,12882,14931,12528,14996,12233,15039,11829,15066,11525,15080,11295,15085,10976,15082,10705,15073,10495,13880,14564,13898,14542,13977,14430,14158,14124,14393,13732,14556,13410,14702,12996,14814,12596,14891,12291,14937,11834,14957,11489,14958,11194,14943,10803,14921,10506,14893,10278,14858,9960,14484,14039,14487,14025,14499,13941,14524,13740,14574,13468,14654,13106,14743,12678,14818,12344,14867,11893,14889,11509,14893,11180,14881,10751,14852,10428,14812,10128,14765,9754,14712,9466,14764,13480,14764,13475,14766,13440,14766,13347,14769,13070,14786,12713,14816,12387,14844,11957,14860,11549,14868,11215,14855,10751,14825,10403,14782,10044,14729,9651,14666,9352,14599,9029,14967,12835,14966,12831,14963,12804,14954,12723,14936,12564,14917,12347,14900,11958,14886,11569,14878,11247,14859,10765,14828,10401,14784,10011,14727,9600,14660,9289,14586,8893,14508,8533,15111,12234,15110,12234,15104,12216,15092,12156,15067,12010,15028,11776,14981,11500,14942,11205,14902,10752,14861,10393,14812,9991,14752,9570,14682,9252,14603,8808,14519,8445,14431,8145,15209,11449,15208,11451,15202,11451,15190,11438,15163,11384,15117,11274,15055,10979,14994,10648,14932,10343,14871,9936,14803,9532,14729,9218,14645,8742,14556,8381,14461,8020,14365,7603,15273,10603,15272,10607,15267,10619,15256,10631,15231,10614,15182,10535,15118,10389,15042,10167,14963,9787,14883,9447,14800,9115,14710,8665,14615,8318,14514,7911,14411,7507,14279,7198,15314,9675,15313,9683,15309,9712,15298,9759,15277,9797,15229,9773,15166,9668,15084,9487,14995,9274,14898,8910,14800,8539,14697,8234,14590,7790,14479,7409,14367,7067,14178,6621,15337,8619,15337,8631,15333,8677,15325,8769,15305,8871,15264,8940,15202,8909,15119,8775,15022,8565,14916,8328,14804,8009,14688,7614,14569,7287,14448,6888,14321,6483,14088,6171,15350,7402,15350,7419,15347,7480,15340,7613,15322,7804,15287,7973,15229,8057,15148,8012,15046,7846,14933,7611,14810,7357,14682,7069,14552,6656,14421,6316,14251,5948,14007,5528,15356,5942,15356,5977,15353,6119,15348,6294,15332,6551,15302,6824,15249,7044,15171,7122,15070,7050,14949,6861,14818,6611,14679,6349,14538,6067,14398,5651,14189,5311,13935,4958,15359,4123,15359,4153,15356,4296,15353,4646,15338,5160,15311,5508,15263,5829,15188,6042,15088,6094,14966,6001,14826,5796,14678,5543,14527,5287,14377,4985,14133,4586,13869,4257,15360,1563,15360,1642,15358,2076,15354,2636,15341,3350,15317,4019,15273,4429,15203,4732,15105,4911,14981,4932,14836,4818,14679,4621,14517,4386,14359,4156,14083,3795,13808,3437,15360,122,15360,137,15358,285,15355,636,15344,1274,15322,2177,15281,2765,15215,3223,15120,3451,14995,3569,14846,3567,14681,3466,14511,3305,14344,3121,14037,2800,13753,2467,15360,0,15360,1,15359,21,15355,89,15346,253,15325,479,15287,796,15225,1148,15133,1492,15008,1749,14856,1882,14685,1886,14506,1783,14324,1608,13996,1398,13702,1183]);function Bt(s){let t={},e={},n={};for(let i of Object.keys(s)){let[r,c,a,l,h,u,f]=s[i];t[i]=r,e[i]=[c,a,l,h,u],n[i]=f}return{controls:e,defaults:t,advice:n}}var xc=Bt({worksGate:[1.65,"Gate opening",0,2.2,.01,"m","Divider sends a proportional share to the falls across the whole stroke. In sluice mode, lifting past the free crest adds no flow. A spillway can supply either mode."],worksSpeed:[1.65,"Gate travel",.02,4,.01,"m/s","Limit how fast the gate can move. The orange mark is the requested opening. The solid blade follows it."],worksWidth:[6.2,"Clear width",.3,12,.05,"m","Total clear width of the opening across the intake. A broader gate passes more water at the same head."],worksCd:[.63,"Discharge coefficient",.35,.9,.01,"","Scale the flow through a submerged gate opening to account for contraction and entrance losses."],worksArea:[44,"Reservoir area",8,650,1,"m\xB2","Horizontal storage area above the intake sill. A larger area slows the rise. Changing area keeps volume, so depth changes."],worksCrest:[1.42,"Spill crest",.25,2.1,.01,"m","Level above the intake sill where the parallel spillway begins feeding the lip, even with the gate shut."],worksSpill:[0,"Spillway width",0,24,.1,"m","Open a parallel path that feeds the falls above the spill crest. At zero, closing the gate stops the falls. Excess above 2.20 m still leaves via the emergency bypass."],worksBasin:[82,"Basin area",12,950,1,"m\xB2","Effective storage area of the pool above its normal waterline. A larger area absorbs the same surge with less rise."],worksSill:[.08,"Outlet sill",0,1.3,.01,"m","Water retained above the normal pool when inflow stops. The lunar tide moves the visible datum independently."],worksOutlet:[15,"Outlet width",0,42,.1,"m","Width of the downstream weir. Close it to fill the pool. Excess above 1.40 m escapes over the banks."]}),Qp={...xc.defaults,worksEnabled:!1,worksDivider:!0},Nv=["worksEnabled","worksDivider",...Object.keys(xc.controls)],zo=2.2;var Vo=1.4,Hs=24;function Vs(s,t,e){return{name:s,description:t,patch:{...xc.defaults,worksEnabled:!0,worksDivider:!1,worksSpeed:.48,worksGate:.61,...e}}}var kv=[{name:"Rijn \xB7 flow divider",description:"Split the feed between the falls and a bypass. Half travel sends half of the metered flow over the lip.",patch:{...Qp,worksEnabled:!0}},Vs("Lek \xB7 level control","A balanced gate near the normal head at a supply of 10.5 m\xB3/s.",{}),Vs("Zeeland \xB7 storm barrier","Lower the barrier, store the inflow and let the spillway catch the rising water.",{worksGate:0,worksSpeed:.24,worksCrest:1.32,worksSpill:18,worksArea:62,worksBasin:130}),Vs("IJssel \xB7 flood release","Lift a broad gate quickly into a narrow outlet. Watch the wave arrive and the pool rise.",{worksGate:1.72,worksWidth:11,worksSpeed:2.8,worksArea:81,worksBasin:35,worksSill:.25,worksOutlet:6}),Vs("Maas \xB7 millrace","A narrow high-speed sluice and shallow receiving basin.",{worksGate:.39,worksSpeed:.65,worksWidth:3.7,worksCd:.69,worksCrest:1.15,worksSpill:11,worksArea:16,worksBasin:19,worksSill:.04,worksOutlet:31}),Vs("Markermeer \xB7 quiet storage","A broad upstream buffer and a long, slow tail after a gate movement.",{worksGate:.48,worksSpeed:.08,worksWidth:7.5,worksCrest:1.72,worksArea:255,worksBasin:440,worksSill:.14,worksOutlet:17}),Vs("Rotterdam \xB7 isolation","Close both inlet paths. Stored inflow leaves the upper reservoir at the bypass limit.",{worksGate:0,worksSpeed:2.6,worksSpill:0,worksCrest:2,worksArea:30,worksSill:0,worksOutlet:24})];var tm=.08,Uv=1+tm,Bv=1.5*Math.sqrt(3);var qv=Bt({syrupResistance:[1,"Syrup drag",0,3,.01,"\xD7","Slow a connected strand according to viscosity. Free droplets and rigid bodies retain their usual gravity."],syrupHeat:[1,"Thermal thinning",0,2,.01,"\xD7","Warm the bath to draw the strand faster. Viscosity sets the 20 \xB0C reference. Turn this down to ignore temperature."],syrupPull:[.86,"Thread contraction",0,1,.01,"","Pull a wide lip into narrower, rounded strands on the way down."],syrupWidth:[3.4,"Ropes across lip",1,12,.1,"","Set how many broad, glossy cords form across each opening."],syrupCreep:[.34,"Strand wander",0,1,.01,"","Move the syrup sideways in slow folds while keeping the top anchored."],syrupFold:[.67,"Landing folds",0,1.8,.01,"\xD7","Curl the ends of sticky strands where they meet the pool."],syrupCoils:[1.07,"Landing turns",.1,4,.01,"","Turns per trip from lip to pool. Warming the strand speeds up the turns. Reversing the fall unwinds them."],syrupRise:[.16,"Landing mound",0,.42,.005,"m","Lift the pool under the falling thread. Sticky pours build a higher mound and warm pours spread out."],syrupBead:[.74,"Neck beading",0,2,.01,"\xD7","Vary strand thickness along the flow. Long beads travel with the liquid."],syrupGloss:[.89,"Candy gloss",0,2,.01,"\xD7","Adjust the narrow specular strips reflected in syrup."],syrupLight:[.94,"Backlight",0,2,.01,"\xD7","Bring out light passing through the thinner edges of the stream and the shallow pool."],syrupTransmission:[61,"Maple transmission",1,99,.1,"%","Maple colour uses light transmitted through 10 mm at 560 nm. Golden starts at 75%, Amber at 50%, Dark at 25% and Very Dark falls below 25%."],syrupAir:[.19,"Trapped air",0,1,.01,"","Catch tiny bubbles in the falling strand and beneath the surface of the pool."],syrupBubble:[4.3,"Bubble radius",.3,18,.1,"mm","Set the largest trapped air pockets in a syrup strand. Smaller bubbles travel with the liquid between them."],syrupScatter:[1.4,"Bubble size bias",.1,5,.05,"","Favor small bubbles at higher values. A low bias makes a run of similarly sized beads."],syrupPearls:[.67,"Fine bubbles",0,2,.01,"\xD7","Add fine bubbles between larger lenses. At a distance their combined area scatters light through the syrup."],syrupLens:[.87,"Bubble reflections",0,3,.01,"\xD7","Brighten the small reflected world in each air pocket. The dark band at its edge follows the liquid\u2019s refractive index."],syrupSpray:[.025,"Sticky splash",0,1,.005,"","Set how much of the ordinary spray remains when a viscous strand touches down."]});var sm={time:1e9,gate:zo,head:zo,level:Vo,supply:Hs,sluice:Hs,spill:Hs,arrival:Hs,outlet:500,bypass:1e6,overflow:1e6,storage:zo*650,basin:Vo*950,initial:1e9,supplied:1e12,drained:1e12},aM=Object.keys(sm);var rm=Bt({floodBase:[.18,"Pool rise",0,1.4,.01,"m","Set the low waterline above the original pool. At 1.40 m the pool is full. The lunar tide adds to the whole cycle."],floodPulse:[38,"Flood pulse",0,100,1,"%","Fill this fraction of the space up to 1.40 m on each cycle. Set to zero for a steady pool or ride Pool rise by hand."],floodPeriod:[38,"Flood period",4,300,.1,"s","Length of the complete flood cycle in simulation seconds. The tide follows its own orbit."],floodHold:[18,"Crest hold",0,70,1,"%","Fraction of each cycle at high water. A longer hold lets the stone soak through."],floodSoak:[.62,"Soak time",.05,20,.01,"s","Time to fill half the remaining dry pores while the surface is under water."],floodDry:[11,"Drying time",.1,180,.1,"s","Time for exposed stone to lose half its moisture. Turn down to watch the high-water stain fade."],floodPocket:[62,"Pocket retention",0,100,1,"%","Keep glints on sheltered ledges after the water retreats. At maximum these pockets drain nine times more slowly."],floodStain:[84,"High-water stain",0,100,1,"%","Darken pores and bring up the wet sheen on recently submerged banks. Leave the flood height alone."],floodMoss:[53,"Wet moss",0,100,1,"%","Deepen the green on damp sheltered stone. The effect follows retained water and fades as the bank dries."]}),Gs={...rm.defaults,floodEnabled:!1},dM={"Still pool":Gs,"Spring thaw":{...Gs,floodEnabled:!0},"Flash flood":{...Gs,floodEnabled:!0,floodBase:0,floodPulse:93,floodPeriod:8,floodHold:4,floodSoak:.09,floodDry:2.3,floodStain:97,floodMoss:5},"Rain forest":{...Gs,floodEnabled:!0,floodBase:.26,floodPulse:51,floodPeriod:68,floodHold:34,floodSoak:1.7,floodDry:24,floodPocket:95,floodMoss:92},"High water":{...Gs,floodEnabled:!0,floodBase:.68,floodPulse:0,floodSoak:.13},Drawdown:{...Gs,floodEnabled:!0,floodBase:0,floodPulse:0,floodPocket:86,floodStain:100}};var om=36;var pM=2*om;function e0(s){let t=new Map,e=new Y;for(let{start:n,base:i,count:r}of s.meshes){let c=new ri;for(let a=i;a<i+r;a++)c.expandByPoint(e.fromArray(s.vertices,a*8));t.set(n,c)}return t}var MM=Bt({hallBays:[0,"Gallery bays",0,12,1,"","Build repeating rooms along the pool. Set zero to remove the building and its lights."],hallCut:[1,"Clear natural banks",0,1,1,"","Excavate the banks for a tiled interior. At zero the columns and walkways share the existing cliffs."],hallWidth:[4.32,"Pool half-width",2.3,12,.01,"m","Move the platforms and pillars away from the axis of the water."],hallLength:[4.5,"Bay length",2.25,8,.01,"m","Set the spacing of crossbeams, lights and side arches."],hallHeight:[7.55,"Gallery ceiling",6.6,15,.01,"m","Raise the fluorescent ceiling. Its opening stays aligned with the waterfall."],hallBeam:[.56,"Column thickness",.15,1.6,.01,"m","Widen the square tiled supports and their footings."],hallDeck:[.16,"Platform height",-.85,2.4,.01,"m","Lift the poolside decks or leave them below the waterline."],hallAisles:[1,"Side aisles",0,4,1,"","Repeat the colonnade into the wings to create a maze of parallel rooms."],hallArch:[.68,"Arch rise",0,1.5,.01,"\xD7","Curve the soffits between pillars. Zero gives a square passage."],hallCeiling:[1,"Roof coverage",0,1,.01,"","Cover the side aisles first, then close the central skylight."],hallSlats:[0,"Skylight divisions",0,8,1,"","Lower Roof coverage to open the skylight, then divide each bay into panes. Zero leaves an uninterrupted strip of sky."],hallBack:[1,"Spillway wall",0,1,1,"","Place a tiled wall and projecting steel weir beneath the lip. Switch off to see through the curtain."],hallPassages:[0,"Rear passage bays",0,6,1,"","Extend the side aisles behind the spillway. Bay length sets their depth and Arch rise shapes each opening."],hallStairs:[0,"Stair flights",0,7,1,"","Send stairs up the galleries. Flights alternate sides and end at pairs of dark doors."],hallStep:[2.83,"Flight height",.35,5,.01,"m","Set the rise from the deck to the landing at the end of each stair."],hallRails:[1,"Pool ladders",0,8,1,"","Repeat stainless grab rails and ladder rungs at the pool edge."],hallSigns:[1,"Exit signs",0,8,1,"","Hang illuminated exit arrows under alternate beams."],tileWidth:[.23,"Tile pitch",.08,1.25,.005,"m","Set the ceramic tile spacing on the floor, pillars and walls."],tileGrout:[.026,"Grout seam",.002,.13,.001,"","Fraction of a tile recessed between glazed edges. Distant seams are filtered as the pattern recedes."],tileHue:[182,"Ceramic hue",0,360,1,"\xB0","Color the ceramic glaze and the stripe above the water line."],tileTint:[.24,"Ceramic saturation",0,1,.01,"","Move from porcelain white to saturated glazed tiles."],tileWear:[.22,"Waterline stains",0,1,.01,"","Collect mineral stains in joints, particularly near standing water."],tileGlaze:[.71,"Glaze",0,1,.01,"","Control the broad, polished reflections on the ceramic faces."],tileStripe:[.64,"Lane stripe",0,1,.01,"","Draw a course of darker tiles around the pool at shoulder height."],tubeKelvin:[6500,"Gallery white",1700,12e3,10,"K","Set the white point of the gallery tubes. Low values look amber. Use Tube saturation to color this white."],tubeGreen:[0,"Phosphor bias",-1,1,.01,"EV","Shift the fluorescent white toward green or magenta, keeping its perceived brightness near constant."],tubeVariance:[370,"White variation",0,3800,10,"K","Scatter the color temperature between individual luminaires using the circuit seed."],tubeSides:[0,"Bank temperature split",-5e3,5e3,10,"K","Raise the white temperature on one side of the pool and lower it on the other."],tubeSeed:[7,"Circuit seed",1,997,1,"","Rewire which lamps fail, which start first and which run cool. Reusing the same seed restores the arrangement."],tubeWear:[.17,"Cathode wear",0,1,.01,"","Blacken the ends of each fluorescent tube and bring out their warm glow while a starter is struggling."],tubeMotion:[1,"Circuit motion",0,1,.01,"","Scale drift and intermittent starting for every connected source. Set zero for steady light. Your reduced motion setting always takes precedence."],tubeSync:[.12,"Shared phase",0,1,.01,"","At zero the ballasts drift independently. At one they follow a common clock. Row delay can still send a wave along the room."],tubeDelay:[.08,"Phase per bay",-1,1,.01,"turns","Shift each row relative to its neighbor. Negative values reverse the direction of the sweep."],tubeFailures:[0,"Failing starts",0,1,.01,"","Choose how many working fixtures struggle through a repeating outage and warm-up. Broken fixtures stay dark."],tubeFaultTime:[14,"Restart period",3,60,.1,"s","Set the length of one drop, pause, warm-up and steady interval. Phase stays continuous as the rate moves."],tubeOut:[.19,"Dark interval",.02,.62,.01,"","Spend this fraction of each restart cycle at the lowest level before the starter tries again."],tubeFade:[.72,"Recovery time",.14,6,.01,"s","Slow the recovery from dim filaments to a fully illuminated tube. Short cycles limit the available warm-up time."],tubeMinimum:[.035,"Standby glow",0,.9,.005,"","Keep a dim current through failing tubes during an outage. Fully broken fixtures ignore this floor."],tubeStrike:[.19,"Starter pulse",0,.85,.01,"","Add one soft pulse as the discharge catches. Increase Recovery time to spread the pulse over a longer interval."],tubeBounce:[1,"Tile bounce",0,3,.01,"\xD7","Scatter lamp light onto the underside of the arches and nearby wet tile. Emission at the tube stays unchanged."],tubeThrow:[1,"Fluorescent reach",.15,3,.01,"\xD7","Control the distance over which the fixtures illuminate water and tile. The falloff starts at the nearest part of each tube."],tubeSpec:[1,"Strip reflections",0,3,.01,"\xD7","Control the elongated highlights in glazed walls, wet skin and the surface of the pool."],tubeSoft:[.38,"Diffuser softness",0,1,.01,"","Widen tube reflections and the penumbra at the housing, as if a frosted cover were fitted."],tubeBridge:[.69,"Neighbor fill",0,1,.01,"","Let the next row of lights fill the darker gaps. At zero the nearest fluorescent pair provides all the spill."],tubePower:[1.35,"Tube brightness",0,8,.01,"\xD7","Light the tubes and cast a matching wash on the nearby surface."],tubeHue:[155,"Tube hue",0,360,1,"\xB0","Shift the color of the fluorescent lighting independently of the glaze."],tubeTint:[.21,"Tube saturation",0,1,.01,"","Move from neutral overhead lights to tinted fluorescent tubes."],tubeFault:[.07,"Broken fixtures",0,1,.01,"","Leave a repeatable fraction of the fluorescent fixtures dark."],tubeFlicker:[.04,"Ballast drift",0,.65,.01,"","Change the brightness of individual fixtures in a slow cycle. Set Circuit motion to zero to stop intermittent starts as well."],tubeRate:[.42,"Ballast frequency",.02,1.25,.01,"Hz","Set the pace of the gentle brightness changes."],hallMist:[.23,"Gallery haze",0,2,.01,"\xD7","Let distant rooms and their reflections fade into colored air."],exitGlow:[1.35,"Exit glow",0,8,.01,"\xD7","Light the directional signs separately from the ceiling tubes."]});function Ho(s){return!s.hallBypass&&s.hallBays>0&&s.hallCut>0}var TM=Bt({machineWidth:[4.35,"Bank spacing",2.6,8,.01,"m","Set the distance from the waterfall axis to each arch foot or hydraulic pedestal."],machineZ:[-1.5,"First footing Z",-3,7,.01,"m","Slide the first pair of feet along the pool. The lens and the weir stay at the waterfall."],machineCut:[0,"Replace natural banks",0,1,1,"","Clear the rocks for a built spillway while any machine is present. The upstream river keeps its own sill."],machineRibs:[0,"Rib vaults",0,6,1,"","Raise successive pairs of articulated arches along the pool. Zero removes the arches."],machineHeight:[7.65,"Vault height",4,14,.01,"m","Lift the central spine. The arches curve down to meet the pool at the same points."],machineJoints:[14,"Vertebrae per side",4,22,1,"","Divide each arch into fitted shells with separate knuckles and swept fins."],machineSweep:[.84,"Fin sweep",0,2,.01,"\xD7","Lengthen the curved spurs that grow from the joints. Zero leaves bare vertebrae."],machineRibStep:[2.58,"Arch spacing",1.6,4,.01,"m","Move successive rib vaults apart along the pool. The first pair stays at First footing Z."],machineNerves:[0,"Nerve strands",0,5,1,"","Thread luminous filaments through overlapping bone plates on the rib vaults. Inspection hue tints the strands."],machinePods:[0,"Organ pipes",0,6,1,"","Grow pairs of fluted resonators along the banks, each with its own feeding tubes."],machineScale:[1,"Resonator size",.45,1.8,.01,"\xD7","Enlarge the resonators, their mouths and the bundle of pipes at each base."],machineIris:[0,"Iris radius",0,5,.01,"m","Set a luminous iris in a spiral of curved vanes above the weir. Zero removes the entire assembly."],machineArmor:[0,"Iris armor",0,24,1,"","Fit overlapping shutter plates to the luminous iris. Zero exposes the tips of the vanes."],machinePylons:[0,"Pylon height",0,24,.1,"m","Raise two armored power towers with stepped buttresses and service decks beside the weir."],machineLab:[0,"Pump lab floors",0,3,1,"","Enclose the spillway in a disused pumping station with pipe headers, valve wheels and observation windows."],machineCables:[0,"Cable bundles",0,6,1,"","Suspend looms of insulated power cables between stanchions over the spillway."],machineArms:[0,"Hydraulic arms",0,2,1,"","Add a salvage arm on the left bank, then a second on the opposite bank."],machineReach:[.65,"Reach across pool",.1,1,.01,"","Extend the arms toward the channel. The elbows and rams follow the wrists."],machineLift:[3.62,"Wrist height",1.68,6.45,.01,"m","Position the grippers above the water. The two steel links keep their lengths as the elbows fold."],machineGrip:[.48,"Open jaws",0,1,.01,"","Open the articulated fingers around the inspection lamp."],machineBays:[0,"Workshop bays",0,4,1,"","Build a pump house with fan ducts and service decks along both sides of the pool."],machineHoist:[0,"Crane height",0,15,.05,"m","Raise an overhead crane and suspended block above the falls. Zero retracts the entire crane."],machineCrew:[0,"Repair stations",0,2,1,"","Place a suited technician at a control console on a small service platform. The second station faces the first across the pool."],machineRobot:[0,"Salvage robot",0,4.5,.05,"m","Set the height of a salvage robot on its own loading pier. Zero removes both the robot and pier."],machineRobotZ:[3.62,"Pier offset",-4,9,.01,"m","Slide the robot and its pier along the left bank relative to First footing Z."],machineWeld:[0,"Weld sparks",0,96,1,"","Set the number of sparks at each welding torch. A torch hangs under each gripper or stands alone on the left."],machineCycle:[.23,"Work cycle",0,1.5,.01,"Hz","Set the rate of the salvage robot\u2019s tool stroke and welding passes. Zero holds the machinery and sparks still."],machineHull:[0,"Hull freeboard",0,11,.05,"m","Raise a stranded ship on the right bank. This measures the exposed hull from water to deck."],machineBreach:[.53,"Hull damage",0,1,.01,"","Tear away hull plates to reveal the ship\u2019s frames and inner bulkhead."],machineCranes:[0,"Portal cranes",0,6,1,"","Place lattice cranes with counterweights and hanging hooks on the far quay."],machinePaintHue:[28,"Enamel hue",0,360,1,"\xB0","Repaint the salvaged ironwork and tint the highlights on the vertebrae."],machinePatina:[.51,"Corrosion",0,1,.01,"","Let corrosion spread from the seams into the paint and fleck the polished shells."],machineOil:[.82,"Oil film",0,1,.01,"","Wet the housings with oil and bring out iridescent grazing highlights."],machineFlutes:[.69,"Surface fluting",0,1,.01,"","Adjust the depth of fine parallel grooves in the shells and armour."],machineLightHue:[181,"Inspection hue",0,360,1,"\xB0","Tint the inspection lamps, the veins under each arch and the central iris."],machineGlow:[1.2,"Lamp brightness",0,6,.01,"\xD7","Light the inspection lamps and channels. Zero extinguishes their reflected light too."],machineSpill:[1,"Light on pool",0,4,.01,"\xD7","Change how strongly the brightest fixtures light surrounding metal, spray and water."],machinePulse:[.17,"Light cycle",0,1.5,.01,"Hz","Run a slow pulse through the inspection lights and their reflections. Zero holds them steady."]});function bc(s){return s.machineIris>0||s.machineHoist>0||s.machinePylons>0||s.machineRobot>0||s.machineHull>0||Math.max(s.machineRibs,s.machinePods,s.machineArms,s.machineBays,s.machineCrew,s.machineLab,s.machineCables,s.machineWeld,s.machineCranes)>=.5}function ki(s){return s.machineCut>0&&bc(s)}function Ir(s){let t=Math.min(5.35,s.machineWidth-1.1);return s.machineWidth-1.2-(t-1.2)*(s.machineReach-.1)/.9}function n0(s){let t=s.machineIris;return{y:6.5+.63*t,z:-3.4+.19*t}}function i0(s){let t=s.machineRobot/3.2,e=-.72-Math.max(.56*s.machineWidth,1.28*t+.6),n=s.machineZ+s.machineRobotZ;return{x:e,z:n,reach:t,elbow:[e+.69*t,.48+1.94*t,n+.26*t]}}function s0(s){return{y:Math.max(.34,s.machineLift-1.72),z:s.machineZ+.19}}var RM=Bt({museumRelief:[0,"Museum reliefs",0,100,1,"%","Bring out carvings from The Met on the Roof comb temple, Corbelled gateway, Ballcourt walls, Ancient ruins or Pyramids. Zero removes them."],museumPatina:[22,"Relief patina",0,100,1,"%","Weather the carved edges and darken hollows where water collects. Rain and spray bring out deeper greens."],museumRake:[28,"Raking light",0,100,1,"%","Skim a warm light across each museum relief. Look up under the temple lintel to see the surviving pigments. Zero leaves the scene lighting alone."]}),am={brow:["DP-20489-001.jpg","Maya \xB7 Uxmal fragment \xB7 77.8"],lintel:["DP104826.jpg","Chakalte\u2019 \xB7 Maya temple lintel \xB7 1979.206.1047"],column:["DP-22128-001.jpg","Maya \xB7 Carved column \xB7 1978.412.88"],ship:["DT256967.jpg","Egypt \xB7 Ship under sail \xB7 22.1.13"],cornice:["DP-14287-136.jpg","Rome \xB7 Marble cornice \xB7 06.970a"]},_c=Object.keys(am);function r0(s){return _c[s]==="cornice"?2:1}var Ws=6+2/256,Xs=6+3/256;function o0(s,t,e,n){let i=_c.indexOf(t),r=i<<21,c=r0(i);function a(h,u,f,o){let d=Math.round(1023*(.5+c*(u/e-.5))),p=Math.round(1023*(.5+c*(f/n-.5)));return[h,r|+o<<20|p<<10|d]}function l(h,u,f){let o=[h[1],u[1],f[1]];h[2]&&u[2]&&f[2]?s(h[0],u[0],f[0],Xs,o,h[2],u[2],f[2]):s(h[0],u[0],f[0],Xs,o)}return{draw:l,vertex:a}}var cm={brow:{image:[599,359],bounds:[72,65,526,289],size:[.3683,.1651,.105],outline:[[80,78],[98,70],[223,68],[342,65],[506,70],[517,73],[522,98],[520,131],[526,229],[524,278],[512,284],[423,289],[398,280],[351,284],[326,289],[253,289],[224,281],[121,284],[81,276],[75,242],[74,154],[77,130],[72,107]]},lintel:{image:[600,606],bounds:[12,10,590,592],size:[.876,.889,.07],outline:[[19,13],[194,12],[440,10],[584,12],[590,29],[588,190],[582,310],[579,406],[583,497],[580,586],[443,585],[249,592],[24,591],[17,579],[21,556],[12,511],[14,343],[19,190],[21,136]]},ship:{image:[600,480],bounds:[116,25,555,455],size:[.7,.8,.011],outline:[[116,43],[133,40],[190,48],[220,78],[274,56],[350,31],[385,25],[471,36],[524,37],[527,50],[555,130],[536,163],[506,191],[485,203],[462,246],[472,282],[462,304],[442,337],[406,372],[390,395],[363,432],[347,441],[312,449],[214,446],[188,455],[160,452],[128,385],[123,255],[120,233]]},cornice:{image:[600,330],bounds:[204,185,418,241],size:[1.14,.31,.088],outline:[[208,186],[284,186],[392,185],[417,186],[418,237],[411,241],[297,240],[217,241],[209,239],[207,228],[207,212],[204,200]]}};function qs(s,t,e){let{image:n,bounds:i,size:r,outline:c}=cm[t],{vertex:a,draw:l}=o0(s,t,...n),[h,u,f,o]=i,[d,p,m]=r,g=(h+f)/2,x=(u+o)/2,b=a(e(0,0,m),g,x,!0);if(t==="ship"){let y=c.map(([R,A],C)=>{let P=d*(R-g)/(f-h),I=p*(x-A)/(o-u),L=1/Math.max(Math.abs(P)/.74,Math.abs(I)/.56),F=Math.sin(4.78*C);return[e(P,I,.003),e(P*1.015,I*1.015,.004),e(P*1.027,I*1.027,.016+F*.002),e(P*1.043,I*1.043,.024),e(P*1.102,I*1.102,.021+F*.002),e(P*L*.9,I*L*.9,.003),e(P*L,I*L,-.003)]}),M=e(0,0,0)[2]-e(0,1,0)[2],T=1/Math.hypot(1,M),S=[0,M*T,T],w=[.39,.48,.81,.92,.94,.96,.96],E=y.at(-1);for(let R of y){for(let A=1;A<R.length;A++){let C=E?.[A-1],P=R[A-1],I=R[A],L=E?.[A],F=w[A-1],N=w[A];if(!C||!P||!I||!L||!F||!N)continue;let k=A>=4?S:void 0;s(C,P,I,Ws,[F,F,N],k),s(C,I,L,Ws,[F,N,N],k)}E=R}}let _=c.map(([y,M],T)=>{let S=d*(y-g)/(f-h),w=p*(x-M)/(o-u),E=Math.sin(7.51*T+.42),R=.971+.012*E;return[a(e(S*R,w*R,m),g+R*(y-g),x+R*(M-x),!0),a(e(S,w,m-Math.min(m*.63,.016-E*.006)),y,M,!1),a(e(1.013*S,1.013*w,-.007),y,M,!1)]}),v=_.at(-1);for(let y of _)v&&(l(b,y[0],v[0]),l(v[0],y[0],y[1]),l(v[0],y[1],v[1]),l(v[1],y[1],y[2]),l(v[1],y[2],v[2])),v=y}function a0(s,t,e){let{vertex:n,draw:i}=o0(s,"column",397,624),r=[[37,108,270,.291],[69,104,278,.32],[235,98,292,.357],[304,96,294,.369],[514,109,287,.334],[566,116,277,.316],[588,139,253,.283]],c=e?8:14,a=[];for(let[l,[h,u,f,o]]of r.entries()){let d=1.734*(.5-(h-37)/551),p=l===0||l===r.length-1,m=n(t(0,d,0),(u+f)/2,h,!1),g=[];for(let x=0;x<=c;x++){let b=(x/c-.5)*Math.PI,_=Math.sin(b),v=u+(f-u)*(_+1)*.5,y=t(o*_,d,o*Math.cos(b)),M=n(y,v,h,!p&&x>0&&x<c),T=y[0]-m[0][0],S=y[2]-m[0][2],w=1/Math.hypot(T,S);M[2]=[T*w,0,S*w];let E=g[x-1],R=a[x],A=a[x-1];E&&R&&A&&(i(A,E,M),i(A,M,R)),E&&p&&(l===0?i(m,[E[0],E[1]],[M[0],M[1]]):i(m,[M[0],M[1]],[E[0],E[1]])),g.push(M)}a=g}}var Un=s=>[50,`Macro ${s}`,0,100,.1,"%","Move several sliders together. Click Macros beside Tours or press K to see or edit the assignments."],lm=Bt({macro1:Un(1),macro2:Un(2),macro3:Un(3),macro4:Un(4),macro5:Un(5),macro6:Un(6),macro7:Un(7),macro8:Un(8),macro9:Un(9),macro10:Un(10),macro11:Un(11),macro12:Un(12)});var hm=Object.keys(lm.controls);function Go(s,t,e=31){return s.macroMap.some(({targets:n},i)=>{let r=s.routes[hm[i]];return r&&(r&e)!==0&&n.some(({key:c})=>t(c))})}function vc(s){return s.vineDensity>0||s.vineDrop>0||!!s.routes.vineDensity||!!s.routes.vineDrop||Go(s,t=>t==="vineDensity"||t==="vineDrop")}function Mc(s,t,e,n){let i=307+Math.round(t.terrainSeed)*1664525,r=()=>(i=Math.imul(i,1664525)+1013904223>>>0,i/4294967296),c=[],a=[],l=24,h=[e?90:340,e?128:435],u=[0,0],f=new Y,o=new Y,d=new Y,p=t.region==="Power station";for(let b=0;b<s.length;b+=l){let _=s[b+6];if(_!==0&&_!==4&&Math.floor(_)!==6)continue;let v=_!==0,y=s[b+7];if(y<0||_===6.4375||_===Xs||_===Ws||v&&p&&(Math.round(y)===4||Math.round(y)>=6)||s[b+5]<-.66||Math.abs(s[b+4])>.91||(f.fromArray(s,b),Math.abs(f.x)>18||f.z<-12||f.z>16||f.y>18))continue;o.fromArray(s,b+8),d.fromArray(s,b+16);let T=Math.min(f.y,o.y,d.y),S=Math.max(f.y,o.y,d.y);if(S<.47||S-T<.32)continue;let w=o.sub(f).cross(d.sub(f)).length()*.5;if(w<.036||w>130)continue;let E=Math.min(46,Math.floor(w*(v?2.1:.91)+r())),R=v?1:0,A=v?c:a,C=h[R];for(let P=0;P<E;P++){let I=u[R]+1;u[R]=I;let L=I<=C?I-1:Math.floor(I*r());L<C&&(A[L]=b)}}let m=b=>b.toArray(),g=new Y(0,1,0);for(let b of[c,a]){let _=b===c;for(let v of b){let $=function(st){let pt=I?R.clone().addScaledVector(g,-st*Math.min(L,R.y-.02)):R.clone().lerp(A,F+N*st);return I?pt.addScaledVector(T,.082*Math.sin(L*st*3.4+j)*st):pt.lerp(w,Math.min(.25,.13/Math.max(.2,L))*(.5+.48*Math.sin(j+L*st*5))),pt.addScaledVector(M,.021+.006*Math.cos(j+13*st)+(I?.14*st:0))};var x=$;let y=[0,8,16].map(st=>new Y().fromArray(s,v+st)).sort((st,pt)=>st.y-pt.y),M=new Y().fromArray(s,v+3).normalize(),T=M.clone().cross(g).normalize(),S=y[0],w=y[1],E=y[2];if(p&&_&&Math.max(...y.map(st=>Math.abs(st.x)))<2.6&&E.y<6.2)continue;let R=S.clone().lerp(w,r()*.52),A=E.clone().lerp(w,r()*.44),C=r(),P=.002+.996*r(),I=r()<.37;if(A.y<.32||A.y<=R.y+.13)continue;R.y<.02&&R.lerp(A,(.02-R.y)/(A.y-R.y));let L=Math.min(R.distanceTo(A),.66+3.56*r());if(L<.16)continue;I&&R.copy(A);let F=I?0:r()*(1-L/R.distanceTo(A)),N=L/Math.max(.051,R.distanceTo(A)),k=Math.min(23,Math.ceil(L*6)+1),X=.006+.012*r(),O=(.58+.82*r())*(_?1.04:1),j=6.28*r(),it=$(0);for(let st=1;st<=k;st++){let pt=st/k,Nt=$(pt);if(Nt.y<0||it.y<0)break;let Xt=(_?2:0)+(I?4:0)+pt*.949,pe=X*(1-.6*pt),ie=m(it.clone().addScaledVector(T,-pe)),ce=m(it.clone().addScaledVector(T,pe)),ni=m(Nt.clone().addScaledVector(T,pe)),ji=m(Nt.clone().addScaledVector(T,-pe)),ii=m(it);n(ie,ce,ni,13+P,Xt,ii),n(ie,ni,ji,13+P,Xt,ii);let $e=m(Nt);for(let Ln=0;Ln<(e?1:2);Ln++){let Dn=T.clone().multiplyScalar((st+Ln)%2===0?1:-1);Dn.addScaledVector(M,.22+r()*.76).addScaledVector(g,r()*1.32-.73).normalize();let Qe=O*(.096+.136*r())*(1-.39*pt),yn=Dn.clone().cross(M).normalize().multiplyScalar(Qe*(.29+.19*r())),bn=m(Nt.clone().addScaledVector(Dn,Qe).addScaledVector(g,-.09*Qe)),Yn=Nt.clone().addScaledVector(Dn,Qe*.41),hi=m(Yn.clone().sub(yn)),tn=m(Yn.clone().add(yn)),ui=m(Yn.clone().addScaledVector(M,Qe*.158));n($e,hi,ui,14+P,Xt,$e),n(ui,hi,bn,14+P,Xt,$e),n($e,ui,tn,14+P,Xt,$e),n(ui,bn,tn,14+P,Xt,$e)}if(!e&&st%3===1&&C<.8){let Ln=Nt.clone().addScaledVector(M,.092),Dn=m(Ln);for(let Qe=0;Qe<5;Qe++){let yn=Yn=>m(Ln.clone().addScaledVector(g,.042*Math.sin(Yn)).addScaledVector(T,.042*Math.cos(Yn)).addScaledVector(M,.025)),bn=Qe*Math.PI*.4;n(Dn,yn(bn-.49),yn(bn+.49),15+P,Xt,$e)}}it=Nt}}}}var c0=Bt({stormRise:[60,"Build",1,1800,1,"s","Simulation seconds from the first drops to full intensity. Wind and mist arrive ahead of the front."],stormHold:[120,"Peak",0,3600,1,"s","Stay at the intensity, crosswind and visibility set on this forecast before clearing."],stormClear:[90,"Clear",1,1800,1,"s","Ease precipitation down to zero over this many simulation seconds. Mist and wet ground linger."],stormBreak:[330,"Dry interval",0,7200,1,"s","Time between the end of one front and the start of the next. Zero joins the storms."],stormPhase:[6,"Cycle offset",0,100,.1,"%","Shift the entire forecast along scene time. Drag on the forecast to hear and see another point in the cycle."],snowCover:[55,"Settled snow",0,100,1,"%","Set how much snow can settle on exposed slopes and branches. Zero keeps the flakes in the air."]}),um=["stormRise","stormHold","stormClear","stormBreak","stormPhase"],YM=["weatherCycle",...um,"snowCover"],fm={weatherCycle:!1,...c0.defaults},ZM={...c0.advice,weatherCycle:"Repeat a storm on simulation time. The weather controls set its peak. Pause stops the clock. Switch off for steady weather."};function Ui(s,t,e,n,i,r,c,a,l,h,u,f={}){return{...fm,weatherCycle:!0,weather:s,rain:t,wind:e,slant:n,mist:i,haze:r,fallSpeed:1,gust:.75,gustPeriod:12,mistDrift:.9,flakes:1,fluff:60,lightning:0,wetness:95,stormRise:c,stormHold:a,stormClear:l,stormBreak:h,stormPhase:u,...f}}var jM={"Passing shower":Ui("Rain",68,1.2,1.8,82,1.2,7,9,10,19,9),"Lake effect":Ui("Snow",84,-.9,-.6,72,1.24,22,42,32,54,9,{flakes:1.35,fluff:84,snowCover:74,fallSpeed:.8}),"Gulf squall":Ui("Sideways rain",88,3.1,-1.4,116,1.42,17,22,57,144,4,{gust:1.2,gustPeriod:6,fallSpeed:1.25}),"Spring hail":Ui("Hail",48,1.8,2.5,67,1.3,9,14,17,80,4,{flakes:.85}),Whiteout:Ui("Blizzard",94,3.6,-1.2,120,1.7,48,90,62,160,8,{flakes:1.25,fluff:78,snowCover:96,gust:1.5}),"Coastal drizzle":Ui("Drizzle",88,-.7,-1.1,105,1.52,120,360,150,570,7,{flakes:.8,fallSpeed:.8}),"Rain at the pass":Ui("Rain",88,-2,-3.8,91,1.24,300,600,300,2400,5),"Overnight snow":Ui("Snow",73,.6,.3,80,1.36,1200,2400,900,2700,11,{flakes:1.15,fluff:90,snowCover:88,fallSpeed:.65})};var $M=Bt({plantAge:[100,"Growth progress",0,100,.1,"%","Scrub growth from bare roots to mature plants. Applies to the bank, ivy, moss, fungi and planted props."],growSeconds:[0,"Growth duration",0,180,.1,"s","Seconds from germination to maturity after restarting the scene. Zero uses the manual progress slider."],growStart:[0,"Growth head start",0,100,.1,"%","Begin this far through timed growth. At 50% the first frame shows the plants halfway through their first rise. Zero duration keeps manual progress."],growCycle:[0,"Regrowth loop",0,1,.01,"","Blend from a single growth cycle to a repeating rise and retreat."],growWave:[.24,"Germination scatter",0,.98,.01,"","Vary start times between individual clusters. At zero they all emerge together."],growFront:[0,"Growth wave",-1,1,.01,"","Send a wave of growth from the water toward the banks. Negative values grow toward the water."],mossCover:[1,"Moss carpet",0,2,.01,"\xD7","Scale the native basalt carpet and add tufts of velvet moss to damp stone. Zero removes the carpet."],mossScale:[1,"Moss patch size",.05,4,.01,"m","Group moss into small scattered spots or large connected islands."],mossHue:[90,"Moss hue",0,360,1,"\xB0","Change the moss from deep olive to a more exotic color."],mossPile:[.65,"Moss pile",0,2,.01,"\xD7","Build up the fine normal texture and rim light of the moss cushion."],lichen:[0,"Lichen colonies",0,1,.01,"","Grow tightly clustered crusts on bare faces, with a pale irregular rim."],lichenSize:[.27,"Lichen size",.03,1.8,.01,"m","Control the characteristic size of lichen colonies."],lichenHue:[39,"Lichen hue",0,360,1,"\xB0","Choose the color of lichen deposits."],mold:[0,"Mold spread",0,1,.01,"","Stain sheltered pockets with irregular clusters of dark mold."],moldHue:[163,"Mold hue",0,360,1,"\xB0","Tint dense spores where moisture accumulates."],moldFuzz:[.54,"Mold fuzz",0,2,.01,"\xD7","Raise the soft veil around damp clusters."],growthWet:[.52,"Dampness bias",0,1,.01,"","Favor shaded wet patches, including fresh splashes and rain."],fungus:[0,"Mycelium",0,1,.01,"","Spread fine branching fungal filaments across rock, concrete and wood."],fungusScale:[.53,"Mycelium scale",.08,3,.01,"m","Change the spacing between branching veins."],fungusGlow:[0,"Foxfire",0,6,.01,"\xD7","Add light to the growing tips and threads of mycelium."],fungusHue:[158,"Foxfire hue",0,360,1,"\xB0","Set the hue of luminous fungal filaments."],propGrowth:[0,"Overgrown structures",0,1,.01,"","Cover masonry, monuments, towers and concrete in moss, lichen and mycelium. Glass and lamps stay visible."],branchCover:[0,"Branching density",0,1,.01,"","Seed the cliff and wall with plants that fork toward moisture. Turn Vegetation on. Zero removes them."],branchRoots:[.32,"Root share",0,1,.01,"","Blend from climbing, leafy stems to thicker roots that split and follow the stone downhill."],branchForks:[.72,"Side shoots",0,1,.01,"","Open more forks on each plant. Zero keeps the main stem alone, even after a splash."],branchThirst:[.6,"Need for water",0,1,.01,"","Favor forks near the water and in the shade. Sun and dry air slow those on exposed stone."],branchPulse:[.55,"Rain & splash response",0,1,.01,"","Let rain and fresh pool wakes open extra forks. Try a splash or skip a stone close to the bank."],branchMemory:[6,"Splash soak time",.5,24,.1,"s","How long a pool wake feeds nearby branches. The eight most recent wakes can soak the bank."],vineDensity:[0,"Climbing vines",0,1,.01,"","Populate supported surfaces with rooted creepers. Turn Vegetation on to show the leaves."],vineDrop:[0,"Hanging vines",0,1,.01,"","Drape pendant leaves from ledges and cliff edges."],vineReach:[1,"Vine reach",0,1,.01,"","Stop vines partway up a wall or let them reach the top of each support."],vineSize:[1,"Ivy leaf size",.12,2.8,.01,"\xD7","Grow individual ivy blades from their joints along the stem."],vineWind:[.48,"Ivy flutter",0,3,.01,"\xD7","Let leaf tips sway in the wind while each root stays attached."],vineHue:[106,"Ivy hue",0,360,1,"\xB0","Set the dominant color of climbing leaves."],vineFruit:[.23,"Creeper flowers",0,1,.01,"","Open small groups of flowers as a shoot reaches maturity."],bloomHue:[328,"Creeper flower hue",0,360,1,"\xB0","Tint flowers on mature climbing shoots."],vineGlow:[0,"Flower glow",0,5,.01,"\xD7","Set the emission of luminous flowers growing along the vines."],vineWall:[.58,"Vine wall coverage",0,1,.01,"","Control the share of roots attached to man-made structures."],vineRock:[.76,"Vine cliff coverage",0,1,.01,"","Control the share of roots attached to natural stone."]});var Xo=128,Sc=48;function wc(s){return s.branchCover>0||!!s.routes.branchCover||Go(s,t=>t==="branchCover")}var Wo=s=>Math.max(0,Math.min(1,s));function qo(s,t,e){let n=Wo(1-t/3.1)*Wo(1.8-Math.abs(s)/7.5),i=Wo(1-((s+.72)**2+(e+2.64)**2)/61)*Wo((8-t)/2);return Math.max(n,i)}var Be=new Y(-2.52,.68,4.32);var pS=Bt({cityTowers:[0,"City towers",0,72,1,"","Add layers of buildings beyond the falls, starting with the nearest row. Zero clears the skyline."],cityHeight:[1,"Tower height",.3,2.5,.01,"\xD7","Stretch the individual towers while keeping their feet on the same level."],cityLift:[0,"Floating foundations",0,32,.1,"m","Raise the towers on suspended platforms above the cloud deck. Zero grounds them on the far bank."],citySeed:[24,"District seed",0,999,1,"","Rebuild the skyline with a different mix of heights, rooftops and illuminated facades."],citySpread:[1,"Tower spacing",.6,2,.01,"\xD7","Space out the buildings to reveal the sky or close up the streets between them."],cityWorks:[0,"Industrial quays",0,1.5,.01,"\xD7","Raise the service galleries and retaining walls around the water. Add a gatehouse with Sluice clearance."],citySluice:[0,"Sluice clearance",0,3,.05,"m","Raise a steel gate above the crest and cut a flood channel through the rock. Zero restores the original banks. A suspended basin takes priority."],cityExhaust:[0,"Stack vapor",0,600,1,"","Release drifting steam from the two stacks beside the sluice. Raise Sluice clearance to install the gatehouse."],cityChannel:[4.8,"Quay setback",3.3,8,.05,"m","Move the quay walls away from the center of the spillway. Attached drains and pipe racks move with the walls."],cityPipes:[0,"Pipe racks",0,4,1,"","Install up to four rows of large conduits on the spillway with couplings and cross braces."],citySigns:[0,"Neon signs",0,8,1,"","Hang animated panels from masts on the two quays. The color and speed controls also affect their moving graphics."],citySetback:[0,"Skyline setback",0,30,.1,"m","Move the district farther behind the falls while keeping the near banks fixed."],neonHue:[187,"Neon hue",0,360,1,"\xB0","Choose the main color of the light strips, direction panels and reflected light."],neonAccent:[325,"Neon accent",0,360,1,"\xB0","Choose the contrasting color on the other bank, in the windows and on smaller signs."],neonPower:[1.8,"Neon radiance",0,8,.01,"\xD7","Light the signs, glass tubes, marker lights and underside of the hovering platforms."],neonDrift:[.61,"Sign animation",-3,3,.01,"\xD7","Set the direction and speed of the moving light strips and graphics. Zero freezes them."],cityWindows:[.58,"Occupied rooms",0,1,.01,"","Light a fraction of the rooms on each floor. At zero the windows reflect only the surrounding light."],cityWindowPower:[1,"Window light",0,6,.01,"\xD7","Brighten the occupied rooms without changing the neon signs."],citySpill:[1,"Neon spill",0,4,.01,"\xD7","Reflect colored light from the installations on the water and wet surfaces."],cityBeacon:[1,"Tower beacons",0,5,.01,"\xD7","Set the brightness of the blinking navigation lights on tall roofs."],cityFog:[.45,"District haze",0,2,.01,"\xD7","Soften distant towers and catch their lights in the damp air above the valley."],cityFogHue:[225,"District haze hue",0,360,1,"\xB0","Tint the air between the buildings and the far cloud banks."],cityMotion:[.71,"Freight lift speed",-3,3,.01,"\xD7","Move the freight cage in the suspended basin. Zero holds it at the lower landing."],cityClouds:[0,"Cloud sea",0,2,.01,"\xD7","Fill the distant sky with billowing low clouds. Pair this with Floating foundations to lift the city above the clouds."],cityCloudHeight:[16,"Cloud deck altitude",-15,65,.1,"\xB0","Raise the cloud tops in the sky until they envelop the lower floors."],cityCloudSpeed:[.64,"Cloud movement",-3,3,.01,"\xD7","Send the upper cloud layer sideways over a slower lower layer. Zero stops both."],cityCloudSize:[1,"Cloud bank size",.2,4,.01,"\xD7","Gather the cloud sea into larger towers of vapor."],outfallCount:[0,"Drain outlets",0,8,1,"","Open pairs of outlets along the banks. Each pipe discharges the scene liquid into the pool."],outfallWidth:[.57,"Outlet diameter",.15,1.4,.01,"m","Set the bore of the pipes and the width of each descending stream."],outfallHeight:[2.1,"Outlet height",.65,14,.05,"m","Raise the pipes from street drains to suspended spillways. At a sluice the high outlets connect to elevated tanks."],outfallFlow:[1,"Drain flow",0,2.5,.01,"\xD7","Adjust the exit speed and thickness of the streams. Zero leaves dry pipes."],barrelCount:[0,"Oil drums",0,6,1,"","Place open steel drums on solid landing stages. Each additional drum alternates between the two banks."],barrelScale:[1,"Drum scale",.4,2,.01,"\xD7","Resize the drums, their steel hoops and their landing stages together."],barrelX:[-.72,"Drum center X",-6,6,.01,"m","Slide both rows along the width of the channel."],barrelSpread:[3.56,"Drum separation",.7,8,.01,"m","Move both rows away from the center line or bring them closer to reach with a splash."],barrelZ:[2.35,"First drum Z",-1.5,8,.01,"m","Move the first pair of drums downstream. The other stages follow."],barrelSpacing:[1.86,"Drum spacing",1,4,.01,"m","Change the separation between landing stages along each bank."],barrelDeck:[.54,"Drum platform height",.16,4,.01,"m","Raise the landing stages and the drums above the pool."],barrelFlame:[1.12,"Drum flame height",0,3,.01,"m","Raise the visible flames above each open barrel. Zero leaves unlit drums."],barrelPower:[1,"Drum firelight",0,5,.01,"\xD7","Set the radiance of the flames and the firelight reflected in the pool."],barrelHeat:[1880,"Drum temperature",1e3,3300,10,"K","Heat the flame core from dark orange through pale yellow to white."],barrelSmoke:[.53,"Drum smoke",0,2,.01,"\xD7","Thicken the plume of soot carried upward by each flame."],barrelSway:[.76,"Drum fire turbulence",0,2,.01,"\xD7","Break up the rising flame into twisting tongues and windblown wisps."],barrelSparks:[.64,"Drum embers",0,2,.01,"\xD7","Lift sparks above the rim and let them cool in the smoke."],cityRust:[.52,"Steel corrosion",0,1,.01,"","Expose orange rust through the paint of each drum, railing and service pipe."],cityWeathering:[.67,"Concrete wear",0,1,.01,"","Weather the casting seams, aggregate and water stains in the exposed quay walls."],cityGrime:[.6,"Street grime",0,1,.01,"","Stain the painted metal and collect dirt under the platform lips."],cityPuddles:[.73,"Rain polish",0,1,.01,"","Glaze the decks, signs and metalwork where rain or splashing water reaches them."],cityBasin:[0,"Suspended basin",0,8,.1,"m","Extend a floating pool downstream of the falls. Zero restores natural banks. Add a river for a freight canal or open the first two drains as broad spillways."],cityOpenSpan:[9,"Open span",4,19,.1,"m","Leave this much space between the piers of a suspended basin. The loading house and first row of towers move with the piers."],cityStop:[3,"Freight lift dwell",0,15,.1,"s","Hold the freight lift at the upper landing for this many seconds before it descends."]});function l0(s){return Array.from({length:Math.round(s.barrelCount)},(t,e)=>({x:s.barrelX+(e%2?1:-1)*s.barrelSpread,y:s.barrelDeck,z:s.barrelZ+Math.floor(e/2)*Math.max(s.barrelSpacing,1.06*s.barrelScale)}))}function Yo(s){return!s.cityBasin&&s.citySluice>0}var pm=[0,0,0,0];function Zo(s,t){if(!s.cityBasin)return pm;let e=Math.abs(s.cityMotion),n=6,i=n*2+e*s.cityStop,c=(t*s.cityMotion%i+i)%i,a=Math.min(1,c/n),l=Math.max(0,(c-n-e*s.cityStop)/n),h=a-l,u=h*h*(3-2*h);return[Math.max(2.4+s.cityBasin,Math.floor((s.outfallCount-1)/2)*2.18+1.15),u,0,0]}var rt=-.72,xt=-3.26,mm=Bt({resortWidth:[9.2,"Swim width",3,20,.1,"m","Set the clear width between the pool walls. An existing gallery or industrial channel limits the width."],resortLength:[18,"Swim length",5,51,.1,"m","Move the shallow end away from the fall. Pool span and the last gallery bay limit its reach."],resortRise:[62,"Floor rise",0,85,1,"%","Raise the shallow end by this share of Basin depth. The sloping bed also catches thrown objects."],resortEdge:[.19,"Coping height",.06,1.2,.01,"m","Raise the lip and its deck above still water. A higher gallery platform sets the minimum."],resortDeck:[4.2,"Deck width",1,8,.1,"m","Extend the terrace beyond the coping. In a gallery the terrace stops at the side aisle."],resortCoping:[.42,"Coping width",.15,.85,.01,"m","Set the width of the bullnose stones and depth plates along the water."],resortWeir:[6.35,"Feed wall",0,6.35,.01,"m","Raise a stepped wall beneath the waterfall. Galleries, power stations, channels and rivers keep their existing intake."],resortRadius:[0,"Corner radius",0,4,.05,"m","Round the four inside corners with curved tiled returns. Short pools and the feed opening limit the radius."],resortSteps:[6,"Entry steps",0,10,1,"","Build a stair with a grab rail at the shallow end. The water flows over the submerged steps."],resortLadders:[3,"Swim ladders",0,8,1,"","Add curved handrails and submerged treads toward the shallow end. Liminal Spaces keeps its own ladders near the fall."],resortShades:[5,"Parasols",0,10,1,"","Set out striped shades and reclining chairs on the open terrace. Gallery aisles, narrow decks and railings limit seating."],resortGrate:[.16,"Drain grille",0,1.2,.01,"m","Widen the recessed steel drain beyond the coping. Set zero for a continuous tiled terrace."],resortRail:[0,"Guard height",0,1.6,.01,"m","Fit safety rails with posts and a lower kick rail along the side decks. Zero clears the railing."],resortPitch:[.14,"Mosaic size",.045,1.2,.005,"m","Set the size of each pool tile or concrete panel. The deck uses larger slabs."],resortGrout:[.034,"Joint width",.003,.15,.001,"","Change the fraction of each tile occupied by the recessed joint. Distant joints soften with distance."],resortHue:[181,"Lining hue",0,360,1,"\xB0","Choose the glaze color inside the pool. Raise Lining tint for a stronger color."],resortTint:[46,"Lining tint",0,100,1,"%","Blend the lining from white ceramic to the chosen glaze color. Cast concrete mutes the glaze."],resortGloss:[79,"Wet polish",0,100,1,"%","Polish the wet tiles, bullnose and decking. A higher polish narrows the highlights."],resortConcrete:[0,"Cast concrete",0,100,1,"%","Replace the ceramic finish with mottled cement, formwork joints and a rougher surface."],resortRust:[3,"Iron stains",0,100,1,"%","Oxidize metal and add rusty runoff along the waterline, rail bases and panel joints."],resortBand:[.24,"Waterline band",0,1.2,.01,"m","Set the height of the contrasting tile course across the waterline and step edges."],resortAccent:[9,"Accent hue",0,360,1,"\xB0","Color the waterline course, lane targets, safety rails and striped fabric together."],resortMarks:[89,"Depth plates",0,100,1,"%","Fade in depth figures along the coping. Each plate reads the sloping bed below still water in metres."],resortLanes:[0,"Lap lanes",0,8,1,"","Paint centerlines and turning targets on the bed. Zero clears the lanes."],resortLamps:[6,"Lamp pairs",0,18,1,"","Space pairs of recessed lights along the pool walls. Set zero to remove the fittings and their spill."],resortLampHue:[182,"Lamp hue",0,360,1,"\xB0","Choose the color of the underwater lamps and their reflections on the ripples."],resortPower:[1.75,"Lamp output",0,8,.01,"\xD7","Light the recessed lenses, wet wall and nearby water. Zero leaves the fittings dark."],resortWaterHue:[179,"Pool hue",0,360,1,"\xB0","Choose the color absorbed and scattered in the swimming pool. Pool tint sets its strength."],resortWaterTint:[64,"Pool tint",0,100,1,"%","Filter the existing water only inside the pool. Clarity, refraction and ripples still follow the scene."]}),gm={resortEnabled:!1,...mm.defaults},yS=Object.keys(gm);function jo(s){let t=!s.hallBypass&&s.hallBays>0,e=s.citySluice>0||s.cityBasin>0,n=s.cityBasin?Zo(s,0)[0]:1/0,i=!t&&!e&&s.region==="Power station",r=Math.min(s.resortWidth/2,t?s.hallWidth-Math.max(0,s.hallBeam*.5-.28):1/0,e?s.cityChannel-1.05:1/0,s.cityBasin?s.cityOpenSpan*.5-.39:1/0,i?3.56:1/0,s.stoneGateway?Math.max(1.5,s.stoneGateway*2.82):1/0),c=Math.max(i?1.68:0,s.cityBasin?2.84:0,s.stoneGateway?1.87+s.stoneGateway*1.57:0),a=Math.min(s.resortLength,s.basin-9.3,n-1.35-xt,t?s.hallBays*s.hallLength:1/0),l=xt+a,h=t?Math.max(s.hallDeck+.085,s.resortEdge):s.resortEdge,u=Math.min(s.resortDeck,t?s.hallWidth-r+.85:1/0,e?s.cityChannel-r-.2:1/0),f=Math.min(u,n-.7-l,t?s.hallBays*s.hallLength+.64-a:1/0),o=Math.min(s.resortRadius,a*.17,r*.57),d=Math.min(s.resortCoping,u-.04),p=Math.min(s.resortGrate,Math.max(0,u-d-.08)),m=t||u<2.8||s.resortRail>0?0:Math.min(Math.round(s.resortShades),Math.max(0,2*Math.floor((a-c)/3.55))),g=Math.min(s.depth-.35,s.depth*s.resortRise/100),x=Math.min(.355*s.resortSteps,a*.39);return{half:r,length:a,end:l,edge:h,deck:u,apron:f,radius:o,coping:d,grate:p,seats:m,rise:g,indoor:t,channel:e,service:c,stepRun:x}}function h0(s,t,e){let n=Math.max(t.radius,t.service)+.46,i=t.length-Math.max(t.radius,e>0?t.stepRun:0)-.46,r=[],c=s.hallBeam*.5+.5,a=t.indoor&&t.half+.45>s.hallWidth+.18-s.hallBeam*.5;function l(o){return o<n||o>i||a&&Math.abs(o-Math.round(o/s.hallLength)*s.hallLength)<c-1e-6?!1:r.every(d=>Math.abs(o-d)>=1.04-1e-6)}if(t.indoor)for(let o=e>0?1:0;o<s.hallRails;o+=2){let d=(Math.floor(o/2)+.5)*s.hallLength;l(d)&&r.push(d)}let h=r.length,u=h?r[h-1]+.52:n-.46,f=Math.min(e<0?Math.ceil(s.resortLadders/2):Math.floor(s.resortLadders/2),Math.max(0,Math.floor((i+.46-u)/1.04)));for(let o=0;o<f;o++){let d=u+(i+.46-u)*(o+.5)/f,p=a?Math.round(d/s.hallLength)*s.hallLength:d,m=Math.sign(d-p)||1,g=[d,p+m*c,p-m*c].find(l);g!==void 0&&r.push(g)}return{places:r,count:r.length-h}}var bS=new Array(32).fill(0);function os(s){let t=s.resortEnabled?jo(s):void 0;if(Ho(s)){let n=s.hallWidth+2.5+s.hallLength*s.hallAisles+.14,i=xt-Math.max(3.2,s.hallPassages*s.hallLength+.14),r=xt+s.hallLength*s.hallBays+.85;return{pool:t,width:n,start:i,end:r}}if(!t)return null;let e=s.riverEnabled||s.region==="Power station"||t.channel?.05:t.indoor||s.resortWeir<=t.edge?1.16:2.49;return{pool:t,width:t.half+t.deck,start:xt-e,end:t.end+t.apron}}function u0(s,t,e,n,i,r,c,a){let l=1.24*(r+n*.09);if(e-l<s.start||e+l>s.end)return!1;let h=1.12*(n+Math.abs(c)*i),u=Math.max(a(e-l),a(e+l));return(t-h)*u>rt-s.width&&(t+h)*u<rt+s.width}function f0(s,t,e,n){let i=1/0,r=-1/0,c=1/0,a=-1/0;for(let b=0;b<e;b++){let _=t[b];if(!_)return!1;let v=_[0]*n(_[2])-rt;i=Math.min(i,v),r=Math.max(r,v),c=Math.min(c,_[2]),a=Math.max(a,_[2])}if(i>=s.width||r<=-s.width||c>=s.end||a<=s.start)return!0;let l=Math.max(r,-i)-s.width,h=s.start-c,u=a-s.end,f=Math.max(l,h,u),o=f===l,d=o?r-i:a-c;if(f<Math.min(1.65,Math.max(.18,d*.44)))return!1;let p=o?r>-i?1:-1:f===h?-1:1,m=o?rt+p*s.width:p<0?s.start:s.end,g=Math.min(f,2),x=g/(g+d-f);for(let b=0;b<e;b++){let _=t[b];if(!_)return!1;let v=o?n(_[2]):1,y=o?0:2,M=(_[y]*v-m)*p;M>=g||(_[y]=(m+p*(g+(M-g)*x))/v)}return!0}var xm={grass:.08,hemp:.146,fern:.136,shrub:.24,palm:.33,fungus:.11,bamboo:.18},ym={grass:3.1,hemp:2.1,fern:6.48,shrub:4.6,palm:2.8,fungus:2.7,bamboo:3.3},d0={grass:1.36,hemp:.88,fern:1.62,shrub:1.22,palm:.78,fungus:1.4,bamboo:.93},p0=[0,1,2,3,4,5,6,7].map(s=>[Math.cos(s*.25*Math.PI),Math.sin(s*.25*Math.PI)]);function Lr(s,t,e){return 1+(s-1)*Math.min(1,Math.max(0,(e-t)/6))}function Ys(s,t,e){return t*Lr(s.opening,s.bankStart,e)}function as(s,t,e,n,i,r=1,c,a=i&&os(i)){let l=Math.max(s.spacing,xm[n]),h=n==="fern"||n==="fungus"||n==="grass",u=ym[n],f=n==="palm"?.73:n==="bamboo"?.16:n==="hemp"?.08:.31,o,d=-1/0;for(let p=0;p<r;p++){let m=p0[p*3%8],g=p===0?0:Math.max(.16,l)*(.84+Math.floor((p-1)/8)*1.69),x=t+m[0]*g,b=e+m[1]*g,_=s.at(x,b);if(_<.054||_>u)continue;let v=s.samplePosition(x,b);if(a&&v.z>a.start-l&&v.z<a.end+l&&Math.abs(v.x-rt)<a.width+l){let C=a.pool;if(n!=="palm"||!C||C.indoor||C.deck<2.8||i?.resortRail||v.z<xt+C.service+.5||v.z>C.end-.5||Math.abs(v.x-rt)<C.half+C.deck*.7)continue;let P=v.x>rt?Math.floor(C.seats/2):Math.ceil(C.seats/2);if(P){let I=(C.length-C.service)/P;if(Math.abs((v.z-xt-C.service)/I%1-.5)*I<1.56)continue}}if(i?.fire&&Math.hypot(v.x-Be.x,v.z-Be.z)<(n==="palm"?2.9:1.84)||i?.altar&&Math.abs(v.x+.52)<2.19&&Math.abs(v.z-3.14)<1.66||c?.some(C=>(C.x-v.x)**2+(C.z-v.z)**2<f**2))continue;let y=0,M=0,T=0,S=0;for(let[C,P]of p0){let I=s.at(x+C*l,b+P*l),L=(I-_)/l;I<-.05||Math.abs(L)>d0[n]+.51||(y++,T+=L*C,S+=L*P,M+=Math.abs(L))}if(y<(h?5:6))continue;T*=2/y,S*=2/y;let w=Math.hypot(T,S);if(w>d0[n])continue;let E=Math.exp(-_*(i?.plantLayout==="Waterside"?2.3:1.23)),R=h||i?.plantLayout==="Waterside"?E:.68-.74*Math.abs(.4-E),A=.22*y+.48*R-.4*w-.073*M-.86*g;if(A>d&&(d=A,o={x:v.x,y:_,z:v.z,dx:T,dz:S},p===0&&y===8&&w<.43))break}return o}function Dr(s,t,e,n){if(n==="Cultivated")return s*.9;let i=.57*Math.sin(t*1.21+e*.83)+.28*Math.cos(e*2.3-t*.51)+.15*Math.sin(e*4.41+t*3.8);return Math.max(.003,Math.min(.992,s+(n==="Grove"?.74:.35)*i*(1-Math.abs(2*s-1))))}function Tc(s,t){let e=-3.26-t,n=Math.abs(s+.72),i=Math.min(1,Math.max(0,(n-2.7)/2.2)+Math.max(0,(e-20)/3)),r=.64*Math.sin(s*.8+t*.74)+.52*Math.cos(t*.64-s*.23),c=Math.sin(s*4.35+t*2.17)*Math.cos(t*3.71-s)*.24;return 6.48+i*(.55+r+c)-Math.max(0,n-10,1.7*(e-22))**1.45}function m0(s){if(!Math.round(s.terrainSeed))return"";if(s.region==="Open highlands"){if(s.bed==="Slate"&&s.riverEnabled&&s.waterfallShape==="Split fan")return"stack";if(s.bed==="Marble")return"granite";if(s.bed==="Copper"||s.bed==="Jade")return"terraces";if(s.bed==="Sandstone"||s.bed==="Clay")return"mesa"}if(s.region==="Redwall canyon"){if(s.bed==="Marble")return"salt";if(s.bed==="Sandstone"||s.bed==="Clay")return"mesa"}return s.bed==="Glacial ice"&&(s.region==="Open highlands"||s.region==="Frozen moon")?"ice":""}function g0(s,t,e){let n=m0(s);if(!n)return;let{sin:i,cos:r,PI:c}=Math,a=-.72,l=Math.round(s.terrainSeed)*c*(3-Math.sqrt(5)),h=e?16:40;function u(f,o,d,p,m,g=0){let x=l+3.7*f+1.9*o,b=m.at(-1)?.[0];if(!b)return;let _=Math.min(n==="mesa"?.21:.084,b*.13),v=[[-s.depth-.2,1],...m],y=[];for(let[M,T]of v){let S=g*Math.max(0,M)/b,w=[];for(let R=0;R<h;R++){let A=2*c*R/h,C=i(3*A+x+.17*M)+.67*r(7*A-x),P=.086*C+.029*r(13*A+M*3.4),I=n==="mesa"?.071*i(4*A+2.2*M+x):0,L=T*(1+P+I);w.push([f+S+d*L*r(A),M+_*(i(A+x)+.28*C+.6*r(2*A+.47*M)),o+p*L*i(A)])}let E=.86+.11*r(M*2.1+x);for(let[R,A]of w.entries()){let C=(R+1)%h,P=w[C],I=y[R],L=y[C];P&&(I&&L&&(t(I,A,P,0,E),t(I,P,L,0,E)),M===b&&t([f+S,b,o],P,A,0,1.09))}y=w}}if(n==="stack"){u(a+.21,-1.32,1.15,1.2,[[.21,1.16],[.64,1],[.69,.75],[1.53,.61],[1.61,.51],[2.84,.49],[3.31,.34],[3.53,.21]],-.17);return}for(let f of[-1,1]){if(n==="ice"||n==="salt"||n==="terraces"){for(let o=0;o<6;o++){let d=l+2.36*o+f,p=.25+o*1.29+.36*r(d),m=a+f*(3.94+.53*i(d)),g=1.99+.29*r(d),x=(n==="ice"?.47:n==="salt"?.12:.27)*(1+.46*i(d));u(m,p,g,g*.69,[[-.15,.84],[x*.57,1.05],[x,1],[x+.24,.69],[x+.28,.54]])}if(n!=="ice")continue}for(let o=0;o<5;o++){let d=l+o*2.31+f,p=a+f*(5.37+o*1.83+.43*i(d)),m=-5.18+1.34*r(d),g=(6.92+1.76*i(d)+.89*r(2*d))*s.rockHeight,x=(2.73+.31*r(d))*s.rockWidth;if(n==="granite")u(p,m,x,x*1.08,[[.1,1.12],[g*.35,1.03],[g*.65,.92],[g*.81,.87],[g*.94,.62],[g,.27]],f*(.36+s.rockTilt));else if(n==="ice")u(p,m,x*.86,x,[[.8,1.15],[g*.67,1],[g*.91,.86],[g,.53]],.79*i(d));else{let b=[[.06,1.11]],_=5+Math.round(1.4*i(d));for(let v=1;v<=_;v++){let y=v===_?1:(v+.21*i(3.83*v+d))/_,M=1.1-y*.31+.067*i(2.9*v+d),T=.051+.027*i(d*2.4+v);b.push([g*(y-.2/_),M-T],[g*y,M])}u(p,m,x,x,b,f*(.5+s.rockTilt))}}}}var Ec=zu(x0(),1);var LS=Bt({maskScale:[0,"Spillway mask",0,2,.01,"\xD7","Raise an original carved face around the outlet. Zero removes its geometry."],maskX:[-.72,"Mask X",-8,8,.01,"m","Slide the center of the mouth along the lip."],maskY:[6.37,"Mouth height",.2,14,.01,"m","Match the upper teeth to the lip or sink the entire face into the pool."],maskZ:[-3.26,"Mask Z",-6,9,.01,"m","Set the distance from the brink. The front teeth extend toward the camera."],maskWidth:[1,"Jaw width",.44,1.85,.01,"\xD7","Widen the opening and the cheekbones around it."],maskRegalia:[0,"Bronze headdress",0,1,.01,"\xD7","Set the height of a fluted crown. Iris pigment colors the inlays. Zero removes the crown and cheek guards."],maskCrane:[.92,"Brow height",.52,1.77,.01,"\xD7","Stretch the cranium above the eyes."],maskJaw:[.72,"Jaw length",0,1.5,.01,"\xD7","Extend the two carved jawbones down the rock face."],maskCheeks:[.66,"Cheek volume",.1,1.65,.01,"\xD7","Inflate or hollow the sides of the face."],maskFangs:[9,"Teeth",0,19,1,"","Carve a row of upper teeth around the outlet. Zero leaves a smooth upper edge."],maskBite:[.66,"Overbite",.1,1.6,.01,"\xD7","Lengthen each tapering tooth where it meets the water."],maskOdd:[.31,"Asymmetry",0,1.5,.01,"\xD7","Unevenly tilt the eyes, stretch the teeth and shift the sockets."],maskTusks:[0,"Lower fangs",0,1.5,.01,"\xD7","Grow a hooked canine and two smaller teeth from each side. Set Jaw length above zero to expose the lower jaw."],maskDrips:[0,"Fang drips",0,2.5,.01,"\xD7","Water collects on upper teeth within reach of the falls. Wetness and Drop size also affect the beads."],maskRibs:[0,"Rib pairs",0,5,1,"","Grow curved pairs of fossil ribs from the bank around the falling water."],maskRibSpan:[1,"Rib span",.4,2,.01,"\xD7","Swing the rib cage out from the jaw to meet the sides of a wider gorge."],maskEyes:[1,"Eye size",.16,1.64,.01,"\xD7","Set the diameter of the dark sockets and the eyeballs inside them."],maskPop:[.79,"Stare",0,1.4,.01,"\xD7","Push the eyes forward. At zero the sockets are empty."],maskLook:[.14,"Divergence",-1,1,.01,"","Turn both pupils inward or outward."],maskWrinkle:[.55,"Etched wrinkles",0,1.5,.01,"\xD7","Cut curved lines around the brow and cheekbones and darken pits in the surface."],maskSutures:[.46,"Bone seams",0,1.5,.01,"\xD7","Deepen the jagged seam across the crown and the smaller cracks beneath each eye."],maskPhosphor:[0,"Luminous seams",0,5,.01,"\xD7","Trace the seams and rib channels with light. Iris pigment sets the color."],maskHue:[39,"Face hue",0,360,1,"\xB0","Tint the carved stone and its weathered details."],maskTint:[.29,"Face saturation",0,1,.01,"","Choose between pale bone and painted sculpture."],maskIris:[181,"Iris pigment",0,360,1,"\xB0","Color the irises, socket rims, luminous seams and headdress inlays."],maskGlow:[.27,"Socket radiance",0,5,.01,"\xD7","Illuminate the rim inside empty sockets and the painted irises."],maskPatina:[.54,"Sculpture age",0,1,.01,"","Collect soot and mineral flecks along the carved folds."]});function y0(s,t){return(s.maskEyes-.62*Math.max(0,s.maskEyes-1))*(1+.106*s.maskOdd*t)}var NS=Bt({palaceHeight:[0,"Palace towers",0,1.5,.01,"\xD7","Build a stone observatory around the waterfall. Height stretches its towers above the open spillway. Zero removes the palace."],palaceSpan:[5.2,"Gate span",4,9,.05,"m","Set the clear width between the two gate towers. Keep the whole stream inside the opening."],palaceBays:[2,"Arcade bays",0,4,1,"","Extend the colonnades along both banks in three metre spans. Pier footings displace the water."],palaceBulb:[.35,"Roof curve",0,1,.01,"","Change the outline of the tiled spires from steep cones to broad bell domes."],palacePatina:[.76,"Copper patina",0,1,.01,"","Age the engraved copper tiles from burnished red to green and blue."],palaceLight:[1.2,"Window light",0,5,.01,"\xD7","Light the recessed lancets and the observatory lantern. Sun and studio lights still illuminate the stone."],palaceIvory:[.68,"Pale stone",0,1,.01,"","Mix dark slate and pale limestone in the courses of the walls and vaults."],wizardHat:[0,"Wizard hat",0,3.8,.01,"m","Float a soft felt hat on the pool. Set the brim diameter to zero to lift it out. Place it over open water."],wizardHatX:[-1.5,"Hat X",-8,8,.01,"m","Centre the drift path left or right in the pool."],wizardHatZ:[3.4,"Hat Z",-3,12,.01,"m","Move the hat away from the falls toward the near bank."],wizardHatYaw:[12,"Hat turn",-180,180,.1,"\xB0","Rotate the hat and its brass brooch around the crown."],wizardHatDrift:[.45,"Hat drift",0,1.8,.01,"m","Widen the slow eddy around the mooring. At zero, the brim still rises and dips with the waves."],wizardHatHue:[255,"Felt hue",0,360,1,"\xB0","Dye the cloth while keeping the gold piping, leather band and brooch."],wizardHatGem:[.9,"Moonstone",0,4,.01,"\xD7","Light the stone in the brass clasp. Its halo falls across the brim and water."]});var kS=Array(12).fill(0);var{defaults:OS,controls:zS,advice:VS}=Bt({signalTower:[0,"Signal tower",0,1.8,.01,"\xD7","Raise a copper-domed lighthouse on a stone pier. Zero removes it."],towerX:[-5.21,"Lighthouse X",-9,9,.01,"m","Slide the signal tower and its pier between banks. Keep the gallery clear of the waterfall."],towerZ:[-4.33,"Lighthouse Z",-8,8,.01,"m","Bring the signal tower forward from the cliff to stand in the water, or move it back onto the ridge."],tideWheel:[0,"Tide wheel",0,1.65,.01,"\xD7","Scale the paddle wheel, bearings and stone piers together. Zero removes them."],tideX:[2,"Wheel axle X",-7,7,.01,"m","Slide the tide wheel across the pool. Leave room for the paddles on both sides of the axle."],tideZ:[2.4,"Wheel axle Z",-2,10,.01,"m","Move the mill downstream. Its stone piers follow the wheel and break the surrounding waves."],tideYaw:[-31,"Wheel heading",-180,180,.1,"\xB0","Turn the whole mill and its wake. Zero points the axle toward the viewing bank."],tideDraft:[.16,"Paddle draft",.04,.4,.01,"m","Lower the axle to dip the paddles deeper. The depth shown is for a full-size wheel at 1\xD7."],tideSpray:[0,"Paddle spray",0,100,1,"%","Set how many drops the rising paddles shed. Wheel speed sets their direction and launch speed."],jetty:[0,"Jetty length",0,12,.1,"m","Build a timber walkway with ropes and lanterns from the jetty head toward the shore. Zero removes it."],skiff:[0,"Rowing skiff",0,1.6,.01,"\xD7","Float a rowing boat alongside the jetty. Without a jetty the boat holds its position in open water. Zero removes it."],skiffLamp:[.7,"Bow lantern",0,1.2,.01,"\xD7","Scale the lantern bolted to the skiff\u2019s forward deck. Zero removes it and leaves the jetty lights on."],jettyX:[-.62,"Jetty head X",-7,7,.01,"m","Slide the jetty and skiff together across the pool."],jettyZ:[2.35,"Jetty head Z",-2,10,.01,"m","Move the jetty and skiff downstream. The waterfall runs near \u22122 m."],jettyYaw:[0,"Jetty heading",-180,180,.1,"\xB0","Turn the jetty and skiff together. Zero faces the viewing bank."],tideDrive:[2.4,"Wheel speed",-8,8,.05," rpm","Turn the paddle wheel. Negative speeds reverse it. Zero holds it still."],signalHue:[35,"Signal hue",0,360,1,"\xB0","Tint the tower windows and the lanterns on the boat and jetty."],signalPower:[1,"Signal light",0,4,.01,"\xD7","Brighten the signal glass. At zero the lamps go dark."],verdigris:[.51,"Verdigris",0,1,.01,"","Grow a green patina on brass fittings and copper roof panels."]});var bm=Math.PI/180,Fr=s=>s.tideYaw*bm,Nr=s=>[s.tideX,(1.79-s.tideDraft)*s.tideWheel,s.tideZ];function b0(s){return s.jetty?[1.1+.72*s.skiff,.34+1.78*s.skiff]:[0,0]}var _0={forgeHeat:[1,"Furnace heat",0,3,.01,"\xD7","Heat the firebed, tap and billet together. Their light follows the furnace and hammer. Zero lets the iron cool."],forgeBlast:[1,"Air blast",0,2,.01,"\xD7","Stoke the fire with the bellows. A stronger blast sends flames and embers higher into the hood."],forgeTap:[.85,"Iron tap",0,1.4,.01,"\xD7","Open the furnace tap above the casting ladle. Zero stops the stream and leaves the iron in the ladle."],forgeFlue:[1,"Gallery fire",0,3,.01,"\xD7","Light the vents and fire windows in the upper galleries. Zero shuts their dampers."],forgeRace:[1,"Headrace",0,1.4,.01,"\xD7","Feed the buckets from the high trough. Zero shuts the water off. Wheel speed controls the shaft separately."],forgeSparks:[72,"Hammer sparks",0,100,1,"%","Set how much hot scale scatters when the hammer strikes. Stop the wheel or set this to zero to silence the sparks."],forgeThrow:[1,"Spark throw",.2,1.7,.01,"\xD7","Change the launch speed of the scale. Gravity bends each streak down toward the pool."],forgeStrike:[1,"Impact light",0,2,.01,"\xD7","Brighten the iron at each blow. Zero leaves a steady glow on the anvil between the flying sparks."]},Ac={tideX:2.89,tideZ:2.57,tideYaw:16,tideWheel:1.5,tideDraft:.13,tideDrive:5,tideSpray:82},v0=.47,M0=s=>[-.72-4.31*s,3.21*s],Jo=(s,t,e)=>e>-3.26&&Math.abs(t+.72)<8*s,Kn={x:-.96,y:-.465,z:1.53,die:-2.37,depth:.443,radius:.46,roller:.072,half:.12,cams:4},WS=2*Math.PI/Kn.cams,S0=Kn.roller+Kn.half;var XS=Math.PI/30;var qS=-Math.acos((-Kn.y-S0)/Kn.radius),_m=Math.hypot(Kn.x,Kn.y+Kn.radius),w0=Math.sqrt(_m**2-S0**2);var YS=new Float32Array(28);var KS=Bt({rainTemple:[0,"Roof comb temple",0,1.45,.01,"\xD7","Raise a steep stepped temple with an openwork roof on the left bank. Zero removes it."],twinShrines:[0,"Twin shrines",0,1.5,.01,"\xD7","Build a pair of painted shrines with parallel flights of stairs above the lip. Zero removes them."],roundLookout:[0,"Round lookout",0,1.65,.01,"\xD7","Build a circular lookout with open windows on the right bank. Zero removes it."],stoneGateway:[0,"Corbelled gateway",0,1.5,.01,"\xD7","Raise an opening around the falls. Each projecting course narrows the gap to the lintel. Zero removes the gateway."],courtWalls:[0,"Ballcourt walls",0,1.65,.01,"\xD7","Line the pool with sloping benches, carved stone rings and open galleries. Zero removes the court."],courtRing:[1,"Stone ring size",.6,1.24,.01,"\xD7","Resize both pierced markers on the ballcourt walls. The stone tenons stay seated in the galleries."],causeway:[0,"Limestone causeway",0,11,.1,"m","Extend a paved approach from the left bank into the pool. Submerged steps meet the water at its end."],chacMool:[0,"Chac Mool",0,1.8,.01,"\xD7","Place a reclining stone figure holding a shallow bowl on a plinth in the pool. Zero removes the sculpture and plinth."],chacYaw:[-6,"Sculpture heading",-180,180,.1,"\xB0","Turn the figure and plinth together. At zero the face looks downstream."],chacWater:[0,"Bowl water",0,100,1,"%","Fill the shallow dish with rainwater. Raise the camera to see its ripples. Zero leaves the carved hollow dry."],..._0,oreForge:[0,"Water forge",0,1.5,.01,"\xD7","Build the furnace, casting ladle and sluice. Add a Tide wheel in Waterfront to drive the tilt hammer. Zero restores the ordinary banks and wheel."],terraceLevels:[6,"Platform tiers",3,10,1,"","Divide the stepped platforms into more or fewer tiers without moving the buildings on top."],terraceSpread:[1,"Bank spacing",.8,1.6,.01,"\xD7","Move the two bank buildings and the ballcourt walls away from the center of the falls."],terraceRelief:[1,"Roof crest height",0,1.8,.01,"\xD7","Change the height of the pierced stone screens above the temple and the gateway. Zero removes the screens."],terracePaint:[.78,"Painted stone",0,1,.01,"","Restore red, turquoise and ochre pigments on the cornices and relief bands. At zero, only bare stone remains."]});var $S=[{name:"Rain temple",description:"Climb the limestone steps to an openwork roof.",patch:{rainTemple:1,causeway:8.4}},{name:"Twin shrines",description:"Frame the upper falls with two flights of stairs.",patch:{twinShrines:1,terraceLevels:4,terracePaint:1}},{name:"Gateway",description:"Wrap a stepped arch around the falling water.",patch:{stoneGateway:1,terraceRelief:.76}},{name:"Flooded court",description:"Follow the two stone rings down the length of the pool.",patch:{courtWalls:1,terraceSpread:1.05,courtRing:1.09}},{name:"Lookout",description:"Open a circular gallery on the right bank.",patch:{roundLookout:1.14,terraceLevels:3}},{name:"Chac Mool",description:"Stand the carved figure on a plinth in the pool.",patch:{chacMool:1.12,chacWater:86}},{name:"Water forge",description:"Fire the furnace and drive the tilt hammer from an overshot wheel.",patch:{oreForge:1,...Ac}},{name:"Cold forge",description:"Leave the wheel turning in the dark with the furnace banked.",patch:{oreForge:1,...Ac,forgeHeat:0,forgeFlue:0,forgeTap:0}},{name:"Remove forge",description:"Douse the fire, shut the gate and clear both the terraces and the Tide wheel.",patch:{tideWheel:0,forgeHeat:0,forgeFlue:0,forgeTap:0,forgeRace:0}},{name:"Clear",description:"Remove the terraces and reset their controls.",patch:{}}];var e4=Bt({relicGate:[0,"Ibis gate",0,1.45,.01,"\xD7","Raise a vaulted stone gate above the falls. The two piers stay clear of the plunge. Zero removes the arch."],relicBays:[0,"Gallery bays",0,5,1,"","Extend the damaged galleries downstream one bay at a time. Water can flow beneath the lintels."],relicIbis:[0,"Carved ibises",0,1.5,.01,"\xD7","Scale the two bird sculptures on the bank plinths. Zero removes both plinths and birds."],relicSteps:[0,"Flooded steps",0,16,1,"","Extend the curved stair from its landing down into the pool. The lowest treads lie below the surface."],relicGauge:[0,"Flood gauges",0,2,1,"","Place a marked pillar at the waterline, then a second one across the channel. Each notch measures ten centimetres."],relicDial:[0,"Bronze dial",0,1.4,.01,"\xD7","Scale the concentric rings and compass on the right bank. Zero removes the entire dial and its base."],relicBlue:[.75,"Turquoise inlay",0,3,.01,"\xD7","Light the turquoise glass in the arch, eyes, stair and dial. Add a structure to see its inlay."],relicAmber:[.6,"Amber lanterns",0,3,.01,"\xD7","Light the amber lenses and gauge notches. At zero the unlit glass still catches the sky."],relicPatina:[42,"Bronze patina",0,100,.1,"%","Spread green corrosion across the bronze ornaments. Metal below the waterline tarnishes first."],relicGilding:[58,"Burnished rims",0,100,.1,"%","Restore the warm, polished gold along exposed metal edges and the compass markings."]});function vm(s){let t=new DataView(s.buffer,s.byteOffset,s.byteLength),e=[],n=0,i=0,r=0;for(;n<s.byteLength;){let l=t.getUint32(n,!0),h=t.getUint32(n+4,!0);e.push({base:i,count:l,start:r,length:h}),i+=l,r+=h,n+=8+l*16+h*2,n+=n%4}let c=new Float32Array(i*8),a=new Uint32Array(r);n=0;for(let{base:l,count:h,start:u,length:f}of e){n+=8;for(let o=0;o<h;o++)for(let d=0;d<8;d++)c[(l+o)*8+d]=t.getInt16(n,!0)/(d<3?8192:d<6?32767:16384),n+=2;for(let o=0;o<f;o++,n+=2)a[u+o]=l+t.getUint16(n,!0);n+=n%4}return{meshes:e,vertices:c,indices:a}}var Pc=Ec.default instanceof Uint8Array?vm(Ec.default):void 0;function A0(s){Pc=s}function Mm(){if(!Pc)throw Error("Landscape scans have not loaded.");return Pc}var kr=s=>[s,s,s],T0=new WeakMap;function Sm(s){let t=T0.get(s);return t||(t=e0(s),T0.set(s,t)),t}function E0(s,t){let e=Mm(),{meshes:n,vertices:i,indices:r}=e,c=os(s),a=s.cityBasin>0||s.citySluice>0||ki(s),l=c&&!a&&Sm(e),h=n.map(()=>[]),u=s.region==="Cavern",f=["Open highlands","Lunar surface","Frozen moon","Ancient ruins","Outer space","Mud flats"].includes(s.region),o=Math.round(s.terrainSeed),d=68072+Math.imul(o,2246822507),p=()=>(d=1664525*d+1013904223>>>0,d/4294967296),m=new wn,g=new Y,x=new Float32Array(Math.max(...n.map(S=>S.count))*3),b=!0;function _(S,w,E,R,A=0,C=0,P=!0,I=0){if(a&&S<5)return;if(c&&!s.foliage&&S>=5){p(),p();return}if(s.oreForge&&S<5&&Jo(s.oreForge,w[0],w[2]))return;b&&S<5&&w[2]>-3.8&&s.region!=="Cavern"&&(E=[E[0]*s.rockWidth,E[1]*s.rockHeight,E[2]*s.rockWidth],C+=Math.sign(w[0])*s.rockTilt*.5);let L=n[S];if(m.makeRotationFromEuler(new ss(A,R,C,"YXZ")).scale(g.fromArray(E)).setPosition(w[0],typeof w[1]=="number"?w[1]:0,w[2]),typeof w[1]!="number"){let O=m.elements,j=1/0,$=-1/0;for(let it=0;it<L.count;it++){let st=(L.base+it)*8,pt=O[1]*i[st]+O[5]*i[st+1]+O[9]*i[st+2];j=Math.min(j,pt),$=Math.max($,pt)}O[13]=-s.depth-$+Math.min(s.depth*.74,($-j)*(1-w[1].embed))}let F=.74+p()*.45,N=p()*6.28;if(S<5&&c&&l){let O=l.get(L.start).clone().applyMatrix4(m);if(O.max.x>rt-c.width&&O.min.x<rt+c.width&&O.max.z>c.start&&O.min.z<c.end)return}let k=m.elements,X=S===0?3:S<5?5:S<7?7:S<9?8:9;if(h[S].push(k[0],k[4],k[8],k[12],k[1],k[5],k[9],k[13],k[2],k[6],k[10],k[14],X,I,F,N),!(X>5||!P)){for(let O=0;O<L.count;O++)g.fromArray(i,(L.base+O)*8).applyMatrix4(m).toArray(x,O*3);t.addIndexed(x,r,L.base,L.start,L.length)}}let v=(S,w)=>Ys(s,S,w);{for(let S of[-1,1]){for(let w=0;w<4;w++){let E=w===0&&s.region==="Power station"?-6.6:-4.65+w*3.64,R=f?1.4:3.3+p()*1.85;_(0,[v(S*(5.95+p()*.56)-.64,E),R*.57-.65,E],[2.25,R*.76,1.68],-S*1.56+p()*.3,0,S*.14)}for(let w=0;w<22;w++){let E=w*.56-3.6,R=v(S*(4.02+p()*.94+Math.sin(E)*.4)-.56,E);if(s.fire&&Math.hypot(Be.x-R,Be.z-E)<2.6)continue;let A=.52+p()**2*1.16;_(1+w%4,[R,A*.24-.13,E],[A,A*.74,A],p()*6.28,p()*.45)}}if(s.region!=="Mud flats"||s.flow>0){let S=s.region==="Power station"?-6.62:-4.62;for(let w=0;w<4;w++)_(0,[-4.9+w*2.84,2.55,S],[1.43,2.74,1.27],.04*w)}if((s.region!=="Mud flats"||s.flow>0)&&_(3,[-3.96,1.92,-2.41],[1.38,1.12,1.07],2.1),o)for(let S of[-1,1]){let w=2.6+p()*4.6,E=2.8+p()*1.1;for(let R=0;R<4;R++){let A=w+(p()-.5)*3.6,C=v(-.6+S*(E+p()-.5),A),P=(R===0?1.25:.3+p()*.55)*(.6+p()*.6);_(R+1,[C,-P*p()*.8,A],[P,P*.72,P*1.16],p()*6.28)}}else{_(2,[v(-3.66,6.39),.09,6.39],[1.18,.83,1.14],1.25),_(4,[v(2.94,6.88),-.15,6.88],[1.48,.75,1.12],2.72),_(1,[u?3.64:1.88,u?-.65:-.16,3.33],[.68,.55,.61],1.9),_(2,[-2.54,-.07,1.7],[.46,.34,.45],1.23),_(3,[v(-2.76,7.12),.06,7.12],[.42,.38,.35],.55);for(let S of[-1,1])_(2,[S<0?-3.81:2.95,-.31,6.71],[1.35,1.14,1.1],S*2.43)}for(let S=0;S<45;S++){let w=p()*7-4,E=1+p()*10,R=.12+p()*.31;_(2,[w,{embed:.27+p()*.29},E],kr(R),S*3.8)}}b=!1;let y=s.shelter==="Deep cave"||s.shelter==="Landscape"&&u;if(s.fire||y||s.shelter==="Rock shelter"){let{x:S,y:w,z:E}=Be;_(3,[S-.75,w-1.14,E-.04],[2.22,.99,1.96],1.67),(y||s.shelter==="Rock shelter")&&(_(0,[S-1.15,w+1.06,E-2.4],[1.62,1.64,.88],.42),_(0,[S-2.6,w+1.08,E-.1],[2.11,1.8,.86],1.55),y&&_(2,[S-2.61,w-.26,E+.45],[1.28,.57,.91],1.8))}{for(let S of[-1,1])for(let w=0;w<4;w++){let E=7.85+w*.43,R=S*(2.98+w*.23)-.6,A=v(R,E);_(2,[A,-.24,E],kr(.94),w*2.21);let C=as(t,A,E,"fern",s,17,void 0,c);C&&_(5,[C.x,C.y-.11,C.z],kr(1.47+w*.25),w*1.61,.26,S*.28,!1,-.14-.23*w)}for(let S=0;S<235;S++){let w=S%2===0?-1:1,E=p()*13-3.86,R=s.plantLayout==="Waterside"?2.44:2.91,A=s.plantLayout==="Waterside"?1.6:2.11,C=v(-.61+w*(R+p()*A),E),P=S%5===0,I=as(t,C,E,P?"shrub":"fern",s,5,void 0,c);if(!I)continue;let L=P?7+S%2:S%4===0?9:5+Math.floor(p()*2),F=(P?.62+p()*.76:.63+p()*1.15)*(.84+.16*Math.exp(-.71*I.y)),N=Dr(p()*.97,I.x,I.z,s.plantLayout);_(L,[I.x,I.y-.094*F,I.z],kr(F),S*2.4,-.16*I.dz,.12*w+.18*I.dx,!1,N)}for(let S of[-1,1])for(let w=0;w<15;w++){let E=p()*9-5.3,R=v(S*(4.62+p()*1.32)-.75,E),A=as(t,R,E,"shrub",s,9,void 0,c);A&&_(7+w%2,[A.x,A.y-.17,A.z],kr(.9+p()*1.04),p()*6.28,.06,S*.3,!1,p()*.85)}}let M=[],T=[];for(let[S,w]of h.entries())w.length&&(M.push({...n[S],first:T.length/16,instances:w.length/16,plant:S>=5}),T.push(...w));return{draws:M,values:new Float32Array(T)}}var F4=64*512;var P0=24,jt=256,Cc=160,Zs=.05,Ko=-5,Rc=-7;var $o=class{branches;face;heights=new Float32Array(jt*jt);dx;origin;ridges;bed;get spacing(){return this.dx}constructor(t,e,n=P0,i=2.4,r=!1){this.dx=n/jt,this.origin=P0/2/this.dx,this.heights.fill(-i),r&&(this.face=new Float32Array(Cc*Cc).fill(-1)),this.add(t,e)}add(t,e){this.ridges=void 0,this.bed=void 0;for(let n=0;n<e*8;n+=24){let i=t[n+6];i!==0&&i!==4||this.triangle(t,n,n+8,n+16)}}addIndexed(t,e,n,i,r){this.ridges=void 0,this.bed=void 0;for(let c=i;c<i+r;c+=3)this.triangle(t,(e[c]-n)*3,(e[c+1]-n)*3,(e[c+2]-n)*3)}triangle(t,e,n,i){let r=t[e],c=t[e+1],a=t[e+2],l=t[n],h=t[n+1],u=t[n+2],f=t[i],o=t[i+1],d=t[i+2];this.face&&Math.min(r,l,f)<3&&Math.max(r,l,f)>Ko&&Math.min(a,u,d)<1&&Math.max(a,u,d)>-3.2&&Math.max(c,h,o)<4&&Math.max(c,h,o)>0&&this.raster(this.face,Cc,(r-Ko)/Zs,c,(a-c-Rc)/Zs,(l-Ko)/Zs,h,(u-h-Rc)/Zs,(f-Ko)/Zs,o,(d-o-Rc)/Zs),this.raster(this.heights,jt,r/this.dx+jt/2,c,a/this.dx+this.origin,l/this.dx+jt/2,h,u/this.dx+this.origin,f/this.dx+jt/2,o,d/this.dx+this.origin)}raster(t,e,n,i,r,c,a,l,h,u,f){let o=Math.max(0,Math.ceil(Math.min(n,c,h))),d=Math.min(e-1,Math.max(n,c,h));if(o>d)return;let p=Math.max(0,Math.ceil(Math.min(r,l,f))),m=Math.min(e-1,Math.max(r,l,f));if(p>m)return;let g=(c-n)*(f-r)-(l-r)*(h-n);if(!(Math.abs(g)<1e-8))for(let x=p;x<=m;x++)for(let b=o;b<=d;b++){let _=((b-n)*(f-r)-(x-r)*(h-n))/g,v=((c-n)*(x-r)-(l-r)*(b-n))/g;if(_<0||v<0||_+v>1)continue;let y=x*e+b;t[y]=Math.max(t[y],i+_*(a-i)+v*(u-i))}}at(t,e){let n=Math.round(t/this.dx)+jt/2,i=Math.round(e/this.dx+this.origin);return n<0||i<0||n>=jt||i>=jt?-2.4:this.heights[n+i*jt]}samplePosition(t,e){return{x:Math.round(t/this.dx)*this.dx,z:(Math.round(e/this.dx+this.origin)-this.origin)*this.dx}}buildRidges(t=!1){let e=this.heights.slice();if(t){let i=this.heights;for(let r=0;r<i.length;r++){let c=r%jt<jt-1?r+1:r,a=r<i.length-jt?jt:0;e[r]=Math.min(0,Math.max(i[r]??0,i[c]??0,i[r+a]??0,i[c+a]??0))}}let n=this.dx*(t?1.8:2.4);for(let i=0;i<jt;i++){let r=jt*i;for(let c=r+1;c<r+jt;c++)e[c]=Math.max(e[c],e[c-1]-n);for(let c=r+jt-2;c>=r;c--)e[c]=Math.max(e[c],e[c+1]-n)}for(let i=jt;i<e.length;i++)e[i]=Math.max(e[i],e[i-jt]-n);for(let i=e.length-jt-1;i>=0;i--)e[i]=Math.max(e[i],e[i+jt]-n);return e}get cameraBed(){return this.bed??=this.buildRidges(!0),this.bed}bedHeight(t,e){return this.envelope(this.cameraBed,t,e,.5)}sightHeight(t,e){return this.ridges??=this.buildRidges(),this.envelope(this.ridges,t,e,0)}envelope(t,e,n,i){let r=e/this.dx+jt/2-i,c=n/this.dx+this.origin-i,a=Math.max(0,Math.min(jt-1,r)),l=Math.max(0,Math.min(jt-1,c)),h=Math.min(jt-2,Math.floor(a)),u=Math.min(jt-2,Math.floor(l)),f=a-h,o=l-u,d=h+u*jt,p=t[d]*(1-f)+t[d+1]*f,m=t[d+jt]*(1-f)+t[d+jt+1]*f;return p*(1-o)+m*o-(Math.abs(r-a)+Math.abs(c-l))*2.4*this.dx}normal(t,e){return new Y(this.at(t-this.dx,e)-this.at(t+this.dx,e),2*this.dx,this.at(t,e-this.dx)-this.at(t,e+this.dx)).normalize()}};var Js=384,C0=6,js=.025,V4=20*Js,H4=10*Js,G4=12*Js;function R0(s,t){let e=Math.floor(t/Js),n=new Float32Array(e*C0);for(let i=0;i<e;i++){let r=i*Js*8,c=1/0,a=1/0,l=1/0,h=-1/0,u=-1/0,f=-1/0;for(let d=r;d<r+Js*8;d+=8){if(s[d+6]!==0||s[d+7]<0){c=1/0;break}let p=s[d],m=s[d+1],g=s[d+2];c=Math.min(c,p),a=Math.min(a,m),l=Math.min(l,g),h=Math.max(h,p),u=Math.max(u,m),f=Math.max(f,g)}if(c>h)continue;let o=i*C0;n[o]=c-js,n[o+1]=a-js,n[o+2]=l-js,n[o+3]=h+js,n[o+4]=u+js,n[o+5]=f+js}return n}var wm=[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]];function I0(s,t){let i=(l,h,u,f,o,d,p=1)=>{let m=Math.min(.12,u*.32),g=Math.min(m*.32,(d-o)*.2);function x(y,M,T=1){let S=(u-M)*T,w=(f-M)*T,E=m*T;return[[l-S+E,y,h+w],[l+S-E,y,h+w],[l+S,y,h+w-E],[l+S,y,h-w+E],[l+S-E,y,h-w],[l-S+E,y,h-w],[l-S,y,h-w+E],[l-S,y,h+w-E]]}let b=x(o,0),_=x(d-g,0,p),v=x(d,g,p);for(let[y,M]of wm)t(b[y],b[M],_[M],4,.67),t(b[y],_[M],_[y],4,.67),t(_[y],_[M],v[M],4,.88),t(_[y],v[M],v[y],4,.88),t([l,d,h],v[y],v[M],4,.92),t([l,o,h],b[M],b[y],4,.56)};if(i(-.52,3.14,1.34,.94,-s.depth-.2,.28),i(-.52,3.14,1.21,.81,.28,.41),i(-.52,3.14,1.03,.6,.41,1.33),i(-.52,3.14,1.11,.66,1.33,1.4),i(-.52,3.14,1.22,.74,1.4,1.56),s.altarForm==="Stepped"){for(let l of[-1,1]){let h=-.52+l*1.18;i(h,2.56,.13,.14,.26,1.96),i(h,2.56,.16,.17,1.96,2.05)}return}function r(l,h,u,f,o){let d=(m,g,x)=>[-.52+Math.cos(g)*m,l+Math.sin(g)*m,x];function p(m,g,x,b,_){t(m,g,x,4,_),t(m,x,b,4,_)}for(let m=0;m<o;m++){let g=m*f/o,x=(m+1)*f/o,b=2.744,_=2.394,v=S=>d(u,S,b-.033),y=S=>d(h,S,b-.033),M=S=>d(h+.035,S,b),T=S=>d(u-.04,S,b);p(M(g),T(g),T(x),M(x),m%2?.75:.87),p(y(g),M(g),M(x),y(x),.89),p(T(g),v(g),v(x),T(x),.97),p(d(u,g,_),d(u,x,_),v(x),v(g),.83),p(d(h,x,_),d(h,g,_),y(g),y(x),.52),p(d(u,g,_),d(h,g,_),d(h,x,_),d(u,x,_),.63)}}let c=s.altarForm==="Twin spires",a=s.altarForm==="Moon arch";for(let l of[-1,1]){let h=-.52+l*1.09;i(h,2.56,.245,.242,.255,.53),i(h,2.56,.21,.201,.53,.65),i(h,2.56,.17,.184,.65,1.66),i(h,2.56,.227,.218,1.66,1.79);let u=-.52+l*.766;i(u,3.717,.081,.106,.405,1.33),i(u,3.726,.116,.122,.41,.498),i(u,3.726,.116,.122,1.238,1.33),!a&&(c?(i(h,2.56,.17,.171,1.79,2.495,.72),i(h,2.56,.141,.144,2.495,2.59),i(h,2.56,.129,.131,2.59,2.982,.054),i(-.52+l*.68,2.59,.17,.16,1.56,1.889),i(-.52+l*.68,2.59,.181,.171,1.889,1.965),i(-.52+l*.68,2.59,.151,.155,1.965,2.291,.041)):(i(h,2.56,.154,.15,1.79,2.536),i(h,2.56,.239,.212,2.536,2.65)))}a?(r(1.79,.93,1.251,Math.PI,21),i(-.52,2.56,.135,.23,2.717,3.112,1.25)):c||(r(2.102,.362,.553,2*Math.PI,28),i(-.52,2.56,1.358,.229,2.65,2.783),i(-.52,2.56,1.201,.218,2.783,2.885),i(-.52,2.56,.51,.205,2.885,2.997,.64))}var Ic=-1,L0=-2,cs=10,Qo=12,Ur=12,Lc=1.35,D0=2.2,Br=class{constructor(t,e,n){this.vertices=t;this.side=e;this.scale=n;this.width=2*cs*n,this.near=e?-Lc:D0,this.depth=new Float32Array(this.width*Qo*n).fill(-Ur),this.faces=new Int32Array(this.depth.length).fill(Ic)}vertices;side;scale;width;depth;near;faces;add(t,e){let n=this.vertices,i=this.side?2:0,r=(n[t+i]+cs)*this.scale,c=(n[t+i+8]+cs)*this.scale,a=(n[t+i+16]+cs)*this.scale,l=Math.max(0,Math.ceil(Math.min(r,c,a))),h=Math.min(this.width-1,Math.max(r,c,a));if(l>h)return;let u=n[t+1]*this.scale,f=n[t+9]*this.scale,o=n[t+17]*this.scale,d=Math.max(1,Math.ceil(Math.min(u,f,o))),p=Math.min(Qo*this.scale-1,Math.max(u,f,o));if(d>p)return;let m=this.side?-this.side:1,g=n[t+2-i]*m,x=n[t+10-i]*m,b=n[t+18-i]*m,_=(c-r)*(o-u)-(a-r)*(f-u);if(!(Math.abs(_)<1e-7))for(let v=d;v<=p;v++)for(let y=l;y<=h;y++){let M=((y-r)*(o-u)-(a-r)*(v-u))/_,T=((c-r)*(v-u)-(y-r)*(f-u))/_;if(M<0||T<0||M+T>1)continue;let S=g+M*(x-g)+T*(b-g),w=v*this.width+y;S>this.near||S<=this.depth[w]||(this.depth[w]=S,this.faces[w]=e?L0:t)}}point(t,e){let n=t%this.width/this.scale-cs,i=Math.floor(t/this.width)/this.scale;return this.side?e.set(-this.side*this.depth[t],i,n):e.set(n,i,this.depth[t])}sample(t,e){let n=Math.floor((t+cs)*this.scale),i=Math.floor(e*this.scale);if(n<0||i<1||n+1>=this.width||i+1>=Qo*this.scale)return;let r=this.vertices,c=this.side?2:0,a=-Ur,l=Ic;for(let d=0;d<4;d++){let p=this.faces[(i+(d>>1))*this.width+n+(d&1)];if(p===L0)return;if(p===Ic||p===l)continue;let m=r[p+c],g=r[p+1],x=r[p+c+8]-m,b=r[p+9]-g,_=r[p+c+16]-m,v=r[p+17]-g,y=x*v-_*b,M=((t-m)*v-_*(e-g))/y,T=(x*(e-g)-(t-m)*b)/y;if(M<-1e-6||T<-1e-6||M+T>1.000001)continue;let S=r[p+2-c],w=S+M*(r[p+10-c]-S)+T*(r[p+18-c]-S),E=this.side?-this.side*w:w;E>a&&E<=this.near&&(a=E,l=p)}if(l<0)return;let h=this.side?new Y(-this.side*a,e,t):new Y(t,e,a),u=new Y().fromArray(r,l),f=new Y().fromArray(r,l+8).sub(u).cross(new Y().fromArray(r,l+16).sub(u)).normalize(),o=this.side?-this.side*f.x:f.z;if(!(Math.abs(o)<.26))return o<0&&f.negate(),{p:h,n:f,face:l,lift:0,prop:r[l+6]!==0}}horizontal(t){return this.side?t.z:t.x}step(t,e,n){let i=this.horizontal(t.p),r=n*this.horizontal(e),c=n*e.y,a=this.sample(i+r,t.p.y+c);if(!a||a.prop!==t.prop||a.n.dot(t.n)<.36)return;let l=t.p.distanceToSquared(a.p);if(l<.45*n**2||l>2.25*n**2)return;let h=this.sample(i+.5*r,t.p.y+.5*c);if(!h||h.prop!==t.prop)return;let u=h.p.sub(t.p.clone().lerp(a.p,.5));if(!(u.lengthSq()>.026**2))return a.lift=1.1*Math.max(0,u.dot(h.n)),a}};function Tm(s,t,e,n,i){let r=e?-1:1,c=.118+.053*i(),a=(n?10:16)*c,l=.7*(i()-.5),h=.26+.23*i(),u=[];for(let x=0;x<(n?30:64);x++){let b=x===0?2*c:i()*a,_=l*b+(.24+h*b)*(i()*2-1),v=s.sample(s.horizontal(t.p)+_,t.p.y+r*b);if(!v||v.prop!==t.prop)continue;let{p:y}=v,M=.35+1.4*qo(y.x,y.y,y.z);u.push({p:y,weight:M,nearest:-1,d2:(c*5.6)**2})}let f=[{...t,parent:-1,depth:0,gate:0,children:[],mass:1}],o=[],d=new Y,p=n?16:32,m=0;for(let x=0;x<(n?11:19)&&f.length<p;x++){let b=f.length;for(let _ of u){if(!_.d2)continue;for(let y=m;y<b;y++){let M=_.p.distanceToSquared(f[y].p);M<_.d2&&(_.nearest=y,_.d2=M)}if(_.d2<=(1.29*c)**2){_.d2=0;continue}let v=_.nearest;v<0||f[v].children.length===2||(o[v]??=new Y,o[v].addScaledVector(d.subVectors(_.p,f[v].p),_.weight/Math.sqrt(_.d2)))}for(let _=0;_<b&&f.length<p;_++){let v=o[_];if(!v||v.lengthSq()<1e-10)continue;let y=f[_],M=y.children.length>0;v.normalize(),!M&&y.parent>=0&&v.addScaledVector(d.subVectors(y.p,f[y.parent].p).normalize(),.44),v.y+=e?-.29:.16,v.projectOnPlane(y.n).normalize();let T=s.step(y,v,c);if(v.set(0,0,0),!T||f.some(A=>T.p.distanceToSquared(A.p)<(.71*c)**2))continue;let{x:S,y:w,z:E}=T.p,R=M?1+Math.floor(61*i()**(.81+.47*qo(S,w,E))):0;y.lift=Math.max(y.lift,T.lift),y.children.push(f.length),f.push({...T,parent:_,depth:y.depth+1,children:[],gate:R,mass:1})}if(f.length===b)break;m=b}if(f.length<(n?4:6))return;let g=new Uint8Array(f.length);for(let x=f.length-1;x>0;x--){let b=f[x];f[b.parent].mass+=b.mass,g[b.parent]=Math.max(g[b.parent],1+g[x])}for(let x=1;x<f.length;x++){let b=f[x],_=f[b.parent];if(b.gate=Math.max(Math.min(b.gate,62-g[x]),_.gate?_.gate+1:0),!e||n||b.mass<3||x%2&&b.depth>2&&b.children.length===1)continue;let v=d.subVectors(b.p,_.p).normalize(),y=new Y().crossVectors(b.n,v).multiplyScalar(x&2?1:-1);y.addScaledVector(v,.84+.57*Math.cos(x*13.41)).normalize();let M=s.step(b,y,Math.min(.2,c*(1.19+.32*Math.sin(x*5.13))));M&&!f.some(T=>T.p.distanceToSquared(M.p)<(.42*c)**2)&&(b.hold=M)}return f}var Am=[10,14,32,100,101,155,220],Em=(s,t,e)=>{if(t<0||s===Xs||s===Ws)return;if(s===0)return"support";let n=Math.round(t);if(s===5.125)return n>=92&&n<=95||n>=164&&n<=170?void 0:Am.includes(n)?"support":"mask";if(!(s!==4&&Math.floor(s)!==6)&&!(s>=6+17/256&&s<=6+19/256))return s===6.4375||e&&(n===4||n>=6)?"mask":"support"};function Pm(s){if(s.length<=Sc)return s;let t=Sc/2,e=Array.from({length:4},()=>[]),n=i=>e[2*Number(i.prop)+Number(i.root)];for(let i of s.slice(t)){let{p:r,n:c}=i.joints[0],a=.05*(r.z+1)**2+.04*(r.y-3.72)**2+.09*(Math.abs(r.x+.72)-3.6)**2,l=.6+.4*Math.max(0,c.z),h=(.36+.014*i.joints.length)*l/(1+a);n(i).push({plant:i,score:h})}for(let i of e)i.sort((r,c)=>r.score-c.score);return s.map((i,r)=>r<t?i:n(i).pop().plant)}function F0(s,t,e,n=Em){let i=e?9:16,r=new Br(s,0,i),c=new Br(s,1,i),a=new Br(s,-1,i),l=[r,c,a],h=t.region==="Power station";for(let v=0;v<s.length;v+=24){let y=n(s[v+6],s[v+7],h);if(!y)continue;let M=s[v+1],T=s[v+9],S=s[v+17];if(Math.max(M,T,S)<=0||Math.min(M,T,S)>=Qo)continue;let w=Math.min(s[v],s[v+8],s[v+16]),E=Math.max(s[v],s[v+8],s[v+16]);if(E<-Ur||w>Ur)continue;let R=Math.min(s[v+2],s[v+10],s[v+18]);if(Math.max(s[v+2],s[v+10],s[v+18])<-Ur||R>cs)continue;let C=y==="mask";R<=D0&&r.add(v,C),E>=Lc&&c.add(v,C),w<=-Lc&&a.add(v,C)}let u=[],f=[],o=[],d=[],p=new Y;for(let[v,y]of l.entries())for(let M=0;M<y.faces.length;M+=7){let T=y.faces[M];if(T<0)continue;let S=s[T+6]?f:u,w=M*3+v;S.push(w),y.point(M,p),S===f?p.z>-6&&p.z<6&&Math.abs(p.x)<7.5&&d.push(w):p.z>-4&&p.z<5&&Math.abs(p.x)<6.25&&p.y<7.8&&o.push(w)}let m=5683+Math.imul(Math.round(t.terrainSeed),2654435761),g=()=>(m=Math.imul(m,1664525)+1013904223>>>0,m/4294967296),x=[],b=e?32:Xo,_=[0,0];for(let v=0;v<b*8&&x.length<b;v++){let y=f.length&&(v%2||!u.length),M=y?d:o,T=M.length&&v%5?M:y?f:u;if(!T.length)break;let S=T[Math.floor(g()*T.length)],w=l[S%3];w.point(Math.floor(S/3),p);let E=w.sample(w.horizontal(p),p.y);if(!E||x.some(({joints:I})=>I[0].p.distanceToSquared(E.p)<.42**2)||p.z<-2.1&&p.y<6.55&&Math.abs(p.x+.72)<2.14&&g()<.8||!E.prop&&g()>.24+1.1*qo(p.x,p.y,p.z))continue;let R=_[+E.prop],A=R%2===1,C=Tm(w,E,A,e,g);if(!C)continue;_[+E.prop]=R+1;let P=(.002+.61803398875*Math.floor(R/2))%1;x.push({joints:C,prop:E.prop,root:A,priority:P,phase:g()})}return Pm(x)}function Bn(s,t,e){return{p:s.toArray(),code:Math.round(t*63)<<11|Math.round(e*127)<<17}}function k0(s,t,e){let{x:n,y:i,z:r}=s.divideScalar(s.manhattanLength()||1),c=r>=0?n:(1-Math.abs(i))*(n<0?-1:1),a=r>=0?i:(1-Math.abs(n))*(i<0?-1:1);return Math.round((.5+.5*c)*t)+(1+t)*Math.round((.5+.5*a)*e)}function ls(s,t,e,n,i,r){let c=e.clone().projectOnPlane(t).normalize(),a=t.clone().cross(c),l=[];for(let h=0;h<i;h++){let u=2*Math.PI*h/i,f=c.clone().multiplyScalar(Math.cos(u)).addScaledVector(a,Math.sin(u)),o=s.clone().addScaledVector(f,n);if(r!==void 0){let d=1+.13*Math.cos(3*u+r)+.08*Math.sin(5*u-r),p=Math.sin(u)*1.16,m=Math.cos(u)*.76;o.copy(s).addScaledVector(c,m*n*d).addScaledVector(a,p*n*d),f.copy(c).multiplyScalar(m/.76**2).addScaledVector(a,p/1.16**2)}l.push({p:o.toArray(),code:k0(f,63,63)<<11})}return l}function Cm(s,t,e,n){let i=s.hold,r=i.p.clone().sub(t).normalize(),c=Math.min(.016,e*.46),a=r.clone().cross(s.n).normalize(),l=Math.sin(6.2*t.y+4.3*t.z),h=t.clone().lerp(i.p,.37).addScaledVector(s.n,c*.63+i.lift).addScaledVector(a,c*1.55*l),u=t.clone().lerp(i.p,.71).addScaledVector(s.n,c*.32+i.lift).addScaledVector(a,c*(l-.78)),f=t.toArray(),o=(m,g,x)=>n(m,g,x,f),d=ls(h,r,s.n,c*.69,4),p=ls(u,r,i.n,c*.35,4);Or(ls(t,r,s.n,c,4),d,o),Or(d,p,o),Or(p,ls(i.p,r,i.n,c*.07,4),o)}function Or(s,t,e,n=s){for(let i=0;i<s.length;i++){let r=(i+1)%s.length,c=s[i],a=s[r],l=n[i].p,h=n[r].p;e(c,a,t[i],l,h,l),e(t[i],a,t[r],l,h,h)}}function Rm(s,t,e,n,i,r,c){let a=e.clone().sub(n).projectOnPlane(i);if(a.lengthSq()<.14)return;a.multiplyScalar(.125*s.distanceTo(t)).clampLength(0,.01);let l=s.clone().lerp(t,.5).add(a),h=t.clone().sub(s).normalize(),u=ls(l,h,i,r,8,c);for(let f of u)f.code|=1<<23;return u}var Im=[[1,.06],[2,.6],[3,.95],[4,1],[5,.86],[6,.65],[7,.31]],Lm=[[3,.93],[5,.8]],Bi=new Y(0,1,0);function N0(s,t,e,n,i,r){let c=t.n,a=Bi.clone().cross(c).normalize().multiplyScalar(e).addScaledVector(c,.42+.92*n()).addScaledVector(Bi,1.52*n()-.61);a.addScaledVector(c,Math.max(0,.39-a.dot(c))).normalize();let l=(.145+.115*n())*(t.children.length?1:.81),h=a.clone().cross(c).normalize().applyAxisAngle(a,n()*1.15-.575),u=l*(.23+.19*n()),f=.1+n()*.22,o=e*(.69-3.89*f),d=s.toArray(),p=new Y,m=new Y;function g(M){let T=M/8;return p.copy(a).addScaledVector(Bi,.28-1.02*T).addScaledVector(c,Math.PI*f*Math.cos(T*Math.PI)),m.copy(h).applyAxisAngle(a,o*(T-.49)),T}function x(M,T,S){let w=m.clone().addScaledVector(c,-.43*S).cross(p);return{p:M.toArray(),code:T*3+1+S<<11|k0(w,15,15)<<16}}g(0);let b=x(s,0,0),_=b,v=b;for(let[M,T]of i?Lm:Im){let S=g(M),w=.15*Math.sin(11.31*f+3.34*S),E=.12*Math.sin(49*l+19*S),R=T*(1+E+(S-.5)*(f-.21)*3.4),A=s.clone().addScaledVector(a,S*l).addScaledVector(Bi,l*S*(.28-.51*S)).addScaledVector(m,u*w*R).addScaledVector(c,l*f*Math.sin(S*Math.PI)),C=x(A,M,0),P=A.addScaledVector(c,-.23*u*R),I=x(P.clone().addScaledVector(m,-(1+w)*u*R),M,-1),L=x(P.addScaledVector(m,(1-w)*u*R),M,1);b!==_&&(r(b,_,I,d),r(_,v,L,d)),r(_,C,I,d),r(_,L,C,d),b=I,v=L,_=C}g(8);let y=x(s.clone().addScaledVector(a,l).addScaledVector(Bi,-.23*l),8,0);r(b,_,y,d),r(_,v,y,d)}function Dm(s,t,e,n){let i=s.toArray(),r=.042+e()*.038,c=t.clone().addScaledVector(Bi,e()-.3).applyAxisAngle(Bi,Math.sin(r*315)*.34).normalize(),a=Bi.clone().cross(c).normalize(),l=c.clone().cross(a),h=s.clone().addScaledVector(c,r*1.61),u=Bn(h,.17,.5),f=e()*Math.PI,o=Bn(h.clone().addScaledVector(c,r*.27),.24,.5),d=p=>Bn(h.clone().addScaledVector(c,r*.13).addScaledVector(a,r*.226*Math.cos(p)).addScaledVector(l,r*.226*Math.sin(p)),.31,.2);n(Bn(s.clone().addScaledVector(a,-.006),0,0),Bn(s.clone().addScaledVector(a,.006),0,1),u,i);for(let p=0;p<5;p++){let m=f+p*Math.PI*.4,g=a.clone().multiplyScalar(Math.cos(m)).addScaledVector(l,Math.sin(m)),x=r*(1+.11*Math.sin(2*m)),b=r*(.39+.18*Math.sin(m)),_=g.clone().cross(c).multiplyScalar(r*.415),v=h.clone().addScaledVector(g,x*.55).addScaledVector(c,b),y=Bn(v.clone().sub(_),.6,0),M=Bn(v.clone().add(_),.6,1),T=Bn(v.addScaledVector(c,-.17*r),.5,.5),S=h.clone().addScaledVector(g,x*.85).addScaledVector(c,b*1.12);n(u,y,T,i),n(u,T,M,i);let w=Bn(S.clone().addScaledVector(_,-.74),.91,.11),E=Bn(S.clone().addScaledVector(_,.78),.91,.89),R=Bn(S.addScaledVector(g,x*.16).addScaledVector(c,-r*.14),1,.5);n(y,w,T,i),n(T,w,R,i),n(T,R,E,i),n(T,E,M,i);let A=d(m-Math.PI*.2),C=d(m+Math.PI*.2);n(u,A,C,i),n(o,A,C,i);let P=h.clone().addScaledVector(g,r*.135).addScaledVector(c,r*.34);n(A,o,Bn(P,.23,1),i)}}function U0(s,t,e){let n=0;return s.map(({joints:i,prop:r,root:c,priority:a,phase:l},h)=>{let u=Math.floor(l*4294967296),f=()=>(u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296),o=t?3:c?8:4,d=i.map((y,M)=>(c?.0114:.0042)*Math.sqrt(y.mass)*(.8+.36*l)*(M?y.children.length?1:.21:.34)),p=i.map((y,M)=>{let T=c?8e-4+.46*d[M]:.002+.66*d[M];return y.p.clone().addScaledVector(y.n,M?T+y.lift:-1.13*d[M])}),m=i.map((y,M)=>{let T=y.children[0]??M,S=y.parent<0?M:y.parent;return p[T].clone().sub(p[S]).normalize()}),g=i.map((y,M)=>{let T=c?6.28*l+.21*y.depth:void 0;return ls(p[M],m[M],y.n,d[M],o,T)}),x=[],b=0;for(let y=1;y<i.length;y++){let M=i[y];b=Math.max(b,M.depth);let T=M.parent,S=i[T].children[1]===y,w=M.depth-1|M.gate<<5;S&&x.push(w|M.mass<<11);let E=(F,N=w)=>(k,X,O,j,$=j,it=j)=>{e(k.p,X.p,O.p,F+h/Xo,[k.code|N,X.code|N,O.code|N],j,$,it),n+=3},R=p[y],A=p[T],C=S?ls(A,R.clone().sub(A).normalize(),i[T].n,Math.min(d[T],d[y]*1.13),o):g[T],P=E(c?23:20),I=c&&!t&&!S&&T?Rm(A,R,m[T],m[y],M.n,.5*(d[T]+d[y]),6.28*l+.21*(M.depth-.5)):void 0;if(I&&Or(C,I,P),Or(I??C,g[y],P,C),M.hold&&Cm(M,R,d[y],E(23,w+1+(M.gate?32:0))),c)continue;let L=y%2?1:-1;N0(R,M,L,f,t,E(21)),!t&&(M.children.length===0||f()<.42)&&N0(R,M,-L,f,!1,E(21)),!M.children.length&&!t&&Dm(R,M.n,f,E(22))}let{p:_,n:v}=i[0];return{x:_.x,y:_.y,z:_.z,nx:v.x,ny:v.y,nz:v.z,prop:r,root:c,priority:a,phase:l,depth:b,forks:Uint16Array.from(x),end:n}})}var B0=[],Dc=1/Math.hypot(.45,.85);function Fm(s){return B0[s]??=Array.from({length:s},(t,e)=>{let n=e+1===s,i=(e+1)/s,r=Math.round(24*i)<<18,c=n?0:Math.sin(Math.PI*i)**.74*(s>4&&e%2?.78:1),a=n?0:Math.min(1,.092*(1-i)+1.07*Math.sin(Math.PI*i));return{breadth:c,envelope:a,left:r,right:r+((n?1:2)<<16)}}),B0[s]}function O0(s,t){let e=[0,0,0];function n(r,c,a,l,h,u,f,o=.2,d=3,p=!1){let m=Math.cos(c),g=Math.sin(c),x=u<10,b=u>=10&&u<11&&d===3,_=p?m*.38-g*.23:m*.56-g*.29,v=(C,P)=>{let I=a*C*(x?.39+.61*C:1),L=P*h+(p?.033*a*(m-g)*C*C:0);return[r[0]+I*m-g*L,r[1]+l*C+o*C*(1-C)+L*_*C,r[2]+I*g+m*L]},y=[m*.45*Dc,.85*Dc,g*.45*Dc],M=p?((Math.round(c*(32/Math.PI))&63)<<10)+Math.max(1,Math.min(31,Math.round(16+15*l/a))):Math.round(f*32768),T=p?.092:b?.84:x?.52:.12,S=Fm(d),w=v(0,-T),E=v(0,T),R=p?M+(Math.round(h*T*500)<<5):M,A=R+(2<<16);for(let C=0;C<d;C++){let P=(C+1)/d,{breadth:I,envelope:L,left:F,right:N}=S[C],k=p?L:I,X=v(P,k);e[0]=R,e[1]=A;let O=p?M+(Math.round(h*k*500)<<5):M;if(e[2]=O+N,s(w,E,X,u,e,y),!k)break;let j=v(P,-k);e[1]=O+N,e[2]=O+F,s(w,X,j,u,e,y),w=j,E=X,R=O+F,A=O+N}}function i(r,c,a,l,h,u){let f=l>=11?t?4:7:t?3:4,o=(3<<16)+Math.round(.87*32768),d=(24<<18)+o,p=[o,d,o],m=[d,d,o],g=b=>{let _=a*(1-.68*b);return Array.from({length:f},(v,y)=>{let M=2*Math.PI*y/f;return[r[0]+_*Math.cos(M),r[1]+c*b,r[2]+_*Math.sin(M)]})},x=g(0);for(let b=u>0?0:1;b<=h;b++){let _=g(u+b/h*(1-u));for(let v=0;v<f;v++){let y=(v+1)%f;s(x[v],_[v],x[y],l,p,r),s(_[v],_[y],x[y],l,m,r)}x=_}}return{blade:n,stem:i}}var Nm={"Regular hemp":{height:1.55,scatter:.83,start:.2,reach:.32,branches:4,crown:.62,width:.031,length:.35,flower:.15,radius:.052,leaf:[.95,1.04,1.03],plum:0,frost:.61},"Low screen of green":{height:.68,scatter:.08,start:.26,reach:.55,branches:6,crown:.97,width:.031,length:.31,flower:.16,radius:.066,leaf:[.87,1.03,.8],plum:.04,frost:.82},"Tall stand":{height:2.77,scatter:.95,start:.38,reach:.26,branches:4,crown:.65,width:.03,length:.41,flower:.22,radius:.058,leaf:[1.23,1.05,.85],plum:0,frost:.72},"Northern Lights":{height:1.32,scatter:.48,start:.19,reach:.39,branches:5,crown:.69,width:.035,length:.37,flower:.245,radius:.081,leaf:[.61,.77,1.5],plum:.43,frost:1.31},Indica:{height:.99,scatter:.36,start:.14,reach:.42,branches:6,crown:.73,width:.043,length:.34,flower:.185,radius:.085,leaf:[.54,.76,1.2],plum:.19,frost:1},Sativa:{height:1.98,scatter:.73,start:.22,reach:.34,branches:5,crown:.56,width:.026,length:.43,flower:.285,radius:.058,leaf:[1.29,1.08,.85],plum:.035,frost:.88}};var zr=Math.PI*2,Fc=2.399963,z0=s=>Array.from({length:s},(t,e)=>{let n=zr*e/s;return{theta:n,c:Math.cos(n),s:Math.sin(n)}}),km={3:z0(3),6:z0(6)},Ae=(s,t,e,n)=>[s[0]+Math.cos(t)*e,s[1]+n,s[2]+Math.sin(t)*e];function V0(s,t,e,n,i,r,c,a){let l=[0,0,0],h=(y,M)=>1<<23|M<<21|64+Math.round((y[0]-s[0])*288)<<14|35+Math.round((y[1]-s[1])*240)<<7|64+Math.round((y[2]-s[2])*288);function u(y,M,T,S=0,w=S,E=w){l[0]=h(y,S),l[1]=h(M,w),l[2]=h(T,E),a(y,M,T,t,l)}let f=e*(.995+.063*Math.cos(3*i)),o=y=>Ae(s,i+.49*Math.sin(y*8.1+i),n*y*y*.31,y*f),d=c?r?6:4:r?12:6,p=c?5:r?15:8,m=[],g=[];for(let y=0;y<=p;y++){let M=y/p,T=o(M),S=n*Math.sin(Math.PI*M)**.51*(.91-.36*M+.055*Math.sin(18*M+i)+.033*Math.sin(32*M-i)),w=[],E=[];for(let R=0;R<d;R++){let A=i+zr*(R+.36*y+.136*Math.sin(y*4.72+R*1.92))/d,C=.093*Math.cos(1.98*A+8*M)+.062*Math.sin(A*3.34+y*1.13),P=(y+2*R)%3===0,I=(.24*Math.sin(7.1*A+y)+(P?.15:-.04))*f/p,L=y===0||y===p?T:Ae(T,A,S*((P?1.07:.9)+C),I);w.push(L),E.push(y===p?1:+(y>0&&(c&&P||C>.13)))}if(y)for(let R=0;R<d;R++){let A=(R+1)%d;if(!c&&y>1&&y<p&&(y+2*R)%3===0){let C=i+zr*(R+.36*y+.21*Math.sin(1.97*R+y))/d,P=Ae(w[R],C,n*(.117+.058*Math.cos(5*C)),f*.015);u(m[R],m[A],P,g[R],g[A],1),u(m[A],w[R],P,g[A],E[R],1),u(w[R],m[R],P,E[R],g[R],1);let I=(.012+.097*n)*(1.08-.2*M);_(P,C,I,y%2?-1:1),r&&R<3&&y%2===0&&_(P,C,I*.78,-1)}else y>1&&u(m[R],m[A],w[R],g[R],g[A],E[R]);y<p&&u(m[A],w[A],w[R],g[A],E[A],E[R])}m=w,g=E}function x(y,M,T){let S=(A,C)=>2*Math.round((A-C)*.5)+C,w=S(64+(y[0]-s[0])*288,T),E=S(35+(y[1]-s[1])*240,M>>1),R=S(64+(y[2]-s[2])*288,M&1);return 7<<21|w<<14|E<<7|R}function b(y,M,T){let S=(.143+.031*Math.sin(2.6*M))*(1-T*.48),w=.13+.32*Math.cos(2.45*M)+.73*T,E=.12*Math.sin(M*6.1),R=M+.3*Math.sin(4*M),A=O=>Ae(y,M+(R-M)*O,S*O,S*(w+.48*(1-O))*O),C=A(1),P=A(c?.5:1/3),I=Ae(P,M-1.57,.158*S,-S*E),L=Ae(P,M+1.57,.158*S,S*E),F=x(y,0,0),N=x(I,1,0),k=x(L,1,1),X=x(C,3,0);if(a(y,I,L,t,[F,N,k]),c)a(I,C,L,t,[N,X,k]);else{let O=A(.6666666666666666),j=Ae(O,R-1.57,.131*S,-.34*S*E),$=Ae(O,R+1.57,.131*S,.34*S*E),it=x(j,2,0),st=x($,2,1);a(I,j,L,t,[N,it,k]),a(L,j,$,t,[k,it,st]),a(j,C,$,t,[it,X,st])}}function _(y,M,T,S){let w=M+S*(.64+.52*Math.sin(2.3*M)),E=T*(.84+.31*Math.sin(M*6.13+S)),R=.6*Math.cos(2.9*M),A=Ae(y,w,E*.56,E*.6),C=Ae(A,w+S*.91,E*.57,E*(.46+R)),P=w+Math.PI/2,I=Ae(y,P,.0023,0),L=Ae(A,P+S*.54,.00141,37e-5);u(y,I,L,2),u(y,L,A,2),u(A,L,C,2)}let v=c?3:r?22:7;for(let y=0;y<v;y++){let M=i+Fc*y+.19*Math.sin(7.1*y+i),T=(y+.3)*.912/v;b(o(T),M,T)}}function H0(s,t,e,n,i,r,c,a){let l=Nm[s],h=l.height+(n-1.42)*l.scatter,u=i()*zr,f=s==="Low screen of green",o=8;function d(b,_,v,y){let M=b[0]===t,T=y===void 0?.74:.36,S=[],w=[];for(let E=0;E<b.length;E++){let R=E/(b.length-1),A=b[Math.max(0,E-1)],C=b[Math.min(E+1,b.length-1)],P=C[0]-A[0],I=C[1]-A[1],L=C[2]-A[2],F=y===void 0?0:I/Math.hypot(P,L),N=M&&E===1,k=_*(M&&E===2?1.08:1-T*R),X=M&&E<2?16:21,O=Math.round(24*R)<<18|3<<16|X,j=[],$=km[v].map(({theta:it,c:st,s:pt},Nt)=>{if(y!==void 0){if(E)j.push(w[Nt]|O);else{let ie=y+Math.atan2(st,-pt*F),ce=16+Math.round(15*pt/Math.sqrt(1+pt*pt*F*F));j.push(O|(Math.round(64*ie/zr)&63)<<10|ce<<5)}return Ae(b[E],y+Math.PI/2,k*st,k*pt)}let Xt=N?.48:-(st*P+pt*L)/Math.max(1e-4,I),pe=16+Math.round(15*Xt/Math.sqrt(1+Xt*Xt));if(j.push(O|Math.round(64*Nt/v)<<10|pe<<5),N){let ie=Math.cos(3*it+u)+.37*Math.sin(it+u);return Ae(b[E],it,_*(1.86+.62*ie),-.008*ie)}return Ae(b[E],it,k,0)});if(E)for(let it=0;it<v;it++){let st=(it+1)%v;r(S[it],$[it],S[st],e,[w[it],j[it],w[st]]),r($[it],$[st],S[st],e,[j[it],j[st],w[st]])}S=$,w=j}}function p(b,_,v,y){let M=l.length*(1.21-.32*v)*(y?.91:v>.83?.83:1)*(1+.08*Math.sin(_*2.46)),T=M*(.57+.08*Math.cos(_*4.1)),S=(.16+.16*v+.18*Math.sin(_*3.21))*T,w=Ae(b,_,T,S),E=s==="Sativa"||s==="Tall stand",R=a&&v>=.6?1:a||y?2:E&&v<.67?4:3,A=(f?-.23:-.44)+.48*v+.16*Math.sin(9.5*_),C=.29*Math.sin(2*_),P=.402+1.51*l.width/l.length;d([b,w],.0049,3,_);for(let I=-R;I<=R;I++){let L=Math.abs(I)/R,F=(1-.63*L**1.49)*(1+.034*Math.sin(13*_+I*3.9)),N=M*F,k=I*(P+.051*L+.018*Math.sin(I+_)),X=a||y||L===1?4:I===0?8:6,O=A*Math.cos(k)+C*Math.sin(k)-.11*L,j=l.width*F**.79*(y||v>=.83?.82:1),$=_+k,it=.6+.16*Math.sin(2*$);c(w,$,N,N*O,j,e,1,it*N,X,!0)}}let m=[t];for(let b=0;b<o;b++){let _=b/(o-1),v=l.start+(1-l.start)*_,y=Ae(t,u+_*1.5,v*v*.057,v*h);m.push(y)}let g=[t[0],t[1]+.075,t[2]],x=[t[0],t[1]+Math.min(.124,h*l.start*.84),t[2]];d([t,g,x,...m.slice(1)],.016,a?3:6);for(let b=0;b<o;b++)p(m[b+1],u+Fc*b,b/o,!1);p(m[o],u+.94,.76,!0),p(m[o-1],u-1.42,.69,!0),V0(m[o],e,l.flower,l.radius,u,!0,a,r);for(let b=0;b<l.branches;b++){let _=b/l.branches,v=u+1.26+Fc*b,y=m[1+Math.floor(_*5)],M=l.reach*(1+.18*Math.sin(v*2.72))*(f?1:1-.4*_),T=l.crown+(1-l.crown)*_+(i()-.5)*.09,S=t[1]+h*T-y[1],w=[y,Ae(y,v,M*.49,S*.21),Ae(y,v+.07,M*.85,S*.59),Ae(y,v+.12,M,S)];d(w,.008,3),!a&&(b%2===0||l.branches<6)&&p(w[1],v-.57,.44,!0),!a&&l.branches===4&&p(w[2],v+2.13,.64,!0),a||p(w[2],v+.49,.66,!0),p(w[3],v-.28,.86,!0);let E=f?.96:.7+.18*_;V0(w[3],e,l.flower*E,l.radius*E,v,!1,a,r)}}function G0(s,t,e){let n=s.waterfallShape==="Multnomah";if(!n&&s.waterfallShape!=="Latourell")return;let i=-.72,{cos:r,sin:c,PI:a}=Math;function l(o,d,p,m,g,x=0){t(o,d,p,x,g),t(o,p,m,x,g)}function h(o,d,p,m,g){let x=e?3:9,b=(_,v)=>{let y=_/x,M=v%6*a/3+.18*r(g),T=m*(1+.07*c(g+_*5)+.05*c(M*2+g));return[o+T*r(M)+.036*c(g+y*5)+.06*(o-i)*y,-.7+y*(p+.7)+.034*c(M+g),d+T*c(M)+.052*c(y*7+g)]};for(let _=0;_<6;_++){for(let v=0;v<x;v++)l(b(v,_),b(v+1,_),b(v+1,_+1),b(v,_+1),.84+.16*r(g+v*.8));t(b(x,_+1),b(x,_),[o+.06*(o-i),p,d],0,1.12)}}for(let o=-18;o<=18;o++){let d=o*.26,p=Math.min(1,Math.max(0,Math.abs(d)-.69)),m=c(o*52.8),g=6.1+.18*m+p*(1.16+.98*r(o*.93));if(h(i+d,-3+.23*c(d*3.7),g,.21,o*11.4),!n){let x=.44+.23*m+p*(2.53+1.59*r(d*2.17));h(i+d,-2.58+.13*m,x,.22,o*3.47)}}if(!n)return;for(let o=-10;o<=10;o++){let d=o*.32,p=Math.min(1,Math.max(0,(Math.abs(d)-.94)/.82)),m=1.48+p*(1+.48*r(o*2));for(let g=0;g<3;g++)h(i+d,-2.67+g*.48+p*.24,m,.36,o*7+g);p>.45&&h(i+d,-.78,m+.13,.45,o)}function u(o,d,p,m,g,x,b=0){let _=[i+o,p,g],v=[i+d,p+b,g],y=[i+d,m+b,g],M=[i+o,m,g],T=([S,w])=>[S,w,g-x];l(_,v,y,M,1.46,6),l(T(M),T(y),T(v),T(_),1.33,6);for(let[S,w]of[[_,M],[M,y],[y,v],[v,_]])l(S,w,T(w),T(S),1.33,6)}let f=o=>2.24-.26*o*o;for(let o=-20;o<20;o++){let d=o/10;u(d,d+.1,f(d),f(d)+.14,-.46,.38,f(d+.1)-f(d))}u(-2.92,2.92,2.38,2.48,-.44,.42);for(let o of[-.44,-.81]){u(-2.92,2.92,2.67,2.71,o,.05);for(let d=-13;d<=13;d++){let p=d*.216;u(p-.019,p+.019,2.48,2.68,o,.05),d%2===0&&Math.abs(d)<10&&u(p-.036,p+.036,f(p)+.09,2.39,o-.03,.06)}}}var{sin:on,cos:An,PI:W0}=Math;function X0(s,t,e){let n=s.region==="Cavern",i=s.shelter==="Deep cave"||n&&s.shelter==="Landscape",r=i||s.shelter==="Rock shelter";if(!n&&!r)return;function c(o,d,p,m){let g=Array.from({length:o+1},(x,b)=>p(b/o,0));for(let x=1;x<=d;x++){let b=g.map((_,v)=>p(v/o,x/d));for(let _=0;_<o;_++)t(g[_],b[_],g[_+1],6,m),t(g[_+1],b[_],b[_+1],6,m);g=b}}if(n){let o=e?54:104,d=e?42:82,p=(m,g,x)=>{let b=W0*m,_=-4.4+g*14.1+on(b*5.4)*.51+An(b*13+g*8)*.11,v=.42*An(9*b+.21*_)+.19*on(b*24+_*.77)+.09*An(41*b-1.8*_),y=.43*on(_*1.47+4*b)+.18*An(_*2.62-11*b)+.09*on(_*4.3+29*b),M=v+y,T=6.74+.45*on(g*7)+M*.61+x*2.5,S=9.25*s.caveHeight+1.24+.49*An(8*g)+M+.23*on(13*g+6*b)+x*2.5;return[-.52+An(b)*T+.21*on(_),-1.55+on(b)*S,_]};c(o,d,(m,g)=>p(m,g,0),.77),c(o,d,(m,g)=>p(1-m,g,1),.86),c(o,5,(m,g)=>p(1-m,0,g),.7),c(o,5,(m,g)=>p(m,1,g),.79)}if(!r)return;let{x:a,y:l,z:h}=Be,u=(o,d)=>{let p=2*d-1,m=W0*(o-.5),g=Math.sqrt(Math.max(0,1-p*p)),b=(i?2.36:2.03)*g*(1+.036*An(18*d)+.033*on(34*d)),_=a-2.94+.14*An(9*d),v=.09*on(21*d+4*m)+.065*An(47*d-9*m)+.034*on(67*d+3*m),y=1.59+b+v,M=3.77+.35*(s.caveHeight-1)+.18*An(7*d)+v,T=on(m)*(.65+.08*An(d*33))-.63*Math.min(0,on(m))**2*(1-g),S=1-An(m);return[_+An(m)*y,l+M+T+S*(on(m)>0?2.65:-1.75),h-.45+p*(i?2.26:1.96)]},f=e?22:44;c(f,e?30:64,(o,d)=>u(1-o,d),.74);for(let o of[0,1]){let d=[a-2.94,l+3.28,h-.45+(2*o-1)*(i?2.26:1.96)];for(let p=0;p<f;p++)t(d,u((p+o)/f,o),u((p+1-o)/f,o),6,.73)}}var q0=101325,Um=Bt({gasPressure:[q0,"Air pressure",.01,q0,.01,"Pa","Reduce the air around the waterfall. Spray flies farther, wind pushes less and fine water films can freeze. The Moon sky, gravity and pool temperature have their own controls."],jetTemp:[14,"Water at the lip",0,50,.5,"\xB0C","Set how warm the water enters the fall. A warmer surface evaporates faster but has farther to cool before ice forms. Independent of bath temperature."],skinDepth:[1,"Exposed film",.1,20,.01,"mm","Set the water depth exchanging heat at the surface. Fine droplets and thin edges have less heat to lose and turn white first. This leaves the depth of the core alone."],escapeRate:[6,"Vapour escape",0,100,.1,"%","Set the fraction of the ideal evaporation flux that escapes. Zero keeps the surface liquid and preserves the air drag determined by pressure."]}),ow={"Sea level":Um.defaults,"High pass":{gasPressure:54e3,jetTemp:4,skinDepth:1.6,escapeRate:6},"Thin air":{gasPressure:780,jetTemp:37,skinDepth:.4,escapeRate:12},"Freezing mist":{gasPressure:210,jetTemp:8,skinDepth:.23,escapeRate:4},"Lunar spray":{gasPressure:.01,jetTemp:14,skinDepth:.8,escapeRate:6}};var Bm=2501e3,Om=333500;var aw=Bm/Om;var Ks=6.4;var pw=Bt({jetBulk:[1,"Curtain depth",0,2.4,.01,"\xD7","Build actual depth behind the rolling lip and the falling water. The flow sets the core size. Zero flattens the cross-section."],jetToe:[1,"Impact fan",0,2.4,.01,"\xD7","Spread the last part of the falling water into uneven sheets and aerated fingers over the impact."],jetSun:[1,"Sunlit spray",0,3,.01,"\xD7","Catch the sun through droplets and mist. Brightest when looking toward the light through the falls."],jetLaunch:[0,"Critical flow",0,100,1,"%","Blend lip projection toward the launch speed of a rectangular critical flow. Narrower outlets project farther. Lip projection still trims the result."],jetTransport:[.89,"Pulse definition",0,1,.01,"","Keep short surges distinct on their way to the pool. Zero diffuses a pulse into its neighbours."],jetFeed:[.66,"Sheet contraction",0,1,.01,"","Use discharge and local speed to thin the liquid core as it accelerates. Water thickness trims the optical path."],jetAir:[24,"Air spread",0,90,1,"mm/m","Grow the aerated layer on each side of the clear core per metre of fall. Viscosity and surface tension resist breakup."],jetRibs:[.68,"Lip channels",0,1.6,.01,"\xD7","Divide the feed into smooth fast and slow lanes where it clears the sill. Zero makes a level glass edge."],jetFold:[.66,"Crest relief",0,1.5,.01,"\xD7","Round the cross-section of the rolling lip. Stronger relief exposes distinct ridges in grazing light."],jetTear:[.77,"Frayed edges",0,1.5,.01,"\xD7","Pull out fine strands from the margins. Thinner, more aerated jets split first."],jetGlint:[.73,"Surface facets",0,1.5,.01,"\xD7","Light the measured slope of the sheet together with its smaller ripples. Best seen from the side."],jetScatter:[.78,"Backlit foam",0,2,.01,"\xD7","Catch directional light in pockets of entrained air. Turn toward the sun to see the bright edges."],jetGranules:[.74,"Bubble detail",0,1.8,.01,"\xD7","Resolve small clusters of bubbles inside the whitewater. Distant clusters blend to prevent sparkle."],jetDrag:[1,"Spray drag",0,3,.01,"\xD7","Air slows the smallest droplets first. At zero every rebound follows a free ballistic arc."],jetTail:[.58,"Spray trails",0,2,.01,"\xD7","Stretch falling and rebounding droplets along their path. The exposure is shortest at the top of each arc."],jetVeil:[.81,"Impact veil",0,2,.01,"\xD7","Split impact mist into rising, curling banks of vapour. Mist density controls the overall amount."]});var ta=-.72,Nc=9.65,Vr=11.61,Y0=s=>7.6*s.stackHeight,ea=s=>s?8.35:7.55,kc=s=>[[4.09,7.47,-2.28,1],[6.26,6.53,-3.14,.72],[2.4,ea(s)-.33,-3.49,.64]],na=s=>[{pitch:1.38,bottom:s?8.6:7.92,top:10.56,z:-7.6,bays:9},{pitch:1.26,bottom:10.78,top:11.97,z:-9.55,bays:7},{pitch:1.07,bottom:6.74,top:8.94,z:-7.74,bays:5}],Z0=s=>[ea(s),...na(s).flatMap(({pitch:t,bottom:e,top:n,z:i})=>[t,e+.28,n-.26,i]),...kc(s).flat()],yw=Z0(!0),bw=Z0(!1);var En=1,Jt=2,Ut=3,Uc=4,zm=5,ia=6,j0=7,J0=8,Pn=9,Bc=10,$s=11,K0=12,On=13,Vm=14,Hm=15,Gm=16,Q0=na(!1)[2].top+.22;function $0(s,t){return{x:ta+s*(Nc+1.71),post:ta+s*9.115,z:-9.23-t*.91,high:10.75+.08*t,low:Q0+1.16}}function Oc(s,t){let e=-s.depth-.4,n=Ks-(s.riverEnabled?.15:.01),i=ta,[r,c,a]=na(s.riverEnabled);function l(v,y,M,T,S,w=6){t(v,y,M,w,S),t(v,M,T,w,S)}function h(v,y,M,T,S,w,E,R=T,A=E){let C=[v-y,S,R],P=[v+y,S,R],I=[v+y,S,M],L=[v-y,S,M],F=[v-y,w,T],N=[v+y,w,T],k=[v+y,w,M],X=[v-y,w,M],O=S===e?4:6;l(C,P,N,F,E,O),l(P,I,k,N,E,O),l(I,L,X,k,E,O),l(L,C,F,X,E,O),l(F,N,k,X,A,O),S!==e&&l(C,L,I,P,E)}function u(v,y,M,T,S){for(let w of[.18,.44])h(v,y,M-.02,M+.02,T+w,T+w+.04,Ut);for(let w=0;w<=S;w++)h(v-y+2*y*w/S,.023,M-.025,M+.025,T,T+.48,Ut)}function f(v,y,M,T,S=12,w="y"){function E(R,[A,C]){let P=2*R*Math.PI/S,I=C*Math.cos(P),L=C*Math.sin(P);return w==="y"?[v+I,y+A,M+L]:[v+A,y-I,M+L]}for(let[R,A]of T.entries()){let C=T[R+1];if(!C)break;let P=A[2],I=E(0,A),L=E(0,C);for(let F=1;F<=S;F++){let N=E(F,C),k=E(F,A);A[1]===0?t(I,L,N,6,P):C[1]===0?t(I,L,k,6,P):l(I,L,N,k,P),I=k,L=N}}}function o(v,y,M,T,S,w,E){let R=(A,C,P)=>[v+w*Math.cos(A*Math.PI/6),C,P+w*Math.sin(A*Math.PI/6)];for(let A=0;A<12;A++)l(R(A,y,T),R(A,M,S),R(A+1,M,S),R(A+1,y,T),E)}function d(v){let{x:y,post:M}=$0(v,0),T=Q0;h(y,.39,-11.48,-8.79,T,T+.39,Ut),h(y,.45,-11.54,-8.73,T+.39,T+.46,Pn);for(let S=0;S<3;S++){let{z:w,high:E,low:R}=$0(v,S);h(M,.29,w-.087,w+.087,E-.13,E+.05,Ut),o(y,T+.46,R,w,w,.065,Ut);for(let A=0;A<4;A++){let C=T+.5+A*.14;f(y,C,w,[[0,.054,Jt],[0,.133,Jt],[.035,.133,Jt],[.085,.056,Jt]],6)}h(y,.091,w-.083,w+.083,R-.077,R+.044,Pn)}}h(i,4.08,-11,s.riverEnabled?-3.38:-3.26,e,n,Jt);for(let v of[-1,1]){let y=i+v*4.09;h(y,.51,-9,-2.86,e,7.78,Jt,-1.71),h(y,.59,-8.8,-2.79,7.78,7.99,Jt),h(y,.41,-5.1,-3.06,7.99,8.38,Ut),h(y,.47,-5.18,-3,8.38,8.46,Pn,-3,$s);for(let T of[-1,1])h(y+T*.38,.046,-3.05,-2.796,e,7.78,Ut,-1.65),h(y+T*.38,.075,-3.13,-2.74,7.6,7.78,Jt);let M=i+v*6.26;h(M,1.67,-12,-3.94,e,6.92,Jt,-2.26),h(M,1.72,-9.8,-3.81,6.92,7.12,Jt),u(M,1.63,-3.92,7.12,6);for(let T=0;T<3;T++)h(M+(T-1)*1.02,.125,-4.1,-3.67,e,6.92,Jt,-1.92);for(let T of[-1,1]){let S=M+T*.51,w=E=>-3.58+1.69*(6.92-E)/(6.92-e);o(S,e,6.89,w(e),w(6.89),.192,Ut);for(let E=.52;E<6.9;E+=1.5)h(S,.235,-3.98,w(E),E-.04,E+.04,Ut),f(S,E,w(E),[[-.05,.17,Ut],[-.05,.224,Pn],[.05,.224,Ut],[.05,.17,Ut]]);h(S,.24,-4.06,-3.33,6.81,6.99,Ut)}for(let[T,S,w,E]of kc(s.riverEnabled)){let R=i+v*T;h(R,.038,w-.76,w+.034,S+.14*E,S+.19*E,Ut),f(R,S,w,[[-.08*E,0,j0],[-.06*E,.087*E,j0],[.04*E,.1*E,Jt],[.04*E,.193*E,Ut],[.077*E,.193*E,Ut],[.16*E,.053*E,Ut],[.16*E,0,Ut]])}}let p=ea(s.riverEnabled);for(let v=-1;v<=1;v++){let y=i+v*2.4;h(y,1.18,-4.57,-4.15,p-.52,p,ia);for(let M of[-.52,-.063])h(y,1.19,-4.23,-3.87,p+M,p+M+.063,Ut);for(let M=0;M<6;M++){let T=y-1.14+.38*(M+M%2),S=T+(M%2?-.38:.38),w=p-.46,E=p-.06;l([T-.04,w,-3.92],[T+.04,w,-3.92],[S+.04,E,-3.92],[S-.04,E,-3.92],Pn);for(let R of[-1,1]){let A=T+R*.04,C=S+R*.04,P=R===-1?-4.15:-3.92,I=R===-1?-3.92:-4.15;l([A,w,P],[A,w,I],[C,E,I],[C,E,P],Ut)}(M%2===0||M===5)&&h(T,.072,-3.96,-3.88,w-.025,w+.051,Ut),M%2===0&&h(S,.072,-3.96,-3.88,E-.051,E+.025,Ut)}h(y,.518,-4.6,-3.9,p+.25,p+.343,Ut);for(let M of[-.394,.394])h(y+M,.079,-4.396,-4.1,p+.343,p+.703,Ut,-3.999),h(y+M,.088,-4.41,-4.091,p+.703,p+.735,Pn);f(y,p+.583,-4.25,[[-.534,0,Pn],[-.534,.072,Ut],[-.301,.072,Ut],[-.301,.223,Pn],[-.254,.223,Ut],[-.254,.145,Hm],[.254,.145,Ut],[.254,.223,Pn],[.301,.223,Ut],[.301,.072,Ut],[.534,.072,Pn],[.534,0,Pn]],12,"x")}for(let v of[-1,1])h(i+v*1.2,.11,-8.8,-3.89,n,p,Jt);h(i,4.59,-9,-3.55,p,p+.25,Jt),u(i,3.62,-3.62,p+.25,13);function m(v,y,M,T,S){let w=S.pitch*.5-.18,E=S.bottom+.28,R=S.top-.26,A=Math.min(.255,(R-E)*.17),C=R-A,P=(N,k,X)=>[v+T*N+M*X,k,y-M*N+T*X];for(let N of[-1,1]){let k=N*w,X=N*(w+.047),O=Math.min(k,X),j=Math.max(k,X),$=N===1?.035:-.07,it=N===1?-.07:.035;l(P(k,E,$),P(k,C,$),P(k,C,it),P(k,E,it),Ut),l(P(O,E,.035),P(j,E,.035),P(j,C,.035),P(O,C,.035),Ut)}let I=S===c?6:S===a?8:10,L=P(0,E,-.069);t(L,P(w,E,-.069),P(w,C,-.069),6,Uc),t(L,P(-w,C,-.069),P(-w,E,-.069),6,Uc);for(let N=0;N<I;N++){let k=2*N/I-1,X=2*(N+1)/I-1,O=w*k,j=w*X,$=R-A*k*k,it=R-A*X*X;t(L,P(j,it,-.069),P(O,$,-.069),6,Uc),l(P(O,$,-.07),P(j,it,-.07),P(j,it,.04),P(O,$,.04),Ut),l(P(O,$,.04),P(j,it,.04),P(j,it+.046,.04),P(O,$+.046,.04),Ut);let st=k>=-.25&&X<=.25,pt=st?.17:.114;l(P(O,$+.046,.04),P(j,it+.046,.04),P(j,it+pt,.04),P(O,$+pt,.04),st?Jt:En),l(P(O,$+pt,.04),P(j,it+pt,.04),P(j,it+pt,-.1),P(O,$+pt,-.1),En)}let F=w+.093;l(P(-F,E,.183),P(F,E,.183),P(F,E,-.1),P(-F,E,-.1),Jt),l(P(-F,E-.09,.17),P(F,E-.09,.17),P(F,E,.183),P(-F,E,.183),Jt),l(P(-F,E-.09,-.1),P(F,E-.09,-.1),P(F,E-.09,.17),P(-F,E-.09,.17),Jt),l(P(F,E-.09,.17),P(F,E-.09,-.1),P(F,E,-.1),P(F,E,.183),Jt),l(P(-F,E-.09,-.1),P(-F,E-.09,.17),P(-F,E,.183),P(-F,E,-.1),Jt)}function g(v,y,M=0){let{bays:T,pitch:S,z:w,bottom:E,top:R}=y,A=T*S*.5;h(v,A,-18.5,w-.1,E,R,En),h(v,A+.11,-18.69,w+.16,E,E+.126,Jt),h(v,A+.14,-18.72,w+.216,R,R+.135,Jt),h(v,A+.167,-18.76,w+.257,R+.135,R+.22,Pn,w+.257,$s);for(let C=0;C<=T;C++){let P=v-A+C*S,I=C===0||C===T,L=I?.157:.122;if(h(P,L,w-.21,w+(I?.23:.112),E+.092,R,En),h(P,L+.015,w-.12,w+(I?.26:.14),R-.196,R-.083,Jt),C===T)break;m(P+S*.5,w,0,1,y),(y!==r||Math.abs(P+S*.5-i)<4)&&m(P+S*.5,-18.6,0,-1,y)}if(M)for(let C=-4;C<=4;C++)m(v+M*(A+.1),-13.16-C*S,M,0,y)}function x(v,y,M,T){let S=T+.644,w=T+.162;h(v,M+.09,y-.878,y+.878,T,w,$s);for(let E of[-1,1]){let R=v-M*E,A=v+M*E,C=y+E*.8;l([R,w,C],[A,w,C],[A,S,y],[R,S,y],Vm),t([A,w,C],[A,w,y-E*.8],[A,S,y],6,Ut)}h(v,M+.05,y-.065,y+.065,S-.039,S+.035,$s)}function b(v,y,M,T){h(v,1.365,y-1.365,y+1.365,e,11.19,En),h(v,1.546,y-1.546,y+1.546,11.19,11.262,Jt),h(v,1.267,y-1.267,y+1.267,11.262,11.524,En),h(v,1.315,y-1.315,y+1.315,11.524,Vr,$s);let S=(T?r.top:a.top)+.22;for(let E of[-1,1]){T&&h(v+E*.934,.118,y-1.484,y-1.296,-.25,S,En);for(let R of[-1,1])h(v+E*1.241,.25,y+R*1.241-.25,y+R*1.241+.25,S,T?11.07:10.784,En)}function w(E,R){let A=(C,P,I)=>[v+R*C+E*I,P,y-E*C+R*I];l(A(-1,S,1.377),A(1,S,1.377),A(1,11.19,1.377),A(-1,11.19,1.377),K0);for(let C=0;C<6;C++){let P=(C-2.5)*.4,I=C===0||C===5?.106:.067,L=A(P-I,S,1.552),F=A(P+I,S,1.552),N=A(P+I,11.19,1.474),k=A(P-I,11.19,1.474);l(L,F,N,k,En),l(F,A(P+I,S,1.357),A(P+I,11.19,1.357),N,En),l(A(P-I,S,1.357),L,k,A(P-I,11.19,1.357),En)}}w(0,T?-1:1),w(M,0),T||w(0,-1)}if(!s.riverEnabled){h(i,6.55,-18.6,-6.07,e,r.bottom,Ut);for(let v=-1;v<=1;v++)h(i+2.76*v,1.353,-18.676,-18.562,-.25,r.bottom-.22,Gm);for(let v of[-1.5,-.5,.5,1.5])h(i+2.76*v,.161,-19.065,-18.538,-.25,r.bottom-.22,Jt);h(i,4.337,-19.119,-18.55,r.bottom-.22,r.bottom,Jt)}g(i,r),g(i,c);let _=c.top+.22;for(let v=0;v<3;v++)x(i,-10.94-v*3.05,3.782,_);for(let v=0;v<3;v++){let y=_+.287*v,M=2.73-v*.695;h(i,M,-9.96,-9.353,y,y+.228,En),h(i,M+.044,-9.998,-9.312,y+.228,y+.287,$s)}h(i,1.112,-9.36,-9.296,_,_+.704,K0);for(let v of[-1,1])h(i+1.158*v,.066,-9.384,-9.266,_,_+.802,En);for(let v of[-1,1]){let y=i+v*Nc;h(y,2.7,-18.6,-7.7,e,a.bottom,Jt,-6.35);for(let M=0;M<3;M++)h(y+v*(M*1.07-.535),.11,-8.1,-7.56,e,a.bottom,Jt,-6.16);g(y,a,v);for(let M=0;M<3;M++)x(y,-12.93-M*2.208,1.917,a.top+.22);d(v);for(let M of[!1,!0]){let T=i+v*(M?5.61:7.54),S=M?-17.32:-10.24;b(T,S,v,M);let w=Y0(s),E=Vr+w;f(T,Vr,S,[[0,1.04,Jt],[.138,1.04,Pn],[.188,.942,On],[.37,.942,On],[.428,.982,On],[.49,.982,Jt],[.54,.81,zm],[w-.81,.575,On],[w-.735,.575,On],[w-.708,.622,On],[w-.644,.622,On],[w-.626,.58,On],[w-.385,.58,On],[w-.358,.622,On],[w-.294,.622,On],[w-.276,.58,On],[w,.58,Jt],[w,.47,ia],[w-1.2,.47,ia],[w-1.2,0,ia]],36);let R=Vr+.54,A=w-1.35,C=Math.round(A/.31),P=I=>S+.81+.108-.235*I;for(let I of[-1,1])o(T+I*.16,R,R+A,P(0),P(1),.021,Bc);for(let I=0;I<C;I++){let L=(I+.5)/C,F=R+A*L,N=P(L);if(h(T,.16,N-.015,N+.015,F-.014,F+.014,Bc),I%4===0||I===C-1)for(let k of[-1,1])h(T+k*.16,.023,N-.16,N,F-.031,F+.031,Bc)}for(let I of[-1,1]){let L=T+.33*v*I;h(L,.116,S+.54*I-.151,S+.54*I+.151,E-.427,E-.375,Ut),f(L,E-.38,S+.609*I,[[0,.101,Ut],[.037,.101,J0],[.169,.086,J0],[.19,.064,Ut],[.19,.093,Ut],[.222,0,Ut]],8)}}}}var Z=2*Math.PI,Qs=[0,0,0],zn=.82,Me=10,dt=11,mt=12,an=13,qt=14,nn=15,hs=16,sa=18,zc=19,nh=20;function us(s,[t,e,n],i,r){let c=Math.cos(i)*r,a=Math.sin(i)*r,l=([h,u,f])=>[t+c*h+a*f,e+r*u,n-a*h+c*f];return(h,u,f,o)=>s(l(h),l(u),l(f),o===zn?4:5.125,o)}function $n(s,t){return(e,n,i,r)=>s(e,n,i,t,r)}function ve(s,t,e,n,i,r){s(t,e,n,r),s(t,n,i,r)}var Ht=(s,t,e)=>[Math.sin(s)*t,e,Math.cos(s)*t],ue=(s,t,e)=>[Math.sin(s)*t,Math.cos(s)*t,e];function Mt(s,[t,e,n],i,r,c=0){let a=Math.cos(c),l=Math.sin(c);function h(u,[f,o]){let d=u*Z/r,p=o*Math.cos(d);return[t+o*Math.sin(d),e+f*a-p*l,n+f*l+p*a]}for(let[u,f]of i.entries()){let o=i[u+1];if(!o)break;let d=h(0,f),p=h(0,o);for(let m=1;m<=r;m++){let g=h(m,o),x=h(m,f);f[1]&&s(d,x,g,f[2]),o[1]&&s(d,g,p,f[2]),d=x,p=g}}}function Hr(s,t,e,n,i=12){let r=Array.from({length:i/2+1},(c,a)=>[-e*Math.cos(Z*a/i),a===0||a===i/2?0:e*Math.sin(Z*a/i),n]);Mt(s,t,r,i)}function z(s,[t,e,n],i,r,c,a,l=0,h=0){let u=Math.cos(l),f=Math.sin(l),o=Math.cos(h),d=Math.sin(h);function p(m,g){let x=m===0||m===3?-i:i,b=m<2?c:-c,_=u*x+f*g;return[t+o*_+d*b,e+u*g-f*x,n-d*_+o*b]}for(let m=0;m<4;m++){let g=(m+1)%4;ve(s,p(m,-r),p(g,-r),p(g,r),p(m,r),a)}ve(s,p(0,r),p(1,r),p(2,r),p(3,r),a),ve(s,p(3,-r),p(2,-r),p(1,-r),p(0,-r),a)}function th(s,t){return[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]]}function eh([s,t,e]){let n=1/Math.hypot(s,t,e);return[s*n,t*n,e*n]}function St(s,t,e,n,i,r=6){let c=eh([e[0]-t[0],e[1]-t[1],e[2]-t[2]]),a=eh(th(c,Math.abs(c[2])>.95?[1,0,0]:[0,0,1])),l=th(a,c);function h(u,f){let o=n*Math.cos(Z*f/r),d=n*Math.sin(Z*f/r);return[u[0]+o*a[0]+d*l[0],u[1]+o*a[1]+d*l[1],u[2]+o*a[2]+d*l[2]]}for(let u=0;u<r;u++)ve(s,h(t,u),h(e,u),h(e,u+1),h(t,u+1),i)}var Ke=0,re=6+9/256,nt=6+10/256,Ft=6+11/256,er=6+13/256,rh=6+14/256,Wm=6+15/256,cn=6+17/256,bi=6+18/256,Xm=6+19/256,tr=6+20/256,ih=6+21/256,oh=6+22/256,sh=6+23/256,_i=6+25/256,Oe=[-1,1];function Vc({face:s},t,e,n,i,r,c,a){let l=(u,f,o)=>[Math.sin(u)*f,t+Math.cos(u)*f,e+o],h=Math.PI/c;for(let u=0;u<c;u++){let f=u*2===c-1,o=u*h-Z/4,d=o+h,p=i*(f?.94:1),m=r*(f?1.052:1),g=n+(f?.138:.034*Math.sin(3*u)),x=.84+.11*Math.cos(u*3.62),b=[l(o,p,g),l(d,p,g),l(d,m,g),l(o,m,g)],_=[l(o,p,-n),l(d,p,-n),l(d,m,-n),l(o,m,-n)];s(...b,_i,x),s(_[3],_[2],_[1],_[0],re,x);for(let[w,E]of[[0,1],[1,2],[2,3],[3,0]])s(_[w],_[E],b[E],b[w],re,x*.76);let v=o+h*.076,y=d-h*.076,M=p+.067,T=m-.067,S=g+.054;s(l(v,M,S),l(y,M,S),l(y,T,S),l(v,T,S),f?Ft:a,x),s(l(v,M,g),l(y,M,g),l(y,M,S),l(v,M,S),nt),s(l(v,T,S),l(y,T,S),l(y,T,g),l(v,T,g),nt),s(l(v,M,g),l(v,M,S),l(v,T,S),l(v,T,g),nt),s(l(y,M,S),l(y,M,g),l(y,T,g),l(y,T,S),nt)}}function ah({face:s},t,e,n,i){for(let r=0;r<i;r++){let c=e-.172*(r+.5),a=.52+r%2*Z/4,l=(h,u)=>{let f=h*Z/8,o=(.081+u)*Math.sin(f);return[t+Math.cos(a)*o,c+(.129+u)*Math.cos(f),n+Math.sin(a)*o]};for(let h=0;h<8;h++)s(l(h,-.024),l(h+1,-.024),l(h+1,.024),l(h,.024),nt)}return e-.172*i}function ch(s,t,e,n,i,r,c){for(let a=0;a<18;a++){let l=a*2.39996,h=Math.sqrt((a+.5)/18),u=t+i*Math.sin(l)*h,f=n+r*Math.cos(l)*h,o=.085+.035*Math.sin(a*8.31),d=c&&a%3===0?rh:a%4===0?nt:tr;z(s,[u,e+.062*(1-h),f],o,o*.78,o,d,l,l*3.1)}}function nr({block:s,plaque:t,face:e},n,i,r,c,a){s(n,r,c+.096,.062,i-.09,i+a+.07,tr);let l=r+.079;e([n-c,i,l],[n+c,i,l],[n+c,i+a,l],[n-c,i+a,l],oh);for(let h of Oe){s(n+h*c,r+.087,.044,.079,i,i+a,nt);let u=i+(h>0?a:0);s(n,r+.088,c+.074,.123,u-.054,u+.061,nt),t(n,u,r+.207,.076,.071,.029,Ft,Z/8)}for(let h=-1;h<=1;h++){let u=n+c*h*.48;for(let f of Oe){let o=u+f*.024,d=r+.138;e([u,i,d],[o,i,l],[o,i+a,l],[u,i+a,d],nt)}}for(let h of[.17,.76])s(n,r+.124,c,.033,i+h*a,i+h*a+.048,nt)}function qm({block:s,plaque:t},e,n,i){s(0,n-.52,i,.601,e-.273,e,re),s(0,n+.093,i,.081,e-.207,e-.057,nt);let r=Math.ceil(i);for(let c=-r;c<=r;c++){let a=(i-.091)*c/r;s(a,n,.035,.042,e,e+.818,nt),s(a,n,.059,.057,e-.247,e+.145,nt),t(a,e-.126,n+.159,.054,.05,.047,Ft,Z/8)}for(let c of[.341,.804])s(0,n,i,.045,e+c-.041,e+c+.039,nt)}function Ym(s,t){let{bed:e,block:n,draw:i,plaque:r,turn:c}=s;for(let u of Oe){let f=7.632*u;for(let o of[2.122,5.363]){n(f,o,.621,.744,e,.73,Ke),n(f,o,.493,.522,.71,4.69,Ke),n(f,o,.698,.791,-.306,.608,re),n(f,o,.729,.834,.603,.794,_i),n(f,o,.644,.781,.793,4.169,re,.87,.521,.569),n(f,o,.644,.668,4.162,4.322,nt),n(f,o,.633,.689,4.31,4.72,re,1,.717,.981);for(let d of Oe){n(f+d*.394,o+.623,.052,.073,.793,4.164,nt,1,.052,.073,0,-.065);for(let p of[1.05,2.24,3.671])r(f+d*.394,p,o+.699,.049,.055,.036,Ft)}nr(s,f,2.046,o+.71,.216,1.694)}n(f,3.51,.701,3.039,4.716,5.051,re),n(f,3.539,.771,3.073,4.834,4.944,nt),n(f,3.501,.632,2.719,5.049,9.27,re),n(f,3.57,.741,2.981,8.176,8.467,_i),n(f,3.534,.768,3.083,8.179,8.292,nt),nr(s,f,5.801,6.23,.332,1.991);for(let o=0;o<=3;o++)n(f+(o-1.5)*.442,6.512,.031,.035,5.04,5.82,nt);n(f,6.514,.724,.046,5.766,5.841,nt),n(u*7.828,2.667,.418,3.736,e,9.33,Ke),n(u*7.828,2.667,.447,3.767,-.148,9.38,re,.67)}let a=-6.327,l=6.014;n(-6.984,l,1.07,.14,6.98,7.262,er),n(-7.273,l,.102,.115,5.992,7.004,nt,1,.102,.115,.863);for(let u of[a-.366,a+.254])n(u,l,.052,.182,6.912,7.308,nt),r(u,7.136,l+.176,.043,.061,.047,Ft);Mt(i,[a,6.907,l],[[-.167,0,nt],[-.167,.227,Ft],[.165,.226,nt],[.165,.198,Ft],[.182,.179,nt],[.182,0,nt]],12,Z/4);let h=3.961;t?St(i,[a,6.908,l],[a,h,l],.057,nt):ah(s,a,6.866,l,17);for(let u of Oe)St(i,[a,h+.051,l],[a+u*.382,h-.736,l],.031,nt);c(a,l,[[h-1.091,0,nt],[h-1.091,.239,nt],[h-.942,.338,Ft],[h-.856,.359,nt],[h-.741,.415,Ft],[h-.68,.419,nt],[h-.687,0,nt]],t?10:18),ch(i,a,h-.635,l,.282,.297,!0)}function Zm({face:s,plaque:t},e,n){let{die:i,z:r}=Kn;function c(u,f,o,d){return[[i-f+d,u,r+o],[i+f-d,u,r+o],[i+f,u,r+o-d],[i+f,u,r-o+d],[i+f-d,u,r-o],[i-f+d,u,r-o],[i-f,u,r-o+d],[i-f,u,r+o-d]]}let a=c(n,.191,.204,.036),l=c(e+.302,.237,.193,.061),h=a;for(let u of[c(n+.048,.203,.211,.036),c(n+.136,.286,.249,.061),c(e+.229,.286,.249,.061),l]){for(let[f,o]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,7],[7,0]])s(h[f],h[o],u[o],u[f],bi,f%2?1.34:.86);h=u}for(let[u,f,o]of[[1,2,3],[3,4,5],[5,6,7]])s(a[o],a[f],a[u],a[0],bi),s(l[0],l[u],l[f],l[o],bi);for(let u of Oe){let f=r+u*.247;for(let o of[e+.19,e-.241])t(i,o,f,.224,.024,u*.029,bi,0,.11);t(i,e,f,.142,.141,u*.036,bi,Z/8),t(i,e,f+u*.034,.087,.088,u*.024,bi,Z/8);for(let o of Oe)t(i+o*.187,e,f,.027,.029,u*.022,bi,Z/8)}}function lh(s,t){let{bed:e,block:n,draw:i,plaque:r}=s;Ym(s,t);let c=4.72;Vc(s,c,-1.04,.45,2.751,3.633,17,nt),Vc(s,c,0,.594,2.69,3.617,19,_i);for(let a of Oe){let l=a*3.396;n(l,-.452,.673,1.013,e,c-.047,Ke),n(l,-.452,.78,1.158,-.255,.678,re),n(l,-.452,.711,1.041,.678,c,re),n(l,-.456,.787,1.129,.678,.912,_i),n(l,-.416,.794,1.104,4.321,c,_i),n(l,-.414,.803,1.113,4.322,4.391,Ft);for(let o of Oe)n(l+o*.526,.621,.067,.046,.912,4.327,nt);nr(s,l,1.939,.613,.251,1.401),n(l+a*.078,-.591,.832,.809,c,9.76,re),n(a*5.978,-.902,1.929,1.631,e,10.89,Ke),n(a*5.978,-.902,1.982,1.659,-.291,10.92,re,.76);for(let o=0;o<3;o++){let d=a*(4.478+1.211*o);for(let p of[1.18,4.651,8.21])nr(s,d,p,.78,.303,1.862);n(d+.57*a,.668,.16,.31,.179,10.83,_i)}for(let o of[.694,3.61,7.177])n(a*5.994,.739,2.021,.372,o,o+.372,re),n(a*5.994,1.081,2.057,.071,o+.21,o+.285,Ft);let h=a*2.476;n(h,.903,.149,.73,7.787,8.211,nt),n(h,1.477,.176,.179,7.721,8.349,er),r(h,7.963,1.656,.112,.111,.043,Ft,Z/8);let u=ah(s,h,7.854,1.463,t?10:17),f=4.201;t&&St(i,[h,u,1.463],[h,4.942,1.463],.042,nt),n(h,1.463,.136,.128,f,t?4.98:u,nt);for(let o of[f+.109,f+.529])n(h,1.463,.151,.146,o,o+.074,Ft)}for(let a=-8;a<=8;a++){let l=a*.262,h=7.148-.203*l*l;n(l,-.71,.048,.062,h,8.605,nt),n(l,-.71,.012,.019,h-.16,h,Ft,1,.048,.062)}n(0,-.649,2.801,.091,7.644,7.842,nt),n(0,-1.389,2.816,.093,6.524,8.409,er),n(0,-1.286,2.817,.071,6.532,6.748,nt);for(let a=-4;a<=4;a++){let l=a*.468;n(l,-1.248,.039,.051,6.715,8.241,nt),r(l,6.638,-1.22,.044,.043,.027,Ft,Z/8)}r(0,6.827,-1.194,.191,.191,.056,nt,Z/8),r(0,6.827,-1.143,.127,.127,.033,Ft,Z/8),n(0,-.863,3.92,.762,8.209,11.673,re),qm(s,8.523,.993,7.89)}function hh(s,t){let{bed:e,block:n,draw:i,plaque:r,turn:c}=s;n(0,.491,1.956,2.16,e,.629,Ke),n(0,-.082,1.57,1.36,.618,1.43,Ke),n(0,-.666,1.551,.779,1.415,3.784,Ke),n(0,0,.91,.708,3.813,9.825,Ke),n(0,.491,2.032,2.202,-.216,.461,re,.83),n(0,.491,2.065,2.229,.46,.569,nt);for(let a=-4;a<=4;a++)n(a*.447,.491,.222,2.186,.569,.649,_i,.78+Math.sin(a*3.2)*.15),r(a*.447,.512,2.697,.06,.055,.04,Ft);n(0,-.072,1.62,1.419,.648,1.332,re),n(0,-.052,1.73,1.519,1.332,1.512,nt),n(0,-.648,1.607,.861,1.509,3.829,tr);for(let a of Oe){n(a*1.285,.581,.311,.69,1.492,2.419,re),n(a*1.389,.511,.199,.511,2.419,3.853,re),n(a*1.662,.19,.254,1.04,.643,3.723,re,.83,.132,.971,-.177*a,-.138),n(a*1.372,1.327,.272,.094,1.579,2.361,nt),r(a*1.365,2.011,1.417,.139,.144,.075,Ft,Z/8),St(i,[a*1.782,.981,.728],[a*.815,1.873,.742],.121,nt,8),n(a*1.748,1.024,.138,.196,.636,3.87,nt);for(let l of[.853,1.463,2.468,3.489])n(a*1.748,1.024,.178,.217,l,l+.137,Ft),r(a*1.748,l+.061,1.237,.061,.062,.041,nt,Z/8);nr(s,a*1.273,.854,1.354,.197,.354)}Vc(s,2.419,1.109,.334,.976,1.522,13,_i);for(let a=0;a<16;a++){let l=(h,u)=>{let f=(h-8)*.128;return[f,1.49+u*(.969+Math.sqrt(1.073-f*f)),.292+.53*f*f]};s.face(l(a,0),l(a+1,0),l(a+1,1),l(a,1),Wm,1,.01)}n(0,.819,1.024,.549,1.507,1.611,rh);for(let a=0;a<4;a++)ch(i,(a-1.5)*.456,1.633,1.086,.253,.281,!0);for(let a=-4;a<=4;a++){let l=a*.216;n(l,1.387,.023,.032,1.49,1.863,nt),n(l,1.387,.029,.036,1.862,1.989,Ft,1,.003,.006)}n(0,1.415,1.114,.038,1.711,1.776,nt),n(0,0,1.873,1.541,3.79,4.109,nt),n(0,0,1.774,1.454,4.109,5.951,re,.89,.977,.765),n(0,0,.977,.765,5.95,9.847,re);for(let a of[3.887,4.138,5.689,5.967,6.432,8.621,9.708]){let l=Math.min(1,Math.max(0,(5.951-a)/1.842)),h=1.021+.881*l,u=.811+.75*l;n(0,0,h,u,a,a+.114,nt);for(let f=-2;f<=2;f++)r(h*f*.418,a+.056,u-.002,.053,.049,.026,Ft)}for(let a of Oe)n(a*1.58,1.491,.086,.123,4.106,5.951,nt,1,.086,.114,-a*.712,-.681),n(a*1.099,1.484,.048,.084,4.106,5.951,Ft,1,.048,.093,-a*.484,-.682),nr(s,a*.347,6.88,.786,.232,1.361);Mt(i,[0,4.137,1.619],[[-.29,0,nt],[-.29,.428,nt],[-.046,.448,Ft],[.032,.388,nt],[.032,.284,Ft],[.025,0,tr]],t?10:20,Z/4),r(0,4.137,1.641,.161,.161,.049,Ft,Z/8),r(0,4.137,1.682,.091,.091,.029,oh,Z/8),n(0,1.605,.218,.328,1.295,1.432,nt);for(let a of Oe)n(a*.158,1.672,.068,.274,1.359,1.553,Ft),n(a*.527,2.121,.104,.124,.64,1.133,nt),St(i,[a*.39,1.018,2.122],[a*.62,1.018,2.122],.068,nt),r(a*.527,1.024,2.235,.059,.06,.046,Ft,Z/8);n(0,2.121,.243,.216,.81,1.106,Ke),c(0,2.121,[[.648,.314,nt],[.772,.361,nt],[.866,.422,Ft],[.921,.421,nt],[1.118,.493,Ft],[1.177,.495,nt],[1.177,.413,tr],[1.134,.403,sh],[1.134,0,sh]],t?12:24);for(let a=0;a<4;a++){let l=-1.692+a*.312;n(l,2.114,.139,.313,.643,.813,nt,.78,.106,.302),a<3&&n(l+.146,2.113,.139,.313,.812,.985,nt,.819,.106,.302)}for(let a=0;a<6;a++){let l=.533-a*.156,h=2.861+a*.299;n(-.631,h,1.005,.143,e,l-.017,Ke),n(-.631,h,1.053,.151,l-.196,l,re),n(-.631,h+.149,1.054,.023,l-.061,l+.003,nt)}for(let a of[-1.709,.447]){for(let l of[0,2,5]){let h=2.863+l*.291,u=.535-l*.156;n(a,h,.032,.035,u-.143,u+.641,nt),n(a,h,.049,.051,u+.492,u+.55,Ft)}St(i,[a,1.193,2.836],[a,.361,4.383],.042,nt)}}function jm({block:s,plaque:t,bed:e},n){let i=n+2.417;s(2.844,0,.504,.694,e,i+.391,Ke),s(2.844,0,.543,.728,-.178,i+.427,re),s(2.844,0,.637,.779,.337,.447,nt);for(let r of[1.238,i-.932,i+.179]){s(2.844,0,.59,.776,r,r+.147,nt);for(let c of Oe)t(2.844+.406*c,r+.072,.767,.058,.054,.027,Ft,Z/8)}s(1.057,0,1.267,.486,i-.11,i,nt),s(1.053,0,1.27,.503,i-.17,i-.104,er);for(let r of Oe){s(1.052,r*.431,1.271,.061,i,i+.231,er),s(1.052,r*.431,1.271,.073,i+.211,i+.263,Ft);for(let c of[-.134,.509,1.142,1.766,2.191])s(c,r*.435,.039,.086,i-.173,i+.271,nt),t(c,i+.112,r*.519,.028,.028,r*.021,Ft);s(2.361,r*.411,.112,.062,i-1.269,i-.133,nt,1,.113,.062,-1.111)}s(2.294,0,.102,.368,i-.014,i+.356,tr)}function Jm({bed:s,block:t,draw:e,plaque:n},i){for(let r of Oe){let c=r*.866;t(0,c,.347,.169,s,.435,Ke),t(0,c,.196,.129,.417,i-.169,Ke),t(0,c,.38,.193,-.133,.381,re),t(0,c,.392,.196,.377,.458,nt),t(0,c,.351,.189,.458,i-.16,re,.91,.214,.15),t(0,c,.334,.187,i-.29,i-.143,nt);for(let a of Oe)n(a*.253,i-.217,c+.182,.048,.041,.028,Ft);Mt(e,[0,i,c],[[-.16,.15,nt],[-.16,.236,Ft],[-.136,.262,nt],[.136,.262,Ft],[.16,.236,nt],[.16,.15,nt]],16,Z/4)}}function uh(s,t){let{bed:e,block:n,draw:i,plaque:r}=s,{x:c,y:a,z:l,die:h,radius:u,roller:f,half:o,depth:d,cams:p}=Kn,m=1.79-t,g=m+a,x=g-d,b=x-.389;jm(s,m),Jm(s,m),Mt(i,[0,m,0],[[1.041,.15,cn],[1.309,.15,cn],[1.352,.212,cn],[1.709,.212,cn],[1.756,.169,cn],[1.788,.173,cn],[1.806,.123,cn],[1.806,0,cn]],16,Z/4);for(let v=0;v<p;v++){let y=v*Z/p,M=T=>[T*Math.sin(y),m-T*Math.cos(y),l];z(i,M(.302),.057,.164,.152,cn,-y),Mt(i,M(u),[[-.194,0,cn],[-.194,f,cn],[.183,f,cn],[.201,f*.8,cn],[.201,0,cn]],12,Z/4)}n(-1.236,l,1.625,.504,e,b-.018,Ke),n(h,l,.229,.131,b-.031,x-.013,Ke),n(-1.236,l,1.657,.521,-.317,b-.073,re),n(-1.236,l,1.674,.538,b-.073,b,nt);for(let v=0;v<9;v++){let y=-2.778+v*.387;n(y,l+.512,.038,.043,b-.261,b+.017,nt),r(y,b-.071,l+.548,.029,.029,.024,Ft)}for(let v of Oe){let y=l+v*.24;n(c,y,.18,.068,b,g+.054,er),n(c,y,.208,.083,g-.168,g+.111,nt),n(c,y,.226,.094,b,b+.132,Ft);for(let M of Oe)n(c+.429*M,y,.07,.067,b,g-.116,nt,1,.061,.068,-.315*M)}Mt(i,[c,g,l],[[-.35,0,Ft],[-.35,.099,Ft],[.36,.098,Ft],[.361,.147,nt],[.411,.143,Ft],[.431,.111,Ft],[.431,0,Ft]],16,Z/4);let _=c+w0;z(i,[(_+h)/2,g,l],(_-h)/2,o,.119,Xm);for(let v of[c-.28,c+.278,h+.43,h+.546])z(i,[v,g,l],.039,.129,.128,bi),r(v,g,l+.124,.03,.031,.021,bi,Z/8);Zm(s,g,x),n(h,l,.425,.389,b,x-.286,nt,1,.32,.24),n(h,l,.32,.24,x-.286,x-.187,nt,1,.268,.221),n(h,l,.27,.222,x-.187,x-.144,nt,1,.423,.301),n(h,l,.423,.301,x-.144,x-.074,nt),n(h,l,.467,.161,x-.074,x-.016,ih),n(h,l,.467,.161,x-.016,x,ih,1,.443,.143)}var ge=[-1,1],fs=0,oe=6+4/256,J=6+5/256,Km=6+6/256,fh=6+7/256,Lt=6+8/256,Et=6+12/256,wt=6+16/256,vi=6+20/256,Pt=6+24/256;function oi(s,t,e,n,i,r=0){let c=Math.cos(r),a=Math.sin(r),l=([_,v,y])=>[e+i*(c*_+a*y),i*v,n+i*(c*y-a*_)],h=(-t.depth-.12)/i,u=(_,v,y,M)=>s(l(_),l(v),l(y),M,1);function f(_,v,y,M,T,S=1,w=S){let E=l(_),R=l(v),A=l(y),C=l(M);s(E,R,A,T,S===w?S:[S,S,w]),s(E,A,C,T,S===w?S:[S,w,w])}function o(_,v,y,M,T,S,w=oe,E=1,R=y,A=M,C=0,P=0,I=E){let L=[_-y,T,v+M],F=[_+y,T,v+M],N=[_+y,T,v-M],k=[_-y,T,v-M],X=[_+C-R,S,v+P+A],O=[_+C+R,S,v+P+A],j=[_+C+R,S,v+P-A],$=[_+C-R,S,v+P-A];f(L,F,O,X,w,E),f(F,N,j,O,w,E),f(N,k,$,j,w,E),f(k,L,X,$,w,E),f(X,O,j,$,w,I),T!==h&&f(k,N,F,L,w,E*.67)}function d(_,v,y,M,T=1){Mt((S,w,E,R)=>s(l(S),l(w),l(E),R,T),[_,0,v],y,M)}function p(_,v,y,M,T,S,w,E=0,R=.25){let A=Math.cos(E),C=Math.sin(E);function P(L,F,N){let k=(L===0||L===3?-M:M)*F*Math.sign(S),X=(L<2?-T:T)*F;return[_+A*k-C*X,v+C*k+A*X,y+N]}let I=L=>P(L,1-R,S);for(let L=0;L<4;L++){let F=(L+1)%4;f(P(L,1,0),P(F,1,0),I(F),I(L),w)}f(I(0),I(1),I(2),I(3),w)}function m(_,v,y,M,T,S,w){let E=Math.ceil((S-T)/.21),R=(y-M)/E,A=(S-T)/E;o(_,(y+M)/2,v+.21,(y-M)/2,h,T-.22,fs);for(let C=0;C<E;C++){let P=y-C*R,I=T+C*A;o(_,P-.5*R,v,R*.51,T-.25,I+A,Pt,.56+.08*Math.sin(C*3.79),v,R*.51,0,0,1.19),o(_,P,v,.037,I+A-.036,I+A+.004,Pt,1.15)}for(let C of ge){let P=_+C*(v+.12);o(P,y-.17,.18,.31,T-.29,S+.18,oe,.94,.18,.31,0,M-y),o(P,y+.03,.16,.12,T+.06,S+.24,w,.94,.16,.12,0,M-y),o(P,y+.127,.057,.047,T+.117,S+.28,J,.92,.057,.047,0,M-y),o(P,M,.229,.251,S-.12,S+.29,J),o(P,M,.264,.273,S+.29,S+.367,w),o(P,y,.36,.432,T-.39,T+.53,oe,.94,.29,.37),o(P,y,.31,.39,T+.34,T+.46,w),o(P,y,.33,.407,T+.481,T+.573,Pt),p(P,T+.104,y+.395,.196,.196,.091,w,Z/8),p(P,T+.104,y+.483,.102,.102,.051,J,Z/8)}}function g(_,v,y,M,T,S,w,E){o(0,0,v+.06,y+.06,h,S-.18,fs),o(0,0,v+.18,y+.18,S-.26,S,Pt,.77);let R=(v-M)/_,A=(y-T)/_,C=(w-S)/_;for(let P=0;P<_;P++){let I=S+P*C,L=v-P*R,F=y-P*A,N=L-R*.46,k=F-A*.46;o(0,0,L,F,I,I+C*.78,oe,.85,N,k),o(0,0,N+.06,k+.06,I+C*.78,I+C*.91,P%2?E:Pt),o(0,0,N+.086,k+.086,I+C*.91,I+C*.963,J,.72,N+.144,k+.144),o(0,0,N+.144,k+.144,I+C*.963,I+C,Pt,1.04);for(let X of ge){let O=Math.min(.287,C*.287);o(X*(L-O),F-O+.043,O,O,I,I+C*.778,J,.84,O,O,X*(N-L),k-F)}}}function x(_,v){let y=t.terraceRelief*1.91;if(!y)return;let M=y/3,T=v/4.5;for(let S of ge)for(let w=0;w<3;w++){let E=_+w*M,R=4-w,A=S*(.428-.105*w),C=T*(R+.489);o(0,A,C,.168,E,E+.193*M,w===1?Lt:J);for(let P=-R;P<=R;P++){let I=T*(P===0?.512:.244);o(P*T,A,I,.132,E+.193*M,E+M,J,.921,I*.94,.127,0,-S*.106)}S===1&&(p(0,E+M*.597,A+.121,T*.473,M*.401,.079,w===1?Et:Lt),p(0,E+M*.597,A+.196,T*.217,M*.227,.049,Pt))}o(0,0,T*2.46,.362,_+y,_+y+.23*M,J),o(0,0,T*1.48,.317,_+y+.23*M,_+y+.43*M,Lt)}function b(_,v,y,M,T,S,w,E=!1){let R=y/S;for(let A=-S+1;A<S;A+=2){let C=_+A*R,P=E&&A===0?.25/256:0;o(C,v-.035,.939*R,.107,M,M+T,w,.74);for(let I of ge){let L=M+T*(I>0?.651:.055);p(C+I*.412*R,L+T*.14,v+.062,.521*R,T*.146,.071,J+P,0,.119),p(C+I*.672*R,M+T*.496,v+.063,.214*R,T*.17,.069,J+P,0,.119)}p(C,M+T*.493,v+.071,Math.min(.295*R,.186*T),.178*T,.062,Et+P,Z/8)}}return{bed:h,draw:u,block:o,face:f,turn:d,stairs:m,platform:g,comb:x,frieze:b,plaque:p,world:l}}function $m({block:s,stairs:t,platform:e,comb:n,frieze:i,plaque:r},c){e(c,5.18,4.28,2.62,1.65,.81,7.09,Lt),t(0,1.12,5.32,1.76,.6,7.1,Lt),s(0,-1.05,2.32,.43,7.09,9.19,oe,.35);for(let a of ge){s(a*2.04,.16,.3,1.22,7.09,9.19,oe),s(a*.64,1.1,.18,.28,7.09,9.19,Pt),s(a*1.77,1.1,.24,.29,7.09,9.19,Pt),s(a*2.04,1.36,.29,.1,7.18,9.1,Lt);for(let l of[a*.64,a*1.77]){s(l,1.104,.257,.332,7.09,7.35,J),s(l,1.104,.26,.333,8.916,9.102,wt),s(l,1.104,.289,.374,9.102,9.19,J),r(l,8.135,1.39,.156,.695,.072,Lt,0,.121);for(let h of[7.802,8.147,8.492])r(l,h,1.459,.093,.102,.018,J,Z/8)}s(a*.853,-.562,.283,.223,7.09,8.704,Lt,.61)}s(0,-.503,.59,.141,8.532,8.791,J,.61),s(0,0,2.422,1.516,9.154,9.27,Et),s(0,0,2.52,1.6,9.19,9.4,Pt),s(0,0,2.47,1.54,9.4,10.12,Lt,.9,2.1,1.24),i(0,1.5,2.29,9.45,.39,9,Pt),s(0,0,2.23,1.34,10.12,10.24,Pt),n(10.24,2.14)}function Qm({block:s,stairs:t,platform:e,frieze:n,plaque:i,draw:r},c){e(c,9.7,4.92,5.35,2.18,4.76,10.62,Lt);for(let a of ge){let l=a*2.68,h=a>0?Lt:Et;t(l,1.67,6.07,2.35,6.43,10.62,h),s(l,0,2.18,1.84,10.62,10.98,Pt),s(l,0,2.07,1.73,10.98,11.08,h),s(l,-.68,1.9,.75,11.08,12.96,vi,.65);for(let u of ge){s(l+u*1.38,.08,.58,1.56,11.08,12.96,Pt),s(l+u*1.38,1.65,.47,.055,11.13,12.96,h);let f=l+u*1.38;s(f,1.719,.349,.038,11.416,12.619,J,.87),i(f,12.016,1.756,.293,.491,.065,h),Mt(r,[f,12.016,1.797],[[0,.249,J],[.084,.238,wt],[.114,.196,J],[.114,.127,Et],[.093,.078,h],[.093,0,h]],10,Z/4);for(let d of[11.123,12.816])s(f,1.68,.549,.134,d,d+.096,wt);let o=l+u*1.824;s(o,5.899,.393,.419,6.425,7.183,oe,.86,.266,.286),s(o,5.899,.297,.312,7.183,7.312,h),i(o,6.814,6.21,.213,.232,.13,h,Z/8)}s(l,0,2.16,1.83,12.96,13.16,wt),s(l,0,2.24,1.89,13.16,14.02,h,1.2,1.92,1.6),n(l,1.82,2.07,13.22,.44,7,Pt),s(l,0,2.04,1.7,14.02,14.17,Pt),s(l,0,1.922,1.509,14.17,14.458,h,1.11,1.726,1.323);for(let u=-2;u<=2;u++){let f=l+u*.719,o=14.859+(u===0?.317:Math.abs(u)===2?.167:0);s(f,.553,.183,.393,14.458,o,h,1.13,.244,.411),s(f,.553,.253,.438,o,o+.115,Pt),i(f,(14.458+o)*.5,.948,.134,.173,.083,wt,Z/8)}}}function t1({bed:s,block:t,comb:e,frieze:n,turn:i,draw:r,plaque:c}){for(let a of ge){let l=a*4.28;t(l,0,1.26,1.27,s,1.12,fs),t(l,0,1.43,1.42,.84,1.31,Pt),t(l,0,1.21,1.14,1.31,5.49,oe),t(l,1.112,1.19,.113,1.348,1.562,Et),t(l,1.124,1.213,.144,1.562,1.712,J),t(l,1.138,.758,.086,1.715,5.431,Lt,.78);for(let u of ge){let f=l+u*.972;i(f,1.133,[[1.711,.224,J],[1.927,.231,wt],[2.032,.171,J],[4.989,.171,Et],[5.056,.193,J],[5.208,.231,J]],8),t(f,1.167,.234,.229,5.183,5.486,J)}for(let u=0;u<3;u++){let f=2.362+u*1.183;c(l,f,1.224,.537,.537,.087,J,Z/8,.078),c(l,f,1.302,.389,.389,.082,Et,Z/8,.094),Mt(r,[l,f,1.384],[[-.031,.34,J],[.051,.321,wt],[.076,.289,J],[.076,.189,Lt],[.114,.151,Et],[.118,0,Et]],12,Z/4)}t(l,0,1.34,1.29,5.49,5.78,Pt),t(l,0,1.31,1.25,5.78,5.91,Et);for(let u=0;u<7;u++){let f=5.91+u*.354,o=2.79-.298*u,d=5.49-.045*u;t(a*(o+d)*.5,0,(d-o)*.5,1.13,f,f+.354,oe,.83+.04*u),t(a*(o+.21),0,.21,1.27,f,f+.354,Pt),t(a*(o+.491),1.19,.077,.099,f,f+.354,Et),t(a*(o+.179),1.25,.117,.052,f+.057,f+.297,wt,.89),t(a*(d-.201),1.152,.217,.077,f,f+.354,J)}let h=a*3.829;c(h,7.255,1.117,.931,.888,.086,Lt,0,.074);for(let u of ge){let f=h+u*.601;t(f,1.231,.182,.089,6.838,7.672,J);for(let o of ge){let d=7.255+o*.592;t(h+u*.211,1.231,.207,.089,d-.168,d+.168,J),c(f,d,1.196,.132,.121,.074,wt,Z/8)}}c(h,7.255,1.194,.273,.273,.129,Et,Z/8),c(h,7.255,1.323,.152,.152,.078,J,Z/8)}t(0,0,5.27,1.29,8.388,8.62,Pt),t(0,0,5.16,1.17,8.62,9.13,Lt),n(0,1.17,5.1,8.67,.4,17,Pt),t(0,0,5.31,1.32,9.13,9.31,Pt),e(9.31,3.76)}function e1({bed:s,block:t,plaque:e},n,i){let r=Math.ceil(n/.74),c=Math.min(.215,n*.1),a=(n-4*c)/r;for(let l=0;l<r+4;l++){let h=l<r?a:c,u=l<r?(l+.5)*a:r*a+(l-r+.5)*c,f=l<r?.68+(i-.68)*Math.max(0,1-l/Math.min(7,r)):.68-(l-r+1)*.18;t(0,u,.95,h*.5,s,f-.055,fs),t(0,u,1.01,h*.5,f-.18,f-.035,oe,.61);for(let o=-1;o<=1;o++){let d=Math.cos(l*31+o*7.79);t(o*.68,u,.335,h*.487,f-.04,f+.015*d,Pt,.94+.063*d)}if(!(l>=r))for(let o of ge){if(t(o*.97,u,.12,h*.496,f-.09,f+.14,Pt),l%4)continue;let d=o*.952;t(d,u,.237,.246,f,f+.579,oe,.93,.19,.207),t(d,u,.244,.254,f+.467,f+.54,Et),t(d,u,.269,.274,f+.579,f+.663,Pt),t(d,u,.221,.232,f+.663,f+.758,J,1,.124,.138),e(d,f+.287,u+.212,.101,.104,.058,Lt,Z/8)}}}function n1({block:s,stairs:t,platform:e,turn:n,draw:i,face:r},c,a){e(c,4.51,3.89,2.68,2.6,.84,4.93,Et),t(0,1.28,5.56,2.66,.64,4.93,wt);let l=a?24:48;n(0,0,[[4.93,2.58,Pt],[5.19,2.46,Lt],[5.29,2.45,J],[5.29,0,J]],l);let h=5.29,u=6.934;function f(d){let p=(d+.5+l)%l*48/l;return p<2||p>46?h:Math.abs(p%12-6)<=1&&(p<12||p>36)||Math.abs(p-24)<=1?5.93:u}function o(d,p,m){let g=Z*d/l,x=m?2.45-(p-h)*.135:1.763;return[x*Math.sin(g),p,x*Math.cos(g)]}for(let d=0;d<l;d++){let p=f(d);p>h&&(r(o(d,h,!0),o(d+1,h,!0),o(d+1,p,!0),o(d,p,!0),oe),r(o(d+1,h,!1),o(d,h,!1),o(d,p,!1),o(d+1,p,!1),oe,.62)),p<u&&(p!==h&&r(o(d,p,!0),o(d+1,p,!0),o(d+1,p,!1),o(d,p,!1),J),f(d-1)===u&&r(o(d,p,!0),o(d,p,!1),o(d,u,!1),o(d,u,!0),wt),f(d+1)===u&&r(o(d+1,p,!1),o(d+1,p,!0),o(d+1,u,!0),o(d+1,u,!1),wt))}s(0,2.535,.804,.172,4.93,5.104,J),s(0,2.362,.721,.148,5.104,5.294,J),s(0,2.132,.957,.238,6.932,7.21,wt),n(0,0,[[5.28,.767,oe],[6.94,.767,oe]],l,.51);for(let d=0;d<7;d++){let p=.343*d;z(i,[1.197*Math.sin(p),h+.181*d,1.197*Math.cos(p)],.273,.102,.493,J,0,p)}n(0,0,[[u,0,J],[u,2.228,oe],[7.2,2.19,Pt],[7.21,2.39,Pt],[7.4,2.39,Et],[7.54,2.26,Pt],[7.59,0,Pt]],l);for(let d=0;d<12;d++){let p=(d+.5)*Z/12,m=Math.sin(p),g=Math.cos(p);if(n(1.78*m,1.78*g,[[7.52,.37,Pt],[7.78,.37,Lt],[7.95,.33,oe],[9.21,.29,wt],[9.34,.36,Pt],[9.49,.38,Pt]],8),z(i,[1.837*m,9.309,1.837*g],.404,.143,.331,J,0,p),z(i,[1.842*m,7.765,1.842*g],.391,.189,.356,Lt,0,p),d<=1||d>=10)continue;let x=2.333*m,b=2.333*g;s(x,b,.162,.162,5.297,7.217,Lt,.92,.114,.114,-.14*m,-.14*g),z(i,[x,5.448,b],.2,.105,.238,wt,0,p)}n(0,0,[[7.56,.75,oe],[9.44,.75,oe]],l,.57),n(0,0,[[9.45,0,Pt],[9.45,2.29,Pt],[9.58,2.38,Lt],[9.84,2.38,wt],[9.96,2.29,J],[10.118,2.247,J],[10.118,1.791,oe],[10.624,1.73,Et],[10.708,1.814,J],[10.82,1.782,Pt],[10.82,0,Pt]],l);for(let d=0;d<24;d++){let p=d*Z/24,m=2.373*Math.sin(p),g=2.373*Math.cos(p);if(z(i,[m,9.725,g],.181,.147,.064,J,Z/8,p),z(i,[m*1.023,9.725,g*1.023],.107,.091,.039,Et,Z/8,p),d%6===0)continue;let x=.152+.092*(1+Math.cos(p*3));z(i,[1.536*Math.sin(p),10.812+x,1.536*Math.cos(p)],.209,x,.202,oe,0,p)}}function i1({draw:s,block:t},e,n){let r=.11+.96*e;t(0,.06,.347,.229,3.24-.41,3.24+.41,J,.79),t(0,.247,.259,.27,3.24-.265,3.24+.265,Lt,.87);let c=[[-.171,.386,vi],[-.192,.424,J],[-.201,.47,wt],[-.185,.497,J],[-.185,.848,wt],[-.207,.874,J],[-.194,.914,J],[-.13,.958,Lt],[.13,.958,J],[.194,.914,J],[.207,.874,wt],[.185,.848,J],[.185,.497,wt],[.201,.47,J],[.192,.424,vi],[.171,.386,J],[-.171,.386,J]],a=n?24:48,l=(u,f,o,d)=>{let p=([m,g,x])=>[x*e,3.24+g*e,r-m*e];s(p(u),p(f),p(o),d)};Mt(l,[0,0,0],c,a,Z/4);for(let u of ge){let f=(o,d,p,m)=>{let g=([x,b,_])=>[x*u,b,_*u];l(g(o),g(d),g(p),m)};for(let o of ge){let d=function(m,g,x){let b=Z*m/a,_=.673+.111*o*Math.sin(3*b)+g*(x?.034:.061),v=x?.235+.028*o*Math.cos(3*b):.181;return[_*Math.sin(b),_*Math.cos(b),v]};var h=d;let p=o>0?Et:Lt;for(let m=0;m<a;m++){let g=d(m,-1,!0),x=d(m,1,!0),b=d(m+1,1,!0),_=d(m+1,-1,!0);f(g,_,b,p),f(g,b,x,p);for(let v of ge){let y=d(m,v,!1),M=d(m+1,v,!1);v>0?(f(y,x,b,J),f(y,b,M,J)):(f(y,M,_,J),f(y,_,g,J))}}}for(let o=0;o<6;o++){let d=(o+.5)*Z/6;Mt(f,[.673*Math.sin(d),.673*Math.cos(d),0],[[.181,.069,Lt],[.224,.068,wt],[.242,.054,J],[.242,.031,Et],[.239,0,Et]],n?6:10,Z/4)}}}function s1(s){let t=(e,n,i,r)=>{let c=([a,l,h])=>[a,.947+.746*l+.666*h,.963-.666*l+.746*h];s(c(e),c(n),c(i),r)};for(let e=-5;e<=5;e++){let n=1.202*e;z(t,[n,0,-.026],.583,.557,.054,J),z(t,[n,0,.034],.247,.247,.031,Lt,Z/8),z(t,[n,0,.067],.157,.157,.028,Et,Z/8),z(t,[n,0,.102],.087,.087,.024,wt,Z/8);for(let i of ge)z(t,[n+i*.271,-i*.428,.046],.259,.049,.047,Pt),z(t,[n+i*.477,-i*.087,.044],.052,.299,.048,Pt),z(t,[n+i*.407,i*.242,.047],.122,.058,.043,Pt)}}function r1(s,t,e,n){let{block:i,bed:r,draw:c,plaque:a,frieze:l}=s;i(0,-.28,6.77,1.78,r,.259,fs),i(0,-.26,6.81,1.85,-.176,.332,oe,.71),i(0,-.26,6.84,1.88,.332,.426,J),i(0,-.304,6.72,1.733,.426,1.47,oe,.73,6.72,1.267,0,-.466),s1(c),i(0,-.71,6.797,1.284,1.47,1.56,Lt),i(0,-.71,6.837,1.307,1.56,1.68,J),i(0,-.954,6.698,.913,1.68,4.962,oe,.78),i(0,-.885,6.747,1.023,1.68,1.84,J,.69,6.7,.984),i(0,-.906,6.712,.935,1.84,1.91,Et);for(let f of ge){let o=f*6.354;i(o,-.7,.381,1.014,1.624,4.89,oe);for(let p of[1.91,4.499])i(o,-.703,.416,1.046,p,p+.128,Lt),i(o,-.703,.448,1.088,p+.128,p+.203,Pt);let d=f*.68;i(d,.012,.049,.053,1.91,4.664,Lt);for(let p of[2.043,4.403])a(d,p,.054,.116,.116,.096,Et,Z/8)}for(let f of[1.918,4.635])i(0,.006,.68,.056,f,f+.063,Lt);i(0,-.946,6.77,1.04,4.73,4.828,J),i(0,-.946,6.823,1.097,4.828,4.91,Et),i(0,-.955,6.788,1.022,4.91,5.26,Lt,.71),l(0,.078,6.694,4.936,.291,19,J),i(0,-.955,6.826,1.09,5.26,5.331,wt),i(0,-.955,6.89,1.134,5.331,5.45,Pt),i1(s,n,t);let h=-e*4.51,u=e>0?6.88:6.4;i(h,-.994,1.993,1.107,5.45,5.562,Lt);for(let f=-2;f<=2;f++){let o=h+f*.837;if(!(e>0&&f===0))for(let d of[-1.58,-.36])i(o,d,.182,.229,5.562,5.73,Pt),i(o,d,.141,.18,5.73,u-.139,J,.77),i(o,d,.179,.221,u-.139,u,wt)}if(e>0&&i(h,-1.697,1.817,.212,5.561,u,oe,.55),i(h,-.972,2.022,1.102,u,u+.159,J),i(h,-.972,1.973,1.048,u+.159,u+.477,Lt,.9,1.817,.94),i(h,-.972,1.864,.987,u+.477,u+.561,J),l(h,.08,1.903,u+.203,.223,9,wt,e===1),e>0)for(let f=-3;f<=3;f++){let o=.112*(4-Math.abs(f));i(h+f*.49,-1.155,.189,.274,u+.561,u+.56+o,J)}}function o1({block:s,bed:t,turn:e,world:n,draw:i,plaque:r},c,a,l){s(0,0,1.77,.79,t,.08,fs),s(0,0,1.53,.59,.08,.615,fs),s(0,0,1.83,.85,-.22,.112,oe,.68,1.79,.81),s(0,0,1.78,.81,.112,.17,Pt,.82,1.68,.71),s(0,0,1.67,.7,.17,.408,Lt,.42);for(let m of ge){for(let g=-5;g<=5;g++){let x=g*.297;s(x,m*.712,.133,.019,.182,.392,J,.86),z(i,[x,.287,m*.741],.073,.073,.014,Et,Z/8),z(i,[x,.287,m*.756],.039,.039,.014,wt,Z/8)}for(let g=-2;g<=2;g++)s(m*1.68,g*.268,.019,.118,.182,.392,J,.86),z(i,[m*1.704,.287,g*.268],.06,.06,.014,Et,Z/8,Z/4)}s(0,0,1.69,.71,.398,.442,Et),s(0,0,1.7,.72,.442,.491,Pt,.86,1.75,.772),s(0,0,1.75,.772,.491,.543,J,.94),s(0,0,1.62,.643,.543,.62,J,.73,1.599,.622);let h=m=>Math.sign(m)*Math.abs(m)**.72;function u(m,g,x=1,b=a?10:20,_){let v=[];for(let[y,M]of g.entries()){let[T,S,w,E]=M,R=g[y-1]??M,A=g[y+1]??M,C=Math.atan2(A[1]-R[1],A[0]-R[0]),P=[];for(let I=0;I<b;I++){let L=I*Z/b,F=w*h(Math.cos(L)),N=T-F*Math.sin(C);P.push(n([N,S+.6+F*Math.cos(C),m+E*h(Math.sin(L))+(_?.(N)??0)]))}if(y){let I=R[4]??J,L=P.map((F,N)=>{let k=w?P:v,X=k[(N+b-1)%b],O=k[(N+1)%b],j=v[N];if(!X||!O||!j)throw new Error("Missing contour point");let $=O[0]-X[0],it=O[1]-X[1],st=O[2]-X[2],pt=F[0]-j[0],Nt=F[1]-j[1],Xt=F[2]-j[2],pe=it*Xt-st*Nt,ie=st*pt-$*Xt,ce=$*Nt-it*pt,ni=Math.max(1e-9,Math.hypot(pe,ie,ce));return[pe/ni,ie/ni,ce/ni]});for(let F=0;F<b;F++){let N=(F+1)%b,k=v[F],X=v[N],O=P[N],j=P[F];if(!k||!X||!O||!j)throw new Error("Incomplete carving");R[2]&&c(k,X,O,I,x,L[F],L[N],L[N]),w&&c(k,O,j,I,x,L[F],L[N],L[F])}}v=P}}function f(m,g,x,b,_,v,y=J,M=1){u(x,[[m,g-_,0,0,y],[m,g-_*.65,b*.81,v*.81,y],[m,g,b,v,y],[m,g+_*.65,b*.81,v*.81,y],[m,g+_,0,0]],M,a?8:12)}u(0,[[.437,.194,0,0],[.33,.222,.226,.403],[.208,.223,.245,.436,Lt],[.132,.225,.26,.441,wt],[.098,.23,.278,.464,Et],[-.022,.235,.281,.462,wt],[-.051,.239,.277,.459],[-.063,.251,.251,.42],[-.288,.329,.247,.375],[-.463,.468,.264,.396],[-.657,.712,.295,.442],[-.731,.837,.265,.429],[-.807,.906,.229,.371,Et],[-.848,.97,.212,.313,wt],[-.859,1.013,.191,.264],[-.881,1.127,.199,.235],[-.887,1.207,0,0]]);let o=(m,g,x,b)=>{let _=([v,y,M])=>[-.525-.661*y+.75*M,1.514+.75*y+.661*M,-v];i(_(m),_(g),_(x),b)};for(let m of ge){z(o,[m*.169,.024,-.036],.137,.093,.063,Et,-m*.17),z(o,[m*.259,.042,-.034],.062,.124,.069,wt,-m*.17),z(o,[m*.198,.022,.036],.069,.058,.015,Lt,-m*.17);for(let g=0;g<3;g++)z(o,[m*(.115+.041*g),-.086,.009],.018,.069-g*.011,.027,J,m*(.11+g*.17))}Mt(o,[0,0,0],[[-.09,.118,Lt],[.041,.117,wt],[.057,.103,Et],[.057,.077,J],[.077,.046,J],[.077,0,J]],16,Z/4);for(let m of ge){let g=m*.228;u(g,[[.125,.216,0,0],[.277,.239,.225,.22],[.397,.37,.233,.216],[.48,.534,.217,.215],[.62,.803,.192,.203,Lt],[.643,.848,.2,.212,wt],[.677,.907,.199,.203],[.73,.973,.179,.186],[.81,.998,.158,.176],[.882,.966,.154,.173],[.945,.826,.148,.167],[.997,.621,.17,.172],[1.052,.416,.129,.148],[1.066,.37,.135,.15,wt],[1.079,.338,.15,.166,Et],[1.102,.248,.143,.16,wt],[1.112,.218,.131,.155],[1.131,.131,.128,.147],[1.142,.063,0,0]]),f(1.245,.059,g,.287,.058,.185,Lt,.7),f(1.211,.144,g,.225,.106,.166),f(1.285,.174,g,.076,.087,.175,Et);for(let x=0;x<5;x++){let b=g+m*(.063*x-.132),_=1-x*.084;f(1.419-x*.01,.139,b,.105*_,.063*_,.041*_)}r(1.089,.892,m*.354,.08,.066,.051*m,wt,.197),u(m*.414,[[-.73,.994,0,0],[-.761,.927,.126,.121],[-.81,.81,.168,.164],[-.852,.686,.162,.146],[-.868,.644,.176,.155,wt],[-.899,.557,.176,.152,Et],[-.914,.518,.16,.139],[-.966,.294,.145,.139],[-.974,.182,.149,.141],[-.911,.136,.121,.138],[-.816,.144,.13,.137],[-.667,.231,.149,.143],[-.492,.382,.134,.117],[-.451,.417,.143,.128,wt],[-.42,.447,.155,.139,Et],[-.332,.516,.154,.135,wt],[-.307,.531,.131,.122],[-.236,.586,.113,.115],[-.151,.633,.115,.091],[-.079,.657,0,0]]),f(-.124,.636,m*.416,.148,.117,.096);for(let x=0;x<4;x++){let b=.574+.05*x,_=.108+.014*x;u(m*(.414+.017*x),[[-.201,b-.044,0,0],[-.137,b-.018,.039,.05],[-.063,b,.033,.05],[.013,b+.004,.033,.045],[_-.039,b+.008,.03,.041],[_-.011,b+.009,.025,.033],[_,b+.008,0,0]],1,a?8:12,v=>-m*1.69*(v-.016)**2)}u(m*.422,[[-.223,.624,0,0],[-.189,.667,.065,.059],[-.173,.752,.052,.059],[-.139,.791,.044,.053],[-.077,.817,.044,.069],[-.042,.814,.032,.054],[-.022,.806,0,0]],.97),Mt(i,[-.378,1.076,m*.521],[[-.026,.074,Lt],[.026,.07,wt],[.036,.048,Et],[.036,0,Et]],10,m*Z/4),Mt(i,[.04,.853,m*.453],[[-.016,.099,Lt],[.026,.103,wt],[.038,.078,Et],[.05,.049,J],[.05,0,J]],12,m*Z/4)}if(e(.021,0,[[1.069,0,J],[1.069,.214,J],[1.117,.248,Lt],[1.154,.278,J],[1.246,.393,wt],[1.267,.414,Lt],[1.31,.443,Et],[1.337,.458,J],[1.386,.467,wt],[1.404,.451,J],[1.404,.392,J],[1.37,.37,J],[1.267,.196,J],[1.267,0,J]],a?24:48,.91),l>0){let m=1.267+.128*l/100,g=m<1.37?.196+(m-1.267)*.174/.103:.37+(m-1.37)*.022/.034;e(.021,0,[[m,g+.001,fh],[m,0,fh]],a?24:48)}let d=-.906;u(0,[[d,.985,0,0],[d,1.028,.166,.243],[d,1.106,.235,.269],[d,1.232,.269,.274],[d,1.304,.284,.279],[d,1.397,.281,.281],[d,1.508,.283,.287],[d,1.593,.253,.25],[d,1.653,0,0]],1,a?16:32);for(let m of ge){let _=function(v,y,M,T,S,w,E,R=1){let A=[];for(let C of[-1,-.81,-.5,-.14,.2,.54,.84,1]){let P=1-Math.abs(C)**2;A.push([x+y*C,v+.013*C*m+w*P,M*P**.58,S*P**.49,E])}u(T,A,R,a?8:12,b)};var p=_;f(d+m*.276,1.274,.037,.085,.153,.095);let g=d+m*.307;r(g,1.823,.078,.084,.155,.046,Lt,0,.09),Mt(i,[g,1.83,.113],[[-.047,.118,J],[.041,.118,wt],[.063,.109,Et],[.077,.085,Et],[.077,.063,J],[.068,.054,vi],[.048,.046,vi],[.048,.023,wt],[.061,.018,wt],[.061,0,wt]],a?12:24,Z/4);let x=d+m*.122,b=v=>-1.04*(v-d)**2;_(1.264,.118,.069,.236,.066,.002,J),_(1.334,.111,.043,.275,.025,.001,vi,.65),_(1.334,.094,.029,.283,.022,.001,Km,.68),_(1.334,.036,.027,.303,.006,0,vi,.97),_(1.349,.128,.039,.274,.053,.037,J),_(1.327,.115,.022,.272,.036,-.025,J),f(d+m*.053,1.233,.296,.045,.038,.046),f(d+m*.047,1.215,.327,.024,.012,.019,vi,.66)}u(.282,[[d,1.195,0,0],[d,1.226,.061,.094],[d,1.265,.044,.093],[d,1.392,.035,.047],[d,1.431,0,0]]),f(d,1.133,.277,.113,.019,.024,vi,.76),u(.277,[[d-.119,1.127,0,0],[d-.087,1.118,.015,.024],[d-.043,1.111,.023,.039],[d,1.111,.024,.042],[d+.043,1.111,.023,.039],[d+.087,1.118,.015,.024],[d+.119,1.127,0,0]],.96),u(.277,[[d-.128,1.126,0,0],[d-.088,1.144,.017,.028],[d-.04,1.156,.021,.046],[d,1.151,.018,.043],[d+.04,1.156,.021,.046],[d+.088,1.144,.017,.028],[d+.128,1.126,0,0]]),u(0,[[d,1.423,0,0],[d,1.423,.308,.31,wt],[d,1.456,.322,.326,Lt],[d,1.597,.321,.327,Et],[d,1.629,.328,.329],[d,1.722,.257,.278],[d,1.743,.178,.203],[d,1.747,0,0]],1,a?16:32);for(let m=-2;m<=2;m++){let g=d+m*.116,x=.321-.013*m*m,b=m===0?.092:.062;Mt(i,[g,2.127,x],[[-.029,b,wt],[.029,b,J],[.041,b*.82,Et],[.041,b*.52,Et],[.035,0,Et]],6,Z/4)}for(let m of ge)for(let g=-2;g<=2;g++)f(d+m*(.316-.009*g*g),1.52,.108*g,.027,.062,.039,J)}function dh(s,t,e){let n=Math.round(s.terraceLevels);if(s.oreForge){let c=s.oreForge;if(lh(oi(t,s,-.72,-.92,c),e),hh(oi(t,s,...M0(c),c,v0),e),s.tideWheel){let[a,,l]=Nr(s);uh(oi(t,s,a,l,s.tideWheel,Fr(s)),s.tideDraft)}}let i=-.72-7.65*s.terraceSpread*Math.max(.8,s.rainTemple),r=.398;if(s.rainTemple){let c=oi(t,s,i,-4.32,s.rainTemple,r);$m(c,n),qs(t,"lintel",(a,l,h)=>c.world([a,9.154-h,.981+l]))}if(s.twinShrines){let c=s.riverEnabled?23.5:2.2;Qm(oi(t,s,-.72,-c-7.75*s.twinShrines,s.twinShrines),n)}if(s.stoneGateway){let c=oi(t,s,-.72,-1.39,s.stoneGateway);t1(c),a0(t,(a,l,h)=>c.world([3.266+a,3.36+l,1.113+h]),e)}if(s.causeway){let c=4.42*s.rainTemple,a=c?i+Math.sin(r)*c:-6.28,l=c?-4.32+Math.cos(r)*c:.42;e1(oi(t,s,a,l,1,.57),s.causeway,Math.max(.84,2.24*s.rainTemple))}if(s.roundLookout){let c=-.72+7.05*s.terraceSpread*Math.max(.8,s.roundLookout);n1(oi(t,s,c,-3.51,s.roundLookout,-.59),n,e)}if(s.courtWalls)for(let c of ge){let a=-.72+c*4.75*s.terraceSpread,l=oi(t,s,a,5.03,s.courtWalls,-c*Z/4);r1(l,e,c,s.courtRing),c===1&&qs(t,"brow",(h,u,f)=>l.world([-4.51+h,7.194+u,.086+f]))}s.chacMool&&o1(oi(t,s,-.72,3.31,s.chacMool,s.chacYaw*Z/360),t,e,s.chacWater)}var mh=[[0,1],[1,2],[2,3],[3,0]],Gc=0,ds=4,ln=5,a1=6,zi=12,Qn=25,Kt=26,Vi=27,Zt=126,ps=127,oa=-.72,ai=[-1,1];function Xe(s,[t,e,n],i=0,r=1){let c=Math.cos(i)*r,a=Math.sin(i)*r,l=([h,u,f])=>[t+c*h+a*f,e+r*u,n+c*f-a*h];return(h,u,f,o)=>s(l(h),l(u),l(f),o)}function ze(s,t,e,n,i,r){z(s,[0,(i+n)/2,0],t,(i-n)/2,e,r);let c=i-.004;ve(s,[-t,c,e],[t,c,e],[t,c,-e],[-t,c,-e],Gc)}function Oi(s,t,e,n,i,r,c){Mt(s,t,[[-i,e-n,r],[-i,e,r],[i,e,r],[i,e-n,r],[-i,e-n,r]],c,Math.PI/2)}function ra(s,t,e,n,i,r,c,a){let l=(o,d,p)=>[Math.sin(o)*d,Math.cos(o)*d,r+p],h=o=>[l(t,n,o),l(e,n,o),l(e,i,o),l(t,i,o)],u=h(c),f=h(-c);ve(s,u[0],u[1],u[2],u[3],a),ve(s,f[3],f[2],f[1],f[0],a);for(let[o,d]of mh)ve(s,u[d],u[o],f[o],f[d],a)}function Hc(s,t,e,n,i){let r=Xe(s,t,0,e);if(Mt(r,[0,0,0],[[-.31,.93,Kt],[.04,1,Zt],[.17,.91,Kt],[.17,.75,Zt],[.21,.68,n],[.39,.47,n],[.45,0,n]],i?8:16,Math.PI/2),!i)for(let a=0;a<4;a++){let l=a*Z/4;z(r,[.76*Math.sin(l),.76*Math.cos(l),.185],.062,.145,.062,Zt,l)}}function Wc(s,t,e,n){let i=Xe(s,t,0,e);if(Mt(i,[0,0,0],[[0,.34,Qn],[.12,.33,Zt],[.18,.23,ps],[.52,.185,Kt],[.54,.26,Zt],[.71,.11,Kt],[.91,0,Kt]],n?6:10),!n){for(let r=0;r<6;r++){let c=r*Z/6;z(i,[.206*Math.sin(c),.35,.206*Math.cos(c)],.018,.187,.022,Kt,0,c)}Mt(i,[0,.27,0],[[0,.223,Zt],[.032,.22,Zt]],10)}}function c1(s,t,e,n){let i=e*4.37;for(let a of ai){let l=Xe(s,[a*4.42,0,0]);ze(l,1.29,1.25,t,.36,Qn),ze(l,1.19,1.17,.36,.66,ln),ze(l,.96,.89,.66,.66+i,ds);let h=Xe(l,[0,.66+i,0]);for(let o of ai)z(l,[o*.805,.66+i/2,.937],.09,i/2,.117,zi),z(l,[o*.805,.66+i/2,1.06],.022,i/2,.014,Zt),z(h,[0,-.12,o*.957],1.09,.137,.097,Kt);z(h,[0,0,0],1.17,.084,1.19,ln),z(h,[0,.128,0],1.04,.047,1.13,Zt);let u=Xe(h,[a*.765,.17,0]),f=a<0?2.85:1.73;z(u,[0,.18,0],.71,.18,.82,Qn);for(let o of ai)z(u,[o*.405,.33+f/2,0],.165,f/2,.66,ds),z(u,[o*.405,.33+f/2,.68],.084,f/2,.056,zi),n||z(u,[o*.405,.33+f/2,.743],.018,f/2,.012,Zt);if(z(u,[0,f+.44,0],.74,.125,.89,ln),z(u,[0,f+.65,0],.58,.092,.68,Kt),Wc(u,[0,f+.72,0],.98,n),!n)for(let o=0;o<9;o++){let d=o%4===1?Vi:Zt;z(h,[(o-4)*.215,-.12,1.062],.051,.051,.023,d,Math.PI/4)}}let r=Xe(s,[0,.826+i,0]),c=Math.PI/35;for(let a=-17;a<=17;a++){let l=a*c,h=l-c*.5,u=l+c*.5,f=.83+(a%4===0?.068:.007*Math.sin(3*a)),o=a%4===0;ra(r,h,u,3.49,o?4.52:4.28+.049*Math.sin(7*a),0,f,o?ln:ds),ra(r,h,u,3.54,3.82,f,.05,zi),n||(ra(r,h,u,3.79,3.86,f+.065,.034,Zt),ra(r,h+.006,u-.006,3.62,3.69,f+.057,.023,o?Vi:Kt),o&&z(r,[4.085*Math.sin(l),4.085*Math.cos(l),f+.03],.123,.123,.054,Zt,l+Math.PI/4))}if(Oi(r,[0,4.18,.978],.65,.21,.164,Kt,n?14:32),Hc(r,[0,4.18,1.134],.537,ps,n),!n)for(let a=0;a<16;a++){let l=a*Z/16;z(r,[.68*Math.sin(l),4.18+.68*Math.cos(l),1.097],.042,a%2?.102:.19,.047,Zt,l)}}function l1(s,t,e,n){for(let i of ai){let r=Xe(s,[oa+i*5.83,0,.29]),c=2.24,a=i>0||e>2;for(let l=0;l<=e;l++){let h=Xe(r,[0,0,l*c]),u=l===e&&a,f=u?1.14+.28*i:3.97+.44*i;if(ze(h,.72,.67,t,.26,Qn),ze(h,.57,.57,.26,.54,ln),ze(h,.374,.38,.54,f,ds),u){z(h,[.04,f,.026],.335,.108,.351,ln,-.19);continue}if(z(h,[0,f-.21,0],.452,.086,.45,Kt),z(h,[0,f-.034,0],.527,.11,.534,ln),l===e||l===e-1&&a){Wc(h,[0,f+.07,0],.84,n);continue}if(z(h,[0,f+.238,c/2],.483,.171,c/2,ds),z(h,[0,f+.476,c/2],.555,.071,c/2,Qn),z(h,[-.49*i,f+.224,c/2],.051,.075,c/2,zi),!n){for(let o of ai)z(h,[-.38*i,f/2+.21,.261*o],.048,(f-.71)/2,.059,ln);for(let o=0;o<6;o++)z(h,[-.546*i,f+.224,(o+.5)*c/6],.016,.051,.051,o%3?Zt:ps)}}}}function h1(s,t,e,n,i){let r=Xe(s,[oa+e*4.28,0,1.31],-.67*e);ze(r,.88,.93,t,.45,Qn),ze(r,.73,.8,.45,1.21,ds),ze(r,.84,.89,1.21,1.36,Kt),ze(r,.78,.83,1.36,1.57,ln);let c=Xe(r,[0,1.57,0],0,n),a=(u,[f,o,d],p,m=0)=>{let g=Xe(c,u),x=([b,_,v])=>[b*f,_*o,v*d+_*m];Hr((b,_,v,y)=>g(x(b),x(_),x(v),y),[0,0,0],1,p,i?6:10)};a([0,.25,-.12],[.46,.286,.66],Qn),a([0,.923,-.135],[.525,.744,.811],ln,.35),a([0,1.77,.335],[.215,.858,.254],a1,.132),a([0,2.504,.515],[.316,.289,.39],zi,.054),Mt(c,[0,2.693,.538],[[0,.258,Kt],[.079,.284,Zt],[.124,.176,Kt],[.39,0,Kt]],8);for(let u of ai)if(a([u*.27,2.551,.672],[.061,.1,.103],Zt),a([u*.301,2.552,.696],[.042,.064,.061],Vi),a([u*.445,.848,-.237],[.181,.506,.769],zi,.467),!i)for(let f=0;f<7;f++){let o=u*(.61-.009*(f-3)**2),d=.762+.077*f;St(c,[o,d+.183,.256-.033*f],[o*.897,d-.39,-.587-.051*f],.041,f%3===0?Zt:Kt)}Mt(c,[0,2.12,.381],[[-.134,.236,Zt],[-.11,.246,Kt],[.048,.227,Zt],[.073,.224,Zt]],10);let l=i?4:9,h=(u,f)=>{let o=u/l,d=.128*(1-o),p=f*Z/8;return[d*Math.sin(p),2.484-.723*o*o+d*Math.cos(p),.798+1.12*o-.283*o*o]};for(let u=0;u<l;u++)for(let f=0;f<8;f++){let o=u===0||u===l-1?Zt:Kt;c(h(u,f),h(u+1,f),h(u,f+1),o),u<l-1&&c(h(u,f+1),h(u+1,f),h(u+1,f+1),o)}}function u1(s,t,e,n){let i=Xe(s,[-4.935,0,2.454]);ze(i,.98,.56,t,1.523,ds),ze(i,1.025,.56,1.523,1.662,ln);for(let l of ai)z(i,[l*.887,1.664,0],.038,.006,.56,Zt),z(i,[l*.755,1.664,0],.018,.006,.56,Kt);let r=Xe(s,[1.13,0,3.014]),c=(l,h,u)=>[-h*Math.cos(l*.059),u,h*Math.sin(l*.059)],a=(l,h,u,f,o,d)=>{let p=x=>[c(l,h,x),c(l+1,h,x),c(l+1,h+o,x),c(l,h+o,x)],m=p(u),g=p(f);ve(r,m[3],m[2],m[1],m[0],d);for(let[x,b]of mh)ve(r,m[x],m[b],g[b],g[x],d);if(f===t){let x=p(u-.004);ve(r,x[3],x[2],x[1],x[0],Gc)}};for(let l=0;l<e;l++){let h=1.662-.152*l,u=l<3?2.05:1.75+.074*Math.cos(6*l);if(a(l,5.04,h,t,u,l%4?ln:Qn),!n&&l%4===0){let f=(l+.5)*.059,o=5.04+.5*u;z(r,c(l+.5,o,h+.003),.107,.006,.107,Zt,0,Math.PI/4+f),z(r,c(l+.5,o,h+.012),.071,.005,.071,zi,0,Math.PI/4+f)}if(!n||l%4===0)for(let f of[5.14,4.864+u])a(l,f,h+.009,h-.025,.076,l%4?Kt:Vi)}}function ph(s,t,e,n){let i=Xe(s,[oa+1.92*e,0,4.86],-.29*e);ze(i,.425,.41,t,-.37,Qn),ze(i,.268,.211,-.37,1.645,ln),ze(i,.31,.256,1.645,1.753,Kt),z(i,[0,.691,.213],.198,.903,.031,Kt);for(let r of ai)z(i,[.19*r,.691,.249],.013,.91,.016,Zt);for(let r=0;r<=14;r++){let c=r%5===0,a=c?.158:.082;z(i,[a-.158,r/10,.248],a,c?.021:.012,.014,c?Vi:ps),!n&&r>0&&r%5===0&&z(i,[0,r/10,.282],.044,.044,.022,Zt,Math.PI/4)}Wc(i,[0,1.752,0],.768,n)}function f1(s,t,e,n){let i=Xe(s,[3.026,0,3.923],-.481);ze(i,1.05,.7,t,.28,Qn),ze(i,.886,.614,.28,.503,ln),ze(i,.566,.402,.503,.805,Kt);let r=Xe(i,[0,.804+1.37*e,0],0,e),c=[0,0,0],a=(h,u,f)=>[Math.sin(h)*u,Math.cos(h)*u,f],l=n?28:64;Oi(r,c,1.51,.224,.118,Kt,l),Oi(r,[0,0,.125],1.524,.048,.033,Zt,l),Oi(r,[0,0,.131],1.31,.039,.022,Vi,l),Oi(r,c,.972,.063,.062,Zt,l),Oi(r,c,.377,.076,.073,Kt,l/2),n||Oi(r,[0,0,.077],.914,.026,.019,Kt,l);for(let h=0;h<48;h++){let u=h%6===0,f=h*Z/48;if((u||!n)&&z(r,a(f,1.395,.138),u?.041:.017,u?.092:.043,.028,u?ps:Zt,f),!u)continue;let o=a(f,h%12===0?1.346:.968,.02),d=a(f,.28,.137),p=a(f-.371,.315,.019),m=a(f+.371,.315,.019);if(r(p,d,o,Zt),r(d,m,o,Kt),r(m,p,o,Qn),h%12===0&&Hc(r,a(f,.956,.107),.127,ps,n),!n){let g=f+Z/16,x=a(g,1.122,.031);Oi(r,x,.168,.034,.045,Kt,12),z(r,a(g,1.122,.116),.115,.115,.029,Zt,g+Math.PI/4),z(r,a(g,1.122,.154),.07,.07,.019,zi,g+Math.PI/4),z(r,a(g,1.122,.182),.034,.034,.016,ps,g+Math.PI/4)}}Hc(r,[0,0,.193],.374,Vi,n);for(let h of ai)St(r,[h*.264,-1.433,0],[h*.943,-1.071,0],.071,Kt),n||Hr(r,[h*1.492,0,0],.134,Zt,8)}function gh(s,t,e){if(!(s.relicGate||s.relicBays||s.relicIbis||s.relicSteps||s.relicGauge||s.relicDial))return 0;let n=(a,l,h,u)=>{u===Gc?t(a,l,h,4,.72):t(a,l,h,6+u%100/256,u===Kt||u===Vi?.38:1)},i=-s.depth-.23;if(s.relicGate&&c1(Xe(n,[oa,0,-1.034]),i,s.relicGate,e),s.relicBays&&l1(n,i,s.relicBays,e),s.relicIbis)for(let a of ai)h1(n,i,a,s.relicIbis,e);let r=0,c=(a,l,h,u)=>{r+=3,n(a,l,h,u)};return s.relicSteps&&u1(c,i,s.relicSteps,e),s.relicGauge&&ph(c,i,1,e),s.relicGauge>1&&ph(c,i,-1,e),s.relicDial&&f1(c,i,s.relicDial,e),r}var sn=[-1,1],aa=0,gs=32,Ve=33,xs=34,vt=35,Ie=36,Gt=37,ms=38,d1=39,qc=41,sr=44,Gr=45,ca=46,bh=47,p1=48,m1=49,g1=50,ir=53,Mi=54,xh=55,x1=95,Xc=96,yh=97;function ys({box:s,preview:t},e,n,i,r,c){let a=Math.ceil(2*r/1.45);for(let l=0;l<=a;l++){let h=r*(l*2/a-1);s(e+(c?0:h),n+.5,i+(c?h:0),.026,.51,.026,vt)}for(let l of[.51,1.02])t&&l<1||s(e,n+l,i,c?.025:r,.026,c?r:.025,l>1?Gt:vt)}function Yc({box:s,rod:t,preview:e},n,i,r,c){let a=(l,h,u=0)=>[n+c*l,i+h,r+u];for(let l of sn){let h=a(.049*l,.094,.14*l);s(...h,.152,.09,.074,Mi);let u=a(-.053,.57,l*.097);t(h,u,.071,vt,6),t(u,a(.042,.915,l*.09),.094,vt,6);let f=a(.02,1.117,l*.229);t(a(.039,1.361,l*.186),f,.079,Xc,6),e||t(a(.029,1.273,l*.202),a(.026,1.224,l*.211),.084,yh,6),t(f,a(-.223,1.126,.093*l),.068,vt,6,!0)}s(...a(.025,1.157),.139,.274,.174,Xc,.112,.21),s(...a(.018,1.196),.14,.034,.202,yh),s(...a(.19,1.17),.061,.196,.128,vt),t(a(0,1.386),a(-.043,1.627),.117,Mi,8,!0),t(a(-.034,1.609),a(-.043,1.728),.148,Xc,8,!0),t(a(-.061,1.589),a(-.061,1.621),.157,Gt,8),e||s(...a(-.163,1.547),.023,.038,.096,sr)}function y1(s,t){let{box:e,rod:n,light:i,preview:r}=s,c=6.48+t.citySluice,a=c+1.03,l=-t.depth-.3,h=t.cityChannel+2.42;if(e(-.72,(6.18+l)/2,-5.57,h,(6.18-l)/2,2.29,aa),e(-.72,3.1,-3.341,2.72,3.2,.105,Ve),e(-.72,6.295,-3.63,2.72,.119,.39,vt),e(-.72,6.417,-3.284,2.75,.024,.103,Gt),e(-.72,6.156,-3.291,2.47,.042,.036,xh),!t.riverEnabled){e(-.72,6.19,-4.72,2.73,.037,1.51,vt),e(-.72,(a+6.09)/2,-5.73,2.86,(a-6.09)/2,.26,Mi),e(-.72,a-.14,-4.56,2.82,.13,1.19,vt),e(-.72,6.57,-5.392,1.89,.061,.048,xh);for(let u=-7;u<=7;u++)e(-.72+.259*u,(a+6.21)*.5,-5.239,.028,(a-6.21)*.5,.048,vt)}for(let u=-3;u<=3;u++)e(-.72+u*.68,3.06,-3.239,.049,3.11,.051,vt),r||e(-.72+u*.68,1.21,-3.163,.079,.058,.036,Ie);for(let u of[.46,2.37,4.28])e(-.72,u,-3.196,2.33,.043,.031,vt);e(-.72,c+.372,-3.98,2.53,.37,.135,Ve),e(-.72,c+.078,-3.818,2.53,.08,.069,vt),e(-.72,c+.647,-3.805,2.53,.069,.053,Gt);for(let u=-3;u<=3;u++)e(-.72+u*.71,c+.355,-3.782,.028,.28,.064,vt);for(let u of sn){let f=S=>-.72+u*S,o=u<0?sr:Gr,d=f(2.56),p=f(t.cityChannel),m=(h-2.37)*.5,g=f(2.37+m);e(g,3,-3.44,m,3.34,.51,gs),e(g,(a+5.84)/2,-4.53,m,(a-5.84)/2,1.27,Ve),e(1.18*u,.106,.49,.124,.312,.51,x1),e(d,(a-.27)/2,-2.9,.429,(a+.27)/2,.419,gs,.342,.286),e(d,a-.048,-2.85,.455,.138,.451,vt),e(d,3.24,-2.44,.284,2.93,.123,vt),e(d,3.13,-2.28,.194,2.49,.057,Mi),i(d,3.15,-2.215,.053,2.39,o);for(let S of sn)e(d+.235*S,3.21,-2.298,.033,2.83,.051,Gt);for(let S=0;S<7;S++){let w=.54+S*.843;e(d,w,-2.199,.291,.046,.064,Ie),r||(e(d+u*.233,w,-2.121,.042,.042,.018,Gt),e(d-u*.229,w,-2.12,.041,.043,.017,Gt))}e(d,6.869,-2.451,.312,.602,.127,Ve),i(d,6.79,-2.27,.099,.241,bh);let x=f(1.57);n([x,c+.211,-3.643],[x,a+.13,-3.643],.081,Gt,8),n([x,c+.436,-3.643],[x,a-.131,-3.643],.141,Ie,10,!0),e(x,c+.28,-3.637,.123,.092,.148,vt),i(f(.804),c+.053,-3.721,.594,.036,o),e(f(1.986),c+.075,-3.712,.411,.081,.054,ms);let b=(t.cityChannel-2.65)*.5+.68;e(f(2.37+b),6.096,-2.477,b,.113,.659,xs),ys(s,f(2.62+b),6.206,-1.892,b-.233,!1);let _=p+u*.37,v=c+2.2+u*.48,y=S=>[_,S,-4.41];n(y(a-.36),y(a+.216),.422,vt,12,!0),n(y(a+.148),y(a+.204),.439,Gt,12),n(y(a-.23),y(v-.06),.337,Ie,r?9:15),n(y(v-.45),y(v-.248),.367,o,12),n(y(v-.245),y(v),.397,vt,12,!0),n(y(v),y(v+.013),.304,Mi,12,!0),e(_+u*.59,a+.495,-4.51,.328,.497,.486,ir);let M=Math.ceil((a-6.21)/.31),T=f(3.203);for(let S of sn)e(T+S*.231,(a+6.788)*.5,-2.666,.024,(a-5.622)*.5,.035,Gt);for(let S=0;S<M;S++)e(T,6.307+S*(a-6.255)/M,-2.65,.243,.021,.031,Gt)}e(-.72,a-.131,-3.314,h,.131,.779,vt),e(-.72,a-.151,-2.523,2.23,.12,.057,Ve),e(-.72,a-.261,-2.453,2.13,.032,.067,Gt),ys(s,-.72,a,-2.609,2.886,!1),t.cityWorks>.82&&Yc(s,-.72+1.79,a,-3.015,1)}function b1({rod:s,box:t,preview:e},n,i){let r=Math.round(n.cityPipes);if(!r)return;let c=7.51+n.citySluice;for(let l=0;l<r;l++){let h=-.72+i*(3.227+l*.404),u=l%2?.117:.168,f=5.55-.283*l,o=(m,g=-2.044)=>[h,m,g];s(o(-.29),o(f-.34),u,Ie,e?6:10);let d=m=>o(f-.34+.34*Math.sin(m*Math.PI/2),-2.384+.34*Math.cos(m*Math.PI/2)),p=e?3:6;for(let m=0;m<p;m++)s(d(m/p),d((m+1)/p),u,Ie,e?6:10);s(d(1),o(f,-3.04),u,Ie,e?6:10);for(let m of[.45,1.86,3.36,f-.57])s(o(m-.06),o(m+.06),u+.034,Gt,8,!0);if(l===0){let m=[h,2.51,-1.51];s(o(2.51),m,.079,Gt,8,!0);let g=b=>[h+.312*Math.cos(b),2.51+.312*Math.sin(b),-1.507],x=e?8:16;for(let b=0;b<x;b++){let _=b*2*Math.PI/x,v=g(_);s(v,g((b+1)*2*Math.PI/x),.035,Ie,5),b%(x/4)===0&&s(m,v,.024,Gt,4)}}e||(s(o(f,-2.85),o(f,-2.742),u+.054,ms,10,!0),s(o(.58),o(.78),u+.011,vt,8))}for(let l of[.45,1.86,3.36]){let h=-.72+i*(3.228+(r-1)*.202);t(h,l,-1.813,r*.207,.054,.051,vt);for(let u of sn)t(h+u*(r*.206),l,-2.386,.042,.047,.566,vt)}let a=-.72+i*(n.cityChannel+1.05);t(a,c+.041,-3.285,.96,.088,.521,xs),t(a,c+.537,-3.061,.54,.41,.387,ir),t(a,c+.984,-3.061,.567,.059,.397,Gt)}function _1(s,t,e,n,i){let{box:r,rod:c,preview:a}=s,l=-.72+e*t.cityChannel,h=A=>l+e*A,u=t.outfallHeight,f=.5*t.outfallWidth,o=u-f-.113,d=u-f>i+.28,p=e===-1?sr:Gr,m=h(2.49),g=A=>[m,A,n];r(h(.824),o,n,1.001,.098,f+.182,vt),r(h(.791),o+.095,n,.925,.034,f+.162,Ve),r(h(-.188),o,n,.041,.072,f+.169,ms),r(h(-.183),u+f+.11,n,.091,.072,.131,bh),c([h(-.435),u,n],[h(-.368),u,n],f+.061,p,a?10:18,!0);let x=h(.258),b=u+f+.29;c([x,u+f,n],[x,b,n],.046,Gt,6),c([x,b,n-.092],[x,b,n+.084],.167,vt,12,!0),c([x,b,n+.085],[x,b,n+.091],.131,ca,12,!0),a||c([x,b,n+.102],[x+.055,b+.087,n+.102],.017,Mi,5,!0);for(let A of sn){let C=n+A*(f+.13);o>.67&&c([h(-.07),o-.037,C],[h(1.16),Math.max(.32,o-.88),C],.058,Gt,5),r(h(.59),o-.078,C,.752,.081,.051,Ie)}if(!d){if(u+f+.091>i){let A=(u+f+.29-i)/2;r(m,i+A,n,.782,A,f+.178,Ve),r(m,i+A*2,n,.842,.065,f+.216,vt)}return}let _=Math.max(i+.16,u-f-1.31),v=u-i>2.4,y=u+f+(v?2.27:1.57),M=_-.167;if(M>i){let A=Math.max(1,Math.ceil((M-i)/2.42));for(let C of sn){let P=n+.779*C;for(let I of[.264,1.73,3.27])r(h(I),(M+i)/2,P,.112,(M-i)/2,.102,vt),r(h(I),i+.119,P,.204,.142,.2,Gt);for(let I=0;I<A;I++){let L=i+(M-i)*I/A,F=i+(M-i)*(I+1)/A;r(h(1.774),L,P,1.638,.104,.125,vt);for(let N of[0,1.49])c([h(.26+N),L,P],[h(1.744+N),F,P],.072,Gt,4),a||c([h(.26+N),F,P],[h(1.744+N),L,P],.06,Ie,4)}}c([h(1.11),i-.08,n],[h(1.11),o,n],.227,Ie,10),c([h(1.11),o-.21,n],[h(1.11),o+.08,n],.276,Gt,10,!0)}if(r(h(1.896),_-.116,n,1.918,.117,1.024,vt),r(h(1.897),_-.132,n+1.022,1.851,.063,.029,Gt),r(h(.633),_-.134,n+1.071,.373,.054,.028,p),r(h(1.31),o-.158,n,.894,.075,f+.15,vt),o-_>.14)for(let A of sn)r(h(.637),(_+o)/2,n+A*(f+.129),.084,(o-_)/2,.074,vt);let T=a?12:20,S=v&&t.outfallCount<=2?1.254:.881,w=y-(v?.728:.461),E=(A,C,P)=>[m+Math.sin(P*2*Math.PI/T)*S*C,A,n+Math.cos(P*2*Math.PI/T)*S*C],R=[[_,.79,vt],[_+.224,1,Ve],[w,1,Ie],[w+.158,.947,Ve],[y-.091,.64,Gt],[y,.43,vt]];for(let[A,[C,P,I]]of R.entries()){let L=R[A+1];if(!L)break;let[F,N]=L;for(let k=0;k<T;k++)s.face(E(C,P,k),E(C,P,k+1),E(F,N,k+1),E(F,N,k),I),!a&&A===1&&c(E(C,1,k),E(F,1,k),.039,vt,5)}c(g(y-.049),g(y+.024),.53*S,vt,T,!0);for(let A of[_+.11,u+f+.202,w])c(g(A-.069),g(A+.069),S+.042,Gt,T,!0);if(c(g(w-.255),g(w-.124),S+.022,p,T),c(g(y),g(y+.35),.217,vt,T,!0),c(g(y+.34),g(y+.471),.178,p1,T,!0),v&&t.outfallCount<=2){r(h(1.934),_-.154,n,2.014,.121,S+.483,xs),ys(s,h(1.92),_,n+S+.41,1.827,!1);let A=w-.5;for(let C=0;C<T;C++){let P=E(A,1.16,C),I=E(A,1.16,C+1),L=E(A+.576,1.16,C),F=E(A+.576,1.16,C+1);c(P,I,.056,vt,5),c(L,F,.029,Gt,5),C%2===0&&(c(P,L,.026,vt,4),c(E(A,.976,C),P,.042,Gt,5))}e===1&&Yc(s,h(.69),_,n+1.11,e)}}function v1(s,t,e){let{box:n,rod:i,preview:r}=s,c=-.72+e*t.cityChannel,a=x=>c+e*x,l=e<0?sr:Gr,h=.465,u=h+6.09*t.cityWorks,f=-t.depth-.28,o=Math.ceil((Math.round(t.outfallCount)-(e<0?0:1))/2),d=-3.8,p=9.76,m=(d+p)/2,g=(p-d)/2;if(n(a(2.56),(f+.312)/2,m,2.53,(.312-f)/2,g,aa),n(a(2.555),-.013,m,2.578,.369,g+.016,gs),n(a(2.55),.389,m,2.625,.076,g+.048,xs),t.cityWorks>0){n(a(3.243),(u+h)/2,m,1.981,(u-h)/2,g,gs),n(a(3.243),u-.074,m,2.119,.087,g+.065,Ve);let x=Math.max(1,Math.floor((u-h)/2.64)),b=(u-h)/x;for(let _=-1;_<=4;_++){let v=-.27+2.18*_,y=_>=0&&_<o,M=v+.989;n(a(1.182),(h+u)/2,M,.146,(u-h)/2,.093,Ve),_<4&&(n(a(-.081),.274,v,.044,.031,.84,l),n(a(-.114),.058,M,.099,.39,.135,Mi),n(a(-.116),.441,M,.107,.06,.148,ms));for(let T=0;T<x;T++){let S=h+b*T,w=S+b,E=y&&Math.abs(w-t.outfallHeight)<.5*t.outfallWidth+.268,R=y&&t.outfallHeight+.5*t.outfallWidth>S&&t.outfallHeight-.5*t.outfallWidth<w,A=v-.994,C=v+.994;if(R)n(a(1.189),(w+S)/2,v,.121,b*.451,.898,vt),n(a(1.065),(w+S)/2,v,.047,b*.411,.831,ir);else if(b>2.23&&(_===3||_===1&&T===0))n(a(1.198),S+1.061,v,.081,1.062,.57,vt),n(a(1.093),S+1.03,v,.043,1.029,.451,Ve),n(a(1.048),S+1.576,v,.014,.279,.366,Mi),n(a(1.027),S+1.572,v,.011,.223,.307,qc),n(a(1.012),S+1.054,v+.318,.046,.027,.101,Gt),n(a(1.066),S+2.177,v,.18,.082,.428,vt),n(a(1.042),S+2.117,v,.136,.037,.314,ca);else if(b>1.26){let P=(_+T+(e<0?0:1))%3,I=w-.875;if(n(a(1.231),I,v,.069,.491,.836,vt),n(a(1.163),I,v,.027,.437,.743,P===1?ir:qc),!r){for(let L of sn)n(a(1.089),I,v+.456*L,.054,.46,.032,Gt);n(a(1.167),I-.484,v,.233,.052,.874,Ve)}}if(E||(n(a(.744),w-.095,v,.593,.087,1.09,xs),n(a(.152),w-.109,v,.087,.116,1.091,vt),(_+2*T)%3!==1?n(a(.194),w-.192,v,.099,.041,.708,l):n(a(.051),w-.103,v,.031,.077,.516,ms),b>1.08&&i([a(.274),w-.184,M],[a(1.196),w-.863,M],.078,vt,4),(!y||t.outfallHeight+.5*t.outfallWidth<=w||t.outfallHeight-.5*t.outfallWidth>w+1.1)&&ys(s,a(.181),w,v,1.088,!0)),!r)for(let P of[A,C])n(a(1.063),(w+S)/2,P,.053,b*.499,.025,Gt)}}if(u>2.92){let v=Math.ceil((u-h)/.302),y=a(.684);for(let M of sn)n(y+.237*M,(u+h)/2+.446,6.184,.026,(u-h)/2+.45,.036,Gt);for(let M=1;M<=v;M++)n(y,h+(u-h)*M/v,6.184,.251,.025,.033,vt);n(y,u-.094,6.184,.367,.093,.197,ms),o<2&&(n(a(2.35),u+.36,2.851,1.041,.356,.937,ir),n(a(2.35),u+.781,2.851,1.083,.071,.985,Ve),e<0&&o===1&&t.outfallHeight<u-1.1&&Yc(s,a(.673),u,1.475,e))}}else o>0&&n(a(2.41),.321,-.27+1.09*(o-1),1.43,.149,1.09*o,gs);for(let x=0;x<o;x++)_1(s,t,e,-.27+x*2.18,u);if(t.cityWorks&&o>=2){let x=u+.74,b=Math.min(2,Math.max(1,Math.round(t.cityPipes)));n(a(4.38),u+.09,m,.746,.079,g,xs),ys(s,a(5.02),u+.162,m,g,!0);for(let _=0;_<b;_++){let v=3.977+.61*_,y=T=>[a(v),x,T],M=_===0?.236:.169;i(y(-3.124),y(8.695),M,Ie,10,!0),i(y(8.627),[a(v),u-.14,8.627],M,Ie,8,!0);for(let T=0;T<6;T++){let S=-2.15+T*1.984;n(a(v),x-.337,S,.17,.29,.152,vt),i(y(S-.069),y(S+.069),M+.065,T%2?Gt:ms,10,!0)}}for(let _=0;_<o;_++){let v=-.27+_*2.18,y=Math.min(x,t.outfallHeight);i([a(2.49),y,v],[a(3.98),y,v],.159,Ie,8,!0),y<x&&i([a(3.98),y,v],[a(3.98),x,v],.157,Ie,8,!0),y<t.outfallHeight&&i([a(2.49),y,v],[a(2.49),t.outfallHeight,v],.162,Ie,8,!0)}}}function M1(s,t){let{box:e,rod:n,preview:i}=s,r=-t.depth-.32,c=t.basin-10,a=-16;e(-.72,(r+.11)*.5,-11.22,9,(.11-r)*.5,5.16,aa),e(-.72,.108,-11.23,9.01,.058,5.21,Ve),e(-.72,-.048,-73.9,96,.111,58.07,Ve);for(let l of sn){let h=m=>-.72+l*(t.cityChannel+m),u=l<0?sr:Gr,f=c-a;e(h(15.08),(r+.11)*.5,a+f*.5,15,(.11-r)*.5,f*.5,aa),e(h(45.08),.092,a+f*.5,45.026,.071,f*.5,Ve);let o=(9.76+c)*.5,d=(c-9.76)*.5;e(h(1.96),.12,o,1.989,.265,d,gs),e(h(1.96),.425,o,2.058,.04,d,xs);for(let m=11.16;m<c-.9;m+=2.56)e(h(.03),.251,m,.079,.041,1.12,u),e(h(.69),.741,m,.107,.276,.106,vt),e(h(.69),1.041,m,.089,.072,.091,ca);if(!t.cityWorks)continue;for(let m=0;m<3;m++){let g=-3.68+6.39*m,x=1.84+1.37*t.cityWorks+.82*((m+(l>0?1:0))%3),b=h(9.29);e(b,x*.5,g,2.37,x*.5,2.87,Ve),e(b,x+.06,g,2.469,.093,2.931,vt),e(h(6.921),x-.763,g,.101,.458,2.49,qc),e(h(6.824),x-.185,g,.016,.041,2.619,u);for(let _ of sn){let v=M=>[b,M,g+1.344*_],y=x+.98+(m===0?2.18*_+2.49:.13*_);n(v(x),v(y),.551,Ie,i?6:10,!0),n(v(y-.24),v(y-.11),.638,Gt,i?6:10,!0),n(v(y),v(y+.012),.45,Mi,i?6:10,!0)}}let p=h(8.78);e(p,.272,-10.66,3.932,.134,3.82,gs);for(let m=-1;m<=1;m++){let g=p+m*2.47,x=2.24+.19*m;e(g,(x+.39)/2,-10.31,.875,(x-.39)/2,2.31,vt),e(g,1.31,-7.972,.796,.628,.052,ir),e(g,x,-10.31,.914,.074,2.46,Gt);for(let b of sn){let _=g+.51*b;n([_,x,-9.31],[_,x+.732,-9.31],.097,Ie,6,!0),e(_,x+.77,-9.31,.101,.045,.102,m?vt:ca)}}ys(s,p,.405,-6.91,3.856,!1),ys(s,h(4.945),.405,-10.67,3.764,!0)}}function S1({box:s,rod:t,preview:e},n,i){let r=-.72+i*n.cityChannel,c=i<0?sr:Gr;for(let a=i<0?0:1;a<Math.round(n.citySigns);a+=2){let l=Math.floor(a/2),h=.82+2.18*l,u=r-i*(.504+.089*(l%2)),f=5.17+Math.sin(a*2.73)*.95+.58*l,o=.378+.083*(a%3),d=1.196+.183*(a%2),p=r+i*.362;s(p,f*.5+d*.51,h-.189,.069,f*.5+d*.51,.086,vt);for(let m of sn)s((u+p)*.5,f+m*d*.69,h-.119,.51,.05,.091,Gt),s(u+m*o,f,h,.033,d,.087,m===i?c:Gt);if(s(u,f,h,o+.063,d+.094,.094,vt),s(u,f,h+.124,o,d,.023,a%3===0?g1:m1),s(u+i*o,f,h+.158,.024,d,.038,c),s(u,f-d,h+.141,o,.023,.026,c),l===0){let m=r+i*.544,g=7.51+n.citySluice;for(let x=0;x<(e?1:3);x++){let b=_=>[p+(m-p+.146*x)*_,(f+d)*(1-_)+g*_-4*_*(1-_)*(.772+x*.238),h-.176-_*3.7];for(let _=0;_<9;_++)t(b(_/9),b((_+1)/9),.018,d1,4)}}}}function _h(s,t){M1(s,t),y1(s,t);for(let e of sn)v1(s,t,e),b1(s,t,e),S1(s,t,e)}var be=-.72,xe=[-1,1],rr=2*Math.PI,jc=0,w1=32,T1=34,hn=35,Wr=37,A1=39,E1=46,Mh=48,ha=53,Ct=56,yt=57,Qt=58,Si=59,fe=60,or=61,Jc=62,Hi=63,P1=92,Zc=93,C1=94,bs=95,cr=96,vh=97,R1=98,la=99;function ar(s,t,e,n,i,r){let c=(a,[l,h])=>[t+h*Math.sin(a*rr/i),e+l,n+h*Math.cos(a*rr/i)];for(let[a,l]of r.entries()){let h=r[a+1];if(!h)break;for(let u=0;u<i;u++)s.face(c(u,l),c(u+1,l),c(u+1,h),c(u,h),l[2])}}function I1(s,t){let{box:e,face:n,rod:i,preview:r}=s,c=Zo(t,0)[0],a=-3.9,l=t.cityChannel+.63,h=2.35,u=-t.depth,f=r?6:12,o=(b,_,v)=>{let y=Math.floor(b/(f+1))%4,M=(y+b%(f+1)/f)*Math.PI*.5,T=be+(y<2?1:-1)*(l-h),S=y===0||y===3?c-h:a+h;return[T+(h+v)*Math.sin(M),_,S+(h+v)*Math.cos(M)]},d=[[u,0,vh],[.18,0,yt],[.24,-.046,Ct],[.32,-.052,Ct],[.32,.45,yt],[.22,.53,Qt],[-.07,.52,yt],[-.12,.53,Ct],[-.26,.46,Qt],[u+.14,.04,yt],[u-.22,-.88,Qt]];for(let b=0;b<(f+1)*4;b++){for(let[y,[M,T,S]]of d.entries()){let w=d[y+1];if(!w)break;let[E,R]=w;n(o(b,M,T),o(b,E,R),o(b+1,E,R),o(b+1,M,T),S)}n(o(b,.15,.02),o(b+1,.15,.02),o(b+1,.15,.41),o(b,.15,.41),jc);let _=[be,u,0],v=[be,u-.22,0];s.cap(_,o(b,u,0),o(b+1,u,0),vh),s.cap(v,o(b+1,u-.22,-.88),o(b,u-.22,-.88),Qt),b%(f+1)%(f/3)===0&&(i(o(b,-.07,.54),o(b,u+.12,.08),.1,Ct,6),i(o(b,.32,.23),o(b,.43,.23),.083,cr,6,!0))}let m=(l-h)/3.5;for(let b=-3;b<=3;b++){let _=be+b*m,v=b===2?fe:hn;if(e(_,-.47,c+.467,m*.43,.179,.039,v),e(_,-.47,c+.514,m*.34,.064,.031,b===0?cr:ha),!r)for(let y of xe)i([_+y*m*.433,-.14,c+.537],[_+y*m*.405,u+.11,c+.066],.046,yt,5),e(_+y*m*.382,-.45,c+.54,.031,.039,.032,Wr)}let g=be+l-.13,x=c-2.7;e(g,.14,x,.18,.36,.92,Qt),e(g-.06,.52,x,.27,.039,.98,yt);for(let b=-5;b<=5;b++)e(g-.197,.12,x+b*.157,.03,.23,.018,Wr);for(let b of xe){let _=be+b*(l+.4),v=b===1?6:4,y=Math.min(3.36,c-.89);for(let M=0;M<v;M++){let T=-1.55+y*M/v;e(_,.27+M*.105,T,.53,.078,.5*y/v,Ct),e(_+b*.45,.54+M*.105,T,.026,.27,.026,fe),M&&i([_+b*.45,.698+M*.105,T-y/v],[_+b*.45,.803+M*.105,T],.035,yt,5)}e(_,.23,-1.55+.5*y,.5,.23,.47*y,Qt);for(let M=0;M<3;M++){let T=-.94+M*(c-1.74)/2;e(_,.37,T,.15,.056,.23,yt),e(_,.54,T,.075,.14,.085,Qt),e(_,.68,T,.14,.036,.14,yt)}}}function Sh(s,t){let e=Math.imul(t+13,2654435761)^Math.imul(s+37,2246822507);return()=>(e=Math.imul(e,1664525)+1013904223>>>0,e/4294967296)}function Kc(s,t,e,n,i,r){ar(s,t,e,n,s.preview?10:18,[[0,i,Ct],[.08*i,i,Hi],[.23*i,.92*i,yt],[.29*i,1.06*i,r],[.55*i,.91*i,r],[.78*i,.63*i,r],[.92*i,.24*i,yt],[.98*i,.17*i,yt],[1.4*i,.02*i,yt]]),s.box(t,e+1.42*i,n,.047,.069,.047,Mh)}function L1(s,t){let{box:e,rod:n,preview:i}=s;for(let r=0;r<Math.round(t.cityTowers);r++){let c=Sh(t.citySeed,r),a=Math.floor(r/8),l=Math.floor(r%8/2),h=r%2?1:-1,u=a===0,f=8.2*t.citySpread,o=u?.5*t.cityOpenSpan+5.1:(a%2?1.4:4.5)-(a>1?4:0),d=be+h*(o+(l+.34*c())*f)*(1+.18*a),p=-11.5-t.citySetback-a*11.1-c()*5.4,m=(1.42+1.35*c())*Math.sqrt(t.citySpread),g=-.83+t.cityLift*(.46+.88*c())-.87*a,x=(6+c()*13+a*1.21)*t.cityHeight,b=m*(.67+.21*c()),_=u&&!i?20:a<2?12:7,v=r%3===1?yt:fe;if(ar(s,d,g,p,_,[[-1.38*m,.07*m,yt],[-1.13*m,.23*m,Qt],[-.87*m,.34*m,cr],[-.82*m,.41*m,Qt],[-.42*m,m,Ct],[-.18*m,1.29*m,yt],[-.14*m,1.36*m,Qt],[0,1.36*m,Ct],[.06*m,1.33*m,Ct],[.06*m,.03,Ct]]),u||!i&&a<3){for(let M=0;M<8;M++){let T=Math.sin(rr*M/8)*m,S=Math.cos(rr*M/8)*m;n([d+T*.24,g-1.13*m,p+S*.24],[d+T*1.28,g-.17*m,p+S*1.28],.08,Ct,5)}let y=d+h*.83*m;e(y,g+x*.18,p,m*.29,x*.18,m*.32,la),e(y,g+x*.36,p,m*.34,.12,m*.35,Ct),e(y,g+x*.36+.39,p,m*.19,.32,m*.18,fe,.04,.05)}if(r%4===3||r%5===2){e(d,g+x*.35,p,b,x*.35,b*.71,la),e(d,g+x*.7,p,b+.17,.18,b*.74,Ct),e(d,g+x*.845,p,b*.75,x*.155,b*.64,or),e(d,g+x,p,b*.76,.13,b*.7,v),e(d,g+x+.67,p,.045,.67,.044,Wr);for(let y of xe)e(d+y*b*.85,g+x*.38,p+b*.71,.11,x*.38,.14,Ct)}else{if(ar(s,d,g,p,_,[[0,b,or],[.54*x,b*.88,Ct],[.54*x+.22,b,Qt],[.54*x+.44,b*.94,or],[x-.7,b*.66,Ct],[x-.53,b*.82,Hi],[x-.19,b*.82,yt],[x,b*.84,Ct],[x,.03,Ct]]),u||!i&&a<3)for(let y=0;y<7;y++){let M=Math.sin(rr*y/7)*b,T=Math.cos(rr*y/7)*b;n([d+M,g,p+T],[d+M*.69,g+x-.43,p+T*.69],.092,Ct,5)}r%3!==0?Kc(s,d,g+x,p,.68*b,v):(e(d,g+x+.54*b,p,.42*b,.54*b,.42*b,fe,.14,.14),e(d,g+x+1.09*b+1,p,.043,1,.043,yt))}if((u||a===1)&&r%3!==1)for(let y of xe){let M=d+y*.81*m,T=p+.54*m,S=x*(.25+.34*c()),w=m*(.16+.18*c());ar(s,M,g,T,i?6:9,[[0,w,la],[S*.77,w,Ct],[S*.78+.09,w*1.15,or],[S,w*.96,fe],[S+w*.43,w*.84,yt],[S+1.1*w,.034,yt]]),i||(e(M,g+S+w+.61,T,.035,.64,.039,hn),e(M,g+S+w+1.31,T,.051,.069,.05,Mh))}if(!i&&u){let y=d-h*1.12*m;e(y,g-1.1,p,.096,1.11,.088,hn),e(y,g-2.26,p,.072,.108,.076,E1)}}}function D1(s,t,e,n,i,r){let{box:c,rod:a,face:l}=s;for(let h of xe){let u=t+h*.39,f=t+h*i,o=(d,p,m=0)=>[u+(f-u)*d,e+m+.57*Math.sin(Math.PI*d)+.22*(1-d),n+r*p];for(let d=0;d<9;d++){let p=d/9,m=(d+1)/9,g=h>0?p:m,x=h>0?m:p;l(o(g,1),o(x,1),o(x,-1),o(g,-1),yt),l(o(g,-1,-.12),o(x,-1,-.12),o(x,1,-.12),o(g,1,-.12),Qt);for(let b of xe)l(o(p,b,-.13),o(m,b,-.13),o(m,b),o(p,b),Ct),s.preview||a(o(p,b,-.14),o(m,b,-.14),.026,yt,4);d%3===0&&a(o(p,1),o(p,-1),.047,fe,5)}for(let d of xe){let p=t+h*(i-.49),m=n+d*(r-.45);c(p,e-1.14,m,.075,1.29,.078,fe),a([p,e-.62,m],[p-h*.81,e+.24,m],.057,yt,5),a([p,e+.08,m],[u,e+.14,m],.07,hn,5),c(p,e-.76,m,.105,.18,.11,Hi)}}}function F1(s,t,e,n){let{box:i,rod:r}=s;for(let c of xe)r([t+.16*c,e+.05,n+.08*c],[t+.089*c,e+.79,n],.079,Qt,5),r([t+.18*c,e+1.25,n],[t+.24*c,e+.88,n+.11],.063,Si,5);i(t,e+1,n,.16,.31,.118,Si,.205,.127),i(t,e+1.12,n,.205,.044,.133,Ct),i(t,e+1.47,n,.123,.147,.11,yt),i(t,e+1.62,n,.17,.054,.149,Si,.117,.128)}function N1(s,t){let{box:e,rod:n,preview:i}=s,r=-4.12,c=be-t-2.91,a=6.77;e(c,a-.28,r,3.15,.26,2.5,Qt),e(c,a-.09,r,3.23,.09,2.62,Ct),e(c+2.03,a-.81,r,.89,.36,1.67,fe,1.09,2.03);for(let p of xe){let m=r+1.42*p;n([c+2.03,4.76,m],[c-1.81,a-.49,m],.13,yt,7),e(c+.25,a-.56,m,2.56,.097,.14,hn)}e(c,a+1.13,r-1.46,3,1.14,.81,Qt,2.84,.76,.16);for(let p=0;p<3;p++){let m=c+(p-1)*1.9;if(e(m,a+1.03,r-.58,.84,1.04,.1,yt),e(m,a+.95,r-.43,.74,.95,.07,p===2?Hi:ha),e(m,a+2.19,r-.41,.74,.081,.11,Hi),p!==2&&e(m,a+.26,r-.33,.27,.046,.038,Ct),!i)for(let g of xe)e(m+.74*g,a+1,r-.31,.045,1,.057,hn)}D1(s,c,a+2.46,r,3.66,2.63);let l=.143;for(let p=0;p<12;p++){let m=r+2.48+.21*p;if(e(c-1.63,a-.066-l*p,m,.663,.074,.126,Ct),p%3===0)for(let g of xe)e(c-1.63+g*.61,a+.27-l*p,m,.029,.31,.031,fe)}for(let p of xe){let m=c-1.63+p*.61;n([m,a+.58,r+2.48],[m,a+.58-l*11,r+4.79],.042,yt,6),n([m,a-.18,r+2.44],[m,a-.18-l*11,r+4.79],.097,fe,5)}let h=a-.27-11*l;e(c-1.63,h,r+5.03,1.23,.19,.54,Qt),e(c-2.63,h,r+3.47,.41,.19,1.62,Qt),e(c-2.63,h+.19,r+3.47,.42,.038,1.62,Ct),e(c-2.63,h-.27,r+1.8,.47,.31,.39,fe),e(c-2.97,h+.73,r+3.51,.037,.041,1.71,yt);for(let p of[2.02,3.63,5.13])e(c-2.97,h+.45,r+p,.039,.29,.039,hn);e(c-1.67,h+.76,r+5.46,1.25,.041,.04,yt);for(let p of xe)e(c-1.67+p*1.22,h+.45,r+5.46,.045,.31,.043,hn);n([c-1.63,a-.55-11*l,r+5.02],[c-.7,a-2.51,r+1.24],.139,yt),e(c-2.84,a+.37,r+2.57,.4,.034,.039,fe),e(c-.19,a+.37,r+2.57,.81,.034,.039,fe);for(let p of[-3.17,-2.48,-.96,.54])e(c+p,a+.186,r+2.57,.024,.184,.022,yt);F1(s,c+2.03,a,r+1.63);let u=c+1.19,f=r+3.14;e(u,a+1.46,r+1.34,.105,1.47,.11,fe),e(u,a+2.91,r+2.24,.12,.128,1.4,Si),n([u,a+1.64,r+1.34],[u,a+2.91,r+3.23],.081,yt),n([u-.18,a+2.76,f],[u+.18,a+2.76,f],.16,hn,10,!0);for(let p of xe)e(u+.29*p,5.6,f,.03,3.97,.03,C1),e(u+.31*p,1.27,f,.054,.51,.544,Zc);e(u,1.27,f,.586,.47,.498,P1),e(u,1.27,f+.508,.16,.078,.015,Zc),e(u,1.74,f,.59,.059,.55,Zc),e(u,.62,f,.81,.14,.74,Ct);let o=c+3.72;e(o,6.49,-7.7,.87,.2,3.48,Qt),e(o,6.675,-7.7,.72,.04,3.21,Jc),e(o,6.76,-7.1,.49,.18,1.59,yt,.55,1.25),e(o,7.06,-7.45,.44,.21,.7,Si),e(o,7.31,-7.48,.46,.07,.74,Ct),i||(e(o,7.86,-7.46,.022,.58,.031,Wr),e(o+.26,8.25,-7.46,.23,.136,.026,Si));let d=c-2.17;ar(s,d,a,-6.48,12,[[0,1.32,Ct],[3.17,1.13,or],[4.13,1.25,yt],[4.31,1.25,yt]]),Kc(s,d,a+4.31,-6.48,1.27,fe)}function k1(s,t){let{box:e,face:n}=s;e(be,5.86,-6.92,t,.31,3.7,Qt),e(be,6.22,-3.42,t+.06,.071,.31,yt);for(let i of xe){let r=(c,a,l)=>[i*(1+a),l,c/24];for(let c=0;c<24;c++)n(r(c,0,-.34),r(c+1,0,-.34),r(c+1,0,.21),r(c,0,.21),bs),n(r(c,0,.21),r(c+1,0,.21),r(c+1,.31,.21),r(c,.31,.21),bs),n(r(c,.31,.21),r(c+1,.31,.21),r(c+1,.31,-.42),r(c,.31,-.42),bs),n(r(c,-1,-.32),r(c,0,-.32),r(c+1,0,-.32),r(c+1,-1,-.32),bs);n(r(24,-1,-.42),r(24,.31,-.42),r(24,.31,.24),r(24,-1,.24),bs),n(r(24,-1,.24),r(24,.31,.24),r(23.63,.31,.24),r(23.63,-1,.24),bs),n(r(23.63,-1,.24),r(23.63,.31,.24),r(23.63,.31,-.42),r(23.63,-1,-.42),bs)}}function U1(s,t){let{box:e,face:n,rod:i}=s,r=t.outfallHeight,c=t.outfallWidth*.84,a=t.cityChannel-.53,l=a+c+.32,h=r+.2*t.outfallWidth,u=(f,o,d)=>{let p=f/24-1;return[be+p*l,o,-5.23+1.43*p*p-6.13*d]};for(let f=0;f<48;f++){n(u(f,h,0),u(f+1,h,0),u(f+1,h,1),u(f,h,1),Jc),n(u(f,r-.85,1),u(f+1,r-.85,1),u(f+1,r-.85,0),u(f,r-.85,0),fe);for(let o of[0,1]){let d=h+(o?.37:0);n(u(f,r-.85,o),u(f+1,r-.85,o),u(f+1,d,o),u(f,d,o),Qt),(o===1||Math.abs(f-23.5)*l/24<a-c)&&(i(u(f,d,o),u(f+1,d,o),o?.094:.061,yt,5),o||i(u(f,r-.73,o),u(f+1,r-.73,o),.058,Ct,5))}}for(let f of xe){let o=be+f*a;if(e(o,r-.49,-4.25,c+.17,.29,1.87,Qt),e(o,r-.21,-2.36,c+.15,.086,.081,yt),f<0||t.outfallCount>1){let p=[o-c,h,-2.32],m=[o+c,h,-2.32];n(p,m,[o+c,h+.007,-5.5],[o-c,h+.007,-5.5],Jc)}else e(o,h,-4.22,c,.049,1.88,T1);for(let p of xe){let m=o+p*(c+.091);e(m,r-.16,-3.32,.105,.62,1.05,Ct),e(m,r+.48,-3.32,.12,.067,1.14,yt),e(m,r-.01,-2.23,.083,.31,.045,cr)}if(e(o+f*(c+.18),r-.12,-6.87,.13,.66,3.08,Ct),e(o+f*(c+.18),r+.58,-6.87,.17,.058,3.14,yt),e(o,r+.05,-9.99,c+.23,.68,.32,fe),e(o,r+.64,-9.99,c+.31,.089,.43,yt),e(o,h+.23,-9.64,.55,.153,.072,ha),!s.preview)for(let p of xe)e(o+p*.72,h+.23,-9.61,.028,.159,.074,cr)}}function B1(s,t,e,n){let{box:i,face:r,rod:c,preview:a}=s,l=t.outfallCount>0,h=n-.51,u=e+.72,f=(d,p,m)=>{let g=d*Math.PI/36;return[be+u*Math.cos(g),.16+Math.max(.15,h-.46)*Math.sin(g)+p,m]},o=l?-5.47:-3.85;for(let d=0;d<36;d++){let p=f(d,0,o),m=f(d+1,0,o);r(m,p,[p[0],h,o],[m[0],h,o],Qt),r(f(d,0,o-1.1),f(d+1,0,o-1.1),m,p,fe);for(let g of[0,.31])c(f(d,g,o+.03),f(d+1,g,o+.03),g?.064:.148,g?yt:Ct,6);if(d%3===1){let g=f(d,.18,o+.08);i(...g,.065,.078,.036,Hi)}}if(i(be,h-.08,o-.57,u,.096,.61,yt),i(be,h-.28,o-.57,u,.12,.6,Qt),!l){i(be,h*.49,o-.84,u,h*.53,.31,Qt);for(let d=-5;d<=5;d++){let p=be+d*u/5.6;i(p,h*.48,o-.5,.137,h*.52,.11,hn,.046,.054),a||i(p+.047,h*.41,o-.374,.018,h*.46,.021,yt)}for(let d of xe){let p=be+d*u*.61;i(p,2.16,o-.48,.32,1.81,.059,fe),i(p,2.57,o-.39,.047,1.22,.028,Hi),i(p,.91,o-.38,.38,.34,.084,yt),i(p,.91,o-.282,.31,.23,.025,ha)}}}function O1(s,t,e,n){let{box:i,rod:r,face:c,preview:a}=s,l=Math.max(1.64,n-.79);for(let h of xe){let u=be+h*(e+.88);i(u,l*.5,-4.21,.77,l*.5+.29,1.39,w1),i(u,-.02,-3.82,1.02,.54,1.09,jc),i(u,.45,-3.65,1.16,.23,1.28,Ct),i(u,l*.54,-2.8,.72,l*.48,.39,Qt,.86,.49);for(let v of xe){let y=u+v*.74;i(y,l*.49,-2.53,.122,l*.5,.18,Ct,.21,.23,.124*v),i(y,l-.57,-2.42,.218,.051,.26,yt)}i(u,l-.69,-3.2,.86,.63,.78,fe,1.66,1.08),i(u,l+.054,-3.22,1.72,.105,1.18,Ct);let f=h>0?2:3,o=f*.9,d=u+h*(o+.77),p=l*(h>0?.31:.49),m=.51;i(d,m-.14,-4.14,o+.22,.18,1.62,Qt),i(d,m+.033,-4.14,o+.29,.069,1.73,Ct),i(d,-.32,-4.14,o*.46,.46,.67,fe,o+.15,1.51,-h*.03),i(d,-.83,-4.14,o*.47,.057,.69,yt);for(let v of xe){let y=d+v*(o-.19);r([y-v*o*.46,-.76,-3.45],[y,m,-2.58],.088,yt,6),r([y-v*.76,-.42,-3.45],[y,m,-2.58],.048,hn,6)}i(d,p+1.1,-4.06,o+.33,.12,1.59,Qt),i(d,p+1.25,-4.06,o+.33,.039,1.59,yt),ar(s,d+h*.45,p+1.22,-4.1,12,[[0,.99,Ct],[.16,.96,or],[.91,.96,Ct],[1,.97,Ct]]),Kc(s,d+h*.45,p+2.2,-4.1,1.08,h<0?yt:fe);for(let v=0;v<f;v++){let y=u+h*(1.65+v*1.73),M=Sh(t.citySeed,100+h*7+v),T=p;if(i(y,(T+1.05+m)*.5,-4.32,.885,(T+1.05-m)*.5,1.07,fe),i(y,(T+1+m)*.5,-3.24,.85,(T+1-m)*.5,.051,la),i(y-h*.81,(T+1+m)*.5,-3.14,.07,(T+1-m)*.5,.11,Ct),i(y,m+.39,-2.47,.84,.021,.032,yt),i(y-h*.84,m+.21,-2.47,.024,.21,.025,hn),i(y,T-.57,-3.03,.9,.071,.57,Ct),i(y,T+.98,-3.64,.887,.091,1.03,yt),i(y,T+.84,-2.66,.26,.037,.048,Hi),i(y,T+.17,-2.53,.87,.036,.038,Wr),i(y-.84*h,T-.19,-2.53,.04,.39,.04,hn),M()<.61){let S=M()<.47?Si:fe,w=[y-.82,T+.87,-3.19],E=[y+.82,T+.87,-3.19];c([y-.82,T+.54,-2.42],[y+.82,T+.54,-2.42],E,w,S),i(y,T+.49,-2.42,.82,.06,.047,S),a||i(y-.47,T+.46,-2.37,.13,.054,.03,Ct)}else{r([y-.83,T+.73,-2.74],[y+.83,T+.73,-2.74],.019,A1,4);for(let S=0;S<4;S++){let w=.13+M()*.16;i(y-.58+.37*S,T+.73-w,-2.73,.13,w,.022,S===1?Si:Ct)}}}let g=be+h*Math.min(e+.81,t.cityChannel-.01),x=be+h*(t.outfallCount?t.cityChannel+.84*t.outfallWidth-.27:e+.81),b=(v,y)=>[x,y,v];i(g,.06,-.98,.29,.18,.29,jc),r([g,-.41,-.98],[g,.77,-.98],.48,Qt,12,!0),r([g,.71,-.98],b(-1.84,1.27),.28,yt,12,!0),r(b(-1.84,1.17),b(-1.84,l+.19),.247,yt,12,!0),r(b(-1.84,l+.16),b(-2.23,l+.53),.251,yt,12,!0),r(b(-2.23,l+.53),b(-4.61,l+.53),.251,yt,12,!0);let _=t.outfallCount?t.cityChannel-.53:e-.55;r(b(-4.6,l+.53),[be+h*_,l+.53,-4.6],.264,yt,12,!0);for(let v=0;v<=5;v++){let y=1.16+(l-1.07)*v/5;r(b(-1.84,y-.067),b(-1.84,y+.068),.304,v===3?Si:Ct,10,!0),r(b(-1.84,y),[u,y,-2.74],.058,hn,5)}if(r([g,.52,-.98],[g,.64,-.98],.51,cr,12,!0),!a){let v=u+h*.6;for(let y of xe)i(v+y*1.11,l-1.37,-5.31,.047,1.56,.048,yt);i(v,l-1.29,-5.31,1.11,1.29,.024,R1),i(v,l-2.63,-5.31,1.27,.083,.16,Ct)}}}function wh(s,t){let e=.5*t.cityOpenSpan,n=t.outfallCount?t.outfallHeight:6.48;I1(s,t),L1(s,t),B1(s,t,e,Math.max(1.59,n)),O1(s,t,e,n),t.outfallCount&&U1(s,t),(!t.outfallCount||t.riverEnabled)&&k1(s,e),N1(s,e)}var Xr=2*Math.PI,Gi=[-1,1],ci=-.72,fa=0,lr=32,hr=33,$c=34,_e=35,ua=36,Ee=37,_s=38,z1=39,Qc=40,Ph=41,Th=42,V1=43,Ch=44,Rh=45,Ih=46,el=47,tl=48,H1=49,G1=50,da=52,ur=53,W1=54,X1=55,q1=64;function Ah(s,t){return[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]]}function Eh([s,t,e]){let n=1/Math.hypot(s,t,e);return[s*n,t*n,e*n]}function Y1(s,t){function e(a,l,h,u,f){let o=f===fa?4:5.125,d=f===fa?.84:f;s(a,l,h,o,d),s(a,h,u,o,d)}function n(a,l,h,u,f,o,d,p=u,m=o,g=0){let x=(b,_)=>[a+(_?g:0)+(b===0||b===3?-1:1)*(_?p:u),l+(_?f:-f),h+(b<2?1:-1)*(_?m:o)];for(let b=0;b<4;b++){let _=(b+1)%4;e(x(b,!1),x(_,!1),x(_,!0),x(b,!0),d)}e(x(0,!0),x(1,!0),x(2,!0),x(3,!0),d),e(x(0,!1),x(3,!1),x(2,!1),x(1,!1),d)}function i(a,l,h,u,f=t?5:8,o=!1){let d=Eh([l[0]-a[0],l[1]-a[1],l[2]-a[2]]),p=Eh(Ah(d,Math.abs(d[2])>.95?[1,0,0]:[0,0,1])),m=Ah(d,p);function g(x,b){let _=h*Math.cos(b*Xr/f),v=h*Math.sin(b*Xr/f);return[x[0]+p[0]*_+m[0]*v,x[1]+p[1]*_+m[1]*v,x[2]+p[2]*_+m[2]*v]}for(let x=0;x<f;x++){let b=g(a,x),_=g(a,x+1),v=g(l,x+1),y=g(l,x);e(b,_,v,y,u),o&&(s(a,_,b,5.125,u),s(l,y,v,5.125,u))}}function r(a,l,h,u,f,o){n(a,l,h,u+.048,f+.048,.061,_e),n(a,l,h+.069,u,f,.014,o)}function c(a,l,h,u){s(a,l,h,5.125,u)}return{box:n,face:e,rod:i,light:r,cap:c,preview:t}}function Z1({box:s,rod:t,light:e,preview:n},i){let r=Yo(i),c=i.citySeed|0,a=()=>(c=Math.imul(c,1664525)+1013904223>>>0,c/4294967296);for(let l=0;l<Math.round(i.cityTowers);l++){let h=Math.floor(l/10),u=l%10,f=[1,2,0,3,4][Math.floor(u/2)]??0,o=u%2?1:-1,d=r?2.16:1,p=ci+((f+.5)*o+a()*.23-.115+.48*(h%2))*5.27*i.citySpread*d,m=(-12.8-h*6.3+a()*1.19)*d-i.citySetback,g=(1.46+a()*.82)*i.citySpread*d,x=(1.55+.85*a())*d,b=i.cityLift,_=-.4+b*(.84+.51*a()),v=(f===0&&h===0?.54:1)*i.cityHeight*(r?1.71:1),y=_+(8.7+h*3.2+a()*(11+h*3))*v,M=l%3===1?Rh:Ch,T=[Qc,Ph,Th,V1][Math.floor(a()*4)]??Qc,S=m+x,w=y-(1.1+3.6*a())*v,E=(a()-.5)*g*.62;s(p,(_+w)/2,m,g,(w-_)/2,x,T);let R=T===Th?.27*o:0;if(s(p+E,(w+y)/2,m,g*.66,(y-w)/2,x*.88,T,g*(.66-Math.abs(R)),x*.88,R*g),s(p,w,m,g+.14,.11,x+.14,Ee),s(p+E+R*g,y,m,(.71-Math.abs(R))*g,.146,x*.91,_e),s(p-g*.76,(w+_)/2,S,.13,(w-_)/2,.14,_e),l%3!==2&&e(p-g*.76,(w+_)/2,S+.13,.038,(w-_)*.43,M),l%4===0||h<2){let A=Math.max(1,Math.floor((w-_)/(r?8.2:4.8)));for(let C=1;C<A;C++){let P=_+(w-_)*C/A;s(p,P,m,g+.12,.079,x+.14,_e),C%3===1&&s(p,P-.084,S+.11,g*.91,.027,.029,M)}if(s(p+.49*g,y+.34,m,.23*g,.34,.65*x,ur),s(p+E,y+.77,m,.098,.77,.098,_e),s(p+E,y+1.58,m,.09,.1,.09,tl),!n&&(s(p+.14*g,y+.65,m-.41,.054,.65,.054,Ee),s(p-.5*g,w+.57,m+.54*x,.32,.52,.31,hr),h<2&&l%3===1)){let C=p+E+R*g;t([C,y+.16,m],[C,y+3.06,m],.058,Ee,5),s(C,y+2.13,m,.33,.46,.13,ur),s(C,y+3.12,m,.085,.074,.09,tl)}}if(b>0){s(p,_-.49,m,g*.48,.92,x*.48,hr,g+.28,x+.28),s(p,_+.41,m,g+.31,.13,x+.31,_e),s(p,_+.54,m,g+.29,.061,x+.29,M),s(p,_-1.56,m,g*.42,.14,x*.41,_e),s(p,_-1.7,m,g*.37,.034,x*.37,da);for(let A of Gi){let C=p+A*g*.77;if(s(C,_-.43,m,g*.21,.72,x*.53,_e,g*.35,x*.62),s(C,_-1.16,m,g*.19,.048,x*.47,da),!n&&h<3){s(C,_-1.81,m,.049,.63,.049,Ee),s(C,_-2.43,m,.055,.073,.055,el);for(let P of Gi)t([C,_-.97,m+P*x*.49],[p+A*g*1.03,_+.49,m+P*x],.076,Ee,5),s(C,_-.51,m+P*x*.57,.21*g,.29,.081,ur)}}}}}function j1({box:s,rod:t,light:e,preview:n},i,r){let c=ci+r*i.cityChannel,a=ci+r*3.23,l=6.12*i.cityWorks,h=-i.depth-.38,u=r===-1?Ch:Rh;if(i.cityWorks>0){let f=c+r*2.47;s(f,(h+.24)/2,2.44,2.36,(.24-h)/2,5.92,fa),s(f,.04,2.44,2.49,.36,6,lr),s(f,.41,2.44,2.57,.08,6.04,$c),s(c-r*.113,.28,2.44,.039,.032,6,u),s(c+r*3.48,l*.5,2.29,2.35,l*.5,5.67,lr),s(c+r*3.48,l,2.29,2.41,.16,5.77,hr);let o=Math.max(1,Math.floor(l/1.93));for(let x=0;x<o;x++){let b=.67+l*(x+.9)/o;s(c+r*1.37,b,2.31,1.13,.095,5.48,_e),s(c+r*.19,b+.021,2.31,.08,.08,5.5,Ee);for(let _=0;_<6;_++){let v=-2.04+1.82*_;s(c+r*1.1,b-.83,v,.063,.45,.64,_%3===0?ur:Ph),s(c+r*.21,b+.36,v,.042,.36,.04,_e),(2*x+_+r)%4!==0&&s(c+r*.34,b-.097,v,.093,.021,.71,u),(x+_)%3===0&&s(c+r*.091,b+.021,v,.021,.081,.47,_s),n||t([c+r*.31,b-.11,v],[c+r*1.17,b-.72,v],.061,_e,4)}s(c+r*.21,b+.69,2.24,.051,.042,5.44,Ee)}let d=Math.max(.66,(i.cityChannel-2.64)*.53),p=ci+r*(2.63+d);s(p,3.22,-2.94,d,3.2,.29,lr),s(a,3.31,-2.41,.48,3.09,.31,hr),s(a,6.52,-2.48,.67,.21,.52,Ee),e(a,3.59,-2.08,.091,2.13,u);for(let x of Gi)s(a+x*.35,3.36,-2.07,.046,2.92,.094,_e);for(let x=0;x<6;x++)s(a,1.14+.85*x,-2.07,.47,.043,.062,_e),n||s(a+r*.39,1.14+.85*x,-1.97,.053,.068,.039,Ee);let m=c+r*1.54,g=l*.51+5.56;s(m,6.45,-4.76,2.22,2.34,1.57,hr),s(m,g,-4.65,1.93,2.6,1.32,Qc),s(m,g+2.61,-4.65,2.09,.11,1.48,Ee),s(m,g+2.52,-3.13,2.1,.06,.04,u),s(m,g+2.97,-4.38,.95,.37,.64,ur),s(m-r*.86,g+3.76,-4.75,.48,1.04,.46,ua),s(m-r*.86,g+4.73,-4.75,.49,.071,.47,tl);for(let x of Gi)s(c+r*.61+.24*x,4.28,-1.86,.027,3.76,.047,Ee);for(let x=0;x<25;x++)s(c+r*.61,.64+x*.307,-1.84,.26,.024,.04,_s);if(r===-1){s(ci,3.12,-3.31,2.74,3.21,.32,lr),s(ci,6.33,-3.25,2.78,.073,.17,_s),s(ci,6.06,-2.96,2.74,.065,.043,X1);for(let x=0;x<7;x++)s(ci-2.54+x*.845,3.29,-2.89,.048,2.67,.086,_e)}}for(let f=0;f<Math.round(i.cityPipes);f++){let o=a+r*(.71+.36*f),d=6.8+(.77+.36*f)*i.cityWorks,p=f%2?.12:.19;t([o,.24,-1.82],[o,d,-1.82],p,ua,12,!0),t([o,d,-5.4],[o,d,-1.78],p,ua,12,!0);for(let m=0;m<=4;m++){let g=.52+(d-.52)*m/4;t([o,g-.057,-1.82],[o,g+.057,-1.82],p+.047,m===3?_s:Ee,10,!0)}f%2===0&&s(o,d+.06,-1.68,.06,.091,.08,el)}for(let f=r<0?0:1;f<Math.round(i.citySigns);f+=2){let o=Math.floor(f/2),d=-1.02+2.24*o,p=c+r*(.23+.2*(o%2)),m=4.85+Math.sin(f*2.73)*1.4+o*.51,g=.41+.14*(f%3),x=1.34+.45*(f%2);s(p+r*.49,m*.5,d-.29,.082,m*.52,.094,_e);for(let b of Gi)s(p,m+x*.71*b,d-.22,g+.19,.054,.043,Ee);s(p,m,d,g+.097,x+.124,.14,_e),s(p,m,d+.16,g,x,.026,f%3===0?G1:H1),s(p+g*r,m,d+.211,.026,x,.027,u),s(p,m-x,d+.22,g,.031,.024,u);for(let b of Gi)s(p+(g+.081)*b,m,d+.014,.031,x*.92,.16,Ee);if(o===0)for(let b=0;b<3;b++){let _=a+r*(1.04+.37*b),v=y=>[p+y*(_-p),m+x+y*(7.5-m-x)-4*y*(1-y)*(1.2+b*.33),d-.28-y*1.86];for(let y=0;y<9;y++)t(v(y/9),v((y+1)/9),.022,z1,4)}}}function J1({box:s,rod:t,preview:e},n,i=0){let r=n.outfallWidth*.5,c=n.outfallHeight;for(let a=i;a<Math.round(n.outfallCount);a++){let l=a%2?1:-1,h=ci+l*(n.cityChannel-.53),u=-.27+Math.floor(a/2)*2.18,f=d=>[h+l*d,c,u],o=e?12:24;t(f(0),f(3.41),r+.045,ua,o,!0),t(f(-.025),f(.087),r+.093,Ee,o,!0),t(f(-.027),f(-.026),r,W1,o,!0);for(let d of[.19,1.26,2.48,3.32])t(f(d),f(d+.089),r+.085,_s,o,!0);if(!e)for(let d=0;d<10;d++){let p=d*Xr/10,m=Math.sin(p)*(r+.054),g=Math.cos(p)*(r+.054);s(h-.032*l,c+m,u+g,.028,.024,.023,_e)}if(!Yo(n)){if(s(h+l*2.01,c-r-.15,u,1.42,.098,r+.25,hr),c<5.7)s(h+l*2.19,c*.5-.25,u,.36,c*.5+.25,.41,lr);else{s(h+l*2.07,c+1.57,u,1.43,.168,r+.27,_e),s(h+l*2.07,c+1.73,u,1.51,.067,r+.31,Ee),s(h+l*2.07,c-r-.31,u,1.07,.096,r+.13,_e);for(let p of Gi){s(h+l*1.4,c+.58,u+p*(r+.19),.061,1.04+r,.064,Ee),s(h+l*2.72,c+.58,u+p*(r+.19),.061,1.04+r,.064,Ee);let m=u+p*(r+.24);s(h+l*2.06,c+2.32,m,1.45,.038,.031,Ee);for(let g of[.67,1.38,2.07,2.69,3.43])s(h+l*g,c+2.06,m,.029,.28,.031,_e);s(h+l*2.04,c-r-.37,u+p*r,.86,.06,.058,da),e||(t([h+l*1.39,c-r-.21,m],[h+l*2.73,c+1.56,m],.05,Ee,5),t([h+l*2.73,c-r-.21,m],[h+l*1.39,c+1.56,m],.048,_e,5),s(h+l*3.04,c+1.56,m,.32,.063,.039,_s),s(h+l*1.08,c+1.56,m,.43,.059,.039,Ih))}let d=h+l*2.08;s(d,c+2.04,u,.59,.26,r+.04,ur),s(d,c+2.34,u,.61,.055,r+.09,_e),s(d,c-r-.42,u,.84,.035,.48*r,da)}s(h+l*.58,c+r+.12,u,.122,.063,.082,el)}}}function K1({box:s,face:t,rod:e,preview:n},i){let r=i.barrelScale;for(let[a,{x:l,y:h,z:u}]of l0(i).entries()){let x=function(b,_,v){return[l+r*v*Math.sin(Xr*b/m),h+r*_,u+r*v*Math.cos(Xr*b/m)]};var c=x;let f=a%2?1:-1,o=-i.depth-.3,d=Math.max(.04,h-.13*r);if(s(l,(o+d)/2,u,.54*r,(d-o)/2,.49*r,fa),s(l,d-.23*r,u,.567*r,.24*r,.516*r,lr),s(l,h-.098*r,u,.638*r,.058*r,.526*r,_s),s(l,h-.025*r,u,.65*r,.025*r,.528*r,$c),s(l,h-.077*r,u+.527*r,.09*r,.025*r,.015*r,Ih),i.cityWorks>0){let b=ci+f*(i.cityChannel+.47),_=Math.abs(l-b)*.5;_>.65*r&&s((l+b)/2,h-.081*r,u,_,.078*r,.374*r,$c)}let p=q1+4*a,m=n?16:32,g=[[0,.291,p],[.022,.32,p+1],[.048,.32,p+1],[.058,.305,p],[.26,.305,p],[.278,.32,p+1],[.307,.32,p+1],[.324,.305,p],[.59,.305,p],[.606,.32,p+1],[.634,.32,p+1],[.651,.305,p],[.874,.305,p],[.889,.32,p+1],[.92,.32,p+1],[.92,.287,p+1],[.875,.287,p+2],[.69,.285,p+2]];for(let[b,[_,v,y]]of g.entries()){let M=g[b+1];if(!M)break;let[T,S]=M;for(let w=0;w<m;w++)t(x(w,_,v),x(w+1,_,v),x(w+1,T,S),x(w,T,S),y)}if(e([l,h+.675*r,u],[l,h+.699*r,u],.286*r,p+3,m,!0),!n)for(let b=0;b<6;b++){let _=2.37*b+a;e([l+.09*r*Math.sin(_),h+.7*r,u+.08*r*Math.cos(_)],[l+.239*r*Math.cos(_),h+(.72+.14*(b%3)/2)*r,u+.22*r*Math.sin(_)],.045*r,p+2,6,!0)}}}function Lh(s,t,e=!1){if(!s.cityBasin&&!s.citySluice&&!s.cityTowers&&!s.cityWorks&&!s.citySigns&&!s.cityPipes&&!s.outfallCount&&!s.barrelCount)return;let n=Y1(t,e);if(s.cityBasin>0?wh(n,s):Z1(n,s),Yo(s))_h(n,s);else for(let i of Gi)j1(n,s,i);J1(n,s,s.cityBasin>0?2:0),K1(n,s)}function un(s){function t(n,i,r,c,a){s(n,i,r,5.125,a),s(n,r,c,5.125,a)}function e(n,i,r,c,a,l,h,u=!1){if(c<=0||a<=0||l<=0)return;let f=n-c/2,o=n+c/2,d=i-a/2,p=i+a/2,m=r+l/2,g=r-l/2;if(t([f,d,m],[o,d,m],[o,p,m],[f,p,m],h),t([o,d,g],[f,d,g],[f,p,g],[o,p,g],h),t([f,d,g],[f,d,m],[f,p,m],[f,p,g],h),t([o,d,m],[o,d,g],[o,p,g],[o,p,m],h),t([f,p,m],[o,p,m],[o,p,g],[f,p,g],h),t([f,d,g],[o,d,g],[o,d,m],[f,d,m],h),u){let x=p-.014;s([f+.004,x,m-.004],[o-.004,x,m-.004],[o-.004,x,g+.004],4,.74),s([f+.004,x,m-.004],[o-.004,x,g+.004],[f+.004,x,g+.004],4,.74)}}return{face:t,block:e}}var vs=114,Dh=115,Ms=116,fn=117,nl=118,Wi=119;function il(s,t,e,n,i,r,c,a=!1){let{block:l}=un(s),h=rt+t*(n-.25),u=a?fn:102,f=Math.max(c+.084,Math.min(-.32,i-1.53));if(i-f<.23)return;let o=r?5:a?8:10,d=r?4:6;for(let x of[-1,1]){let _=function(y,M){let T=Math.cos(y),S=Math.sin(y),w=h+t*.313*(1-T);return Array.from({length:d},(E,R)=>{let A=R*Z/d,C=[T*Math.cos(A),-t*S*Math.cos(A),Math.sin(A)],P=[w+.034*C[0],M+.034*C[1],b+.034*C[2]];return{n:C,v:P}})};var g=_;let b=e+x*.334,v=_(0,f);for(let y=0;y<=o+1;y++){let M=Math.PI*Math.min(y,o)/o,T=_(M,y>o?i:i+.36+Math.sin(M)*.313);for(let S=0;S<d;S++){let w=(S+1)%d,E=v[S],R=T[S],A=T[w],C=v[w];s(E.v,R.v,A.v,5.125,u,E.n,R.n,A.n),s(E.v,A.v,C.v,5.125,u,E.n,A.n,C.n)}v=T}l(h+t*.376,i+.027,b,.14,.055,.14,a?nl:103),l(h+t*.11,f,b,.3,.068,.071,u)}let p=Math.max(1,Math.round((i-f-.08)/.29)),m=(i-f-.08)/p;for(let x=0;x<p;x++)l(h,i-(x+.56)*m,e,.1,.048,.676,u)}function $1(s,t,e){for(let n=0;n<t.seats;n++){let i=n%2?1:-1,r=i>0?Math.floor(t.seats/2):Math.ceil(t.seats/2),c=xt+t.service+(t.length-t.service)*(Math.floor(n/2)+.5)/r,a=rt+i*(t.half+t.deck*.59),l=us(s,[a,t.edge-.05,c],i>0?0:Math.PI,1),h=2.36+.12*Math.sin(n*17),u=Math.min(1.57,t.deck*.39);St(l,[0,0,0],[0,h+.09,0],.033,fn),Mt(l,[0,0,0],[[0,.23,fn],[.12,.18,fn],[.19,0,fn]],8);let f=e?12:24,o=(d,p,m)=>{let g=d*Z/f+n*.54;return[u*p*Math.cos(g),h-m,u*p*Math.sin(g)]};for(let d=0;d<f;d++){let p=Math.floor(d/(f/12))%2?Wi:Ms,m=y=>!e&&y%2?.047:0,g=o(d,.48,.112+m(d)*.33),x=o(d+1,.48,.112+m(d+1)*.33),b=o(d+1,1,.52+m(d+1)),_=o(d,1,.52+m(d));l([0,h,0],x,g,p),l(g,x,b,p),l(g,b,_,p);let v=o(d,.99,.655+m(d)*1.62);l(_,b,v,p),l(b,o(d+1,.99,.655+m(d+1)*1.62),v,p)}for(let d of[-1,1]){let p=d*.63;z(l,[-.37,.36,p],.64,.05,.322,Ms),z(l,[.54,.575,p],.36,.05,.322,Wi,-.65),z(l,[.7,.764,p],.107,.044,.257,Ms,-.65),z(l,[-.55,.418,p],.13,.014,.331,Wi);for(let m of[-.76,.31])z(l,[m,.178,p],.033,.186,.281,fn,Math.sign(m)*.29);if(!e)for(let m of[-.336,.336]){let g=p+m;St(l,[-1.02,.36,g],[.26,.36,g],.027,fn),St(l,[.26,.36,g],[.847,.8,g],.027,fn)}}}}function Q1(s,t,e,n){let{block:i}=un(s),r=$n(s,5.125),c=xt+t.service,a=t.end-c;if(a<.4)return;let l=Math.ceil(a/2.33);for(let h of[-1,1]){let u=rt+h*(t.half+Math.min(t.deck-.09,Math.max(.56,t.coping+t.grate+.175))),f=t.edge-.05+e;for(let o=0;o<=l;o++){let d=c+.08+(a-.16)*o/l;St(r,[u,t.edge-.084,d],[u,f,d],.044,fn),n||i(u,t.edge-.035,d,.17,.058,.17,fn)}St(r,[u,f,c],[u,f,t.end],.049,Wi,8),e>.28&&St(r,[u,f-e*.45,c],[u,f-e*.45,t.end],.033,fn),i(u,t.edge+.008,c+a*.5,.075,.133,a,Wi)}}function tg(s,t,e,n){let{block:i}=un(s),r=$n(s,5.125),c=t.stepRun/n,a=Math.min(.235,(t.edge+e-t.rise)/(n+1)),l=Math.min(2.68,t.half*.89),h=rt+Math.max(0,t.half-t.radius-l*.5);for(let d=0;d<n;d++){let p=t.edge-(d+1)*a,m=t.end-(d+.5)*c;i(h,(p-e)*.5,m,l,p+e,c,vs,!0),i(h,p-.015,m-c*.5+.021,l+.003,.039,.061,Wi)}let u=h-l*.5+.118,f=[u,t.edge+.81,t.end+.106],o=[u,t.edge+.81-a*n,t.end-c*(n-.5)];for(let d of[f,o])St(r,[d[0],d[1]-.836,d[2]],d,.034,fn);St(r,f,o,.042,fn)}function eg(s,t,e){let{face:n}=un(s),{radius:i,half:r,edge:c,end:a,coping:l}=t,h=Math.min(l,t.apron),u=[[.021,-.122],[-.037,-.122],[-.065,-.095],[-.065,-.031],[-.053,-.011],[-.032,0],[1,0],[1,-.068]];function f(p,m,g,x){return u.map(([b,_])=>[p+g*(b===1?l:b),c+_,m+x*(b===1?h:b)])}function o(p,m){for(let x=1;x<p.length;x++)n(p[x-1],m[x-1],m[x],p[x],Dh);let g=([x,,b])=>[x,c-.014,b];s(g(p[5]),g(m[5]),g(m[6]),4,.74),s(g(p[5]),g(m[6]),g(p[6]),4,.74)}for(let p of[-1,1]){let m=rt+p*r,g=f(m,xt+i,p,0),x=f(m,a-i,p,0);p>0?o(g,x):o(x,g)}if(o(f(rt+r-i,a,0,1),f(rt-r+i,a,0,1)),!i)return;let d=Math.max(3,Math.ceil(Math.sqrt(i)*5.5));for(let p of[-1,1])for(let m of[-1,1]){let g=rt+p*r,x=m>0?a:xt,b=c-.047,_=([M,,T])=>[M,e,T],v=[0,0,0],y=[];for(let M=0;M<=d;M++){let S=(p===m?M:d-M)*Math.PI/(2*d),w=p*Math.cos(S),E=m*Math.sin(S),R=[g+i*(w-p),b,x+i*(E-m)],A=f(R[0],R[2],w,E);M&&(s([g,b,x],v,R,5.125,Ms),s([g,b-.014,x],[v[0],b-.014,v[2]],[R[0],b-.014,R[2]],4,.74),n(v,_(v),_(R),R,vs),o(y,A)),y=A,v=R}}}function ng(s,t,e){let{block:n}=un(e);if(s.riverEnabled||t.channel||t.indoor&&s.hallBack||s.region==="Power station")return;let i=t.half+t.deck;if(t.indoor||s.resortWeir<=t.edge){n(rt,(t.edge-8)/2,xt-.58,i*2,t.edge+8,1.16,vs,!0);return}let r=Math.min(2.95,t.half),c=s.resortWeir;n(rt,(c-8)/2,xt-1.26,r*2,c+8,2.44,vs,!0),n(rt,c-.002,xt-.67,r*2+.13,.111,1.63,fn),n(rt,c-.139,xt+.068,r*2+.13,.12,.15,Wi),n(rt,c*.5-.205,xt-.005,r*2-.25,c-.03,.084,nl);for(let a of[-1,1]){let l=i-r;for(let h=0;h<3;h++){let u=rt+a*(r+(h+.5)*l/3),f=c*(1-h*.288);n(u,(f-8)/2,xt-1.12,l/3,f+8,2.23,Ms,!0),n(u,f+.057,xt-1.12,l/3+.13,.143,2.35,Dh),n(u,f-.106,xt,l/3,.146,.047,Wi)}}}function Fh(s,t,e=!1){let n=jo(s),{half:i,length:r,end:c,rise:a,edge:l,deck:h,apron:u}=n,{face:f,block:o}=un(t),d=xt+r*.5,p=-s.depth,m=p-.04,g=rt-i,x=rt+i,b=w=>[[g,p+a+w,c],[x,p+a+w,c],[x,p+w,xt],[g,p+w,xt]];f(...b(.036),vs);let[_,v,y,M]=b(0);t(_,v,y,4,.74),t(_,y,M,4,.74);let T=l-.053,S=i+h;ng(s,n,t);for(let w of[-1,1]){let E=rt+w*i,R=E+w*h*.5;o(R,(T+m)*.5,d,h,T-m,r,vs,!0),o(R,T-.029,d,h-.012,.07,r-.003,Ms),n.grate>0&&o(E+w*(n.coping+n.grate*.5+.025),T,d,n.grate,.03,r,nl)}o(rt,(T+m)*.5,c+u*.5,S*2,T-m,u,vs,!0),o(rt,T-.026,c+u*.5,S*2-.013,.067,u-.003,Ms),eg(t,n,p),s.resortSteps&&tg(t,n,s.depth,Math.round(s.resortSteps)),s.resortRail&&Q1(t,n,s.resortRail,e),n.seats&&$1(t,n,e);for(let w of[-1,1])for(let E of h0(s,n,w).places){let R=p+a*(E+.37)/r+.036;il(t,w,xt+E,i,l,e,R,!0)}return n}var Se=100,Vn=101,dn=102,Hn=103,sl=104,ig=105,Nh=106,Xi=107,sg=108,qr=109,kh=110,rg=111,Uh=112,og=113;function ag(s,t,e,n){let{block:i,face:r}=un(t),{hallHeight:c,hallDeck:a,hallWidth:l,hallLength:h}=s,u=h*s.hallPassages,f=Math.min(s.hallBeam,e*.36),o=Math.min(e-f*1.5,h-f),d=a+Math.min(c-a-.48,3.35+s.hallArch*1.62),p=Math.min(s.hallArch*o*.51,d-a-1.9),m=s.hallBack&&!s.riverEnabled,g=Math.min(2.85,l-.1);if(m){i(rt,-1.32,xt-1.78,l*2,15.32,2.78,Se,!0),i(rt,2.6,xt-.335,l*2-.04,7.12,.14,sg),i(rt,6.356,xt-.93,g*2,.115,2.06,dn),i(rt,6.216,xt+.001,g*2+.08,.179,.16,Hn),i(rt,6.128,xt+.025,g*2-.04,.036,.127,rg),i(rt,6.84,xt-2.22,l*2,1.17,.26,qr),i(rt,6.72,xt-2.06,g*2-.21,.056,.07,kh);let x=Math.min(c,7.26);i(rt,x+.19,xt-1.31,l*2,.38,2.82,Vn),i(rt,x+.02,xt+.04,l*2+.03,.064,.16,Xi),s.hallCeiling===1&&i(rt,(c+x)/2,xt-.64,l*2,c-x,1.31,Se);for(let b of[-1,1]){let _=rt+b*l,v=l-g;i(_-b*v*.5,6.49,xt-.87,v,.31,1.85,Se),i(_-b*.12,2.9,xt-.19,.24,6.74,.38,Xi),i(_-b*.12,2.9,xt+.02,.05,6.67,.056,dn),v>.48&&i(_-b*v*.5,(x+6.4)*.5,xt-.96,v,x-6.4,1.82,Se)}}for(let x of[-1,1]){let b=rt+x*l,_=b+x*f*.5,v=_+x*o*.5,y=e-o-f*.5,M=xt-u*.5,T=(c+a)*.5;i(b+x*e*.5,(a-9)/2,M,e,a+9,u,Se,!0),i(v,c-.11,M,o+.04,.24,u,qr),i(b,(c-9)/2,M,f-.025,c+9,u,qr),i(_+x*(o+y*.5),T,M,y,c-a,u,qr),i(v,T,xt-u,o+.18,c-a,.25,Hn);for(let S=0;S<s.hallPassages;S++){let w=xt-S*h+.018,E=w-.48,R=d-.002;if(i(v,(c+d)/2,(w+E)*.5,o+.02,c-d,.48,Se),p>.01){let C=n?6:14;for(let P=0;P<C;P++){let I=Math.PI*P/C,L=Math.PI*(P+1)/C,F=v-o*.5*Math.cos(I),N=v-o*.5*Math.cos(L),k=R-p*(1-Math.sin(I)),X=R-p*(1-Math.sin(L)),O=d+.008;r([F,k,w],[N,X,w],[N,O,w],[F,O,w],Se),r([F,k,E],[F,O,E],[N,O,E],[N,X,E],qr),r([F,k,E],[N,X,E],[N,X,w],[F,k,w],Xi)}}let A=w-.36*h;i(v,d+.1,A,o+.064,.25,.28,Hn),i(v,d-.06,A,o*.56,.08,.152,kh);for(let C of[-1,1])i(v+C*(o*.5-.038),a+.15,w-h*.5,.095,.29,h-.035,Xi),n||i(v+C*(o*.5-.025),a+1.09,w-h*.5,.084,.046,h-.022,dn)}}}function Bh(s,t,e=!1){if(s.resortEnabled&&Fh(s,t,e),s.hallBypass||!s.hallBays)return;let{face:n,block:i}=un(t),r=Math.round(s.hallBays),c=s.hallLength,a=s.hallHeight,l=s.hallDeck,h=s.hallWidth,u=s.hallBeam,f=Math.min((c-u)*.63*s.hallArch,a-l-.82),o=Math.round(s.hallAisles),d=2.5+o*c,p=xt+r*c,m=(xt+p)/2,g=h+d,x=r*c,b=c*.48,v=f*(1-Math.sqrt(1-Math.min(1,b/(c-u))**2))>.21,y=9;function M(w,E,R,A,C,P){i(w,(E-y)/2,R,A,E+y,C,P,!0)}if(M(rt,-s.depth+.014,m,g*2+.2,x+.2,Se),s.hallPassages&&ag(s,t,d,e),s.hallBack&&!s.hallPassages){if(!s.riverEnabled){M(rt,6.36,xt-1.22,g*2,2.37,Se),i(rt,6.354,xt-.23,Math.min(h*2,8),.083,.65,dn),i(rt,6.23,xt-.004,Math.min(h*2,8),.17,.085,Hn),i(rt,a-.1,xt-1.5,g*2,.23,3,Vn),i(rt,(a+6.2)/2,xt-2.71,g*2,a-6.17,.32,Hn);for(let w of[-1,1])i(rt+w*(h+d/2),6.46,xt-.93,d,.24,1.8,Vn),i(rt+w*(h+d/2),a-.28,xt-2.34,d,.032,.1,sl)}}else s.hallBack||(i(rt,6.63,xt-.2,2*h,.23,.57,dn),i(rt,(a+6.69)/2,xt-.37,2*h,a-6.69,.15,Vn));i(rt,(a-y)/2,p+.75,g*2,a+y,.2,Vn);let T=s.hallCeiling*g,S=g-T;if(s.hallSlats&&S>.12){let w=Math.min(1.31,S*.39),E=a+w;if(i(rt,a+w*.5,xt,S*2+.51,w,.79,Se),s.hallBack&&s.hallPassages&&!s.riverEnabled){let A=a-7.5;i(rt,a-A*.5,xt-.22,h*2,A,.61,Se)}for(let A of[-1,1])i(rt+A*S,a+w*.5,m,.32,w,x+.45,Se);let R=Math.min(s.hallSlats,Math.ceil(S/.45));for(let A=1;A<R;A++){let C=rt+S*(2*A/R-1);i(C,E-.123,m,.112,.23,x,dn),i(C,E-.268,m,.155,.061,x,Hn)}for(let A=0;A<=r;A++){let C=xt+A*c;i(rt,E-.26,C,S*2+.36,.56,.22,Vn),i(rt,E-.54,C,S*2+.28,.052,.31,Xi)}}for(let w of[-1,1]){let E=rt+w*(h+d/2);M(E,l,m,d,x,Se),i(rt+w*(h+.018),l-.046,m,.097,.105,x,Xi),s.hallPassages&&(i(rt+w*(h+.14),l+.003,m,.083,.017,x-.06,Hn),i(rt+w*(h+.32),l+.004,m,.18,.016,x-.08,s.hallSigns?Nh:Xi)),i(rt+w*g,(a-y)/2,m,.26,a+y,x+.71,Se),i(rt+w*(g-T/2),a+.17,m,T,.34,x+.48,Vn);for(let R=0;R<=o;R++){let A=rt+w*(h+.24+R*c);for(let C=0;C<=r;C++){let P=xt+C*c;if(M(A,a+.03,P,u,u,Se),i(A,l+.13,P,u+.113,.27,u+.113,Xi),i(A,a-.34,P,u+.21,.36,u+.18,Vn),C===r)continue;let I=P+c/2;if(i(A,a-.22,I,u,.44,c,Vn),f>0){let F=e?6:16,N=(c-u)/2,k=A-u/2,X=A+u/2,O=a-.431,j=O+.006;for(let $=0;$<F;$++){let it=Math.PI*$/F,st=Math.PI*($+1)/F,pt=I-N*Math.cos(it),Nt=I-N*Math.cos(st),Xt=O-f*(1-Math.sin(it)),pe=O-f*(1-Math.sin(st));n([k,Xt,pt],[k,pe,Nt],[k,j,Nt],[k,j,pt],Se),n([X,Xt,pt],[X,j,pt],[X,j,Nt],[X,pe,Nt],Se),n([k,Xt,pt],[X,Xt,pt],[X,pe,Nt],[k,pe,Nt],Se)}}let L=A+w*(R===o?1.07:c*.5);if(Math.abs(L-rt)>g-T||R===0){let F=R===0?A-w*(u*.5+.065):L,N=a-(R===0?.68:.132);i(F,N,I,.36,.13,b+.12,Hn);for(let k of[-1,1]){i(F+k*.077,N-.072,I,.069,.047,b,sl);let X=I+k*b*.37;R>0?i(F,a-.034,X,.21,.11,.074,dn):v||i(F+w*.102,a-.508,X,.17,.285,.071,dn)}}}}if(!s.resortEnabled)for(let R=0;R<s.hallRails;R++){if((R%2?1:-1)!==w)continue;let A=xt+c*(.53+Math.floor(R/2));if(A>p-.56)break;il(t,w,A,h,l,e,-s.depth+.014)}}for(let w=0;w<=r;w++){let E=xt+w*c;if(T<g&&s.hallPassages)for(let R of[-1,1]){let A=Math.max(T,d+.1);i(rt+R*(g-A*.5),a-.15,E,A,.3,.27,Vn)}else i(rt,a-.15,E,g*2,.3,.27,Vn);if(w<s.hallSigns){let R=rt+(w%2?1:-1)*(h-1.12),A=a-1.24;i(R,A,E,1.29,.53,.137,Hn),i(R,A,E,1.17,.434,.182,ig);for(let C of[-.48,.48])i(R+C,A+.61,E,.025,.83,.025,dn);if(s.hallPassages&&s.hallCeiling<1&&i(R,a-.16,E,2.92,.24,.19,Vn),!s.hallStairs&&w<r){let C=w%2?1:-1,P=rt+C*(h+1.09),I=E+c*.5,L=Math.min(2.47,c-u-.24);for(let F of[-1,1])i(P,l+.198,I+F*L*.34,.44,.39,.087,Hn),i(P,l+.019,I+F*L*.34,.57,.055,.14,dn),i(P+C*.207,l+.58,I+F*L*.34,.067,.51,.054,dn);for(let F=0;F<3;F++)i(P+C*(F-1)*.165,l+.419,I,.153,.061,L,Uh);i(P+C*.193,l+.75,I,.076,.24,L,Uh)}}}for(let w=0;w<Math.min(r*2,s.hallStairs);w++){let E=w%2?1:-1,R=Math.floor(w/2),A=xt+(R+.16)*c,C=Math.min(c,d-.24),P=rt+E*(h+.24+C*.5),I=Math.min(2.24,C*.68,C-u),L=Math.min(s.hallStep,a-l-2.32),F=Math.ceil(L/.179),N=c*.72/F;for(let X=0;X<F;X++){let O=l+L*(X+1)/F,j=A+(F-X-.5)*N;i(P,(l+O)/2,j,I,O-l,N,Se,!0),i(P,O-.016,j+N*.47,I,.033,.042,Nh)}let k=l+L;i(P,l+L*.5,A-.37,I,L,.74,Se,!0),i(P,(a+l)*.5,A-.752,I+.14,a-l,.34,Se),i(P,k+.97,A-.541,I*.66,1.94,.092,Hn);for(let X of[-1,1]){i(P+X*I*.149,k+.93,A-.489,I*.292,1.85,.017,og);let O=P+X*(I*.5-.081),j=$n(t,5.125),$=[O,k+.85,A+N*.47],it=[O,l+.85+L/F,A+(F-.53)*N];St(j,$,it,.037,dn),St(j,[O,$[1],A-.58],$,.037,dn);for(let st of F===2?[0,1]:[0,Math.floor(F*.5),F-1]){let pt=A+(st+.47)*N,Nt=k-L*st/F;St(j,[O,Nt,pt],[O,Nt+.85,pt],.029,dn)}}i(P,k+1.984,A-.52,I*.7,.098,.23,Hn),i(P,k+1.987,A-.391,I*.62,.06,.047,sl)}}var _t=-.72,Le=Math.PI*2,Tt=[-1,1],pn=120,xa=121,Wn=122,Cn=123,wi=124,Oh=125,mn=126,Yr=127,ot=140,te=141,At=142,Wt=143,Pe=144,He=145,De=146,gn=147,qe=148,rl=149,Zr=150,Xn=151,fr=152,ya=153,Ye=154,ti=155,Ze=156,zh=157,qi=158,Ce=159,ol=160,ft=161,Ge=162,Vh=163,ba=164,Hh=165,al=166,Gh=167,Wh=168,Xh=169,qh=170,ct=[0,0,1],Rt=[0,1,0],{sin:pa,cos:ma,hypot:ga}=Math;function D(s,t,e=1){return[s[0]+t[0]*e,s[1]+t[1]*e,s[2]+t[2]*e]}function ae(s,t,e){return D(s,D(t,s,-1),e)}function li(s,t){return[s[1]*t[2]-s[2]*t[1],s[2]*t[0]-s[0]*t[2],s[0]*t[1]-s[1]*t[0]]}function Gn(s){let t=ga(...s)||1;return[s[0]/t,s[1]/t,s[2]/t]}function Ot(s,t,e,n){return i=>{let r=1-i,c=r*r*r,a=3*r*r*i,l=3*r*i*i,h=i*i*i;return[c*s[0]+a*t[0]+l*e[0]+h*n[0],c*s[1]+a*t[1]+l*e[1]+h*n[1],c*s[2]+a*t[2]+l*e[2]+h*n[2]]}}function Yh(s,t){let{block:e,face:n}=un(s);function i(o,d,p,m,g=8,x=1,b=!0,_=ct){let v=t?Math.ceil(m*.58):m,y=t?Math.max(4,Math.ceil(g*.6)):g,M=E=>typeof d=="number"?d:d(E),T=[],S=[],w=_;for(let E=0;E<=v;E++){let R=E/v,A=o(R),C=Math.max(0,R-.001),P=Math.min(1,R+.001),I=D(o(P),o(C),-1),L=Gn(I),F=li(w,L),N=Gn(ga(...F)<.01?li(Math.abs(L[2])>.94?Rt:ct,L):F);w=li(L,N);let k=M(R),X=(M(P)-M(C))/Math.max(1e-6,ga(...I)),O=[],j=[];for(let $=0;$<y;$++){let it=Le*$/y,st=ma(it),pt=pa(it);O.push(D(D(A,N,st*k),w,pt*k*x)),j.push(Gn(D(D(D([0,0,0],N,st),w,pt/x),L,-X)))}for(let $=0;$<y;$++){let it=($+1)%y,st=O[$],pt=O[it],Nt=T[$],Xt=T[it];!st||!pt||(Nt&&Xt&&(s(Nt,Xt,pt,5.125,p,S[$],S[it],j[it]),s(Nt,pt,st,5.125,p,S[$],j[it],j[$])),b&&E===0&&s(A,pt,st,5.125,p),b&&E===v&&s(A,st,pt,5.125,p))}T=O,S=j}}function r(o,d,p,m,g=9){i(x=>ae(o,d,x),p,m,1,g)}function c(o,d,p,m,g=20){r(D(o,ct,-p/2),D(o,ct,p/2),d,m,g)}function a(o,d,p,m){i(g=>D(o,[ma(Le*g)*d,pa(Le*g)*d,0]),p,m,44,8,1,!1)}function l(o,d,p,m,g,x=0){let b=ma(x),_=pa(x),v=(A,C,P)=>D(o,[A*b-C*_,A*_+C*b,P]),y=m/2,M=.16*Math.min(d,p),T=t?0:Math.min(.08,M*.31,.32*m),S=(A,C=0)=>{let P=d/2-C,I=p/2-C;return[v(-P+M,-I,A),v(P-M,-I,A),v(P,-I+M,A),v(P,I-M,A),v(P-M,I,A),v(-P+M,I,A),v(-P,I-M,A),v(-P,-I+M,A)]},w=S(-y),E=S(y-T),R=T?S(y,T):E;for(let A of[0,1,2,3,4,5,6,7]){let C=[1,2,3,4,5,6,7,0][A];n(w[A],w[C],E[C],E[A],g),T&&n(E[A],E[C],R[C],R[A],g),A&&A<7&&(s(R[0],R[A],R[C],5.125,g),s(w[0],w[C],w[A],5.125,g))}}function h(o,d,p=1,m=gn){let g=Math.max(1,Math.ceil(ga(...D(d,o,-1))/1.25));for(let x=0;x<=g;x++){let b=ae(o,d,x/g);e(b[0],b[1]+p/2,b[2],.055,p,.055,m)}r(D(o,Rt,p),D(d,Rt,p),.036,m,6),t||r(D(o,Rt,p*.49),D(d,Rt,p*.49),.023,m,5)}function u(o,d,p,m,g,x=p){let b=Gn(li(D(d,o,-1),ct));function _(M,T,S,w){return D(D(M,b,S*T*.5),ct,w*m*.5)}let v=[_(o,p,-1,-1),_(o,p,1,-1),_(o,p,1,1),_(o,p,-1,1)],y=[_(d,x,-1,-1),_(d,x,1,-1),_(d,x,1,1),_(d,x,-1,1)];for(let M of[0,1,2,3]){let T=[1,2,3,0][M];n(v[M],y[M],y[T],v[T],g)}n(v[0],v[1],v[2],v[3],g),n(y[3],y[2],y[1],y[0],g)}function f(o,d,p){r(D(o,Rt,-4),o,d,p,16);let m=g=>D(o,[d*.94*ma(g*Le/10),-.034,d*.94*pa(g*Le/10)]);for(let g=0;g<10;g++)s(D(o,Rt,-.034),m(g+1),m(g),4,.74)}return{tube:i,rod:r,disc:c,torus:a,beam:u,block:e,face:n,panel:l,railing:h,foot:f,preview:t}}var{sin:jr,cos:_a}=Math;function jh({disc:s,torus:t,panel:e,beam:n,preview:i},r,c){let a=r.machineIris,l=Math.round(r.machineArmor),h=Le/Math.max(l,8);s(D(c,ct,-.13*a),1.11*a,.19*a,ft,56);for(let u of[1.13,.82,.57])t(D(c,ct,.12*a),u*a,.046*a,u>.9?At:ot);t(D(c,ct,.24*a),.486*a,.019*a,He);for(let u=0;u<l;u++){let f=Math.PI/2+(u-(l-1)*.5)*h,o=u%3===0?.039:0,d=(g,x,b)=>D(c,[g*_a(f)-x*jr(f),g*jr(f)+x*_a(f),b+o],a),p=h*.84*a,m=u%4===1?Ye:u%2?Ge:ft;if(e(d(.995,0,.106),.47*a,p,.36*a,m,f-.105),e(d(1.069,-.012,.293),.263*a,.79*p,.058*a,ot,f),e(d(1.09,-.01,.339),.184*a,.68*p,.061*a,m,f),e(d(.765,0,.173),.3*a,.6*p,.244*a,ft,f-.27),n(d(.94,.015,.342),d(.655,.083,.344),.064*a,.046*a,At,.047*a),s(d(.864,0,.367),.067*a,.047*a,ot,10),s(d(.864,0,.395),.039*a,.023*a,u%3?At:He,8),u%2===0)e(d(1.26,-.004,.068),.21*a,.45*p,.31*a,ft,f),e(d(1.29,-.004,.237),.067*a,.32*p,.037*a,u%4?ft:De,f),e(d(1.07,.009,.375),.084*a,.61*p,.017*a,Pe,f);else for(let g of[-1,0,1])e(d(1.093,g*h*.118,.375),.119*a,.019*a,.022*a,g?Wt:He,f);if(!i)for(let g of Tt)s(d(.984,g*h*.31,.302),.018*a,.048*a,At,6)}}function Zh({rod:s,block:t},e,n){s(e,D(e,Rt,n),.052,ot,6),s(e,D(e,Rt,n*.57),.096,ft,7),t(e[0],e[1]+n,e[2],.12,.22,.12,De)}function cl({block:s,beam:t,railing:e},n,i,r,c){s(n,i,r,c,.18,1.32,Xn),s(n,i-.13,r+.63,c,.16,.13,ft);for(let a of Tt){let l=n+a*(c/2-.53);t([l,i-.83,r-.55],[l-.37*a,i-.1,r+.37],.16,.27,ot),s(l,i-.18,r+.68,1.05,.13,.14,Pe)}e([n-c/2,i+.08,r+.61],[n+c/2,i+.08,r+.61],.89,gn)}function Jh(s,t){let{block:e,panel:n,beam:i,rod:r,disc:c,tube:a,preview:l}=s,h=t.machinePylons;for(let u of Tt){let f=h*(u===1?.87:1),o=_t+u*(t.machineWidth+2.48),d=(g,x,b)=>[o+u*g,x,b];e(o,f*.5-1.8,-4.51,4.25,f+3.6,5.42,ti,!0),e(o+u*2.1,f*.45-1.6,-6.9,2.74,f*.9+3.2,4.82,ft,!0),n(d(.3,f*.51,-1.87),3.58,f*.95,.53,ot);let p=Math.max(1,Math.round(f/3.3)),m=f/p;for(let g=0;g<p;g++){let x=(g+.5)*m;n(d(.14,x,-1.34),3.48,m*.86,.62,g%2?ft:Ge),n(d(.64,x,-.99),1.94,m*.59,.22,qe);for(let b=0;b<4;b++)e(o+u*(.03+b*.36),x,-.863,.16,m*.48,.12,ot);if(n(d(-1.16,x,-1.02),.72,m*.74,.31,g%2?Ye:ft),n(d(-1.16,x+.21*m,-.84),.34,.13*m,.09,g%2?De:He),!l)for(let b of Tt)c(d(1.49,x+b*m*.33,-.995),.076,.09,ot,6)}for(let g of Tt){let x=d(g*2.39,-.56,-.89),b=d(g*1.41,f*.49,-1.11);i(x,b,.98,1.22,ft,.66),i(D(x,ct,.68),D(b,ct,.68),.58,.27,Ye,.41),i(D(x,ct,.86),D(b,ct,.86),.29,.17,ot,.17);let _=o+u*(2.32+.32*g);r([_,-1,-.78],[_,f*.81,-.78],.121,Ze,8);for(let v=0;v<p;v++){let y=(v+.21)*m*.83;r([_,y,-.78],[_,y+.123,-.78],.169,ft,8)}}n(d(0,f-.3,-3.49),4.81,1.17,4.43,ft),n(d(0,f-.13,-1.09),3.76,.61,.44,qi),e(o,f+.23,-.86,4.88,.11,.49,At),f>5&&cl(s,o,f*.43,-.23,4.74),f>10&&cl(s,o,f-.73,-.46,4.94);for(let g=0;g<3;g++){Zh(s,d(1.51-g*1.15,f,-2.93),1.41+(g===0?2.19:.41*g));let x=d(1.01+g*.29,f*.83,-.72);a(Ot(x,D(x,[0,-2.3,.17]),d(5.23,f*.37,.11*g),d(7.9,f*.76,-6)),.045+.016*g,Wt,13,6)}e(o+u*6.54,f*.54-1.8,-9.62,4.23,f*1.08+3.6,5.61,ft);for(let g=0;g<4;g++){let x=-10.2-g*.46,b=4.8+1.05*g,_=f*(1.02+.26*jr(.73+3*g+u));e(o+u*b,_*.5-1.6,x,1.76,_+3.2,4.7,ti),e(o+u*b,_-.51,x+2.37,1.42,.29,.14,qi),g%2&&Zh(s,d(b,_,x),1.93)}if(t.machineIris>0){let g=t.machineIris;for(let x of Tt){let b=[_t+u*.86*g,6.5+(.63+.28*x)*g,-3.4+.2*g],_=d(-1.87,f*(.56+x*.21),-2.28);r(b,_,.218,ot),r(D(b,ct,.36),D(_,ct,.36),.081,At)}}}}function cg({disc:s,torus:t,rod:e,tube:n,block:i},r,c,a){let l=(h,u,f)=>D(r,[c*h,u,f],a);n(Ot(l(.91,4,-.54),l(.91,.29,-.54),l(0,1.7,.24),l(0,-.09,.24)),.218*a,Ze,13,10),e(l(0,-.16,.24),l(0,-4.81,.24),.214*a,Ze,9);for(let h of[-1.2,-.31,.3])e(l(0,h-.065,.24),l(0,h+.065,.24),.292*a,ft,10);i(...l(0,0,.19),.55*a,.43*a,.51*a,ot),s(l(0,0,.47),.25*a,.24*a,At,12),s(l(0,0,.64),.083*a,.37*a,ft,8),t(l(0,0,.83),.41*a,.053*a,Zr);for(let h=0;h<5;h++){let u=Le*h/5;e(l(0,0,.83),l(.4*jr(u),.4*_a(u),.83),.032*a,Zr,6)}}function Kh(s,t){let{block:e,rod:n,beam:i,tube:r,panel:c,disc:a,railing:l}=s,h=Math.round(t.machineLab),u=Math.max(5.6,t.machineWidth+1.39),f=6.43+h*3.36;e(_t,f/2-1.72,-6.86,2*u+3.8,f+3.44,1.55,ti,!0);for(let o=0;o<h;o++){let d=6.41+3.36*o,p=_t+(o%2?1.89:-1.89);e(_t,d+2.86,-5.17,2*u+1,.48,1.88,ft),e(p,d+1.69,-5.69,6.8,1.99,.81,ot);for(let m=0;m<9;m++){let g=p+(m-4)*.73;e(g,d+1.89,-5.21,.64,1.17,.15,m===2+o?Wt:qi),e(g,d+1.12,-5.24,.64,.33,.14,qe)}cl(s,_t,d+.12,-4.42,u*2+.4);for(let m of Tt){let g=_t+m*(u-.17);e(g,d+2.47,1.44,.56,1.51,14.76,ft);for(let x of[-3,1.21,5.42])i([g,d+.89,x],[g-1.47*m,d+2.66,x],.23,.23,ft),e(g-m*1.27,d+2.16,x,1.59,.21,.38,Wt),e(g-m*1.27,d+2.01,x,1.43,.087,.19,zh)}}for(let o of Tt){let d=_t+o*u,p=(x,b,_)=>[d+x*o,b,_];e(d+o*1.08,f*.5-1.75,1.24,1.81,f+3.5,15.29,ti,!0);for(let x=0;x<4;x++){let b=-3.86+x*3.88;e(d,f*.5,b,.68,f,1.1,ft),e(d-o*.2,1.12,b,.44,2.26,1.29,Ce),o===1&&e(_t,f-.08,b,u*2,.52,.46,ot),cg(s,p(-.59,3.29-x*.17,b+.9),o,1.24-x*.063);for(let _=0;_<3;_++){let v=5.54+.42*_,y=p(-.42,v,b),M=p(-.42,v,b+3.88);n(y,M,_===2?.132:.183,_===1?Ce:ft,9),n(y,D(y,ct,.15),.221,At)}}e(d-.49*o,1.74,1.27,1.39,.18,14.45,Xn),l(p(-1.16,1.82,-4.15),p(-1.16,1.82,8.49),.97,Ze);let m=_t+o*2.42,g=[m,5.27,-2.72];r(Ot([m,-.74,-2.72],[m,5.03,-2.72],[m,5.27,-2.72],p(.16,5.27,-2.72)),.228,ft,16,12);for(let x=0;x<3;x++){let b=m+o*(1.21+x*.56),_=6.63+x*.21;r(Ot([b,3.47,-3.01],[b,7.62,-3.01],[b,_,-3.14],[b,_,-6.54]),.13,x===1?Ze:ot,11,8)}c(D(g,Rt,.18),1.02,.71,.2,ot),e(_t+o*2.64,5.59,-2.62,.43,.098,.11,De),a(D(g,ct,.13),.107,.08,At,8),e(_t+o*1.66,3.16,-2.982,.14,6.17,.15,Pe),e(d-o*.33,6.78,1.72,.56,.49,13.04,ot)}}function $h({rod:s,tube:t,block:e,preview:n},i){let r=Math.round(i.machineCables),c=Math.max(4.75,i.machineWidth+.93),a=Math.max(7.92,i.machinePylons*.91,6.23+Math.round(i.machineLab)*2.84);for(let l=0;l<r;l++){let h=-2.85+l*1.48,u=a+.61*jr(l*4.77),f=.83+1.69*(.5+.5*_a(l*13.79));for(let o of Tt){let d=_t+o*c;s([d,-2,h],[d,u+.29,h],.157,ft,8),e(d,u,h,.73,.51,.46,ot),e(d,u+.28,h,.43,.11,.28,De),l&&s([d,u-.23,h],[d,u-1.1,h-1.48],.093,ft,7)}for(let o=0;o<(n?2:4);o++){let d=[_t-c,u,h+.087*o],p=[_t+c,u-.13,h+.087*o],m=f*(1+o*.16),g=Ot(d,D(d,[.29*c,-m,.57]),D(p,[-.44*c,-m+.22*o,.57]),p);if(t(g,o===0?.094:.049,o===3?Ze:Wt,20,6),o===0)for(let x of[.14,.89])s(g(x-.008),g(x+.008),.138,At,7)}}}function lg({block:s,beam:t,foot:e,railing:n,rod:i,torus:r,panel:c},a,l,h){let u=1.18*h;for(let f of Tt){let o=a+f*.77*u;e([o,.23,l],.24*h,ot),s(o,.33,l,.21*h,.16,1.43*h,Ze),s(o,.5,l+.52*h,.26*h,.09,.17*h,ft),i([o-.17*h,.59,l+.52*h],[o+.17*h,.59,l+.52*h],.05,At,7),s(a+f*.59*u,.24,l+.71*h,.53*u,.19,.06,Pe);let d=[o,.19,l+.81*h];r(d,.16*h,.067*h,Wt),i([o,.38,l+.68*h],D(d,Rt,.14*h),.034,ot)}s(a,.36,l,2*u,.24,1.41*h,Xn),s(a,.17,l,1.81*u,.15,1.32*h,ot),s(a-u-1.23,.36,l,2.46,.24,1.41*h,Xn),t([a-.69*u,.01,l],[a-u-1.4,.24,l],.13,.47,ft),n([a-u-2.43,.46,l+.63*h],[a-u-.08,.46,l+.63*h],.89,ft),n([a-u-2.43,.46,l-.63*h],[a-.35*u,.46,l-.63*h],.89,Ce),c([a-u-1.25,.86,l+.66*h],.74,.42,.07,ot),s(a-u-1.25,.96,l+.71*h,.48,.06,.08,He)}function Qh(s,t){let{block:e,beam:n,disc:i,rod:r,tube:c,panel:a,torus:l,preview:h}=s,{x:u,z:f,reach:o,elbow:d}=i0(t);lg(s,u,f,Math.max(.63,o));let p=(M,T,S)=>[u+o*M,.48+o*T,f+o*S],m=(M,T,S,w)=>{i(M,T*o,S*o,ot,14),i(D(M,ct,(S/2+.012)*o),T*.79*o,.045*o,w,12),i(D(M,ct,(S/2+.053)*o),T*.36*o,.059*o,At,6)};for(let M of Tt){let T=p(.36*M-.047,.23,.17*M),S=p(.36*M+.121,.807,.23*M),w=p(.186*M,1.37,.043*M),E=D(T,[.067,-.139,.05],o);e(...E,.47*o,.18*o,.54*o,Wt),a(D(E,Rt,.088*o),.47*o,.17*o,.54*o,ft),a(D(E,[.16,.046,.13],o),.22*o,.146*o,.36*o,Pe);for(let A of Tt)r(D(T,ct,.114*o*A),D(S,ct,.114*o*A),.049*o,At,7),r(D(T,ct,.114*o*A),D(ae(T,S,.63),ct,.114*o*A),.078*o,ot,7);n(D(T,ct,.161*o),D(S,ct,.161*o),.133*o,.11*o,Ge,.24*o),n(w,S,.282*o,.269*o,ot,.185*o),n(D(w,ct,.141*o),D(ae(w,S,.68),ct,.141*o),.264*o,.11*o,M>0?Ge:te,.192*o),n(D(ae(w,S,.27),ct,.21*o),D(ae(w,S,.43),ct,.21*o),.241*o,.022*o,Ce),m(T,.117,.38,te),m(S,.162,.37,M>0?te:Ge),m(w,.141,.33,ft);let R=Ot(w,D(w,[-.42,.03,-.09],o),D(S,[-.29,-.1,-.12],o),S);c(R,.036*o,Wt,8,6)}a(p(0,1.391,0),.571*o,.293*o,.44*o,ft),a(p(.023,1.42,.229),.431*o,.17*o,.043*o,Pe),r(p(0,1.48,0),p(.06,2.06,0),.156*o,At);for(let M of Tt){let T=p(.168*M,1.5,0),S=p(.27*M+.072,2.07,.044);r(T,S,.079*o,ot),r(ae(T,S,.21),ae(T,S,.79),.093*o,Ze),c(Ot(p(.19*M,1.57,-.075),p(.44*M,1.73,-.24),p(.52*M,1.87,-.24),S),.042*o,Wt,8)}a(p(-.159,2.12,-.288),.87*o,.92*o,.38*o,ft),a(p(-.508,2.12,-.271),.27*o,.76*o,.41*o,Ce),r(p(-.45,2.51,-.249),p(-.55,3.38,-.249),.021*o,ot,6),r(p(-.544,3.32,-.249),p(-.55,3.4,-.249),.034*o,De,6),c(Ot(p(-.41,2.32,-.21),p(-.65,2.89,-.32),p(.28,2.72,-.42),p(.34,2.25,-.28)),.054*o,Wt,13),a(p(.028,2.18,0),.81*o,.657*o,.57*o,ft,-.092),a(p(.072,2.22,.258),.702*o,.463*o,.19*o,Ge,-.092),a(p(.014,2.26,.369),.436*o,.174*o,.079*o,qe,-.092),a(p(.232,2.094,.387),.272*o,.093*o,.048*o,Ce,-.092);for(let M=0;M<3;M++)e(...p(-.213+M*.074,2.11,.39),.043*o,.09*o,.026*o,M===2?De:ol);r(p(.116,2.38,0),p(.174,2.87,.086),.141*o,Wt),r(p(.139,2.512,0),p(.175,2.64,.064),.187*o,At),a(p(.185,2.831,.078),.706*o,.491*o,.532*o,te,-.09),a(p(.216,2.841,.319),.626*o,.341*o,.166*o,ot,-.09),a(p(.2,3.073,.113),.763*o,.132*o,.592*o,Ge,-.09);for(let[M,T,S,w]of[[.21,2.86,.132,He],[-.004,2.862,.061,ol],[.42,2.837,.062,De]])i(p(M,T,.403),S*o,.067*o,ya,14),i(p(M,T,.443),S*.75*o,.027*o,w,14),h||l(p(M,T,.436),S*.85*o,S*.088*o,At);for(let M of Tt)r(p(.21+M*.32,2.61,.431),p(.21+M*.32,2.98,.427),.021*o,ot,6);r(p(-.11,2.61,.431),p(.53,2.61,.431),.028*o,At,6);let g=p(-.468,2.31,-.026),x=p(-.84,1.746,.059),b=p(-.692,1.254,.084);n(g,x,.241*o,.22*o,ot),n(x,b,.199*o,.26*o,te,.16*o),r(D(x,ct,.14*o),D(b,ct,.14*o),.043*o,At),a(D(g,ct,.087*o),.412*o,.37*o,.33*o,te,-.36),m(g,.152,.57,Ge),m(x,.13,.32,ft),m(b,.124,.29,Ge),l(p(-.72,.911,.077),.236*o,.062*o,Ze);for(let M of Tt)n(b,p(-.69+M*.087,1.104,.087),.071*o,.155*o,ot),n(p(-.69+M*.087,1.104,.087),p(-.7+M*.04,1.053,.087),.071*o,.155*o,ft);let _=p(.524,2.35,.152),v=p(1.353,1.78,.29),y=p(1.53,1.61,.29);n(_,d,.212*o,.274*o,ot),r(D(_,ct,.133*o),D(d,ct,.133*o),.054*o,Ze),a(_,.403*o,.317*o,.376*o,Ye,-.12),m(_,.146,.42,te),n(d,v,.241*o,.234*o,ba,.154*o),n(D(d,ct,.111*o),D(ae(d,v,.74),ct,.111*o),.217*o,.135*o,Hh,.169*o),n(D(ae(d,v,.31),ct,.194*o),D(ae(d,v,.57),ct,.194*o),.152*o,.041*o,Gh),c(Ot(d,D(d,[.09,.31,0],o),D(v,[-.12,.31,0],o),v),.031*o,Xh,8,6),m(d,.157,.432,Ge),i(v,.139*o,.26*o,ba,12),i(D(v,ct,.144*o),.075*o,.059*o,Wh,9),r(v,y,.082*o,al,8);for(let M of Tt){let T=D(y,[M*.176,-.171,0],o);n(y,T,.108*o,.143*o,ba,.091*o),n(T,D(y,[M*.074,-.332,0],o),.082*o,.123*o,al,.031*o)}}function ll(s,t,e){let{block:n,foot:i,beam:r,panel:c,rod:a,tube:l,preview:h}=s,{y:u,z:f}=s0(t),o=_t+e*Ir(t),d=(m,g,x)=>[o+m*e,u+g,f+x];i(d(.15,-.23,-.19),.439,ft);for(let m=0;m<3;m++){let g=-.31-m*.27;a(d(.15,g-.059,-.19),d(.15,g+.059,-.19),.464,m===1?te:ot,14)}for(let m of Tt)r(d(.15+m*.31,-.69,-.19),d(.15+m*.64,-.27,-.19),.084,.35,At);n(...d(.21,-.221,-.17),1.62,.197,.98,ot),n(...d(.21,-.217,.34),1.46,.132,.034,Pe),c(d(.21,-.091,-.21),1.38,.123,.81,Ye),n(...d(.29,-.023,.013),.56,.048,.063,De);for(let m of Tt){let g=d(.24+m*.54,.003,-.19);a(D(g,Rt,-.17),D(g,Rt,.087),.057,ft,7),n(...g,.26,.111,.16,Ze)}if(t.machineArms<.5)r(d(.71,-.19,-.27),d(.71,.93,-.27),.141,.21,ft),r(d(.71,.91,-.27),d(0,.91,-.27),.139,.19,ft);else{let m=d(t.machineWidth-Ir(t),1.52-u,.12);l(Ot(m,D(m,[-e*.83,-.41,0]),d(.47,-.69,-.16),d(.38,-.16,-.14)),.058,Wt,13,7)}c(d(.034,.796,-.14),.288,.386,.387,ft),l(Ot(d(.031,.86,-.2),d(.63,.95,-.2),d(.54,.43,-.07),d(.01,.46,-.04)),.047,Wt,9,6),a(d(.061,.683,-.114),d(.026,.27,-.045),.119,Ze),a(d(.027,.31,-.052),d(0,.078,0),.076,At),a(d(0,.089,0),d(0,-.009,0),.078,Vh,10);let p=Math.round(t.machineWeld);for(let m=0;m<p;m+=h?2:1){let g=.033+.019*Math.sin(Le*.29*m);a(d(0,-g,0),d(0,.003,0),.014+.005*Math.sin(m*2.7),qh+m/256,5)}}function tu(s,t){let{block:e,beam:n,rod:i,disc:r,torus:c,face:a,railing:l,panel:h,tube:u,preview:f}=s,o=t.machineHull,d=o+.07,p=_t+t.machineWidth+4.11,m=t.machineZ+6.37,g=A=>[p+3.12*(1-A),0,m-15.86*(1-A)],x=(A,C,P)=>D(g(A),[.981*P,C,.193*P]),b=A=>3.07*Math.sqrt(Math.max(0,1-A**5))+.021,_=(A,C,P,I=0)=>{let L=Math.max(.014,b(C)-I)*(.78+.22*P);return x(C,o*P,A*L)},v=16,y=6,M=t.machineBreach;for(let A of[.16,.32,.48,.64,.8,.91])s.foot(x(A,Math.min(.16,.34*o),0),.76*b(A),ot);for(let A=0;A<v;A++){let C=A/v,P=(A+1)/v;a(_(-1,C,1),_(-1,P,1),_(1,P,1),_(1,C,1),Xn);for(let I of Tt){let L=($,it,st=0)=>_(I,$,it,st),F=L(C,1),N=L(P,1),k=L(C,0),X=L(P,0),O=($,it,st,pt,Nt)=>{I<0?a($,it,st,pt,Nt):a(pt,st,it,$,Nt)};O(D(k,Rt,-3),D(X,Rt,-3),X,k,Ce),O(L(C,0,.54),L(P,0,.54),L(P,1,.54),L(C,1,.54),ot),A>0&&A<v-1&&(i(L(C,.04,.15),L(C,1,.15),.107,Ce,7),i(L(C,.17,.13),L(P,.17,.13),.076,Ze,6));let j=.729+.027*Math.sin(A);for(let $=0;$<y;$++){let it=$/y,st=($+1)/y,pt=Math.hypot(((C+P)*.5-j)*3.3,((it+st)*.5-.57)*1.37),Nt=I<0?M*(.71+.15*Math.sin(A*2.61+$*7.43))-pt:-1;if(Nt>.071)continue;let Xt=Nt>0?-.43:0,pe=$===0?Ce:$===y-1?Ge:A%7===4&&$===1?Ye:ft;O(L(C,it),L(P,it,Xt),L(P,st),L(C,st),pe)}if(i(F,N,.103,ot,7),I>0||C<.46||C>.79||M<.43?l(F,N,.81,ft):i(F,D(F,[-M*.66,.64,M*.31]),.042,Ce,6),A===v-1){i(N,X,.094,Ce,8);for(let $=1;$<11;$++){let it=$*.061;i(L(.979,it,-.032),L($%2?.994:.987,it,-.065),.036,Ge,6)}}}}let T=_(-1,.947,.76,-.11);r(T,.416,.25,Ce,16),r(D(T,ct,.13),.31,.061,Wt,16),c(D(T,ct,.17),.35,.054,ft);let S=Ot(D(T,ct,.21),D(T,[.24,-1.17,.54]),x(1.02,.17,-1.33),x(1.06,-.78,-1.22));if(u(S,.068,ot,19,7),!f)for(let A=0;A<18;A+=2)i(S(A/18),S((A+1)/18),.09,Ze,6);let w=x(.27,d,0),E=(A,C,P)=>D(w,[A,C,P]);e(...E(0,1.01,0),4.13,2.02,3.97,Ge),e(...E(0,2.11,0),4.37,.19,4.21,ft),h(E(-.17,2.98,.32),4.61,1.61,3.47,Ge);for(let A=0;A<6;A++)e(...E(-2+A*.72,3.08,2.082),.605,.81,.143,qi),e(...E(-2+A*.72,1.06,2.007),.603,.73,.12,qe);e(...E(-.19,3.24,2.17),4.33,.06,.061,ft);for(let A of Tt){let C=x(.84,d,A*1.09);i(C,D(C,Rt,.57),.084,ft,8),i(D(C,[0,.56,-.2]),D(C,[0,.56,.2]),.071,At,7)}for(let A=0;A<4;A++)e(...E(-2.481,3.08,-.86+A*.79),.18,.81,.63,qi);e(...E(-.12,3.86,.31),4.99,.21,3.81,ft),l(E(-2.29,4,2),E(2.13,4,2),.83);for(let A of Tt){let C=x(.56,d,1.79*A);i(C,D(C,Rt,1.03),.284,Ce,10),i(D(C,Rt,.94),D(C,Rt,1.16),.328,ft,10),e(...x(.76,d+.26,A*.81),.33,.52,.46,ot);let P=E(1.21*A,4.17,0),I=E(.21,7.87,.53);i(P,I,.032,Wt,6)}i(E(.21,3.81,.53),E(.21,8.41,.53),.093,ft),e(...E(.21,7.14,.53),2.43,.106,.16,Ce),e(...E(.21,8.52,.53),.18,.25,.18,De);let R=x(.68,d,0);i(R,D(R,Rt,3.67),.117,ot),i(D(R,Rt,3.49),D(R,Rt,3.76),.156,He);for(let A of Tt){let C=x(.41,d+3.91,A*1.67);u(Ot(C,D(C,Rt,-1.62),D(R,Rt,1.49),D(R,Rt,3.41)),.033,Wt,10,6)}n(x(.59,d,1.47),x(.64,d+2.93,.84),.31,.41,Ye),n(x(.64,d+2.93,.84),x(.81,d+1.36,1.63),.264,.43,Ce)}function hg(s,t,e,n){let{block:i,beam:r,rod:c,panel:a,railing:l,tube:h,disc:u}=s,f=(b,_,v=0)=>D(t,[b*e,_,v]);i(...f(0,-1.86),7.31,5.39,5.47,ti);for(let b of Tt){let _=f(b*2.8,.73),v=f(b*1.41,n*.59);r(_,v,1.48,1.86,ft,.91),r(D(_,ct,1.06),D(v,ct,1.06),.33,.31,Ce),c(f(b*2.91,.73,-1.81),v,.31,ft,7)}let o=n*.59;i(...f(0,o),5.73,.77,4.21,ft),i(...f(0,o-.28,2.17),5.61,.36,.19,Pe),l(f(-2.76,o+.36,2.01),f(2.76,o+.36,2.01),.93,ft),c(f(0,o+.24),f(0,o+1.43),1.69,ot,12),a(f(-1.09,o+2.43),4.51,2.46,3.62,Ye),i(...f(-3.26,o+1.76),2.22,1.68,3.95,ti),i(...f(1.31,o+1.59,1.63),1.68,2.23,2.05,Ge),i(...f(1.31,o+1.79,2.69),1.44,1.43,.12,qi);let d=f(.63,o+2.83,1.46),p=f(8.81,n+3.27,1.46),m=f(-1.01,n+.43);for(let b of Tt)r(f(-.93+b*1.81,o+2.81),m,.32,.37,ft);for(let b of[-.65,.65])c(D(m,[0,0,b]),D(p,[0,0,b]),.058,Wt,6);c(m,f(-3.36,o+1.46),.084,Wt,6);let g=(b,_)=>D(ae(d,p,b),[e*_*(.86-.34*b),0,0]);for(let b of Tt)r(g(0,b),g(1,b),.23,.49,Ce,.17);for(let b=0;b<11;b++){let _=b%2?1:-1;r(g(b/11,_),g((b+1)/11,-_),.107,.18,ft)}u(d,.91,1.11,ft,12),u(p,.48,.74,ot,10),i(...D(m,Rt,.19),.26,.47,.27,De);let x=D(p,Rt,-n*.42);for(let b of Tt)c(D(p,[b*.22,0,0]),D(x,[b*.22,0,0]),.043,Wt,6);a(x,.77,.86,.59,Pe),h(Ot(D(x,Rt,-.35),D(x,Rt,-1.62),D(x,[.82,-1.38,0]),D(x,[.52,-.79,0])),.091,ot,8,7)}function eu(s,t){let e=Math.round(t.machineCranes);for(let n=0;n<e;n++){let i=n%2?1:-1,r=Math.floor(n/2),c=_t+i*(t.machineWidth+5.63+r*7.71),a=-14.42-r*4.42-n%2*6.37,l=11.93+1.91*Math.cos(7.21*n);hg(s,[c,0,a],-i,l),s.block(c,-1.66,a-1.21,12.63,4.75,6.71,ti)}}var{sin:$t,cos:Ss,hypot:ug}=Math;function fg({tube:s,foot:t,disc:e,preview:n},i){let r=i.machineWidth,c=i.machineHeight,a=Math.round(i.machineRibs),l=i.machineRibStep,h=Math.round(i.machineJoints);for(let u=0;u<a;u++){let f=i.machineZ+u*l;for(let d of Tt){let p=x=>{let b=$t(x*Math.PI),_=r*(1-x*x*x-.165*b+.18*b*b*b);return[_t+d*_,c*x+.41*b,f-.69*b-.28*$t(x*Le)]},m=p(0);t(D(m,Rt,.29),.69,Wn),s(p,x=>.26+.29*(1-x)**6+.13*x**4,xa,30,12,1.12);for(let x=0;x<h;x++){let b=(x+.5)/h,_=p(b),v=$t(Math.PI*b),y=.36+.33*(1-b)**7+.21*b**6,M=S=>p(b+(S-.5)*.87/h);s(M,S=>y*(.94+.15*$t(S*Math.PI)-.17*S),pn,4,10,1.08);let T=D(_,ct,y*.97);if(i.machineNerves>=.5&&(x+u)%3)for(let S of Tt){let w=Ot(D(M(.09),ct,.69*y),D(T,[.79*S,.38,.29],y),D(T,[.44*S,.67,.72],y),D(M(1),[.17*S,.04,1.21],y));s(w,E=>y*(.041+.234*$t(Math.PI*E)),S<0?mn:Cn,6,6,.71)}else e(T,y*.39,y*.42,Wn,10),(!n||x%2===0)&&e(D(T,ct,y*.231),y*.19,y*.075,x%4===0?wi:Cn,8);if(i.machineSweep>0){let S=i.machineNerves>=.5?1+.21*$t(b*Le+u*1.19):1,w=(.52+.77*v)*i.machineSweep*S,E=Ot(_,D(_,[d*.74,.17,.31],w),D(_,[d*.97,.71,.38],w),D(_,[d*.83,1.17,.14],w));s(E,R=>.011+y*.57*(1-R)**1.35,Cn,5,6,.72)}}for(let x of Tt)s(_=>D(p(_),[x*.26*d,.04*_,.37+.24*(1-_)**4+.15*_**7]),.066,x>0?mn:Cn,25,6);for(let x=0;x<Math.round(i.machineNerves);x++){let b=.22+.138*x,_=y=>D(p(y),[-d*(.439+.043*x-.17*(1-y)**14),-.11*y,.22+.073*x+.063*$t(14*y+x)]);s(y=>_(b*y),.021+x*.003,Yr,16,6);let v=_(b);if(e(v,.104,.11,Wn,9),e(D(v,ct,.061),.061,.043,wi,8),u+1<a){let y=D(v,ct,l),M=Ot(v,D(v,[-d*.28,-.41,.34*l]),D(y,[-d*.17,-.84,-.33*l]),y);s(M,.038,x%2?Yr:mn,13,6)}}if(i.machineNerves>=.5){for(let b=0;b<4;b++){let _=.625+b*.072,v=p(_),y=Ot(v,D(v,[-.37*d,.74,.49]),[_t+d*(.41+b*.16),c-.16,f-.61+b*.17],[_t+d*(.37+.15*b),c-.91-.13*b,f+.41]);s(y,M=>.024+.152*(1-M)+.049*$t(M*Math.PI),b%2?mn:Cn,12,8,.87),!n&&b===1&&s(M=>D(y(M),ct,.12*(1-M)+.034),.024,Yr,12,6)}let x=p(.05);s(Ot(x,D(x,[d*.19,.47,.81]),D(x,[-d*.71,.97,.72]),D(x,[-d*.72,1.41,.19])),b=>.019+.174*(1-b),Cn,9,8)}let g=D(m,[-.46*d,1.16,.42]);if(e(g,.144,.19,mn,14),e(D(g,ct,.097),.102,.023,wi,12),u+1<a)for(let x=0;x<4;x++){let b=.52+.13*x,_=p(b),v=D(_,[0,0,l]),y=Ot(_,D(_,[-.52*d,-.53,.93]),D(v,[-.45*d,-.96,-1.1]),v);s(y,M=>.074+.13*(1-$t(Math.PI*M)),x%2?pn:mn,9)}}let o=[_t,c-.23,f];if(i.machineNerves>=.5)for(let d of Tt){let p=Ot(D(o,[d*.23,.05,.22]),D(o,[d*1.46,.25,.34]),D(o,[d*1.13,-.71,1.21]),D(o,[d*.22,-1.03,.87]));s(p,m=>.03+.19*(1-m)+.071*$t(m*Math.PI),Cn,11,8,.76),s(m=>D(p(m),ct,.161-.12*m),.038,Yr,11,6)}s(d=>D(o,[0,-.67*Ss(d*Math.PI),.74*$t(d*Math.PI)]),d=>.02+.65*$t(d*Math.PI),Wn,15,16,.74,!0,[1,0,0]);for(let d=0;d<6;d++){let p=D(o,[0,.09-d*.119,1.09-.029*d*d]);e(p,.31-d*.033,.12,d===5?wi:mn,12)}}a>1&&s(u=>[_t,c+.07,i.machineZ+l*(a-1)*u],.35,pn,1,14,1,!0,Rt)}function dg({tube:s,foot:t,disc:e,torus:n,rod:i,beam:r,preview:c},a,l){let h=l%2?1:-1,u=Math.floor(l/2),f=a.machineZ+3.08*u,o=a.machineScale*(1-.13*u),d=[_t+a.machineWidth*h,0,f],p=(x,b,_)=>D(d,[h*x,b,_],o);t(D(d,Rt,.37),.74*o,Wn);let m=Ot(p(0,-.15,0),p(.84,2.01,-.6),p(-.61,3.29,-1.23),p(-.61,3.29,.81));s(m,x=>o*(.46-.2*$t(Math.PI*x)+.19*x**4),Wn,22,18,1,!1,[1,0,0]);for(let x=0;x<12;x++){let b=(x+.5)/12;s(_=>m(b+(_-.5)*.047),_=>o*(.52-.19*$t(Math.PI*b)+.19*b**4+.031*$t(_*Math.PI)),x%3===2?mn:pn,2,12,1,!1,[1,0,0])}let g=p(-.61,3.29,.64);if(e(g,.49*o,.09*o,xa),e(D(g,ct,.051*o),.23*o,.047*o,wi),e(D(g,ct,.085*o),.17*o,.048*o,Wn),n(p(-.61,3.29,.81),.66*o,.069*o,Cn),a.machineLab>=.5){let x=p(-.61,3.29,.79),b=(y,M,T)=>D(x,[Ss(y)*M,$t(y)*M,T],o);n(x,.731*o,.071*o,ft);for(let y=0;y<10;y++){let M=Le*y/10;e(b(M,.731,.062),.045*o,.057*o,y%5?At:Pe,6),y%5||r(b(M,.7,.052),b(M,.92,.045),.19*o,.14*o,Ye,.137*o)}let _=p(.71,2.96,-.24),v=p(.89,4.47,-.32);i(_,v,.127*o,ft),i(v,D(v,Rt,.15),.143*o,De),s(Ot(p(-.61,3.35,-.48),p(.43,3.61,-.72),_,v),.071*o,Wt,11,7);for(let y of Tt){let M=p(.06,1.4+y*.31,.18);i(D(M,Rt,-.069),D(M,Rt,.069),.47*o,ft,12),i(M,D(M,[1.78*h,0,0]),.084*o,At)}}for(let x=0;x<8;x++){let b=x/7,_=Ot(p(.05+.51*b,.09,.19),p(1.5+b,.75,-.47*b),p(1.53+b,4.4+b,-.83),p(.32+.84*b,5.58+.25*$t(Le*b)-2.11*b,-.86));if(s(_,y=>o*(.035+.139*$t(y*Math.PI)),x%2?pn:Wn,12,7),x%2||c&&x%4)continue;let v=Ot(p(-.15,.09,.12),p(-1.5-.6*b,.81,-1.1*b),p(.15-.55*b,1.39,.74),p(-.52+.23*b,3.07,.28));s(v,(.061+.017*b)*o,x%2?mn:Cn,12,7)}for(let x of Tt){let b=Ot(p(-.61,3.82,-.68),p(-.61+x*1.54,4.17,.77),p(-.61+x*.85,2.83,1.16),p(-.61+x*.32,1.92,1.31));s(b,_=>o*(.008+.211*(1-_)),pn,13,8)}}function pg(s,t){let{disc:e,torus:n,tube:i,foot:r,preview:c}=s,a=t.machineIris,{y:l,z:h}=n0(t),u=[_t,l,h],f=(d,p,m)=>D(u,[d*Ss(p),d*$t(p),m],a);e(u,.93*a,.17*a,Wn,56);for(let[d,p,m,g]of[[.98,0,.073,pn],[.84,.09,.034,Cn],[.47,.153,.025,wi],[.37,.22,.074,pn],[.262,.244,.025,mn]])n(D(u,ct,p*a),d*a,m*a,g);let o=36;for(let d=0;d<o;d++){let p=d*Le/o;i(x=>f(.39+.58*x,p-.29+.52*x**.78,.119+.084*$t(x*Math.PI)),x=>a*(.022+.055*$t(x*Math.PI)),d%4?pn:Cn,7,8,.75);let g=Ot(f(.83,p,.08),f(1.09,p+.08,.13),f(1.25,p+.22,-.02),f(1.29+.17*Ss(4*p),p+.37,-.03));t.machineArmor<.5&&i(g,x=>a*(.004+.073*(1-x)),d%2?mn:pn,6,7,.74),(!c||d%2===0)&&e(f(.72,p+.06,.241),.022*a,.043*a,d%3?Wn:wi,7)}t.machineArmor>=.5&&jh(s,t,u),e(D(u,ct,.189*a),.28*a,.12*a,wi,40),i(d=>D(u,ct,a*(.246+.138*d)),d=>a*(.005+.197*Math.sqrt(1-d*d)),Oh,10,28,1,!0,Rt);for(let d of Tt){let p=[_t+d*(.72+a),.32,h+.61];r(p,.52,pn);for(let m=0;m<6;m++){let g=D(p,[d*(m-2.5)*.16,0,.11*$t(m)]),x=Ot(g,D(g,[d*2,.34*l,-.13*m]),D(g,[-d*1.26,.51*l,.27*m]),D(u,[d*(.83+.017*m)*a,-.14*a,-.11*m]));i(x,.086+m*.013,m%2?mn:pn,17,7)}if(t.machineArmor>=.5){let m=D(u,[d*.84,-.37,.098],a),g=D(p,[d*.4,2.62,.96]);s.beam(p,g,.93,.81,ft,.69),s.beam(g,m,.74,.76,Ye,.57),s.rod(D(m,ct,.47),D(g,ct,.47),.123,At),dr(s,m,.51,.97),dr(s,g,.61,1.07)}}}function mg({block:s,tube:t,rod:e,panel:n},i){if(!ki(i)||i.riverEnabled)return;let r=i.machineBays+i.machineArms+i.machineHoist+i.machineCrew+i.machineLab+i.machinePylons+i.machineHull+i.machineRobot+i.machineWeld+i.machineCranes>0,c=Math.max(5.23,i.machineWidth+1.2);s(_t,1.17,-4.71,2*c,10.31,2.66,r?ot:xa,!0),s(_t,6.34,-3.42,2*c,.135,.32,r?At:Cn);for(let a of Tt){if(r){s(_t+a*(c+.17),2.83,-4.25,.87,7.15,2.86,ti,!0);for(let l=0;l<3;l++){let h=_t+a*(1.43+(c-1.44)*(l+.5)/3);n([h,5.66,-3.02],(c-1.51)*.311,.94,.28,l===1?Ye:ft),n([h,1.07,-3.02],(c-1.51)*.311,1.82,.25,ft)}}for(let l=0;l<11;l++){let h=_t+a*((l+1)*c/11-.21);if(r)s(h,2.69,-3.26,c*.079,7.14,.25,l%4?qe:te),l>=2&&e([h,4.42+l%3*.22,-3.14],[h,6.22,-3.14],.057,At,6);else{let u=Ot([h,-.67,-3.3],[h-a*1.26,1.95,-2.93],[h+a*.91,4.12,-3.51],[h,6.24,-3.29]),f=i.machineNerves>=.5&&l<3?Wn:l%3?pn:mn;t(u,o=>c*(.035+.014*Ss(Le*3*o)),f,18)}}}}function dr({disc:s,preview:t},e,n,i){s(e,n,i,ot);for(let r of Tt){let c=a=>D(e,ct,r*(i*.5+a*n));if(s(c(.063),n*.916,n*.14,te),s(c(.15),n*.56,.096*n,Wt),s(c(.21),n*.394,.097*n,At,12),s(c(.27),n*.262,.081*n,ot,6),!(t||r<0))for(let a=0;a<8;a++){let l=Le*a/8;s(D(c(.146),[Ss(l),$t(l),0],n*.726),n*.063,.079*n,At,6)}}}function gg(s,t,e){let{rod:n,block:i,beam:r,foot:c,tube:a,disc:l}=s,h=t.machineZ,u=_t+e*t.machineWidth,f=[u,1.92,h],o=[_t+e*Ir(t),t.machineLift,h],d=D(o,f,-1),p=ug(...d)*.5,m=Math.sqrt(3.75**2-p*p),g=D(ae(f,o,.5),Gn(li(d,ct)),e*m);c([u,.49,h],1.3,ot);for(let[_,v,y,M]of[[.55,.17,1.34,Pe],[.71,.23,1.21,Wt],[.93,.24,1.14,te],[1.13,.17,.98,At]])n([u,_-v/2,h],[u,_+v/2,h],y,M,22);i(u,1.43,h,1.52,.61,1.28,te);for(let _ of Tt)i(u+_*.64,1.6,h,.21,.72,1.35,ot);i(u,1.44,h+.651,.84,.16,.063,qe);function x(_,v,y){let M=D(v,_,-1),T=Gn(li(M,ct)),S=(w,E,R)=>D(D(ae(_,v,w),T,y*E),ct,R);r(_,v,y,.79,ot,y*.7);for(let w of Tt){let E=(C,P,I)=>S(C,P,w*I);r(E(.03,0,.46),E(.74,.03,.46),y*.93,.187,te,y*.71),r(E(.19,.16,.56),E(.51,.15,.56),y*.31,.041,qe),r(E(.22,-.17,.56),E(.62,-.11,.56),y*.12,.022,gn),r(E(.64,0,.56),E(.83,0,.54),y*.68,.079,Pe,y*.53);let R=S(.062,w*.6,0),A=S(.87,w*.53,0);r(S(.064,w*.31,0),R,.33,.54,te),r(S(.87,w*.24,0),A,.26,.46,te),n(R,ae(R,A,.56),.146,ot),n(ae(R,A,.49),ae(R,A,.58),.163,gn),n(ae(R,A,.58),A,.087,At);for(let C=0;C<3;C++){let P=w*(.29-.11*C),I=Ot(S(.026,.16,P),S(.06,1.81+C*.19,P),S(.74,.85+.21*C,P),S(.92,.25,P));a(I,C===0?.064:.042,C===2?At:Wt,14,6)}}}x(f,g,1.21),x(g,o,.91),dr(s,f,.82,1.55),dr(s,g,.72,1.29),dr(s,o,.49,1.09);let b=D(o,Rt,-.58);i(b[0],b[1],h,.81,.39,.79,ot),i(b[0],b[1],h+.41,.73,.23,.053,te),i(b[0],b[1],h+.46,.43,.092,.043,He),n(D(o,Rt,-.74),D(o,Rt,-.81),.25,He);for(let _ of Tt){let v=D(o,[_*.327,-.68,0]),y=D(o,[_*(.43+.41*t.machineGrip),-1.16+.12*t.machineGrip,0]),M=D(o,[_*(.048+.81*t.machineGrip),-1.53+.098*t.machineGrip,0]);r(v,y,.23,.48,te,.19),r(y,M,.193,.44,At,.047),l(v,.143,.58,ot,12),l(y,.12,.55,ot,12),l(D(y,ct,.28),.068,.034,gn,6)}}function xg(s,t){let{block:e,disc:n,rod:i,torus:r,beam:c,tube:a,preview:l}=s,h=Math.round(t.machineBays),u=4.3;for(let f of Tt){let o=_t+f*(t.machineWidth+1.78),d=_t+f*(t.machineWidth+2.67);for(let p=0;p<h;p++){let m=t.machineZ+p*u,g=8.7+(f===1?1.71:0)+p%2*1.34,x=m-u*.5,b=o+f*2.09;e(d,-1.65,x,4.18,4.23,u,ot,!0),e(d,.51,x,4.31,.21,u,Xn),e(b,(g+.36)/2,x,4.15,g-.36,u,ot),e(b,3.1,m,4.07,4.71,.073,te),e(b,g-.61,m,3.97,1.16,.12,qe),e(o,g*.51,x,.34,g,u*.89,qe),e(o,.51*g,m,.43,g,.41,te),e(b,g+.1,x,4.42,.21,u,At),e(b,g+.73,x,2.73,1.13,2.61,qe);for(let y of[1.81,5.31,7.74]){let M=o-.47*f;e(M,y,x,1.28,.17,u,ot),e(M-.71*f,y-.12,x,.071,.19,u,Pe),e(M-.65*f,y+.91,x,.07,.064,u,gn),e(M-.65*f,y+.51,x,.046,.042,u,At);for(let T=0;T<4;T++){let S=m-T*u/4;e(M-.65*f,y+.47,S,.067,.9,.067,gn),e(o-.21*f,y+.94,S-.57,.04,1.1,.91,rl)}e(M-.76*f,y-.19,x,.051,.033,1.57,He)}e(o-f*1.3,2.72,m+.57,.18,.23,.41,He),e(o-f*.61,2.89,m+.38,1.74,.11,.176,ot);for(let y=0;y<4;y++){let M=b+(y-1.5)*.95,T=g+1.6+1.41*$t(y+p+f);i([M,g,x+.91],[M,T,x+.91],.189,At),i([M,T-.14,x+.91],[M,T,x+.91],.233,te),e(M,2.97,m+.12,.74,4.07,.14,qe)}let _=[b,6.31,m+.27];n(_,1.92,.62,gn,32),n(D(_,ct,.35),1.63,.14,Wt,32),r(D(_,ct,.47),1.75,.14,ot);let v=(y,M,T)=>D(_,[Ss(y)*M,$t(y)*M,T]);for(let y=0;y<12;y++){let M=y*Le/12;c(v(M,.29,.55),v(M+.42,1.55,.51),.25,.11,y%3?ot:At,.51),n(v(M+.14,1.89,.32),.052,.091,At,6),y%2===0&&i(v(M,.27,.69),v(M,1.76,.69),.038,ot,5)}n(D(_,ct,.63),.41,.37,te),n(D(_,ct,.83),.23,.074,At),l||r(D(_,ct,.69),1.17,.024,At);for(let y=0;y<3;y++){let M=b+(y-1)*.56;a(Ot([M,4.51,m+.31],[M,.97,m+.31],[M,1.76,m+1.17],[M,-.04,m+1.17]),.207,y===0?te:At,9),i([M,3.14,m+.371],[M,3.44,m+.371],.247,ot)}}}}function yg({block:s,beam:t},e,n,i){s(e,n,i,2.34,1.02,.081,Zr);let r=(c,a,l,h)=>{t([e+c,n+a,i+.048],[e+l,n+h,i+.048],.067,.023,gn)};r(-.47,.39,-.47,-.36),r(-.47,-.35,-.61,-.3),r(-.83,.12,-.59,.12),r(-.59,.12,-.68,-.091),r(-.68,-.091,-.88,-.26),r(-.19,.237,-.394,.034),r(-.45,.11,-.33,-.135),r(-.33,-.135,-.11,-.28),r(.2,.31,.89,.31),r(.23,.31,.21,-.12),r(.21,-.12,.091,-.36)}function bg(s,t){let{block:e,beam:n,tube:i,rod:r,foot:c}=s,a=t.machineHoist,l=t.machineWidth+1.5,h=t.machineZ,u=_t+l*.31;for(let o of Tt){let d=_t+o*l;c([d,.41,h],.67,ot),e(d,a/2,h,.62,a,.77,te),e(d,a/2,h+.41,.33,a,.074,qe),e(d,a+.49,h,.87,.84,.92,ot);let p=2.25;for(let m=0;m<2;m++){let g=o<0?1:-1,x=h+.28*m;i(Ot([d,a,x],[d,a-p-.25*m,x+.47],[d+g*l*.62,a-p,x+.51],[_t,a,x]),.039,Wt,17,5)}n([d,a*.69,h],[d-o*1.73,a,h],.24,.39,ot),e(d,a+1.37,h,.13,.93,.13,ot),e(d,a+1.91,h,.21,.27,.21,De)}for(let o of[0,1.04])e(_t,a+o,h,l*2+.83,.23,.81,te),e(_t,a+o,h+.41,l*2+.83,.093,.051,Pe);for(let o=0;o<16;o++){let d=_t-l+o*l/8,p=a+o%2*1.04,m=a+(o+1)%2*1.04;n([d,p,h],[d+l/8,m,h],.117,.24,ot)}if(t.machineHull||t.machineWeld>=.5){s.railing([_t-l,a+1.15,h+.39],[_t+l,a+1.15,h+.39],.91,ft);for(let o of Tt){let d=_t+o*(l-.39);for(let p=0;p<Math.floor(a/.37);p++)e(d,.32+.37*p,h+.58,.52,.047,.08,At);e(d-.27,a*.5,h+.58,.055,a,.08,ft),e(d+.27,a*.5,h+.58,.055,a,.08,ft),e(d-.68*o,a-.15,h+.33,.85,.12,.52,ot),e(d-.68*o,a-.24,h+.38,.71,.087,.18,He)}}yg(s,_t,a+.51,h+.46),e(_t,a-.32,h,1.47,.36,.69,ot),e(_t,a-.55,h,1.15,.14,.49,He),e(u,a+.23,h,1.53,1.22,1.31,te),e(u,a+.27,h+.69,1.29,.63,.11,rl);let f=[u,Math.max(.14,a-2.71),h+.78];for(let o of Tt){let d=u+o*.22;r([d,a+.11,h+.78],[d,f[1],h+.78],.043,Wt,6)}dr(s,f,.35,.53),i(o=>D(f,[.21*$t(4.6*o),-.24-.5*o+.088*$t(6.9*o),0]),.067,At,11,7)}function _g({block:s,foot:t,rod:e,tube:n,disc:i,railing:r},c,a){let l=_t+a*(c.machineWidth*.61+.27),h=c.machineZ+2.08,u=(o,d,p)=>[l-a*o,d+.33,h+p];for(let o of Tt)t(u(.63*o,-.094,.01),.28,ot),s(l,.216,h+.49*o,2.1,.19,.096,Pe);if(s(l,.22,h,2.13,.22,.96,Xn),c.machineHull&&c.machineHoist){let o=_t+a*(c.machineWidth+1.5),d=l+a*1.04;s((d+o)/2,.24,h,Math.abs(o-d),.18,.92,Xn),s(o,.24,h-1.02,.96,.18,2.98,ft),r([d,.33,h-.41],[o,.33,h-.41],.84,Ye),r([o+.41*a,.33,h+.41],[o+.41*a,.33,c.machineZ],.84,Ye),e([o,.19,h],[o,-3.3,h],.23,ot)}s(l-a*.56,.78,h,.22,.93,.42,ot),s(l-a*.55,1.26,h,.39,.25,.56,te),s(l-a*.56,1.39,h,.32,.022,.42,Wt);for(let o of Tt){s(l-a*(.56+.093*o),1.407,h,.066,.019,.26,o===1?De:He);let d=u(o*.18,.117,o*.083),p=u(.076+o*.105,.491,o*.114);s(d[0]-.041*a,.412,d[2],.31,.15,.168,Wt),e(d,p,.105,fr),e(p,u(o*.067,.86,o*.102),.119,fr),e(ae(d,p,.49),ae(d,p,.65),.11,gn),i(p,.079,.18,ot,9);let m=u(.13,1.258,o*.206),g=u(.212,1.037,o*.292),x=u(.445,1.132,o*.134);e(m,g,.091,fr),e(g,x,.081,fr),e(ae(g,x,.59),ae(g,x,.8),.086,gn),e(ae(g,x,.83),x,.086,Wt),e(u(-.189,.866,.09*o),u(-.112,1.382,.09*o),.087,ot)}let f=o=>u(o*.132,.79+o*.591,0);n(f,o=>.147+.053*$t(Math.PI*o),fr,5,10,1.25),e(f(.19),f(.32),.218,ot),e(f(.94),f(1.1),.142,Wt),n(o=>u(.189,1.365+.375*o,0),o=>.046+.151*$t(Math.PI*o)**.66,gn,8,12),n(o=>u(.287,1.488+.156*o,0),o=>.091+.055*$t(Math.PI*o),ya,5,10),i(u(.141,1.557,0),.073,.419,ot,9),n(Ot(u(-.107,1.24,.13),u(-.224,1.28,.32),u(.117,1.01,.34),u(.195,1.53,.193)),.027,Wt,11,6),s(l+.63*a,.606,h,.46,.56,.74,ot),s(l+.63*a,.617,h+.38,.36,.32,.03,qe),s(l+.63*a,.93,h,.34,.091,.53,Pe),e(u(-.81,.64,-.18),u(-.81,1.42,-.18),.028,At,6),e(u(-.81,1.43,-.18),u(-.81,1.54,-.18),.045,De,7)}function nu(s,t,e=!1){if(!bc(s))return;let n=Yh(t,e);mg(n,s),s.machineRibs>=.5&&fg(n,s);for(let i=0;i<Math.round(s.machinePods);i++)dg(n,s,i);s.machineIris&&pg(n,s),s.machinePylons&&Jh(n,s),s.machineLab>=.5&&Kh(n,s),s.machineCables>=.5&&$h(n,s),s.machineBays>=.5&&xg(n,s);for(let i=0;i<Math.round(s.machineArms);i++)gg(n,s,i?1:-1);s.machineRobot&&Qh(n,s),s.machineWeld>=.5&&(ll(n,s,-1),s.machineArms>=1.5&&ll(n,s,1)),s.machineHoist&&bg(n,s),s.machineHull&&tu(n,s),s.machineCranes>=.5&&eu(n,s);for(let i=0;i<Math.round(s.machineCrew);i++)_g(n,s,i?1:-1)}var vg=2*Math.PI,ut=s=>Math.exp(-s*s),Ti=(s,t)=>Math.sign(s)*Math.abs(s)**t;function ee(s,t,e){let n=Math.min(1,Math.max(0,(e-s)/(t-s)));return n*n*(3-2*n)}var ws=220;function hl(s){let t=s.maskScale,e=t*s.maskWidth,n=t*(.74+.26*s.maskCrane);return(i,r,c,a=ws)=>({p:[s.maskX+e*i,s.maskY+n*r,s.maskZ+t*c],n:[0,0,0],finish:a})}function Ai(s,t,e,n,i="vertical"){let r=Array.from({length:t},(u,f)=>{let o=vg*f/t;return i==="face"?o-.62*Math.sin(o):o}),c=Array.from({length:e+1},(u,f)=>{let o=n(f/e);if(f>0&&f<e)return r.map(o);let d=o(0);return d.n[1]=f===0?-1:1,Array(t).fill(d)});function a(u,f){let o=c[u]?.[f];if(!o)throw new RangeError("Spillway vertex outside the sampled rings");return o}for(let u=1;u<e;u++)for(let f=0;f<t;f++){let o=a(u,f),d=a(u,(f+t-1)%t).p,p=a(u,(f+1)%t).p,m=a(u-1,f).p,g=a(u+1,f).p,x=p[0]-d[0],b=p[1]-d[1],_=p[2]-d[2],v=g[0]-m[0],y=g[1]-m[1],M=g[2]-m[2],T=b*M-_*y,S=_*v-x*M,w=x*y-b*v,E=Math.sqrt(T*T+S*S+w*w);o.n[0]=T/E,o.n[1]=S/E,o.n[2]=w/E}if(i==="shaft")for(let u of[0,e]){let f=a(u,0),o=u?e-1:1,d=[0,0,0];for(let p=0;p<t;p++){let{p:m}=a(o,p);d[0]+=f.p[0]-m[0],d[1]+=f.p[1]-m[1],d[2]+=f.p[2]-m[2]}f.n=Gn(d)}function l(u,f){return(u.p[0]-f.p[0])**2+(u.p[1]-f.p[1])**2+(u.p[2]-f.p[2])**2}function h(u,f,o){let d=u.finish===f.finish&&u.finish===o.finish?u.finish:[u.finish,f.finish,o.finish];s(u.p,f.p,o.p,5.125,d,u.n,f.n,o.n)}for(let u=0;u<e;u++)for(let f=0;f<t;f++){let o=(f+1)%t,d=a(u,f),p=a(u,o),m=a(u+1,o),g=a(u+1,f);u===0?h(p,m,g):u===e-1?h(d,p,g):l(d,m)<l(p,g)?(h(d,p,m),h(d,m,g)):(h(d,p,g),h(p,m,g))}}var Mg=225,ul=232,Sg=233,{sin:xn,cos:Rn,PI:Jr}=Math,wg=.442;function iu(s,t,e,n,i,r,c,a){Ai(s,a?10:18,a?14:28,l=>{let h=e(l),u=Gn(D(e(l+.002),e(l-.002),-1)),f=Gn(li(u,n)),o=li(f,u),d=i(l)*xn(Jr*l)**.24,p=c===ul?.743+.119*Rn(6.3*l):.21+.29*Rn(5*l),m=.73*p+.176*xn(11*l),g=c===ul?.62*ee(0,.24,l)*(1-ee(.57,.88,l)):0;return x=>{let b=Ti(xn(x),.79),_=Ti(Rn(x),.79),v=ut((_-p)/.193)*ut((l-.49)/.43)+g*ut((_+m)/.183),[y,M,T]=D(D(h,f,r*d*b*(1-.23*v)),o,d*_);return t(y,M,T,c+.36*v+.089*(1-ee(0,.21,l)))}},"shaft")}function su(s,t,e,n,i){let r=s.maskCheeks-.45,c=1.946+.16*r,a=Ot([n*1.16,1.19,.52],[n*(c+.32),1.44,.884],[n*(c+.29),1.049,-.91],[n*1.49,1.29,-1.82]);if(iu(t,e,a,Rt,u=>.147+.221*ut((u-.109)/.197)+.106*ut((u-.82)/.147)+.058*r,1.084,ws,i),!s.maskJaw)return;let l=s.maskJaw;if(Ai(t,i?20:40,i?18:34,u=>{let f=1.365*u-2.19*l*(1-u),o=ut((u-.19)/.215),d=1.731-.086*o+.213*ut((u-.61)/.341),p=xn(Jr*u)**.32,m=(.302+.193*o+.038*Rn(u*6)+.066*ut((u-.82)/.112)+.059*r)*p,g=p*(1.215+.946*o+.064*u);return x=>{let b=Ti(xn(x),.79),_=Ti(Rn(x),.69),v=ut((u-.61)/.24)*ut((_-.47*u+.17)/.46),y=ut((u-.244)/.132)*ut((_-.742)/.183),M=ut((_+.45-.461*u)/.139)*ut((u-.63)/.249),T=ut((u-.782-.073*_)/.044),S=ut((u-.227)/.041)*ut((_-.606)/.081)*ee(.21,.63,n*b),w=-.641+g*_+.191*o-.332*u;return e(n*(d-.363*o*_)+m*b*(1-.38*v-.227*y+.183*M-.114*T-.313*S),f+l*(.21*o*_+.111*o*n*b+.109*o*_*_),w,ws+.323*v+.26*y+.201*T+.311*S+.231*(1-ee(0,.21,u)))}}),!s.maskTusks)return;let h=Math.min(1,1.19*l)*s.maskTusks;for(let u=0;u<3;++u){let f=u===0,o=1.046-.346*u,d=1.367+u*.061,p=.264-l*(1.524-.036*u),m=.218+h*(f?1.096+.057*s.maskOdd*n:.813-.069*u);Ai(t,i?10:16,i?8:14,g=>{let x=xn(g*Jr)**(f?.503:.226),b=(f?.243*(1-.711*g):.132)*x,_=h*g*(f?.056+.342*g:.178),v=h*g*(1-.96*g)*(f?.52:.134);return y=>{let M=Ti(xn(y),.73),T=Ti(Rn(y),.764),S=ut((M+.083*T)/.26)*(f?.24:1);return e(n*(d-_)+b*M,p+m*g-.071*S*g*x,o+1.227*b*T*(1-.18*S)+v,Sg+Math.min(.477,.431*(1-ee(.136,.568,g))+.109*S))}})}}function ru(s,t,e,n,i){let r=Math.round(s.maskRibs);for(let c=0;c<r;++c){let a=.085*s.maskOdd*n*Rn(1.8*c),l=s.maskRibSpan*(1.91+1.01*c+a),h=Ot([n*1.47,.41-.279*c,-1.36],[n*(2.61+l),.221-.142*c,.36+.61*c],[n*(2.34+.63*l),-2.73-.79*c+a,2.738+.76*c],[n*(1.24+.53*c),-3.06-.91*c,.86+.21*c]);iu(t,e,h,[0,0,1],u=>(.172+.29*(1-u)**5+.085*ut((u-.23)/.116)+.059*ut((u-.391)/.058)-.032*ut((u-.46)/.053)-.081*u**4)/(1+.086*c),1.32,ul,i)}}function Tg(s,t,e,n){let i=(2*n+1)/e-1,r=Math.abs(i),c=s.maskOdd*xn(n*8.17+.52),a=s.maskOdd*Rn(n*3.713-.32),l=ut((r-wg)/.084),h=ut(r/.228),u=ee(.51,.76,r),f=ut((r-.62)/.114),o=i*1.172,d=.182+.019*r*r,p=(.114*c-.131*a)/(1+.52*s.maskOdd**2),m=s.maskBite*Math.max(.17,.517+.481*l+p+.169*h-.126*f-.082*u),g=Math.min(.32,(1.383+.142*h-.114*l)/e),x=1.402*xn(o),b=1.199-1.569*(1-Rn(o))-.466*r**6;return _=>{let v=xn(Jr*_)**(.211+.26*l+.056*u),y=ut((_-.63)/.156),M=g*v*(1.013+.113*y-(.616*l+.125*u)*(1-_)),T=(.181+.048*u-.076*h*(1-_)**2)*v,S=.5-.5*Rn(Jr*_),w=S+(_-S)*(.31+.69*l),E=d-m+(m+.332)*w,R=g*(1-_)*(.481*c+.191*i+(.31*c+.096*a)*_),A=o+(1-_)*.157*c,C=s.maskBite*(1-_)*(.132+.081*c+.025*a+.112*h+.404*l*(_-.223));return P=>{let I=Ti(xn(P),.685),L=Ti(Rn(P),.788),F=ut((I+.113*a)/.279)*u,N=ut((I+.618*a)/.296)*Math.max(0,c),k=ut((I-.279+.046*a)/.151)*(1-l),X=ut((I+.51*a+.122*xn(_*16))/.122)*ut((_-.123)/.22),O=R+M*I*(1+.074*a*I-.112*N*ut(_/.22)),j=T*L*(1-.113*k-.069*X)+C,$=.423*Math.abs(I)**6+.127*k*v+.39*X+.511*ee(.417,.811,_);return t(x+O*Rn(A)+j*xn(A),E+v*(.058*c*I+(.098*F+.115*N)*ut(_/.168)),b-O*xn(A)+j*Rn(A),Mg+Math.min(.477,$))}}}function ou(s,t,e,n){let i=Math.round(s.maskFangs);for(let r=0;r<i;r++)Ai(t,n?12:24,n?10:16,Tg(s,e,i,r))}var y5=new Array(16).fill(0);function au(s,t,e){let n=s.maskRegalia;if(!n)return;let i=s.maskScale,r=i*(.74+.26*s.maskCrane);function c(f,o,d){return[s.maskX+f*i*s.maskWidth,s.maskY+r*(o+Math.max(0,o-2.67)*(s.maskCrane-1)*.68),s.maskZ+d*i]}function a(f,o,d,p,m=.18,g=0){let x=0,b=0,_=0,v=f.at(-1);if(!v)return;for(let w of f)x+=w[0],b+=w[1],_+=v[0]*w[1]-v[1]*w[0],v=w;x/=f.length,b/=f.length,_<0&&f.reverse();let y=f.map(([w,E])=>{let R=o-g*(w-x);return{back:c(w,E,R-d),bevel:c(w,E,R-Math.min(.11,d*.56)),face:c(w+(x-w)*m,E+(b-E)*m,R+g*(w-x)*m)}});function M(w,E,R){let A=E[0]-w[0],C=E[1]-w[1],P=E[2]-w[2],I=R[0]-w[0],L=R[1]-w[1],F=R[2]-w[2],N=C*F-P*L,k=P*I-A*F,X=A*L-C*I,O=Math.hypot(N,k,X),j=[N/O,k/O,X/O];t(w,E,R,5.125,p,j,j,j)}let T=y[0],S=y.at(-1);if(!(!S||!T))for(let w of y)M(S.back,w.back,w.bevel),M(S.back,w.bevel,S.bevel),M(S.bevel,w.bevel,w.face),M(S.bevel,w.face,S.face),S!==T&&w!==T&&(M(T.face,S.face,w.face),M(T.back,w.back,S.back)),S=w}function l(f,o,d,p,m,g=e?10:18){let x=[];for(let b=0;b<g;++b){let _=b*2*Math.PI/g;x.push([f+Math.sin(_)*p,o+Math.cos(_)*p])}a(x,d,.22,m,.15)}for(let f=-5;f<=5;f++){let p=function(g,x){return[g*Math.sin(o+x),1.99+g*Math.cos(o+x)]};var h=p;let o=(.18+.051*n)*f,d=2.65+.76*n-.057*Math.abs(f)-.18*Math.abs(f%2),m=.084+.025*n;a([p(1.29,-m),p(d,-m),p(d,m),p(1.29,m)],.36,1.54,227,.15),a([p(1.97,-.058),p(d-.13,-.061),p(d-.13,.061),p(1.97,.058)],.48,.25,Math.abs(f)%2?228:229,.26)}for(let f of[-1,1]){let o=function(m,g,x,b,_=.24,v=.17){a(m.map(([y,M])=>[y*f,M]),g,x,b,v,_*f)};var u=o;let d=-.13-2.34*s.maskJaw;o([[1.64,d],[2.85,d+.35],[2.94,2.82],[1.77,3.11]],.63,2.68,228);for(let m=0;m<3;++m){let g=1.67+.4*m;o([[g,d],[g+.365,d],[g+.4,1.55],[g,1.51]],1.11-.13*m,1.08,227),o([[g+.116,d+.33],[g+.254,d+.33],[g+.266,1.47],[g+.114,1.47]],1.19-.13*m,.24,m===1?230:229)}o([[1.49,d-.41],[3.24,d-.41],[2.88,d+.22],[1.59,d+.22]],1.14,3.1,227),o([[1.43,d-.98],[3.53,d-.98],[3.13,d-.24],[1.48,d-.24]],1.23,3.2,228),o([[1.49,d-.39],[3.27,d-.39],[3.21,d-.2],[1.52,d-.2]],1.31,.27,229);let p=.178*f*s.maskOdd;o([[.18,2.04+p],[.6,2.96],[2.52,3.39],[2.08,2.48+p],[.59,1.96+p]],1.43,.92,228,.32),o([[.1,2.28+p],[.31,2.92],[2.61,3.54],[2.08,2.68+p]],1.59,1.14,227,.32,.21),o([[.44,2.57+p],[.55,2.71],[2.26,3.27],[2.09,3.07+p]],1.68,.27,229,.32),o([[.53,1.41+p],[2.12,1.92+p],[2.25,1.09],[1.56,.18],[.56,.65]],1.31,1.14,227,.36),o([[.59,1.38+p],[1.93,1.78+p],[1.58,1.46],[.74,1.2+p]],1.49,.35,230,.36),o([[1.89,1.13],[2.45,.52],[3.19,1.48],[2.56,3.03],[1.86,2.45]],1.16,1.36,228),l(f*2.53,1.87,1.33,.72,227),l(f*2.53,1.87,1.47,.53,228),l(f*2.53,1.87,1.58,.4,229,8),l(f*2.53,1.87,1.7,.26,230,4),o([[0,.14],[1.53,.14],[1.67,.51],[.27,.69],[0,.59]],1.45,.84,228,.21),o([[.17,.25],[1.58,.25],[1.49,.48],[.17,.53]],1.57,.4,227,.21)}a([[-.23,.78],[.23,.78],[.19,.2],[-.19,.2]],1.76,.41,229,.19),a([[-.32,2.83],[.32,2.83],[.51,.94],[0,.61],[-.51,.94]],1.85,1.54,227,.31),a([[-.095,2.72],[.095,2.72],[.16,1.16],[0,.93],[-.16,1.16]],1.99,.24,229,.42),l(0,3.19,1.68,.75,228),l(0,3.19,1.81,.61,229),l(0,3.19,1.92,.47,230,8),l(0,3.19,2.04,.29,231,4)}var Ag=222,Eg=226,Ts=[[.18,0,-.42,-.42],[.18,1.14,1.05,-1.03],[.25,1.31,1.34,-1.26],[.43,1.35,1.36,-1.52],[.68,1.33,1.25,-1.91],[.96,1.53,1.09,-2.33],[1.21,1.86,1.02,-2.71],[1.47,1.93,1.03,-2.96],[1.81,1.83,1.08,-3.12],[2.16,1.93,1.12,-3.25],[2.51,2.05,1.21,-3.29],[2.86,2.12,1.24,-3.22],[3.15,2.2,1.18,-3.12],[3.48,2.23,1.11,-2.99],[3.95,2.06,.85,-2.67],[4.31,1.69,.44,-2.29],[4.59,1.16,-.05,-1.81],[4.735,.53,-.53,-1.28],[4.77,0,-.88,-.88]];function Pg(s){let t=s*(Ts.length-1),e=Math.min(Math.floor(t),Ts.length-2),n=t-e,i=Ts[Math.max(0,e-1)],r=Ts[e],c=Ts[e+1],a=Ts[Math.min(e+2,Ts.length-1)];if(!i||!r||!c||!a)throw new RangeError("Height outside the skull profile");let l=h=>{let u=c[h]-r[h],f=(c[h]-i[h])*.5,o=(a[h]-r[h])*.5;return r[h]+n*(f+n*(3*u-2*f-o+n*(f+o-2*u)))};return[l(0),l(1),l(2),l(3)]}function cu(s,t,e=!1){if(!s.maskScale)return;let n=s.maskOdd,i=s.maskCheeks-.45,r=s.maskRegalia>0?1:0,c=Math.round(s.maskFangs),a=hl(s);function l(f){let o=y0(s,f);return{x:.996+.05*n*f,y:2.04+.178*n*f,rx:.743*o,ry:.668*o}}let h=l(-1),u=l(1);Ai(t,e?94:176,e?54:99,f=>{let[o,d,p,m]=Pg(f),g=.5*(p+m),x=d+.24*i*ut((o-1.24)/.42)*ee(0,.9,o),b=n*.056*ee(2.67,3.88,o),_=o+Math.max(0,o-2.67)*(s.maskCrane-1)*.68,v=ee(0,.126,f)*(1-ee(.814,1,f));return y=>{let M=Math.cos(y),T=Math.sin(y)*x,S=Math.abs(T),w=_+T*b,E=g+(p-g)*M;if(!f||f===1)return a(T,w,E);let R=T,A=0;if(S>1.09&&E<.08&&o<3.72){let q=ee(1.09,1.62,S)*(1-ee(-.49,.08,E)),Q=Math.hypot((E+.919+.219*(o-2.22))/1.118,(o-2.087+.106*E)/.89),tt=1-ee(.436,1.136,Q),at=ut((Q-1.136)/.174)*ee(1.49,2.07,o),bt=Math.hypot((E+2.093+.27*(o-1.45))/.167,(o-1.45)/.205),et=1-ee(.237,1.148,bt),gt=ut((bt-1.189)/.416),K=ut((o-1.057)/.288)*ut((E+2.242)/.267);R+=Math.sign(T)*q*(.103*at-.36*tt+.086*gt-.196*et+.189*K),w-=q*.165*K,A=q*Math.max(.23*tt,.509*et)}if(M<=0)return a(R,w,E,ws+A);let C=T<0?h:u,P=(S-C.x)/C.rx,I=(o-C.y-.096*(S-C.x))/C.ry,L=P-.094*I+.106*I*I,F=(Math.abs(L)**2.42+Math.abs(I+.092*P*P)**2.5)**.406,N=(1-ee(.58,1.01,F))*(1+.22*ut(F/.56)),k=ut((F-1.098)/.171),X=ut((S-1.766)/.261)*ut((o-1.902)/.733),O=ut((o-C.y-C.ry-.21*(S-C.x))/.216)*ut((S-.86)/.77),j=ut((S-.62)/.089)*ut((o-C.y-C.ry+.06)/.21),$=(o-1.14)/.55,it=S/Math.max(.15,.331-.157*$),st=.545*ut(S/.082)*(1-ee(-.69,-.21,$)),pt=(it**2.45+Math.abs($-st)**2.71)**.395,Nt=1-ee(.59,1.015,pt),Xt=ut(S/.305)*ut((o-1.57)/.604),pe=ut(S/.183)*ut((o-1.7)/.226),ce=ut((o-1.22-.21*(S-1.35))/.295)*ut((S-1.57)/.57),ni=ut((S-.878)/.088)*ut((o-C.y+C.ry+.267)/.091),ji=ut((S-1.057+.23*(o-.93))/.3)*ut((o-.82)/.33),ii=ut((S-.68-.09*Math.sin(5.1*o))/.19)*ut((o-.65)/.406),$e=ut((S-.475)/.46)*ut((o-3.49)/.641),Ln=ut((S-.184-.32*(o-2.62))/.105)*ut((o-2.84)/.453),Dn=ut((S-1.84+.416*(o-2.77))/.206)*ut((o-3.14)/.74),Qe=ut((o-.27)/.329)*(1-ee(1.14,1.36,S)),yn=.138*Ln+.192*Dn+.164*j+.214*ji+.221*ni,bn=ee(.095,.63,M)*v,Yn=Math.min(.56,.224*S*S)*(1-ee(2.52,3.58,o)),hi=c?Math.cos(Math.PI*(c%2+c*.853*Math.asin(Math.min(1,S/1.402)))):0,tn=ut(S/.064)*ut((o-1.065)/.246),ui=Math.max(N,Nt-.612*tn),bl=.864*X+.171*k+.276*O-1.286*N,H=.386*Xt+.205*pe+.414*tn+.113*ut((pt-1.07)/.164)-1.116*Nt,V=(.423+.25*i)*ce+.135*ii-.044*Qe*hi,U=E+bn*(Yn+bl+.12*$e+H+V-yn);w+=bn*Qe*.028*hi,r&&(U=Math.min(U,1.34-.19*S));let W=.344*Math.sign(T)*bn*N*ee(.719,1.674,S),G=bn*Math.min(1,Math.max(ui,1.42*yn,.276*Qe*hi));return a(R-W,w,U,ws+Math.max(A,G))}},"face");for(let f of[-1,1]){if(su(s,t,a,f,e),ru(s,t,a,f,e),s.maskPop<=.015)continue;let o=f<0?h:u,d=.93*o.rx*Math.min(1,s.maskPop*1.68),p=(.968-.52*r)*d,m=(.9-.24*r)*d,g=o.x*f,x=.44+.568*s.maskPop,b=f*s.maskLook*.364,_=-.18-.059*n*f,v=f*r*.2*d;Ai(t,e?24:40,e?14:28,S=>{let w=Math.PI*(S-.5),E=Math.sin(w),R=Math.cos(w);return A=>{let C=Math.sin(A)*R,P=Math.cos(A)*R,I=Math.hypot(C-b,E-_),L=(P>0?2*(1-ee(.094,.587,I)):0)-.38*(1-ee(0,.42,P)),F=P<0?Math.max(m,x+.48):m;return a(g+d*C,o.y+p*E+v*C,x+F*P,Ag+L)}},"face");let y=b-.105,M=_+.138,T=x+m*Math.sqrt(1-y*y-M*M);Ai(t,e?8:12,e?5:8,S=>w=>a(g+d*(y+.073*Math.sin(S*Math.PI)*Math.sin(w)),o.y+p*(M-.08*Math.cos(S*Math.PI))+v*y,T+m*.037*Math.sin(S*Math.PI)*Math.cos(w),Eg))}au(s,t,e),ou(s,t,a,e)}var va=Z/4,Yt=28,pr=24,fl=[-1,1];function lu(s,t){let e=t?pr:3*pr;Mt(s,[0,0,0],[[-.46,1.331,Yt],[-.46,1.387,Yt],[.46,1.387,Yt],[.46,1.331,Yt],[-.46,1.331,Yt]],e,va),Mt(s,[0,0,0],[[-1.04,0,mt],[-1.04,.15,Yt],[-.57,.15,mt],[-.57,.391,Yt],[-.53,.425,Yt],[-.314,.425,mt],[-.27,.22,Yt],[.27,.22,mt],[.314,.425,Yt],[.53,.425,Yt],[.57,.391,mt],[.57,.15,Yt],[1.05,.15,Yt],[1.05,0,Yt]],t?16:32,va);for(let n of fl){let i=n*.439;Mt(s,[0,0,i],[[-.052,1.306,mt],[-.052,1.64,Yt],[-.026,1.665,Yt],[.037,1.665,mt],[.069,1.637,Yt],[.069,1.585,mt],[.046,1.569,Yt],[.046,1.388,mt],[.077,1.371,Yt],[.077,1.313,mt],[.045,1.286,Yt],[-.052,1.306,Yt]],e,n*va),Mt(s,[0,0,i],[[-.052,.646,Yt],[-.052,.711,mt],[.058,.711,Yt],[.077,.689,mt],[.077,.646,Yt],[-.052,.646,Yt]],e,n*va);for(let r=0;r<pr;r++){let c=r*Z/pr;if(z(s,ue(c,1.483,n*.493),.105,.071,.013,Yt,c),z(s,ue(c,1.483,n*.517),.046,.046,.013,mt,c+Z/8),!(r%2)){z(s,ue(c,.858,i),.061,.489,.053,Yt,c),z(s,ue(c,.837,i+.056*n),.019,.461,.009,mt,c);for(let a of fl){let l=ue(c+a*.181,1.323,i),h=ue(c+a*.061,.865,i);St(s,h,l,.038,Yt,5),z(s,h,.043,.043,.049,Yt,c)}if(z(s,ue(c,.39,i),.083,.088,.093,Yt,c),z(s,ue(c,.383,n*.556),.037,.037,.02,dt,c+Z/8),!t)for(let a of[.678,1.34])z(s,ue(c,a,n*.517),.028,.028,.016,dt,c+Z/8)}}}for(let n=0;n<pr;n++){let i=n*Z/pr,r=(c,a,l)=>ue(i+a,c,.401*l);ve(s,r(1.346,-.08,1),r(1.62,-.042,1),r(1.62,-.042,-1),r(1.346,-.08,-1),Yt),ve(s,r(1.62,-.042,1),r(1.773,.034,1),r(1.773,.034,-1),r(1.62,-.042,-1),Yt);for(let c of fl)z(s,r(1.66,-.019,c),.041,.132,.018,Yt,i+.71);z(s,ue(i+.034,1.754,0),.043,.015,.414,mt,i+.54)}}var hu=26,Ma=27,As=28,dl=29,uu=30,Sa=24,mr=Z/4;function Cg(s,t,e,n){let i=(r,c,a)=>[r*Math.sin(t)+c*Math.cos(t),r*Math.cos(t)-c*Math.sin(t),e+a];for(let r of[-1,1]){let c=.059*r;ve(s,i(.3,-.078*r,c),i(.3,.078*r,c),i(1.419,.05*r,c),i(1.419,-.05*r,c),Ma),ve(s,i(.3,.078*r,c),i(.3,.078*r,-c),i(1.419,.05*r,-c),i(1.419,.05*r,c),Ma)}z(s,i(.398,0,0),.087,.073,.072,mt,t),z(s,i(.86,0,0),.078,.066,.063,As,t),z(s,i(.86,0,n*.064),.034,.034,.011,dt,t+Z/8),z(s,i(1.331,0,0),.068,.056,.065,mt,t),St(s,i(.866,.054,0),ue(t+Z/12,1.39,e),.017,dt,5)}function Rg(s,t,e){let n=t*.43,i=e?24:72;Mt(s,[0,0,n],[[-.052,1.35,dt],[-.08,1.375,Ma],[-.08,1.523,dt],[-.065,1.55,As],[.065,1.55,dt],[.08,1.523,Ma],[.08,1.375,dt],[.052,1.35,qt],[-.052,1.35,qt]],i,mr),Mt(s,[0,0,n],[[-.035,.823,dt],[-.035,.897,mt],[.035,.897,dt],[.035,.823,mt],[-.035,.823,mt]],i,mr);for(let r=0;r<Sa;r++){let c=Z*r/Sa;r%2===0&&Cg(s,c,n,t),z(s,ue(c,1.45,t*.517),.036,.091,.013,mt,c),e||Mt(s,ue(c,1.45,t*.529),[[0,.041,nn],[.018,.041,dt],[.026,.033,dt],[.026,0,dt]],6,t*mr)}}function Ig(s){for(let t=0;t<Sa;t++){let e=Z*t/Sa;z(s,ue(e,1.52,0),.04,.136,.402,hu,e),z(s,ue(e+.018,1.702,0),.036,.082,.395,hu,e+.44),z(s,ue(e+.034,1.753,0),.044,.021,.408,mt,e+.44);for(let n of[-1,1])z(s,ue(e+.013,1.649,n*.387),.054,.112,.018,As,e+.31)}}function Lg(s,t,e,n){let i=.81*t;for(let r of[-1,1]){let c=r*.73;Mt(s,[c,0,i],[[e,.274,zn],[-1.225,.247,zn],[-1.225,0,zn]],8),Mt(s,[c,0,i],[[n-.09,.277,Me],[n+.055,.268,mt],[n+.079,.272,Me],[-1.236,.253,Me],[-1.124,.256,mt],[-1.115,.285,Me],[-1.041,.283,Me],[-1.013,.25,Me],[-1.013,0,Me]],8);let a=-.602*r;z(s,[c/2,-.52,i],.109,.678,.109,qt,a),z(s,[c*.914,-.95,i],.127,.066,.124,As,a),z(s,[c*.39,-.405,i],.115,.055,.116,mt,a),z(s,[c*.71,-.742,i],.106,.089,.131,mt);for(let[l,h]of[[.4,-.405],[.71,-.742],[.914,-.95]])Mt(s,[c*l,h,i+t*.111],[[0,.047,nn],[.037,.047,dt],[.037,0,dt]],6,t*mr)}z(s,[0,-.742,i],.69,.078,.118,qt),z(s,[0,-.81,i],.698,.013,.125,As),z(s,[0,-.205,i],.36,.064,.161,As),Mt(s,[0,0,i],[[-.14,0,nn],[-.14,.283,mt],[.14,.283,dt],[.14,.218,an],[.14,0,nn]],16,mr)}function Dg(s){Mt(s,Qs,[[-1.08,0,dt],[-1.08,.165,nn],[-.59,.165,dt],[-.57,.36,mt],[-.38,.36,qt],[-.31,.22,qt],[.31,.22,qt],[.38,.36,mt],[.57,.36,dt],[.59,.165,nn],[1.01,.165,mt],[1.019,.35,dt],[1.079,.36,dt],[1.09,.326,As],[1.09,.178,dt],[1.146,.143,dl],[1.182,.09,dl],[1.194,0,dl]],32,mr);for(let t=0;t<16;t++){let e=Z*t/16;z(s,ue(e,.38,1.052),.037,.051,.033,mt,e);let n=t%4===0?.322:.266,i=ue(e,.17,1.128),r=ue(e,n,1.097);s(ue(e-.154,.174,1.089),i,r,dt),s(i,ue(e+.154,.174,1.089),r,mt)}}function Fg(s,t,e){let n=Math.ceil(t*(e?.8:2.4));for(let i=0;i<n;i++){let r=.011+.016*(i*.618%1),c=[i,r*1.6,0],a=[i,-r*1.6,0],l=[i+r,0,0],h=[[i,0,-r],[i-r,0,0],[i,0,r],l],u=l;for(let f of h)s(u,f,c,uu),s(f,u,a,uu),u=f}}function fu(s,t,e){let n=t.tideWheel,i=Nr(t),r=us(s,i,Fr(t),n),c=$n(s,5.25);if(t.oreForge)lu(c,e);else{let a=(-t.depth-.28-i[1])/n;for(let l of[-1,1])Rg(c,l,e),Lg(r,l,a,-i[1]/n);Ig(c),Dg(c)}t.tideSpray>0&&Fg($n(s,5.265625),t.tideSpray,e)}function Ng(s,t,e){let n=e?24:48;Mt(s,Qs,[[t,2.06,zn],[1.43,1.87,zn],[1.43,0,zn]],16),Mt(s,Qs,[[-.15,2.06,Me],[.45,2.02,Me],[.5,2.08,Me],[.63,2.08,mt],[.68,1.98,Me],[1.36,1.88,Me],[2.48,1.74,Me],[2.6,1.51,mt],[2.75,1.5,dt],[2.78,1.43,Me],[5.56,1.24,Me],[5.74,1.73,mt],[5.96,1.74,dt],[6.02,1.74,Me],[6.07,1.09,Me],[9.66,.96,mt],[9.94,1.44,an],[10.06,1.93,mt],[10.23,1.94,dt],[10.28,1.94,Me],[10.31,1.28,an],[10.68,1.26,dt],[10.74,1.26,mt],[10.81,1.15,hs],[12.47,1.15,mt],[12.51,1.34,an],[12.64,1.37,dt],[12.7,1.72,mt],[12.78,1.73,mt],[12.88,1.43,mt],[13.29,1.23,mt],[13.74,.9,mt],[14.12,.42,dt],[14.19,.51,dt],[14.27,.51,an],[14.31,.3,hs],[14.8,.3,dt],[14.91,.44,mt],[15.16,.14,dt],[16.27,0,dt]],n),z(s,[0,1.709,1.88],.51,.73,.12,an);for(let i of[-1,1])z(s,[.218*i,1.72,2.006],.21,.643,.029,qt),z(s,[.45*i,1.72,2.013],.018,.67,.021,dt),z(s,[.23*i,1.822,2.041],.19,.026,.009,mt),St(s,[i*.608,.48,1.86],[i*.608,.986,2.506],.061,mt);Mt(s,[0,2.094,2.034],[[0,.218,dt],[.039,.216,dt],[.047,.163,hs],[.053,0,hs]],16,Z/4),z(s,[0,1.013,2.219],.723,.055,.418,qt),z(s,[0,1.01,2.642],.73,.058,.027,mt);for(let i=0;i<12;i++){let r=Z*i/12,c=Z*(i+1)/12;z(s,Ht(r,1.16,11.62),.062,.88,.073,an,0,r),St(s,Ht(r,1.225,10.79),Ht(r,1.225,12.5),.032,dt);for(let a of[10.82,11.65])St(s,Ht(r,1.21,a),Ht(c,1.21,a+.82),.016,nn,4),St(s,Ht(c,1.21,a),Ht(r,1.21,a+.82),.016,nn,4);St(s,Ht(r,1.47,12.85),Ht(r,1.25,13.31),.035,dt),St(s,Ht(r,1.25,13.31),Ht(r,.92,13.76),.033,dt),St(s,Ht(r,.92,13.76),Ht(r,.42,14.16),.03,dt),St(s,Ht(r,.96,8.96),Ht(r,1.77,10.05),.069,mt),St(s,Ht(r,1.84,10.29),Ht(r,1.84,10.97),.037,nn);for(let a of[10.6,10.95,11.66])St(s,Ht(r,a>11?1.21:1.84,a),Ht(c,a>11?1.21:1.84,a),.027,dt);if(i%2===0)for(let[a,l]of[[1.4,3.99],[1.07,7.97]])z(s,Ht(r,a,l),.197,.51,.081,an,0,r),z(s,Ht(r,a+.081,l),.134,.43,.008,hs,0,r),z(s,Ht(r,a+.1,l),.143,.023,.017,dt,0,r),z(s,Ht(r,a+.053,l-.5),.237,.05,.11,mt,0,r),z(s,Ht(r,a+.045,l+.501),.219,.04,.095,Me,0,r)}for(let i=0;i<22;i++){let r=1.99+i*Z/24;if(St(s,Ht(r,1.683,6),Ht(r,1.683,6.73),.022,nn,4),i<21)for(let c of[6.41,6.725])St(s,Ht(r,1.683,c),Ht(r+Z/24,1.683,c),.023,dt,4)}for(let i=0;i<28;i++){let r=1.9-.153*i,c=6.05+.153*i;z(s,Ht(r,1.37,c),.154,.081,.424,qt,0,r),z(s,Ht(r,1.792,c),.144,.054,.018,mt,0,r),St(s,Ht(r,1.73,c),Ht(r,1.73,c+.76),.022,nn),St(s,Ht(r,1.73,c+.76),Ht(r-.153,1.73,c+.913),.037,dt)}Hr(s,[0,15.37,0],.15,dt)}function du(s,t,e,n){Mt(s,[t,e,n],[[0,.092,an],[.05,.144,mt],[.091,.11,hs],[.33,.137,dt],[.35,.174,mt],[.376,.171,mt],[.471,.038,dt],[.53,0,dt]],8);for(let i=0;i<4;i++){let r=Z*i/4;St(s,[t+.113*Math.cos(r),e+.08,n+.113*Math.sin(r)],[t+.141*Math.cos(r),e+.35,n+.141*Math.sin(r)],.013,an,4)}}function kg(s,t,e,n){let i=Math.max(1,Math.round(e/.23)),r=e/i;for(let l=0;l<i;l++){let h=r*(l+.5),u=.027*Math.sin(l*3.735);if(z(s,[u,.368+.006*Math.sin(1.33*l),h],.931,.047,r*.473,qt),!n&&r>.12)for(let f of[-.64,.64])z(s,[f,.42,h],.021,.009,.021,nn)}let c=Math.max(1,Math.round(e/2.15)),a=e/c;for(let l of[-1,1]){let h=l*.79;z(s,[.64*l,.243,e*.5],.077,.09,.5*e,qt);for(let u=0;u<=c;u++){let f=u*a;if(Mt(s,[h,0,f],[[t,.104,zn],[.32,.104,zn],[.32,0,zn]],8),Mt(s,[h,0,f],[[-.14,.114,qt],[.075,.114,nn],[.118,.114,qt],[.31,.113,mt],[.49,.113,qt],[1.01,.098,sa],[1.139,.105,qt],[1.23,.098,mt],[1.245,.124,dt],[1.29,.124,dt],[1.31,0,dt]],10),u%2===0&&du(s,h,1.29,f),u===c)break;let o=p=>[h,1.071-.414*a*p*(1-p),f+p*a],d=n?6:12;for(let p=0;p<d;p++)St(s,o(p/d),o((p+1)/d),.026,sa)}}}function Ug(s,t,e){let n=$n(s,5.9375),i=t?10:18,r=[[-.31,0,qt],[-.274,.28,qt],[-.126,.7,nh],[.106,.887,zc],[.159,.921,an],[.304,.97,dt],[.335,.976,an],[.386,1,qt],[.4,1.038,qt],[.452,1.04,dt],[.455,.921,qt],[.317,.87,qt],[.109,.739,qt],[.109,0,qt]];function c(l,h,[u,f]){let o=.033+.609*Math.sin(Math.PI*l)**.71+.31*l**4,d=.23*(1-l)**4+.088*l**4;return[h*f*o,u+d,3.52*l-1.84]}for(let l of[-1,1]){for(let[u,f]of r.entries()){let o=r[u+1];if(!o)break;for(let b=0;b<i;b++){let _=b/i,v=(b+1)/i,y=l>0?_:v,M=l>0?v:_;ve(n,c(y,l,f),c(y,l,o),c(M,l,o),c(M,l,f),f[2])}if(u>=9)continue;let d=l>0?1:0,p=c(d,-1,f),m=c(d,1,f),g=c(d,-1,o),x=c(d,1,o);f[1]&&n(p,d?m:x,d?x:m,f[2]),o[1]&&n(p,d?x:g,d?g:x,f[2])}for(let u=2;u<i;u+=2){let f=u/i;St(n,c(f,l,[.101,.72,qt]),c(f,l,[.421,.9,qt]),.029,mt)}let h=.201*l;St(n,[h,.378,-1.19],[h,.378,.8],.028,qt),St(n,[h,.378,-.21],[h,.378,-.043],.034,dt),z(n,[h,.378,1.051],.087,.023,.28,qt),z(n,[h,.378,1.261],.088,.024,.036,zc),Mt(n,[l*.65,.438,-.07],[[0,.035,dt],[.093,.035,dt],[.123,.058,dt],[.134,0,dt]],8)}for(let[l,h]of[[-.95,.462],[-.06,.61],[.91,.552]]){z(n,[0,.312,l],h,.037,.153,qt);for(let u of[-1,1])z(n,[u*h*.82,.35,l],.023,.006,.023,dt)}let a=(l,h)=>{let[u,,f]=c(l,h,[0,.935,qt]);return[u,.518,f]};for(let l=0;l<6;l++){let h=.032*l,u=h+.032;ve(n,a(h,-1),a(u,-1),a(u,1),a(h,1),qt)}z(n,[0,.49,-1.166],.406,.029,.023,mt);for(let l of[-.28,.28])z(n,[l,.548,-1.34],.025,.031,.035,mt),z(n,[l,.586,-1.34],.023,.014,.085,dt);if(e>0){let l=([u,f,o])=>[u*e,.518+f*e,o*e-1.34],h=(u,f,o,d)=>n(l(u),l(f),l(o),d);Mt(h,Qs,[[0,.16,mt],[.038,.16,dt],[.045,0,dt]],12),du(h,0,.037,0)}}function pu(s,t,e=!1){let n=-s.depth-.28;if(s.signalTower>0&&Ng(us(t,[s.towerX,0,s.towerZ],0,s.signalTower),n/s.signalTower,e),s.tideWheel>0&&fu(t,s,e),s.skiff>0&&Ug(t,e,s.skiffLamp),s.jetty>0){let i=us(t,[s.jettyX,0,s.jettyZ],s.jettyYaw*Z/360,1);if(kg(i,n,s.jetty,e),s.skiff>0){let[r,c]=b0(s),a=$n(t,5.28125),l=h=>[(1-h)*(.79-r)/s.skiff-.28*h,(1-h)*1.07/s.skiff+.555*h-.69*h*(1-h),(h-1)*c/s.skiff-1.34*h];for(let h=0;h<8;h++)St(a,l(h/8),l((h+1)/8),.021/s.skiff,sa)}}}var Yi=240,Ei=241,rn=242,mu=243,pl=244,ml=245,wa=246,{sin:qn,cos:ei,PI:Kr}=Math,gr=Kr*2;function gu(s,t,e){let n=s.palaceHeight;if(!n)return;let{block:i,face:r}=un(t),c=s.palaceBulb,a=-.72,l=-3.84,h=s.palaceSpan/2,u=Math.round(s.palaceBays);function f(M,T,S,w){let E=gr/S,R=(C,P)=>Array.from({length:S},(I,L)=>[M+P*qn((L-.5)*E),C,T+P*ei((L-.5)*E)]),A=[];for(let[C,P,I]of w){let L=R(C,P);if(I!==void 0)for(let F=0;F<S;F++){let N=(F+1)%S,k=A[F],X=A[N],O=L[N],j=L[F];if(!k||!X||!O||!j)throw new Error("A palace finish needs two complete rings");P===0?t(k,X,j,5.125,I):r(k,X,O,j,I)}A=L}}function o(M,T,S,w,E,R){let A=(P,I,L)=>[M+E*P*ei(w)+L*qn(w),T+R*I,S-E*P*qn(w)+L*ei(w)];function C(P,I,L,F){let N=A(-P,.71,L),k=A(P,.71,L);r(A(-P,I,L),A(P,I,L),k,N,F),t(N,k,A(0,.71+P*.56,L),5.125,F)}C(.5,0,.008,ml),C(.39,.07,.015,rn),C(.314,.11,.021,pl),e||(r(A(-.04,.1,.025),A(.04,.1,.025),A(.04,.9,.025),A(-.04,.9,.025),ml),r(A(-.315,.59,.025),A(.315,.59,.025),A(.315,.63,.025),A(-.315,.63,.025),ml))}function d(M,T,S,w,E,R){for(let A=0;A<S;A++){let C=A*gr/S,P=w*ei(Kr/S);o(M+qn(C)*P,E,T+ei(C)*P,C,1.36*w*qn(Kr/S),R)}}function p(M,T,S,w,E,R){let A=[[S-.18*w,.91*w],[S-.045*w,1.02*w,Ei],[S,1.025*w,rn],[S+.05*w,.9*w,mu]],C=e?7:14;for(let I=1;I<=C;I++){let L=I/C,F=.87*(1-L)**1.5+.039+c*.41*qn(Kr*L**.82)**2;A.push([S+.05*w+L*E,F*w,mu])}let P=S+.05*w+E;A.push([P+w*.045,w*.081,rn],[P+w*.13,w*.085,wa],[P+w*.19,w*.032,rn],[P+w*.58,0,rn]),f(M,T,R,A)}function m(M,T,S,w,E,R,A,C=-3.5){let P=w-1.64*S,I=[[C,S],[P-.37*S,S,Yi],[P-.19*S,1.14*S,Ei],[P-.12*S,1.14*S,rn],[P,1.08*S,Yi],[P+.08*S,.91*S,Ei],[w-.34*S,.91*S,Yi],[w-.29*S,S,rn],[w-.15*S,1.08*S,Yi]];if(f(M,T,R,I),d(M,T,R,.91*S,P+.134*S,1.09*S),A){for(let L=0;L<R;L++){let F=N=>[M+1.07*S*qn(N),.316,T+1.07*S*ei(N)];t([M,.316,T],F((L-.5)*gr/R),F((L+.5)*gr/R),4,.74)}f(M,T,R,[[-.24,1.08*S],[.33,1.08*S,Ei],[.43,S,rn]]),P>2.4&&(d(M,T,R,S,.96,Math.min(P-1.72,2.26)),f(M,T,R,[[.51,S*1.008],[.655,S*1.022,Yi],[.71,S*1.022,rn],[.813,S,Ei]]))}p(M,T,w,1.22*S,E,R)}function g(M,T,S,w,E,R,A){let C=e?12:24,P=(N,k,X)=>S?[M-S*X,k,T+S*N]:[M+N,k,T+X],I=E+R+.39,L=(N,k,X)=>{let O=Kr*N/C,j=qn(O);return P(-ei(O)*(w*.5+k),E+(R+k)*j*(.72+.28*j**7),X)};for(let N=0;N<C;N++){r(L(N,0,-A),L(N+1,0,-A),L(N+1,0,A),L(N,0,A),Ei);for(let k of[-A,A]){let X=k>0?N:N+1,O=k>0?N+1:N,j=L(X,0,k),$=L(O,0,k),it=pt=>[pt[0],I,pt[2]];r(j,$,it($),it(j),Yi);let st=k*1.034;r(L(X,-.013,st),L(O,-.013,st),L(O,.175,st),L(X,.175,st),N%3===1?rn:Ei),r(L(X,.174,st),L(O,.174,st),L(O,.224,st),L(X,.224,st),rn)}}let F=(N,k,X,O)=>i(M,N,T,S?X:w+.08,k,S?w+.08:X,O);F(I+.045,.1,2.22*A,rn),F(I+.184,.18,2.16*A,Ei)}let x=7.1+2.6*n,b=Math.min(.79,.287*(x-6.52)),_=x-b*1.29,v=l+.19;function y(M,T,S,w){let E=(A,C)=>{let P=ei(A)*(S+C*w),I=qn(A)*(S+C*w),L=P*ei(M);return[a+L*ei(T)+I*qn(T),_+I*ei(T)-L*qn(T),v+P*qn(M)]},R=e?18:40;for(let A=0;A<R;A++){let C=gr*A/R,P=gr*(A+1)/R;r(E(C,-1),E(C,1),E(P,1),E(P,-1),wa)}}i(a,x-.1*b,v,.084,.52*b,.081,rn),y(0,0,b,.055),y(1.12,.54,b*.82,.043),y(-1.15,-.54,b*.66,.032),f(a,v,10,[[_-b,.025],[_-b*.24,.029,rn],[_-b*.19,b*.176,wa],[_,b*.257,pl],[_+b*.19,b*.176,pl],[_+b*.24,.029,wa],[_+b,.025,rn]]),g(a,l-1.08,0,h*2+.44,6.58,x-6.58,1.64);for(let M of[-1,1]){let T=a+M*(h+.86);m(T,l,1.18,x+1.46,3.4*n,12,!0);let S=a+M*(h+4.04);m(S,l-2.4,1.44,7.42+1.48*n,2.67*n,12,!1),i((T+S)/2,5.82,l-1.67,3.6,4.56,2.5,Yi),p((T+S)/2,l-1.42,8.12,.86,1.51*n,10);for(let w=0;w<u;w++){let E=l+3*w,R=E+3,A=4.2+.6*n;if(w+1===u)m(T,R,.79,A+.56,1.83*n,10,!0);else{i(T,(A-3.5)/2,R,.67,A+3.5,.66,Yi,!0);for(let C of[.28,2.59,A-.11])i(T,C,R,.86,.18,.85,Ei);p(T,R,A,.56,1.33*n,8)}g(T,E+1.5,M,3,2.56,A-3.21,.32)}}m(a,l-1.08,1.55,x+3.48,3.89*n,16,!1,x+.25);for(let M of[-1,1])m(a+M*1.78,l-2.03,.47,x+2.08,1.9*n,8,!1,x+.28)}var to=(s,t,e,n,i,r,c=!1)=>({group:s,glass:t,chrome:e,paper:n,bar:i,ink:r,stripes:c}),$r=to.bind(null,"Early desktops"),we=to.bind(null,"Windows"),Zi=to.bind(null,"Macintosh"),xr=(s,t,e,n,i)=>to("Workstations",s,t,e,n,i),In="#000",ne="#fff",Ta="#000080",Qr=192/255*100,yr=[220,240,0,0,100,100,0,0],xu=[210,215,0,0,100,100,0,0],yu="linear-gradient(#efefef,#d9d9d9 3px,#ccc 90%,#aaa)",Bg="linear-gradient(#fff,#e6e6e6 55%,#c8c8c8)",bu="linear-gradient(115deg,#fff5,transparent 26%,#fff6 26.1%,transparent 54%,#fff3 54.2%,transparent)",_u={"Amiga Workbench":$r([210,33,100,0,100,100,0,0],"workbench",33,ne,"#0055aa",!0),"Atari ST":$r([150,140,0,0,100,100,0,0],"gem",100,ne,In,!0),"GEOS 64":$r([238,235,0,0,100,100,0,0],"geos",99,"#fdfdfd",In,!0),"PC/GEOS":$r([185,187,7,0,100,100,0,0],"motif",78,"#00676b",ne,!0),"Windows 1.0":we([186,235,0,0,100,100,0,0],"win1",100,"#0000aa",ne),"Windows 2.0":we([227,240,0,0,100,100,0,0],"win2",100,In,ne),"Windows 3.0":we(yr,"win3",76,"#000080",ne),"Windows 3.1":we(yr,"win3",Qr,Ta,ne),"Windows 3.11":we(yr,"win3",Qr,Ta,ne),"Windows 3.11 Rainy Day":we([204,215,24,0,100,100,0,0],"win3",75,"#40566d",ne),"Windows 3.11 Hot Dog":we([60,0,100,0,100,100,0,0],"win3",56,"#a00000","#ffff00"),"Windows 3.11 Ocean":we([180,189,31,0,100,100,0,0],"win3",76,"#005b61",ne),"Windows NT 3.51":we([182,186,11,0,100,100,0,0],"win3",76,"#004f58",ne),"Windows 95":we(yr,"classic",Qr,Ta,ne),"Windows NT 4.0":we(yr,"classic",Qr,Ta,ne),"Windows 98":we(yr,"classic",Qr,"linear-gradient(90deg,#000080,#1084d0)",ne),"Windows 2000":we([45,224,9,0,100,100,0,0],"classic",83,"linear-gradient(90deg,#0a246a,#a6caf0)",ne),"Windows Me":we([44,211,7,0,100,100,0,0],"classic",81,"linear-gradient(90deg,#0a246a 12%,#a6caf0)",ne),"Windows XP":we([51,219,34,0,100,100,0,8],"luna",89,"linear-gradient(#0055e5,#599dff 6%,#1b70f5 15%,#0058e7 43%,#0758e5 86%,#003cad)",ne),"Windows XP Olive":we([64,80,24,0,100,100,0,8],"luna",89,"linear-gradient(#768543,#c5ce9a 6%,#889454 16%,#626d2b 50%,#798442 90%,#4b5d23)",ne),"Windows Vista":we([194,209,36,42,91,81,16,8],"aero",90,bu+",linear-gradient(#c6f6ff7a,#5384a644 48%,#1427424d 50%,#7acbfe61)","#091b31"),"Windows 7":we([210,207,45,45,95,84,14,7],"aero",92,bu+",linear-gradient(#daf4ff77,#73b9ec97)","#091627"),"Windows 8":we([210,202,0,0,48,100,0,0],"metro",94,"#74b6e6",In),"Windows 10":we([213,207,0,0,25,100,0,0],"fluent",97,ne,In),"Windows 11":we([231,199,20,6,18,94,28,9],"fluent",18,"#272a36",ne),"Mac System 1":Zi(xu,"system",100,ne,In,!0),"Mac System 6":Zi(xu,"system",100,ne,In,!0),"Mac System 7":Zi([226,226,3,0,100,100,0,0],"system",92,"#ddd",In,!0),"Mac OS 8":Zi([235,240,0,0,100,100,0,0],"platinum",87,yu,In,!0),"Mac OS 9 Platinum":Zi([234,238,0,0,100,100,0,0],"platinum",87,yu,In,!0),"Mac OS X Aqua":Zi([215,213,12,12,95,98,5,10],"aqua",96,Bg,"#121516",!0),"Mac OS X Brushed":Zi([215,214,1,16,87,100,0,9],"brushed",77,"linear-gradient(#ededed8c,transparent)","#111"),"macOS Dark":Zi([237,210,6,5,25,91,23,12],"dark",17,"linear-gradient(#424246,#37373b)",ne),"DOS ASCII":$r([240,180,100,0,100,100,0,0],"dos",100/3,"#0000aa","#ffff55"),CDE:xr([236,233,15,0,100,100,0,0],"cde",73,"#686d9d",ne),"Solaris OpenWindows":xr([204,211,4,0,100,100,0,0],"openlook",82,"#d5d8da",In),"Sun NeWS":xr([211,210,0,0,100,100,0,0],"news",96,ne,In),"OSF/Motif":xr([188,188,7,0,100,100,0,0],"mwm",77,"#165c68",ne),NeXTSTEP:xr([210,210,0,0,100,100,0,0],"nextstep",67,In,ne),"SGI IRIX":xr([248,264,9,5,100,100,0,0],"irix",78,"linear-gradient(#d1bdf0,#ad89ce 40%,#9470bc 96%)","#151024"),"OS/2 Warp":to("Workstations",[226,231,0,0,100,100,0,0],"warp",80,"linear-gradient(#3f63cf,#1b379f 48%,#10218c)",ne)},Og=Object.keys(_u);var vu=Object.fromEntries(Og.map(s=>[s,_u[s].glass]));var gl=["DOS adventure","80s cartoon","Anime","Wet-on-wet oils","SGI VRML","80s CGI"],z5=Bt({celEra:[52,"Anime \xB7 cel to digital",0,100,1,"%","In Anime, slide from warm painted cels with dense ink to cool shadows, colored lines and luminous edges. The other paint controls stay independent."],celSteps:[4,"Cel shadow levels",2,12,1,"","Separate successive paints on the same drawing. Fewer levels make bolder shapes."],celShadow:[.4,"Shadow boundary",.1,.85,.01,"","Move the division between lit paint and the shadow color."],celSoft:[.13,"Paint softness",.01,1,.01,"","Soften the transition between neighboring levels of paint."],celSat:[1.2,"Paint saturation",0,2.5,.01,"\xD7","Tone down the scene or push the chroma of the enamel colors."],celLine:[.82,"Keyline ink",0,1,.01,"","Draw dark ink at depth discontinuities. Lower it to let light wrap over edges."],celWidth:[1.15,"Keyline width",.25,5,.05,"px","Broaden outlines. One unit covers one pixel at 1080 lines."],celHue:[231,"Keyline hue",0,360,1,"\xB0","Tint the ink in the outlines and the darkest parts of the drawing."],celWobble:[.16,"Gate weave",0,2,.01,"px","Misalign successive drawings a little at the selected drawing rate. Zero locks registration."],celRate:[12,"Drawing rate",2,36,1,"fps","Set how often grain and registration change. Water and the camera still move continuously."],celTooth:[.2,"Gouache grain",0,1,.01,"","Expose the fine texture of the painted background."],celFringe:[.2,"Paint offset",0,3,.01,"px","Slide the color layer sideways against the keyline."],celDetail:[.33,"Internal lines",0,1,.01,"","Trace changes of value within objects. Keep it low for flat shapes."],celBack:[.5,"Painted distance",0,1,.01,"","Let detail and continuous color survive in the far background."],celRim:[.67,"Backlit edges",0,2,.01,"\xD7","Catch the lit side of a silhouette with a pale rim."],celAir:[.25,"Airbrush",0,1,.01,"","Add a gentle luminous gradient above the horizon."],celShadeHue:[256,"Shadow paint",0,360,1,"\xB0","Select a cool or warm pigment for shaded areas."],celInkBleed:[.14,"Ink bleed",0,1,.01,"","Soften the paint under the key drawing while preserving the outline."],celPunch:[.76,"White glints",0,2,.01,"\xD7","Split highlights into small flecks of bright paint."],celLightHue:[37,"Glint color",0,360,1,"\xB0","Set the tint of the rim and the airbrushed light."],celPrint:[.09,"Color fade",0,1,.01,"","Lift dark paint and yellow the highlight stock as a cel ages."],egaLines:[200,"Adventure rows",80,600,1,"px","Choose a virtual picture height. At 200 rows and a 4 by 3 view, 1.2 pixel aspect gives 320 columns."],egaAspect:[1.2,"Pixel aspect",.5,2,.01,"\xD7","Set the height of a raster dot relative to its width."],egaMix:[1,"EGA palette",0,1,.01,"","Project the image onto sixteen fixed graphics-adapter colors."],egaDither:[.78,"Ordered dither",0,1,.01,"","Interleave the two closest useful colors with a four-by-four threshold matrix."],egaEdges:[.54,"Adventure outline",0,1,.01,"","Trace the nearest walls, trees and characters in the virtual pixel grid."],egaSky:[.3,"Sky stipple",0,1,.01,"","Arrange the far sky into fine, alternating rows of colored pixels."],egaHue:[0,"Adventure hue",-180,180,1,"\xB0","Rotate incoming colors before choosing the palette pair."],egaPunch:[1.18,"Adventure contrast",.4,2,.01,"\xD7","Open or close the interval covered by the sixteen palette entries."],brushRadius:[3.6,"Brush width",.5,12,.1,"px","Gather neighboring pigments at this distance. The least varied patch supplies most of the color."],brushDrag:[.72,"Brush length",0,1,.01,"","Stretch paint sideways in the water and along the slope of a ridge."],brushWet:[.83,"Wet blend",0,1,.01,"","Work adjacent colors together before sharpening the broken highlights."],brushKnife:[.56,"Palette knife",0,1.6,.01,"\xD7","Break highlights into incomplete ridges of thick, bright paint."],brushSnow:[.18,"Mountain snow",0,1,.01,"","Drag pale paint over the upward planes of the distant cliffs."],brushFog:[.34,"Valley mist",0,1,.01,"","Lose contrast at the foot of successive mountain ranges."],brushCanvas:[.24,"Canvas weave",0,1,.01,"","Bring the tooth of the canvas through the thinner layers of oil."],brushHue:[210,"Mist pigment",0,360,1,"\xB0","Tint distant mountain mist and the sky reflected in the lake."],brushForest:[.42,"Evergreen pigment",0,1,.01,"","Scumble a dark, cool green into shaded foliage."],brushSun:[.38,"Warm undercoat",0,1,.01,"","Glaze the bright areas and the crown of each tree with warm pigment."],brushStipple:[.49,"Fan brush",0,1,.01,"","Dab short broken marks into the leaves and cliff edges."],brushPool:[.54,"Level reflections",0,1,.01,"","Pull reflected paint down and lightly skim across it with a horizontal brush."],vrFacet:[.91,"Flat faces",0,1,.01,"","Blend each shaded normal toward the geometric plane of its triangle."],vrHead:[1.1,"Headlight",0,3,.01,"\xD7","Point a white camera light at the center of the model. The highlight follows the view."],vrGloss:[.55,"Plastic gloss",0,2,.01,"\xD7","Brighten tight specular highlights on low-poly surfaces."],vrExponent:[23,"Shininess",1,128,1,"","Increase the Phong exponent to contract the highlights."],vrWire:[.12,"Wire overlay",0,1,.01,"","Reveal the edges of real triangles on the procedural terrain and structures."],vrWireWidth:[.74,"Wire weight",.2,3,.01,"px","Control wire width in screen pixels. Thin subpixel wires fade smoothly."],vrWireHue:[164,"Wire color",0,360,1,"\xB0","Set the luminous edge color on the triangle mesh."],vrFlat:[.68,"Material flattening",0,1,.01,"","Simplify busy surface colors into the diffuse colors of a classic workstation model."],vrFog:[.24,"Viewer fog",0,1,.01,"","Fade distant geometry into the background by eye distance."],vrSky:[.78,"Gradient sky",0,1,.01,"","Replace the distant sky with a striped workstation horizon."],vrSkyHue:[218,"Horizon color",0,360,1,"\xB0","Shift the gradient sky, its lower hemisphere and distance fog."],vrSkyBands:[32,"Sky bands",2,96,1,"","Expose the finite color resolution of a workstation background."],vrQuant:[14,"Material levels",2,64,1,"","Limit the number of shades per display channel."],vrPalette:[.42,"Electric colors",0,1,.01,"","Group the geometry into a poster palette of complementary colors."],vrTilt:[0,"Palette rotation",-180,180,1,"\xB0","Shift which surfaces are warm and which receive the blue or purple accent."],vrSnap:[.04,"Vertex snapping",0,1,.01,"","Lock the projection of model vertices to a 320-line grid."]});var Mu=["Brushed steel","Weathering steel","Diamond plate","Corrugated zinc","Formwork concrete","Glazed tile","Safety enamel","Cast iron"],G5=Bt({millScale:[1.24,"Panel size",.16,5,.01,"m","Set the spacing between panels, concrete form joints or tile clusters in world coordinates."],millAngle:[0,"Stock angle",-180,180,.5,"\xB0","Turn the panel grid, brush grain and rib direction together."],millJoint:[.54,"Joint width",0,2,.01,"\xD7","Open the seams between sheets. They darken and collect oxide."],millRelief:[.76,"Stamped relief",0,2,.01,"\xD7","Shape the reflected highlights along ribs, tread and fasteners."],millRivets:[.73,"Rivet heads",0,1.6,.01,"\xD7","Grow rounded heads near panel corners and tie holes on cast concrete."],millGrain:[.48,"Brush grain",0,2,.01,"\xD7","Add fine directional scratches to rolled stock. Their contrast falls with distance."],millWear:[.39,"Edge wear",0,1,.01,"","Chip paint and glaze near corners, seams and concentrated surface damage."],millOxide:[.26,"Oxidation",0,1,.01,"","Expose rough orange corrosion on iron or a chalky deposit on zinc and mineral surfaces."],millStains:[.51,"Runoff stains",0,1,.01,"","Leave vertical trails below wet joints and rust patches."],millGloss:[.74,"Industrial polish",0,1,.01,"","Set the gloss of intact material. Corrosion and exposed concrete stay rougher."],millHue:[44,"Enamel hue",0,360,1,"\xB0","Tint paint, caution stripes and ceramic glaze."],millPaint:[.12,"Paint coverage",0,1,.01,"","Coat the sheet with enamel. Damaged areas still reveal the underlying material."],millWarning:[0,"Hazard stripes",0,1,.01,"","Paint alternating dark and colored markings across narrow bands of the surface."],millPitch:[.19,"Rib spacing",.045,.86,.005,"m","Set the spacing of raised diamond treads, rolled channels and safety stripes."],millWet:[.86,"Wet finish",0,1.5,.01,"\xD7","Let a film of water darken and polish the surface at the splash line."],millVariation:[.44,"Panel variation",0,1,.01,"","Change reflectance and finish slightly between neighboring panels."]});var Z5=["Mossy basalt","Glacial ice","Sandstone","Obsidian","Chrome","Sand","Opal","Copper","Marble","Jade","Ametrine","Lava rock","Clay","Slate",...Mu];var j5=["Retro","Medieval","Film","Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...gl],J5=["Photorealistic","Ultra photorealistic","PlayStation","Elden Ring","Voxel","Comic ink","N64","Guild classic","Pulse",...gl,"Retro","Medieval","Film"],Su=["Cedar ravine","Open highlands","Cavern","Sea arch","Basalt needles","Bamboo grove","Ancient ruins","Outer space","Lunar surface","Frozen moon","Mud flats","Pyramids","Power station","Redwall canyon"];var zg=["Cork","Rubber","Steel","Beach ball","Wood","Door","Crate","Tennis ball","Basketball","Ball","Oil drum","Rubber duck"],K5=["Stick",...zg];var Vg={Lagoon:[194,170,44,14,19,76,21,15],"Aero glass":[209,193,78,72,67,43,14,10],Amber:[18,39,52,26,29,76,25,12],Orchid:[272,316,51,25,30,73,23,18],Polar:[214,198,55,27,39,74,14,12],Graphite:[208,182,8,5,14,84,10,6],Canopy:[151,93,39,18,26,77,22,14],"Arcade phosphor":[146,119,25,7,36,85,5,4],"Liquid neon":[253,328,62,36,52,68,24,18],"Volcanic glass":[7,23,46,20,31,82,15,9],"Lunar dust":[224,219,21,13,24,79,20,12],...vu},$5=Object.keys(Vg);function Hg(s,t,e){return s<0?t>2.2&&e>-2.7&&e<-1&&Math.abs(s+3.86-.19*(1-t/6.39))<.78/2+.08:t>.78&&t<1.79&&e>-2.6&&e<-.5&&Math.abs(s-1.63-.19*(1-t/6.32))<.69/2+.08}function Tu(s,t,e,n){let i=[],r=n&&os(n),c=n&&!n.riverEnabled&&n.region!=="Power station",a=0,l=0,h=0;for(let u of t){let f=Math.floor(s[u.start+6]),o=f===10?"hemp":f===11?"bamboo":"grass",d=o==="grass"?as(e,u.x,u.z,o,n,1,void 0,r):as(e,u.x,u.z,o,n,25,i,r);if(a&&s.copyWithin(h-a,h,d?u.end:u.start),h=u.end,!d){a+=u.end-u.start;continue}u.start-=a,u.end-=a,t[l++]=u;let p=d.x-u.x,m=d.z-u.z,g=d.y-.074,x=g-u.y;u.x+=p,u.z+=m;let b=c&&f===8&&Hg(u.x,d.y,u.z);o!=="grass"&&i.push(u);for(let _=u.start;_<u.end;_+=8){let v=s[_+1]-u.y,y=f===8?Math.max(0,1-v*2.4):1;if(f===8&&v<1e-5?(s[_]=u.x+(s[_]+p-u.x)*.32,s[_+1]=d.y-.01,s[_+2]=u.z+(s[_+2]+m-u.z)*.32):(s[_]=s[_]+p*y,s[_+1]=s[_+1]+x,s[_+2]=s[_+2]+m*y),f===10||f===11)s[_+3]=u.x,s[_+4]=g,s[_+5]=u.z;else{b&&(s[_+7]=s[_+7]+8388608);let M=1+Math.min(1,Math.max(0,(v-.06)*.96));for(let T=3;T<=5;T++)s[_+T]=s[_+T]*M}}u.y=g}return a&&s.copyWithin(h-a,h),t.length=l,s.subarray(0,s.length-a)}var Pi=2*Math.PI,xl=[0,1,0],yl=(s,t)=>Math.sign(s)*Math.abs(s)**t;function Gg(s){let t=new Cr(1,s).getAttribute("position"),e=[],n=new Uint16Array(t.count),i=new Map;for(let c=0;c<t.count;c++){let a=[t.getX(c),t.getY(c),t.getZ(c)],l=a.join(","),h=i.get(l);h===void 0&&(h=e.push(a)-1,i.set(l,h)),n[c]=h}let r=e.map(([c,a,l])=>{let h=5*c+3*a,u=4*l,f=9*a+8*l+5*c,o=20*c-12*a;return[.04*Math.sin(h-u),.05*Math.sin(f)+.025*Math.cos(o),.05*Math.cos(f)-.025*Math.sin(o),.04*Math.sin(h+u),.04*Math.cos(h+u)]});return{points:e,indices:n,waves:r,shapes:new Map}}function Wg(s,t,e,n){let i=1/(Math.abs(s)+Math.abs(t)+Math.abs(e)),r=e>=0?s*i:(1-Math.abs(t)*i)*(s<0?-1:1),c=e>=0?t*i:(1-Math.abs(s)*i)*(t<0?-1:1);return Math.round((1+c)*31.5)<<18|Math.round((1+r)*31.5)<<12|n}var wu=new Map;function Au(s,t=!1,e,n=!1){let i=s.space==="Gorge",r=Su.indexOf(s.region),c=[],a=r===10&&s.flow===0,l=r>=6||r===1||r===3||r===4,h=Math.round(s.terrainSeed),u=736+r*16493+Math.imul(h,2654435761);function f(){return u=Math.imul(u,1664525)+1013904223>>>0,u/4294967296}let o=s.cityBasin>0||s.citySluice>0,d=t||n,p=o&&!s.foliage?1:d?s.foliage?6:4:s.foliage?19:14,m=e??new Float32Array(p*1024*1024),g=0,x=!1,b=os(s),_=b?.pool,v=o||ki(s),y=B=>Lr(s.opening,s.bankStart,B),M=s.oreForge,T=t?[0,1,2,3]:n?[0,1,2,4]:[1,2,4,7],S=[],w=[],E=[0,0,0];function R(B){if(g+B<=m.length)return;let H=new Float32Array(Math.max(g+B,m.length*2));H.set(m),m=H}function A(B,H,V,U,W,G){m[g++]=B[0],m[g++]=B[1],m[g++]=B[2],m[g++]=H,m[g++]=V,m[g++]=U,m[g++]=W,m[g++]=G}function C(B,H,V,U,W,G,q){let Q=H[0]-B[0],tt=H[1]-B[1],at=H[2]-B[2],bt=V[0]-B[0],et=V[1]-B[1],gt=V[2]-B[2],K=tt*gt-at*et,It=at*bt-Q*gt,Dt=Q*et-tt*bt,ht=1/(Math.sqrt(K*K+It*It+Dt*Dt)||1);A(B,K*ht,It*ht,Dt*ht,U,W),A(H,K*ht,It*ht,Dt*ht,U,G),A(V,K*ht,It*ht,Dt*ht,U,q)}function P(B,H,V,U,W,G,q,Q){R(24),x&&U===0&&(U=.01);let tt=x?-1:1,at=tt*(typeof W=="number"?W:W[0]),bt=tt*(typeof W=="number"?W:W[1]),et=tt*(typeof W=="number"?W:W[2]);if(U>=10&&U<11&&(G=E),!G)return C(B,H,V,U,at,bt,et);q??=G,Q??=q,A(B,G[0],G[1],G[2],U,at),A(H,q[0],q[1],q[2],U,bt),A(V,Q[0],Q[1],Q[2],U,et)}function I(B,H,V,U,W,G,q=.55,Q=0,tt=(f()-.5)*.6,at,bt){if(a&&H>1.4&&V<0||Q===4||Q===5&&i||!at&&Q===0&&Math.abs(B)>3.1&&V>-2&&V<10.5&&H>.8&&H<4&&U<2.1||Q===0&&V>2&&Math.abs(B)<4.15&&H<.32&&H>=-.12)return;let et=f()*9,gt=(.56+.72*f())*(at==="sill"||at==="abutment"?-1:1);if(v&&!x)return;let K=b&&!x;if(K&&u0(b,B,V,U,W,G,tt,y)||M&&!x&&Jo(M,B,V))return;let It=Math.cbrt(U*W*G),Dt=T[It<.19?0:It<.6?1:It<1.4?2:3],ht=wu.get(Dt);ht||(ht=Gg(Dt),wu.set(Dt,ht));let{points:se,indices:le,shapes:fi,waves:We}=ht,Re=fi.get(q);Re||(Re=se.map(([ye,Zn,vn])=>[yl(ye,q),yl(Zn,q),yl(vn,q)]),fi.set(q,Re));let _n=Math.cos(tt),Ji=Math.sin(tt),di=Q===0&&!x&&!at&&Dt>=2,eo=Math.round(gt*2048),Es=Math.cos(et),no=Math.sin(et),Ps=Math.cos(2*et),Ki=Math.sin(2*et);for(let ye=0;ye<se.length;ye++){let[Zn,vn,br]=se[ye],_r=We[ye],Aa=_r[0]+_r[1]*Es+_r[2]*no+_r[3]*Ps+_r[4]*Ki,Ea=1+Aa,Qi=U*Re[ye][0]*Ea,io=W*Re[ye][1]*Ea,so=G*Re[ye][2]*Ea;S[ye]??=[0,0,0];let de=S[ye];if(de[0]=B+_n*Qi+Ji*io,de[1]=H+_n*io-Ji*Qi,de[2]=V+so+Qi*.09,bt!==void 0&&de[1]<-.1){let si=Math.min(1,(-.1-de[1])*1.95);de[1]+=si*Math.min(0,bt-de[1]),de[0]+=.27*si*Qi,de[2]+=.15*si*so}if(di){let si=so?br*br/so:0,vr=(Qi?Zn*Zn/Qi:0)-.09*si,ro=io?vn*vn/io:0;w[ye]=Wg(_n*vr+Ji*ro,_n*ro-Ji*vr,si,eo)}if(at==="sill"){let si=Math.max(0,Math.min(1,(vn+.14)/.55)),vr=si*si*(3-2*si),ro=.017*Math.sin(8*B+6*de[2])+.011*Math.sin(5*de[0]-2.1*de[2]),_l=Math.max(0,Math.min(1,Math.abs(de[0]+.72)-2.18))*Math.max(0,.063+.087*Math.sin(2.2*de[0]+et)+Aa),vl=V+1.82*Re[ye][2]+.03*Qi+.046*Math.sin(5*de[0]+et)+.67*_l,Cu=-vl-3.91+.287*Math.sin(2.86*de[0])+.172*Math.cos(4.8*de[0]+et)+.173*Math.min(1,Math.abs(de[0]+.72)),Pa=Math.max(0,Math.min(1,Cu/.97)),Ru=.283+.09*Math.sin(3*B+de[2])+.164*Math.cos(1.97*de[0]+et)+.63*Aa,Iu=Pa*Pa*(3-2*Pa)*Math.max(.103,Ru),Lu=Ks+ro+.025*(vn-1)+_l+Iu;de[1]+=(Lu-de[1])*vr,de[2]+=(vl-de[2])*vr}}if(K&&!f0(b,S,se.length,y))return;R(le.length*8);let $i=x&&Q===0?.01:Q,Cs=x?-gt:gt;for(let ye=0;ye<le.length;ye+=3){let Zn=le[ye],vn=le[ye+1],br=le[ye+2];C(S[Zn],S[vn],S[br],$i,di?w[Zn]:Cs,di?w[vn]:Cs,di?w[br]:Cs)}}P([-40,-s.depth,-40],[-40,-s.depth,54],[40,-s.depth,54],0,1,xl),P([-40,-s.depth,-40],[40,-s.depth,54],[40,-s.depth,-40],0,1,xl);let L=h*Math.PI*(3-Math.sqrt(5));function F(B,H){let V=s.basin*.5*(.73+H*.064)+Math.max(0,H-6)**1.34,U=Math.sin(B)*V,W=Math.cos(B)*V+(s.basin-24)*.5;if(b&&Math.abs(U-rt)<b.width+1.2&&W>b.start-1.2&&W<b.end+1.2)return[U,-s.depth-.02,W];let G=Math.sin(.43*U+.19*W+L)+Math.cos(.52*W-.17*U)+Math.sin(.25*U+Math.cos(.78*W)),q=.24*Math.sin(2.56*U+.92*W)*Math.cos(W*2.45),Q=.62*Math.sin(.16*U+Math.cos(.11*W)+L)+.36*Math.cos(.26*W+.2*U-L),tt=Math.max(0,H-5)*(s.cityTowers>0?Math.max(0,1-s.cityLift/9):1),at=Math.min(1.2,(H-2.35)*.88)+G*.31+q,bt=Math.abs(Math.sin(U*.54+W*.18+.69*G)),et=tt*(.54+Q*.35+.073*bt),gt=Math.sin(4.3*et+.49*G)*.14,K=tt*(.29+Q*.19)+.38*Math.sin(.59*U+.26*W+Q),It=tt*(.58+.21*Q)+.43*G,Dt=2.6*Math.floor(It/2.6)+.24*(It%2.6),ht=r===13?Dt+bt*.22:r===11?K:et+gt+(bt-.5)*.83,se=H===0?-s.depth-.02:at+ht*Math.min(1,tt*.33);return[U,se,W]}let N=d?156:336,k=B=>Array.from({length:27},(H,V)=>F(Pi*B/N,V));if(!o){let B=k(0);for(let H=1;H<=N;H++){let V=k(H);for(let U=1;U<V.length;U++)P(B[U-1],B[U],V[U],0,.8),P(V[U],V[U-1],B[U-1],0,.8);B=V}}_&&!_.indoor&&!o&&s.region==="Power station"&&Oc(s,P);let X=s.cityBasin>0?0:g;for(let B=0;B<10;B++){let H=-6.4+B*1.17,V=s.riverEnabled?.96:0,U=s.region==="Power station"?2:0,W=!s.riverEnabled&&!U;I(H,2.45-V,-5.7-U,1.35,3.26+f()*.38,2.25,.31,0,.04,W?"abutment":void 0,-s.depth-.18),I(H,Ks-.75-V-f()*.23,-4.86-U,1.05,.75,1.62,.44,0,.07,W?"sill":void 0)}for(let B=0;B<28;B++){let H=f()*12-6.8,V=-2.95-f()*.65;I(H,f()*1.1-.3,V,.55+f(),.55+f()*1.25,.35+f()*.65)}for(let B of[-1,1]){for(let H=0;H<54;H++){let V=f()*25-12,U=B*(6.4+f()*4.5+Math.sin(V*.56)*1.1)-.6,W=(V<0?6.2:2.2)+f()*5+Math.max(0,-V*.37),G=l?Math.max(.12,.45-.04*V):r===5?.6:1,q=s.rockHeight*(r>=6?1.4+2.1*f():r===4?2+f()*12:G*W),Q=s.rockWidth*(r===4?.56:1+f()*1.8),tt=U*(l?1.2:1)+(s.riverEnabled&&V<-2?3.2*B:0);I(tt,q/2-1,V,Q,q/2+1,r===4?.72:1.2+f(),r===4?.28:.42,0,(f()-.5)*.28+s.rockTilt*B*.45)}for(let H=0;H<78;H++){let V=f()*15-4,U=B*(4.8+f()*2.4+Math.sin(V*.67)*.8)-.55,W=f()*1.6+.22,G=f()*W*1.35;I(U,G*.34-.13,V,W,G,W*.86)}for(let H=0;H<95;H++){let V=f()*12-2,U=B*(3+f()*2+Math.sin(V*.7))-.6,W=f()**3*.56+.06;I(U,-.08,V,W,W*.72,W*.87,.69)}}for(let B=0;B<280;B++){let H=.1+f()**2*.58,V=f()*13-7,U=-s.depth+H*(.07+f()*.32);I(V,U,f()*15-3,H,H*.85,H,.78)}I(-4.05,1.05,-2.37,1.38,1.86,1.1,.53),I(2.15,.32,-1.72,.96,1.07,1.12,.62),I(-3.8,.05,6.7,1.44,.76,1.32),I(3.35,.02,5.95,1.64,.91,1.42),I(-2.72,-.1,6.32,.65,.47,.65),I(s.region==="Cavern"?3.62:1.6,s.region==="Cavern"?-.48:-.09,4.23,.73,.45,.54);for(let B=0;B<50;B++){let H=Pi*B/50,V=32+f()*24,U=8+f()*12+Math.sin(H*6)*6;I(Math.cos(H)*V,U*.23,Math.sin(H)*V,9,U*.8,10,.83,4)}for(let B=0;B<25;B++){let H=f()*1.3+.2;I(f()*25-12,7+f()*6,f()*18-12,H,H*.83,H,.6,5)}for(let B of[-1,1])for(let H=0;H<60;H++){let V=f()*9.2-7.5,U=B*(4.83+f()*1.86)-.77,W=.35+f()*1.14,G=f()*(l?2.4:6.95);I(U,G,V,W,.48+f(),W*1.17,.5,0,B*(f()-.22))}let O=h&&s.riverEnabled?.95:0,j=s.region==="Power station"?1.24:0,$=!s.riverEnabled&&!j?"abutment":void 0;if(I(1.08,4.86-O-j,-3.34-j,.65,1.55,.54,.47,0,void 0,$),I(-1.64,5.99-O-j,-3.46-j,.42,.53,.49,.58,0,void 0,$),I(-3.84,.96,-3.03,.74,1.93,.81,.48),s.region==="Redwall canyon")for(let B of[-1,1])for(let H=0;H<12;H++){let V=-13+H*2.57,U=B*(7.12+1.26*Math.sin(H*1.75+B)+Math.max(V,0)*.49),W=Math.max(2,Math.round(s.rockHeight*(7+Math.sin(3.5+B*H*1.09)*2-Math.max(V,0)*.36)));for(let G=0;G<W;G++){let q=(2.26-1.12*G/W)*s.rockWidth;I(U+B*(.18*G+s.rockTilt),G*1.28-.34,V,q,1.11,2.27,.42,0,.037*B,"foundation")}}if(!b&&!v&&(G0(s,P,t),g0(s,P,t),X0(s,P,t)),r===3)for(let B=0;B<95;B++){let H=B/94*Math.PI,V=8,U=f()*2-2;I(-.78+Math.cos(H)*6.8,Math.sin(H)*V+1.35,U,.8+f()*1.8,.68+f()*1.35,1+f(),.48,6)}for(let B=10.7;B<s.basin-10;B+=1.36)for(let H of[-1,1]){let V=4.7+.75*Math.sin(B*.78);I(H*V,-.27,B,1.45,.66+f()*.8,1.62,.58),I(H*(V+2.2),.01,B,2.6,1.44+f()*1.3,2.55,.59)}for(let B=-5;B<=5;B++)I(B*1.25,-.35,s.basin-12.5+f(),1.7,1.16+f()*.82,1.5,.59);let it=g;if(s.altar){let B=u,H=-.52,V=3.14;I(H,-.42,V,1.59,.67,1.25,.36,0,-.024);for(let U=0;U<17;U++){let W=Pi*(U+f()*.5)/17,G=.23+f()*.37,q=H+Math.cos(W)*1.46,Q=V+Math.sin(W)*1.21;I(q,-.23,Q,G,.31+f()*.23,G*.86,.42),I(q+.24*Math.cos(W),-.17,Q+.24*Math.sin(W),.19,.22,.26)}u=B,I0(s,P)}let st=u;if(s.fire){I(Be.x,-.24,Be.z,1.12,.69,1,.38,0,0);for(let B=0;B<13;B++){let H=Pi*B/13;I(Be.x+Math.cos(H)*.65,.49,Be.z+Math.sin(H)*.65,.23,.17,.2,.68)}}if(u=st,!_&&s.region==="Power station"){Oc(s,P);for(let B of[-1,1])I(-.72+B*12.3,-.42,-8.5,3.24,5.6,4.23,.43,0,B*.15),I(-.72+B*10.97,-.21,-5.37,2.38,3.63,2.66,.49,0,B*.11);u=st}let pt=6.125,Nt=6.25,Xt=6.375,pe=6.4375;function ie(B,H,V,U,W,G){P(B,H,V,W,G),P(B,V,U,W,G)}function ce(B,H,V,U,W,G,q=1,Q=6){let tt=(et,gt)=>[[B-V*gt,et,H+U*gt],[B+V*gt,et,H+U*gt],[B+V*gt,et,H-U*gt],[B-V*gt,et,H-U*gt]],at=tt(W,1),bt=tt(G,q);for(let et=0;et<4;et++){let gt=(et+1)%4;ie(at[et],at[gt],bt[gt],bt[et],Q,.93)}ie(bt[0],bt[1],bt[2],bt[3],W<0?4:Q,.97),W>0&&ie(at[3],at[2],at[1],at[0],Q,.71)}if(s.region==="Pyramids"){let B=u;for(let[H,V,U]of[[-8.8,-17.8,14.1],[9.4,-14,11.25],[1.1,-32,19.1]]){let W=U*s.monumentHeight,G=H*s.monumentSpacing,q=W/s.tiers,Q=.78*U/s.tiers,tt=Math.max(1,Math.round(s.tiers*.069));for(let at=0;at<4;at++){let bt=.54+at*Math.PI*.5,et=Math.sin(bt),gt=Math.cos(bt),K=(Dt,ht,se)=>[G+et*se+gt*Dt,ht,V+gt*se-et*Dt],It=Q*s.tiers;P([G,.05,V],K(-It,.05,It),K(It,.05,It),4,.8);for(let Dt=0;Dt<s.tiers;Dt++){let ht=(s.tiers-Dt)*Q,se=q*Dt,le=se+q;if(s.tiers-Dt<=tt){P(K(-ht,se,ht),K(ht,se,ht),[G,W,V],Nt,1);break}let fi=Dt===0?-s.depth-.2:se;ie(K(-ht,fi,ht),K(ht,fi,ht),K(ht,le,ht),K(-ht,le,ht),pt,.72);let We=ht-Q;We===0?P(K(-ht,le,ht),K(ht,le,ht),[G,le,V],Nt,.96):ie(K(-ht,le,ht),K(ht,le,ht),K(We,le,We),K(-We,le,We),pt,.96);let Re=Math.ceil(2*ht/(t?2.25:1.03)),_n=Dt%2*.45,Ji=-ht;for(let di=1;di<=Re;di++){let eo=di===Re?ht:-ht+2*ht*(di-_n)/Re,Es=Math.min(.135,Q*.56)*(.44+.56*f()),no=le-q*(.02+.09*f()),Ps=.77+.38*f(),Ki=Ji+.007,$i=eo-.007,Cs=K(Ki,se,ht+Es),ye=K($i,se,ht+Es),Zn=K($i,no,ht+Es*.89),vn=K(Ki,no,ht+Es*.89);ie(Cs,ye,Zn,vn,pe,Ps),ie(vn,Zn,K($i,le,ht),K(Ki,le,ht),pe,Ps),ie(K(Ki,se,ht),Cs,vn,K(Ki,le,ht),pe,Ps),ie(ye,K($i,se,ht),K($i,le,ht),Zn,pe,Ps),Ji=eo}}}}for(let H of[-1,1]){let V=-.72+H*6.04;ce(V,-4.15,1.06,1.12,-s.depth-.1,4.63,.88),H===1&&qs(P,"ship",(U,W,G)=>{let q=4.04+W,Q=1-.12*((q+s.depth+.1)/(4.73+s.depth));return[V+U,q,-4.15+1.12*Q+G]}),ce(V,-4.15,.96,1.03,4.63,4.94,1.07,Xt),ce(V,-4.15,.67,.67,4.94,5.21,.92),ce(V,-4.15,.42,.42,5.21,8.06,.67,Xt),ce(V,-4.15,.282,.282,8.06,8.64,.01,Nt);for(let U=0;U<5;U++){let W=V+H*(1.68+U*1.43),G=4.18-U*.58+f()*.22;ce(W,-4.4,.72,1.21,-s.depth-.1,G,.97),ce(W,-4.4,.75,1.25,G,G+.18,.97,Xt)}}u=B}if(s.region==="Ancient ruins"){let H=function(U,W,G,q,Q,tt=40,at=0){function bt(et,gt){let K=Pi*et/tt+at,It=q*(1-.045*gt)*(tt>8&&et%2?.971:1);return[U+It*Math.sin(K),W+gt*Q,G+It*Math.cos(K)]}for(let et=0;et<tt;et++){let gt=bt(et,0),K=bt(et+1,0),It=bt(et,1),Dt=bt(et+1,1),ht=.81+f()*.19;P(gt,K,It,6,ht),P(It,K,Dt,6,ht),P([U,W+Q,G],It,Dt,W<0?4:6,ht,xl),P([U,W,G],K,gt,6,ht,[0,-1,0])}};var bl=H;let B=(U,W)=>{let G=2.48*(Lr(s.opening,Math.max(.6,s.bankStart),W)-1),q=U<0&&s.fire?1.23*Math.min(1,Math.max(0,(W-1.6)/1.43)):0;return U*Math.min(2.85,Math.max(q,G))};for(let U of[-1,1]){for(let W=0;W<5;W++){let G=5.2-W*2.3,q=U*3.84-.68+B(U,G),Q=W===0?U>0?2:4:W===1?6:8;H(q,-s.depth-.1,G,1.43,s.depth+.89,4,Math.PI*.25),H(q,.79,G,.92,.16,4,Math.PI*.25),H(q,.95,G,.64,.09),H(q,1.04,G,.56,.05),H(q,1.09,G,.61,.07);for(let et=0;et<Q;et++)H(q+f()*.058,1.16+et*.77,G,.51-et*.016,.77);let tt=1.16+.77*Q;if(W<2){for(let K=0;K<80;K++)f();let et=.51-(Q-1)*.016,gt=(K,It)=>{let Dt=K%20*Pi/20,ht=Math.cos(Dt*2+G)*.08+Math.sin(Dt*5+q)*.04,se=It?et*(.84+ht):et*.94;return[q+se*Math.sin(Dt),It?tt+.24+ht+U*.09*Math.sin(Dt):tt-.03,G+se*Math.cos(Dt)]};for(let K=0;K<20;K++)ie(gt(K,!1),gt(K+1,!1),gt(K+1,!0),gt(K,!0),6,.77+.06*Math.sin(K)),P(gt(K,!0),gt(K+1,!0),[q,tt+.18,G],6,.79);continue}H(q,tt,G,.46,.08),H(q,tt+.08,G,.55,.06),ce(q,G,.48,.48,tt+.14,tt+.31,1.29,Xt),ce(q,G,.65,.65,tt+.31,tt+.385,1,Nt),ce(q,G,.69,.69,tt+.385,tt+.47);let at=G+(W===2?-.27:W===4?.27:0),bt=W===3?1.149:.879;ce(q,at,.54,bt,tt+.47,tt+.82),ce(q,at,.59,bt,tt+.82,tt+.97,1,Xt),ce(q,at,.625,bt,tt+.97,tt+1.045);for(let et of[-1,1])for(let gt=-2;gt<=2;gt++)ce(q+et*.557,at+gt*.36,.067,.078,tt+.675,tt+.819);W===2&&ce(q,at+bt,.25,.027,tt+.55,tt+.765,1,Xt),W===2&&U===1&&qs(P,"cornice",(et,gt,K)=>[q+et,tt+.66+gt,at+bt+K])}for(let W=0;W<5;W++){let G=U*(2.36+W*.39)-.64;for(let q=0;q<7;q++){let Q=5.48-q*1.24,tt=W*.18+.108+f()*.036;ce(G+B(U,Q),Q,.214,.614,-s.depth-.08,tt,.97)}}}let V=(U,W,G)=>[-.68+(3.42+W)*Math.cos(U),8.275+(.81+W)*Math.sin(U),G];for(let U=0;U<23;U++){let W=U*Math.PI/23,G=(U+1)*Math.PI/23,q=U===11,Q=q?.94:.77+f()*.075,tt=q?-3.22:-3.39+f()*.055,at=(K,It)=>V(K<2?W:G,K===1||K===2?Q:0,It);for(let K=0;K<4;K++){let It=(K+1)%4;ie(at(K,tt),at(K,-4.56),at(It,-4.56),at(It,tt),6,.79)}ie(at(0,tt),at(1,tt),at(2,tt),at(3,tt),q?Nt:6,.79+f()*.34),ie(at(3,-4.56),at(2,-4.56),at(1,-4.56),at(0,-4.56),6,.9);let bt=Q-.125,et=(K,It)=>V(K<2?W:G,K===1||K===2?Q:bt,It),gt=tt+.036;for(let K=0;K<4;K++){let It=(K+1)%4;ie(et(K,gt),et(K,tt),et(It,tt),et(It,gt),6,.82)}ie(et(0,gt),et(1,gt),et(2,gt),et(3,gt),Xt,.97)}}b&&(g=it);let ni=g;v&&(g=s.cityBasin>0?0:X);let ji=Ks+.08,ii=-.72,$e=-3.26;if(s.riverEnabled&&!s.cityBasin){x=!0;let B=d?66:126,H=d?36:72,V=G=>{let q=26*G/B,Q=[];for(let tt=-H;tt<=H;tt++){let at=Math.abs(tt)/H,bt=at<.5?at*10:5+(at-.5)*32,et=ii+Math.sign(tt)*bt,gt=$e-q,K=Tc(et,gt);Q.push([et,K,gt])}return Q},U=V(0),W=([G,,q])=>[G,-s.depth-4,q-.56];for(let G=1;G<U.length;G++){let q=U[G-1],Q=U[G];P(q,W(q),Q,0,.68),P(Q,W(q),W(Q),0,.68)}for(let G=1;G<=B;G++){let q=V(G);for(let Q=1;Q<q.length;Q++){let tt=U[Q-1],at=U[Q],bt=q[Q-1],et=q[Q];P(tt,at,bt,0,.84),P(bt,at,et,0,.84)}U=q}for(let G of[-1,1]){for(let q=0;q<11;q++){let Q=ii+G*(3.83+.81*q),tt=2.1+1.34*f();I(Q,ji-tt-f()*1.5,$e,.72+f(),tt,.69+f(),.42)}for(let q=0;q<(t?54:146);q++){let Q=.09+f()**2*.72,tt=ii+G*(2.86+f()**2*2.36);I(tt,ji-Q*.39,$e-f()*23,Q,Q*.85,Q*1.22,.57)}for(let q=0;q<16;q++){let Q=.65+f()*1.1,tt=ii+G*(4.4+f()*3.14);I(tt,ji-Q*.92,$e-f()*24,Q,Q*1.43,Q*1.24,.46)}}x=!1}let Ln=g;Lh(s,P,t),Bh(s,P,t),nu(s,P,t),cu(s,P,t),pu(s,P,t),gu(s,P,t);let Dn=g;dh(s,P,t);let Qe=gh(s,P,t),yn=g/8;function bn(){let{opening:B,bankStart:H}=s;for(let V=X;B!==1&&V<g&&(!v&&V===it&&(V=ni),V===Ln&&(V=yn*8),!(V>=g));V+=8){let U=m[V],W=m[V+2];if(Math.abs(U)>35)continue;let G=Lr(B,H,W);m[V]=U*G,Math.floor(m[V+6])===10&&(m[V+3]=m[V+3]*G)}}let Yn,hi=()=>({vertices:m.subarray(0,g),solidCount:yn,roots:c,branches:Yn,architecture:{start:Ln/8,end:Dn/8}});if(!s.foliage)return bn(),hi();let{blade:tn,stem:ui}=O0(P,t);if(s.riverEnabled&&!s.cityBasin){x=!0;for(let B of[-1,1])for(let H=0;H<(t?58:142);H++){let V=ii+B*(3.08+f()*1.4),U=$e-f()*23,W=8+f()*.98;for(let G=0;G<13;G++){let q=V+f()*.22,Q=U+f()*.22,tt=[q,Tc(q,Q)-.114,Q],at=g;tn(tt,f()*Pi,.12+f()*.24,.16+f()*.64,.021,W,.81);for(let bt=at;bt<g;bt+=8){let et=m[bt+1]-tt[1],gt=1+Math.max(0,et-.085);for(let K=3;K<=5;K++)m[bt+K]=m[bt+K]*gt}}}x=!1}u=318271+r*8071+Math.imul(h,2654435761);for(let B=0;B<145;B++){let H=B%2===0?-1:1,V=f()*11.6-3.3,U=H*(3.76+f()*1.35+Math.sin(V*.65)*.53)-.57;if(s.fire&&Math.hypot(Be.x-U,Be.z-V)<1.65)continue;let W=f()*.62-.06,G=.45+f(),q=Dr(f()*.95,U,V,s.plantLayout);for(let Q=0;Q<23;Q++){let tt=.38+f()*.87,at=f()*Pi,bt=g,et=[U+f()*.4,W,V+f()*.4],gt=.095+f()*.23,K=.009+f()*.011,It=Ys(s,et[0],et[2]);if(b&&Math.abs(It-rt)<b.width&&et[2]>b.start&&et[2]<b.end){if(Q%8===0)for(let Dt=0;Dt<21;Dt++)f();continue}if(tn(et,at,gt,tt,K,8+q,G,.42),Q%8===0){let Dt=[et[0]+.17*Math.cos(at),W+tt,et[2]+.17*Math.sin(at)];tn(et,at,.17,tt,.009,8+q,G);for(let ht=0;ht<7;ht++){let se=at+f()*2,le=.12+f()*.15,fi=.14+f()*.27;{let We=ht/7,Re=[Dt[0]+.1*We*Math.cos(at),Dt[1]+We*.245,Dt[2]+.1*We*Math.sin(at)];tn(Re,at,.1/7,.245/7,.0046,9+q,G,0,2);for(let _n of[-1,1])tn(Re,se+_n*1.6,le*.29*(1-We*.52),fi*.32,.0047,9+q,G*(1-.29*We),.042,2)}}}c.push({x:It,y:W,z:et[2],start:bt,end:g})}}if(r===5)for(let B of[-1,1])for(let H=0;H<20;H++){let V=f()*7-4.2,U=B*(3.71+f()*1.58)-.73,W=f()*4.65+6.13,G=g;ui([U,0,V],W,.067,11.01,13,0);for(let q=1;q<=13;q++){let Q=[U,q/13*W,V],tt=q*3.46+H*2.4;for(let at=0;at<8;at++){let bt=tt+(f()-.5)*2.4+(at>5?Math.PI:0),et=.18+f()*.53,gt=f()*.52-et*.35;at<4+(H*7+q*3)%5&&tn(Q,bt,et,gt,.023+et*.027,11.01,.72+et*.4,.51,4)}}c.push({start:G,end:g,x:Ys(s,U,V),y:0,z:V})}bn();for(let B=0;B<(t?11:38);B++){u=1288+r*1237+Math.imul(h,2654435761)+Math.imul(B+1,2246822507);let H=B%2===0?-1:1,V=s.plantLayout==="Cultivated",U=V?7.83-Math.floor(B/2)*.55+.062*f():B<4?6.32+B*.27:f()*9-2,W=V?H*(3.73+.08*f())-.52:B<4?(H<0?-3.92:2.85)+.25*f():H*(3.27+f()*.92)-.51,G=Ys(s,W,U);if(s.fire&&Math.hypot(G-Be.x,U-Be.z)<2)continue;let q=Math.max(.16,s.basin/256)*4.23;if(b&&Math.abs(G-rt)<b.width-q&&U>b.start+q&&U<b.end-q)continue;let Q=B<4?.43:.04+f()*.51,tt=10+(B<4?B*.11+.02:Dr(f(),G,U,s.plantLayout)),at=B<4?1.55+f()*.35:.92+f()*.89,bt=g;if(E=[G,Q,U],s.hempForm!=="Classic fans"){H0(s.hempForm,E,tt,at,f,P,tn,t),c.push({x:G,y:Q,z:U,start:bt,end:g});continue}let et=t?16:28;ui(E,at,.013,tt,et,.19);let gt=f()*Pi;for(let K=0;K<et;K++){let It=K/et,Dt=gt+K*2.4,ht=[G,Q+at*(.19+It*.81),U],se=.13+(1-It)*.31,le=.05+f()*.14;tn(ht,Dt,se,le,.005,tt,.6,.06);let fi=[G+se*Math.cos(Dt),ht[1]+le,U+se*Math.sin(Dt)],We=(.25+f()*.22)*(1.3-.48*It);for(let Re=-3;Re<=3;Re++){let _n=1-Math.abs(Re)*.192;tn(fi,Dt+Re*.41,We*_n,We*_n*(It*.54-.47),.029*_n,tt,.54+f()*.53,.25+.2*_n*We,t?4:8)}}c.push({x:G,y:Q,z:U,start:bt,end:g})}if(vc(s)){Mc(m.subarray(0,Ln),s,t,P);let B=(yn-Qe)*8;Dn<B&&Mc(m.subarray(Dn,B),s,t,P)}if(wc(s)){let B=F0(m.subarray(0,yn*8),s,t);Yn=U0(B,t,P)}return hi()}function Eu(s,t=!1,e,n=!1){let{vertices:i,solidCount:r,roots:c,architecture:a,branches:l}=Au(s,t,e,n),h=!t&&s.space==="Gorge"&&!s.riverEnabled&&s.region!=="Power station",u=new $o(i,r,s.basin,s.depth,h);u.branches=l;let f=E0(s,u),o=Tu(i,c,u,s),d=o.length/8,p=[];for(let g=c.length-1;g>=0;g--){let x=c[g],b=o[x.start+6];if(Math.floor(b)!==10)break;let _=x.start/8,v=x.end/8;v===d&&(d=_),p.push({first:_,end:v,threshold:b-10})}let m=R0(o,a.start);return{vertices:o,solidCount:r,withoutHemp:d,hemp:p.reverse(),architecture:{...a,bounds:m},terrain:u,field:f}}var Pu;self.onmessage=({data:s})=>{if("scans"in s)return A0(s.scans);let{vertices:t,solidCount:e,withoutHemp:n,hemp:i,architecture:r,terrain:c,field:a}=Eu(s.settings,s.miniature,Pu,s.compact);Pu=s.compact?void 0:new Float32Array(t.buffer);let l=s.compact?t:t.slice();self.postMessage({id:s.id,vertices:l,solidCount:e,withoutHemp:n,hemp:i,architecture:r,heights:c.heights,face:c.face,branches:c.branches,field:a},{transfer:[l.buffer,r.bounds.buffer,c.heights.buffer,a.values.buffer,...c.face?[c.face.buffer]:[]]})};})();
/*! Bundled license information:

three/build/three.core.js:
three/build/three.module.js:
  (**
   * @license
   * Copyright 2010-2026 Three.js Authors
   * SPDX-License-Identifier: MIT
   *)
*/
