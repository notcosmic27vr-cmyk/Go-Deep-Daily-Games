// writes pics.ts (which emoji shows each item and block) and draws the ones missing in e/. Run after adding items:
//   node server/emoji-names.js && python3 server/make-emoji.py
const fs=require('fs'),P=__dirname+'/../';
const src=["data.js","extra-data.js","hard-data.js"].map(f=>fs.readFileSync(P+f,"utf8")).join("\n");
const vars=[...src.matchAll(/^(?:const|let|var) (\w+)\s*=/gm)].map(m=>m[1]);
const o=new Function("const window={},HARD=false;"+src+";return {"+vars.join()+",W:window}")();
const pic=new Map,all=new Set;
const walk=v=>{if(Array.isArray(v))v.forEach(walk);else if(v&&typeof v==='object'){if(typeof v.n==='string'){all.add(v.n);if(typeof v.i==='string'&&v.i.endsWith('.webp')&&!pic.has(v.n))pic.set(v.n,v.i)}if(typeof v.m==='string'&&v.mi){all.add(v.m);if(!pic.has(v.m))pic.set(v.m,v.mi)}Object.values(v).forEach(walk)}};
walk(Object.values(o));for(const [k,v] of Object.entries(o.MATS||{})){all.add(v[0]);pic.set(v[0],v[1])}
const map=Object.fromEntries([...pic].sort().map(([n,f])=>[n,'i'+f.replace('.webp','')]));
fs.writeFileSync(P+'server/discord/pics.ts',`// made by server/emoji-names.js: the emoji that shows each item and block\nexport const PICS: Record<string, string> = ${JSON.stringify(map)};\n`);
console.log(pic.size,'with pictures; none for:',[...all].filter(n=>!pic.has(n)).join(', '));
