// Confete, impressão de cartelas e instalação no celular.
'use strict';
function confete(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cv=document.createElement('canvas');cv.className='confete';
  cv.width=innerWidth;cv.height=innerHeight;document.body.append(cv);
  const g=cv.getContext('2d'),cores=['#14704a','#f2662b','#e0a100','#1f6fd1','#c8321e'];
  const papeis=Array.from({length:140},(_,i)=>({x:Math.random()*cv.width,y:-Math.random()*cv.height*.6,
    v:3+Math.random()*4,l:Math.random()*4-2,a:Math.random()*6,c:cores[i%5]}));
  const fim=performance.now()+2500;
  (function cair(t){
    g.clearRect(0,0,cv.width,cv.height);
    for(const p of papeis){
      p.y+=p.v;p.x+=p.l;p.a+=.2;
      g.fillStyle=p.c;g.fillRect(p.x,p.y,9,4+8*Math.abs(Math.sin(p.a)));
    }
    if(t<fim) requestAnimationFrame(cair); else cv.remove();
  })(performance.now());
}

/* cartelas para imprimir: cada uma leva QR e código para a conferência */
function gerarImpressao(quantas){
  const alvo=$('folhas');alvo.replaceChildren();
  const codigos=new Set();
  while(codigos.size<quantas) codigos.add(novoCodigo());
  for(const codigo of codigos){
    const card=document.createElement('article'),grade=document.createElement('div');
    grade.className='grade-impressa';
    for(const x of [...'BINGO',...cartela(codigo).flat().map(n=>n||'★')]){
      const s=document.createElement('span');s.textContent=x;grade.append(s);
    }
    const pe=document.createElement('footer'),qr=document.createElement('div'),nome=document.createElement('p');
    desenharQR(qr,'BINGO:'+codigo);
    nome.textContent=`Código ${codigo}  Nome: ____________`;
    pe.append(qr,nome);card.append(grade,pe);alvo.append(card);
  }
  $('imprimir').hidden=false;
}
$('form-imprimir').onsubmit=e=>{
  e.preventDefault();
  const n=Math.round(Number(new FormData(e.target).get('quantas')));
  gerarImpressao(Math.min(60,Math.max(1,n||4)));
};
$('imprimir').onclick=()=>print();
$('abrir-imprimir').onclick=()=>tela('imprimir-tela');
$('fechar-imprimir').onclick=()=>abrirGlobo();

let convite=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();convite=e;$('instalar').hidden=false});
$('instalar').onclick=()=>{convite?.prompt();convite=null;$('instalar').hidden=true};
if('serviceWorker' in navigator&&location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(()=>{});
