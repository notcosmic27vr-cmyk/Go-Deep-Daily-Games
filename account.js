"use strict";
// Google sign-in. The server keeps streaks, scores, today's guesses, the username and the friends list in step across devices.
// No email and no real name are stored.
{
const {$,esc,rpc,showScreen,hashTo}=APP,KEY='gd-account',GID=window.top===window.self?SERVER.google||'':'';let A=null,on=false,t=null,busy=false,again=false,mute=false,msg='',nonce='';
try{A=JSON.parse(localStorage.getItem(KEY))}catch(e){}if(typeof A?.token!=='string'||!GID)A=null; // no account controls when another site has put this page in a frame
const keep=()=>{try{A?localStorage.setItem(KEY,JSON.stringify(A)):localStorage.removeItem(KEY)}catch(e){}};
const label=()=>{$('acct-btn').textContent=A?(A.name||'Account'):'Sign in';$('acct-btn').hidden=!GID;dispatchEvent(new Event('acct'))};
const EMPTY=()=>({day:-1,g:{},st:{}});
// keep the furthest progress from each side, so nothing is lost whichever device was used last
function merge(l,r){if(!r||!r.g||!r.st)return l;const S={day:Math.max(l.day,r.day),g:{},st:{}};
 for(const s of [l,r])if(s.day===S.day)for(const g in s.g)if(Array.isArray(s.g[g])&&s.g[g].length>(S.g[g]||[]).length)S.g[g]=s.g[g];
 for(const s of [l,r])for(const g in s.st){const a=S.st[g],b=s.st[g];if(!a||b.p>a.p||(b.p===a.p&&b.l>a.l))S.st[g]={...b,b:Math.max(b.b,a?.b||0)};else a.b=Math.max(a.b,b.b)}return S}
async function sync(){if(!A)return;if(busy){again=true;return}busy=true;const tok=A.token;try{const r=await rpc('acct_load',{p_token:tok});if(A?.token!==tok)return;if(r.name!==A.name){A.name=r.name;keep();label()}
  const m=merge(APP.data,r.data&&APP.tidy(r.data));if(JSON.stringify(m)!==JSON.stringify(APP.data)){mute=true;APP.setData(m);mute=false}if(JSON.stringify(m)!==JSON.stringify(r.data))await rpc('acct_save',{p_token:tok,p_data:m});msg='';if(A.name){await APP.load();await APP.sendScores();await APP.load();await APP.useInvite()}else APP.friends()}
 catch(e){mute=false;if(e.no&&/signed out/i.test(e.message)&&A?.token===tok){A=null;keep();label();APP.clear();APP.friends();msg='You were signed out on this device. Sign in again to keep saving.';if(on)view()}else msg='Could not save just now. It will try again.'}
 finally{busy=false;if(again){again=false;touch()}}}
function touch(){if(!A||mute)return;clearTimeout(t);t=setTimeout(sync,900)}
const say=(x,b)=>{const m=$('amsg');if(m){m.textContent=x;m.className='msg'+(b?' bad':'')}};

let lib=null;const google=()=>lib||=new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://accounts.google.com/gsi/client';s.async=true;s.onload=ok;s.onerror=()=>{lib=null;no()};document.head.append(s)});
async function button(el){try{await google()}catch(e){if(el.isConnected)el.textContent='Google sign-in could not load. An ad blocker may be stopping it.';return}if(!el.isConnected)return;
 nonce=[...crypto.getRandomValues(new Uint8Array(16))].map(x=>x.toString(16).padStart(2,'0')).join('');window.google.accounts.id.initialize({client_id:GID,nonce,callback:signed,use_fedcm_for_button:false,ux_mode:'popup'});el.textContent='';window.google.accounts.id.renderButton(el,{theme:'outline',size:'large',shape:'rectangular',text:'signin_with',width:Math.min(280,el.clientWidth||280),click_listener:()=>say('A Google window should open. If nothing opens, allow pop-ups for this site, or try Chrome, Edge or Safari.')})}
async function signed(r){open();say('Signing you in…');try{const x=await fetch(SERVER.url+'/functions/v1/google',{method:'POST',headers:{'Content-Type':'application/json',apikey:SERVER.key},body:JSON.stringify({credential:r.credential,nonce})}),b=await x.json();if(!x.ok)throw new Error(b.message||'Could not sign in.');A={token:b.token,name:b.name};keep();label();await sync();label();APP.friends();if(on)view()}catch(e){view();say(e.message||'Could not sign in. Try again.',1)}}

function view(){$('crumb').textContent='Account';const me=A?.name;
 $('game').innerHTML=!A?`<h2>Sign in</h2><p class="lede">Use your Google account to save your streaks, scores, today’s guesses and friends on every device. The site only keeps Google’s account number for you, not your email or real name.</p><div id="gbtn" class="gbtn">Loading Google sign-in…</div><p class="msg" id="amsg" role="status">${esc(msg)}</p>`
 :!me?`<h2>Pick a username</h2><p class="lede">Friends find you with this. They only see your scores and guesses if you accept them. Don’t use your real name.</p><form id="aname" class="row"><input id="anick" class="txt" maxlength="16" placeholder="Username" aria-label="Username" autocomplete="off" autocapitalize="none" spellcheck="false"><button class="btn go">Save username</button></form><p class="msg" id="amsg" role="status"></p><div class="row" style="margin-top:22px"><button class="btn" data-acct="out">Sign out</button></div>`
 :`<h2>${esc(me)}</h2><p class="lede">You are signed in with Google. Your streaks, scores, today’s guesses and friends are saved to your account.</p><p>Friends can send you a request with your username, <b class="you">${esc(me)}</b>.</p><div class="row" style="margin-top:22px"><button class="btn" data-acct="out">Sign out</button><button class="btn" data-acct="del">Delete account</button></div><p class="msg" id="amsg" role="status">${esc(msg)}</p>`;
 if(!A&&GID)button($('gbtn'));else if(!A)$('gbtn').textContent='Google sign-in is not set up yet.'}
function open(quiet){if(on&&quiet&&$('gbtn')?.isConnected)return;APP.leaveGame();window.PARTY?.stop();on=true;showScreen('account');if(!quiet)hashTo('account');view();scrollTo(0,0)}
$('acct-btn').onclick=()=>open();
$('game').addEventListener('submit',async e=>{if(e.target.id!=='aname')return;e.preventDefault();const n=$('anick').value.trim();if(!/^[A-Za-z0-9_]{3,16}$/.test(n)){say('Usernames are 3 to 16 letters, numbers or _.',1);$('anick').focus();return}const b=e.target.querySelector('.btn');b.disabled=true;b.textContent='Saving…';try{const r=await rpc('acct_name',{p_token:A.token,p_name:n});if(r.error)throw new Error(r.error);A.name=r.name;keep();label();if(on)view();await sync()}catch(x){b.disabled=false;b.textContent='Save username';say(x.message,1)}});
$('game').addEventListener('input',e=>{if(e.target.id!=='anick')return;const v=e.target.value.trim(),bad=v.match(/[^A-Za-z0-9_]/)?.[0];say(!v?'':bad?`Usernames can’t have ${bad===' '?'spaces':`“${bad}”`}.`:v.length<3?`${3-v.length} more to go.`:'That works, as long as nobody has it.',!!bad)});
let sure=false;
$('game').addEventListener('click',async e=>{const b=e.target.closest('[data-acct]');if(!b||!on||!A)return;
 if(b.dataset.acct==='del'&&!sure){sure=true;b.textContent='Yes, delete it';say('This deletes your account, username and scores for good. Press again to confirm.',1);setTimeout(()=>{sure=false;if(b.isConnected)b.textContent='Delete account'},6000);return}
 const k=b.dataset.acct;if(k!=='out'&&k!=='del')return;b.disabled=true;clearTimeout(t);try{if(k==='out')await sync();await(k==='out'?rpc('acct_out',{p_token:A.token}):rpc('acct_delete',{p_token:A.token,p_confirm:'delete my account'}))}catch(x){if(k==='del'){b.disabled=false;say(x.message,1);return}}
 A=null;sure=false;keep();mute=true;APP.setData(EMPTY());mute=false;APP.clear();label();APP.friends();window.google?.accounts?.id?.disableAutoSelect();msg=k==='out'?'Signed out. Your progress is safe in your account.':'Your account is deleted.';view()});
addEventListener('focus',()=>{if(A)sync()});addEventListener('online',()=>{if(A)sync()});
window.ACCT={open,touch,stop(){on=false},get me(){return A},ready:!!GID};label();APP.friends();addEventListener('DOMContentLoaded',()=>{if(A)sync()});
}
