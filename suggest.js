"use strict";
// The suggestion box. It needs an account, and the username goes with the suggestion.
{const {$,rpc}=APP,f=$('idea'),t=$('ideatext'),m=$('ideamsg'),me=()=>window.ACCT?.me,say=(x,bad)=>{m.textContent=x;m.className='msg'+(bad?' bad':'')};
function show(){const a=me(),ok=!!a?.name;f.parentElement.hidden=!window.ACCT?.ready;$('suggest-go').hidden=!window.ACCT?.ready;$('idealead').textContent=ok?`Got an idea, or found something broken? This is sent as ${a.name}.`:a?'Pick a username to send a suggestion.':'Sign in to send a suggestion.';t.hidden=m.hidden=!ok;f.querySelector('button').textContent=ok?'Send suggestion':a?'Pick a username':'Sign in with Google';if(!ok)say('')}
f.addEventListener('submit',async e=>{e.preventDefault();if(!me()?.name){ACCT.open();return}const x=t.value.trim(),b=f.querySelector('button');if(x.length<3){say('Write a little more first.',1);t.focus();return}
 b.disabled=true;b.textContent='Sending…';try{await rpc('idea_send',{p_text:x,p_token:me().token});t.value='';say('Sent. Thanks!')}catch(e){say(e.message,1)}b.disabled=false;b.textContent='Send suggestion'});
// the button at the top takes you to the box
$('suggest-go').onclick=()=>{f.scrollIntoView({behavior:'smooth',block:'center'});(t.hidden?f.querySelector('button'):t).focus({preventScroll:true})};
addEventListener('acct',show);show()}
