"use strict";
// Dresses a Yeep. Every piece was drawn on its own together with how far each pixel is from the camera, so any outfit can be put together here and still layer like the 3D model.
// OUTFITS counts the same rows, in the same order, as the go-deep-outfits sheet.
window.YEEP=(()=>{
const W=280,H=392,BODY=11,HEAD=[0,1,2,3,4,5,6,7,8],OVER=[0,10,11,12,13],UNDER=[0,14,15,16],ARMS=[[],[17],[18],[20],[17,20],[18,20],[19]],PANTS=[0,22,23],OUTFITS=9*2*5*4*7*2*3;
// three sets of drawings: towards you, sideways and from behind
const art=[],wait=[],done={},queue=[[],[],[]];
const pic=u=>new Promise((ok,no)=>{const i=new Image;i.onload=()=>ok(i);i.onerror=no;i.src=u});
const load=(v=0)=>wait[v]||=Promise.all([pic(`d/yeep${v}.webp`),pic(`d/yeep${v}-depth.webp`)]).then(L=>{art[v]=L.map(i=>{const c=document.createElement('canvas');c.width=i.naturalWidth;c.height=i.naturalHeight;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(i,0,0);return x});queue[v].splice(0).forEach(f=>f())}).catch(()=>{wait[v]=null});
// row 1 to 15120 of the sheet, as piece numbers
function outfit(row){let n=row-1;const take=k=>{const r=n%k;n=(n-r)/k;return r},pants=PANTS[take(3)],low=take(2),arms=ARMS[take(7)],under=UNDER[take(4)],over=OVER[take(5)],neck=take(2),head=HEAD[take(9)];return [head,neck&&9,over,under,...arms,low&&21,pants].filter(Boolean)}
function draw(art,body,row){const parts=[0,...outfit(row)],cut=(x,i)=>x.getImageData(i%10*W,Math.floor(i/10)*H,W,H).data,C=parts.map(p=>cut(art[0],p?BODY+p-1:body)),D=parts.map(p=>cut(art[1],p)),LIFT=parts.map((p,k)=>p>9&&p<14?70:p>16&&p<20?60:k*.5), // outer clothes stay on top of the ones under them
 c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),out=x.createImageData(W,H),o=out.data,near=new Float32Array(W*H).fill(1e5);
 for(let i=0;i<W*H*4;i+=4){const L=[];for(let k=0;k<parts.length;k++)if(C[k][i+3]){const d=D[k][i]*16+(D[k][i+1]>>4)||5000;L.push([d-LIFT[k],k])}if(!L.length)continue;L.sort((a,b)=>b[0]-a[0]);for(const [d,k] of L)if(C[k][i+3]>127)near[i>>2]=d;
  let r=0,g=0,b=0,a=0;for(const [,k] of L){const s=C[k][i+3]/255,t=1-s;r=C[k][i]*s+r*t;g=C[k][i+1]*s+g*t;b=C[k][i+2]*s+b*t;a=s+a*t}o[i]=r/a;o[i+1]=g/a;o[i+2]=b/a;o[i+3]=a*255}
 // whatever sits in front, above all from the top left, throws a soft shadow on what is behind it: hats on faces, jackets on arms
 const S=[[-3,-4],[-6,-9],[0,-7],[-9,-3],[-2,-13],[4,-5],[-5,2],[5,2]];for(let y=0;y<H;y++)for(let X=0;X<W;X++){const i=y*W+X;if(!o[i*4+3])continue;let k=0;for(const [a,b] of S){const u=X+a,w=y+b;if(u<0||w<0||u>=W)continue;const g=near[i]-near[w*W+u];if(g>14)k+=Math.min(1,(g-14)/45)*Math.max(0,1-Math.max(0,g-330)/330)}k=1-.5*Math.min(1,k/5);o[i*4]*=k;o[i*4+1]*=k*.97;o[i*4+2]*=k}
 x.putImageData(out,0,0);
 // dark outline
 const e=document.createElement('canvas');e.width=W;e.height=H;const z=e.getContext('2d');for(let t=0;t<16;t++)z.drawImage(c,Math.cos(t*Math.PI/8)*2.6,Math.sin(t*Math.PI/8)*2.6);z.globalCompositeOperation='source-in';z.fillStyle='#1c0b26';z.fillRect(0,0,W,H);z.globalCompositeOperation='source-over';z.drawImage(c,0,0);return e.toDataURL()}
// the same words always give the same number, so everyone in a room sees the same outfits
const roll=(s,n)=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822519);h^=h>>>13;h=Math.imul(h,3266489917);h^=h>>>16;return (h>>>0)%n};
const NONE='data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==';
function img(seed,n,v=0,cls=''){const body=(roll(seed+':body',BODY)+(n-1)*(1+roll(seed+':step',BODY-1)))%BODY,row=1+roll(seed+':'+n,OUTFITS),key=body+'.'+row+'.'+v;
 if(art[v]&&!done[key])done[key]=draw(art[v],body,row);if(!done[key]){load(v);queue[v].push(()=>{done[key]||=draw(art[v],body,row);document.querySelectorAll(`img[data-yeep="${key}"]`).forEach(e=>{e.src=done[key]})})}
 return `<img class="${cls}" src="${done[key]||NONE}" data-yeep="${key}" alt="" width="${W}" height="${H}">`}
// which colours and pieces that seat gets, for the 3D arena
function look(seed,n){const body=(roll(seed+':body',BODY)+(n-1)*(1+roll(seed+':step',BODY-1)))%BODY,row=1+roll(seed+':'+n,OUTFITS),[b,e]=COLOURS[body];return {body:b,eye:e,parts:outfit(row).map(p=>PIECES[p-1])}}
const COLOURS=[['blue','yellow'],['pink','purple'],['peach','darkBlue'],['purple','green'],['lightBlue','lightBrown'],['brown','yellow'],['grey','lightBlue'],['mint','brown'],['darkGreen','lightBrown'],['red','yellow'],['darkBlue','lightBlue']];
const PIECES='minerHat mineCaptainHat hipsterHat OGAviatorHead hairM0 hairF0 hairM1 hairF1 OGAviatorNeck minerChestOver mineCaptainChestOver burlapSackChestOver hipsterJacketBody minerChestUnder mineCaptainChestUnder hipsterShirtBody minerArms mineCaptainArms burlapSackArms hipsterJacketSleeves hipsterShirtSleeves mineCaptainPants hipsterPants'.split(' ');
return {img,load,outfit,roll,look,OUTFITS}})();
