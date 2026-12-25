// Globo aprovado no protótipo: desenho, animação e som.
'use strict';
let ac,ruido;
function ctx(){
  if(!ac){ac=new AudioContext();ruido=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=ruido.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
  ac.resume();return ac;
}
function estalo(t,freq,vol,dur,q=6){
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();
  s.buffer=ruido;f.type='bandpass';f.frequency.value=freq;f.Q.value=q;
  v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.001,t+dur);
  s.connect(f).connect(v).connect(ac.destination);s.start(t,Math.random()*.5,dur);
}
// som sintetizado: ronco do globo, batidas das pedras e o "toc" da pedra saindo
function somGlobo(seg){
  const t0=ctx().currentTime;
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),v=ac.createGain();
  s.buffer=ruido;s.loop=true;f.type='lowpass';f.frequency.value=320;
  v.gain.setValueAtTime(0,t0);v.gain.linearRampToValueAtTime(.35,t0+.25);v.gain.setValueAtTime(.35,t0+seg*.7);v.gain.linearRampToValueAtTime(0,t0+seg);
  s.connect(f).connect(v).connect(ac.destination);s.start(t0);s.stop(t0+seg);
  for(let t=0;t<seg;t+=.018+Math.random()*.04) estalo(t0+t,900+Math.random()*2600,.5*Math.min(1,(seg-t)*2),.03);
  estalo(t0+seg+.15,700,1.4,.12,9);estalo(t0+seg+.4,900,.7,.08,9);
}
function criarGlobo(cv){
  const COR=['#1f6fd1','#c8321e','#e9e6df','#1c9a57','#e0a100'];
  const calma=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tema=matchMedia('(prefers-color-scheme: dark)');
  const g=cv.getContext('2d');g.scale(2,2);
  let ang=0,vel=.006,inicio=0,pedra=null,aoSair=null,escuro=tema.matches;
  const bolas=Array.from({length:40},(_,i)=>({x:(Math.random()-.5)*150,y:Math.random()*90,vx:0,vy:0,c:COR[i%5]}));
  const CX=170,CY=165,R=130,DUR=calma?300:2200;
  const metal=g.createLinearGradient(40,35,300,295);
  ['#8a5a0b','#ffe9a3','#c8901c','#fff3c4','#8a5a0b'].forEach((c,i)=>metal.addColorStop(i/4,c));
  const madeira=g.createLinearGradient(0,312,0,340);
  madeira.addColorStop(0,'#a8672f');madeira.addColorStop(1,'#5a3013');
  function bola(x,y,r,n){
    const c=COR[Math.floor((n-1)/15)];
    const gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);
    gr.addColorStop(0,'#fff');gr.addColorStop(.35,c);gr.addColorStop(1,c);
    g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();
    g.fillStyle='#fff';g.beginPath();g.arc(x,y,r*.62,0,7);g.fill();
    g.fillStyle='#1d2433';g.textAlign='center';g.textBaseline='middle';
    g.font=`800 ${r*.34}px system-ui`;g.fillText('BINGO'[Math.floor((n-1)/15)],x,y-r*.27);
    g.font=`800 ${r*.55}px system-ui`;g.fillText(n,x,y+r*.17);
  }
  function quadro(t){
    const girando=inicio&&t-inicio<DUR;
    vel+=((girando&&!calma?.28:.006)-vel)*.08;ang+=vel;
    escuro=tema.matches;
    g.clearRect(0,0,340,480);
    g.fillStyle=escuro?'#0006':'#0002';g.beginPath();g.ellipse(CX,344,150,9,0,0,7);g.fill();
    const vidro=g.createRadialGradient(CX-45,CY-55,10,CX,CY,R);
    vidro.addColorStop(0,escuro?'#2f8f6566':'#ffffff');vidro.addColorStop(1,escuro?'#14704a2e':'#14704a40');
    g.fillStyle=vidro;g.beginPath();g.arc(CX,CY,R,0,7);g.fill();
    g.strokeStyle=metal;g.lineWidth=10;g.lineCap='round';
    g.beginPath();g.moveTo(60,320);g.lineTo(CX-R-10,CY);g.moveTo(280,320);g.lineTo(CX+R+10,CY);g.stroke();
    g.fillStyle=madeira;g.beginPath();g.roundRect(28,314,284,26,10);g.fill();
    g.fillStyle='#14704a';g.fillRect(40,331,260,4);
    for(const b of bolas){
      b.vy+=.45;
      if(girando&&!calma){b.vx+=-b.y*.02+(Math.random()-.5)*5;b.vy+=b.x*.02+(Math.random()-.5)*5}
      b.vx*=.94;b.vy*=.94;b.x+=b.vx;b.y+=b.vy;
      const d=Math.hypot(b.x,b.y),max=R-14;
      if(d>max){b.x*=max/d;b.y*=max/d;b.vx*=-.4;b.vy*=-.4}
      const gr=g.createRadialGradient(CX+b.x-4,CY+b.y-4,1,CX+b.x,CY+b.y,11);
      gr.addColorStop(0,'#fff');gr.addColorStop(.5,b.c);gr.addColorStop(1,b.c);
      g.fillStyle=gr;g.beginPath();g.arc(CX+b.x,CY+b.y,11,0,7);g.fill();
    }
    g.lineWidth=2.5;
    for(let i=0;i<8;i++){const a=ang+i*Math.PI/8;
      g.beginPath();g.ellipse(CX,CY,Math.abs(Math.cos(a))*R,R,0,0,7);g.stroke()}
    for(const k of [-.6,0,.6]){const w=Math.sqrt(1-k*k)*R;
      g.beginPath();g.ellipse(CX,CY+k*R,w,w*.12,0,0,7);g.stroke()}
    g.lineWidth=9;g.beginPath();g.arc(CX,CY,R,0,7);g.stroke();
    g.strokeStyle='#ffffffb0';g.lineWidth=5;g.beginPath();g.arc(CX,CY,R-14,3.6,4.4);g.stroke();
    g.strokeStyle=metal;g.lineWidth=7;
    for(const x of [CX-R-8,CX+R+8]){g.fillStyle=metal;g.beginPath();g.arc(x,CY,11,0,7);g.fill()}
    const mx=CX+R+10+Math.cos(ang)*18,my=CY+Math.sin(ang)*18;
    g.beginPath();g.moveTo(CX+R+10,CY);g.lineTo(mx,my);g.stroke();
    g.fillStyle='#f2662b';g.beginPath();g.arc(mx,my,8,0,7);g.fill();
    g.fillStyle='#3a1f0c';g.beginPath();g.ellipse(CX,327,24,8,0,0,7);g.fill();
    if(inicio&&!girando){
      const p=Math.min(1,(t-inicio-DUR)/(calma?1:600)),s=1-Math.pow(1-p,3);
      bola(CX,325+75*s,14+38*s,pedra);
      if(p===1){inicio=0;const f=aoSair;aoSair=null;if(f)f()}
    } else if(!inicio&&pedra) bola(CX,400,52,pedra);
    requestAnimationFrame(quadro);
  }
  requestAnimationFrame(quadro);
  return {
    girar(n,fim){pedra=n;aoSair=fim;inicio=performance.now();somGlobo(DUR/1000)},
    mostrar(n){pedra=n;inicio=0;aoSair=null}
  };
}
