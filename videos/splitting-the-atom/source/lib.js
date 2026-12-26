import * as THREE from 'three';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const ss=(a,b,x)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x)};
export const lerp=(a,b,k)=>a+(b-a)*k;
export const win=(t,a,b,f=.5,g=f)=>ss(a,a+f,t)*(1-ss(b-g,b,t));
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const rdir=r=>{const z=r()*2-1,a=r()*6.283,q=Math.sqrt(1-z*z);return V(q*Math.cos(a),q*Math.sin(a),z)};
// smooth camera path (non-uniform Hermite)
export function path(keys,t){const n=keys.length;if(t<=keys[0][0])return keys[0].slice(1);if(t>=keys[n-1][0])return keys[n-1].slice(1);
 let i=0;while(t>keys[i+1][0])i++;const a=keys[i],b=keys[i+1],h=b[0]-a[0],u=(t-a[0])/h;const out=[];
 for(let c=1;c<a.length;c++){const d=(b[c]-a[c])/h;const tan=(j)=>{if(j==0||j==n-1)return 0;const p=(keys[j][c]-keys[j-1][c])/(keys[j][0]-keys[j-1][0]),q=(keys[j+1][c]-keys[j][c])/(keys[j+1][0]-keys[j][0]);return p*q<=0?0:2*p*q/(p+q)};
 const u2=u*u,u3=u2*u;out.push((2*u3-3*u2+1)*a[c]+(u3-2*u2+u)*h*tan(i)+(-2*u3+3*u2)*b[c]+(u3-u2)*h*tan(i+1))}return out}
export const setCam=(cam,k)=>{cam.position.set(k[0],k[1],k[2]);cam.up.set(0,1,0);cam.lookAt(k[3],k[4],k[5]);cam.fov=k[6]||35;cam.updateProjectionMatrix();cam.updateMatrixWorld()};
// ---------- additive soft sprites + streaks (instanced quads)
export class Glow{constructor(max){this.max=max;const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),3));g.setIndex([0,1,2,0,2,3]);
 this.a=new Float32Array(max*3);this.b=new Float32Array(max*3);this.c=new Float32Array(max*4);this.s=new Float32Array(max);
 for(const[k,n]of[['a',3],['b',3],['c',4],['s',1]]){const at=new THREE.InstancedBufferAttribute(this[k],n);at.setUsage(THREE.DynamicDrawUsage);g.setAttribute('i'+k,at)}
 const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
 vertexShader:`attribute vec3 ia,ib;attribute vec4 ic;attribute float is;varying vec2 q;varying vec4 c;varying float asp;
 void main(){vec4 A=modelViewMatrix*vec4(ia,1.),B=modelViewMatrix*vec4(ib,1.);vec2 d=A.xy-B.xy;float l=length(d);vec2 u=l>1e-5?d/l:vec2(1.,0.);vec2 v=vec2(-u.y,u.x);
 vec4 P=position.x>0.?A:B;P.xy+=u*position.x*is+v*position.y*is;asp=l/is;q=vec2(position.x*(1.+asp*.5),position.y);c=ic;gl_Position=projectionMatrix*P;}`,
 fragmentShader:`varying vec2 q;varying vec4 c;varying float asp;void main(){float h=asp*.5;vec2 p=q;float along=h>0.01?clamp((p.x+h)/(2.*h),0.,1.):1.;p.x=max(abs(p.x)-h,0.);float r=length(p);if(r>1.)discard;float f=pow(1.-r,3.);float core=smoothstep(c.a,c.a*.6,r);gl_FragColor=vec4(c.rgb*(f*.55+core)*mix(1.,along*along,step(.01,h)),1.);}`});
 this.mesh=new THREE.Mesh(g,m);this.mesh.frustumCulled=false;this.mesh.renderOrder=5;this.g=g;this.n=0}
 reset(){this.n=0}
 add(p,size,col,k=1,core=.0001,tail=null){if(this.n>=this.max||k<=.002)return;const i=this.n++;this.a.set([p.x,p.y,p.z],i*3);const q=tail||p;this.b.set([q.x,q.y,q.z],i*3);this.c.set([col[0]*k,col[1]*k,col[2]*k,core],i*4);this.s[i]=size}
 done(){this.g.instanceCount=this.n;for(const k of['ia','ib','ic','is'])this.g.attributes[k].needsUpdate=true;this.mesh.visible=this.n>0}}
export const YEL=[1,.74,.07],ORG=[1,.36,.05],WHT=[1,.85,.65],BLU=[.12,.4,1];
// ---------- glass bubble
export function bubble(max,color=[.25,.55,1],o_detail=22){const g=new THREE.IcosahedronGeometry(1,o_detail);const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{col:{value:new THREE.Vector3(...color)}},
 vertexShader:`attribute float ik;varying vec3 n,v;varying float k;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);n=normalize(mat3(modelViewMatrix)*mat3(instanceMatrix)*normal);v=normalize(-p.xyz);k=ik;gl_Position=projectionMatrix*p;}`,
 fragmentShader:`uniform vec3 col;varying vec3 n,v;varying float k;void main(){float d=max(dot(normalize(n),v),0.);float f=pow(1.-d,3.2);vec3 l=normalize(vec3(-.5,.75,.6));vec3 h=normalize(l+v);float s=pow(max(dot(normalize(n),h),0.),180.)*1.6+pow(max(dot(normalize(n),normalize(vec3(.6,-.5,.5)+v)),0.),60.)*.18;gl_FragColor=vec4((col*(f*1.1+.035)+vec3(1.,.97,.9)*s)*k,1.);}`});
 const me=new THREE.InstancedMesh(g,m,max);me.k=new THREE.InstancedBufferAttribute(new Float32Array(max),1);g.setAttribute('ik',me.k);me.frustumCulled=false;me.count=0;me.renderOrder=4;
 me.reset=()=>me.count=0;me.put=(p,r,k=1)=>{if(k<.004||me.count>=max)return;const i=me.count++;me.setMatrixAt(i,new THREE.Matrix4().makeScale(r,r,r).setPosition(p));me.k.array[i]=k};me.done=()=>{me.instanceMatrix.needsUpdate=true;me.k.needsUpdate=true};return me}
// ---------- nucleus: packed nucleons + recorded fission
const NR=.3;export const R0=2.12;
function relax(P,cen,own,it,pull){const n=P.length;for(let k=0;k<it;k++){for(let i=0;i<n;i++){const c=cen[own[i]];if(c)P[i].addScaledVector(V().subVectors(c,P[i]),pull)}
 for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){const a=P[i],b=P[j];const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z,d2=x*x+y*y+z*z;if(d2<4*NR*NR&&d2>1e-9){const d=Math.sqrt(d2),m=(2*NR-d)/d*.5;a.x+=x*m;a.y+=y*m;a.z+=z*m;b.x-=x*m;b.y-=y*m;b.z-=z*m}}}}
const FPS=24;export const REC={pre:3.2,post:23};
{const r=rng(11),N=236,P=[],type=new Uint8Array(N);for(let i=0;i<N;i++)P.push(rdir(r).multiplyScalar(2.6*Math.cbrt(r())));
 const idx=[...Array(235).keys()];for(let i=234;i>0;i--){const j=Math.floor(r()*(i+1));[idx[i],idx[j]]=[idx[j],idx[i]]}for(let i=0;i<92;i++)type[idx[i]]=1; // 235 = absorbed neutron
 const own0=new Uint8Array(N);relax(P,[V()],own0,260,.02);relax(P,[V()],own0,60,.004);
 // the absorbed neutron waits outside the 235 packing
 const s=P[235].clone();P[235].set(-R0-.1,.2,.5).normalize().multiplyScalar(R0+.02);
 REC.rest=P.map(p=>p.clone());REC.type=type;REC.hit=P[235].clone();
 const pr=[],ne=[];for(let i=0;i<N;i++)(type[i]?pr:ne).push(i);const by=(a,b)=>P[a].x-P[b].x;pr.sort(by);ne.sort(by);
 const own=new Uint8Array(N);pr.forEach((i,k)=>own[i]=k<36?0:1);ne.forEach((i,k)=>own[i]=k<56?0:k<59?2:1);REC.own=own;REC.free=ne.slice(56,59);
 const F=Math.round((REC.pre+REC.post)*FPS)+1;REC.F=F;REC.pos=new Float32Array(F*N*3);REC.cen=[];
 const dir=[V(-.40,.88,.1),V(.12,-.92,.12),V(.34,.93,-.12)].map(v=>v.normalize());REC.dir=dir;const free0=[];
 for(let f=0;f<F;f++){const u=f/FPS-REC.pre;let d=0;if(u<0)d=3.7*Math.pow(ss(-1.9,.15,u),1.25);else d=3.66+4.7*(1-Math.exp(-u*2.2))+.035*u;
  const cen=[V(-d*.58,0,0),V(d*.42,0,0),null];relax(P,cen,own,u<0?7:5,u<0?.03:.09);
  REC.free.forEach((i,k)=>{if(u<0){P[i].lerp(V((k-1)*.35,(k-1)*.25,0),.03)}else{if(!free0[k])free0[k]=P[i].clone();const q=3.7*(1-Math.exp(-u*1.7))+.09*u;P[i].copy(free0[k]).addScaledVector(dir[k],q)}});
  REC.cen.push(cen);for(let i=0;i<N;i++)REC.pos.set([P[i].x,P[i].y,P[i].z],(f*N+i)*3)}
}
export class Nuclei{constructor(maxNuc,detail){this.max=maxNuc*236;const g=new THREE.IcosahedronGeometry(NR,detail);const m=new THREE.MeshStandardMaterial({roughness:.27,metalness:.0,envMapIntensity:1.15});
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`float fr=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);outgoingLight+=diffuseColor.rgb*fr*.55;outgoingLight+=diffuseColor.rgb*max(max(diffuseColor.r,diffuseColor.g)-1.,0.)*.9;\n#include <opaque_fragment>`)};
 this.mesh=new THREE.InstancedMesh(g,m,this.max);this.mesh.setColorAt(0,new THREE.Color(1,1,1));this.mesh.frustumCulled=false;this.mesh.count=0}
 reset(){this.mesh.count=0}
 // tau: seconds relative to the split; <-3 => at rest
 put(tau,off,o={}){const{scale=1,rot=0,rz=0,dimP=1,dimN=1,heat=0,wob=0,skipFree=false,spin=.35,extra=tau>-REC.pre,out=1,jit=0,time=0}=o;const f=clamp((tau+REC.pre)*FPS,0,REC.F-1),f0=Math.floor(f),f1=Math.min(REC.F-1,f0+1),k=f-f0;const rest=tau<=-REC.pre;
  const cr=Math.cos(rot),sr=Math.sin(rot),cz=Math.cos(rz),sz=Math.sin(rz),ma=this.mesh.instanceMatrix.array,ca=this.mesh.instanceColor.array;const cen=REC.cen[f0];const sp=Math.max(0,tau)*spin;const cs=Math.cos(sp),sn=Math.sin(sp);
  const wx=1+wob,wy=1/Math.sqrt(1+wob);
  for(let i=0;i<236;i++){if(i==235&&!extra)continue;const free=REC.own[i]==2;if(free&&skipFree&&tau>0)continue;const a=(f0*236+i)*3,b=(f1*236+i)*3;let x,y,z;if(rest){x=REC.rest[i].x;y=REC.rest[i].y;z=REC.rest[i].z}else{x=lerp(REC.pos[a],REC.pos[b],k);y=lerp(REC.pos[a+1],REC.pos[b+1],k);z=lerp(REC.pos[a+2],REC.pos[b+2],k)}
   let ao=1;if(!free){const c=cen[REC.own[i]];const cx=rest?0:c.x;const dx=x-cx;const rr=Math.hypot(dx,y,z);if(tau>0){const Y=y*cs-z*sn,Z=y*sn+z*cs;y=Y;z=Z;}const RR=tau<0?R0:(REC.own[i]?1.75:1.5);ao=.2+.8*ss(RR*.55,RR*.95,tau<-.3?Math.max(rr,Math.hypot(x,y,z)):rr)}
   if(out!=1){x*=out;y*=out;z*=out}if(jit){x+=jit*Math.sin(time*31+i*2.1);y+=jit*Math.sin(time*37+i*3.7);z+=jit*Math.sin(time*29+i*5.3)}
   x*=wx;y*=wy;z*=wy;let X=x*cz-y*sz,Y=x*sz+y*cz;let Z=z;x=X*cr+Z*sr;z=-X*sr+Z*cr;y=Y;
   const n=this.mesh.count;if(n>=this.max)return;this.mesh.count++;const e=n*16;ma.fill(0,e,e+16);ma[e]=ma[e+5]=ma[e+10]=scale;ma[e+15]=1;ma[e+12]=off.x+x*scale;ma[e+13]=off.y+y*scale;ma[e+14]=off.z+z*scale;
   const p=REC.type[i];const d=(p?dimP:dimN)*ao;const h=free&&tau>0?1.0:heat;ca[n*3]=(p?.80:1.0)*d+h*.9;ca[n*3+1]=(p?.012:.64)*d+h*.34;ca[n*3+2]=(p?.012:.006)*d+h*.03}}
 done(){this.mesh.instanceMatrix.needsUpdate=true;this.mesh.instanceColor.needsUpdate=true}}
export function worldPos(tau,i,off,scale=1,rot=0,rz=0){const f=clamp((tau+REC.pre)*FPS,0,REC.F-1),f0=Math.floor(f),f1=Math.min(REC.F-1,f0+1),k=f-f0;const a=(f0*236+i)*3,b=(f1*236+i)*3;const x=lerp(REC.pos[a],REC.pos[b],k),y=lerp(REC.pos[a+1],REC.pos[b+1],k),z=lerp(REC.pos[a+2],REC.pos[b+2],k);const X=x*Math.cos(rz)-y*Math.sin(rz),Y=x*Math.sin(rz)+y*Math.cos(rz);return V(X*Math.cos(rot)+z*Math.sin(rot),Y,-X*Math.sin(rot)+z*Math.cos(rot)).multiplyScalar(scale).add(off)}
// ---------- dark studio backdrop + dust
export function backdrop(c1,c2){const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{a:{value:new THREE.Color(...c1)},b:{value:new THREE.Color(...c2)},k:{value:1}},vertexShader:`varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
 fragmentShader:`uniform vec3 a,b;uniform float k;varying vec3 d;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}float n(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
 void main(){vec3 q=normalize(d);float v=n(q*2.3)*.6+n(q*5.1+3.)*.3;v=smoothstep(.25,.85,v+q.y*.12);gl_FragColor=vec4(mix(a,b,v)*k,1.);}`});
 const s=new THREE.Mesh(new THREE.IcosahedronGeometry(50,3),m);s.renderOrder=-10;s.frustumCulled=false;return s}
export function dust(glow,t,cam,n,seed,box=14,k=.10,col=[.55,.7,1]){const r=rng(seed);for(let i=0;i<n;i++){const p=V(r()*2-1,r()*2-1,r()*2-1).multiplyScalar(box);const s=r(),w=r()*6.28;p.x+=Math.sin(t*.13+w)*.8;p.y+=Math.sin(t*.1+w*2)*.8+t*.05*s;const d=p.distanceTo(cam.position);if(d<2.5)continue;glow.add(p,.03+.05*s,col,k*(.4+.6*Math.sin(t*.7+w)**2))}}
