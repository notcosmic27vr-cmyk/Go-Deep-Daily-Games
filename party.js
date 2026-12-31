"use strict";
// Boomshroom Party: live rooms. The server keeps the hidden fuse, the turns and the points; this page only shows them.
{
const {$,esc,rpc,showScreen,hashTo,home,SITE}=APP,KEY='gd-party';let me=null,v=null,timer=null,on=false,seen=-1,failed=0,invite='';
try{me=JSON.parse(sessionStorage.getItem(KEY))}catch(e){}
const keep=()=>{try{me?sessionStorage.setItem(KEY,JSON.stringify(me)):sessionStorage.removeItem(KEY)}catch(e){}};
const heart=h=>`<svg class="${h?'':'no'}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12V6l4-3h2l3 3 3-3h2l4 3v6z"/></svg>`;
// every seat gets a random Yeep: a new set for each room and each new game, the same for everyone in the room
const mix=()=>(v.live||v.room)+':'+(v.game||0),yeep=(n,view,cls)=>YEEP.img(mix(),n,view,cls);
// ---- sound: all of it is from the game ----
const VOL={music:.32,fuse:.28,tick:.5,count:.55,pass:.7,right:.4,turn:.35,wrong:.5,topic:.5,join:.5,win:.7},snd={},pref={music:true,fx:true};
try{Object.assign(pref,JSON.parse(localStorage.getItem('gd-sound')))}catch(e){}
const clip=k=>snd[k]||=Object.assign(new Audio('s/p-'+k+'.mp3'),{volume:VOL[k],loop:k==='music'||k==='fuse'});
function fx(k){if(!pref.fx||!on)return;const a=clip(k);a.currentTime=0;a.play().catch(()=>{})}
function boom(){if(!pref.fx||!on)return;const k=SOUNDS.find(s=>s.n==='Explosive Keg'),a=snd.boom||=new Audio('s/'+k.s[0]+'.mp3');a.volume=.6;a.currentTime=0;a.play().catch(()=>{})}
const loop=(k,go)=>{if(go){const a=clip(k);if(a.paused)a.play().catch(()=>{})}else snd[k]?.pause()};
const hush=()=>{for(const k in snd)snd[k].pause();clearInterval(beat);beat=null};
// one steady beat: 3, 2, 1 before a topic opens, then a tick that doubles once the fuse could go at any moment
let beat=null,ticks=0,openAt=0,lit=0,shownCount=0;
function pulse(){if(!on||!v||v.status!=='play'){clearInterval(beat);beat=null;return}const w=openAt-Date.now(),c=$('count');
 if(w>0){loop('fuse',false);const n=Math.ceil(w/1000);if(n<=3&&n!==shownCount){shownCount=n;if(c){c.textContent=n;c.hidden=false}fx('count')}return}
 if(shownCount){shownCount=0;if(c)c.hidden=true;show();if(v.turn===v.me)fx('turn')}
 loop('fuse',pref.fx);if(++ticks%(Date.now()-lit>12000?2:4)===0)fx('tick')}
const who=n=>v.players.find(p=>p.n===n);
const CLEAN=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
// ---- live typing: straight from browser to browser through the room's private channel. The slower copy through the database is the backup ----
let sent='',told=0,ws=null,wsFor='',beat2=0,again=0;
const cast=(event,payload)=>{if(ws?.readyState===1)ws.send(JSON.stringify({topic:'realtime:'+wsFor,event:'broadcast',ref:null,payload:{type:'broadcast',event,payload}}))};
function wire(k){if(k===wsFor)return;unwire();if(!k||!/^https/.test(SERVER.url))return;wsFor=k;const w=ws=new WebSocket(SERVER.url.replace('http','ws')+'/realtime/v1/websocket?apikey='+SERVER.key+'&vsn=1.0.0');
 w.onopen=()=>{w.send(JSON.stringify({topic:'realtime:'+k,event:'phx_join',ref:'1',join_ref:'1',payload:{config:{broadcast:{self:false,ack:false},presence:{key:''},postgres_changes:[],private:false}}}));beat2=setInterval(()=>w.readyState===1&&w.send('{"topic":"phoenix","event":"heartbeat","payload":{},"ref":"0"}'),25000)};
 w.onmessage=e=>{let m;try{m=JSON.parse(e.data)}catch(x){return}if(m.event!=='broadcast'||ws!==w||!v)return;const p=m.payload?.payload||{};if(m.payload?.event==='go')poll();else if(p.n===v.turn&&p.s===v.seq&&p.n!==v.me&&v.status==='play'){v.typing=String(p.t||'').slice(0,40);fastAt=Date.now();show()}};
 w.onclose=()=>{if(ws!==w)return;clearInterval(beat2);ws=null;wsFor='';clearTimeout(again);again=setTimeout(()=>on&&v?.live&&wire(v.live),4000)}}
function unwire(){clearInterval(beat2);clearTimeout(again);const w=ws;ws=null;wsFor='';w?.close()}
let fastAt=0;
function typing(){const t=$('pa');if(!me||!t||t.disabled||!t.dataset.can)return;bubble(t.value);cast('t',{n:v.me,s:v.seq,t:t.value.slice(0,40)});clearTimeout(told);told=setTimeout(()=>{const t=$('pa');if(!me||!t||t.disabled||t.value===sent)return;sent=t.value;rpc('party_type',{p_room:me.room,p_secret:me.secret,p_text:sent}).catch(()=>{})},220)}
const bubble=x=>{const b=document.querySelector('.seat.hot .typed');if(b)b.textContent=x.slice(-24)};
const say=(t,b)=>{const m=$('pmsg');if(m){m.textContent=t||'';m.className='msg'+(b?' bad':'')}};

function entry(note){full(false);$('crumb').textContent='Live game';const n=$('pname')?.value??APP.name(),c=$('pcode')?.value??invite;
 $('game').innerHTML=`<h2>Boomshroom Party</h2><p class="lede">Everyone shares one category. On your turn, name something that fits to score a point and pass the boomshroom. Once everyone has answered, the topic changes. Nobody knows when it will blow. If you are holding it, you lose a heart. Lose both and you are out.</p>
 <form id="pform"><label for="pname">Your name</label><input id="pname" class="txt" maxlength="16" autocomplete="nickname" style="margin:6px 0 18px"><label for="pcode">Room code, if a friend sent you one</label><input id="pcode" class="txt" maxlength="200" aria-describedby="pmsg" autocomplete="off" autocapitalize="characters" style="margin:6px 0 18px"><div class="row"><button class="btn go" id="pjoin" value="join">Join room</button><button class="btn" id="pmake" value="make">Make a new room</button></div><p class="msg" id="pmsg" role="status"></p></form>`;$('pname').value=n;$('pcode').value=c;$('pcode').oninput=()=>{const v=$('pcode').value,k=code();if(k!==v&&/party-/i.test(v))$('pcode').value=k;say(!v?'':/^[A-Z2-9]{5}$/.test(k)?'That looks like a room code.':/[01]/.test(k)?'Room codes never have a 0 or a 1.':k.length>5?'That is too long. A room code is 5 letters and numbers.':'')};if(note)say(note,1)}

// a clearing in the Mushroom Cave, one of six. Seats run clockwise in turn order, and you always sit at the front.
// CAM is the camera each picture was made with, so a spot on the ground can be turned into a spot on the picture: wide screens, then phones
const CAM=[{w:2592,h:1080,p:37,f:28.4,s:.075},{w:1560,h:1200,p:49,f:45,s:.05}].map(c=>({...c,p:c.p*Math.PI/180,k:c.h/2/Math.tan(c.f*Math.PI/360)}));
const spot=(x,z0,i)=>{const c=CAM[i],z=z0-30*Math.cos(c.p),y=-30*Math.sin(c.p),d=-(y*Math.sin(c.p)+z*Math.cos(c.p)),u=y*Math.cos(c.p)-z*Math.sin(c.p);return [50+x/d*c.k/c.w*100,50+c.s*100-u/d*c.k/c.h*100,100/d*c.k/c.h]};
const place=(x,z,mx=x,mz=z)=>{const a=spot(x,z,0),b=spot(mx,mz,1);return `--x:${a[0].toFixed(2)}%;--y:${a[1].toFixed(2)}%;--u:${a[2].toFixed(3)}cqh;--mx:${b[0].toFixed(2)}%;--my:${b[1].toFixed(2)}%;--mu:${b[2].toFixed(3)}cqh`};
// how far the circle reaches sideways and in depth, for wide screens and for phones
const around=(t,N)=>{const [a,b,c,d]=N<4?[5.4,4.2,3.3,5.2]:N<7?[7.4,4.9,3.7,6]:[8.7,5.5,4.3,7.1],x=Math.cos(t),z=Math.sin(t),k=1+.16*z;return place(x*a*k,3.95-b+z*b,x*c*k,5.2-d+z*d)},held=t=>place(Math.cos(t)*1.3,-.4+Math.sin(t)*.9);
// the same spots on the ground, for the 3D arena: [wide screens, phones]
const ground=(t,N)=>{const [a,b,c,d]=N<4?[5.4,4.2,3.3,5.2]:N<7?[7.4,4.9,3.7,6]:[8.7,5.5,4.3,7.1],x=Math.cos(t),z=Math.sin(t),k=1+.16*z;return [[x*a*k,3.95-b+z*b],[x*c*k,5.2-d+z*d]]};
const ballTo=(t,live)=>{const x=t===null?0:Math.cos(t)*1.3,z=t===null?-.4:-.4+Math.sin(t)*.9;window.A3D?.ball(x,z,live)};
let where={};
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`,ICON={leave:icon('M4 3h9v3H7v12h6v3H4zM15 7l6 5-6 5v-3h-5v-4h5z'),music:icon('M9 4l11-2v13.5a3.2 3.2 0 1 1-2.6-3.1V7L11.6 8v10a3.2 3.2 0 1 1-2.6-3.1z'),fx:icon('M3 9h4l6-5v16l-6-5H3zM15.5 8.5a5 5 0 0 1 0 7zM18 5a9 9 0 0 1 0 14l-1-1.7a7 7 0 0 0 0-10.6z')};
const corner=()=>`<div class="corner"><button data-a="leave" title="Leave room" aria-label="Leave room">${ICON.leave}</button>${[['music','Music'],['fx','Sounds']].map(([k,n])=>`<button data-a="${k}" title="${n}" aria-label="${n}" aria-pressed="${pref[k]}">${ICON[k]}</button>`).join('')}</div>`;
// one page for the lobby, the game and the end: the clearing fills the window and everything else sits in it
function arena(){const L=v.status==='lobby'?v.players:v.players.filter(p=>p.playing||p.n===v.me),at=Math.max(0,L.findIndex(p=>p.n===v.me)),N=L.length,cave=YEEP.roll(mix(),6);where={};
 return `<div class="arena ${v.status}" id="ring" style="--cave:url(d/cave${cave}.webp);--cave-m:url(d/cave${cave}-m.webp)"><div class="world ${N>6?'nmany':''}">${L.map((p,i)=>{const t=Math.PI/2+2*Math.PI*((i-at+N)%N)/N,turn=Math.abs(Math.atan2(Math.cos(t),-Math.sin(t))),view=v.status!=='play'?0:turn<.75?0:turn<2.2?1:2;where[p.n]=t;return `<div class="seat ${Math.cos(t)>.05?'flip':''} ${Math.sin(t)<-.85?'far':''}" data-seat="${p.n}" style="${around(t,N)};--z:${10+Math.round(5*Math.sin(t))}"><i class="spot"></i>${yeep(p.n,view,'shade')}${yeep(p.n,view,'body')}<span class="typed" aria-hidden="true"></span><div class="tag"><b>${esc(p.name)}</b><span class="hearts"></span></div><em></em></div>`}).join('')}<div class="ball" id="ball" style="${place(0,-.4)}"><i class="spot"></i><img src="d/ball.webp" alt="" width="360" height="360"><b id="word"></b></div></div><div class="topic"><small><span id="ptopic"></span><span id="pleft"></span></small><p class="prompt" id="pprompt"></p></div>${corner()}<div class="count" id="count" aria-hidden="true" hidden></div><div class="dock"><p class="turn" id="pturn" role="status"></p>${v.status==='play'?'<form id="panswer"><input id="pa" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" enterkeyhint="send" aria-label="Your answer" disabled><button id="psend" disabled>Send</button></form>':`<div class="go-row">${v.me===v.host?`<button class="plank go" data-a="start" ${v.players.length<2?'disabled':''}>${v.players.length<2?'Waiting for players':v.status==='over'?'Play again':'Start the game'}</button>`:''}<button class="plank" data-a="invite">Copy invite link</button></div>`}<p class="msg" id="pmsg" role="status"></p></div></div>`}
// phones: stay above the keyboard
const fit=()=>{const w=window.visualViewport,r=$('ring');if(r&&w){r.style.height=w.height+'px';r.style.top=w.offsetTop+'px'}};window.visualViewport?.addEventListener('resize',fit);window.visualViewport?.addEventListener('scroll',fit);
const sit=p=>{const el=document.querySelector(`[data-seat="${p.n}"]`);if(!el)return;const play=v.status==='play',go=openAt<=Date.now(),h=el.querySelector('.hearts'),e=el.querySelector('em'),b=el.querySelector('.typed'),hot=play?p.n===v.turn:v.status==='over'&&p.n===v.winner,L=v.last;
 el.classList.toggle('hot',hot);el.classList.toggle('typing',play&&hot&&go);el.classList.toggle('out',play&&p.hearts<1);el.classList.toggle('me',p.n===v.me);el.classList.toggle('away',!!p.away);window.A3D?.state(p.n,{hot,out:play&&p.hearts<1,away:!!p.away});
 if(hot&&p.n!==v.me||!hot){const t=play&&hot&&go?(v.typing||'').slice(-24):'';if(b.textContent!==t)b.textContent=t}
 const k=play?p.hearts:'-';if(h.dataset.h!==String(k)){h.dataset.h=k;h.innerHTML=play?heart(p.hearts>0)+heart(p.hearts>1):'';if(play){h.setAttribute('role','img');h.setAttribute('aria-label',p.hearts+' hearts')}}
 const t=play?p.said||'':v.status==='over'?(p.playing?p.points+(p.points===1?' point':' points'):''):p.n===v.host?'Host':'';if(e.textContent!==t)e.textContent=t;e.hidden=!t;e.className=(play?L?.kind==='ok'&&L.who===p.n:hot)?'new':''};

let built='',wasAt=0;const page=document.documentElement.classList,full=x=>{page.toggle('full',x);page.toggle('woods',!x)};
function show(){$('crumb').textContent='Room '+v.room;full(true);const g=$('game'),key=[v.room,v.status,v.host,v.players.map(p=>p.n+p.name+p.playing).join()].join('|');
 if(built!==key||!$('ring')){built=key;const old=$('pa'),kept=old&&{v:old.value,f:old===document.activeElement};g.innerHTML=arena();if(kept&&$('pa')){$('pa').value=kept.v;if(kept.f){$('pa').disabled=false;$('pa').focus({preventScroll:true})}}fit();window.A3D?.mount($('ring'),YEEP.roll(mix(),6),Object.entries(where).map(([n,t])=>({name:+n,at:ground(t,Object.keys(where).length)})));if($('pa'))$('pa').oninput=typing}
 v.players.forEach(sit);const L=v.last;
 if(v.status!=='play'){const over=v.status==='over',n=v.players.length;$('ptopic').textContent=over?'Game over':'Room code';$('pleft').textContent=over?'Room '+v.room:n+' of 10';$('pprompt').textContent=over?(v.winner?(v.winner===v.me?'You win!':(who(v.winner)?.name||'Someone')+' wins!'):'Nobody survived'):v.room;$('pprompt').classList.toggle('big',!over);
  $('pturn').className='turn';$('pturn').textContent=news||(over&&L?.kind==='boom'?`It blew up on ${L.who===v.me?'you':who(L.who)?.name||'someone'}.`:'')||(v.me===v.host?(n<2?'Send the code or the invite link to your friends.':''):`Waiting for ${who(v.host)?.name||'the host'} to start${over?' another':''}.`);return}
 const mine=v.turn===v.me,wait=openAt>Date.now(),q=$('pa'),can=mine&&!wait,blew=wait&&L?.kind==='boom';
 $('ptopic').textContent='Topic '+v.topic;$('pleft').textContent=v.players.filter(p=>p.playing&&p.hearts>0).length+' left';$('pprompt').textContent=v.prompt;
 $('pturn').className='turn'+(mine?' you':'');$('pturn').textContent=(blew?`Boom! ${L.who===v.me?'You lose':(who(L.who)?.name||'Someone')+' loses'} a heart. `:wait&&L?.kind==='ok'?'Everyone answered. New topic! ':'')+(wait?(mine?'You go first.':(who(v.turn)?.name||'Someone')+' goes first.'):mine?'Your turn. Answer to pass it on!':(who(v.turn)?.name||'Someone')+' is holding it.');
 const b=$('ball');if(where[v.turn]!==undefined)b.style.cssText=wait?place(0,-.4):held(where[v.turn]);
 ballTo(wait?null:where[v.turn],!wait);b.classList.toggle('rest',wait);b.classList.toggle('live',!wait);$('psend').disabled=!can;
 const me_=v.players.find(p=>p.n===v.me),alive=!!me_&&me_.playing&&me_.hearts>0,had=!!q.dataset.can;q.disabled=!alive;if(can&&!had){q.dataset.can=1;sent='';q.focus({preventScroll:true});typing()}else if(!can&&had){delete q.dataset.can;q.value=''}if(!alive)q.value=''
 q.placeholder=can?'Type an answer':alive?'Type ahead, only you see it':'Wait for the next game';
 if(wait||wasAt!==v.turn)say(blew&&L.missed?.length?'You could have said: '+L.missed.join(', '):'');wasAt=v.turn}
function burst(n){const r=$('ring'),s=document.querySelector(`[data-seat="${n}"]`);if(!r||!s)return;const b=document.createElement('div');b.className='burst';b.style.cssText=held(where[n]);b.innerHTML=Array.from({length:12},(_,i)=>`<i style="--a:${i*30}deg"></i>`).join('');r.querySelector('.world').append(b);s.classList.add('hurt');setTimeout(()=>{b.remove();s.classList.remove('hurt')},700)}
// the answer rides on the boomshroom to the next player
let wordOff=0;
function ride(t){const w=$('word');if(!w)return;w.textContent=t;w.classList.remove('go');void w.offsetWidth;w.classList.add('go');clearTimeout(wordOff);wordOff=setTimeout(()=>{w.textContent='';w.classList.remove('go')},1700)}

let sig='',news='';
function take(x){if(!x)return;const o=v&&v.room===x.room?v:null;if(o&&o.seq===x.seq&&Date.now()-fastAt<1500)x.typing=o.typing;v=x;wire(v.live);loop('music',pref.music);
 const s=JSON.stringify([v.seq,v.status,v.host,v.turn,v.typing,v.players.map(p=>[p.n,p.hearts,p.points,p.playing,p.away,p.said])]);if(s===sig)return;sig=s;
 const fresh=!o||o.seq!==v.seq,L=v.last;if(v.status==='play'&&fresh){openAt=v.wait>0?Date.now()+v.wait*1000:0;if(!o||L?.kind!=='ok')lit=openAt||Date.now()}
 if(!o)news='';else if(v.status!=='play'){const a=v.players.filter(p=>!o.players.some(q=>q.n===p.n)),b=o.players.filter(p=>!v.players.some(q=>q.n===p.n)),L=x=>x.map(p=>p.name).join(', ');if(a.length||b.length)news=[a.length?L(a)+' joined.':'',b.length?L(b)+' left.':''].join(' ').trim()}else news='';
 show();if(v.status==='play'){if(!beat){ticks=shownCount=0;beat=setInterval(pulse,250)}}else{clearInterval(beat);beat=null;loop('fuse',false)}
 if(!o){fx('join');return}
 if(v.players.length>o.players.length)fx('join');
 if(fresh){if(L?.kind==='boom'&&o.status==='play'){boom();if(v.status==='play')burst(L.who)}else if(L?.kind==='ok'&&o.status==='play'){fx('pass');ride(L.said);fx(v.topic!==o.topic?'topic':'right');if(!openAt&&v.turn===v.me)fx('turn')}
  if(v.status==='over'&&o.status==='play')setTimeout(()=>fx('win'),900)}}
async function poll(){clearTimeout(timer);if(!on||!me)return;const id=me.secret;try{const x=await rpc('party_state',{p_room:me.room,p_secret:me.secret});if(!on||me?.secret!==id)return;failed=0;take(x)}catch(e){if(!on||me?.secret!==id)return;if(e.no){me=null;v=null;sig='';built='';window.A3D?.stop();hush();keep();entry('You are no longer in that room.');return}if(++failed>2)say('Lost the connection. Trying again…',1)}
 timer=setTimeout(poll,document.hidden?4000:v?.status!=='play'?1800:v.turn===v.me?900:600)}

function open(code,quiet){[0,1,2].forEach(YEEP.load);APP.leaveGame();window.ACCT?.stop();on=true;sig='';if(code&&/^[A-Z2-9]{5}$/i.test(code)){invite=code.toUpperCase();if(me&&me.room!==invite){me=null;keep()}}showScreen('party');if(!quiet)hashTo('party');scrollTo(0,0);if(me){$('game').innerHTML='<h2>Boomshroom Party</h2><p class="lede">Joining your room…</p>';poll()}else entry()}
function stop(){on=false;full(false);page.remove('woods');unwire();clearTimeout(timer);hush();built=''}
// takes a pasted invite link, small letters, spaces or dashes
const code=()=>{const v=$('pcode').value;return (v.match(/party-(\w{5})/i)?.[1]||v.replace(/[^a-z0-9]/gi,'')).toUpperCase()};
async function enter(kind){const n=$('pname').value.trim(),c=code();if(!n){say('Type a name first.',1);$('pname').focus();return}if(kind==='join'&&!/^[A-Z2-9]{5}$/.test(c)){say(c?'A room code is 5 letters and numbers.':'Type a room code, or make a new room.',1);$('pcode').focus();return}
 const bt=$(kind==='join'?'pjoin':'pmake'),bn=bt.textContent;bt.textContent=kind==='join'?'Joining…':'Making a room…';$('pjoin').disabled=$('pmake').disabled=true;try{const r=await rpc(kind==='join'?'party_join':'party_make',kind==='join'?{p_room:c,p_name:n}:{p_name:n});if(!on||!bt.isConnected){rpc('party_leave',{p_room:r.room,p_secret:r.secret}).catch(()=>0);return} // went back while it was loading
  me={room:r.room,secret:r.secret};keep();sig='';take(r.view);poll()}catch(e){if(!bt.isConnected)return;say(e.message,1);bt.textContent=bn;$('pjoin').disabled=$('pmake').disabled=false}}
let sending=false;
// the box is never switched off while sending: that closes the keyboard on a phone
async function answer(x){if(sending||!x.trim()||!$('pa').dataset.can)return;const t=x.trim(),q=$('pa');clearTimeout(told);q.value=t;sending=true;try{const r=await rpc('party_answer',{p_room:me.room,p_secret:me.secret,p_text:t});if(r.say){q.value='';typing();q.focus();take(r.view);fx('wrong');say(`“${t}”: ${r.say}`,1)}else{take(r.view);cast('go',{})}}catch(e){say(e.message,1)}finally{sending=false}}
// pressing Send leaves the keyboard open
$('game').addEventListener('pointerdown',e=>{if(e.target.closest('#psend'))e.preventDefault()});
$('game').addEventListener('submit',e=>{if(e.target.id==='pform'){e.preventDefault();enter(e.submitter?.value||'join')}else if(e.target.id==='panswer'){e.preventDefault();answer($('pa').value)}});
$('game').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='music'||a==='fx'){pref[a]=!pref[a];try{localStorage.setItem('gd-sound',JSON.stringify(pref))}catch(x){}b.setAttribute('aria-pressed',pref[a]);if(a==='music')loop('music',pref.music);else if(!pref.fx)for(const k in snd)if(k!=='music')snd[k].pause();return}
 if(a==='start'){b.disabled=true;try{take(await rpc('party_start',{p_room:me.room,p_secret:me.secret}))}catch(x){b.disabled=false;say(x.message,1)}}
 else if(a==='invite')navigator.clipboard.writeText(`Join my Boomshroom Party: ${SITE}#party-${v.room}`).then(()=>say('Invite link copied.'),()=>say('Could not copy. The room code is '+v.room+'.',1));
 else if(a==='leave'){const m=me;me=null;v=null;sig='';built='';unwire();hush();keep();clearTimeout(timer);invite='';entry();rpc('party_leave',{p_room:m.room,p_secret:m.secret}).catch(()=>{})}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on&&me)poll()});
window.PARTY={open,stop,get busy(){return on&&!!me}};
}
