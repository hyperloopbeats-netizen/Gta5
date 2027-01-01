// list every clashing declaration at once
const fs=require('fs');let s=fs.readFileSync('game.out.js','utf8');const seen=[];
for(let k=0;k<20;k++){try{new Function(s);break}catch(e){const m=e.message.match(/Identifier '(\w+)'/);if(!m){console.log(e.message);break}seen.push(m[1]);const re=new RegExp('\\b(const|let|function) '+m[1]+'\\b');const all=[...s.matchAll(new RegExp(re,'g'))];const last=all[all.length-1];s=s.slice(0,last.index)+last[1]+' '+m[1]+'_x'+k+s.slice(last.index+last[0].length)}}
console.log(seen.join(' ')||'clean');
