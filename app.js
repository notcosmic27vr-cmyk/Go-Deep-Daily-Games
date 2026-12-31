"use strict";
// Go Deep Daily: the daily games and the friends board
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const file=p=>p;
const img=(i,c)=>`<img ${c?`class="${c}"`:""} src="i/${i}" alt="" width="480" height="480">`;
const HARD=!!window.HARD;
const SITE='https://notcosmic27vr-cmyk.github.io/Go-Deep-Daily-Games/';
const GAMES={
 riddle:{n:'Riddle',sub:'Five clues',max:5,ic:'Small Chest',how:'What am I? Every wrong guess shows another clue. Fewer clues means more points.'},
 crafting:{n:'Crafting',sub:'What does it make?',max:5,ic:'Crafting Table Tier 3',how:'Name what this recipe makes. Some squares are hidden, and every wrong guess uncovers more.'},
 outline:{n:'Outline',sub:'Name the shape',max:5,ic:'Bow',how:'Name the item from its outline. Every wrong guess gives a hint.'},
 item:{n:'Item',sub:'Compare details',max:8,ic:'34268040.webp',how:'Guess any item. Each guess shows how close its details are to today’s item.'},
 recipe:{n:'Rebuild',sub:'Rebuild the grid',max:6,ic:'2',how:'Something is crafted in this shape. Pick a material, tap or drag across the squares, then check. Squares can be empty.'},
 picture:{n:'Picture',sub:'Name the pixels',max:6,ic:'3',how:'Name the item in the picture. It gets sharper after every wrong guess.'},
 sound:{n:'Sound',sub:'Name the noise',max:5,ic:'4',how:'What makes this sound in the game? Every wrong guess unlocks another clue.'},
 zoom:{n:'Zoom',sub:'Very close up',max:5,ic:'',how:'Name the item. At first all you get is a colour, and every wrong guess zooms out.'},
 number:{n:'Guess the Number',sub:'Higher or lower',max:6,ic:'',how:'Guess the number. Every miss tells you to go higher or lower.'},
 scratch:{n:'From Scratch',sub:'Raw materials',max:10,ic:'',how:'You are making one from scratch at the crafting table, crafting every part that can be crafted. How much of the material do you need? The fewer guesses, the more points.'},
 rush:{n:'Craft Rush',sub:'60 seconds',max:10,ic:'',how:'Build as many recipes as you can in 60 seconds. A recipe counts the moment it is on the table. Each one is 10 points, up to 100.'}};
const icOf=n=>(ITEMS.find(x=>x.n===n)||ITEMS[0]).i;
GAMES.zoom.ic=icOf('Torch');GAMES.number.ic=icOf('Iron Sword');GAMES.scratch.ic=icOf('Iron Ingot');GAMES.rush.ic=icOf('Stone Pickaxe');
for(const g of ['riddle','crafting','outline'])GAMES[g].ic=icOf(GAMES[g].ic);GAMES.item.ic=icOf('Iron Pickaxe');GAMES.recipe.ic=icOf('Crafting Table Tier 2');GAMES.picture.ic=icOf('Lantern');GAMES.sound.ic=icOf('Explosive Grenade');
// hard versions: every recipe, fewer guesses, no hints, random puzzles that are never scored
if(HARD)for(const [g,n] of Object.entries({riddle:3,crafting:3,outline:3,item:6,recipe:5,picture:4,sound:3,zoom:3,number:4,scratch:7}))GAMES[g].max=n;
// Make it: hard mode only. You get the item and build its recipe
if(HARD)GAMES.make={n:'Make it',sub:'Build the recipe',max:4,ic:icOf('Crafting Table Tier 4'),how:'Build the recipe for this item. Tap or hold and drag across the table. It can sit anywhere on it.'};
// Connections: hard mode only. Each guess is four items, and four wrong ones ends it
if(HARD)GAMES.links={n:'Connections',sub:'Find the groups',max:4,ic:icOf('Lantern'),how:'Find four groups of four items that belong together. Many seem to fit more than one group, but only one split works.'};
if(HARD)GAMES.order={n:'Order',sub:'Lowest to highest',max:3,ic:icOf('Iron Ingot'),how:'Tap the items in the order asked, then check. Green ones are in the right place.'};
const ORDER=Object.keys(GAMES),LIST={item:ITEMS,recipe:RECIPES,sound:SOUNDS,picture:ITEMS,riddle:ITEMS.filter(x=>x.c.length===5),crafting:RECIPES,outline:ITEMS,zoom:ITEMS,number:NUMS,scratch:HARD?DEEP_ALL:DEEP};
// Craft Rush takes 45 seconds in hard mode. Its list marks the start with + and the end with *
const SECS=HARD?45:60,made1=l=>l.filter(x=>x!=='+'&&x!=='*').length;
if(HARD)GAMES.rush.how=GAMES.rush.how.replace('60',SECS);
// the number that goes on the score: how many guesses it took. For Craft Rush, more recipes means a lower number
const scoreN=(g,l)=>g!=='rush'?l.length:made1(l)?GAMES.rush.max+1-Math.min(made1(l),GAMES.rush.max):GAMES.rush.max;
// tokens are only asked about in hard mode. Days before FRESH keep what they had
const normal=x=>HARD||!x.n.startsWith('Merit Token');
const rushList=(sd,all)=>({n:'Craft Rush',seq:shuf(RECIPES.length,sd).map(i=>RECIPES[i]).filter(x=>all||normal(x))});
if(HARD)LIST.make=RECIPES;
// lists as they were before day index 3, when sounds, riddle clues and recipes were added
const FRESH=3,EARLY={sound:SOUNDS.filter(x=>!x.late),riddle:LIST.riddle.filter(x=>!x.late),recipe:RECIPES.filter(x=>!x.late),crafting:RECIPES.filter(x=>!x.late),number:NUMS.filter(x=>!x.late)};
// Outline on the normal site takes only items with a shape of their own; tokens, ingots and other look-alikes are for hard mode.
// Day 2 (Dec 30) used every item, so it keeps that list and its answer stays put
const OWN_SHAPE=ITEMS.filter(x=>x.h),
// items whose outlines can't be told apart
TWINS=[['Iron Ingot','Lead Ingot','Bronze Ingot'],['Stone','Iron Nugget'],['Supply Crate Key','Bear Crate Key'],['Merit Token Tier 1','Merit Token Tier 2','Merit Token Tier 3','Merit Token Tier 4','Merit Token Tier 5'],['Copper Ore','Lead Ore'],['Iron Single Door','Stone Single Door'],['Iron Double Door','Stone Double Door']],
twin=(x,y)=>x!==y&&TWINS.some(t=>t.includes(x)&&t.includes(y));
if(!HARD)LIST.outline=OWN_SHAPE;

// one shuffled run through each list, then a fresh shuffle
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(n,seed)=>{const r=rnd(seed),a=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clash=(a,b)=>a.includes(b)||b.includes(a);
// worked out day by day from the start. From FRESH on, each game deals its whole list before anything comes back
const memo={},order=(n,sd)=>memo[n+','+sd]||=shuf(n,sd),used={},past={},deck={},deals={};let made=[];
function answers(d){for(let t=made.length;t<=d;t++){const out={},seen=[];['item','recipe','sound','picture','riddle','crafting','outline','zoom','number','scratch'].forEach((g,i)=>{const u=used[g]||=[],had=past[g]||=new Set,free=x=>!seen.some(s=>clash(s,x.n));let a;
if(t<FRESH){const L=g==='outline'?(t<2?OWN_SHAPE:ITEMS):EARLY[g]||LIST[g];let k=t;do{a=L[order(L.length,SEED+i*101+Math.floor(k/L.length)*7919)[k%L.length]];k+=997}while(!free(a)||u.includes(a.n));had.add(a.n)}
else{const L=LIST[g].filter(normal),deal=()=>order(L.length,SEED+i*101+(deals[g]=(deals[g]||0)+1)*104729).map(n=>L[n]);let D=deck[g]||=deal().filter(x=>!had.has(x.n));if(!D.length)D=deck[g]=deal();
a=D.find(x=>free(x)&&!u.includes(x.n));if(!a){D.push(...deal().filter(x=>!D.includes(x)));a=D.find(x=>free(x)&&!u.includes(x.n))}D.splice(D.indexOf(a),1)}
out[g]=a;seen.push(a.n);u.push(a.n);if(u.length>12)u.shift()});out.rush=rushList(SEED+t*7919+77,t<FRESH);made.push(out)}return made[d]}
// a new day starts at 12am Eastern for everyone, summer time included
const nyHour=t=>+new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',hourCycle:'h23'}).format(t);
const resetAt=n=>{const t=Date.UTC(2026,11,28+n,4);return nyHour(t)===0?t:t+36e5};
const dayNo=()=>{const now=Date.now();let n=Math.floor((now-resetAt(0))/864e5);if(resetAt(n+1)<=now)n++;else if(resetAt(n)>now)n--;return Math.max(0,n)};

// practice goes through the whole list before anything comes back, remembered on this device
let dealt={};try{dealt=JSON.parse(localStorage.getItem(HARD?'gd-prac-hard':'gd-prac'))||{}}catch(e){}
function deal(g){if(g==='links')return LINKS();if(g==='order')return ORDERING();if(g==='rush')return rushList(1+Math.floor(Math.random()*1e9));let L=LIST[g].filter(x=>HARD||x.n!==ANS[g].n&&normal(x));const last=prac?.a.n;
 // in hard mode the ones you have solved stay away until you have solved them all
 if(HARD&&g!=='make'){const w=tally(g).w,l=L.filter(x=>!w.includes(x.id||x.n));if(l.length)L=l;if(L.length===1)return L[0]}if(g==='make'){let l=L.filter(x=>!madeIt().includes(x.n));if(!l.length){reset('make');l=L}const o=l.filter(x=>x.n!==last);return (o.length?o:l)[Math.floor(Math.random()*(o.length||l.length))]}let had=Array.isArray(dealt[g])?dealt[g]:[],left=L.filter(x=>!had.includes(x.id||x.n)&&x.n!==last);
 if(!left.length){had=[];left=L.filter(x=>x.n!==last)}const a=left[Math.floor(Math.random()*left.length)];dealt[g]=[...had,a.id||a.n];try{localStorage.setItem(HARD?'gd-prac-hard':'gd-prac',JSON.stringify(dealt))}catch(e){}return a}

// recipes you have made, so every one comes up until you have done them all
const madeIt=()=>{try{const l=JSON.parse(localStorage.getItem('gd-made'));return Array.isArray(l)?l.filter(n=>RECIPES.some(r=>r.n===n)):[]}catch(e){return []}},keep=l=>{try{localStorage.setItem('gd-made',JSON.stringify(l))}catch(e){}};
// ones you ran out of guesses on, until you make them
const failedIt=()=>{try{const l=JSON.parse(localStorage.getItem('gd-failed'));return Array.isArray(l)?l.filter(n=>RECIPES.some(r=>r.n===n)):[]}catch(e){return []}},keepFailed=l=>{try{localStorage.setItem('gd-failed',JSON.stringify(l))}catch(e){}};
// hard mode counters. Named answers are counted once each. Connections and Order are new every time, so every game counts
const counts=()=>{try{const c=JSON.parse(localStorage.getItem('gd-count'));return c&&typeof c==='object'?c:{}}catch(e){return {}}},endless=g=>g==='links'||g==='order'||g==='rush',
tally=g=>{const t=counts()[g];if(endless(g))return {w:num(t?.w),f:num(t?.f)};const f=Array.isArray(t?.f)?t.f:[];return {w:Array.isArray(t?.w)?t.w:[],f,x:Number.isSafeInteger(t?.x)?t.x:g==='make'?failedIt().length:f.length}};
function count(g,n,won){const c=counts(),t=tally(g);if(endless(g))t[won?'w':'f']++;else{if(!won)t.x++;t.f=t.f.filter(x=>x!==n);if(!t.w.includes(n)){if(won)t.w.push(n);else t.f.push(n)}}c[g]=t;try{localStorage.setItem('gd-count',JSON.stringify(c))}catch(e){}}
const RESET=g=>` <button type="button" class="reset" data-reset="${g}">Reset</button>`;
// whether solving n finishes every one of them, which happens once until a reset
function finishes(g,n){if(g==='make')return !madeIt().includes(n)&&madeIt().length+1===RECIPES.length;if(endless(g))return false;const all=new Set(LIST[g].map(x=>x.id||x.n)),w=tally(g).w;return all.has(n)&&!w.includes(n)&&w.filter(x=>all.has(x)).length+1===all.size}
function reset(g){const c=counts();delete c[g];try{localStorage.setItem('gd-count',JSON.stringify(c))}catch(e){}if(g==='make'){keep([]);keepFailed([])}}
function counter(g){if(!HARD||g==='make')return '';const t=tally(g);if(g==='rush')return `<p class="hint">Best: ${rushBest()} recipes</p>`;if(endless(g))return `<p class="hint">Solved: ${t.w} · Failed: ${t.f}${RESET(g)}</p>`;
 const all=new Set(LIST[g].map(x=>x.id||x.n)),of=l=>l.filter(n=>all.has(n)).length;return `<p class="hint">Solved: ${of(t.w)} of ${all.size} · Failed: ${of(t.f)}${RESET(g)}</p>`}
// the table is 5 by 4. A recipe can be placed anywhere on it, so it is slid to where most squares line up
const TW=5,TH=4,line=(x,a)=>{const h=a.g.length/a.w;let best;for(let dy=0;dy<=TH-h;dy++)for(let dx=0;dx<=TW-a.w;dx++){const t=Array(TW*TH).fill('');a.g.forEach((c,i)=>t[(dy+Math.floor(i/a.w))*TW+dx+i%a.w]=c);const n=t.filter((c,i)=>c&&x[i]===c).length;if(!best||n>best.n)best={t,n}}return best.t};
const worth=(g,n,won)=>won?Math.round(100*(GAMES[g].max-n+1)/GAMES[g].max):0;
const KEY=HARD?'gd-hard':'gd-puzzles';let S={day:-1,g:{},st:{}};
// saved data is only trusted once every part of it has the right shape
const NAMED=new Set([...[...ITEMS,...RECIPES,...SOUNDS].map(x=>x.n),...SOUND_EXTRA]),num=x=>Number.isSafeInteger(x)?x:0;
function tidy(s){const o={day:Number.isSafeInteger(s?.day)?s.day:-1,g:{},st:{}};for(const g of ORDER){const l=s?.g?.[g],t=s?.st?.[g];
 if(Array.isArray(l))o.g[g]=l.slice(0,g==='rush'?300:GAMES[g].max).filter(x=>g==='rush'?x==='+'||x==='*'||NAMED.has(x):g==='number'||g==='scratch'?typeof x==='string'&&/^\d{1,6}(\.\d{1,3})?$/.test(x):g==='recipe'?Array.isArray(x)&&x.length<=20&&x.every(c=>c===''||c===null||c===0||Object.hasOwn(MATS,c)):NAMED.has(x));
 if(t&&typeof t==='object')o.st[g]={p:0,w:0,s:0,b:0,l:-9,...Object.fromEntries(Object.keys(t).filter(k=>/^[a-z]$/.test(k)).map(k=>[k,num(t[k])]))}}return o}
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.g&&s.st)S=tidy(s)}catch(e){}
// keep the furthest progress from each side, so nothing is lost whichever tab or device was used last
function merge(l,r){if(!r||!r.g||!r.st)return l;const S={day:Math.max(l.day,r.day),g:{},st:{}};
 for(const s of [l,r])if(s.day===S.day)for(const g in s.g)if(Array.isArray(s.g[g])&&s.g[g].length>(S.g[g]||[]).length)S.g[g]=s.g[g];
 for(const s of [l,r])for(const g in s.st){const a=S.st[g],b=s.st[g];if(!a||b.p>a.p||(b.p===a.p&&b.l>a.l))S.st[g]={...b,b:Math.max(b.b,a?.b||0)};else a.b=Math.max(a.b,b.b)}return S}
// another tab may have saved since, so its games are taken in first
const save=fresh=>{try{if(!fresh)S=merge(S,tidy(JSON.parse(localStorage.getItem(KEY)||'null')));localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}window.ACCT?.touch()};
addEventListener('storage',e=>{if(e.key!==KEY||!e.newValue)return;let n;try{n=tidy(JSON.parse(e.newValue))}catch(x){return}const was=cur&&!prac?JSON.stringify(S.g[cur]||[]):'';S=n.day<0?n:merge(S,n);if(prac)return;if(!cur||JSON.stringify(S.g[cur]||[])!==was)draw()});
let day,ANS,cur=null,prac=null,replay={},shown=null,paint=null,draft=null,audio=null;
function sync(){const d=dayNo();if(d!==day){day=d;ANS=answers(d);draft=null}if(S.day!==d){S.day=d;S.g={};save()}}
const ans=g=>prac&&prac.g===g?prac.a:ANS[g];
const COLOR={make:['#8a5a12','#fff','#4d3208'],riddle:['#f0c98d','#2a1703','#a97c3f'],crafting:['#a63d1e','#fff','#5e1d0b'],outline:['#1b664d','#fff','#0c3a2b'],sound:['#4b3bb4','#fff','#281d70'],item:['#c8125f','#fff','#740a37'],recipe:['#d98a1f','#231300','#855310'],picture:['#2673c2','#fff','#154373'],zoom:['#d4604f','#fff','#80342a'],number:['#86a83a','#16200a','#506522'],scratch:['#2aa6a0','#062321','#18625e'],rush:['#e8c33c','#2b2100','#8c741f'],links:['#7a3f9d','#fff','#46215c'],order:['#3f6f52','#fff','#23402f']},TOP=[...(HARD?['make','links','order']:[]),'riddle','crafting','outline','sound'];
const guesses=g=>prac&&prac.g===g?prac.list:(S.g[g]||=[]);
const right=(g,x)=>g==='make'?line(x,ans(g)).every((c,i)=>c===(x[i]||'')):g==='recipe'?x.every((c,i)=>c===ans(g).g[i]):g==='number'||g==='scratch'?hit(ans(g),x):x===ans(g).n;
// damage has fractions, so within 1 counts
const hit=(a,x)=>a.k==='dmg'?Math.abs(+x-a.v)<1:+x===a.v;
// which of the four groups a guess of four names is, and the ones found so far
const groupOf=(a,x)=>a.sets.find(s=>x.every(n=>s.items.includes(n))),found=(a,l)=>l.map(x=>groupOf(a,x)).filter(Boolean);
const state=g=>{const l=guesses(g);if(g==='rush')return l.includes('*')?(made1(l)?'won':'lost'):'';if(g==='order'){if(!l.length)return '';return l[l.length-1].every((n,i)=>n===ans(g).right[i].n)?'won':l.length>=GAMES[g].max?'lost':''}if(g==='links'){if(!l.length)return '';const n=found(ans(g),l).length;return n===4?'won':l.length-n>=4?'lost':''}return l.length&&right(g,l[l.length-1])?'won':l.length>=GAMES[g].max?'lost':''};

// a random number kept on this device, so the owner can tell that the same guest played again
const guestKey=()=>{try{let k=localStorage.getItem('gd-guest');if(!k){k=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');localStorage.setItem('gd-guest',k)}return k}catch(e){return null}};

// once someone who played as a guest signs in, the owner is told which guest they were
let claimed='';
function claimGuest(token){let k=null;try{k=localStorage.getItem('gd-guest')}catch(e){}if(!k||claimed===token||!ON)return;claimed=token;rpc('guest_signed_in',{p_token:token,p_guest:k}).catch(()=>{claimed=''})}

// a finished practice game, for the owner's channel: the result, the answer and in hard mode how far through they are
function practiced(g,won,complete){const a=ans(g);let A=me();if(HARD)try{A=JSON.parse(localStorage.getItem('gd-account'))}catch(e){} // the hard page has no sign-in of its own
 let done=null,total=null,failed=null;if(HARD){if(g==='make'){done=madeIt().length;total=RECIPES.length;failed=failedIt().length}else if(g==='links'||g==='order'){done=tally(g).w;failed=tally(g).f}else if(g!=='rush'){const all=new Set(LIST[g].map(x=>x.id||x.n)),w=tally(g).w;done=w.filter(n=>all.has(n)).length;total=all.size;failed=tally(g).f.filter(n=>all.has(n)).length}}
 const answer=g==='rush'?null:g==='number'?`${a.id}: ${a.v}`:g==='scratch'?`${a.v} ${a.m} for ${a.n}`:g==='links'?a.sets.map(x=>x.name).join(', '):g==='order'?a.right.map(x=>x.n).join(', '):a.n;
 // the guesses, and what each is marked against, for the picture under the message
 const L=guesses(g),how={l:L,a:a.n,v:a.v,k:a.k,w:g==='make'?TW:a.w,t:g==='recipe'?L.map(()=>a.g):g==='make'?L.map(x=>line(x,a)):g==='order'?a.right.map(x=>x.n):g==='links'?L.map(x=>!!groupOf(a,x)):undefined};
 rpc('practice_played',{p_game:g,p_guesses:scoreN(g,guesses(g)),p_won:won,p_token:A?.token||null,p_guest:A?.name?null:guestKey(),p_hard:HARD,p_answer:answer&&answer.replace(/[’]/g,"'").replace(/[^A-Za-z0-9 ()':,.+-]/g,' ').slice(0,200),p_done:done,p_total:total,p_failed:failed,p_fails:complete?tally(g).x:null,p_how:how}).catch(()=>{})}

function add(g,x){if(state(g))return;guesses(g).push(x);const s=state(g);
 const done=HARD&&s==='won'&&finishes(g,ans(g).id||ans(g).n);
 if(HARD&&s&&g!=='make')count(g,ans(g).id||ans(g).n,s==='won');
 if(g==='make'&&s==='lost'){const c=counts();c.make={x:tally('make').x+1};try{localStorage.setItem('gd-count',JSON.stringify(c))}catch(e){}}
 if(g==='make'&&s){const n=ans(g).n,rest=failedIt().filter(x=>x!==n);if(s==='won'){if(!madeIt().includes(n))keep([...madeIt(),n]);keepFailed(rest)}else if(!madeIt().includes(n))keepFailed([...rest,n])}
 if(!(prac&&prac.g===g)){if(s){const t=S.st[g]||={p:0,w:0,s:0,b:0,l:-9};t.p++;if(s==='won'){t.w++;t.s=t.l===day-1?t.s+1:1;t.l=day;t.b=Math.max(t.b,t.s)}else t.s=0;}save()
  // signed out players are only reported as a guest, with no name
  if(s&&ON&&!me()?.name)rpc('guest_played',{p_day:day,p_game:g,p_guesses:scoreN(g,guesses(g)),p_won:s==='won',p_guest:guestKey(),p_list:guesses(g)}).catch(()=>{})}
 else if(s&&ON)practiced(g,s==='won',done);
 if(g==='sound'&&!s){const n=guesses(g).length;if(ans(g).s[n]){draw();play(n);return}}
 draw()}

// the next game you have not finished is the big one, the rest are a list
function tiles(){if(HARD){$('tiles').innerHTML=`<div class="list">${[...TOP,...ORDER.filter(g=>!TOP.includes(g))].map(g=>`<button class="tile" data-g="${g}" style="--c:${(COLOR[g]||['#64788f'])[0]}"><u>${img(GAMES[g].ic)}</u><span><b>${GAMES[g].n}</b><span>${g==='rush'?SECS+' seconds':GAMES[g].max+' '+(g==='links'?'mistakes':g==='order'?'tries':'guesses')}</span></span><i class="open">Play</i></button>`).join('')}</div>`;return}const old=shown!==null&&shown!==day,L=[...TOP,...ORDER.filter(g=>!TOP.includes(g))].map(g=>{const p=prac;prac=old?replay[shown+g]||{g,a:answers(shown)[g],list:[]}:null;const s=state(g),l=scoreN(g,guesses(g)),on=guesses(g).length;prac=p;return {g,s,l,on,c:COLOR[g]||['#64788f','#fff','#3b4a5c']}});
 const next=L.find(x=>!x.s&&x.on)||L.find(x=>!x.s),sum=L.reduce((t,x)=>t+(x.s==='won'?worth(x.g,x.l,true):0),0),won=L.filter(x=>x.s==='won').length;
 const big=next?`<button class="tile next" data-g="${next.g}" style="--c:${next.c[0]};--i:${next.c[1]}">${img(GAMES[next.g].ic)}<span><b>${GAMES[next.g].n}</b><span>${next.on&&next.g!=='rush'?`${GAMES[next.g].max-next.on} guesses left`:GAMES[next.g].sub}</span></span><i>${next.on?'Keep going':'Play'}</i></button>`
  :`<div class="tile next done" style="--c:#1b664d;--i:#fff"><span><b>${old?'That day is done':'Done for today'}</b><span>${won} of ${L.length} solved</span></span><strong>${sum}<small> points</small></strong></div>`;
 $('tiles').innerHTML=big+`<div class="list">${L.filter(x=>x!==next).map(({g,s,l,on,c})=>`<button class="tile" data-g="${g}" style="--c:${c[0]}"><u>${img(GAMES[g].ic)}</u><span><b>${GAMES[g].n}</b><span>${g==='rush'?(s?`Made ${made1(prac?.list||S.g.rush||[])}`:GAMES[g].sub):s==='won'?`Solved in ${l}`:s?'Out of guesses':on?`${GAMES[g].max-on} guesses left`:GAMES[g].sub}</span></span><i class="${s||'open'}">${s?(s==='won'?worth(g,l,true):0):'Play'}</i></button>`).join('')}</div>`
 const n=old?shown:day;$('dayn').textContent='Day '+(n+1);
 $('past').hidden=day<1;if(day>0)$('past').innerHTML=`<h2>Time machine</h2><div><p class="lede">Missed a day? Replay it. Old days don’t count towards your streak or score.</p><div class="days">${Array.from({length:Math.min(7,day+1)},(_,i)=>day-i).map(d=>`<button class="btn" data-d="${d}" aria-pressed="${d===n}">${d===day?'Today':'Day '+(d+1)}</button>`).join('')}</div></div>`}

function ask(names,ph){return `<div class="ask"><input id="q" class="txt" type="text" placeholder="${ph}" aria-label="${ph}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="opts"><ul id="opts" role="listbox" hidden></ul><p class="msg" id="msg" role="status"></p></div>`}
const plain=s=>s.toLowerCase().replace(/[^a-z0-9]/g,''),fits=(n,t)=>{const k=plain(n);return k.includes(plain(t))||t.toLowerCase().split(/[^a-z0-9]+|(?<=[a-z])(?=\d)/).every(w=>k.includes(w))};
function wire(list){const q=$('q'),o=$('opts');if(!q)return;const g=cur,used=guesses(g);let hit=[],on=0,moved=0;
 const show=()=>{moved=0;const t=q.value.trim().toLowerCase();hit=list.filter(x=>!used.includes(x.n)&&fits(x.n,t)).sort((a,b)=>(b.n.toLowerCase().startsWith(t)-a.n.toLowerCase().startsWith(t))||a.n.localeCompare(b.n));on=0;o.innerHTML=hit.map((x,i)=>`<li role="option" data-i="${i}" class="${i?'':'on'}">${x.i&&g!=='picture'&&g!=='outline'&&g!=='zoom'?img(x.i,'ic'):''}${esc(x.n)}</li>`).join('');o.hidden=!hit.length;q.setAttribute('aria-expanded',!!hit.length);if(q.getAttribute('aria-invalid')==='true')say(`${GAMES[g].max-used.length} of ${GAMES[g].max} guesses left`)};
 const say=(t,b)=>{$('msg').textContent=t;$('msg').className='msg'+(b?' bad':'');q.setAttribute('aria-invalid',!!b)};say(`${GAMES[g].max-used.length} of ${GAMES[g].max} guesses left`);
 const go=i=>{if(!hit[i]){const v=q.value.trim(),t=list.find(x=>x.n.toLowerCase()===v.toLowerCase());say(t?`You already guessed ${t.n}.`:`“${v}” is not on the list. Pick a name from the suggestions.`,1)}else{add(g,hit[i].n);$('q')?.focus({preventScroll:true})}};
 q.oninput=show;q.onclick=show;q.onblur=()=>setTimeout(()=>{o.hidden=true},150);
 q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(o.hidden){show();moved=1;return}moved=1;on=(on+(e.key==='ArrowDown'?1:-1)+hit.length)%hit.length;[...o.children].forEach((l,i)=>{l.classList.toggle('on',i===on);if(i===on)l.scrollIntoView({block:'nearest'})})}else if(e.key==='Enter'){e.preventDefault();if(!q.value.trim()&&!moved)return show();if(o.hidden&&hit.length)show();go(on)}else if(e.key==='Escape')o.hidden=true};
 o.onmousedown=e=>e.preventDefault();o.onclick=e=>{const l=e.target.closest('[data-i]');if(l)go(+l.dataset.i)}}

const setc=(a,b)=>{const s=a.filter(x=>b.includes(x)).length;return s===a.length&&a.length===b.length?'y':s?'w':'n'};
const numc=(a,b,f=x=>x||'None')=>[a===b?'y':'n',f(a)+(a===b?'':a<b?' ↑ higher':' ↓ lower')];
function compare(x,a){return [['Type',x.t===a.t?'y':'n',x.t],['Get it by',setc(x.w,a.w),x.w.join(', ')],['Made from',setc(x.m,a.m),x.m.join(', ')||'Nothing'],['Crafting table',...numc(x.b,a.b,v=>v?'Tier '+v:'None')],['Durability',...numc(x.d,a.d)],['Used in',...numc(x.u,a.u,v=>v+(v===1?' recipe':' recipes'))],['First letter',x.n===a.n?'y':x.n[0]===a.n[0]?'w':'n',x.n[0],x.n===a.n?'':x.n[0]===a.n[0]?'Same first letter':x.n[0]<a.n[0]?'Answer comes after '+x.n[0]+' in the ABCs':'Answer comes before '+x.n[0]+' in the ABCs']]}

function marks(x,a){const r=x.map((c,i)=>c===a[i]?'y':'n'),pool={};a.forEach((c,i)=>{if(c&&r[i]!=='y')pool[c]=(pool[c]||0)+1});x.forEach((c,i)=>{if(c&&r[i]==='n'&&pool[c]>0){pool[c]--;r[i]='w'}});return r}
// squares solved by any guess so far, including ones known to be empty
const solved=(l,g)=>g.map((c,i)=>l.some(x=>(x[i]||'')===(c||'')));
const WORD={y:'right',w:'wrong place',n:'not here'};
function palette(a){const u=[...new Set(a.g.filter(Boolean))],all=Object.keys(MATS),r=shuf(all.length,a.n.length*131+a.n.charCodeAt(1));for(const i of r){if(u.length>=Math.max(6,new Set(a.g.filter(Boolean)).size+2))break;if(!u.includes(all[i]))u.push(all[i])}return u.sort((x,y)=>MATS[x][0].localeCompare(MATS[y][0]))}

const sq=(c,m,i)=>`<${i==null?'span':'button type="button"'} class="sq ${m||''} ${c?'':'e'}" ${i==null?'':`data-c="${i}"`} aria-label="${c?MATS[c][0]:'Empty'}${m?', '+WORD[m]:''}" ${i==null?'role="img"':''}>${c?img(MATS[c][1]):''}</${i==null?'span':'button'}>`;
const minis=(a,l)=>l.map(x=>{const m=marks(x,a.g);return `<div class="grid mini" style="grid-template-columns:repeat(${a.w},max-content)">${x.map((c,i)=>sq(c,m[i])).join('')}</div>`}).join('');
const points=l=>worth(cur,scoreN(cur,l),true);
const typed=x=>x.c[0].replace(/^I am/,'It is').replace(/^I /,'It ').replace(/^You wear me/,'You wear it');
const VIEW={
zoom(a,l,s){return `<canvas id="cv" class="pic" width="560" height="560" role="img" aria-label="${s?esc(a.n):'A close up of today’s item'}"></canvas>`+(s?end(cur,a,l,s):ask(0,'Which item is it?'))+wrong(a,l)},
number(a,l,s){const q={dur:'How much durability does it have?',dmg:`How much damage does it do? ${a.how}. Within 1 counts.`,hp:'How much health does it have?',uses:'How many crafting recipes use it?',blast:'How big is its blast radius?',fuel:'What is its fuel value?'}[a.k];return count1(a,l,s,a.n,q)},
scratch(a,l,s){return count1(a,l,s,a.n,'Made from scratch',`<div class="want">${img(a.mi)}<div><b>${esc(a.m)}</b><p>How many of these do you need?</p></div></div>`)+(s?`<p class="hint">Everything it takes: ${esc(a.all)}</p>`:'')},
rush(a,l,s){const five=`style="grid-template-columns:repeat(${TW},max-content)"`;if(s)return end(cur,a,l,s)+wrong1(l);
 if(!l.length)return `<div class="row"><button class="btn go" id="start">Start</button></div>`;
 const t=a.seq[made1(l)%a.seq.length],p=[...new Set(RECIPES.flatMap(r=>r.g).filter(Boolean))].sort((x,y)=>MATS[x][0].localeCompare(MATS[y][0]));if(!draft||draft.k!==l)draft={k:l,c:Array(TW*TH).fill('')};if(!p.includes(paint)&&paint!=='')paint=p[0];
 return `<p class="msg"><b id="secs">${left()}</b> seconds · Made ${made1(l)}</p><div class="want">${img(t.i)}<div><b>${esc(t.n)}</b></div></div><div class="craft"><div class="grid big" ${five}>${draft.c.map((c,i)=>sq(c,'',i)).join('')}</div><div><div class="pal small">${p.map(c=>`<button type="button" data-p="${c}" aria-pressed="${paint===c}">${img(MATS[c][1],'ic')}<span>${esc(MATS[c][0])}</span></button>`).join('')}<button type="button" data-p="" aria-pressed="${paint===''}"><span>Erase</span></button></div><div class="row"><button class="btn" id="clear">Clear</button><button class="btn" id="skip">Skip</button></div></div></div>`},
order(a,l,s){if(!draft||draft.k!==a)draft={k:a,c:[]};const pic=n=>{const x=ITEMS.find(i=>i.n===n);return x?img(x.i):''};
 return `<p class="hint">From ${a.ask}.</p>`+(s?`<ol class="ranked">${a.right.map(x=>`<li>${esc(x.n)} <span>${+x.p}</span></li>`).join('')}</ol>`+end(cur,a,l,s):`<div class="links">${a.list.map(({n})=>{const i=draft.c.indexOf(n);return `<button type="button" data-n="${esc(n)}" aria-pressed="${i>=0}">${pic(n)}<span>${i>=0?i+1+'. ':''}${esc(n)}</span></button>`}).join('')}</div>`
 +`<p class="msg">Tries left: ${GAMES.order.max-l.length}</p><div class="row"><button class="btn go" id="rank" ${draft.c.length===a.list.length?'':'disabled'}>Check order</button><button class="btn" id="none">Clear</button></div>`)
 +l.map(x=>`<ol class="ranked">${x.map((n,i)=>`<li class="${n===a.right[i].n?'y':''}">${esc(n)}</li>`).join('')}</ol>`).reverse().join('')},
links(a,l,s){if(!draft||draft.k!==a)draft={k:a,c:[],order:[...a.order]};const got=found(a,l),left=draft.order.filter(n=>!got.some(x=>x.items.includes(n))),
 bar=x=>`<div class="group"><b>${esc(x.name)}</b><span>${x.items.map(esc).join(', ')}</span></div>`,miss=l.length-got.length,last=l[l.length-1];
 return got.map(bar).join('')+(s?a.sets.filter(x=>!got.includes(x)).map(bar).join('')+end(cur,a,l,s):`<div class="links">${left.map(n=>`<button type="button" data-n="${esc(n)}" aria-pressed="${draft.c.includes(n)}">${img((ITEMS.find(i=>i.n===n)||{}).i)}<span>${esc(n)}</span></button>`).join('')}</div>`
 +`<p class="msg" role="status">${last&&!groupOf(a,last)?(a.sets.some(x=>last.filter(n=>x.items.includes(n)).length===3)?'One away. ':'Not a group. '):''}Mistakes left: ${4-miss}</p><div class="row"><button class="btn go" id="group" ${draft.c.length===4?'':'disabled'}>Submit</button><button class="btn" id="mix">Shuffle</button><button class="btn" id="none">Clear</button></div>`)},
make(a,l,s){const five=`style="grid-template-columns:repeat(${TW},max-content)"`,p=Object.keys(MATS).sort((x,y)=>MATS[x][0].localeCompare(MATS[y][0]));if(!draft||draft.k!=='make '+a.k)draft={k:'make '+a.k,c:Array(TW*TH).fill('')};if(!p.includes(paint)&&paint!=='')paint=p[0];
 const table=x=>{const t=line(x,a),used=a.g.filter(Boolean);const pool={};t.forEach((c,i)=>{if(c&&x[i]!==c)pool[c]=(pool[c]||0)+1});return x.map((c,i)=>!c?sq(''):c===t[i]?sq(c,'y'):pool[c]>0?(pool[c]--,sq(c,'w')):sq(c,'n'))};
 return `<div class="want">${img(a.i)}<div><b>${esc(a.n)}</b><p>Recipes made: ${madeIt().length} of ${RECIPES.length} · Failed: ${failedIt().length}${RESET('make')}</p></div></div>`
 +(s?`<p class="hint">The recipe:</p><div class="grid big" style="grid-template-columns:repeat(${a.w},max-content)">${a.g.map(c=>sq(c)).join('')}</div>`+end(cur,a,l,s):`<div class="craft"><div class="grid big" ${five}>${draft.c.map((c,i)=>sq(c,'',i)).join('')}</div><div><div class="pal small">${p.map(c=>`<button type="button" data-p="${c}" aria-pressed="${paint===c}">${img(MATS[c][1],'ic')}<span>${esc(MATS[c][0])}</span></button>`).join('')}<button type="button" data-p="" aria-pressed="${paint===''}"><span>Erase</span></button></div><div class="row"><button class="btn go" id="check" ${draft.c.some(Boolean)?'':'disabled'}>Check recipe</button><button class="btn" id="clear">Clear</button></div></div></div><p class="msg">${GAMES.make.max-l.length} of ${GAMES.make.max} guesses left</p>`)
 +`<div class="old">${l.map(x=>`<div class="grid mini" ${five}>${table(x).join('')}</div>`).join('')}</div>${l.length?key('Right square','In the recipe, wrong square','Not in the recipe there'):''}`},
riddle(a,l,s){const n=s?5:l.length+1;return `<ol class="clues">${a.c.map((c,i)=>`<li class="${i<n?'':'off'}">${i<n?esc(c):'Hidden clue'}</li>`).join('')}</ol>`+(s?end(cur,a,l,s):ask(0,'What am I?'))+wrong(a,l)},
crafting(a,l,s){const f=a.g.map((c,i)=>c?i:-1).filter(i=>i>=0),o=shuf(f.length,a.n.length*57+a.n.charCodeAt(0)+(prac?prac.seed||=1+Math.floor(Math.random()*1e9):day>=FRESH?day*7919:0)).map(i=>f[i]),n=s?f.length:Math.ceil(f.length*(l.length+1)/(HARD?6:5)),seen=new Set(o.slice(0,n));
 return `<div class="grid big" style="grid-template-columns:repeat(${a.w},max-content)">${a.g.map((c,i)=>!c?'<span class="sq e" role="img" aria-label="Empty"></span>':seen.has(i)?`<span class="sq" role="img" aria-label="${MATS[c][0]}" title="${MATS[c][0]}">${img(MATS[c][1])}</span>`:'<span class="sq e hid" role="img" aria-label="Hidden"></span>').join('')}</div>`+(s?end(cur,a,l,s):ask(0,'What does it make?'))+wrong(a,l)},
outline(a,l,s){const h=[typed(a),a.m.length?'Made from '+a.m.join(', ').toLowerCase()+'.':'It is not made from anything.',`Starts with ${a.n[0]}.`];return `<canvas id="cv" class="pic" width="560" height="560" role="img" aria-label="${s?esc(a.n):'Outline of today’s item'}"></canvas>`+(s?end(cur,a,l,s):ask(0,'Type an item name'))+(s?'':h.slice(0,HARD?0:l.length).map(x=>`<p class="hint">Hint: ${esc(x)}</p>`).join('')+l.filter(n=>twin(n,a.n)).map(n=>`<p class="hint">${esc(n)} has this exact shape, but it is not today’s item.</p>`).join(''))+wrong(a,l)},
item(a,l,s){return (s?end(cur,a,l,s):ask(ITEMS,'Type an item name'))+`<div>${l.map(n=>{const x=ITEMS.find(i=>i.n===n);return `<div class="guess"><h3>${img(x.i,'ic')}${esc(n)}</h3><div class="cells">${compare(x,a).map(c=>`<div class="cell ${c[1]}"><small>${c[0]}</small>${esc(c[2])}${c[3]?`<em>${c[3]}</em>`:''}</div>`).join('')}</div></div>`}).reverse().join('')}</div>${l.length?key('Match','Partly right','No match. Arrows point to the answer: ↑ is higher, ↓ is lower'):''}`},
recipe(a,l,s){const p=palette(a);if(!draft||draft.k!==a.k||draft.n!==l.length){const m=solved(l,a.g);draft={k:a.k,n:l.length,c:a.g.map((c,i)=>m[i]?c||'':'')}}if(!p.includes(paint)&&paint!=='')paint=p[0];
 const cols=`style="grid-template-columns:repeat(${a.w},max-content)"`;const lm=solved(l,a.g);
 return (s?`<div class="grid big" ${cols}>${a.g.map(c=>sq(c)).join('')}</div>`:`<div class="craft"><div class="grid big" ${cols}>${draft.c.map((c,i)=>sq(c,lm[i]&&(c||'')===(a.g[i]||'')?'y':'',i)).join('')}</div><div><div class="pal">${p.map(c=>`<button type="button" data-p="${c}" aria-pressed="${paint===c}">${img(MATS[c][1],'ic')}${esc(MATS[c][0])}</button>`).join('')}<button type="button" data-p="" aria-pressed="${paint===''}" style="padding-left:12px">Erase</button></div><div class="row"><button class="btn go" id="check" ${draft.c.some(Boolean)?'':'disabled'}>Check recipe</button><button class="btn" id="fill">Fill empty squares</button></div>${l.length>=3&&!HARD?`<p class="hint">Hint: it is a ${esc(((ITEMS.find(i=>i.k===a.k)||{}).t||'Block').toLowerCase())}.</p>`:''}</div></div>`)
 +(s?end(cur,a,l,s):`<p class="msg">${GAMES.recipe.max-l.length} of ${GAMES.recipe.max} guesses left</p>`)
 +`<div class="old">${minis(a,l)}</div>${l.length?key('Right square','In the recipe, wrong square','Not here. ? means the square is not empty. A plain green square is meant to be empty'):''}`},
picture(a,l,s){return `<canvas id="cv" class="pic" width="560" height="560" role="img" aria-label="${s?esc(a.n):'Pixelated picture of today’s item'}"></canvas>`+(s?end(cur,a,l,s):ask(ITEMS,'Type an item name'))+wrong(a,l)},
sound(a,l,s){const n=s?a.s.length:Math.min(a.s.length,l.length+1);return `<div class="clips">${a.s.map((c,i)=>`<button type="button" data-s="${i}" ${i<n?'':'disabled'}>${i<n?'Clue '+(i+1):'Locked'}</button>`).join('')}</div>`+(s?end(cur,a,l,s):ask(0,'What makes this sound?'))+(!s&&!HARD&&l.length>=a.s.length?`<p class="hint">Hint: ${{Mob:'it is a mob.',Item:'it is something you hold.',Block:'it is something you build.',World:'it is found in the world.',Nature:'it is something you hear outdoors or in a cave.'}[a.t]}</p>`:'')+wrong(a,l)}};
const wrong=(a,l)=>l.length?`<div class="chips">${l.map(n=>`<span class="${n===a.n?'y':''}">${esc(n)}</span>`).join('')}</div>`:'';
const key=(y,p,n)=>`<p class="key"><span><i class="y"></i>${y}</span><span><i class="w"></i>${p}</span><span><i></i>${n}</span></p>`;

function pixels(a,l,s){const cv=$('cv'),c=cv.getContext('2d'),im=new Image;im.onload=()=>{const n=s?0:(HARD?[4,6,8,11]:[5,8,11,15,22,32])[l.length];c.clearRect(0,0,560,560);if(!n){c.imageSmoothingEnabled=true;c.drawImage(im,40,40,480,480);return}
 const t=document.createElement('canvas');t.width=t.height=n;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,n,n);c.imageSmoothingEnabled=false;c.drawImage(t,40,40,480,480)};im.src=file('i/'+a.i)}
function shade(a,s){const cv=$('cv'),c=cv.getContext('2d'),im=new Image;im.onload=()=>{c.clearRect(0,0,560,560);c.globalCompositeOperation='source-over';c.drawImage(im,40,40,480,480);if(!s){c.globalCompositeOperation='source-in';c.fillStyle='#0b1117';c.fillRect(0,0,560,560)}};im.src=file('i/'+a.i)}
function play(i){const a=ans('sound');if(audio)audio.pause();audio=new Audio(file('s/'+a.s[i]+'.mp3'));const b=document.querySelector(`[data-s="${i}"]`);b?.classList.add('play');audio.onended=audio.onpause=()=>b?.classList.remove('play');audio.play().catch(()=>b?.classList.remove('play'))}

function shareText(g){const l=guesses(g),a=ans(g),s=state(g),E={y:'🟩',w:'🟨',n:'⬛'};let body;
 if(g==='item')body=l.map(n=>compare(ITEMS.find(i=>i.n===n),a).map(c=>E[c[1]]).join('')).join('\n');
 else if(g==='recipe')body=l.map(x=>{const m=marks(x,a.g);return m.map((c,i)=>E[c]+((i+1)%a.w?'':'\n')).join('')}).join('\n').trim();
 else if(g==='number'||g==='scratch')body=l.map(x=>hit(a,x)?'🟩':+x<a.v?'⬆️':'⬇️').join('');
 else body=l.map(n=>n===a.n?'🟩':'🟥').join('');
 if(g==='rush')return `Go Deep Craft Rush #${day+1}: ${made1(l)} recipes in ${SECS} seconds\n${SITE}`;
 return `Go Deep ${GAMES[g].n} #${day+1} ${s==='won'?l.length:'X'}/${GAMES[g].max}${g==='riddle'&&s==='won'?` (${points(l)} points)`:''}\n${body}\n${SITE}`}
function end(g,a,l,s){const t=S.st[g]||{},p=!!prac,next=ORDER.find(x=>x!==g&&!S.g[x]?.length)||ORDER.find(x=>{if(x===g)return;const q=prac;prac=null;const r=!state(x);prac=q;return r});
 const ic=a.i||(ITEMS.find(i=>i.n===a.n)||{}).i||GAMES[g].ic;
 return `<div class="end ${s}" id="end" tabindex="-1">${ic?img(ic):''}<div><b>${esc(a.n)}</b><p>${g==='riddle'&&s==='won'?`+${points(l)} points. `:''}${g==='rush'?`You made ${made1(l)}.${p?'':` +${s==='won'?points(l):0} points.`}`:s==='won'?g==='links'?`All four groups, with ${l.length-4} mistakes.`:`Solved in ${l.length} of ${GAMES[g].max}.${g==='scratch'&&!p?` +${points(l)} points.`:''}`:g==='links'?'Out of mistakes. Those are the groups.':g==='scratch'||g==='number'?`Out of guesses. It was ${a.v}.`:'Out of guesses. That was the answer.'} ${HARD&&p?'':p?'This one does not count towards your streak.':`Streak ${t.s||0}, best ${t.b||0}. Won ${t.w||0} of ${t.p||0}.`}</p></div><div class="row">${p?'':'<button class="btn go" id="share">Copy result</button>'}${next&&!p?`<button class="btn" data-g="${next}">Next: ${GAMES[next].n}</button>`:''}${!HARD&&!me()?.name?'<button class="btn" id="plock">Sign in to practice</button>':`<button class="btn" id="prac">${prac?.d!=null?'Replay practice':p?(HARD?'Next':'Another one'):'Practice'}</button>`}${p&&!HARD?'<button class="btn" id="back">Today’s puzzle</button>':''}</div></div>`}

// the two number games look the same
function count1(a,l,s,name,q,more=''){return `<div class="want">${img(a.i)}<div><b>${esc(name)}</b><p>${esc(q)}</p></div></div>${more}`
 +(s?end(cur,a,l,s):`<form class="row" id="nform"><input id="num" class="txt" type="number" inputmode="decimal" min="0" step="any" placeholder="Your guess" aria-label="Your guess"><button class="btn go">Guess</button></form><p class="msg">${GAMES[cur].max-l.length} of ${GAMES[cur].max} guesses left</p>`)
 +(l.length?`<ol class="ranked">${l.map(x=>`<li class="${hit(a,x)?'y':''}">${esc(x)} <span>${hit(a,x)?'Correct':+x<a.v?'Go higher':'Go lower'}</span></li>`).reverse().join('')}</ol>`:'')}
const wrong1=l=>made1(l)?`<div class="chips">${l.filter(x=>x!=='+'&&x!=='*').map(n=>`<span class="y">${esc(n)}</span>`).join('')}</div>`:'';

// Zoom starts so close that there is only colour, and slides out with every wrong guess
let zoomed={k:null,z:0},anim=0;
function closeUp(a,l,s){const cv=$('cv'),c=cv.getContext('2d'),Z=HARD?[60,10,2.5]:[60,14,6,3,1.5],to=s?1:Z[l.length],im=new Image,k=cur+a.n+(prac?'p'+prac.d:day);cancelAnimationFrame(anim);
 im.onload=()=>{const w=im.width,o=document.createElement('canvas');o.width=o.height=w;const x=o.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,w,w).data,full=(p,q)=>p>=0&&q>=0&&p<w&&q<w&&d[(q*w+p)*4+3]>240;
  // a spot well inside the item, the same one for everyone on the same day
  let found=[];for(let e=Math.ceil(w/100);e>=0&&!found.length;e--)for(let q=0;q<w;q++)for(let p=0;p<w;p++)if([[0,0],[e,e],[-e,e],[e,-e],[-e,-e]].every(([u,v])=>full(p+u,q+v)))found.push([p+.5,q+.5]);
  const spot=found[[...k].reduce((t,ch)=>(t*31+ch.charCodeAt(0))>>>0,0)%(found.length||1)]||[w/2,w/2],from=zoomed.k===k?zoomed.z:to,start=performance.now();
  const paintAt=z=>{const size=w/z,at=v=>Math.max(0,Math.min(w-size,v-size/2));zoomed={k,z};c.clearRect(0,0,560,560);c.drawImage(im,at(spot[0]),at(spot[1]),size,size,40,40,480,480)};
  const step=t=>{const p=Math.max(0,Math.min(1,(t-start)/900)),e=p<.5?4*p*p*p:1-(-2*p+2)**3/2;paintAt(from*(to/from)**e);if(p<1&&cv.isConnected)anim=requestAnimationFrame(step)};paintAt(from);anim=requestAnimationFrame(step)};im.src=file('i/'+a.i)}

// Craft Rush. A run that was walked away from ends when its time is up
let run={l:null,end:0},ticker=0;
const left=()=>Math.max(0,Math.ceil((run.end-Date.now())/1000));
const rushBest=()=>{try{return +localStorage.getItem('gd-rush-best')||0}catch(e){return 0}};
function finish(){clearInterval(ticker);const l=guesses('rush');if(HARD&&made1(l)>rushBest())try{localStorage.setItem('gd-rush-best',made1(l))}catch(e){}draft=null;add('rush','*')}
function tick(){if(cur!=='rush'||guesses('rush')!==run.l)return clearInterval(ticker);if(!left())finish();else if($('secs'))$('secs').textContent=left()}
function resume(){const l=guesses('rush');if(!l.length||state('rush'))return;if(run.l===l&&left()){clearInterval(ticker);ticker=setInterval(tick,250)}else finish()}
// the recipe counts wherever it sits on the table
function crafted(){const l=guesses('rush'),a=ans('rush');if(cur!=='rush'||!draft||state('rush')||!l.length)return;const t=a.seq[made1(l)%a.seq.length],h=t.g.length/t.w;
 for(let dy=0;dy<=TH-h;dy++)for(let dx=0;dx<=TW-t.w;dx++){const u=Array(TW*TH).fill('');t.g.forEach((c,i)=>u[(dy+Math.floor(i/t.w))*TW+dx+i%t.w]=c);
  if(u.every((c,i)=>c===(draft.c[i]||''))){l.push(t.n);draft.c.fill('');if(!prac)save();draw();return}}}

const HOW=g=>!HARD||g==='make'?GAMES[g].how:g==='outline'?'Name the item from its outline. There are no hints here.':GAMES[g].how.replace(/today’s item/,'the hidden item');
function draw(){sync();if(!cur){tiles();clock();return}const g=cur,a=ans(g),l=guesses(g),s=state(g);$('crumb').textContent=HARD?'Hard':prac?(prac.d!=null?'Day '+(prac.d+1)+' replay':'Practice'):'Day '+(day+1);
 $('game').innerHTML=`<h2>${GAMES[g].n}</h2><p class="lede">${HOW(g)}</p>`+counter(g)+VIEW[g](a,l,s)+(s?'<div id="tried"></div>':'');if(s)tried();
 if(g==='rush')resume();if(g==='zoom')closeUp(a,l,s);if(g==='picture')pixels(a,l,s);if(g==='outline')shade(a,s);if(!s&&!['recipe','make','links','order','number','scratch','rush'].includes(g))wire(g==='sound'?[...SOUNDS,...SOUND_EXTRA.filter(n=>n!=='Spider'&&n!=='Crab'&&!SOUNDS.some(x=>x.n===n)).map(n=>({n}))]:g==='crafting'?[...RECIPES,...ITEMS.filter(x=>x.m.length&&!RECIPES.some(r=>r.n===x.n))]:ITEMS);clock()}
function showScreen(v){$('home').hidden=v!=='home';$('play').hidden=v==='home';document.body.dataset.view=v}
const hashTo=h=>{if(HARD)return;try{history.pushState(null,'',h?'#'+h:location.pathname)}catch(e){}};
let homeY=0;
function open(g,quiet){if(audio)audio.pause();window.PARTY?.stop();window.ACCT?.stop();if(!cur&&!$('home').hidden)homeY=scrollY;cur=g;draft=null;const old=shown!==null&&shown!==day;prac=old?replay[shown+g]||={g,a:answers(shown)[g],list:[],d:shown}:null;if(HARD)prac=replay[g]||={g,a:deal(g),list:[]};showScreen('game');if(!quiet)hashTo(g);draw();scrollTo(0,0)}
function home(quiet){if(audio)audio.pause();window.PARTY?.stop();window.ACCT?.stop();cur=null;prac=null;showScreen('home');if(!quiet)hashTo('');draw();friends();scrollTo(0,homeY)}
$('home-btn').onclick=()=>home();$('tiles').onclick=e=>{const b=e.target.closest('[data-g]');if(b)open(b.dataset.g)};
$('past').onclick=e=>{const b=e.target.closest('[data-d]');if(b){shown=+b.dataset.d;tiles();$('tiles').scrollIntoView({block:'center'})}};
$('goparty').onclick=()=>{homeY=scrollY;PARTY.open()};
$('game').onclick=e=>{if(!cur)return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
 if(D.reset){if(confirm('Reset your '+GAMES[D.reset].n+' count back to zero?')){reset(D.reset);draw()}return}
 if(D.g)open(D.g);else if(D.n&&cur==='order'){draft.c=draft.c.includes(D.n)?draft.c.filter(x=>x!==D.n):[...draft.c,D.n];draw();document.querySelector(`[data-n="${D.n}"]`)?.focus({preventScroll:true})}
 else if(b.id==='start'){const l=guesses('rush');run={l,end:Date.now()+SECS*1000};l.push('+');draft=null;if(!prac)save();draw()}
 else if(b.id==='skip'){const a=ans('rush');a.seq.push(a.seq.splice(made1(guesses('rush'))%a.seq.length,1)[0]);draft.c.fill('');draw()}
 else if(b.id==='rank'){const c=[...draft.c];draft.c=[];add(cur,c)}
 else if(D.n){const c=draft.c;draft.c=c.includes(D.n)?c.filter(x=>x!==D.n):c.length<4?[...c,D.n]:c;draw();document.querySelector(`[data-n="${D.n}"]`)?.focus({preventScroll:true})}
 else if(b.id==='group'){const pick=[...draft.c],seen=guesses(cur).some(x=>x.every(n=>pick.includes(n)));if(seen){document.querySelector('#game .msg').textContent='You already tried those four.';return}if(groupOf(ans(cur),pick))draft.c=[];add(cur,pick)}
 else if(b.id==='mix'){draft.order.sort(()=>Math.random()-.5);draw()}else if(b.id==='none'){draft.c=[];draw()}else if(D.s)play(+D.s);else if('p' in D){paint=D.p;draw()}
 else if(D.c){if(e.detail)return;draft.c[D.c]=draft.c[D.c]===paint?'':paint;draw();crafted();document.querySelector(`[data-c="${D.c}"]`).focus({preventScroll:true})}
 else if(b.id==='fill'){{const g=ans('recipe'),m=solved(guesses('recipe'),g.g);draft.c=draft.c.map((c,i)=>c||(m[i]?'':paint))}draw()}else if(b.id==='check')add(cur,[...draft.c]);else if(b.id==='clear'){draft.c.fill('');draw()}
 else if(b.id==='plock')window.ACCT?.open();
 else if(b.id==='prac'&&(HARD||me()?.name)){prac={g:cur,a:deal(cur),list:[]};if(HARD)replay[cur]=prac;draft=null;draw()}
 else if(b.id==='back'){shown=null;open(cur,1)}
 else if(b.id==='share')navigator.clipboard.writeText(shareText(cur)).then(()=>b.textContent='Copied',()=>b.textContent='Could not copy')};
// Enter on a finished practice game deals the next one. The Enter that sent the last guess does not count
// Sound: the number keys play the clues, also from inside the guess box (no sound has a number in its name)
addEventListener('keydown',e=>{if(cur!=='sound'||e.ctrlKey||e.metaKey||e.altKey||!/^[1-9]$/.test(e.key))return;const b=document.querySelector(`[data-s="${e.key-1}"]`);if(!b?.offsetParent)return;e.preventDefault();if(!b.disabled&&!e.repeat)play(e.key-1)});
// clicking a clue leaves you typing where you were
addEventListener('mousedown',e=>{if(e.target.closest?.('[data-s]'))e.preventDefault()});
addEventListener('keydown',e=>{if(e.key!=='Enter'||e.repeat||e.defaultPrevented||e.target.closest?.('button,a,input,textarea'))return;
 if($('play').hidden||!cur||!prac||prac.d!=null||!state(cur))return;e.preventDefault();$('prac')?.click();$('q')?.focus({preventScroll:true})});
$('game').addEventListener('submit',e=>{if(e.target.id!=='nform')return;e.preventDefault();const v=$('num').value;if(!(+v>0)||!/^\d{1,6}(\.\d{1,3})?$/.test(v))return;add(cur,v);$('num')?.focus({preventScroll:true})});
// hold and drag across the table to fill many squares, like holding right click in a Minecraft menu
let stroke=null;
function dab(x,y){const c=document.elementFromPoint(x,y)?.closest('.craft [data-c]');if(!c||!draft||stroke.done.has(c.dataset.c))return;stroke.done.add(c.dataset.c);const v=draft.c[c.dataset.c]=stroke.v;
 c.classList.toggle('e',!v);c.classList.remove('y');c.innerHTML=v?img(MATS[v][1]):'';c.setAttribute('aria-label',v?MATS[v][0]:'Empty')}
$('game').addEventListener('pointerdown',e=>{const c=e.target.closest('.craft [data-c]');if(!c||stroke||!draft||e.button!==0&&e.button!==2)return;e.preventDefault();e.target.releasePointerCapture?.(e.pointerId);
 // starting on a square that already has the picked material erases instead, the same as tapping it
 stroke={id:e.pointerId,v:e.button===0&&draft.c[c.dataset.c]===paint?'':paint,x:e.clientX,y:e.clientY,done:new Set};dab(stroke.x,stroke.y)});
addEventListener('pointermove',e=>{if(!stroke||e.pointerId!==stroke.id)return;const {x,y}=stroke,dx=e.clientX-x,dy=e.clientY-y,n=Math.ceil(Math.hypot(dx,dy)/12)||1;for(let i=1;i<=n;i++)dab(x+dx*i/n,y+dy*i/n);stroke.x=e.clientX;stroke.y=e.clientY});
const lift=e=>{if(!stroke||e.pointerId!==stroke.id)return;const first=[...stroke.done][0];stroke=null;if(cur&&draft){draw();crafted();document.querySelector(`[data-c="${first}"]`)?.focus({preventScroll:true})}};
addEventListener('pointerup',lift);addEventListener('pointercancel',lift);
$('game').addEventListener('contextmenu',e=>{if(e.target.closest('.craft .grid'))e.preventDefault()});
// ---- friends board: needs a Google account, see account.js ----
const ON=typeof SERVER!=='undefined'&&SERVER.url;let lost=false,board=null,asks={in:[],out:[]},note='',inv='';const IK='gd-invite';try{inv=sessionStorage.getItem(IK)||''}catch(e){}
const setInv=v=>{inv=v;try{v?sessionStorage.setItem(IK,v):sessionStorage.removeItem(IK)}catch(e){}};
async function rpc(f,b){const r=await fetch(SERVER.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SERVER.key,'Content-Type':'application/json'},body:JSON.stringify(b)}).catch(()=>{throw new Error('Could not reach the server. Check your internet and try again.')});const t=await r.text();if(!r.ok){let m='';try{m=JSON.parse(t).message}catch(e){}throw Object.assign(new Error(m||'The server is not answering.'),{no:r.status>=400&&r.status<500})}return t?JSON.parse(t):null}
const me=()=>window.ACCT?.me;
// every finished game of today; the server keeps the first result it gets for each
async function sendScores(){if(!me()?.name)return;const p=prac;prac=null;const L=ORDER.filter(g=>state(g)).map(g=>[g,scoreN(g,guesses(g)),state(g)==='won']);prac=p;const have=board?.find(x=>x.me)?.scores||[];for(const [g,n,w] of L)if(!have.some(x=>x[0]===day&&x[1]===g))try{await rpc('acct_score',{p_token:me().token,p_day:day,p_game:g,p_guesses:n,p_won:w})}catch(e){if(!/wrong day|bad score/i.test(e.message))throw e}}
// what friends guessed, under a game you have finished. The server checks that too
let tries={},days={},seeD=null,openAcc={};
const played=(d,g)=>(board?.find(x=>x.me)?.scores||[]).some(x=>x[0]===d&&x[1]===g);
const shown1=(g,list,a)=>{const l=tidy({g:{[g]:list}}).g[g]||[];return !l.length?'<p class="hint">Guesses not saved</p>':g==='rush'?wrong1(l):g==='number'||g==='scratch'?`<div class="chips">${l.map(x=>`<span class="${hit(a,x)?'y':''}">${esc(x)}</span>`).join('')}</div>`:g==='recipe'?`<div class="old">${minis(a,l.filter(y=>y.length===a.g.length))}</div>`:wrong(a,l)};
async function tried(fresh){const g=cur,at=()=>prac?prac.d:day,d=at(),t=me();if(!g||!$('tried')||d==null||!t?.name||!board||board.length<2||!state(g)||!prac&&!played(d,g))return;
 const k=t.name+d+g;if(fresh||!tries[k])try{tries[k]=await rpc('friend_tries',{p_token:t.token,p_day:d,p_game:g})}catch(e){}const L=tries[k];if(!L||cur!==g||at()!==d||!state(g)||!$('tried'))return;
 const left=board.filter(x=>!x.me&&!L.some(y=>y.name===x.name)).map(x=>esc(x.name));
 $('tried').innerHTML=`<h3>What your friends tried</h3>${L.map(x=>`<div class="try"><p><b>${esc(x.name)}</b><span>${g==='rush'?`Made ${made1(tidy({g:{rush:x.list}}).g.rush||[])}`:x.won?`Solved in ${+x.guesses}`:'Out of guesses'}</span></p>${shown1(g,x.list,ans(g))}</div>`).join('')}${left.length?`<p class="hint">${d===day?'Not finished yet':'Did not finish'}: ${left.join(', ')}</p>`:''}`}
// everyone's guesses for the day picked in the friends box
async function loadDay(fresh){const t=me();if(!t?.name||!board)return;const d=seeD??day,k=t.name+d;if(!fresh&&days[k])return;try{days[k]=await rpc('friend_day',{p_token:t.token,p_day:d})}catch(e){return}if((seeD??day)===d&&me()?.name===t.name)friends()}
async function load(){if(!me()?.name)return;const t=me().token;try{[board,asks]=await Promise.all([rpc('friend_board',{p_token:t,p_from:Math.max(0,day-6)}),rpc('friend_requests',{p_token:t}).catch(()=>({in:[],out:[]}))]);lost=false;if(/needs to accept\.$/.test(note)&&!asks.out.some(n=>note.includes(n)))note=''}catch(e){lost=true;friends();throw e}friends();tried(1);loadDay(1)}
async function addFriend(n){n=n.match(/#friend-(\w{3,16})/)?.[1]||n.trim().replace(/^@|\s+/g,'');if(!n)note='Type a username first.';else try{const r=await rpc('friend_add',{p_token:me().token,p_name:n});if(r.error)note=r.error;else{await load();note=r.state==='friends'?`You and ${r.name} are friends now.`:r.state==='sent'?`Request sent. ${r.name} needs to accept.`:r.name+' added.'}}catch(e){note=e.message}friends()}
function friends(){const el=$('friends');el.hidden=!ON||!window.ACCT?.ready;if(el.hidden||cur)return;const typed=$('fname')?.value||'',inBox=!!$('fname')&&document.activeElement===$('fname');
 if(!me()?.name){el.innerHTML=`<h2>Friends</h2><p class="lede">${inv?`${esc(inv)} invited you. Sign in to be friends and compare scores every day.`:'Sign in to add friends and compare scores every day.'}</p><button class="btn go" id="fsign">${me()?'Pick a username':'Sign in with Google'}</button>`;return}
 const week=[...new Set([day,...(board||[]).flatMap(p=>p.scores.map(x=>x[0]))])].filter(d=>d<=day&&d>day-7).sort((a,b)=>b-a);if(seeD!==null&&!week.includes(seeD))seeD=null;const D=seeD??day,A=answers(D),got=days[me().name+D];
 const rows=(board||[]).map(p=>{const t={};let td=0,wk=0;p.scores.forEach(([d,g,n,w])=>{if(!GAMES[g])return;const x=worth(g,n,w);wk+=x;if(d===D){t[g]=[n,w,x];td+=x}});return {...p,t,td,wk}}).sort((a,b)=>b.td-a.td||b.wk-a.wk||a.name.localeCompare(b.name));
 const row=(p,g)=>{const x=p.t[g];if(!x)return '';const lock=!played(D,g)&&!p.me;return `<div class="gr">${img(GAMES[g].ic)}<div><small>${GAMES[g].n}</small>${lock?`<p class="none">${D===day?`Finish ${GAMES[g].n} to see this`:'You did not finish this one'}</p>`:got?shown1(g,got[p.name]?.[g],A[g]):'<span class="bone" style="width:60%"></span>'}</div><span class="p">${x[2]}</span></div>`},
  rest=p=>{const l=ORDER.filter(g=>!p.t[g]);return !l.length?'':`<p class="rest">${l.length===ORDER.length?(D===day?'Nothing finished yet today':'Nothing finished that day'):`${D===day?'Not finished yet':'Did not finish'}: ${l.map(g=>GAMES[g].n).join(', ')}`}</p>`};
 const ask=(n,t,b)=>`<div class="askrow"><span>${t}</span>${b.map(([k,x,go])=>`<button class="btn ${go?'go':''}" data-${k}="${esc(n)}">${x}</button>`).join('')}</div>`,B=n=>`<b class="you">${esc(n)}</b>`;
 el.innerHTML=`<h2>Friends${asks.in.length?` <span class="count-in">${asks.in.length} new</span>`:''}</h2>${inv?ask(inv,`${B(inv)} invited you to be friends.`,[['iyes','Send a request',1],['ino','No thanks']]):''}${asks.in.map(n=>ask(n,`${B(n)} wants to be friends.`,[['yes','Accept',1],['no','Decline']])).join('')}${week.length>1?`<div class="picks">${week.map(d=>`<button type="button" data-sd="${d}" aria-pressed="${d===D}">${d===day?'Today':'Day '+(d+1)}</button>`).join('')}</div>`:''}<div class="board" ${board?'':'aria-busy="true"'}>${board?'':lost?'<p class="rest">Could not load your friends. It will try again when you come back to this page.</p>':'<div class="ghost"><span class="bone"></span><span class="bone"></span><span class="bone"></span></div>'.repeat(2)}${rows.map((p,i)=>`<details class="who ${p.me?'me':''}" data-who="${esc(p.name)}" ${openAcc[p.name]?'open':''}><summary><i>${i+1}</i><span><b>${esc(p.name)}</b><small>${p.me?'You, ':''}${p.wk} this week</small></span><span class="pt">${p.td}</span></summary>${ORDER.map(g=>row(p,g)).join('')}${rest(p)}${p.me?'':`<button class="link" data-rm="${esc(p.name)}">Remove ${esc(p.name)}</button>`}</details>`).join('')}</div>${asks.out.map(n=>ask(n,`Waiting for ${B(n)} to accept.`,[['cancel','Cancel']])).join('')}<form id="fadd" class="row"><input id="fname" class="txt" maxlength="200" placeholder="Friend’s username" aria-label="Friend’s username" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="btn go">Add friend</button><button type="button" class="btn" id="finv">Copy invite link</button></form><p class="msg" role="status">${esc(note||(rows.length===1?'Add a friend to compare scores.':''))}</p>`;el.querySelectorAll('.who').forEach(w=>w.ontoggle=()=>{openAcc[w.dataset.who]=w.open});$('fname').value=typed;if(inBox)$('fname').focus({preventScroll:true});loadDay()}
$('friends').onsubmit=async e=>{e.preventDefault();const v=$('fname').value;$('fname').value='';const b=e.target.querySelector('.go');b.disabled=true;b.textContent='Adding…';await addFriend(v)};
$('friends').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.id==='fsign')ACCT.open();else if(b.dataset.sd){seeD=+b.dataset.sd===day?null:+b.dataset.sd;friends()}
 else if(b.dataset.rm){const n=b.dataset.rm,was=board;board=board.filter(p=>p.name!==n);note=n+' removed.';friends();try{await rpc('friend_remove',{p_token:me().token,p_name:n});await load()}catch(x){board=was;note=x.message;friends()}}
 else if(b.dataset.ino){setInv('');friends()}else if(b.dataset.iyes){b.disabled=true;b.textContent='Sending…';setInv('');await addFriend(b.dataset.iyes)}
 else if(b.dataset.yes||b.dataset.no||b.dataset.cancel){const D=b.dataset,n=D.yes||D.no||D.cancel,was=asks;asks={in:asks.in.filter(x=>x!==n),out:asks.out.filter(x=>x!==n)};note=D.yes?`Adding ${n}…`:D.no?'Request declined.':'Request cancelled.';friends();try{const x=D.cancel?await rpc('friend_remove',{p_token:me().token,p_name:n}):await rpc('friend_answer',{p_token:me().token,p_name:n,p_yes:!!D.yes});note=x?.error||(D.yes?`You and ${n} are friends now.`:D.no?'Request declined.':'Request cancelled.');await load()}catch(x){asks=was;note=x.message;friends()}}
 else if(b.id==='finv')navigator.clipboard.writeText('Play Go Deep puzzles with me: '+SITE+'#friend-'+me().name).then(()=>b.textContent='Copied',()=>b.textContent='Could not copy')};
// an invite link only suggests a friend: nothing is sent until you press the button
async function useInvite(){if(!inv||!me()?.name)return;const v=inv.toLowerCase();if(v===me().name.toLowerCase()||board?.some(p=>p.name.toLowerCase()===v)||asks.out.some(n=>n.toLowerCase()===v)||asks.in.some(n=>n.toLowerCase()===v))setInv('');friends()}
function invited(){const m=location.hash.match(/^#friend-(\w{3,16})$/);if(!m||!ON)return;try{history.replaceState(null,'',location.pathname)}catch(e){}setInv(m[1]);if(me()?.name)useInvite();else friends()}
function clock(){const m=Math.max(0,resetAt(dayNo()+1)-Date.now()),h=Math.floor(m/36e5),k=Math.floor(m/6e4)%60;$('when').textContent=`New puzzles in ${h}h ${k}m`}
setInterval(()=>{if(dayNo()!==day&&!prac)draw();else clock()},20000);
const hash=()=>{invited();const h=location.hash.slice(1);if(h==='account')ACCT.open(1);else if(/^party/.test(h))PARTY.open(h.slice(6),1);else if(GAMES[h]){if(h!==cur)open(h,1)}else if(!$('play').hidden)home(1)};addEventListener('hashchange',hash);addEventListener('popstate',hash);
draw();friends();
// ---- new versions load by themselves, but never in the middle of a live party or while you are typing ----
const VER=new URL(document.currentScript.src).searchParams.get('v');let newer=false;
const calm=()=>!window.PARTY?.busy&&!['INPUT','TEXTAREA'].includes(document.activeElement?.tagName)&&!$('fname')?.value&&!$('ideatext')?.value;
async function fresh(){if(!newer)try{const v=(await(await fetch('version.json?t='+Date.now(),{cache:'no-store'})).json()).v;newer=!!v&&Number(v)>Number(VER)}catch(e){return}
 if(!newer||!calm())return;try{if(Date.now()-(+sessionStorage.getItem('gd-fresh')||0)<6e4)return;sessionStorage.setItem('gd-fresh',Date.now())}catch(e){return}location.reload()}
setTimeout(fresh,1500);setInterval(()=>{if(!document.hidden)fresh()},12e4);addEventListener('focus',fresh);addEventListener('pageshow',e=>{if(e.persisted)fresh()});
{const w=$('news');let seen='';try{seen=localStorage.getItem('gd-news')||''}catch(e){}w.classList.toggle('unread',seen!==w.dataset.n)}
window.APP={claimGuest,$,esc,tidy,merge,rpc,showScreen,hashTo,home,SITE,friends,load,sendScores,useInvite,leaveGame(){if(audio)audio.pause();cur=null;prac=null},name:()=>me()?.name||'',get data(){return S},clear(){board=null;tries={};days={};seeD=null;asks={in:[],out:[]};note=''},setData(x){S=x;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}draft=null;sync();if(cur)draw();else if(!$('home').hidden)draw()}};
addEventListener('DOMContentLoaded',hash);
}
