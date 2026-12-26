// Junta tudo num único arquivo para abrir sem servidor: node montar.js
const fs=require('fs');
let h=fs.readFileSync('index.html','utf8');
h=h.replace('<link rel="stylesheet" href="css/app.css?v=20">',()=>`<style>${fs.readFileSync('css/app.css','utf8')}</style>`);
h=h.replace(/<script src="(js\/[\w\/-]+\.js)(?:\?v=\d+)?"><\/script>/g,(_,f)=>`<script>${fs.readFileSync(f,'utf8')}</script>`);
fs.writeFileSync('bingo.html',h);
