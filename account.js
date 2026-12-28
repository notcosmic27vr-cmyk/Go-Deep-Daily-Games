// Optional accounts: a username and password that keep streaks, today's guesses and friends in step across devices.
{
const {$,esc,rpc,screen,hashTo}=APP,KEY='gd-account';let A=null,on=false,t=null,busy=false,again=false,mute=false,msg='';
try{A=JSON.parse(localStorage.getItem(KEY))}catch(e){}
const keep=()=>{try{A?localStorage.setItem(KEY,JSON.stringify(A)):localStorage.removeItem(KEY)}catch(e){}};
const label=()=>{$('acct-btn').textContent=A?A.name:'Sign in';$('acct-btn').hidden=!SERVER.url};
const EMPTY=()=>({S:{day:-1,g:{},st:{}},F:{me:null,fr:[],q:[]}});
// keep the furthest progress from each side, so nothing is lost whichever device was used last
function merge(l,r){if(!r||!r.S||!r.F)return l;const S={day:Math.max(l.S.day,r.S.day),g:{},st:{}};
 for(const s of [l.S,r.S])if(s.day===S.day)for(const g in s.g)if(Array.isArray(s.g[g])&&s.g[g].length>(S.g[g]||[]).length)S.g[g]=s.g[g];
 for(const s of [l.S,r.S])for(const g in s.st){const a=S.st[g],b=s.st[g];if(!a||b.p>a.p||(b.p===a.p&&b.l>a.l))S.st[g]={...b,b:Math.max(b.b,a?.b||0)};else a.b=Math.max(a.b,b.b)}
 const me=r.F.me||l.F.me,same=l.F.me?.code===me?.code,F={me,fr:(r.F.t||0)>=(l.F.t||0)?r.F.fr:l.F.fr,q:same?l.F.q:[],t:Math.max(l.F.t||0,r.F.t||0)};
 if(!r.F.me!==!l.F.me||!same)F.fr=[...new Set([...r.F.fr,...l.F.fr])].filter(c=>c!==me?.code).slice(0,50);if(l.F.inv)F.inv=l.F.inv;return {S,F}}
async function sync(){if(!A)return;if(busy){again=true;return}busy=true;const tok=A.token;try{const r=await rpc('acct_load',{p_token:tok});if(A?.token!==tok)return;const before=JSON.stringify(APP.data),m=merge(APP.data,r);mute=true;if(JSON.stringify(m)!==before)APP.setData(m);mute=false;const out=APP.data;await rpc('acct_save',{p_token:tok,p_data:{S:out.S,F:{...out.F,q:[],inv:undefined}}});msg=''}
 catch(e){mute=false;if(e.no&&/signed out/i.test(e.message)&&A?.token===tok){A=null;keep();label();msg='You were signed out on this device. Sign in again to keep saving.';if(on)view()}else msg='Could not save just now. It will try again.'}
 finally{busy=false;if(again){again=false;touch()}}}
function touch(){if(!A||mute)return;clearTimeout(t);t=setTimeout(sync,900)}
const say=(x,b)=>{const m=$('amsg');if(m){m.textContent=x;m.className='msg'+(b?' bad':'')}};
function view(){$('crumb').textContent='Account';$('game').innerHTML=A?`<h2>${esc(A.name)}</h2><p class="lede">You are signed in. Your streaks, today’s guesses and your friends are saved, and show up on any device where you sign in.</p><div class="row"><button class="btn go" data-c="out">Sign out</button><button class="btn" data-c="del">Delete account</button></div><p class="msg" id="amsg" role="status">${esc(msg)}</p>`
 :`<h2>Your account</h2><p class="lede">Optional and free. It saves your streaks, today’s guesses and your friends across devices. No email needed.</p><form id="aform"><div class="fields"><label for="aname">Username</label><input id="aname" class="txt" maxlength="16" autocomplete="username" autocapitalize="none" spellcheck="false"><label for="apass">Password, at least 8 characters</label><input id="apass" class="txt" type="password" maxlength="72" autocomplete="current-password"></div><div class="row"><button class="btn go" value="in">Sign in</button><button class="btn" value="make">Create account</button></div><p class="msg" id="amsg" role="status">${esc(msg)}</p><p class="lede">Use a password you don’t use anywhere else, and save it somewhere. With no email, it can’t be reset if you forget it.</p></form>`}
function open(quiet){APP.leaveGame();window.PARTY?.stop();on=true;screen('account');if(!quiet)hashTo('account');view();scrollTo(0,0)}
$('acct-btn').onclick=()=>open();
$('game').addEventListener('submit',async e=>{if(e.target.id!=='aform')return;e.preventDefault();const k=e.submitter?.value||'in',n=$('aname').value.trim(),p=$('apass').value;
 if(!/^[A-Za-z0-9_ -]{3,16}$/.test(n)){say('Usernames are 3 to 16 letters, numbers, spaces, - or _.',1);$('aname').focus();return}if(p.length<8){say('Passwords need at least 8 characters.',1);$('apass').focus();return}
 const bs=[...e.target.querySelectorAll('.btn')];bs.forEach(b=>b.disabled=true);say(k==='make'?'Making your account…':'Signing in…');
 try{const r=await rpc(k==='make'?'acct_make':'acct_in',{p_name:n,p_pass:p});if(r.error)throw new Error(r.error);A={name:r.name,token:r.token};keep();label();msg='';await sync();if(!APP.data.F.me)await APP.join(A.name).catch(()=>{});if(on)view()}catch(x){bs.forEach(b=>b.disabled=false);say(x.message,1)}});
let sure=false;
$('game').addEventListener('click',async e=>{const b=e.target.closest('[data-c]');if(!b)return;
 if(b.dataset.c==='del'&&!sure){sure=true;b.textContent='Yes, delete it';say('This deletes your account, friend code and scores for good. Press again to confirm.',1);setTimeout(()=>{sure=false;if(b.isConnected)b.textContent='Delete account'},6000);return}
 b.disabled=true;clearTimeout(t);const k=b.dataset.c;try{if(k==='out')await sync();const f=APP.data.F.me;await rpc(k==='out'?'acct_out':'acct_delete',k==='out'?{p_token:A.token}:{p_token:A.token,p_code:f?.code||'',p_secret:f?.secret||''})}catch(x){if(k==='del'){b.disabled=false;say(x.message,1);return}}
 A=null;sure=false;keep();label();mute=true;APP.setData(EMPTY());mute=false;msg=k==='out'?'Signed out. Your progress is safe in your account.':'Your account is deleted.';view()});
addEventListener('focus',()=>{if(A)sync()});addEventListener('online',()=>{if(A)sync()});
window.ACCT={open,touch,stop(){on=false}};label();addEventListener('DOMContentLoaded',()=>{if(A)sync()});
}
