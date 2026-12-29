"use strict";
// Boomshroom Party: live rooms. The server keeps the hidden fuse, the turns and the points; this page only shows them.
{
const {$,esc,rpc,showScreen,hashTo,home,SITE}=APP,KEY='gd-party';let me=null,v=null,timer=null,on=false,seen=-1,failed=0,invite='';
try{me=JSON.parse(sessionStorage.getItem(KEY))}catch(e){}
const keep=()=>{try{me?sessionStorage.setItem(KEY,JSON.stringify(me)):sessionStorage.removeItem(KEY)}catch(e){}};
const heart=h=>`<svg class="${h?'':'no'}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12V6l4-3h2l3 3 3-3h2l4 3v6z"/></svg>`;
// every seat gets a random Yeep: a new set for each room and each new game, the same for everyone in the room
const mix=()=>(v.live||v.room)+':'+(v.game||0),yeep=(n,view,cls)=>YEEP.img(mix(),n,view,cls),face=n=>`<span class="face">${yeep(n)}</span>`;
// ---- sound: all of it is from the game ----
const VOL={music:.32,fuse:.28,tick:.5,count:.55,pass:.7,right:.4,turn:.35,wrong:.5,topic:.5,join:.5,win:.7},snd={},pref={music:true,fx:true};
try{Object.assign(pref,JSON.parse(localStorage.getItem('gd-sound')))}catch(e){}
const clip=k=>snd[k]||=Object.assign(new Audio('s/p-'+k+'.mp3'),{volume:VOL[k],loop:k==='music'||k==='fuse'});
function fx(k){if(!pref.fx||!on)return;const a=clip(k);a.currentTime=0;a.play().catch(()=>{})}
function boom(){if(!pref.fx||!on)return;const k=SOUNDS.find(s=>s.n==='Explosive Keg'),a=snd.boom||=new Audio('s/'+k.s[0]+'.mp3');a.volume=.6;a.currentTime=0;a.play().catch(()=>{})}
const loop=(k,go)=>{if(go){const a=clip(k);if(a.paused)a.play().catch(()=>{})}else snd[k]?.pause()};
const hush=()=>{for(const k in snd)snd[k].pause();clearInterval(beat);beat=null};
const toggles=()=>`<button class="btn" data-a="music" aria-pressed="${pref.music}">Music ${pref.music?'on':'off'}</button><button class="btn" data-a="fx" aria-pressed="${pref.fx}">Sounds ${pref.fx?'on':'off'}</button>`;
// one steady beat: 3, 2, 1 before a topic opens, then a tick that doubles once the fuse could go at any moment
let beat=null,ticks=0,openAt=0,lit=0,shownCount=0;
function pulse(){if(!on||!v||v.status!=='play'){clearInterval(beat);beat=null;return}const w=openAt-Date.now(),c=$('count');
 if(w>0){loop('fuse',false);const n=Math.ceil(w/1000);if(n<=3&&n!==shownCount){shownCount=n;if(c){c.textContent=n;c.hidden=false}fx('count')}return}
 if(shownCount){shownCount=0;if(c)c.hidden=true;show();if(v.turn===v.me)fx('turn')}
 loop('fuse',pref.fx);if(++ticks%(Date.now()-lit>12000?2:4)===0)fx('tick')}
const who=n=>v.players.find(p=>p.n===n),nm=n=>n===v.me?'You':esc(who(n)?.name||'Someone');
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
function typing(){const t=$('pa');if(!me||!t||t.disabled)return;bubble(t.value);cast('t',{n:v.me,s:v.seq,t:t.value.slice(0,40)});clearTimeout(told);told=setTimeout(()=>{const t=$('pa');if(!me||!t||t.disabled||t.value===sent)return;sent=t.value;rpc('party_type',{p_room:me.room,p_secret:me.secret,p_text:sent}).catch(()=>{})},220)}
const bubble=x=>{const b=document.querySelector('.seat.hot .typed');if(b)b.textContent=x.slice(-24)};
const say=(t,b)=>{const m=$('pmsg');if(m){m.textContent=t||'';m.className='msg'+(b?' bad':'')}};

function entry(note){$('crumb').textContent='Live game';const n=$('pname')?.value??APP.name(),c=$('pcode')?.value??invite;
 $('game').innerHTML=`<h2>Boomshroom Party</h2><p class="lede">Everyone shares one category. On your turn, name something that fits to score a point and pass the boomshroom. Once everyone has answered, the topic changes. Nobody knows when it will blow. If you are holding it, you lose a heart. Lose both and you are out.</p>
 <form id="pform"><label for="pname">Your name</label><input id="pname" class="txt" maxlength="16" autocomplete="nickname" style="margin:6px 0 18px"><label for="pcode">Room code, if a friend sent you one</label><input id="pcode" class="txt" maxlength="8" autocomplete="off" autocapitalize="characters" style="margin:6px 0 18px"><div class="row"><button class="btn go" id="pjoin" value="join">Join room</button><button class="btn" id="pmake" value="make">Make a new room</button></div><p class="msg" id="pmsg" role="status"></p></form>`;$('pname').value=n;$('pcode').value=c;if(note)say(note,1)}

const room=()=>`<div class="row acts"><button class="btn" data-a="invite">Copy invite link</button>${toggles()}<button class="btn" data-a="leave">Leave room</button></div><p class="msg" id="pmsg" role="status"></p>`;
// a clearing in the Mushroom Cave, one of six. Seats run clockwise in turn order, and you always sit at the front.
// CAM is the camera each picture was made with, so a spot on the ground can be turned into a spot on the picture: wide screens, then phones
const CAM=[{w:672,h:650,p:37,f:28.2,s:.1},{w:360,h:600,p:47,f:37,s:.115}].map(c=>({...c,p:c.p*Math.PI/180,k:c.h/2/Math.tan(c.f*Math.PI/360)}));
const spot=(x,z0,i)=>{const c=CAM[i],z=z0-30*Math.cos(c.p),y=-30*Math.sin(c.p),d=-(y*Math.sin(c.p)+z*Math.cos(c.p)),u=y*Math.cos(c.p)-z*Math.sin(c.p);return [50+x/d*c.k/c.w*100,50+c.s*100-u/d*c.k/c.h*100,100/d*c.k/c.w]};
const place=(x,z,mx=x,mz=z)=>{const a=spot(x,z,0),b=spot(mx,mz,1);return `--x:${a[0].toFixed(2)}%;--y:${a[1].toFixed(2)}%;--u:${a[2].toFixed(3)}cqw;--mx:${b[0].toFixed(2)}%;--my:${b[1].toFixed(2)}%;--mu:${b[2].toFixed(3)}cqw`};
// how far the circle reaches sideways and in depth, for wide screens and for phones
const around=(t,N)=>{const [a,b,c,d]=N<4?[4.4,4.2,3.5,4.4]:N<7?[5.3,5.4,3.8,5.5]:[6.4,6,4,6.8],x=Math.cos(t),z=Math.sin(t);return place(x*a,z*b-.35,x*c,z*d)},held=t=>place(Math.cos(t)*1.3,.7+Math.sin(t)*.8);
let where={};
function ring(){const L=v.players.filter(p=>p.playing||p.n===v.me),at=Math.max(0,L.findIndex(p=>p.n===v.me)),N=L.length;where={};
 return `<div class="ring n${N>6?'many':N}" id="ring" style="--cave:url(d/cave${YEEP.roll(mix(),6)}.webp);--cave-m:url(d/cave${YEEP.roll(mix(),6)}-m.webp)"><div class="topic"><small><span id="ptopic"></span><span id="pleft"></span></small><p class="prompt" id="pprompt"></p></div>${L.map((p,i)=>{const t=Math.PI/2+2*Math.PI*((i-at+N)%N)/N,turn=Math.abs(Math.atan2(Math.cos(t),-Math.sin(t))),view=turn<.75?0:turn<2.2?1:2;where[p.n]=t;return `<div class="seat ${Math.cos(t)>.05?'flip':''}" data-seat="${p.n}" style="${around(t,N)};--z:${10+Math.round(5*Math.sin(t))}"><i class="spot"></i>${yeep(p.n,view,'shade')}${yeep(p.n,view,'body')}<span class="typed" aria-hidden="true"></span><div class="tag"><b>${esc(p.name)}</b><span class="hearts"></span></div><em></em></div>`}).join('')}<div class="ball" id="ball" style="${place(0,.7)}"><i class="spot"></i><img src="d/ball.webp" alt="" width="360" height="360"><b id="word"></b></div><div class="count" id="count" aria-hidden="true" hidden></div></div>`}
const sit=p=>{const el=document.querySelector(`[data-seat="${p.n}"]`);if(!el)return;const go=openAt<=Date.now(),h=el.querySelector('.hearts'),e=el.querySelector('em'),b=el.querySelector('.typed'),hot=p.n===v.turn,L=v.last;
 el.classList.toggle('hot',hot);el.classList.toggle('typing',hot&&go);el.classList.toggle('out',p.hearts<1);el.classList.toggle('me',p.n===v.me);el.classList.toggle('away',!!p.away);
 if(hot&&p.n!==v.me||!hot){const t=hot&&go?(v.typing||'').slice(-24):'';if(b.textContent!==t)b.textContent=t}
 if(h.dataset.h!==String(p.hearts)){h.dataset.h=p.hearts;h.innerHTML=heart(p.hearts>0)+heart(p.hearts>1);h.setAttribute('role','img');h.setAttribute('aria-label',p.hearts+' hearts')}
 const t=p.said||'';if(e.textContent!==t)e.textContent=t;e.hidden=!t;e.className=L?.kind==='ok'&&L.who===p.n?'new':''};

let built='',wasAt=0;
function show(){$('crumb').textContent='Room '+v.room;const g=$('game'),key=[v.room,v.status,v.host,v.players.map(p=>p.n+p.name+p.playing).join()].join('|');
 if(v.status==='lobby'){g.innerHTML=`<h2>Boomshroom Party</h2><p class="lede">Send the code or the invite link to your friends. 2 to 10 players.</p><div class="roomcode"><small>Room code</small><span class="code">${esc(v.room)}</span></div><p class="here" role="status">${v.players.length} of 10 here <b>${esc(news)}</b></p><div class="slots">${v.players.map(p=>`<div class="slot ${p.n===v.me?'me':''} ${p.away?'away':''}">${face(p.n)}<b>${esc(p.name)}</b>${p.n===v.host?'<em>Host</em>':''}</div>`).join('')}${'<div class="slot free"></div>'.repeat(Math.max(0,10-v.players.length))}</div><div class="go-row">${v.me===v.host?`<button class="btn go" data-a="start" ${v.players.length<2?'disabled':''}>${v.players.length<2?'Waiting for players':'Start the game'}</button>`:`<p>Waiting for ${nm(v.host)} to start.</p>`}</div>${room()}`;built=key;return}
 if(v.status==='over'){const r=v.players.filter(p=>p.playing).sort((a,b)=>(b.n===v.winner)-(a.n===v.winner)||b.points-a.points);
  g.innerHTML=`<div class="champ">${v.winner?face(v.winner):'<img src="d/ball.webp" alt="" width="360" height="360">'}</div><p class="prompt">${v.winner?(v.winner===v.me?'You win!':nm(v.winner)+' wins!'):'Nobody survived'}</p><p class="turn">${v.last?.kind==='boom'?`It blew up on ${v.last.who===v.me?'you':nm(v.last.who)}.`:''}</p><div class="board">${r.map((p,i)=>`<div class="pl ${p.n===v.me?'me':''}">${face(p.n)}<b>${esc(p.name)}</b><span class="wk">${p.points===1?'point':'points'}</span><span class="pt">${p.points}</span></div>`).join('')}</div><div class="go-row">${v.me===v.host?`<button class="btn go" data-a="start" ${v.players.length<2?'disabled':''}>${v.players.length<2?'Waiting for players':'Play again'}</button>`:`<p>Waiting for ${nm(v.host)} to start another.</p>`}</div>${room()}`;built=key;return}
 if(built!==key||!$('ring')){built=key;g.innerHTML=`${ring()}<p class="turn" id="pturn" role="status"></p>
 <form class="ask" id="panswer"><input id="pa" class="txt" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="40" aria-label="Your answer" disabled><p class="msg" id="pmsg" role="status"></p></form><div class="row acts">${toggles()}<button class="btn" data-a="leave">Leave room</button></div>`;
  $('pa').oninput=typing}
 const mine=v.turn===v.me,wait=openAt>Date.now(),L=v.last,q=$('pa'),can=mine&&!wait,blew=wait&&L?.kind==='boom';
 $('ptopic').textContent='Topic '+v.topic;$('pleft').textContent=v.players.filter(p=>p.playing&&p.hearts>0).length+' left';$('pprompt').textContent=v.prompt;v.players.forEach(sit);
 $('pturn').className='turn'+(mine?' you':'');$('pturn').textContent=(blew?`Boom! ${L.who===v.me?'You lose':(who(L.who)?.name||'Someone')+' loses'} a heart. `:wait&&L?.kind==='ok'?'Everyone answered. New topic! ':'')+(wait?(mine?'You go first.':(who(v.turn)?.name||'Someone')+' goes first.'):mine?'Your turn. Answer to pass it on!':(who(v.turn)?.name||'Someone')+' is holding it.');
 const b=$('ball');if(where[v.turn]!==undefined)b.style.cssText=wait?place(0,.7):held(where[v.turn]);
 b.classList.toggle('rest',wait);b.classList.toggle('live',!wait);
 if(q.disabled===can){q.disabled=!can;if(can)q.focus({preventScroll:true})}if(can){if(q.dataset.w){q.value='';delete q.dataset.w;sent=''}}else{q.value='';q.dataset.w=1}
 q.placeholder=can?'Type an answer':wait||mine?'Get ready':'Wait for your turn';
 if(wait||wasAt!==v.turn)say(blew&&L.missed?.length?'You could have said: '+L.missed.join(', '):'');wasAt=v.turn}
function burst(n){const r=$('ring'),s=document.querySelector(`[data-seat="${n}"]`);if(!r||!s)return;const b=document.createElement('div');b.className='burst';b.style.cssText=held(where[n]);b.innerHTML=Array.from({length:12},(_,i)=>`<i style="--a:${i*30}deg"></i>`).join('');r.append(b);s.classList.add('hurt');setTimeout(()=>{b.remove();s.classList.remove('hurt')},700)}
// the answer rides on the boomshroom to the next player
let wordOff=0;
function ride(t){const w=$('word');if(!w)return;w.textContent=t;w.classList.remove('go');void w.offsetWidth;w.classList.add('go');clearTimeout(wordOff);wordOff=setTimeout(()=>{w.textContent='';w.classList.remove('go')},1700)}

let sig='',news='';
function take(x){if(!x)return;const o=v&&v.room===x.room?v:null;if(o&&o.seq===x.seq&&Date.now()-fastAt<1500)x.typing=o.typing;v=x;wire(v.live);loop('music',pref.music);
 const s=JSON.stringify([v.seq,v.status,v.host,v.turn,v.typing,v.players.map(p=>[p.n,p.hearts,p.points,p.playing,p.away,p.said])]);if(s===sig)return;sig=s;
 const fresh=!o||o.seq!==v.seq,L=v.last;if(v.status==='play'&&fresh){openAt=v.wait>0?Date.now()+v.wait*1000:0;if(!o||L?.kind!=='ok')lit=openAt||Date.now()}
 if(!o)news='';else if(v.status!=='play'){const a=v.players.filter(p=>!o.players.some(q=>q.n===p.n)),b=o.players.filter(p=>!v.players.some(q=>q.n===p.n)),L=x=>x.map(p=>p.name).join(', ');if(a.length||b.length)news=[a.length?L(a)+' joined.':'',b.length?L(b)+' left.':''].join(' ').trim()}else news='';
 show();if(v.status==='over'&&news)say(news);if(v.status==='play'){if(!beat){ticks=shownCount=0;beat=setInterval(pulse,250)}}else{clearInterval(beat);beat=null;loop('fuse',false)}
 if(!o){fx('join');return}
 if(v.players.length>o.players.length)fx('join');
 if(fresh){if(L?.kind==='boom'&&o.status==='play'){boom();if(v.status==='play')burst(L.who)}else if(L?.kind==='ok'&&o.status==='play'){fx('pass');ride(L.said);fx(v.topic!==o.topic?'topic':'right');if(!openAt&&v.turn===v.me)fx('turn')}
  if(v.status==='over'&&o.status==='play')setTimeout(()=>fx('win'),900)}}
async function poll(){clearTimeout(timer);if(!on||!me)return;const id=me.secret;try{const x=await rpc('party_state',{p_room:me.room,p_secret:me.secret});if(!on||me?.secret!==id)return;failed=0;take(x)}catch(e){if(!on||me?.secret!==id)return;if(e.no){me=null;v=null;sig='';built='';hush();keep();entry('You are no longer in that room.');return}if(++failed>2)say('Lost the connection. Trying again…',1)}
 timer=setTimeout(poll,document.hidden?4000:v?.status!=='play'?1800:v.turn===v.me?900:600)}

function open(code,quiet){[0,1,2].forEach(YEEP.load);APP.leaveGame();window.ACCT?.stop();on=true;sig='';if(code&&/^[A-Z2-9]{5}$/i.test(code)){invite=code.toUpperCase();if(me&&me.room!==invite){me=null;keep()}}showScreen('party');if(!quiet)hashTo('party');scrollTo(0,0);if(me){$('game').innerHTML='<h2>Boomshroom Party</h2><p class="lede">Joining your room…</p>';poll()}else entry()}
function stop(){on=false;unwire();clearTimeout(timer);hush();built=''}
async function enter(kind){const n=$('pname').value.trim(),c=$('pcode').value.trim().toUpperCase().replace(/.*PARTY-/,'');if(!n){say('Type a name first.',1);$('pname').focus();return}if(kind==='join'&&!/^[A-Z2-9]{5}$/.test(c)){say(c?'A room code is 5 letters and numbers.':'Type a room code, or make a new room.',1);$('pcode').focus();return}
 $('pjoin').disabled=$('pmake').disabled=true;try{const r=await rpc(kind==='join'?'party_join':'party_make',kind==='join'?{p_room:c,p_name:n}:{p_name:n});me={room:r.room,secret:r.secret};keep();sig='';take(r.view);poll()}catch(e){say(e.message,1);$('pjoin').disabled=$('pmake').disabled=false}}
async function answer(x){if(!x.trim())return;const t=x.trim(),q=$('pa');clearTimeout(told);q.value=t;q.disabled=true;try{const r=await rpc('party_answer',{p_room:me.room,p_secret:me.secret,p_text:t});if(r.say){q.disabled=false;q.value='';typing();q.focus();take(r.view);fx('wrong');say(`“${t}”: ${r.say}`,1)}else{take(r.view);cast('go',{})}}catch(e){q.disabled=false;say(e.message,1)}}
$('game').addEventListener('submit',e=>{if(e.target.id==='pform'){e.preventDefault();enter(e.submitter?.value||'join')}else if(e.target.id==='panswer'){e.preventDefault();answer($('pa').value)}});
$('game').addEventListener('click',async e=>{const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='music'||a==='fx'){pref[a]=!pref[a];try{localStorage.setItem('gd-sound',JSON.stringify(pref))}catch(x){}b.textContent=(a==='fx'?'Sounds ':'Music ')+(pref[a]?'on':'off');b.setAttribute('aria-pressed',pref[a]);if(a==='music')loop('music',pref.music);else if(!pref.fx)for(const k in snd)if(k!=='music')snd[k].pause();return}
 if(a==='start'){b.disabled=true;try{take(await rpc('party_start',{p_room:me.room,p_secret:me.secret}))}catch(x){b.disabled=false;say(x.message,1)}}
 else if(a==='invite')navigator.clipboard.writeText(`Join my Boomshroom Party: ${SITE}#party-${v.room}`).then(()=>say('Invite link copied.'),()=>say('Could not copy. The room code is '+v.room+'.',1));
 else if(a==='leave'){const m=me;me=null;v=null;sig='';built='';unwire();hush();keep();clearTimeout(timer);invite='';entry();rpc('party_leave',{p_room:m.room,p_secret:m.secret}).catch(()=>{})}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on&&me)poll()});
window.PARTY={open,stop,get busy(){return on&&!!me}};
}
