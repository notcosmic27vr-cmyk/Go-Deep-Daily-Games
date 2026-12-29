"use strict";
// The suggestion box. Signed-in players send their username with it.
{const {$,rpc}=APP,f=$('idea'),t=$('ideatext'),m=$('ideamsg'),say=(x,bad)=>{m.textContent=x;m.className='msg'+(bad?' bad':'')};
f.addEventListener('submit',async e=>{e.preventDefault();const x=t.value.trim(),b=f.querySelector('button');if(x.length<3){say('Write a little more first.',1);t.focus();return}
 b.disabled=true;try{const a=window.ACCT?.me;await rpc('idea_send',a?.token?{p_text:x,p_token:a.token}:{p_text:x});t.value='';say('Sent. Thanks!')}catch(e){say(e.message,1)}b.disabled=false})}
