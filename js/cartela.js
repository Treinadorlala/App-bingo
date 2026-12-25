// Cartela e conferência. Sem tela: testável no Node.
// A cartela nasce do código: o mesmo código dá sempre os mesmos números.
'use strict';
const ALFABETO='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function novoCodigo(){
  return Array.from(crypto.getRandomValues(new Uint8Array(6)),b=>ALFABETO[b%32]).join('');
}
// aceita "abc 234", "ABC-234" ou o texto lido do QR; devolve null se não for código
function limparCodigo(texto){
  const c=String(texto).toUpperCase().replace(/^\s*BINGO:/,'').replace(/[\s-]/g,'');
  if(gradeDePapel(c)) return c;
  return c.length===6&&[...c].every(x=>ALFABETO.includes(x))?c:null;
}
// Cartela de papel: o próprio código leva os 24 números ("F" + 2 dígitos cada).
function gradeDePapel(codigo){
  if(!/^F\d{48}$/.test(codigo)) return null;
  const n=codigo.slice(1).match(/\d\d/g).map(Number);
  if(new Set(n).size!==24||!n.every(x=>x>=1&&x<=75)) return null;
  n.splice(12,0,0);
  return [0,1,2,3,4].map(r=>n.slice(r*5,r*5+5));
}
const codigoDaGrade=grade=>'F'+grade.flat().filter((_,i)=>i!==12).map(n=>String(n).padStart(2,'0')).join('');
const dePapel=codigo=>codigo.length>6;
function gerador(texto){
  let h=2166136261;
  for(const ch of texto) h=Math.imul(h^ch.charCodeAt(0),16777619);
  return ()=>{
    h=h+0x6D2B79F5|0;
    let t=Math.imul(h^h>>>15,1|h);
    t^=t+Math.imul(t^t>>>7,61|t);
    return ((t^t>>>14)>>>0)/4294967296;
  };
}
// 5 linhas x 5 colunas; 0 é o centro livre
function cartela(codigo){
  if(dePapel(codigo)) return gradeDePapel(codigo);
  const sorte=gerador(codigo),colunas=[];
  for(let c=0;c<5;c++){
    const faixa=Array.from({length:15},(_,i)=>c*15+i+1),col=[];
    // a coluna N tem só 4: o meio é livre
    for(let i=0;i<(c===2?4:5);i++) col.push(faixa.splice(Math.floor(sorte()*faixa.length),1)[0]);
    col.sort((a,b)=>a-b);
    if(c===2) col.splice(2,0,0);
    colunas.push(col);
  }
  return [0,1,2,3,4].map(r=>colunas.map(col=>col[r]));
}
function conferir(grade,pedras,forma,meta=5){
  const saiu=new Set(pedras).add(0);
  if(forma==='quantidade'){
    // vale qualquer casa; o centro livre não conta
    const fora=grade.flat().filter(n=>!saiu.has(n)),quantas=Math.max(0,meta-(24-fora.length));
    return {ganhou:!quantas,faltam:fora.slice(0,quantas),livre:true};
  }
  const linhas=grade,colunas=grade[0].map((_,c)=>grade.map(l=>l[c]));
  const grupos={linha:linhas,coluna:colunas,qualquer:[...linhas,...colunas],cheia:[grade.flat()]}[forma];
  const faltam=grupos.map(g=>g.filter(n=>!saiu.has(n))).sort((a,b)=>a.length-b.length)[0];
  return {ganhou:!faltam.length,faltam:faltam.sort((a,b)=>a-b)};
}
const textoFalta=r=>r.livre?`Faltam ${r.faltam.length} pedra(s).`:
  'Falta: '+r.faltam.map(n=>'BINGO'[Math.floor((n-1)/15)]+' '+n).join(', ');
if(typeof module!=='undefined') module.exports={textoFalta,codigoDaGrade,novoCodigo,limparCodigo,cartela,conferir};
