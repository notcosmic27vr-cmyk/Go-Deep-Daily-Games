// The home page backdrop, after the game's main menu: teal void, a wall of drifting blocks, a rippling grid and star lines.
// Drawn live so it stays sharp on any screen.
(()=>{const c=document.createElement('canvas'),x=c.getContext('2d'),still=matchMedia('(prefers-reduced-motion: reduce)');c.id='menubg';c.setAttribute('aria-hidden','true');document.body.prepend(c);
let W=0,H=0,blocks=[],stars=[],sparks=[],seed=7,last=0;
const rnd=(a=1,b=0)=>(seed=(seed*16807)%2147483647)/2147483647*(a-b)+b;
function size(){const d=Math.min(devicePixelRatio||1,2),w=c.clientWidth,h=c.clientHeight;if(!w||(w===W&&Math.abs(h-H)<120&&c.width===Math.round(w*d)))return;W=w;H=h;c.width=W*d;c.height=H*d;x.setTransform(d,0,0,d,0,0);seed=7;
 blocks=Array.from({length:Math.round(W/7)+60},()=>{const s=rnd(90,16);return {s,x:rnd(W+s,-s),y:H*(.2+rnd(.22)+rnd(.22)),a:rnd(.3,.1),g:rnd(108,70)|0,p:rnd(6.3),v:rnd(7,2)}});
 stars=Array.from({length:Math.max(5,W/190|0)},()=>{const p=[[rnd(W),rnd(H*.3)]];for(let i=rnd(4,1)|0;i>0;i--){const q=p[p.length-1];p.push([q[0]+rnd(90,-90),q[1]+rnd(55,-55)])}return {p,v:rnd(6,2),ph:rnd(6.3)}});
 sparks=Array.from({length:7},()=>({x:rnd(W),y:H*rnd(.92,.62),v:rnd(70,28),l:rnd(30,12)}))}
function draw(t){const hz=H*.58;
 const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#0c3842');g.addColorStop(.45,'#18222a');g.addColorStop(.62,'#1a1f24');g.addColorStop(1,'#204048');x.fillStyle=g;x.fillRect(0,0,W,H);
 for(const b of blocks){const X=(b.x+t*b.v*.6+b.s)%(W+b.s*2)-b.s,Y=b.y+Math.sin(t*.5+b.p)*7;x.fillStyle=`rgba(30,${b.g},${b.g+14},${b.a})`;x.beginPath();x.roundRect(X,Y,b.s,b.s,b.s/6);x.fill()}
 const gx=W*.42,gy=H*.86,r=Math.max(W*.28,220),glow=x.createRadialGradient(gx,gy,0,gx,gy,r);glow.addColorStop(0,'rgba(60,165,185,.34)');glow.addColorStop(1,'rgba(60,165,185,0)');x.fillStyle=glow;x.fillRect(0,0,W,H);
 const span=Math.max(W,700),pt=(u,v)=>[W/2+u/v*span*.55,hz+(H-hz)*1.25/v+(Math.sin(u*2.2+v*1.7-t*1.3)*7+Math.sin(u*.9-v*2.6+t*.8)*6)/v];
 const line=(pts,a)=>{x.strokeStyle=`rgba(96,176,192,${a})`;x.beginPath();pts.forEach((p,i)=>x[i?'lineTo':'moveTo'](...p));x.stroke()};
 x.lineWidth=1;
 for(let k=-36;k<=36;k++)line(Array.from({length:30},(_,j)=>pt(k*.3,1+j*j*.012+j*.16)),.24);
 for(let k=0;k<34;k++){const v=1+k*.2+k*k*.004,reach=Math.min(11,v*W/span*.95+.5);line(Array.from({length:61},(_,i)=>pt(reach*(i/30-1),v)),Math.max(.05,.34-k*.009))}
 for(const s of stars){const dx=Math.sin(t/s.v+s.ph)*16,dy=Math.cos(t/s.v*.8+s.ph)*9,p=s.p.map(q=>[q[0]+dx,q[1]+dy]);x.lineWidth=1.2;line(p,.45);x.fillStyle=`rgba(195,238,248,${.6+.3*Math.sin(t*1.7+s.ph)})`;for(const q of p){x.beginPath();x.arc(q[0],q[1],2.4,0,7);x.fill()}}
 x.lineWidth=2;for(const s of sparks){const X=(s.x+t*s.v)%(W+80)-40,Y=s.y+X*.08-20;const tr=x.createLinearGradient(X-s.l,0,X,0);tr.addColorStop(0,'rgba(255,140,70,0)');tr.addColorStop(1,'rgba(255,160,90,.8)');x.strokeStyle=tr;x.beginPath();x.moveTo(X-s.l,Y-s.l*.08);x.lineTo(X,Y);x.stroke()}}
function frame(now){requestAnimationFrame(frame);if(document.hidden||document.body.dataset.view!=='home'||now-last<33)return;last=now;size();if(W)draw(still.matches?3:now/1000)}
requestAnimationFrame(frame)})();
