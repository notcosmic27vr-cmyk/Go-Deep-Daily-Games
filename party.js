"use strict";
// Boomshroom Party: live rooms. The server keeps the hidden fuse, the turns and the points; this page only shows them.
{
const {$,esc,rpc,showScreen,hashTo,home,SITE}=APP,KEY='gd-party';let me=null,v=null,timer=null,on=false,seen=-1,snd=null,failed=0,invite='';
try{me=JSON.parse(sessionStorage.getItem(KEY))}catch(e){}
const keep=()=>{try{me?sessionStorage.setItem(KEY,JSON.stringify(me)):sessionStorage.removeItem(KEY)}catch(e){}};
const heart=h=>`<svg class="${h?'':'no'}" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12V6l4-3h2l3 3 3-3h2l4 3v6z"/></svg>`;
const who=n=>v.players.find(p=>p.n===n),nm=n=>n===v.me?'You':esc(who(n)?.name||'Someone');
const CLEAN=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
const say=(t,b)=>{const m=$('pmsg');if(m){m.textContent=t||'';m.className='msg'+(b?' bad':'')}};
function boom(){try{const k=SOUNDS.find(s=>s.n==='Explosive Keg');snd=new Audio('s/'+k.s[0]+'.mp3');snd.volume=.6;snd.play().catch(()=>{})}catch(e){}}

function entry(note){$('crumb').textContent='Live game';const n=$('pname')?.value??APP.name(),c=$('pcode')?.value??invite;
 $('game').innerHTML=`<h2>Boomshroom Party</h2><p class="lede">Everyone shares one category. On your turn, name something that fits to score a point and pass the boomshroom. Nobody knows when it will blow. If you are holding it, you lose a heart. Lose both and you are out.</p>
 <form id="pform"><label for="pname">Your name</label><input id="pname" class="txt" maxlength="16" autocomplete="nickname" style="margin:6px 0 18px"><label for="pcode">Room code, if a friend sent you one</label><input id="pcode" class="txt" maxlength="8" autocomplete="off" autocapitalize="characters" style="margin:6px 0 18px"><div class="row"><button class="btn go" id="pjoin" value="join">Join room</button><button class="btn" id="pmake" value="make">Make a new room</button></div><p class="msg" id="pmsg" role="status"></p></form>`;$('pname').value=n;$('pcode').value=c;if(note)say(note,1)}

function seats(){return `<div class="seats">${v.players.map(p=>`<div class="seat ${v.status==='play'&&p.n===v.turn?'hot':''} ${v.status!=='lobby'&&(!p.playing||p.hearts<1)?'out':''}"><b>${esc(p.name)}${p.n===v.me?' (you)':''}</b><span>${v.status==='lobby'||!p.playing?(p.n===v.host?'Host':'Ready'):`<span class="hearts" role="img" aria-label="${p.hearts} hearts">${heart(p.hearts>0)}${heart(p.hearts>1)}</span>${p.points} ${p.points===1?'point':'points'}`}${p.away&&v.status!=='lobby'&&p.hearts>0?' · away':''}</span></div>`).join('')}</div>`}
const room=()=>`<div class="row" style="margin-top:22px"><button class="btn" data-a="invite">Copy invite link</button><button class="btn" data-a="leave">Leave room</button></div><p class="msg" id="pmsg" role="status"></p>`;

function show(){$('crumb').textContent='Room '+v.room;const g=$('game');
 if(v.status==='lobby'){g.innerHTML=`<h2>Room <span class="code" style="font-size:inherit">${v.room}</span></h2><p class="lede">Send the code or the invite link to your friends. 2 to 10 players.</p>${seats()}<div style="margin-top:22px">${v.me===v.host?`<button class="btn go" data-a="start" ${v.players.length<2?'disabled':''}>${v.players.length<2?'Waiting for players':'Start the game'}</button>`:`<p>Waiting for ${nm(v.host)} to start.</p>`}</div>${room()}`;return}
 if(v.status==='over'){const r=v.players.filter(p=>p.playing).sort((a,b)=>(b.n===v.winner)-(a.n===v.winner)||b.points-a.points);
  g.innerHTML=`<div class="shroom bang"><img src="d/boom.webp" alt="" width="120" height="340"></div><p class="prompt">${v.winner?(v.winner===v.me?'You win!':nm(v.winner)+' wins!'):'Nobody survived'}</p><p class="turn">${v.last?.kind==='boom'?`It blew up on ${v.last.who===v.me?'you':nm(v.last.who)}.`:''}</p><div class="board">${r.map((p,i)=>`<div class="pl ${p.n===v.me?'me':''}"><i>${i+1}</i><b>${esc(p.name)}</b><span class="wk">${p.points===1?'point':'points'}</span><span class="pt">${p.points}</span></div>`).join('')}</div><div style="margin-top:22px">${v.me===v.host?`<button class="btn go" data-a="start" ${v.players.length<2?'disabled':''}>${v.players.length<2?'Waiting for players':'Play again'}</button>`:`<p>Waiting for ${nm(v.host)} to start another.</p>`}</div>${room()}`;return}
 const mine=v.turn===v.me,wait=v.wait>0,L=v.last,old=$('pa')?.value||'';
 g.innerHTML=`<div class="shroom ${wait?(L?.kind==='boom'?'bang':''):'live'}"><img src="d/boom.webp" alt="" width="120" height="340"></div><p class="prompt">${esc(v.prompt)}</p><p class="turn ${mine&&!wait?'you':''}">${wait?`${L?.kind==='boom'?`Boom! ${L.who===v.me?'You lose':nm(L.who)+' loses'} a heart. `:''}${mine?'You go':nm(v.turn)+' goes'} first.`:mine?'Your turn. Answer to pass it on!':nm(v.turn)+' is holding it'}</p>
 <form class="ask" id="panswer"><input id="pa" class="txt" autocomplete="off" placeholder="${mine?'Type an answer':'Wait for your turn'}" aria-label="Your answer" ${mine&&!wait?'':'disabled'}><ul id="popts" hidden></ul><p class="msg" id="pmsg" role="status">${wait&&L?.missed?.length?'You could have said: '+L.missed.map(esc).join(', '):''}</p></form>
 ${seats()}<div class="chips" aria-label="Already said">${v.said.map(s=>`<span>${esc(s)}</span>`).join('')}</div><div class="row" style="margin-top:22px"><button class="btn" data-a="leave">Leave room</button></div>`;
 if(mine&&!wait){const q=$('pa');q.value=old;q.focus({preventScroll:true});q.oninput=()=>{const t=CLEAN(q.value),h=t.length<2?[]:NAMES.filter(n=>CLEAN(n).includes(t)).sort((a,b)=>CLEAN(b).startsWith(t)-CLEAN(a).startsWith(t)).slice(0,6);$('popts').innerHTML=h.map(n=>`<li data-n="${esc(n)}">${esc(n)}</li>`).join('');$('popts').hidden=!h.length}}}

let sig='';
function take(x){if(!x)return;v=x;const s=JSON.stringify([v.seq,v.status,v.host,v.turn,v.wait>0,v.players.map(p=>[p.n,p.hearts,p.points,p.playing,p.away])]);if(s===sig)return;if(sig&&v.seq!==seen&&v.last?.kind==='boom'&&(v.wait>0||v.status==='over'))boom();sig=s;seen=v.seq;show()}
async function poll(){clearTimeout(timer);if(!on||!me)return;const id=me.secret;try{const x=await rpc('party_state',{p_room:me.room,p_secret:me.secret});if(!on||me?.secret!==id)return;failed=0;take(x)}catch(e){if(!on||me?.secret!==id)return;if(e.no){me=null;v=null;sig='';keep();entry('You are no longer in that room.');return}if(++failed>2)say('Lost the connection. Trying again…',1)}
 timer=setTimeout(poll,document.hidden?4000:v?.status==='play'?900:1800)}

function open(code,quiet){APP.leaveGame();window.ACCT?.stop();on=true;sig='';if(code&&/^[A-Z2-9]{5}$/i.test(code)){invite=code.toUpperCase();if(me&&me.room!==invite){me=null;keep()}}showScreen('party');if(!quiet)hashTo('party');scrollTo(0,0);if(me){$('game').innerHTML='<h2>Boomshroom Party</h2><p class="lede">Joining your room…</p>';poll()}else entry()}
function stop(){on=false;clearTimeout(timer)}
async function enter(kind){const n=$('pname').value.trim(),c=$('pcode').value.trim().toUpperCase().replace(/.*PARTY-/,'');if(!n){say('Type a name first.',1);$('pname').focus();return}if(kind==='join'&&!/^[A-Z2-9]{5}$/.test(c)){say(c?'A room code is 5 letters and numbers.':'Type a room code, or make a new room.',1);$('pcode').focus();return}
 $('pjoin').disabled=$('pmake').disabled=true;try{const r=await rpc(kind==='join'?'party_join':'party_make',kind==='join'?{p_room:c,p_name:n}:{p_name:n});me={room:r.room,secret:r.secret};keep();sig='';take(r.view);poll()}catch(e){say(e.message,1);$('pjoin').disabled=$('pmake').disabled=false}}
async function answer(t){if(!t.trim())return;const q=$('pa');q.disabled=true;try{const r=await rpc('party_answer',{p_room:me.room,p_secret:me.secret,p_text:t});if(r.say){q.disabled=false;q.value='';q.focus();take(r.view);say(`“${t.trim()}”: ${r.say}`,1)}else take(r.view)}catch(e){q.disabled=false;say(e.message,1)}}
$('game').addEventListener('submit',e=>{if(e.target.id==='pform'){e.preventDefault();enter(e.submitter?.value||'join')}else if(e.target.id==='panswer'){e.preventDefault();$('popts').hidden=true;answer($('pa').value)}});
$('game').addEventListener('mousedown',e=>{if(e.target.dataset?.n)e.preventDefault()});
$('game').addEventListener('click',async e=>{const li=e.target.closest('[data-n]');if(li){$('popts').hidden=true;answer(li.dataset.n);return}const b=e.target.closest('[data-a]');if(!b)return;const a=b.dataset.a;
 if(a==='start'){b.disabled=true;try{take(await rpc('party_start',{p_room:me.room,p_secret:me.secret}))}catch(x){b.disabled=false;say(x.message,1)}}
 else if(a==='invite')navigator.clipboard.writeText(`Join my Boomshroom Party: ${SITE}#party-${v.room}`).then(()=>say('Invite link copied.'),()=>say('Could not copy. The room code is '+v.room+'.',1));
 else if(a==='leave'){const m=me;me=null;v=null;sig='';keep();clearTimeout(timer);invite='';entry();rpc('party_leave',{p_room:m.room,p_secret:m.secret}).catch(()=>{})}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&on&&me)poll()});
window.PARTY={open,stop};
}
