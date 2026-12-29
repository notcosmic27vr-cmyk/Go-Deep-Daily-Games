"use strict";
// The Boomshroom Party clearing in real 3D: ground, mushrooms, players and the boomshroom are all models that cast shadows.
// The camera matches party.js (CAM), so names and speech bubbles stay where they were. Without WebGL the flat picture stays.
window.A3D=(()=>{
let ready=null,failed=false,R,meta,cave,sc,cam,holder=null,players={},ball,ballAt=null,from=null,moved=0,raf=0,last=0;
const geos={};
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
const bytes=u=>fetch(u).then(r=>{if(!r.ok)throw Error(u);return r.arrayBuffer()});
const load=()=>ready||=(async()=>{await script('d/3d/three.min.js');meta=await(await fetch('d/3d/meta.json')).json();cave=await bytes('d/3d/cave.bin');
 const c=document.createElement('canvas');c.className='gl';c.setAttribute('aria-hidden','true');R=new THREE.WebGLRenderer({canvas:c,antialias:true,powerPreference:'high-performance'});R.outputEncoding=THREE.sRGBEncoding;R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFSoftShadowMap})().catch(e=>{failed=true;ready=null;throw e});
const lin=h=>new THREE.Color(h).convertSRGBToLinear();
function geometry(pos,col,ix){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('color',new THREE.BufferAttribute(col,3));if(ix)g.setIndex(new THREE.BufferAttribute(ix,1));g.computeVertexNormals();return g}
/* scenery: n x 3 int16 positions then n x 3 byte colours, three vertices to a face */
function prop(name){if(geos[name])return geos[name];const m=meta.cave[name],q=new Int16Array(cave,m.o,m.n*3),k=new Uint8Array(cave,m.o+m.n*6,m.n*3),pos=new Float32Array(m.n*3),col=new Float32Array(m.n*3);
 for(let i=0;i<m.n*3;i++){pos[i]=q[i]/32767*m.s;col[i]=Math.pow(Math.pow(k[i]/255,.85),2.2)}return geos[name]=geometry(pos,col)}
const picture=src=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=src});
// gives a drawing the light of this clearing: its colour, shade towards the ground and the mushrooms' glow along the edges
function lit(img,seed){const [ground,,g1,g2]=LOOKS[seed%6],W=img.width,H=img.height,canvas=()=>{const c=document.createElement('canvas');c.width=W;c.height=H;return c},out=canvas(),x=out.getContext('2d'),over=(mode,fill)=>{x.globalCompositeOperation=mode;x.fillStyle=fill;x.fillRect(0,0,W,H)};
 x.drawImage(img,0,0);over('multiply','#d9c6e6');over('soft-light',ground);x.globalCompositeOperation='destination-in';x.drawImage(img,0,0);
 const g=x.createLinearGradient(0,H*.45,0,H*.94);g.addColorStop(0,ground+'00');g.addColorStop(1,ground+'b0');over('source-atop',g);
 for(const [colour,dx] of [[g1,5],[g2,-5]]){const e=canvas(),y=e.getContext('2d');y.drawImage(img,0,0);y.globalCompositeOperation='source-in';y.fillStyle=colour;y.fillRect(0,0,W,H);y.globalCompositeOperation='destination-out';y.drawImage(img,dx,4);x.globalCompositeOperation='source-atop';x.globalAlpha=.6;x.drawImage(e,0,0);x.globalAlpha=1}
 return out}
let blobTex;function blob(){if(!blobTex){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,6,64,64,62);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(.55,'rgba(0,0,0,.42)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,128,128);blobTex=new THREE.CanvasTexture(c)}
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:blobTex,transparent:true,depthWrite:false}));m.rotation.x=-Math.PI/2;m.position.y=.02;m.renderOrder=1;return m}
const rng=s=>()=>(s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296;
// six looks: ground, ground speckle, glow
const LOOKS=[['#3a2860','#6a2a6c','#ff5ac8','#6a6cff'],['#2f3562','#3f5f8a','#5ad8ff','#c05aff'],['#4a2450','#80304f','#ff7a5a','#ff4ab8'],['#2c3b55','#2f6b5c','#54ffc0','#6a9cff'],['#382a5c','#5b3a8c','#b07aff','#ff5ac8'],['#40304c','#7a4a3a','#ffb04a','#ff5a8a']];
function world(n){const [ground,speck,g1,g2]=LOOKS[n%6],r=rng(91+n*7919);sc=new THREE.Scene();const bg=lin('#1b0c2e');sc.background=bg;sc.fog=new THREE.Fog(bg,36,66);
 // one smooth piece of ground, flat where people stand and rolling up into cave walls further out
 const hash=(i,j)=>{const k=Math.sin(i*127.1+j*311.7+n*74.7)*43758.5453;return k-Math.floor(k)},ease=u=>u*u*(3-2*u),mix=(a,b,u)=>a+(b-a)*u;
 const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),u=ease(x-i),w=ease(z-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),w)},near=u=>ease(Math.max(0,Math.min(1,u)));
 const top=(x,z)=>{const d=Math.hypot(x/1.35,z+1);let h=near((d-11)/9)*(2.5+noise(x/5,z/5)*6+noise(x/2.1,z/2.1)*1.6);if(z>3)h*=1-near((z-3)/4)*near((19-Math.abs(x))/6);return h+near((-15-z)/10)*7};
 const land=new THREE.PlaneGeometry(96,60,192,120).rotateX(-Math.PI/2).translate(0,0,-13),at=land.attributes.position,tint=new Float32Array(at.count*3),a=lin(ground),b=lin(speck),t=new THREE.Color();
 for(let i=0;i<at.count;i++){const x=at.getX(i),z=at.getZ(i);at.setY(i,top(x,z));t.copy(a).lerp(b,near((noise(x/3.4,z/3.4)-.45)*2.6)*.65).multiplyScalar(.86+noise(x/1.3,z/1.3)*.2+noise(x*2.5,z*2.5)*.08);tint.set([t.r,t.g,t.b],i*3)}
 land.setAttribute('color',new THREE.BufferAttribute(tint,3));land.computeVertexNormals();const floor=new THREE.Mesh(land,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95}));floor.receiveShadow=floor.castShadow=true;sc.add(floor);
 // rounded boulders in place of the square rocks
 const stone=new THREE.MeshStandardMaterial({color:lin('#241a3a'),roughness:.9}),boulder=()=>{const g=new THREE.SphereGeometry(.5,24,16),q=g.attributes.position,k=r()*9;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),s=1+.16*Math.sin(x*7+k)*Math.sin(y*6+k*2)+.12*Math.sin(z*9+k*3);q.setXYZ(i,x*s,y*s*.72,z*s)}g.computeVertexNormals();return g};
 const stuff=new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.8,side:THREE.DoubleSide}),lit=stuff.clone();lit.emissive=new THREE.Color(g1);lit.emissiveIntensity=.07;
 const tuft=new THREE.CircleGeometry(.16,5).rotateX(-Math.PI/2),glow=[g1,g2].map(c=>new THREE.MeshBasicMaterial({color:lin(c),transparent:true,opacity:.55}));
 const put=(name,x,z,w)=>{const rock=name==='rock',m=new THREE.Mesh(rock?boulder():prop(name),rock?stone:lit);m.scale.setScalar(rock?w*1.15:w/meta.cave[name].w);m.position.set(x,top(x,z)+(rock?w*.2:-.05),z);m.rotation.y=r()*6.28;m.castShadow=m.receiveShadow=true;sc.add(m)};
 [['big',-17,-16,13],['big',19,-17,15],['tall',-12,-9,6.5],['tall',12.5,-10,7],['flat',-7,-13,8],['flat',7.5,-14,9],['tall',0,-22,7],['flat',-22,-6,9],['flat',23,-7,9],['tall',-17,2,5],['tall',18,1,5.5],['big',-31,-14,14],['big',32,-12,13]].forEach(p=>put(p[0],p[1]+(r()-.5)*2,p[2]+(r()-.5)*2,p[3]*(.85+r()*.3)));
 for(let i=0;i<60;i++){const an=r()*6.28,d=10.5+r()*11,x=Math.cos(an)*d*1.35,z=Math.sin(an)*d-1;if(z>4&&Math.abs(x)<13)continue;const k=r();put(k<.4?'round':k<.75?'point':'rock',x,z,1+r()*1.5)}
 for(let i=0;i<40;i++){const an=i/40*6.28+r()*.1,x=Math.cos(an)*13.2*(tall()?.62:1),z=Math.sin(an)*7.8-.6;if(z>5)continue;put(r()<.72?'rock':r()<.5?'round':'point',x,z,.55+r()*.7)}
 for(let i=0;i<90;i++){const x=(r()-.5)*30,z=(r()-.5)*20-2;const m=new THREE.Mesh(tuft,glow[r()<.5?0:1]);m.position.set(x,top(x,z)+.03,z);m.scale.setScalar(.4+r()*.9);m.rotation.y=r()*6;sc.add(m)}
 for(const [x,z] of [[-4.5,-9.5],[5,-10],[-11,-3],[11.5,-2],[-9.5,4.5],[10,4.5]])put(r()<.5?'round':'point',x+(r()-.5)*2,z+(r()-.5),.9+r()*.6);
 sc.add(new THREE.HemisphereLight(lin('#b9b0ff'),lin('#3a1440'),.92));
 const sun=new THREE.DirectionalLight(lin('#fff0dc'),1.15);sun.position.set(-11,22,13);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-24,right:24,top:22,bottom:-22,near:4,far:64});sun.shadow.bias=-.0006;sun.shadow.normalBias=.04;sun.shadow.radius=3;sc.add(sun);
 for(const [x,y,z,c,p,d] of [[-12,4,-8,g1,2.2,20],[13,4,-9,g2,2.2,20],[0,6,-17,g1,1.6,22]]){const l=new THREE.PointLight(lin(c),p,d,2);l.position.set(x,y,z);sc.add(l)}
 ball=new THREE.Group();const m=new THREE.Mesh(prop('ball'),new THREE.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:.55,emissive:lin('#ff2a40'),emissiveIntensity:.08,side:THREE.DoubleSide}));m.scale.setScalar(2.1/meta.cave.ball.w);m.castShadow=true;const sh=blob();sh.scale.set(3,2.4,1);ball.add(m,sh);ball.userData={m,sh};sc.add(ball)}
const tall=()=>matchMedia('(max-aspect-ratio:13/10)').matches;
const CAMS=[{p:37,f:28.4,s:.075},{p:49,f:45,s:.05}];
let sized='';
function size(){const w=holder.clientWidth,h=holder.clientHeight,i=tall()?1:0,key=w+'x'+h+'x'+i;if(key===sized||!w||!h)return;sized=key;const c=CAMS[i],p=c.p*Math.PI/180;
 R.setPixelRatio(Math.min(devicePixelRatio||1,1.6));R.setSize(w,h,false);cam=new THREE.PerspectiveCamera(c.f,w/h,1,140);cam.position.set(0,30*Math.sin(p),30*Math.cos(p));cam.lookAt(0,0,0);cam.setViewOffset(w,h,0,-c.s*h,w,h);
 for(const y of Object.values(players))stand(y)}
function stand(y){const i=tall()?1:0,[x,z]=y.at[i],many=y.many?(i?.68:.77):1;y.g.position.set(x,0,z);y.g.scale.setScalar(1.12*many);y.sh.position.set(x,.02,z);y.sh.scale.set(2.5*many,2*many,1);
 if(cam)y.g.quaternion.copy(cam.quaternion)}
let slow=0;
function frame(now){raf=requestAnimationFrame(frame);if(!holder?.isConnected){stop();return}if(now-last<(window.A3DMS||32)||document.hidden)return;if(last&&!window.A3DMS){slow=now-last>70?slow+1:Math.max(0,slow-1);if(slow===45){R.setPixelRatio(1);R.shadowMap.type=THREE.PCFShadowMap;sc.traverse(o=>{if(o.material)o.material.needsUpdate=true})}}last=now;size();if(!cam)return;const t=now/1000,still=matchMedia('(prefers-reduced-motion:reduce)').matches;
 for(const y of Object.values(players)){const hop=still?0:y.hot?Math.abs(Math.sin(t*7.4))*.28:0,breathe=still?0:Math.sin(t*2.4+y.k)*.012;y.g.position.y=.12+hop;y.body.scale.y=1+breathe}
 if(ballAt){const u=Math.min(1,(now-moved)/550),e=u*u*(3-2*u),x=from[0]+(ballAt.x-from[0])*e,z=from[1]+(ballAt.z-from[1])*e,{m,sh}=ball.userData,live=ballAt.live&&!still;
  ball.position.set(x,0,z);m.position.y=.15+Math.sin(Math.PI*e)*(u<1?2.4:0)+(live?Math.abs(Math.sin(t*5))*.18:0);m.scale.setScalar(2.1/meta.cave.ball.w*(live?1+Math.sin(t*12)*.05:1));m.rotation.y=live?Math.sin(t*3)*.3:.4}
 R.render(sc,cam)}
function stop(){cancelAnimationFrame(raf);raf=0}
let job=0;
async function mount(ring,seed,list){if(failed)return;const mine=++job;
 // each seat already has its drawing: which one, and whether it is mirrored
 const seats=list.map(p=>{const el=ring.querySelector(`[data-seat="${p.name}"]`);return {key:el.querySelector('img.body').dataset.yeep,flip:el.classList.contains('flip')}});
 let pics;try{await load();pics=await Promise.all(seats.map(q=>YEEP.drawn(q.key).then(picture)))}catch(e){return}
 if(mine!==job||!ring.isConnected)return;stop();if(sc){const keep=new Set(Object.values(geos));sc.traverse(o=>{if(o.geometry&&!keep.has(o.geometry))o.geometry.dispose();o.material?.map?.dispose();o.material?.dispose();o.shadow?.map?.dispose()})}world(seed);players={};sized='';cam=null;
 list.forEach((p,k)=>{const map=new THREE.CanvasTexture(lit(pics[k],seed));map.encoding=THREE.sRGBEncoding;map.anisotropy=4;
  const g=new THREE.Group(),body=new THREE.Group(),mat=new THREE.MeshBasicMaterial({map,alphaTest:.5,side:THREE.DoubleSide});
  // a 280x392 drawing, 100 pixels to a unit, standing on row 365
  const card=new THREE.Mesh(new THREE.PlaneGeometry(2.8,3.92),mat);card.position.y=1.52;card.scale.x=seats[k].flip?-1:1;card.castShadow=true;card.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map,alphaTest:.5,side:THREE.DoubleSide});
  const sh=blob();body.add(card);g.add(body);sc.add(g,sh);const y=players[p.name]={g,body,sh,mat,at:p.at,many:list.length>6,k:k*1.9};stand(y)});
 holder=ring.querySelector('.world');holder.prepend(R.domElement);ring.classList.add('three');frame(performance.now())}
function state(name,s){const y=players[name];if(!y)return;y.hot=s.hot;y.mat.color.setScalar(s.out?.22:s.away?.5:1)}
function throwTo(x,z,live){const now=performance.now(),cur=ballAt?[ball?.position.x??x,ball?.position.z??z]:[x,z];if(ballAt&&ballAt.x===x&&ballAt.z===z){ballAt.live=live;return}from=cur;ballAt={x,z,live};moved=now}
return {mount,state,ball:throwTo,stop(){job++;stop();ballAt=null;holder=null}}})();
