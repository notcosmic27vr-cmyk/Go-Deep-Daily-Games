// the hard page only opens from its full link. Only a fingerprint of the link is kept here
(async()=>{const h=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(location.hash.slice(1))))].map(b=>b.toString(16).padStart(2,'0')).join('');
if(h!=='573320b35469d84dea0299a908276b52b867d7575013312d8ca601ee01d503f8'){location.replace('./');return}
window.HARD=true;document.body.hidden=false;const s=document.createElement('script'),v=document.querySelector('script[src^="hard.js"]').src.split('?v=')[1];s.src='app.js?v='+(v||0);document.body.append(s)})();
