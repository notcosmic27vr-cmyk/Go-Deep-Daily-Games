// Connections, for hard mode. Groups come from the item details and what each crate can drop
(()=>{const CRATES=[{"n":"New-player supply crate","l":["Explosive Grenade","Cooked Sulfur","Bronze Ingot","Merit Token Tier 1","Warp Beacon"]},{"n":"Supply crate (tier 0)","l":["Bronze Ingot","Cloth","String","Stone","Wood"]},{"n":"Supply crate (tier 1)","l":["Brick","Iron Ingot","Lead Ingot","Cooked Sulfur"]},{"n":"Tool crate (tier 0)","l":["Stone Axe","1x4 Wood","Torch","Explosive Keg","Bronze Pickaxe","Iron Pickaxe","Stone Pickaxe","Bronze Zipline Anchor"]},{"n":"Tool crate (tier 1)","l":["Bronze Chestplate","Bronze Gauntlets","Bronze Axe","1x4 Wood","Explosive Grenade","Bronze Pickaxe","Torch","Iron Pickaxe","Sledge Hammer"]},{"n":"Weapon crate (tier 0)","l":["Bow","Stone Arrow","Wooden Club","Explosive Grenade","Bronze Spear","Stone Spear","Wooden Spear","Bronze Sword"]},{"n":"Weapon crate (tier 1)","l":["Stone Arrow","Iron Arrow","Bomb Arrow","Grappling Arrow","Assault Rifle","Crossbow","Musket","Musketball","Bronze Spear","Bronze Sword","Iron Sword"]},{"n":"Locked bear-arena crate","l":["Bronze Ingot","Green Keycard"]}],
rand=n=>Math.floor(Math.random()*n),mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const made=m=>['Made with '+m,x=>x.m.includes(m)],inCrate=(name,re)=>[name,x=>CRATES.some(c=>re.test(c.n)&&c.l.includes(x.n))];
const GROUPS=[...['Cloth','Iron Ingot','Bronze Ingot','Stone','Wood','Stick'].map(made),
 ...[1,2,3,4].map(t=>['Made at a tier '+t+' crafting table',x=>x.b===t]),
 ['Made from exactly one material',x=>x.m.length===1],['Made from 3 or more materials',x=>x.m.length>=3],['Used in 3 or more recipes',x=>x.u>=3],['Has durability and is crafted at tier 2 or higher',x=>x.d>0&&x.b>=2],
 ['Can be crafted and can also be looted',x=>x.w.includes('Craft')&&x.w.includes('Loot')],inCrate('Found in a weapon crate',/^Weapon/),inCrate('Found in a tool crate',/^Tool/),inCrate('Found in a supply crate',/supply/i)];
// counts the ways the 16 items split into four groups of four, stopping at two
function ways(names,g){const fit=names.map(n=>{const x=ITEMS.find(i=>i.n===n);return g.map((q,j)=>q[1](x)?j:-1).filter(j=>j>=0)}).sort((a,b)=>a.length-b.length),size=[0,0,0,0];let found=0;
 (function go(i){if(found>1)return;if(i===16){found++;return}for(const j of fit[i])if(size[j]<4){size[j]++;go(i+1);size[j]--}})(0);return found}
// hard puzzles: plenty of items look right for more than one group, but only one split works
function build(){for(let need=7;need>=0;need--)for(let tries=0;tries<600;tries++){const g=mix(GROUPS).slice(0,4),used=new Set(),sets=[];
  for(const [name,f] of g){const pool=mix(ITEMS.filter(x=>f(x)&&!used.has(x.n))),twice=x=>g.filter(q=>q[1](x)).length>1;pool.sort((x,y)=>twice(y)-twice(x));const items=pool.slice(0,4).map(x=>x.n);if(items.length<4)break;items.forEach(n=>used.add(n));sets.push({name,items})}
  if(sets.length<4)continue;const herrings=[...used].filter(n=>{const x=ITEMS.find(i=>i.n===n);return g.filter(q=>q[1](x)).length>1}).length;
  if(herrings>=need&&ways([...used],g)===1)return {sets,herrings}}}
window.LINKS=()=>{const sets=build().sets;return {n:'Connections',sets,order:mix(sets.flatMap(s=>s.items))}}})();
