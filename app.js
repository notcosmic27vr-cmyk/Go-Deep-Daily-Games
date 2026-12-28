// Go Deep Daily: the daily games and the friends board
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const file=p=>p;
const img=(i,c)=>`<img ${c?`class="${c}"`:""} src="i/${i}" alt="" width="480" height="480">`;
const SITE='https://notcosmic27vr-cmyk.github.io/Go-Deep-Daily-Games/';
const GAMES={
 riddle:{n:'Riddle',sub:'Five clues',max:5,ic:'Torch',how:'What am I? Every wrong guess shows another clue. Fewer clues means more points.'},
 crafting:{n:'Crafting',sub:'What does it make?',max:5,ic:'Crafting Table Tier 3',how:'Name what this recipe makes. Some squares are hidden, and every wrong guess uncovers more.'},
 outline:{n:'Outline',sub:'Name the shape',max:5,ic:'Bow',how:'Name the item from its outline. Every wrong guess gives a hint.'},
 item:{n:'Item',sub:'Compare details',max:8,ic:'34268040.webp',how:'Guess any item. Each guess shows how close its details are to today’s item.'},
 recipe:{n:'Rebuild',sub:'Rebuild the grid',max:6,ic:'2',how:'Something is crafted in this shape. Pick a material, tap the squares, then check. Squares can be empty.'},
 picture:{n:'Picture',sub:'Name the pixels',max:6,ic:'3',how:'Name the item in the picture. It gets sharper after every wrong guess.'},
 sound:{n:'Sound',sub:'Name the noise',max:5,ic:'4',how:'What makes this sound in the game? Every wrong guess unlocks another clue.'}};
const icOf=n=>(ITEMS.find(x=>x.n===n)||ITEMS[0]).i;
for(const g of ['riddle','crafting','outline'])GAMES[g].ic=icOf(GAMES[g].ic);GAMES.item.ic=icOf('Iron Pickaxe');GAMES.recipe.ic=icOf('Crafting Table Tier 2');GAMES.picture.ic=icOf('Lantern');GAMES.sound.ic=icOf('Explosive Grenade');
const ORDER=Object.keys(GAMES),LIST={item:ITEMS,recipe:RECIPES,sound:SOUNDS,picture:ITEMS,riddle:ITEMS.filter(x=>x.c.length===5),crafting:RECIPES,outline:ITEMS.filter(x=>x.h)};

// one shuffled run through each list, then a fresh shuffle
const rnd=s=>()=>{s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const shuf=(n,seed)=>{const r=rnd(seed),a=[...Array(n).keys()];for(let i=n-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const clash=(a,b)=>a.includes(b)||b.includes(a);
// worked out day by day from the start, so an answer never comes back within 12 days
const memo={},order=(n,sd)=>memo[n+','+sd]||=shuf(n,sd),used={};let made=[];
function answers(d){for(let t=made.length;t<=d;t++){const out={},seen=[];['item','recipe','sound','picture','riddle','crafting','outline'].forEach((g,i)=>{const L=LIST[g],u=used[g]||=[];let k=t,a;do{a=L[order(L.length,SEED+i*101+Math.floor(k/L.length)*7919)[k%L.length]];k+=997}while(seen.some(s=>clash(s,a.n))||u.includes(a.n));out[g]=a;seen.push(a.n);u.push(a.n);if(u.length>12)u.shift()});made.push(out)}return made[d]}
const dayNo=()=>{const d=new Date();return Math.max(0,Math.round((Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())-Date.UTC(2026,11,28))/864e5))};

const worth=(g,n,won)=>won?Math.round(100*(GAMES[g].max-n+1)/GAMES[g].max):0;
const KEY='gd-puzzles';let S={day:-1,g:{},st:{}};
try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.g&&s.st)S=s}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}window.ACCT?.touch()};
let day,ANS,cur=null,prac=null,replay={},shown=null,paint=null,draft=null,audio=null;
function sync(){const d=dayNo();if(d!==day){day=d;ANS=answers(d);draft=null}if(S.day!==d){S.day=d;S.g={};save()}}
const ans=g=>prac&&prac.g===g?prac.a:ANS[g];
const COLOR={riddle:['#f0c98d','#2a1703','#a97c3f'],crafting:['#a63d1e','#fff','#5e1d0b'],outline:['#1b664d','#fff','#0c3a2b'],sound:['#4b3bb4','#fff','#281d70']},TOP=['riddle','crafting','outline','sound'];
const guesses=g=>prac&&prac.g===g?prac.list:(S.g[g]||=[]);
const right=(g,x)=>g==='recipe'?x.every((c,i)=>c===ans(g).g[i]):x===ans(g).n;
const state=g=>{const l=guesses(g);return l.length&&right(g,l[l.length-1])?'won':l.length>=GAMES[g].max?'lost':''};

function add(g,x){if(state(g))return;guesses(g).push(x);const s=state(g);
 if(!(prac&&prac.g===g)){if(s){const t=S.st[g]||={p:0,w:0,s:0,b:0,l:-9};t.p++;if(s==='won'){t.w++;t.s=t.l===day-1?t.s+1:1;t.l=day;t.b=Math.max(t.b,t.s)}else t.s=0;send(g,guesses(g).length,s==='won')}save()}
 if(g==='sound'&&!s){const n=guesses(g).length;if(ans(g).s[n]){draw();play(n);return}}
 draw()}

function tiles(){const old=shown!==null&&shown!==day;$('tiles').innerHTML=[...TOP,...ORDER.filter(g=>!TOP.includes(g))].map(g=>{const p=prac;prac=old?replay[shown+g]||{g,a:answers(shown)[g],list:[]}:null;const s=state(g),l=guesses(g).length;prac=p;const c=COLOR[g]||['var(--g2)','var(--g6)','var(--g1)'];
 return `<button class="tile ${COLOR[g]?'main':''}" data-g="${g}" style="--c:${c[0]};--i:${c[1]};--e:${c[2]}">${img(GAMES[g].ic)}<span><b>${GAMES[g].n}</b><span>${s==='won'?`Solved in ${l}`:s?'Out of guesses':l?`${GAMES[g].max-l} guesses left`:GAMES[g].sub}</span></span></button>`}).join('')
 const n=old?shown:day;$('dayn').textContent='Day '+(n+1);
 $('past').hidden=day<1;if(day>0)$('past').innerHTML=`<h2>Time machine</h2><p class="lede">Missed a day? Replay it. Old days don’t count towards your streak or score.</p><div class="days">${Array.from({length:Math.min(7,day+1)},(_,i)=>day-i).map(d=>`<button class="btn" data-d="${d}" aria-pressed="${d===n}">${d===day?'Today':'Day '+(d+1)}</button>`).join('')}</div>`}

function ask(names,ph){return `<div class="ask"><input id="q" class="txt" type="text" placeholder="${ph}" aria-label="${ph}" autocomplete="off" role="combobox" aria-expanded="false" aria-controls="opts"><ul id="opts" role="listbox" hidden></ul><p class="msg" id="msg" role="status"></p></div>`}
function wire(list){const q=$('q'),o=$('opts');if(!q)return;const g=cur,used=guesses(g);let hit=[],on=0,moved=0;
 const show=()=>{moved=0;const t=q.value.trim().toLowerCase();hit=list.filter(x=>!used.includes(x.n)&&x.n.toLowerCase().includes(t)).sort((a,b)=>(b.n.toLowerCase().startsWith(t)-a.n.toLowerCase().startsWith(t))||a.n.localeCompare(b.n));on=0;o.innerHTML=hit.map((x,i)=>`<li role="option" data-i="${i}" class="${i?'':'on'}">${x.i&&g!=='picture'&&g!=='outline'?img(x.i,'ic'):''}${esc(x.n)}</li>`).join('');o.hidden=!hit.length;q.setAttribute('aria-expanded',!!hit.length);if(q.getAttribute('aria-invalid')==='true')say(`${GAMES[g].max-used.length} of ${GAMES[g].max} guesses left`)};
 const say=(t,b)=>{$('msg').textContent=t;$('msg').className='msg'+(b?' bad':'');q.setAttribute('aria-invalid',!!b)};say(`${GAMES[g].max-used.length} of ${GAMES[g].max} guesses left`);
 const go=i=>{if(!hit[i]){const v=q.value.trim(),t=list.find(x=>x.n.toLowerCase()===v.toLowerCase());say(t?`You already guessed ${t.n}.`:`“${v}” is not on the list. Pick a name from the suggestions.`,1)}else{add(g,hit[i].n);$('q')?.focus({preventScroll:true})}};
 q.oninput=show;q.onclick=show;q.onblur=()=>setTimeout(()=>{o.hidden=true},150);
 q.onkeydown=e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();if(o.hidden){show();moved=1;return}moved=1;on=(on+(e.key==='ArrowDown'?1:-1)+hit.length)%hit.length;[...o.children].forEach((l,i)=>{l.classList.toggle('on',i===on);if(i===on)l.scrollIntoView({block:'nearest'})})}else if(e.key==='Enter'){e.preventDefault();if(!q.value.trim()&&!moved)return show();if(o.hidden&&hit.length)show();go(on)}else if(e.key==='Escape')o.hidden=true};
 o.onmousedown=e=>e.preventDefault();o.onclick=e=>{const l=e.target.closest('[data-i]');if(l)go(+l.dataset.i)}}

const setc=(a,b)=>{const s=a.filter(x=>b.includes(x)).length;return s===a.length&&a.length===b.length?'y':s?'w':'n'};
const numc=(a,b,f=x=>x||'None')=>[a===b?'y':'n',f(a)+(a===b?'':a<b?' ↑':' ↓')];
function compare(x,a){return [['Type',x.t===a.t?'y':'n',x.t],['Get it by',setc(x.w,a.w),x.w.join(', ')],['Made from',setc(x.m,a.m),x.m.join(', ')||'Nothing'],['Crafting table',...numc(x.b,a.b,v=>v?'Tier '+v:'None')],['Durability',...numc(x.d,a.d)],['Used in',...numc(x.u,a.u,v=>v+(v===1?' recipe':' recipes'))],['Name A–Z',x.n===a.n?'y':x.n[0]===a.n[0]?'w':'n',x.n[0]+(x.n===a.n?'':x.n.localeCompare(a.n)<0?' ↑':' ↓')]]}

function marks(x,a){const r=x.map((c,i)=>c===a[i]?'y':'n'),pool={};a.forEach((c,i)=>{if(c&&r[i]!=='y')pool[c]=(pool[c]||0)+1});x.forEach((c,i)=>{if(c&&r[i]==='n'&&pool[c]>0){pool[c]--;r[i]='w'}});return r}
const WORD={y:'right',w:'wrong place',n:'not here'};
function palette(a){const u=[...new Set(a.g.filter(Boolean))],all=Object.keys(MATS),r=shuf(all.length,a.n.length*131+a.n.charCodeAt(1));for(const i of r){if(u.length>=Math.max(6,new Set(a.g.filter(Boolean)).size+2))break;if(!u.includes(all[i]))u.push(all[i])}return u.sort((x,y)=>MATS[x][0].localeCompare(MATS[y][0]))}

const points=l=>worth(cur,l.length,true);
const typed=x=>x.c[0].replace(/^I am/,'It is').replace(/^I /,'It ').replace(/^You wear me/,'You wear it');
const VIEW={
riddle(a,l,s){const n=s?5:l.length+1;return `<ol class="clues">${a.c.map((c,i)=>`<li class="${i<n?'':'off'}">${i<n?esc(c):'Hidden clue'}</li>`).join('')}</ol>`+(s?end(cur,a,l,s):ask(0,'What am I?'))+wrong(a,l)},
crafting(a,l,s){const f=a.g.map((c,i)=>c?i:-1).filter(i=>i>=0),o=shuf(f.length,a.n.length*57+a.n.charCodeAt(0)).map(i=>f[i]),n=s?f.length:Math.ceil(f.length*(l.length+1)/5),seen=new Set(o.slice(0,n));
 return `<div class="grid big" style="grid-template-columns:repeat(${a.w},max-content)">${a.g.map((c,i)=>!c?'<span class="sq e" role="img" aria-label="Empty"></span>':seen.has(i)?`<span class="sq" role="img" aria-label="${MATS[c][0]}" title="${MATS[c][0]}">${img(MATS[c][1])}</span>`:'<span class="sq e hid" role="img" aria-label="Hidden"></span>').join('')}</div>`+(s?end(cur,a,l,s):ask(0,'What does it make?'))+wrong(a,l)},
outline(a,l,s){const h=[typed(a),a.m.length?'Made from '+a.m.join(', ').toLowerCase()+'.':'It is not made from anything.',`Starts with ${a.n[0]}.`];return `<canvas id="cv" class="pic" width="560" height="560" role="img" aria-label="${s?esc(a.n):'Outline of today’s item'}"></canvas>`+(s?end(cur,a,l,s):ask(0,'Type an item name'))+(s?'':h.slice(0,l.length).map(x=>`<p class="hint">Hint: ${esc(x)}</p>`).join(''))+wrong(a,l)},
item(a,l,s){return (s?end(cur,a,l,s):ask(ITEMS,'Type an item name'))+`<div>${l.map(n=>{const x=ITEMS.find(i=>i.n===n);return `<div class="guess"><h3>${img(x.i,'ic')}${esc(n)}</h3><div class="cells">${compare(x,a).map(c=>`<div class="cell ${c[1]}"><small>${c[0]}</small>${esc(c[2])}</div>`).join('')}</div></div>`}).reverse().join('')}</div>${l.length?key('Match','Partly right','No match. Arrows point to the answer: ↑ is higher or later, ↓ is lower or earlier'):''}`},
recipe(a,l,s){const p=palette(a);if(!draft||draft.k!==a.k||draft.n!==l.length){const last=l[l.length-1],m=last&&marks(last,a.g);draft={k:a.k,n:l.length,c:a.g.map((_,i)=>m&&m[i]==='y'?last[i]:'')}}if(!p.includes(paint)&&paint!=='')paint=p[0];
 const sq=(c,m,i)=>`<${i==null?'span':'button type="button"'} class="sq ${m||''} ${c?'':'e'}" ${i==null?'':`data-c="${i}"`} aria-label="${c?MATS[c][0]:'Empty'}${m?', '+WORD[m]:''}" ${i==null?'role="img"':''}>${c?img(MATS[c][1]):''}</${i==null?'span':'button'}>`;
 const cols=`style="grid-template-columns:repeat(${a.w},max-content)"`;const lm=l.length?marks(l[l.length-1],a.g):[];
 return (s?`<div class="grid big" ${cols}>${a.g.map(c=>sq(c)).join('')}</div>`:`<div class="craft"><div class="grid big" ${cols}>${draft.c.map((c,i)=>sq(c,lm[i]==='y'&&c===a.g[i]?'y':'',i)).join('')}</div><div><div class="pal">${p.map(c=>`<button type="button" data-p="${c}" aria-pressed="${paint===c}">${img(MATS[c][1],'ic')}${esc(MATS[c][0])}</button>`).join('')}<button type="button" data-p="" aria-pressed="${paint===''}" style="padding-left:12px">Erase</button></div><div class="row"><button class="btn go" id="check" ${draft.c.some(Boolean)?'':'disabled'}>Check recipe</button><button class="btn" id="fill">Fill empty squares</button></div>${l.length>=3?`<p class="hint">Hint: it is a ${esc(((ITEMS.find(i=>i.k===a.k)||{}).t||'Block').toLowerCase())}.</p>`:''}</div></div>`)
 +(s?end(cur,a,l,s):`<p class="msg">${GAMES.recipe.max-l.length} of ${GAMES.recipe.max} guesses left</p>`)
 +`<div class="old">${l.map(x=>{const m=marks(x,a.g);return `<div class="grid mini" ${cols}>${x.map((c,i)=>sq(c,m[i])).join('')}</div>`}).join('')}</div>${l.length?key('Right square','In the recipe, wrong square','Not here. ? means the square is not empty'):''}`},
picture(a,l,s){return `<canvas id="cv" class="pic" width="560" height="560" role="img" aria-label="${s?esc(a.n):'Pixelated picture of today’s item'}"></canvas>`+(s?end(cur,a,l,s):ask(ITEMS,'Type an item name'))+wrong(a,l)},
sound(a,l,s){const n=s?a.s.length:Math.min(a.s.length,l.length+1);return `<div class="clips">${a.s.map((c,i)=>`<button type="button" data-s="${i}" ${i<n?'':'disabled'}>${i<n?'Clue '+(i+1):'Locked'}</button>`).join('')}</div>`+(s?end(cur,a,l,s):ask(0,'What makes this sound?'))+(!s&&l.length>=a.s.length?`<p class="hint">Hint: ${{Mob:'it is a mob.',Item:'it is something you hold.',Block:'it is something you build.',World:'it is found in the world.'}[a.t]}</p>`:'')+wrong(a,l)}};
const wrong=(a,l)=>l.length?`<div class="chips">${l.map(n=>`<span class="${n===a.n?'y':''}">${esc(n)}</span>`).join('')}</div>`:'';
const key=(y,p,n)=>`<p class="key"><span><i class="y"></i>${y}</span><span><i class="w"></i>${p}</span><span><i></i>${n}</span></p>`;

function pixels(a,l,s){const cv=$('cv'),c=cv.getContext('2d'),im=new Image;im.onload=()=>{const n=s?0:[5,8,11,15,22,32][l.length];c.clearRect(0,0,560,560);if(!n){c.imageSmoothingEnabled=true;c.drawImage(im,40,40,480,480);return}
 const t=document.createElement('canvas');t.width=t.height=n;const x=t.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(im,0,0,n,n);c.imageSmoothingEnabled=false;c.drawImage(t,40,40,480,480)};im.src=file('i/'+a.i)}
function shade(a,s){const cv=$('cv'),c=cv.getContext('2d'),im=new Image;im.onload=()=>{c.clearRect(0,0,560,560);c.globalCompositeOperation='source-over';c.drawImage(im,40,40,480,480);if(!s){c.globalCompositeOperation='source-in';c.fillStyle='#0b1117';c.fillRect(0,0,560,560)}};im.src=file('i/'+a.i)}
function play(i){const a=ans('sound');if(audio)audio.pause();audio=new Audio(file('s/'+a.s[i]+'.mp3'));const b=document.querySelector(`[data-s="${i}"]`);b?.classList.add('play');audio.onended=audio.onpause=()=>b?.classList.remove('play');audio.play().catch(()=>b?.classList.remove('play'))}

function shareText(g){const l=guesses(g),a=ans(g),s=state(g),E={y:'🟩',w:'🟨',n:'⬛'};let body;
 if(g==='item')body=l.map(n=>compare(ITEMS.find(i=>i.n===n),a).map(c=>E[c[1]]).join('')).join('\n');
 else if(g==='recipe')body=l.map(x=>{const m=marks(x,a.g);return m.map((c,i)=>E[c]+((i+1)%a.w?'':'\n')).join('')}).join('\n').trim();
 else body=l.map(n=>n===a.n?'🟩':'🟥').join('');
 return `Go Deep ${GAMES[g].n} #${day+1} ${s==='won'?l.length:'X'}/${GAMES[g].max}${g==='riddle'&&s==='won'?` (${points(l)} points)`:''}\n${body}\n${SITE}`}
function end(g,a,l,s){const t=S.st[g]||{},p=!!prac,next=ORDER.find(x=>x!==g&&!S.g[x]?.length)||ORDER.find(x=>{if(x===g)return;const q=prac;prac=null;const r=!state(x);prac=q;return r});
 const ic=a.i||(ITEMS.find(i=>i.n===a.n)||{}).i;
 return `<div class="end ${s}" id="end" tabindex="-1">${ic?img(ic):''}<div><b>${esc(a.n)}</b><p>${g==='riddle'&&s==='won'?`+${points(l)} points. `:''}${s==='won'?`Solved in ${l.length} of ${GAMES[g].max}.`:'Out of guesses. That was the answer.'} ${p?'This one does not count towards your streak.':`Streak ${t.s||0}, best ${t.b||0}. Won ${t.w||0} of ${t.p||0}.`}</p></div><div class="row">${p?'':'<button class="btn go" id="share">Copy result</button>'}${next&&!p?`<button class="btn" data-g="${next}">Next: ${GAMES[next].n}</button>`:''}<button class="btn" id="prac">${prac?.d!=null?'Replay practice':p?'Another one':'Practice'}</button>${p?'<button class="btn" id="back">Today’s puzzle</button>':''}</div></div>`}

const HOW=g=>GAMES[g].how;
function draw(){sync();if(!cur){tiles();clock();return}const g=cur,a=ans(g),l=guesses(g),s=state(g);$('crumb').textContent=prac?(prac.d!=null?'Day '+(prac.d+1)+' replay':'Practice'):'Day '+(day+1);
 $('game').innerHTML=`<h2>${GAMES[g].n}</h2><p class="lede">${HOW(g)}</p>`+VIEW[g](a,l,s);
 if(g==='picture')pixels(a,l,s);if(g==='outline')shade(a,s);if(!s&&g!=='recipe')wire(g==='sound'?[...SOUNDS,...SOUND_EXTRA.map(n=>({n}))]:g==='crafting'?RECIPES:ITEMS);clock()}
function screen(v){$('home').hidden=v!=='home';$('play').hidden=v==='home';document.body.dataset.view=v}
const hashTo=h=>{try{history.pushState(null,'',h?'#'+h:location.pathname)}catch(e){}};
let homeY=0;
function open(g,quiet){if(audio)audio.pause();window.PARTY?.stop();window.ACCT?.stop();if(!cur&&!$('home').hidden)homeY=scrollY;cur=g;draft=null;const old=shown!==null&&shown!==day;prac=old?replay[shown+g]||={g,a:answers(shown)[g],list:[],d:shown}:null;screen('game');if(!quiet)hashTo(g);draw();scrollTo(0,0)}
function home(quiet){if(audio)audio.pause();window.PARTY?.stop();window.ACCT?.stop();cur=null;prac=null;screen('home');if(!quiet)hashTo('');draw();friends();scrollTo(0,homeY)}
$('home-btn').onclick=()=>home();$('tiles').onclick=e=>{const b=e.target.closest('[data-g]');if(b)open(b.dataset.g)};
$('past').onclick=e=>{const b=e.target.closest('[data-d]');if(b){shown=+b.dataset.d;tiles();$('tiles').scrollIntoView({block:'center'})}};
$('goparty').onclick=()=>{homeY=scrollY;PARTY.open()};
$('game').onclick=e=>{if(!cur)return;const b=e.target.closest('button');if(!b)return;const D=b.dataset;
 if(D.g)open(D.g);else if(D.s)play(+D.s);else if('p' in D){paint=D.p;draw()}
 else if(D.c){draft.c[D.c]=draft.c[D.c]===paint?'':paint;draw();document.querySelector(`[data-c="${D.c}"]`).focus({preventScroll:true})}
 else if(b.id==='fill'){draft.c=draft.c.map(c=>c||paint);draw()}else if(b.id==='check')add('recipe',[...draft.c]);
 else if(b.id==='prac'){const L=LIST[cur];let a;do a=L[Math.floor(Math.random()*L.length)];while(a.n===ANS[cur].n);prac={g:cur,a,list:[]};draft=null;draw()}
 else if(b.id==='back'){shown=null;open(cur,1)}
 else if(b.id==='share')navigator.clipboard.writeText(shareText(cur)).then(()=>b.textContent='Copied',()=>b.textContent='Could not copy')};
// ---- friends board ----
let F={me:null,fr:[],q:[]},board=null,note='';const FK='gd-puzzles-friends',ON=typeof SERVER!=='undefined'&&SERVER.url;
try{const f=JSON.parse(localStorage.getItem(FK));if(f&&f.fr)F=f}catch(e){}
const keep=()=>{try{localStorage.setItem(FK,JSON.stringify(F))}catch(e){}window.ACCT?.touch()};
async function rpc(f,b){const r=await fetch(SERVER.url+'/rest/v1/rpc/'+f,{method:'POST',headers:{apikey:SERVER.key,'Content-Type':'application/json'},body:JSON.stringify(b)});const t=await r.text();if(!r.ok){let m='';try{m=JSON.parse(t).message}catch(e){}throw Object.assign(new Error(m||'The friends server is not answering.'),{no:r.status>=400&&r.status<500})}return t?JSON.parse(t):null}
function send(g,n,won){if(!ON||!F.me)return;F.q.push([day,g,n,won]);keep();flush()}
let busy=false;async function flush(){if(!ON||!F.me||busy)return;busy=true;try{while(F.q.length){const [d,g,n,w]=F.q[0];try{await rpc('puzzle_score',{p_code:F.me.code,p_secret:F.me.secret,p_day:d,p_game:g,p_guesses:n,p_won:w})}catch(e){if(!e.no)throw e}F.q.shift();keep()}await load()}catch(e){note=e.message;friends()}busy=false}
async function join(n){F.me=await rpc('puzzle_join',{p_name:n});note='';keep();ORDER.forEach(g=>{const l=S.g[g]||[];if(l.length){const p=prac;prac=null;const s=state(g);prac=p;if(s)F.q.push([day,g,l.length,s==='won'])}});keep();await flush()}
async function load(){board=await rpc('puzzle_board',{p_codes:[F.me.code,...F.fr],p_from:Math.max(0,day-6)});note='';friends()}
const CODE=/^[A-Z2-9]{6}$/;
async function addFriend(raw){const c=(raw.match(/[A-Za-z2-9]{6}(?![A-Za-z0-9])/g)||[]).pop()?.toUpperCase()||'';
 if(!CODE.test(c))note='A friend code is 6 letters and numbers.';else if(c===F.me.code)note='That is your own code.';else if(F.fr.includes(c))note='They are already on your board.';else if(F.fr.length>=50)note='Your board is full.';
 else try{const f=await rpc('puzzle_board',{p_codes:[c],p_from:Math.max(0,day-6)});if(!f.length)note='No player has that code.';else{F.fr.push(c);F.t=Date.now();keep();await load();note=f[0].name+' added.'}}catch(e){note=e.message}
 friends()}
function friends(){const el=$('friends');el.hidden=!ON;if(!ON||cur)return;const typed=$('fcode')?.value||'';
 if(!F.me){if(!$('fname'))el.innerHTML=`<h2>Friends</h2><p class="lede">Pick a name to get a friend code, then compare scores every day. Anyone with your code can see your name and scores.</p><form id="fjoin" class="row"><input id="fname" class="txt" maxlength="20" placeholder="Your name" aria-label="Your name" autocomplete="nickname"><button class="btn go">Get my code</button></form><p class="msg" id="fnote" role="status"></p>`;$('fnote').textContent=note;return}
 const rows=(board||[]).map(p=>{const t={};let td=0,wk=0;p.scores.forEach(([d,g,n,w])=>{if(!GAMES[g])return;const x=worth(g,n,w);wk+=x;if(d===day){t[g]=w?n+'/'+GAMES[g].max:'missed';td+=x}});return {...p,t,td,wk}}).sort((a,b)=>b.td-a.td||b.wk-a.wk||a.name.localeCompare(b.name));
 el.innerHTML=`<h2>Friends</h2><p class="lede">Your code is <span class="code">${F.me.code}</span></p><div class="board">${rows.map((p,i)=>`<div class="pl ${p.code===F.me.code?'me':''}"><i>${i+1}</i><b>${esc(p.name)}</b><span class="wk">${p.wk} this week</span><span class="pt">${p.td}</span><span class="res">${ORDER.filter(g=>p.t[g]).map(g=>`<span>${GAMES[g].n} <em>${p.t[g]}</em></span>`).join('')||'Nothing finished today'}${p.code===F.me.code?'':`<button class="link" data-rm="${p.code}" aria-label="Remove ${esc(p.name)}" style="margin-left:auto">Remove</button>`}</span></div>`).join('')}</div><form id="fadd" class="row"><input id="fcode" class="txt" placeholder="Friend’s code" aria-label="Friend’s code" autocomplete="off"><button class="btn go">Add friend</button><button type="button" class="btn" id="finv">Copy invite link</button></form><p class="msg" role="status">${esc(note||(rows.length===1?'Add a friend to compare scores.':''))}</p>`;$('fcode').value=typed}
$('friends').onsubmit=async e=>{e.preventDefault();const b=e.target.querySelector('.go');b.disabled=true;
 if(e.target.id==='fjoin'){try{await join($('fname').value);if(F.inv){const c=F.inv;delete F.inv;keep();await addFriend(c)}}catch(x){note=x.message}friends()}
 else{const v=$('fcode').value;$('fcode').value='';await addFriend(v)}b.disabled=false};
$('friends').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.rm){F.fr=F.fr.filter(c=>c!==b.dataset.rm);F.t=Date.now();board=board.filter(p=>p.code!==b.dataset.rm);keep();friends()}
 else if(b.id==='finv')navigator.clipboard.writeText('Play Go Deep puzzles with me: '+SITE+'#friend-'+F.me.code).then(()=>b.textContent='Copied',()=>b.textContent='Could not copy')};
function invited(){const m=location.hash.match(/^#friend-([A-Za-z2-9]{6})$/);if(!m||!ON)return;try{history.replaceState(null,'',location.pathname)}catch(e){}if(F.me)addFriend(m[1]);else{F.inv=m[1].toUpperCase();keep();note='Pick a name to add the friend who invited you.';friends()}}
addEventListener('focus',()=>{if(ON&&F.me)flush()});
function clock(){const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1)-n,h=Math.floor(m/36e5),k=Math.floor(m/6e4)%60;$('when').textContent=`New puzzles in ${h}h ${k}m`}
setInterval(()=>{if(dayNo()!==day&&!prac)draw();else clock()},20000);
const hash=()=>{invited();const h=location.hash.slice(1);if(h==='account')ACCT.open(1);else if(/^party/.test(h))PARTY.open(h.slice(6),1);else if(GAMES[h]){if(h!==cur)open(h,1)}else if(!$('play').hidden)home(1)};addEventListener('hashchange',hash);addEventListener('popstate',hash);
draw();friends();flush();
window.APP={$,esc,rpc,screen,hashTo,home,SITE,leaveGame(){if(audio)audio.pause();cur=null;prac=null},name:()=>F.me?.name||'',join,get data(){return {S,F}},setData(x){S=x.S;F=x.F;try{localStorage.setItem(KEY,JSON.stringify(S));localStorage.setItem(FK,JSON.stringify(F))}catch(e){}board=null;draft=null;sync();if(cur)draw();else if(!$('home').hidden){draw();friends()}if(F.me)flush();else friends()}};
addEventListener('DOMContentLoaded',hash);
}
