// Regras do sorteio. Sem tela: testável no Node.
'use strict';
const FORMAS={qualquer:'Linha ou coluna',linha:'Linha (horizontal)',coluna:'Coluna (vertical)',cheia:'Cartela cheia',quantidade:'Quantidade de pedras'};
const nomeForma=(forma,meta)=>forma==='quantidade'?`${meta} pedras marcadas`:FORMAS[forma];
// no jogo por quantidade, a próxima etapa soma 5, até a cartela inteira (24)
const proximaMeta=meta=>Math.min(24,meta+5);
const letra=n=>'BINGO'[Math.floor((n-1)/15)];

// Cartela nova só antes da primeira pedra ou depois do vencedor (nas etapas por
// quantidade a rodada só acaba na última, de 24).
const rodadaAcabou=(forma,meta,pedras,vencedores)=>
  !pedras.length||(vencedores.length>0&&!(forma==='quantidade'&&meta<24));
function aleatorio(max){
  const lim=Math.floor(4294967296/max)*max,a=new Uint32Array(1);
  do{crypto.getRandomValues(a)}while(a[0]>=lim);
  return a[0]%max;
}
const novaRodada=(premio,forma)=>({premio:premio.trim(),forma:FORMAS[forma]?forma:'qualquer',pedras:[]});

function sortear(rodada){
  const restam=[];
  for(let n=1;n<=75;n++) if(!rodada.pedras.includes(n)) restam.push(n);
  if(!restam.length) return null;
  const n=restam[aleatorio(restam.length)];
  rodada.pedras.push(n);
  return n;
}
const desfazer=rodada=>rodada.pedras.pop()??null;

// Lê a festa guardada; qualquer coisa estranha é ignorada.
function lerFesta(texto){
  try{
    const f=JSON.parse(texto);
    const ok=f&&Array.isArray(f.rodadas)&&f.rodadas.length&&f.rodadas.every(r=>FORMAS[r.forma]&&Array.isArray(r.pedras)&&
      new Set(r.pedras).size===r.pedras.length&&r.pedras.every(n=>Number.isInteger(n)&&n>=1&&n<=75));
    return ok?f:null;
  }catch{return null}
}
if(typeof module!=='undefined') module.exports={rodadaAcabou,nomeForma,proximaMeta,FORMAS,letra,novaRodada,sortear,desfazer,lerFesta};
