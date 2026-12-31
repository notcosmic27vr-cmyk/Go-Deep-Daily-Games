// writes days.ts for the bot: the Rebuild answer of every day, so it can colour guesses. After changing recipes run this and deploy again:
//   node server/recipe-days.js
const fs=require('fs'),P=__dirname+'/../',a=fs.readFileSync(P+'app.js','utf8');
const [mats,rows]=new Function('const HARD=false,window={};'+fs.readFileSync(P+'data.js','utf8')+fs.readFileSync(P+'extra-data.js','utf8')+a.slice(a.indexOf('const GAMES='),a.indexOf('// a new day starts'))+`const M=Object.keys(MATS);return [M,Array.from({length:366},(_,d)=>{const x=answers(d).recipe;return [x.w,x.g.map(c=>c?M.indexOf(c).toString(36):'.').join('')]})]`)();
fs.writeFileSync(__dirname+'/discord/days.ts',`// made by server/recipe-days.js. A material is its place in MATS, "." is an empty square\nexport const MATS = ${JSON.stringify(mats)};\nexport const DAYS: [number, string][] = ${JSON.stringify(rows)};\n`);
